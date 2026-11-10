from fastapi import FastAPI, HTTPException, BackgroundTasks, Depends, status, Query, Request, File, UploadFile
from fastapi.responses import JSONResponse, FileResponse
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel as _PydanticBaseModel, EmailStr, Field, model_validator
from typing import List, Optional, Dict, Any, Union, Literal, get_args
from datetime import date, datetime, timedelta
import uuid
import os
import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
import json
from bson import ObjectId
from passlib.context import CryptContext
from jose import jwt, JWTError
import secrets
import hashlib
import smtplib
from email.message import EmailMessage


def _accepte_texte(annotation) -> bool:
    if annotation in (str, Any):
        return True
    return any(_accepte_texte(a) for a in get_args(annotation))


class BaseModel(_PydanticBaseModel):
    """Les formulaires envoient "" pour un champ vide : on l'ignore pour les
    champs non textuels (dates, nombres…) afin d'appliquer la valeur par défaut."""

    @model_validator(mode="before")
    @classmethod
    def _ignorer_chaines_vides(cls, data):
        if isinstance(data, dict):
            return {
                k: v for k, v in data.items()
                if not (v == "" and k in cls.model_fields
                        and not _accepte_texte(cls.model_fields[k].annotation))
            }
        return data

# Constantes pour l'application automobile
MARQUES_AUTOMOBILES = [
    "Acura", "Alfa Romeo", "Aston Martin", "Audi", "Bentley", "BMW", "Bugatti", "Buick", 
    "Cadillac", "Chevrolet", "Chrysler", "Citroën", "Dacia", "Daewoo", "Daihatsu", 
    "Dodge", "Ferrari", "Fiat", "Ford", "Genesis", "GMC", "Honda", "Hyundai", "Infiniti",
    "Isuzu", "Jaguar", "Jeep", "Kia", "Lamborghini", "Land Rover", "Lexus", "Lincoln",
    "Lotus", "Maserati", "Mazda", "McLaren", "Mercedes-Benz", "Mini", "Mitsubishi", 
    "Nissan", "Opel", "Peugeot", "Porsche", "Ram", "Renault", "Rolls-Royce", "Saab",
    "Seat", "Skoda", "Subaru", "Suzuki", "Tesla", "Toyota", "Volkswagen", "Volvo"
]

MODELES_POPULAIRES = [
    "Accord", "Altima", "Camry", "Civic", "Corolla", "Cruze", "Elantra", "Equinox", 
    "Escape", "Explorer", "F-150", "Fusion", "Impreza", "Malibu", "Maxima", "Optima",
    "Outback", "Passat", "Pilot", "Prius", "Rav4", "Sentra", "Silverado", "Sonata",
    "Tucson", "Accord", "CX-5", "CR-V", "Highlander", "Jetta", "Legacy", "Murano",
    "Pathfinder", "Rogue", "Santa Fe", "Sienna", "Tacoma", "Tundra", "Versa", "X-Trail"
]

FORMULES_SERVICE = ["Basic", "Standard", "Premium"]

# Aucune catégorie par défaut : chaque entreprise crée les siennes
CATEGORIES_SERVICE = []

# Environment variables
MONGO_URL = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
SECRET_KEY = os.environ.get('SECRET_KEY')
if not SECRET_KEY:
    # Sans SECRET_KEY fixe, chaque redémarrage (et chaque worker) invalide les sessions
    print("⚠️ SECRET_KEY non définie : clé aléatoire générée, les sessions ne survivront pas à un redémarrage")
    SECRET_KEY = secrets.token_urlsafe(32)
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Security
security = HTTPBearer()

app = FastAPI(title="FleetMaster", description="Gestion des outils, missions et abonnements des agents de tracking")

# Validation globale des payloads JSON (middleware)
@app.middleware("http")
async def validate_json_payload(request: Request, call_next):
    """Middleware pour valider les payloads JSON et prévenir les attaques"""
    # Limiter la taille des payloads
    content_length = request.headers.get('content-length')
    if content_length and int(content_length) > 10 * 1024 * 1024:  # 10MB max
        return JSONResponse(
            status_code=413, 
            content={"detail": "Payload trop volumineux"}
        )
    
    response = await call_next(request)
    return response

# Gestionnaires d'erreurs globaux personnalisés
NOMS_CHAMPS = {"email": "L'adresse email", "password": "Le mot de passe", "nom": "Le nom", "prenom": "Le prénom",
               "role": "Le rôle", "permissions": "Les droits d'accès"}

def message_validation(erreurs) -> str:
    """Dit en français quel champ est refusé, au lieu d'un message générique"""
    for e in erreurs:
        champ = next((str(x) for x in reversed(e.get("loc", ())) if str(x) in NOMS_CHAMPS), None)
        if champ == "email":
            return "L'adresse email n'est pas valide. Vérifiez qu'elle a la forme nom@domaine.com, sans espace ni accent."
        if champ:
            return f"{NOMS_CHAMPS[champ]} est manquant ou invalide."
    return "Données invalides. Veuillez vérifier vos informations et réessayer."

@app.exception_handler(RequestValidationError)
async def request_validation_exception_handler(request: Request, exc: RequestValidationError):
    """Erreur de validation des données envoyées : on nomme le champ en cause"""
    return JSONResponse(status_code=422, content={"detail": message_validation(exc.errors())})

@app.exception_handler(422)
async def validation_exception_handler(request: Request, exc):
    """Gestionnaire pour les erreurs de validation (422)"""
    return JSONResponse(
        status_code=422,
        content={"detail": "Données invalides. Veuillez vérifier vos informations et réessayer."}
    )

@app.exception_handler(401)
async def authentication_exception_handler(request: Request, exc):
    """Gestionnaire pour les erreurs d'authentification (401)"""
    detail = exc.detail if hasattr(exc, "detail") and exc.detail not in ["Not authenticated", "Unauthorized"] else "Authentification requise. Veuillez vous connecter."
    return JSONResponse(
        status_code=401,
        content={"detail": detail},
        headers={"WWW-Authenticate": "Bearer"}
    )

@app.exception_handler(403)
async def permission_exception_handler(request: Request, exc):
    """Gestionnaire pour les erreurs de permissions (403)"""
    return JSONResponse(
        status_code=403,
        content={"detail": "Permissions insuffisantes pour cette action."}
    )

@app.exception_handler(500)
async def internal_error_handler(request: Request, exc):
    """Gestionnaire pour les erreurs serveur internes (500)"""
    return JSONResponse(
        status_code=500,
        content={"detail": "Erreur serveur interne. Veuillez réessayer plus tard."}
    )

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3005", "http://127.0.0.1:3000", "http://127.0.0.1:3005", "http://localhost"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Créer le dossier uploads s'il n'existe pas
uploads_dir = os.environ.get("UPLOADS_DIR", os.path.join(os.path.dirname(os.path.abspath(__file__)), "uploads"))
os.makedirs(uploads_dir, exist_ok=True)

# Route pour servir les fichiers uploadés
@app.get("/api/uploads/{filename}")
async def get_uploaded_file(filename: str):
    """Servir les fichiers uploadés"""
    # Refuser tout chemin qui sortirait du dossier uploads
    if filename != os.path.basename(filename) or filename.startswith("."):
        raise HTTPException(status_code=404, detail="Fichier non trouvé")
    file_path = os.path.join(uploads_dir, filename)
    if os.path.isfile(file_path):
        return FileResponse(file_path)
    raise HTTPException(status_code=404, detail="Fichier non trouvé")

# Health check endpoints pour le déploiement
@app.get("/")
async def root():
    """Endpoint racine avec health check pour Emergent"""
    return {
        "status": "healthy",
        "message": "FacturApp API is running",
        "version": "1.0.0",
        "service": "FacturApp Backend"
    }

@app.get("/health")
async def health_check_root():
    """Health check endpoint pour les orchestrateurs Kubernetes"""
    return {
        "status": "healthy", 
        "message": "Service is operational",
        "timestamp": datetime.now().isoformat()
    }

@app.get("/readiness")
async def readiness_check():
    """Readiness check pour Kubernetes"""
    try:
        # Check if db is initialized
        if db is None:
            raise HTTPException(status_code=503, detail={
                "status": "not_ready",
                "database": "not_initialized",
                "error": "Database client not initialized"
            })
        
        # Test rapide de connectivité MongoDB
        await db.command("ping")
        return {
            "status": "ready",
            "database": "connected",
            "message": "Service ready to accept traffic"
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=503, detail={
            "status": "not_ready",
            "database": "disconnected",
            "error": str(e)
        })

# MongoDB client with Atlas-compatible configuration
try:
    # Configuration for MongoDB Atlas compatibility
    client = AsyncIOMotorClient(
        MONGO_URL,
        serverSelectionTimeoutMS=5000,
        connectTimeoutMS=10000,
        retryWrites=True,
        w='majority'
    )
    db = client[os.environ.get("DB_NAME", "billing_app")]
    print(f"✅ MongoDB connection initialized: {os.environ.get('DB_NAME', 'billing_app')}")
except Exception as e:
    print(f"❌ MongoDB connection error: {e}")
    # Don't raise here, let health checks handle it
    db = None

# Taux de change par défaut
TAUX_CHANGE = {
    "USD_TO_FC": 2800.0,
    "FC_TO_USD": 1.0 / 2800.0
}


def _appliquer_taux(taux: float):
    """Met à jour le taux en mémoire, utilisé par tous les calculs USD <-> FC"""
    TAUX_CHANGE["USD_TO_FC"] = float(taux)
    TAUX_CHANGE["FC_TO_USD"] = 1.0 / float(taux)


async def _taux_actif():
    """Dernier taux enregistré (le plus récent l'emporte), None si aucun"""
    taux = await db.taux_change.find_one({"actif": True}, sort=[("date_creation", -1)])
    if not taux:
        taux = await db.taux_change.find_one({}, sort=[("date_creation", -1)])
    if taux and float(taux.get("taux") or 0) > 0:
        return taux
    return None


async def charger_taux_change():
    """Recharge le taux enregistré en base : sans cela, le serveur repart à 2800 à chaque redémarrage"""
    taux = await _taux_actif()
    if taux:
        _appliquer_taux(taux["taux"])
    return TAUX_CHANGE["USD_TO_FC"]


async def enregistrer_taux_change(nouveau_taux, current_user: dict) -> dict:
    """Seul endroit qui change le taux : contrôle, historique en base, puis mise à jour des calculs"""
    try:
        nouveau_taux = round(float(nouveau_taux), 4)
    except (TypeError, ValueError):
        raise HTTPException(status_code=400, detail="Saisissez un taux de change valide")
    if not 1 <= nouveau_taux <= 1_000_000:
        raise HTTPException(status_code=400, detail="Le taux doit être un nombre de francs pour 1 USD (par exemple 2850)")
    ancien_taux = await charger_taux_change()
    await db.taux_change.update_many({"actif": True}, {"$set": {"actif": False}})
    # Prix FC calculés automatiquement à l'ancien taux : on les recalcule ; un prix FC saisi à la main ne bouge pas
    async for service in db.services.find({"prix_usd": {"$gt": 0}, "prix_fc": {"$ne": None}}):
        prix_usd = float(service.get("prix_usd") or 0)
        if abs(float(service["prix_fc"]) - round(prix_usd * ancien_taux, 2)) <= 0.01:
            await db.services.update_one({"_id": service["_id"]},
                                         {"$set": {"prix_fc": round(prix_usd * nouveau_taux, 2)}})
    taux = {
        "id": str(uuid.uuid4()),
        "devise_base": "USD",
        "devise_cible": "FC",
        "taux": nouveau_taux,
        "date_creation": datetime.now(),
        "actif": True,
        "modifie_par": current_user.get("email"),
    }
    await db.taux_change.insert_one(dict(taux))
    _appliquer_taux(nouveau_taux)
    return taux


def taux_de_la_facture(facture: dict) -> float:
    """Taux utilisé à la création de la facture : ses montants FC ne bougent pas si le taux change ensuite"""
    usd = float(facture.get("total_ttc_usd") or 0)
    fc = float(facture.get("total_ttc_fc") or 0)
    if usd > 0 and fc > 0:
        return fc / usd
    return TAUX_CHANGE["USD_TO_FC"]

# ============================================================================
# FONCTIONS DE CONVERSION DE SCHÉMA (Compatibilité ancien/nouveau format)
# ============================================================================
# Ces fonctions assurent la compatibilité entre l'ancien schéma de base de données
# et le nouveau format attendu par l'application. Elles sont appelées lors de la
# lecture des données depuis MongoDB.

def normalize_client(client_data: dict) -> dict:
    """Normalise les données client de l'ancien vers le nouveau schéma."""
    if not client_data:
        return client_data
    
    # Convertir _id en id si nécessaire
    if "_id" in client_data:
        client_data["id"] = str(client_data["_id"])
        del client_data["_id"]
    
    # Ancien format: 'name' -> Nouveau format: 'nom'
    if "name" in client_data and "nom" not in client_data:
        client_data["nom"] = client_data.pop("name")
    
    # Ancien format: 'firstName' -> Nouveau format: 'prenom'
    if "firstName" in client_data and "prenom" not in client_data:
        client_data["prenom"] = client_data.pop("firstName")
    
    # Ancien format: 'lastName' -> Nouveau format: 'postnom'
    if "lastName" in client_data and "postnom" not in client_data:
        client_data["postnom"] = client_data.pop("lastName")
    
    # Ancien format: 'phone' -> Nouveau format: 'telephone'
    if "phone" in client_data and "telephone" not in client_data:
        client_data["telephone"] = client_data.pop("phone")
    
    # Ancien format: 'address' -> Nouveau format: 'adresse'
    if "address" in client_data and "adresse" not in client_data:
        client_data["adresse"] = client_data.pop("address")
    
    # Ancien format: 'city' -> Nouveau format: 'ville'
    if "city" in client_data and "ville" not in client_data:
        client_data["ville"] = client_data.pop("city")
    
    # Ancien format: 'country' -> Nouveau format: 'pays'
    if "country" in client_data and "pays" not in client_data:
        client_data["pays"] = client_data.pop("country")
    
    # Valeurs par défaut
    client_data.setdefault("ville", "Kinshasa")
    client_data.setdefault("pays", "RDC")
    client_data.setdefault("devise_preferee", "USD")
    client_data.setdefault("vehicules", [])
    
    return client_data

def normalize_facture(facture_data: dict) -> dict:
    """Normalise les données facture de l'ancien vers le nouveau schéma."""
    if not facture_data:
        return facture_data
    
    # Convertir _id en id
    if "_id" in facture_data:
        facture_data["id"] = str(facture_data["_id"])
        del facture_data["_id"]
    
    # Ancien format: 'invoice_number' ou 'numero_facture' -> Nouveau format: 'numero'
    if "invoice_number" in facture_data and "numero" not in facture_data:
        facture_data["numero"] = facture_data.pop("invoice_number")
    if "numero_facture" in facture_data and "numero" not in facture_data:
        facture_data["numero"] = facture_data.pop("numero_facture")
    
    # Ancien format: 'customer_id' -> Nouveau format: 'client_id'
    if "customer_id" in facture_data and "client_id" not in facture_data:
        facture_data["client_id"] = facture_data.pop("customer_id")
    
    # Ancien format: 'customer_name' -> Nouveau format: 'client_nom'
    if "customer_name" in facture_data and "client_nom" not in facture_data:
        facture_data["client_nom"] = facture_data.pop("customer_name")
    
    # Ancien format: 'customer_email' -> Nouveau format: 'client_email'
    if "customer_email" in facture_data and "client_email" not in facture_data:
        facture_data["client_email"] = facture_data.pop("customer_email")
    
    # Ancien format: 'items' -> Nouveau format: 'lignes'
    if "items" in facture_data and "lignes" not in facture_data:
        facture_data["lignes"] = [normalize_ligne_facture(item) for item in facture_data.pop("items")]
    
    # Normaliser les lignes existantes
    if "lignes" in facture_data:
        facture_data["lignes"] = [normalize_ligne_facture(ligne) for ligne in facture_data["lignes"]]
    
    # Ancien format: 'total' ou 'total_amount' -> Calcul des totaux
    if "total" in facture_data or "total_amount" in facture_data:
        total = facture_data.pop("total", None) or facture_data.pop("total_amount", 0)
        if "total_ttc_usd" not in facture_data:
            facture_data["total_ttc_usd"] = float(total)
            facture_data.setdefault("total_ht_usd", float(total) / 1.16)  # Estimation si TVA 16%
            facture_data.setdefault("total_tva_usd", float(total) - facture_data["total_ht_usd"])
    
    # Valeurs par défaut pour FC (conversion depuis USD)
    taux = TAUX_CHANGE["USD_TO_FC"]
    facture_data.setdefault("total_ht_usd", 0)
    facture_data.setdefault("total_tva_usd", 0)
    facture_data.setdefault("total_ttc_usd", 0)
    facture_data.setdefault("total_ht_fc", facture_data.get("total_ht_usd", 0) * taux)
    facture_data.setdefault("total_tva_fc", facture_data.get("total_tva_usd", 0) * taux)
    facture_data.setdefault("total_ttc_fc", facture_data.get("total_ttc_usd", 0) * taux)
    facture_data.setdefault("devise", "USD")
    facture_data.setdefault("statut", "brouillon")
    facture_data.setdefault("lignes", [])
    facture_data.setdefault("client_nom", "")
    facture_data.setdefault("client_email", "")
    
    # Ancien format: 'status' -> Nouveau format: 'statut'
    if "status" in facture_data and "statut" not in facture_data:
        status_map = {"draft": "brouillon", "sent": "envoyee", "paid": "payee", "cancelled": "annulee"}
        facture_data["statut"] = status_map.get(facture_data.pop("status"), "brouillon")
    
    return facture_data

def normalize_ligne_facture(ligne_data: dict) -> dict:
    """Normalise une ligne de facture."""
    if not ligne_data:
        return ligne_data
    
    # Ancien format: 'product_id' ou 'item_id' -> Nouveau format: 'service_id'
    if "product_id" in ligne_data and "service_id" not in ligne_data:
        ligne_data["service_id"] = ligne_data.pop("product_id")
    if "item_id" in ligne_data and "service_id" not in ligne_data:
        ligne_data["service_id"] = ligne_data.pop("item_id")
    
    # Ancien format: 'name' ou 'description' -> Nouveau format: 'nom_service'
    if "name" in ligne_data and "nom_service" not in ligne_data:
        ligne_data["nom_service"] = ligne_data.pop("name")
    if "description" in ligne_data and "nom_service" not in ligne_data:
        ligne_data["nom_service"] = ligne_data.pop("description")
    
    # Ancien format: 'quantity' -> Nouveau format: 'quantite'
    if "quantity" in ligne_data and "quantite" not in ligne_data:
        ligne_data["quantite"] = ligne_data.pop("quantity")
    
    # Ancien format: 'unit_price' ou 'price' -> Nouveau format: 'prix_unitaire_usd'
    if "unit_price" in ligne_data and "prix_unitaire_usd" not in ligne_data:
        ligne_data["prix_unitaire_usd"] = ligne_data.pop("unit_price")
    if "price" in ligne_data and "prix_unitaire_usd" not in ligne_data:
        ligne_data["prix_unitaire_usd"] = ligne_data.pop("price")
    
    # Valeurs par défaut
    taux = TAUX_CHANGE["USD_TO_FC"]
    ligne_data.setdefault("service_id", "")
    ligne_data.setdefault("nom_service", "")
    ligne_data.setdefault("quantite", 1)
    ligne_data.setdefault("prix_unitaire_usd", 0)
    ligne_data.setdefault("prix_unitaire_fc", ligne_data.get("prix_unitaire_usd", 0) * taux)
    ligne_data.setdefault("devise", "USD")
    ligne_data.setdefault("tva", 16.0)
    
    # Calculer les totaux si manquants
    qty = float(ligne_data.get("quantite", 1))
    prix_usd = float(ligne_data.get("prix_unitaire_usd", 0))
    tva_rate = float(ligne_data.get("tva", 16)) / 100
    
    ligne_data.setdefault("total_ht_usd", qty * prix_usd)
    ligne_data.setdefault("total_ht_fc", ligne_data["total_ht_usd"] * taux)
    ligne_data.setdefault("total_ttc_usd", ligne_data["total_ht_usd"] * (1 + tva_rate))
    ligne_data.setdefault("total_ttc_fc", ligne_data["total_ttc_usd"] * taux)
    
    return ligne_data

def normalize_service(service_data: dict) -> dict:
    """Normalise les données service de l'ancien vers le nouveau schéma."""
    if not service_data:
        return service_data
    
    # Convertir _id en id
    if "_id" in service_data:
        service_data["id"] = str(service_data["_id"])
        del service_data["_id"]
    
    # Ancien format: 'name' -> Nouveau format: 'nom'
    if "name" in service_data and "nom" not in service_data:
        service_data["nom"] = service_data.pop("name")
    
    # Ancien format: 'price' ou 'price_usd' -> Nouveau format: 'prix_usd'
    if "price" in service_data and "prix_usd" not in service_data:
        service_data["prix_usd"] = service_data.pop("price")
    if "price_usd" in service_data and "prix_usd" not in service_data:
        service_data["prix_usd"] = service_data.pop("price_usd")
    
    # Ancien format: 'unit' -> Nouveau format: 'unite'
    if "unit" in service_data and "unite" not in service_data:
        service_data["unite"] = service_data.pop("unit")
    
    # Ancien format: 'category' -> Nouveau format: 'categorie'
    if "category" in service_data and "categorie" not in service_data:
        service_data["categorie"] = service_data.pop("category")
    
    # Ancien format: 'active' -> Nouveau format: 'actif'
    if "active" in service_data and "actif" not in service_data:
        service_data["actif"] = service_data.pop("active")
    
    # Valeurs par défaut
    service_data.setdefault("prix_usd", 0)
    service_data.setdefault("unite", "service")
    service_data.setdefault("tva", 16.0)
    service_data.setdefault("actif", True)
    service_data.setdefault("gestion_stock", False)
    
    return service_data

def normalize_paiement(paiement_data: dict) -> dict:
    """Normalise les données paiement de l'ancien vers le nouveau schéma."""
    if not paiement_data:
        return paiement_data
    
    # Convertir _id en id
    if "_id" in paiement_data:
        paiement_data["id"] = str(paiement_data["_id"])
        del paiement_data["_id"]
    
    # Ancien format: 'invoice_id' -> Nouveau format: 'facture_id'
    if "invoice_id" in paiement_data and "facture_id" not in paiement_data:
        paiement_data["facture_id"] = paiement_data.pop("invoice_id")
    
    # Ancien format: 'invoice_number' -> Nouveau format: 'facture_numero'
    if "invoice_number" in paiement_data and "facture_numero" not in paiement_data:
        paiement_data["facture_numero"] = paiement_data.pop("invoice_number")
    
    # Ancien format: 'amount' ou 'amount_usd' -> Nouveau format: 'montant_usd'
    if "amount" in paiement_data and "montant_usd" not in paiement_data:
        paiement_data["montant_usd"] = paiement_data.pop("amount")
    if "amount_usd" in paiement_data and "montant_usd" not in paiement_data:
        paiement_data["montant_usd"] = paiement_data.pop("amount_usd")
    
    # Ancien format: 'payment_method' -> Nouveau format: 'methode_paiement'
    if "payment_method" in paiement_data and "methode_paiement" not in paiement_data:
        paiement_data["methode_paiement"] = paiement_data.pop("payment_method")
    
    # Ancien format: 'status' -> Nouveau format: 'statut'
    if "status" in paiement_data and "statut" not in paiement_data:
        paiement_data["statut"] = paiement_data.pop("status")
    
    # Ancien format: 'payment_date' -> Nouveau format: 'date_paiement'
    if "payment_date" in paiement_data and "date_paiement" not in paiement_data:
        paiement_data["date_paiement"] = paiement_data.pop("payment_date")
    
    # Valeurs par défaut
    taux = TAUX_CHANGE["USD_TO_FC"]
    paiement_data.setdefault("montant_usd", 0)
    paiement_data.setdefault("montant_fc", paiement_data.get("montant_usd", 0) * taux)
    paiement_data.setdefault("devise_paiement", "USD")
    paiement_data.setdefault("methode_paiement", "cash")
    paiement_data.setdefault("statut", "pending")
    paiement_data.setdefault("facture_numero", "")
    
    return paiement_data

def normalize_outil(outil_data: dict) -> dict:
    """Normalise les données outil de l'ancien vers le nouveau schéma."""
    if not outil_data:
        return outil_data
    
    # Convertir _id en id
    if "_id" in outil_data:
        outil_data["id"] = str(outil_data["_id"])
        del outil_data["_id"]
    
    # Ancien format: 'name' -> Nouveau format: 'nom'
    if "name" in outil_data and "nom" not in outil_data:
        outil_data["nom"] = outil_data.pop("name")
    
    # Ancien format: 'quantity' ou 'stock' -> Nouveau format: 'quantite_stock'
    if "quantity" in outil_data and "quantite_stock" not in outil_data:
        outil_data["quantite_stock"] = outil_data.pop("quantity")
    if "stock" in outil_data and "quantite_stock" not in outil_data:
        outil_data["quantite_stock"] = outil_data.pop("stock")
    
    # Ancien format: 'price' ou 'unit_price' -> Nouveau format: 'prix_unitaire_usd'
    if "price" in outil_data and "prix_unitaire_usd" not in outil_data:
        outil_data["prix_unitaire_usd"] = outil_data.pop("price")
    if "unit_price" in outil_data and "prix_unitaire_usd" not in outil_data:
        outil_data["prix_unitaire_usd"] = outil_data.pop("unit_price")
    
    # Ancien format: 'supplier' -> Nouveau format: 'fournisseur'
    if "supplier" in outil_data and "fournisseur" not in outil_data:
        outil_data["fournisseur"] = outil_data.pop("supplier")
    
    # Ancien format: 'location' -> Nouveau format: 'localisation'
    if "location" in outil_data and "localisation" not in outil_data:
        outil_data["localisation"] = outil_data.pop("location")
    
    # Ancien format: 'serial_number' -> Nouveau format: 'numero_serie'
    if "serial_number" in outil_data and "numero_serie" not in outil_data:
        outil_data["numero_serie"] = outil_data.pop("serial_number")
    
    # Ancien format: 'state' ou 'condition' -> Nouveau format: 'etat'
    if "state" in outil_data and "etat" not in outil_data:
        outil_data["etat"] = outil_data.pop("state")
    if "condition" in outil_data and "etat" not in outil_data:
        outil_data["etat"] = outil_data.pop("condition")
    
    # Valeurs par défaut
    outil_data.setdefault("quantite_stock", 0)
    outil_data.setdefault("quantite_disponible", outil_data.get("quantite_stock", 0))
    outil_data.setdefault("etat", "neuf")
    
    return outil_data

def normalize_equipement(equipement_data: dict) -> dict:
    """Normalise les données équipement de l'ancien vers le nouveau schéma."""
    if not equipement_data:
        return equipement_data
    
    # Convertir _id en id
    if "_id" in equipement_data:
        equipement_data["id"] = str(equipement_data["_id"])
        del equipement_data["_id"]
    
    # Ancien format: 'name' -> Nouveau format: 'nom'
    if "name" in equipement_data and "nom" not in equipement_data:
        equipement_data["nom"] = equipement_data.pop("name")
    
    # Ancien format: 'type' ou 'equipment_type' -> Nouveau format: 'type_equipement'
    if "type" in equipement_data and "type_equipement" not in equipement_data:
        equipement_data["type_equipement"] = equipement_data.pop("type")
    if "equipment_type" in equipement_data and "type_equipement" not in equipement_data:
        equipement_data["type_equipement"] = equipement_data.pop("equipment_type")
    
    # Ancien format: 'brand' -> Nouveau format: 'marque'
    if "brand" in equipement_data and "marque" not in equipement_data:
        equipement_data["marque"] = equipement_data.pop("brand")
    
    # Ancien format: 'model' -> Nouveau format: 'modele'
    if "model" in equipement_data and "modele" not in equipement_data:
        equipement_data["modele"] = equipement_data.pop("model")
    
    # Ancien format: 'serial_number' -> Nouveau format: 'numero_serie'
    if "serial_number" in equipement_data and "numero_serie" not in equipement_data:
        equipement_data["numero_serie"] = equipement_data.pop("serial_number")
    
    # Ancien format: 'location' -> Nouveau format: 'localisation'
    if "location" in equipement_data and "localisation" not in equipement_data:
        equipement_data["localisation"] = equipement_data.pop("location")
    
    # Ancien format: 'state' ou 'condition' -> Nouveau format: 'etat'
    if "state" in equipement_data and "etat" not in equipement_data:
        equipement_data["etat"] = equipement_data.pop("state")
    if "condition" in equipement_data and "etat" not in equipement_data:
        equipement_data["etat"] = equipement_data.pop("condition")
    
    # Ancien format: 'purchase_price' -> Nouveau format: 'prix_achat_usd'
    if "purchase_price" in equipement_data and "prix_achat_usd" not in equipement_data:
        equipement_data["prix_achat_usd"] = equipement_data.pop("purchase_price")
    
    # Ancien format: 'supplier' -> Nouveau format: 'fournisseur'
    if "supplier" in equipement_data and "fournisseur" not in equipement_data:
        equipement_data["fournisseur"] = equipement_data.pop("supplier")
    
    # Valeurs par défaut
    equipement_data.setdefault("etat", "neuf")
    # Équipements créés avant la gestion du stock : une unité, disponible si personne ne l'a
    if equipement_data.get("quantite_stock") is None:
        equipement_data["quantite_stock"] = 1
        equipement_data["quantite_disponible"] = 0 if equipement_data.get("technicien_id") else 1
    if equipement_data.get("quantite_disponible") is None:
        equipement_data["quantite_disponible"] = equipement_data["quantite_stock"]
    
    return equipement_data

def normalize_mission(mission_data: dict) -> dict:
    """Normalise les données mission de l'ancien vers le nouveau schéma."""
    if not mission_data:
        return mission_data
    
    # Convertir _id en id
    if "_id" in mission_data:
        mission_data["id"] = str(mission_data["_id"])
        del mission_data["_id"]
    
    # Ancien format: 'title' -> Nouveau format: 'titre'
    if "title" in mission_data and "titre" not in mission_data:
        mission_data["titre"] = mission_data.pop("title")
    
    # Ancien format: 'status' -> Nouveau format: 'statut'
    if "status" in mission_data and "statut" not in mission_data:
        mission_data["statut"] = mission_data.pop("status")
    
    # Ancien format: 'start_date' -> Nouveau format: 'date_debut'
    if "start_date" in mission_data and "date_debut" not in mission_data:
        mission_data["date_debut"] = mission_data.pop("start_date")
    
    # Ancien format: 'end_date' -> Nouveau format: 'date_fin'
    if "end_date" in mission_data and "date_fin" not in mission_data:
        mission_data["date_fin"] = mission_data.pop("end_date")
    
    # Ancien format: 'technician_id' -> Nouveau format: 'technicien_id'
    if "technician_id" in mission_data and "technicien_id" not in mission_data:
        mission_data["technicien_id"] = mission_data.pop("technician_id")
    
    # Ancien format: 'technician_name' -> Nouveau format: 'technicien_nom'
    if "technician_name" in mission_data and "technicien_nom" not in mission_data:
        mission_data["technicien_nom"] = mission_data.pop("technician_name")
    
    # Valeurs par défaut
    mission_data.setdefault("statut", "planifiee")
    
    return mission_data

def normalize_devis(devis_data: dict) -> dict:
    """Normalise les données devis de l'ancien vers le nouveau schéma."""
    if not devis_data:
        return devis_data
    
    # Convertir _id en id
    if "_id" in devis_data:
        devis_data["id"] = str(devis_data["_id"])
        del devis_data["_id"]
    
    # Réutiliser la logique de facture car structure similaire
    # Ancien format: 'quote_number' -> Nouveau format: 'numero_devis'
    if "quote_number" in devis_data and "numero_devis" not in devis_data:
        devis_data["numero_devis"] = devis_data.pop("quote_number")
    
    # Ancien format: 'customer_id' -> Nouveau format: 'client_id'
    if "customer_id" in devis_data and "client_id" not in devis_data:
        devis_data["client_id"] = devis_data.pop("customer_id")
    
    # Ancien format: 'items' -> Nouveau format: 'lignes'
    if "items" in devis_data and "lignes" not in devis_data:
        devis_data["lignes"] = [normalize_ligne_facture(item) for item in devis_data.pop("items")]
    
    # Ancien format: 'status' -> Nouveau format: 'statut'
    if "status" in devis_data and "statut" not in devis_data:
        devis_data["statut"] = devis_data.pop("status")
    
    # Valeurs par défaut
    devis_data.setdefault("statut", "brouillon")
    devis_data.setdefault("lignes", [])
    
    return devis_data

def normalize_proforma(proforma_data: dict) -> dict:
    """Normalise les données proforma de l'ancien vers le nouveau schéma."""
    if not proforma_data:
        return proforma_data
    
    # Convertir _id en id
    if "_id" in proforma_data:
        proforma_data["id"] = str(proforma_data["_id"])
        del proforma_data["_id"]
    
    # Ancien format: 'proforma_number' -> Nouveau format: 'numero_proforma'
    if "proforma_number" in proforma_data and "numero_proforma" not in proforma_data:
        proforma_data["numero_proforma"] = proforma_data.pop("proforma_number")
    
    # Ancien format: 'customer_id' -> Nouveau format: 'client_id'
    if "customer_id" in proforma_data and "client_id" not in proforma_data:
        proforma_data["client_id"] = proforma_data.pop("customer_id")
    
    # Ancien format: 'items' -> Nouveau format: 'lignes'
    if "items" in proforma_data and "lignes" not in proforma_data:
        proforma_data["lignes"] = [normalize_ligne_facture(item) for item in proforma_data.pop("items")]
    
    # Ancien format: 'status' -> Nouveau format: 'statut'
    if "status" in proforma_data and "statut" not in proforma_data:
        proforma_data["statut"] = proforma_data.pop("status")
    
    # Valeurs par défaut
    proforma_data.setdefault("statut", "brouillon")
    proforma_data.setdefault("lignes", [])
    
    return proforma_data

def normalize_entreprise_settings(settings_data: dict) -> dict:
    """Normalise les paramètres d'entreprise de l'ancien vers le nouveau schéma."""
    if not settings_data:
        return settings_data
    
    # Convertir _id en id
    if "_id" in settings_data:
        settings_data["id"] = str(settings_data["_id"])
        del settings_data["_id"]
    
    # Ancien format: 'company_name' -> Nouveau format: 'nom_entreprise'
    if "company_name" in settings_data and "nom_entreprise" not in settings_data:
        settings_data["nom_entreprise"] = settings_data.pop("company_name")
    
    # Ancien format: 'logo' -> Nouveau format: 'logo_url'
    if "logo" in settings_data and "logo_url" not in settings_data:
        settings_data["logo_url"] = settings_data.pop("logo")
    
    # Ancien format: 'phone' ou 'phone1' -> Nouveau format: 'telephone1'
    if "phone" in settings_data and "telephone1" not in settings_data:
        settings_data["telephone1"] = settings_data.pop("phone")
    if "phone1" in settings_data and "telephone1" not in settings_data:
        settings_data["telephone1"] = settings_data.pop("phone1")
    
    # Ancien format: 'address' -> Nouveau format: 'adresse'
    if "address" in settings_data and "adresse" not in settings_data:
        settings_data["adresse"] = settings_data.pop("address")
    
    # Valeurs par défaut
    settings_data.setdefault("nom_entreprise", "EXD Services")
    
    return settings_data

def normalize_user(user_data: dict) -> dict:
    """Normalise les données utilisateur de l'ancien vers le nouveau schéma."""
    if not user_data:
        return user_data
    
    # Convertir _id en id
    if "_id" in user_data:
        user_data["id"] = str(user_data["_id"])
        del user_data["_id"]
    
    # Ancien format: 'firstName' -> Nouveau format: 'prenom'
    if "firstName" in user_data and "prenom" not in user_data:
        user_data["prenom"] = user_data.pop("firstName")
    
    # Ancien format: 'lastName' -> Nouveau format: 'nom'
    if "lastName" in user_data and "nom" not in user_data:
        user_data["nom"] = user_data.pop("lastName")
    
    # Ancien format: 'phone' -> Nouveau format: 'telephone'
    if "phone" in user_data and "telephone" not in user_data:
        user_data["telephone"] = user_data.pop("phone")
    
    # Ancien format: 'password' -> Nouveau format: 'hashed_password'
    if "password" in user_data and "hashed_password" not in user_data:
        # Note: Ceci ne devrait pas arriver car les passwords doivent être hashés
        user_data["hashed_password"] = user_data.pop("password")
    
    # Valeurs par défaut
    user_data.setdefault("role", "user")
    user_data.setdefault("actif", True)
    
    return user_data

# ============================================================================
# FIN DES FONCTIONS DE CONVERSION
# ============================================================================

# Models
# Modèle pour un véhicule individuel
class SimCard(BaseModel):
    id: Optional[str] = None
    numero: str
    operateur: str
    numero_puce_ccid: Optional[str] = None
    statut: str = "Actif"
    forfait: Optional[str] = None
    date_activation: Optional[str] = None
    vehicule_affecte: Optional[str] = None
    notes: Optional[str] = None
    enregistre_par: Optional[str] = None  # technicien qui l'a enregistrée sur le terrain

class Chauffeur(BaseModel):
    id: Optional[str] = None
    nom: str
    prenom: str
    numero_puce_demarrage: str
    telephone: Optional[str] = None
    statut: str = "Actif"
    vehicule_affecte: Optional[str] = None
    enregistre_par: Optional[str] = None  # technicien qui l'a enregistré sur le terrain

class Vehicule(BaseModel):
    marque: Optional[str] = None
    modele: Optional[str] = None
    numero_chassis: Optional[str] = None
    plaque: Optional[str] = None
    formule: str = "Basic"  # Basic, Standard, Premium
    # Client déjà abonné avant FleetMaster : date du prochain réabonnement, sans facture maintenant
    date_reabonnement: Optional[datetime] = None

class Client(BaseModel):
    id: Optional[str] = None
    nom: str
    postnom: Optional[str] = None
    prenom: Optional[str] = None
    email: Optional[str] = None
    telephone: Optional[str] = None
    adresse: Optional[str] = None
    ville: Optional[str] = "Kinshasa"
    code_postal: Optional[str] = None
    pays: str = "RDC"
    devise_preferee: str = "USD"  # USD ou FC
    # Structure véhicules modernisée
    vehicules: Optional[List[Vehicule]] = []
    date_creation: Optional[datetime] = None
    # Client désactivé et rangé dans les archives (abonnement expiré, plus actif)
    archive: bool = False
    date_archivage: Optional[datetime] = None
    # Calculé à la lecture, jamais enregistré : le client a-t-il un abonnement encore en cours ?
    abonnement_actif: Optional[bool] = None

# Champs gérés par l'archivage ou calculés : le formulaire client ne les modifie pas
CHAMPS_CLIENT_HORS_FORMULAIRE = {"archive", "date_archivage", "abonnement_actif"}

class Service(BaseModel):
    id: Optional[str] = None
    nom: str
    description: Optional[str] = None
    prix_usd: float
    prix_fc: Optional[float] = None
    unite: str = "service"
    tva: float = 16.0  # TVA RDC
    actif: bool = True
    duree_estimee: Optional[str] = None  # Ex: "2 heures", "1 jour"
    categorie: Optional[str] = None  # Ex: "Maintenance", "Réparation", "Diagnostic"
    # Gestion des stocks
    gestion_stock: bool = False
    stock_actuel: Optional[int] = None
    stock_minimum: Optional[int] = None
    stock_maximum: Optional[int] = None
    date_creation: Optional[datetime] = None

class LigneFacture(BaseModel):
    service_id: str  # Changé: service_id au lieu de service_id
    nom_service: str  # Changé: nom_service au lieu de nom_service
    quantite: float
    prix_unitaire_usd: float
    prix_unitaire_fc: float
    devise: str  # USD ou FC
    tva: float
    total_ht_usd: float
    total_ht_fc: float
    total_ttc_usd: float
    total_ttc_fc: float

class Facture(BaseModel):
    id: Optional[str] = None
    numero: Optional[str] = None
    client_id: str
    client_nom: str
    client_email: Optional[str] = None
    client_adresse: Optional[str] = None
    devise: str = "USD"  # Devise principale de la facture
    lignes: List[LigneFacture]
    total_ht_usd: float
    total_ht_fc: float
    total_tva_usd: float
    total_tva_fc: float
    total_ttc_usd: float
    total_ttc_fc: float
    statut: str = "brouillon"  # brouillon, envoyee, partiellement_payee, payee, annulee
    date_creation: Optional[datetime] = None
    date_echeance: Optional[datetime] = None
    date_paiement: Optional[datetime] = None
    notes: Optional[str] = None
    montant_paye_usd: float = 0.0
    date_annulation: Optional[datetime] = None
    motif_annulation: Optional[str] = None
    utilisateur_annulation: Optional[str] = None

class Paiement(BaseModel):
    id: Optional[str] = None
    facture_id: str
    facture_numero: str
    montant_usd: float
    montant_fc: float
    devise_paiement: str
    methode_paiement: str = "stripe"  # stripe, cash, bank_transfer
    statut: str = "pending"  # pending, completed, failed, cancelled
    transaction_id: Optional[str] = None
    date_paiement: Optional[datetime] = None
    notes: Optional[str] = None

class TauxChange(BaseModel):
    id: Optional[str] = None
    devise_base: str = "USD"
    devise_cible: str = "FC"
    taux: float
    date_creation: Optional[datetime] = None
    actif: bool = True

class StatsResponse(BaseModel):
    total_clients: int
    total_services: int  # Changé: services au lieu de produits
    total_factures: int
    ca_mensuel_usd: float
    ca_mensuel_fc: float
    ca_annuel_usd: float
    ca_annuel_fc: float
    factures_impayees: int
    montant_impaye_usd: float
    montant_impaye_fc: float
    services_stock_bas: int  # Changé: services_stock_bas (sera retiré plus tard)
    taux_change_actuel: float
    totalRevenue: float  # Total revenue including all invoices (not just paid ones)

# Authentication Models
class User(BaseModel):
    id: Optional[str] = None
    email: EmailStr
    nom: str
    prenom: str
    role: str = "utilisateur"  # admin, manager, utilisateur, comptable, support, technicien
    is_active: bool = True
    hashed_password: Optional[str] = None  # Ne sera pas retourné dans les réponses
    date_creation: Optional[datetime] = None
    derniere_connexion: Optional[datetime] = None
    avatar_url: Optional[str] = None
    doit_changer_mot_de_passe: bool = False  # vrai tant que l'utilisateur garde le mot de passe donné par l'admin
    permissions: Optional[Dict[str, bool]] = None  # droits cochés à la personne, en plus ou en moins de son rôle

class UserCreate(BaseModel):
    email: EmailStr
    nom: str
    prenom: str
    password: str
    role: str = "utilisateur"
    avatar_url: Optional[str] = None
    permissions: Optional[Dict[str, bool]] = None

class UserUpdate(BaseModel):
    nom: Optional[str] = None
    prenom: Optional[str] = None
    email: Optional[EmailStr] = None
    role: Optional[str] = None
    is_active: Optional[bool] = None
    avatar_url: Optional[str] = None
    permissions: Optional[Dict[str, bool]] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str
    remember_me: bool = False

class Session(BaseModel):
    id: Optional[str] = None
    user_id: str
    user_email: str
    token: str
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    last_active: datetime = Field(default_factory=datetime.utcnow)
    expires_at: datetime
    is_revoked: bool = False

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: Dict[str, Any]

class PasswordReset(BaseModel):
    email: EmailStr

class PasswordResetConfirm(BaseModel):
    token: str
    new_password: str

# ===== SALES MODELS =====
class LigneDevis(BaseModel):
    service_id: str
    nom_service: str
    quantite: float
    prix_unitaire_usd: float
    prix_unitaire_fc: float
    devise: str  # USD ou FC
    tva: float
    total_ht_usd: float
    total_ht_fc: float
    total_ttc_usd: float
    total_ttc_fc: float

class Devis(BaseModel):
    id: Optional[str] = None
    numero: Optional[str] = None
    client_id: str
    client_nom: str
    client_email: Optional[str] = None
    client_adresse: Optional[str] = None
    devise: str = "USD"
    lignes: List[LigneDevis]
    total_ht_usd: float
    total_ht_fc: float
    total_tva_usd: float
    total_tva_fc: float
    total_ttc_usd: float
    total_ttc_fc: float
    statut: str = "brouillon"  # brouillon, envoye, accepte, refuse, expire
    validite_jours: int = 30  # Sera supprimé dans l'interface utilisateur
    date_creation: Optional[datetime] = None
    date_expiration: Optional[datetime] = None
    date_acceptation: Optional[datetime] = None
    notes: Optional[str] = None
    conditions: Optional[str] = None
    facture_id: Optional[str] = None  # Si converti en facture

# PROFORMA Models
class LigneProforma(BaseModel):
    service_id: str
    nom_service: str
    quantite: float
    prix_unitaire_usd: float
    prix_unitaire_fc: float
    devise: str  # USD ou FC
    tva: float
    total_ht_usd: float
    total_ht_fc: float
    total_ttc_usd: float
    total_ttc_fc: float

class Proforma(BaseModel):
    id: Optional[str] = None
    numero: Optional[str] = None
    devis_id: Optional[str] = None  # Si converti depuis un devis
    client_id: str
    client_nom: str
    client_email: Optional[str] = None
    client_adresse: Optional[str] = None
    devise: str = "USD"
    lignes: List[LigneProforma]
    total_ht_usd: float
    total_ht_fc: float
    total_tva_usd: float
    total_tva_fc: float
    total_ttc_usd: float
    total_ttc_fc: float
    statut: str = "brouillon"  # brouillon, envoye, convertie (quand transformé en facture)
    validite_jours: int = 30
    date_creation: Optional[datetime] = None
    date_expiration: Optional[datetime] = None
    notes: Optional[str] = None
    conditions: Optional[str] = None
    facture_id: Optional[str] = None  # Si converti en facture

class Opportunite(BaseModel):
    id: Optional[str] = None
    titre: str
    description: Optional[str] = None
    client_id: str
    client_nom: str
    valeur_estimee_usd: float
    valeur_estimee_fc: float
    devise: str = "USD"
    probabilite: int = 50  # Pourcentage 0-100
    etape: str = "prospect"  # prospect, qualification, proposition, negociation, ferme_gagne, ferme_perdu
    priorite: str = "moyenne"  # basse, moyenne, haute
    date_creation: Optional[datetime] = None
    date_cloture_prevue: Optional[datetime] = None
    date_cloture_reelle: Optional[datetime] = None
    notes: Optional[str] = None
    commercial_id: Optional[str] = None  # ID utilisateur responsable
    devis_ids: List[str] = []
    activites: List[Dict[str, Any]] = []  # Historique des activités

class Mission(BaseModel):
    id: Optional[str] = None
    titre: str
    province: str
    pays: str
    nombre_jours: int
    # « mission » ou « installation » : chacune a sa rubrique (même collection, champ absent = mission)
    type_intervention: Literal["mission", "installation"] = "mission"
    installation: Optional[str] = None
    equipement: Optional[str] = None
    vehicule: Optional[str] = None
    moto: Optional[str] = None
    rapport_installation: Optional[str] = None
    rapport_mission: Optional[str] = None
    outil_installation: Optional[str] = None
    autres: Optional[str] = None
    date_creation: Optional[datetime] = None
    date_debut: Optional[datetime] = None
    date_fin: Optional[datetime] = None
    statut: str = "planifiee"  # planifiee, en_cours, terminee, annulee
    client_id: Optional[str] = None
    client_nom: Optional[str] = None
    technicien_id: Optional[str] = None
    technicien_nom: Optional[str] = None
    technicien_email: Optional[str] = None
    description: Optional[str] = None
    outils_assignes: List[str] = []
    rapports_installation: List[Dict[str, Any]] = []  # rapports journaliers (un ou plusieurs par jour)
    date_rapport: Optional[datetime] = None  # date du rapport de mission (final)
    rapport_par: Optional[str] = None

class RapportInstallationJour(BaseModel):
    date: str  # AAAA-MM-JJ
    vehicule_index: Optional[int] = None  # véhicule du client de la mission (fiche client)
    vehicule: Optional[str] = None  # véhicule hors fiche client (saisie libre)
    plaque: Optional[str] = None
    affectation_equipement_id: Optional[str] = None  # équipement affecté au technicien de la mission
    quantite_installee: int = 1
    simcard_id: Optional[str] = None  # carte SIM disponible
    travaux: str
    observations: Optional[str] = None

class RapportMissionFinal(BaseModel):
    rapport_mission: str

class Transaction(BaseModel):
    id: Optional[str] = None
    type: str  # 'entree' ou 'sortie'
    montant: Optional[float] = None  # équivalent en USD (sert au solde global)
    devise: str = "USD"  # devise réelle de l'opération : USD ou FC
    montant_devise: Optional[float] = None  # montant dans cette devise
    date: datetime
    categorie: str
    description: Optional[str] = None
    moyen_paiement: str # 'especes', 'virement', 'carte', 'cheque'
    createur_id: Optional[str] = None
    date_creation: Optional[datetime] = None
    paiement_id: Optional[str] = None  # entrée créée automatiquement par un paiement de facture

class Rappel(BaseModel):
    id: Optional[str] = None
    titre: str
    description: Optional[str] = None
    date_prevue: datetime
    statut: str = "en_attente"  # en_attente, termine
    couleur: str = "jaune" # rouge, jaune, vert
    client_id: Optional[str] = None
    client_nom: Optional[str] = None
    createur_id: Optional[str] = None
    date_creation: Optional[datetime] = None
    technicien_nom: Optional[str] = None
    technicien_email: Optional[str] = None

class LigneCommande(BaseModel):
    service_id: str
    nom_service: str
    quantite: float
    prix_unitaire_usd: float
    prix_unitaire_fc: float
    devise: str
    total_usd: float
    total_fc: float
    statut_livraison: str = "en_attente"  # en_attente, expedie, livre

class Commande(BaseModel):
    id: Optional[str] = None
    numero: Optional[str] = None
    client_id: str
    client_nom: str
    client_email: Optional[str] = None
    client_adresse: Optional[str] = None
    opportunite_id: Optional[str] = None
    devis_id: Optional[str] = None
    lignes: List[LigneCommande]
    total_usd: float
    total_fc: float
    devise: str = "USD"
    statut: str = "nouvelle"  # nouvelle, confirmee, en_preparation, expediee, livree, annulee
    date_creation: Optional[datetime] = None
    date_confirmation: Optional[datetime] = None
    date_livraison_prevue: Optional[datetime] = None
    date_livraison_reelle: Optional[datetime] = None
    adresse_livraison: Optional[str] = None
    transporteur: Optional[str] = None
    numero_suivi: Optional[str] = None
    notes: Optional[str] = None
    facture_id: Optional[str] = None

class VenteStats(BaseModel):
    # Statistiques générales
    total_devis: int
    total_devis_acceptes: int
    taux_conversion_devis: float
    total_opportunites: int
    opportunites_en_cours: int
    valeur_pipeline_usd: float
    valeur_pipeline_fc: float
    total_commandes: int
    commandes_en_cours: int
    
    # Chiffres d'affaires
    ca_devis_mois_usd: float
    ca_devis_mois_fc: float
    ca_commandes_mois_usd: float
    ca_commandes_mois_fc: float
    
    # Top performers
    top_clients: List[Dict[str, Any]]
    top_services: List[Dict[str, Any]]  # Changé: services au lieu de produits
    
    # Prévisions
    objectif_mensuel_usd: float = 0
    objectif_mensuel_fc: float = 0
    realisation_pourcentage: float = 0

class ActiviteCommerciale(BaseModel):
    id: Optional[str] = None
    opportunite_id: str
    type_activite: str  # appel, email, reunion, visite, proposition, suivi
    titre: str
    description: Optional[str] = None
    date_activite: datetime
    duree_minutes: Optional[int] = None
    commercial_id: str
    commercial_nom: str
    resultat: Optional[str] = None  # positif, neutre, negatif
    prochaine_action: Optional[str] = None
    date_prochaine_action: Optional[datetime] = None

# Models Gestion d'Outils - Version améliorée
class Entrepot(BaseModel):
    id: Optional[str] = None
    nom: str
    description: Optional[str] = None
    adresse: Optional[str] = None
    responsable: Optional[str] = None
    capacite_max: Optional[int] = None
    statut: str = "actif"  # actif, inactif, maintenance
    date_creation: Optional[datetime] = None
    date_modification: Optional[datetime] = None

class EntrepotCreate(BaseModel):
    nom: str
    description: Optional[str] = None
    adresse: Optional[str] = None
    responsable: Optional[str] = None
    capacite_max: Optional[int] = None
    statut: str = "actif"

class Outil(BaseModel):
    id: Optional[str] = None
    nom: str
    description: Optional[str] = None
    reference: Optional[str] = None
    entrepot_id: Optional[str] = None
    entrepot_nom: Optional[str] = None
    quantite_stock: int = 0
    quantite_disponible: int = 0
    prix_unitaire_usd: Optional[float] = None
    fournisseur: Optional[str] = None
    date_achat: Optional[datetime] = None
    etat: str = "neuf"  # neuf, bon, use, defaillant
    localisation: Optional[str] = None
    numero_serie: Optional[str] = None
    technicien_id: Optional[str] = None
    technicien_nom: Optional[str] = None
    enregistre_par: Optional[str] = None  # technicien qui l'a enregistré sur le terrain
    date_creation: Optional[datetime] = None
    date_modification: Optional[datetime] = None

class OutilCreate(BaseModel):
    nom: str
    description: Optional[str] = None
    reference: Optional[str] = None
    entrepot_id: Optional[str] = None
    quantite_stock: int = 0
    prix_unitaire_usd: Optional[float] = None
    fournisseur: Optional[str] = None
    date_achat: Optional[datetime] = None
    etat: str = "neuf"
    localisation: Optional[str] = None
    numero_serie: Optional[str] = None

class AffectationOutil(BaseModel):
    pass

class Equipement(BaseModel):
    id: Optional[str] = None
    nom: str
    description: Optional[str] = None
    type_equipement: Optional[str] = None  # ex: pompe, moteur, panneau, etc.
    marque: Optional[str] = None
    modele: Optional[str] = None
    numero_serie: Optional[str] = None
    puissance: Optional[str] = None
    capacite: Optional[str] = None
    tension: Optional[str] = None
    annee_fabrication: Optional[int] = None
    date_installation: Optional[datetime] = None
    localisation: Optional[str] = None
    etat: str = "neuf"  # neuf, bon, use, defaillant
    fournisseur: Optional[str] = None
    prix_achat_usd: Optional[float] = None
    garantie_mois: Optional[int] = None
    notes: Optional[str] = None
    quantite_stock: int = 0
    quantite_disponible: int = 0
    technicien_id: Optional[str] = None
    technicien_nom: Optional[str] = None
    date_affectation: Optional[datetime] = None
    enregistre_par: Optional[str] = None  # technicien qui l'a enregistré sur le terrain
    date_creation: Optional[datetime] = None
    date_modification: Optional[datetime] = None

class AffectationEquipementCreate(BaseModel):
    technicien_id: str
    quantite: int = 1
    notes: Optional[str] = None

class RetourEquipement(BaseModel):
    etat_retour: str = "bon"  # bon, endommage, perdu
    notes_retour: Optional[str] = None

# Model pour les paramètres d'entreprise
class EntrepriseSettings(BaseModel):
    id: Optional[str] = None
    # Informations générales
    nom_entreprise: str = "EXD Services"
    logo_url: Optional[str] = None
    
    # Coordonnées
    telephone1: str = "+243 815 124 245"
    telephone2: Optional[str] = "+243 824 104 000"
    email: str = "sales@exadgroup.org"
    website: str = "www.exadgroup.org"
    adresse: str = "7ème Avenue, Immeuble Kasaï N°36, Kinshasa - République Démocratique du Congo"
    
    # Coordonnées bancaires
    swift_bic: str = "EXADCD33"
    iban: str = "CD 02 0001000010175120001 - USD"
    compte_bancaire: str = "020001000010175120001 - USD"
    rccm: str = "CD/KIN/RCCM/2007-B-21563"
    idnat: str = "A1622735F"
    ecobank: str = "/000260000103009450130 - USD • EXAD sarl"
    
    # Contact principal
    contact_nom: str = "ISRAEL KANDA"
    contact_titre: str = "Technical Support Team Leader"
    contact_departement: str = "Fleet Management"
    contact_telephone: str = "+243 971 661 715"
    contact_email: str = "israelkanda@exadgroup.org"
    
    date_modification: Optional[str] = None

class AffectationOutil(BaseModel):
    id: Optional[str] = None
    outil_id: str
    outil_nom: str
    technicien_id: str
    technicien_nom: str
    quantite_affectee: int
    date_affectation: datetime
    date_retour_prevue: Optional[datetime] = None
    date_retour_effective: Optional[datetime] = None
    statut: str = "affecte"  # affecte, retourne, perdu, endommage
    notes_affectation: Optional[str] = None
    notes_retour: Optional[str] = None
    affecte_par: str

class AffectationOutilCreate(BaseModel):
    technicien_id: str
    quantite_affectee: int
    date_retour_prevue: Optional[datetime] = None
    notes_affectation: Optional[str] = None

class AffectationOutilUpdate(BaseModel):
    quantite_affectee: Optional[int] = None
    date_retour_prevue: Optional[datetime] = None
    notes_affectation: Optional[str] = None
    statut: Optional[str] = None
class ApprovisionnementOutil(BaseModel):
    quantite_ajoutee: int
    prix_unitaire_usd: Optional[float] = None
    fournisseur: Optional[str] = None
    date_achat: Optional[datetime] = None
    notes: Optional[str] = None

class RetourOutil(BaseModel):
    quantite_retournee: int
    etat_retour: str = "bon"  # bon, endommage, perdu
    notes_retour: Optional[str] = None

class MouvementOutil(BaseModel):
    id: Optional[str] = None
    outil_id: str
    outil_nom: str
    type_mouvement: str  # entree, sortie, affectation, retour, approvisionnement
    quantite: int
    quantite_avant: int
    quantite_apres: int
    technicien_id: Optional[str] = None
    technicien_nom: Optional[str] = None
    utilisateur_id: str
    utilisateur_nom: str
    notes: Optional[str] = None
    date_mouvement: datetime

class StatsOutils(BaseModel):
    total_outils: int
    total_stock: int
    total_disponible: int
    total_affecte: int
    outils_par_entrepot: Dict[str, Dict[str, Any]]
    outils_par_etat: Dict[str, int]
    affectations_actives: int

class RapportMouvement(BaseModel):
    date_debut: Optional[datetime] = None
    date_fin: Optional[datetime] = None
    entrepot_id: Optional[str] = None
    type_mouvement: Optional[str] = None
    
class RapportStockEntrepot(BaseModel):
    entrepot_id: str
    entrepot_nom: str
    total_outils: int
    total_stock: int
    total_affecte: int
    total_disponible: int
    outils: List[Dict[str, Any]]

# ===== SUBSCRIPTION MODELS =====
class SubscriptionPlan(BaseModel):
    id: Optional[str] = None
    name: str  # Basic, Standard, Premium
    price_usd: float
    price_fc: Optional[float] = None
    description: Optional[str] = None
    features: Optional[List[str]] = []
    is_active: bool = True
    billing_cycle: str = "annual"  # annual, monthly
    date_created: Optional[datetime] = None
    date_modified: Optional[datetime] = None

class SubscriptionPlanCreate(BaseModel):
    name: str
    price_usd: float
    price_fc: Optional[float] = None
    description: Optional[str] = None
    features: Optional[List[str]] = []
    billing_cycle: str = "annual"

class SubscriptionPlanUpdate(BaseModel):
    name: Optional[str] = None
    price_usd: Optional[float] = None
    price_fc: Optional[float] = None
    description: Optional[str] = None
    features: Optional[List[str]] = None
    is_active: Optional[bool] = None
    billing_cycle: Optional[str] = None

class VehicleSubscription(BaseModel):
    id: Optional[str] = None
    client_id: str
    vehicle_index: int  # Index du véhicule dans le tableau des véhicules du client
    plan_id: str
    plan_name: str
    price_usd: float
    price_fc: float
    start_date: datetime
    end_date: Optional[datetime] = None
    status: str = "active"  # active, suspended, cancelled, expired
    auto_renewal: bool = True
    date_created: Optional[datetime] = None
    date_modified: Optional[datetime] = None
    last_invoice_id: Optional[str] = None

class VehicleSubscriptionCreate(BaseModel):
    client_id: str
    vehicle_index: int
    plan_id: str
    start_date: Optional[datetime] = None
    auto_renewal: bool = True

class ClientSubscriptionSummary(BaseModel):
    client_id: str
    client_name: str
    total_vehicles: int
    active_subscriptions: int
    total_monthly_usd: float
    total_monthly_fc: float
    total_annual_usd: float
    total_annual_fc: float
    next_renewal_date: Optional[datetime] = None
    subscriptions: List[VehicleSubscription]

# Helper functions
def generate_invoice_number():
    return f"FACT-{datetime.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"

def generate_devis_number():
    return f"DEVIS-{datetime.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"

def generate_proforma_number():
    return f"PRO-{datetime.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"

def generate_commande_number():
    return f"CMD-{datetime.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"

def calculer_date_expiration(validite_jours: int = 30) -> datetime:
    """Calcule la date d'expiration d'un devis"""
    return datetime.now() + timedelta(days=validite_jours)

def calculer_etape_probabilite(etape: str) -> int:
    """Retourne la probabilité par défaut selon l'étape"""
    etapes_probabilite = {
        "prospect": 10,
        "qualification": 25,
        "proposition": 50,
        "negociation": 75,
        "ferme_gagne": 100,
        "ferme_perdu": 0
    }
    return etapes_probabilite.get(etape, 50)

async def trouver_service(service_id: str):
    """Retrouve un service par son champ id ou par son _id (l'API expose l'_id)"""
    if not service_id:
        return None
    service = await db.services.find_one({"id": service_id})
    if not service and ObjectId.is_valid(service_id):
        service = await db.services.find_one({"_id": ObjectId(service_id)})
    return service

async def hydrate_document(data: dict, model_class, line_class=None):
    """Remplit un document (Facture, Devis, etc.) à partir des données brutes"""
    # Récupérer le client
    client_id = data.get('client_id')
    if client_id:
        client = await db.clients.find_one({'$or': [{'id': client_id}, {'_id': client_id}]})
        if not client:
            try:
                from bson import ObjectId
                client = await db.clients.find_one({'_id': ObjectId(client_id)})
            except:
                pass
        
        if client:
            data['client_nom'] = " ".join(filter(None, [client.get('nom'), client.get('prenom')]))
            data['client_email'] = client.get('email', '')
            data['client_adresse'] = client.get('adresse', '')
    
    # Traiter les lignes (items)
    if line_class and 'items' in data:
        lignes = []
        total_ht_usd = 0.0
        total_ht_fc = 0.0
        total_tva_usd = 0.0
        total_tva_fc = 0.0
        
        for item in data['items']:
            service_id = item.get('service_id')
            if not service_id: continue
            
            service = await trouver_service(service_id)
            if not service: continue
            service_id = service.get('id') or str(service['_id'])
            
            quantite = float(item.get('quantite') or 1)
            
            # Le prix saisi est exprimé dans la devise du document (USD ou FC)
            devise = (data.get('devise') or 'USD').upper()
            taux = TAUX_CHANGE["USD_TO_FC"]
            prix_service_usd = float(service.get('prix_usd') or 0)
            prix_service_fc = float(service.get('prix_fc') or prix_service_usd * taux)
            try:
                prix_saisi = float(item.get('prix_unitaire')) if item.get('prix_unitaire') not in (None, '') else None
            except (TypeError, ValueError):
                prix_saisi = None
            if prix_saisi is None:
                prix_unitaire_usd, prix_unitaire_fc = prix_service_usd, prix_service_fc
            elif devise == 'FC':
                prix_unitaire_fc = prix_saisi
                prix_unitaire_usd = prix_service_usd if prix_saisi == prix_service_fc else round(prix_saisi / taux, 2)
            else:
                prix_unitaire_usd = prix_saisi
                prix_unitaire_fc = prix_service_fc if prix_saisi == prix_service_usd else round(prix_saisi * taux, 2)

            tva_taux = float(service.get('tva', 16.0))
            
            ligne_ht_usd = prix_unitaire_usd * quantite
            ligne_ht_fc = prix_unitaire_fc * quantite
            
            ligne_tva_usd = ligne_ht_usd * (tva_taux / 100)
            ligne_tva_fc = ligne_ht_fc * (tva_taux / 100)
            
            ligne_ttc_usd = ligne_ht_usd + ligne_tva_usd
            ligne_ttc_fc = ligne_ht_fc + ligne_tva_fc
            
            ligne = {
                'service_id': service_id,
                'nom_service': service.get('nom', 'Service'),
                'quantite': quantite,
                'prix_unitaire_usd': prix_unitaire_usd,
                'prix_unitaire_fc': prix_unitaire_fc,
                'devise': devise,
                'tva': tva_taux,
                'total_ht_usd': ligne_ht_usd,
                'total_ht_fc': ligne_ht_fc,
                'total_ttc_usd': ligne_ttc_usd,
                'total_ttc_fc': ligne_ttc_fc
            }
            lignes.append(line_class(**ligne))
            
            total_ht_usd += ligne_ht_usd
            total_ht_fc += ligne_ht_fc
            total_tva_usd += ligne_tva_usd
            total_tva_fc += ligne_tva_fc
            
        if not lignes:
            raise HTTPException(status_code=400, detail="Ajoutez au moins une ligne avec un service")
        data['lignes'] = lignes
        data['total_ht_usd'] = total_ht_usd
        data['total_ht_fc'] = total_ht_fc
        data['total_tva_usd'] = total_tva_usd
        data['total_tva_fc'] = total_tva_fc
        data['total_ttc_usd'] = total_ht_usd + total_tva_usd
        data['total_ttc_fc'] = total_ht_fc + total_tva_fc
        
        # Supprimer 'items' pour ne pas gêner Pydantic
        if 'items' in data:
            del data['items']
            
    return model_class(**data)

def convertir_devise(montant: float, devise_source: str, devise_cible: str, taux: float = None) -> float:
    """Convertit un montant d'une devise à une autre"""
    if devise_source == devise_cible:
        return montant
    
    if not taux:
        taux = TAUX_CHANGE.get(f"{devise_source}_TO_{devise_cible}", 1.0)
    
    return round(montant * taux, 2)

def calculate_subscription_end_date(start_date: datetime, billing_cycle: str = "annual") -> datetime:
    """Calcule la date de fin d'abonnement"""
    if billing_cycle == "annual":
        return start_date + timedelta(days=365)
    elif billing_cycle == "monthly":
        return start_date + timedelta(days=30)
    else:
        return start_date + timedelta(days=365)  # Default to annual

async def get_subscription_plan_by_id(plan_id: str) -> Optional[dict]:
    """Récupère un plan d'abonnement par ID"""
    # Try to find by UUID id first
    plan = await db.subscription_plans.find_one({"id": plan_id})
    
    # If not found, try to find by MongoDB _id
    if not plan:
        try:
            from bson import ObjectId
            plan = await db.subscription_plans.find_one({"_id": ObjectId(plan_id)})
        except:
            pass
    
    if plan:
        # Keep the original UUID id if it exists, otherwise use MongoDB _id
        if "id" not in plan and "_id" in plan:
            plan["id"] = str(plan["_id"])
        if "_id" in plan:
            del plan["_id"]
    return plan

async def get_subscription_plan_by_name(name: str) -> Optional[dict]:
    """Récupère un plan d'abonnement par nom"""
    plan = await db.subscription_plans.find_one({"name": {"$regex": f"^{name}$", "$options": "i"}})
    if plan:
        plan["id"] = str(plan["_id"]) if "_id" in plan else plan.get("id")
        if "_id" in plan:
            del plan["_id"]
    return plan

async def create_proforma_invoice_for_subscriptions(client_id: str, vehicle_subscriptions: List[dict], notes: str = "Proforma généré automatiquement pour abonnements véhicules") -> Optional[str]:
    """Crée une facture proforma pour les abonnements de véhicules"""
    if not vehicle_subscriptions:
        return None
    
    # Récupérer le client
    client = await db.clients.find_one({"id": client_id})
    if not client:
        raise HTTPException(status_code=404, detail="Client non trouvé")
    
    # Créer les lignes de facture pour chaque abonnement
    lignes_facture = []
    total_ht_usd = 0
    total_ht_fc = 0
    
    for subscription in vehicle_subscriptions:
        plan = await get_subscription_plan_by_id(subscription["plan_id"])
        if not plan:
            continue
            
        # Calculer les montants
        prix_unitaire_usd = plan["price_usd"]
        prix_unitaire_fc = plan.get("price_fc", convertir_devise(prix_unitaire_usd, "USD", "FC"))
        quantite = 1  # Une souscription par véhicule
        tva = 16.0  # TVA par défaut
        
        total_ligne_ht_usd = prix_unitaire_usd * quantite
        total_ligne_ht_fc = prix_unitaire_fc * quantite
        total_ligne_ttc_usd = total_ligne_ht_usd * (1 + tva / 100)
        total_ligne_ttc_fc = total_ligne_ht_fc * (1 + tva / 100)
        
        ligne = LigneProforma(
            service_id=plan["id"],
            nom_service=f"Abonnement {plan['name']} - Véhicule",
            quantite=quantite,
            prix_unitaire_usd=prix_unitaire_usd,
            prix_unitaire_fc=prix_unitaire_fc,
            devise="USD",
            tva=tva,
            total_ht_usd=total_ligne_ht_usd,
            total_ht_fc=total_ligne_ht_fc,
            total_ttc_usd=total_ligne_ttc_usd,
            total_ttc_fc=total_ligne_ttc_fc
        )
        
        lignes_facture.append(ligne)
        total_ht_usd += total_ligne_ht_usd
        total_ht_fc += total_ligne_ht_fc
    
    if not lignes_facture:
        return None
    
    # Calculer les totaux de la facture
    total_tva_usd = total_ht_usd * 0.16
    total_tva_fc = total_ht_fc * 0.16
    total_ttc_usd = total_ht_usd + total_tva_usd
    total_ttc_fc = total_ht_fc + total_tva_fc
    
    # Créer le proforma (rangé avec les autres proformas)
    nom_client = " ".join(filter(None, [client.get("nom"), client.get("postnom"), client.get("prenom")]))
    proforma = Proforma(
        id=str(uuid.uuid4()),
        numero=generate_proforma_number(),
        client_id=client["id"],
        client_nom=nom_client,
        client_email=client.get("email"),
        client_adresse=client.get("adresse", ""),
        devise="USD",
        lignes=lignes_facture,
        total_ht_usd=total_ht_usd,
        total_ht_fc=total_ht_fc,
        total_tva_usd=total_tva_usd,
        total_tva_fc=total_tva_fc,
        total_ttc_usd=total_ttc_usd,
        total_ttc_fc=total_ttc_fc,
        statut="brouillon",
        validite_jours=30,
        date_creation=datetime.now(),
        date_expiration=calculer_date_expiration(30),
        notes=notes
    )
    await db.proformas.insert_one(proforma.model_dump())

    return proforma.id

# Renouvellement : un proforma est préparé autant de jours avant la fin de l'abonnement
JOURS_AVANT_ECHEANCE = 15

async def generer_proformas_renouvellement(maintenant: Optional[datetime] = None) -> List[str]:
    """Prépare un proforma par client pour ses abonnements actifs en renouvellement automatique
    qui arrivent à échéance. Chaque échéance n'est traitée qu'une fois. Retourne les ids des proformas."""
    maintenant = maintenant or datetime.now()
    limite = maintenant + timedelta(days=JOURS_AVANT_ECHEANCE)
    par_client: Dict[str, List[dict]] = {}
    async for abonnement in db.vehicle_subscriptions.find({
        "status": "active", "auto_renewal": {"$ne": False}, "end_date": {"$lte": limite},
    }):
        if abonnement.get("renouvellement_pour") == abonnement["end_date"]:
            continue
        par_client.setdefault(abonnement["client_id"], []).append(abonnement)

    proformas = []
    for client_id, abonnements in par_client.items():
        # Un client archivé ne reçoit plus de proforma de renouvellement
        if not await db.clients.find_one({"id": client_id, "archive": {"$ne": True}}):
            continue
        echeance = min(a["end_date"] for a in abonnements)
        proforma_id = await create_proforma_invoice_for_subscriptions(
            client_id, abonnements, notes=f"Renouvellement d'abonnement (échéance du {echeance:%d/%m/%Y})"
        )
        if not proforma_id:
            continue
        await db.proformas.update_one({"id": proforma_id}, {"$set": {"renouvellement": True}})
        for a in abonnements:
            await db.vehicle_subscriptions.update_one({"_id": a["_id"]}, {"$set": {
                "renouvellement_pour": a["end_date"], "proforma_renouvellement_id": proforma_id,
                "last_invoice_id": proforma_id, "date_modified": datetime.now(),
            }})
        proformas.append(proforma_id)
    return proformas

async def boucle_renouvellements():
    """Vérifie les échéances au démarrage puis toutes les 6 heures"""
    while True:
        try:
            await generer_proformas_renouvellement()
        except Exception as e:
            print(f"⚠️ Renouvellements d'abonnements : {e}")
        await asyncio.sleep(6 * 3600)

async def init_subscription_plans():
    """Initialise les plans d'abonnement par défaut"""
    existing_plans = await db.subscription_plans.count_documents({})
    if existing_plans > 0:
        return
    
    default_plans = [
        {
            "id": str(uuid.uuid4()),
            "name": "Basic",
            "price_usd": 220.0,
            "price_fc": 616000.0,  # 220 * 2800
            "description": "Plan d'abonnement Basic pour maintenance de base",
            "features": [
                "Maintenance de base",
                "Vidange régulière", 
                "Contrôle pneus",
                "Support téléphonique"
            ],
            "is_active": True,
            "billing_cycle": "annual",
            "date_created": datetime.now(),
            "date_modified": datetime.now()
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Standard",
            "price_usd": 250.0,
            "price_fc": 700000.0,  # 250 * 2800
            "description": "Plan d'abonnement Standard avec services étendus",
            "features": [
                "Tout du plan Basic",
                "Diagnostic électronique",
                "Réparations mineures incluses",
                "Assistance routière 24h/7j",
                "Révision complète"
            ],
            "is_active": True,
            "billing_cycle": "annual",
            "date_created": datetime.now(),
            "date_modified": datetime.now()
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Premium",
            "price_usd": 350.0,
            "price_fc": 980000.0,  # 350 * 2800
            "description": "Plan d'abonnement Premium avec services complets",
            "features": [
                "Tout du plan Standard",
                "Réparations majeures incluses",
                "Pièces de rechange premium",
                "Service de collecte/livraison",
                "Véhicule de remplacement",
                "Maintenance préventive complète"
            ],
            "is_active": True,
            "billing_cycle": "annual",
            "date_created": datetime.now(),
            "date_modified": datetime.now()
        }
    ]
    
    await db.subscription_plans.insert_many(default_plans)
    print(f"✅ {len(default_plans)} plans d'abonnement créés")


@app.on_event("startup")
async def initialiser_donnees_de_base():
    """Crée les plans Basic/Standard/Premium s'ils n'existent pas encore"""
    await init_subscription_plans()
    await db.sessions.create_index("token")
    await charger_taux_change()
    asyncio.create_task(boucle_renouvellements())

# Authentication helper functions
def hash_password(password: str) -> str:
    """Hash un mot de passe"""
    return pwd_context.hash(password)

# Mots de passe trop simples : qui se connecte avec l'un d'eux doit en choisir un autre
MOTS_DE_PASSE_FAIBLES = {
    "123456", "1234567", "12345678", "123456789", "1234567890", "000000", "111111",
    "password", "motdepasse", "azerty", "qwerty", "fleetmaster",
}

def mot_de_passe_trop_simple(mot_de_passe: str, email: str = "") -> bool:
    mot = (mot_de_passe or "").strip().lower()
    return mot in MOTS_DE_PASSE_FAIBLES or (bool(email) and mot == email.split("@")[0].lower())

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Vérifie un mot de passe"""
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    """Crée un token JWT"""
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

def decode_token(token: str):
    """Décode un token JWT"""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        return None

async def get_user_by_email(email: str):
    """Récupère un utilisateur par email de façon sécurisée"""
    # Validation de l'email pour éviter l'injection
    if not email or "@" not in email or len(email) > 255:
        return None
    
    # Utiliser l'email tel quel sans manipulation dangereuse
    user = await db.users.find_one({"email": {"$eq": email}})
    if user:
        user["id"] = str(user["_id"]) if "_id" in user else user.get("id")
        if "_id" in user:
            del user["_id"]
    return user

async def _utilisateur_du_jeton(credentials: HTTPAuthorizationCredentials):
    """Récupère l'utilisateur actuel à partir du token avec validation renforcée"""
    try:
        if not credentials or not credentials.credentials:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token d'authentification manquant",
                headers={"WWW-Authenticate": "Bearer"},
            )
            
        token = credentials.credentials
        
        # Validation de base du format du token
        if not token or len(token) < 10:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token d'authentification invalide",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        payload = decode_token(token)
        # Un ancien jeton de réinitialisation ne vaut pas connexion
        if payload is not None and payload.get("type") == "password_reset":
            payload = None
        
        if payload is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token invalide ou expiré",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        email: str = payload.get("sub")
        if not email or "@" not in email:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token invalide - email manquant",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        user = await get_user_by_email(email)
        if user is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Utilisateur non trouvé",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        if not user.get("is_active", True):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Compte utilisateur désactivé"
            )

        # Refuser les sessions révoquées (déconnexion ou révocation par un admin)
        session = await db.sessions.find_one({"token": token}, {"is_revoked": 1, "last_active": 1})
        if session and session.get("is_revoked"):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Session révoquée, veuillez vous reconnecter",
                headers={"WWW-Authenticate": "Bearer"},
            )
        if session and datetime.utcnow() - session.get("last_active", datetime.utcnow()) > timedelta(minutes=5):
            await db.sessions.update_one({"_id": session["_id"]}, {"$set": {"last_active": datetime.utcnow()}})

        user["current_token"] = token
        return user
        
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token JWT invalide",
            headers={"WWW-Authenticate": "Bearer"},
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Erreur d'authentification",
            headers={"WWW-Authenticate": "Bearer"},
        )

# Droits cochables par personne : chaque module de l'application et les routes qu'il couvre.
# permissions[module] = True donne l'accès même si le rôle ne l'a pas, False le retire.
# Sans case cochée ou décochée, c'est le rôle qui décide (comme avant).
MODULES_DROITS = {
    "clients": ["/api/clients", "/api/vehicle-subscriptions"],
    "services": ["/api/services", "/api/categories"],
    "factures": ["/api/factures", "/api/devis", "/api/proformas"],
    "paiements": ["/api/paiements"],
    "missions": ["/api/missions", "/api/techniciens"],
    "sales": ["/api/opportunites", "/api/commandes", "/api/vente"],
    "caisse": ["/api/transactions"],
    "tools": ["/api/outils", "/api/equipements", "/api/entrepots", "/api/affectations",
              "/api/affectations-equipements", "/api/techniciens"],
    "reports": ["/api/rapports"],
    "simcards": ["/api/simcards"],
    "chauffeurs": ["/api/chauffeurs"],
}

def modules_du_chemin(chemin: str) -> List[str]:
    return [module for module, prefixes in MODULES_DROITS.items()
            if any(chemin == p or chemin.startswith(p + "/") for p in prefixes)]

# Deux cases par module : « module » pour l'accès (lecture), « module_gestion » pour enregistrer,
# modifier, encaisser… Sans case gestion cochée ou décochée, le rôle décide de la gestion.
SUFFIXE_GESTION = "_gestion"
METHODES_LECTURE = {"GET", "HEAD", "OPTIONS"}

def nettoyer_permissions(permissions: Optional[dict]) -> dict:
    """Ne garde que les modules connus (accès ou gestion), avec une valeur vrai/faux."""
    def connu(cle: str) -> bool:
        return cle in MODULES_DROITS or (cle.endswith(SUFFIXE_GESTION) and cle[:-len(SUFFIXE_GESTION)] in MODULES_DROITS)
    return {m: v for m, v in (permissions or {}).items() if connu(m) and isinstance(v, bool)}

def _droit_module(permissions: dict, module: str, ecriture: bool) -> Optional[bool]:
    acces = permissions.get(module)
    if not ecriture or acces is False:
        return acces
    gestion = permissions.get(module + SUFFIXE_GESTION)
    return gestion if isinstance(gestion, bool) else None

def droit_coche(user: dict, chemin: str, methode: str = "GET") -> Optional[bool]:
    """True si un droit coché ouvre cette route, False s'il la ferme, None si le rôle décide."""
    permissions = user.get("permissions") or {}
    ecriture = methode.upper() not in METHODES_LECTURE
    valeurs = [_droit_module(permissions, m, ecriture) for m in modules_du_chemin(chemin)]
    if True in valeurs:
        return True
    # Une route partagée par plusieurs modules ne se ferme que si tous sont décochés
    if valeurs and all(v is False for v in valeurs):
        return False
    return None

# Seules routes ouvertes tant que le mot de passe doit être changé
ROUTES_CHANGEMENT_MOT_DE_PASSE = {"/api/auth/me", "/api/auth/change-password", "/api/auth/logout"}

async def get_current_user(request: Request, credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Utilisateur connecté. Tant qu'il doit changer son mot de passe, seul ce changement lui est permis
    (la page de l'application ne suffit pas : l'API elle-même refuse le reste)."""
    user = await _utilisateur_du_jeton(credentials)
    if user.get("doit_changer_mot_de_passe") and request.url.path not in ROUTES_CHANGEMENT_MOT_DE_PASSE:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Changez votre mot de passe avant de continuer"
        )
    # Un module décoché pour cette personne lui est fermé, quel que soit son rôle (sauf admin)
    if user.get("role") != "admin" and droit_coche(user, request.url.path, getattr(request, "method", "GET")) is False:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Vous n'avez pas le droit d'accéder à ce module"
        )
    return user

def _verifier_acces(current_user: dict, chemin: str, required_roles: List[str], reserve: bool, methode: str = "GET"):
    droit = droit_coche(current_user, chemin, methode)
    if current_user.get("role", "utilisateur") in required_roles:
        return current_user
    # Les routes réservées à l'admin ou au support ne s'ouvrent jamais par un droit coché
    if droit is True and not reserve:
        return current_user
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Permissions insuffisantes")

def check_permissions(required_roles: List[str]):
    """Décorateur pour vérifier les permissions (rôle, puis droits cochés de la personne)"""
    reserve = set(required_roles) <= {"admin", "support"}
    def permission_checker(request: Request, current_user: dict = Depends(get_current_user)):
        return _verifier_acces(current_user, request.url.path, required_roles, reserve, getattr(request, "method", "GET"))
    return permission_checker

def check_permissions_with_admin_override(required_roles: List[str]):
    """Décorateur pour vérifier les permissions avec privilèges admin"""
    reserve = set(required_roles) <= {"admin", "support"}
    def permission_checker(request: Request, current_user: dict = Depends(get_current_user)):
        # Admin a tous les droits SAUF pour les endpoints support_only
        if current_user.get("role") == "admin":
            return current_user
        return _verifier_acces(current_user, request.url.path, required_roles, reserve, getattr(request, "method", "GET"))
    return permission_checker

# Fonctions helper pour les permissions spécifiques
def admin_only():
    """Seul l'admin peut accéder"""
    return check_permissions_with_admin_override(["admin"])

def manager_and_admin():
    """Managers et admins peuvent accéder"""
    return check_permissions_with_admin_override(["admin", "manager"])

def comptable_manager_admin():
    """Comptables, managers et admins peuvent accéder"""
    return check_permissions_with_admin_override(["admin", "manager", "comptable"])

def all_authenticated():
    """Tous les utilisateurs authentifiés peuvent accéder"""
    return check_permissions_with_admin_override(["admin", "manager", "comptable", "utilisateur", "support", "technicien"])

def support_only():
    """Seul le support peut accéder (sans override admin)"""
    return check_permissions(["support"])

def admin_support():
    """Admin et support peuvent accéder"""
    return check_permissions(["admin", "support"])

def manager_admin():
    """Manager et admin peuvent accéder"""
    return check_permissions(["manager", "admin"])

def technicien_manager_admin():
    """Technicien, manager et admin peuvent accéder"""
    return check_permissions(["technicien", "manager", "admin"])

def current_user_or_admin():
    """L'utilisateur actuel ou admin peut accéder"""
    def wrapper(current_user: dict = Depends(get_current_user)):
        return current_user
    return wrapper

def calculer_prix_produit(prix_base: float, devise_base: str, devise_cible: str, taux: float = None) -> float:
    """Calcule le prix d'un service dans la devise cible"""
    return convertir_devise(prix_base, devise_base, devise_cible, taux)

async def mettre_a_jour_stock(service_id: str, quantite_vendue: float, motif: str = "vente"):
    """Met à jour le stock d'un service et enregistre le mouvement"""
    service = await trouver_service(service_id)
    if not service or not service.get("gestion_stock", False):
        return
    
    stock_avant = service.get("stock_actuel", 0)
    nouveau_stock = max(0, stock_avant - int(quantite_vendue))
    
    # Mettre à jour le stock du service
    await db.services.update_one(
        {"_id": service["_id"]},
        {"$set": {"stock_actuel": nouveau_stock}}
    )
    
    # Enregistrer le mouvement de stock
    mouvement = {
        "id": str(uuid.uuid4()),
        "service_id": service_id,
        "type_mouvement": "sortie",
        "quantite": int(quantite_vendue),
        "stock_avant": stock_avant,
        "stock_après": nouveau_stock,
        "motif": motif,
        "date_mouvement": datetime.now()
    }
    
    await db.mouvements_services.insert_one(mouvement)

async def init_demo_data_safe():
    """Version sécurisée d'initialisation des données de démonstration - sans delete"""
    try:
        print("🔧 Initialisation sécurisée des données de démonstration...")
        
        # Vérifier s'il y a déjà des données avant d'en ajouter
        existing_clients = await db.clients.count_documents({})
        if existing_clients > 0:
            print(f"ℹ️ {existing_clients} clients déjà présents, pas d'initialisation de demo")
            return
            
        # Ajouter seulement des données de base sans delete
        # Taux de change par défaut
        existing_taux = await db.taux_change.count_documents({})
        if existing_taux == 0:
            taux_change = {
                "id": str(uuid.uuid4()),
                "devise_base": "USD",
                "devise_cible": "FC",
                "taux": 2800.0,
                "date_creation": datetime.now(),
                "actif": True
            }
            await db.taux_change.insert_one(taux_change)
            print("✅ Taux de change initialisé")
        
        print("✅ Initialisation sécurisée terminée")
        
    except Exception as e:
        print(f"⚠️ Erreur lors de l'initialisation sécurisée des données de demo: {e}")

async def init_demo_data():
    """Initialise des données de démonstration - DÉSACTIVÉ EN PRODUCTION"""
    # CETTE FONCTION EST DÉSACTIVÉE EN PRODUCTION CAR ELLE CONTIENT DES delete_many()
    # QUI NÉCESSITENT DES PERMISSIONS SPÉCIALES NON DISPONIBLES SUR MONGODB ATLAS
    print("⚠️ init_demo_data() est désactivée en production pour éviter les erreurs d'autorisation")
    return

async def init_entrepots_outils():
    """Initialise les entrepôts et outils de démonstration migrés de Laravel"""
    # Vérifier si les entrepôts existent déjà
    existing_entrepots = await db.entrepots.count_documents({})
    if existing_entrepots > 0:
        print(f"✅ {existing_entrepots} entrepôts déjà présents, saut de l'initialisation")
        return
    
    # Entrepôts migrés de Laravel
    demo_entrepots = [
        {
            "id": "f6c168b4-8c87-4e89-9df5-667baabcac84",
            "nom": "Entrepôt Principal",
            "description": "Entrepôt principal de stockage des outils",
            "adresse": "123 Rue de la Logistique, 75001 Paris",
            "responsable": "Marie Dupont",
            "capacite_max": 1000,
            "statut": "actif",
            "date_creation": datetime.now(),
            "date_modification": datetime.now()
        },
        {
            "id": "da893309-a6a8-4da6-a27a-94f3d573db09",
            "nom": "Entrepôt Nord",
            "description": "Entrepôt de la zone nord",
            "adresse": "456 Avenue du Nord, 59000 Lille",
            "responsable": "Pierre Martin",
            "capacite_max": 500,
            "statut": "actif",
            "date_creation": datetime.now(),
            "date_modification": datetime.now()
        },
        {
            "id": "822dba71-ccfe-46aa-b2ee-ecd523564139",
            "nom": "Entrepôt Sud",
            "description": "Entrepôt de la zone sud",
            "adresse": "789 Boulevard du Midi, 13000 Marseille",
            "responsable": "Sophie Bernard",
            "capacite_max": 750,
            "statut": "actif",
            "date_creation": datetime.now(),
            "date_modification": datetime.now()
        },
        {
            "id": "84f0fb52-cb8c-45a0-bdc2-3546034ef56c",
            "nom": "Entrepôt Central",
            "description": "Entrepôt de distribution centrale",
            "adresse": "321 Place Centrale, 69000 Lyon",
            "responsable": "Michel Leroy",
            "capacite_max": 800,
            "statut": "actif",
            "date_creation": datetime.now(),
            "date_modification": datetime.now()
        },
        {
            "id": "6e863716-e762-455a-8dbe-8d398bc55908",
            "nom": "Entrepôt Ouest",
            "description": "Entrepôt de la zone ouest", 
            "adresse": "654 Rue de l'Océan, 44000 Nantes",
            "responsable": "Anne Moreau",
            "capacite_max": 400,
            "statut": "actif",
            "date_creation": datetime.now(),
            "date_modification": datetime.now()
        },
        {
            "id": "e7a53a22-323f-4ddc-b9e4-464b5118767a",
            "nom": "Entrepôt Est",
            "description": "Entrepôt de la zone est",
            "adresse": "987 Avenue de l'Est, 67000 Strasbourg", 
            "responsable": "Laurent Petit",
            "capacite_max": 600,
            "statut": "actif",
            "date_creation": datetime.now(),
            "date_modification": datetime.now()
        },
        {
            "id": "00ba3084-07aa-4cfd-9e89-884161ccb9e2",
            "nom": "Entrepôt de Réparation",
            "description": "Entrepôt spécialisé pour les outils en réparation",
            "adresse": "147 Rue de la Réparation, 31000 Toulouse",
            "responsable": "Claire Durand",
            "capacite_max": 200,
            "statut": "maintenance",
            "date_creation": datetime.now(),
            "date_modification": datetime.now()
        },
        {
            "id": "6f7521f0-2f3b-47f1-8a0d-b11c20bb4e3b",
            "nom": "Entrepôt Temporaire",
            "description": "Entrepôt temporaire pour surplus",
            "adresse": "258 Chemin Temporaire, 35000 Rennes",
            "responsable": "Jean Rousseau",
            "capacite_max": 300,
            "statut": "inactif",
            "date_creation": datetime.now(),
            "date_modification": datetime.now()
        }
    ]
    
    await db.entrepots.insert_many(demo_entrepots)
    print(f"✅ {len(demo_entrepots)} entrepôts créés")
    
    # Créer quelques outils de démonstration
    demo_outils = [
        {
            "id": str(uuid.uuid4()),
            "nom": "Marteau Test",
            "description": "Marteau de test pour démonstration",
            "reference": "MT-001",
            "entrepot_id": "84f0fb52-cb8c-45a0-bdc2-3546034ef56c",  # Entrepôt Central
            "entrepot_nom": "Entrepôt Central",
            "quantite_stock": 10,
            "quantite_disponible": 10,
            "prix_unitaire_usd": 25.50,
            "fournisseur": "Fournisseur Test",
            "etat": "neuf",
            "date_creation": datetime.now(),
            "date_modification": datetime.now()
        },
        {
            "id": str(uuid.uuid4()),
            "nom": "Perceuse électrique",
            "description": "Perceuse électrique professionnelle",
            "reference": "PE-002",
            "entrepot_id": "f6c168b4-8c87-4e89-9df5-667baabcac84",  # Entrepôt Principal
            "entrepot_nom": "Entrepôt Principal",
            "quantite_stock": 5,
            "quantite_disponible": 5,
            "prix_unitaire_usd": 120.00,
            "fournisseur": "Bosch Professional",
            "etat": "neuf",
            "date_creation": datetime.now(),
            "date_modification": datetime.now()
        }
    ]
    
    await db.outils.insert_many(demo_outils)
    print(f"✅ {len(demo_outils)} outils de démonstration créés")

# Routes d'authentification
@app.post("/api/auth/login", response_model=Token)
async def login(user_data: UserLogin):
    """Connexion utilisateur"""
    try:
        if db is None:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Service de base de données non disponible"
            )
        
        user = await get_user_by_email(user_data.email)
        
        if not user or not verify_password(user_data.password, user["hashed_password"]):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Email ou mot de passe incorrect",
                headers={"WWW-Authenticate": "Bearer"},
            )
        
        if not user.get("is_active", True):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Compte utilisateur désactivé"
            )
        
        # Première connexion ou mot de passe trop simple : changement obligatoire
        doit_changer = bool(user.get("doit_changer_mot_de_passe")) or mot_de_passe_trop_simple(user_data.password, user["email"])
        user["doit_changer_mot_de_passe"] = doit_changer

        # Mettre à jour la dernière connexion
        try:
            await db.users.update_one(
                {"email": user["email"]},
                {"$set": {"derniere_connexion": datetime.now(), "doit_changer_mot_de_passe": doit_changer}}
            )
        except Exception as update_error:
            print(f"Warning: Could not update last login: {update_error}")
        
        # Configuration de l'expiration basée sur remember_me
        if user_data.remember_me:
            expires_delta = timedelta(days=30)
        else:
            expires_delta = timedelta(hours=12)
            
        access_token = create_access_token(data={"sub": user["email"]}, expires_delta=expires_delta)
        
        # Enregistrer la session en base de données
        session_doc = {
            "user_id": str(user.get("_id", "")),
            "user_email": user["email"],
            "token": access_token,
            "created_at": datetime.utcnow(),
            "last_active": datetime.utcnow(),
            "expires_at": datetime.utcnow() + expires_delta,
            "is_revoked": False
        }
        await db.sessions.insert_one(session_doc)
        
        # Retourner le token avec les infos utilisateur (sans le mot de passe)
        user_info = {k: v for k, v in user.items() if k != "hashed_password"}
        
        return {
            "access_token": access_token,
            "token_type": "bearer",
            "user": user_info
        }
    except HTTPException:
        raise
    except Exception as e:
        print(f"Login error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de la connexion: {str(e)}"
        )

@app.get("/api/auth/me")
async def get_current_user_info(current_user: dict = Depends(get_current_user)):
    """Récupère les informations de l'utilisateur connecté"""
    user_info = {k: v for k, v in current_user.items() if k not in ("hashed_password", "current_token")}
    return user_info

@app.post("/api/auth/logout")
async def logout(current_user: dict = Depends(get_current_user)):
    """Déconnexion utilisateur"""
    token = current_user.get("current_token")
    if token:
        await db.sessions.update_many(
            {"token": token},
            {"$set": {"is_revoked": True}}
        )
    return {"message": "Déconnexion réussie"}

@app.get("/api/sessions")
async def get_sessions(current_user: dict = Depends(check_permissions(["admin"]))):
    """Sessions actives (Admin) - le jeton n'est jamais renvoyé en entier"""
    sessions = []
    query = {"is_revoked": False, "expires_at": {"$gt": datetime.utcnow()}}
    async for s in db.sessions.find(query).sort("last_active", -1):
        sessions.append({
            "id": str(s["_id"]),
            "user_email": s.get("user_email"),
            # Dates stockées en UTC sans fuseau : le préciser pour l'affichage
            "created_at": s["created_at"].isoformat() + "Z" if s.get("created_at") else None,
            "last_active": s["last_active"].isoformat() + "Z" if s.get("last_active") else None,
            "token": (s.get("token") or "")[:12] + "…",
            "courante": s.get("token") == current_user.get("current_token"),
        })
    return sessions

@app.delete("/api/sessions/{session_id}")
async def revoke_session(session_id: str, current_user: dict = Depends(check_permissions(["admin"]))):
    """Révoque une session (Admin)"""
    if not ObjectId.is_valid(session_id):
        raise HTTPException(status_code=404, detail="Session non trouvée")
    result = await db.sessions.update_one({"_id": ObjectId(session_id)}, {"$set": {"is_revoked": True}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Session non trouvée")
    return {"message": "Session révoquée"}

@app.put("/api/auth/profile")
async def update_profile(profile_data: dict, current_user: dict = Depends(get_current_user)):
    """Met à jour le profil de l'utilisateur connecté"""
    try:
        update_fields = {}
        allowed_fields = ["nom", "prenom", "telephone"]
        
        for field in allowed_fields:
            if field in profile_data:
                update_fields[field] = profile_data[field]
        
        # Mise à jour de l'email (vérifier unicité)
        if "email" in profile_data and profile_data["email"] != current_user.get("email"):
            existing_user = await db.users.find_one({"email": profile_data["email"]})
            if existing_user:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Cet email est déjà utilisé par un autre compte"
                )
            update_fields["email"] = profile_data["email"]
        
        if update_fields:
            await db.users.update_one(
                {"email": current_user["email"]},
                {"$set": update_fields}
            )
        
        return {"message": "Profil mis à jour avec succès"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de la mise à jour du profil: {str(e)}"
        )

@app.post("/api/auth/upload-avatar")
async def upload_own_avatar(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    """Uploader sa propre photo de profil"""
    from uuid import uuid4
    from datetime import timezone
    try:
        os.makedirs(uploads_dir, exist_ok=True)
        
        allowed_extensions = ['jpg', 'jpeg', 'png', 'gif', 'webp']
        file_extension = file.filename.split('.')[-1].lower() if '.' in file.filename else 'png'
        if file_extension not in allowed_extensions:
            raise HTTPException(status_code=400, detail=f"Type de fichier non autorisé. Extensions autorisées: {', '.join(allowed_extensions)}")
        
        filename = f"avatar_{uuid4()}.{file_extension}"
        file_path = os.path.join(uploads_dir, filename)
        
        content = await file.read()
        with open(file_path, "wb") as buffer:
            buffer.write(content)
        
        avatar_url = f"/api/uploads/{filename}"
        
        await db.users.update_one(
            {"email": current_user["email"]},
            {"$set": {"avatar_url": avatar_url}}
        )
        
        return {"avatar_url": avatar_url, "message": "Avatar uploadé avec succès"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de l'upload: {str(e)}")


@app.post("/api/users/{user_id}/upload-avatar")
async def upload_user_avatar(user_id: str, file: UploadFile = File(...), current_user: dict = Depends(manager_and_admin())):
    """Uploader la photo de profil d'un utilisateur (Admin/Manager)"""
    from uuid import uuid4
    from datetime import timezone
    try:
        # Check if user exists
        user = await db.users.find_one({"_id": ObjectId(user_id)})
        if not user:
            # Fallback search by id
            user = await db.users.find_one({"id": user_id})
        if not user:
            raise HTTPException(status_code=404, detail="Utilisateur non trouvé")
            
        os.makedirs(uploads_dir, exist_ok=True)
        
        allowed_extensions = ['jpg', 'jpeg', 'png', 'gif', 'webp']
        file_extension = file.filename.split('.')[-1].lower() if '.' in file.filename else 'png'
        if file_extension not in allowed_extensions:
            raise HTTPException(status_code=400, detail=f"Type de fichier non autorisé. Extensions autorisées: {', '.join(allowed_extensions)}")
        
        filename = f"avatar_{uuid4()}.{file_extension}"
        file_path = os.path.join(uploads_dir, filename)
        
        content = await file.read()
        with open(file_path, "wb") as buffer:
            buffer.write(content)
        
        avatar_url = f"/api/uploads/{filename}"
        
        await db.users.update_one(
            {"_id": user["_id"]},
            {"$set": {"avatar_url": avatar_url}}
        )
        
        return {"avatar_url": avatar_url, "message": "Avatar uploadé avec succès"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de l'upload: {str(e)}")

@app.put("/api/auth/change-password")
async def change_password(password_data: dict, current_user: dict = Depends(get_current_user)):
    """Change le mot de passe de l'utilisateur connecté"""
    try:
        current_password = password_data.get("current_password")
        new_password = password_data.get("new_password")
        
        if not current_password or not new_password:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Les mots de passe actuel et nouveau sont requis"
            )
        
        # Vérifier le mot de passe actuel
        if not verify_password(current_password, current_user.get("hashed_password", "")):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Le mot de passe actuel est incorrect"
            )
        
        # Vérifier la longueur du nouveau mot de passe
        if len(new_password) < 6:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Le nouveau mot de passe doit contenir au moins 6 caractères"
            )
        if new_password == current_password:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Le nouveau mot de passe doit être différent de l'actuel"
            )
        if mot_de_passe_trop_simple(new_password, current_user["email"]):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Ce mot de passe est trop simple, choisissez-en un autre"
            )
        
        # Hasher et sauvegarder le nouveau mot de passe
        new_hashed_password = pwd_context.hash(new_password)
        await db.users.update_one(
            {"email": current_user["email"]},
            {"$set": {"hashed_password": new_hashed_password, "doit_changer_mot_de_passe": False}}
        )
        # Fermer les autres sessions ouvertes avec l'ancien mot de passe
        await db.sessions.update_many(
            {"user_email": current_user["email"], "token": {"$ne": current_user.get("current_token")}},
            {"$set": {"is_revoked": True}}
        )
        
        return {"message": "Mot de passe modifié avec succès"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors du changement de mot de passe: {str(e)}"
        )

# Routes de gestion des utilisateurs (Admin et Support)
@app.get("/api/users", response_model=List[User])
async def get_users(current_user: dict = Depends(admin_support())):
    """Récupérer tous les utilisateurs (Admin et Support seulement)"""
    users = []
    async for user in db.users.find().sort("date_creation", -1):
        user["id"] = str(user["_id"]) if "_id" in user else user.get("id")
        if "_id" in user:
            del user["_id"]
        # Retirer le mot de passe hashé
        user_without_password = {k: v for k, v in user.items() if k != "hashed_password"}
        users.append(User(**user_without_password))
    return users

async def _trouver_outil_brut(outil_id: str):
    outil = await db.outils.find_one({"$or": [{"id": outil_id}, {"_id": outil_id}]})
    if not outil and ObjectId.is_valid(outil_id):
        outil = await db.outils.find_one({"_id": ObjectId(outil_id)})
    return outil

async def _trouver_technicien(technicien_id: Optional[str]):
    """Retourne le technicien (rôle « technicien ») correspondant à cet identifiant, ou None."""
    if not technicien_id:
        return None
    technicien = await db.users.find_one({"$or": [{"id": technicien_id}, {"_id": technicien_id}], "role": "technicien"})
    if not technicien:
        try:
            technicien = await db.users.find_one({"_id": ObjectId(technicien_id), "role": "technicien"})
        except Exception:
            technicien = None
    return technicien

def _nom_technicien(technicien: dict) -> str:
    return f"{technicien.get('prenom') or ''} {technicien.get('nom') or ''}".strip() or technicien.get("email", "")

async def _exiger_technicien(technicien_id: Optional[str]) -> dict:
    technicien = await _trouver_technicien(technicien_id)
    if not technicien:
        raise HTTPException(status_code=400, detail="Choisissez un technicien valide")
    return technicien

@app.get("/api/techniciens", response_model=List[User])
async def get_techniciens(current_user: dict = Depends(technicien_manager_admin())):
    """Liste des techniciens, pour assigner les missions et affecter outils et équipements"""
    techniciens = []
    async for user in db.users.find({"role": "technicien"}).sort("nom", 1):
        user["id"] = str(user.pop("_id"))
        techniciens.append(User(**{k: v for k, v in user.items() if k != "hashed_password"}))
    return techniciens

@app.post("/api/users", response_model=User)
async def create_user(
    user_data: UserCreate,
    current_user: dict = Depends(admin_support())
):
    """Créer un nouvel utilisateur (Admin et Support seulement)"""
    # Vérifier si l'email existe déjà
    existing_user = await get_user_by_email(user_data.email)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Un utilisateur avec cet email existe déjà"
        )
    
    # Créer le nouvel utilisateur
    user_dict = user_data.model_dump()
    user_dict["id"] = str(uuid.uuid4())
    user_dict["hashed_password"] = hash_password(user_dict.pop("password"))
    user_dict["date_creation"] = datetime.now()
    user_dict["is_active"] = True
    user_dict["derniere_connexion"] = None
    user_dict["doit_changer_mot_de_passe"] = True  # le mot de passe vient de l'admin
    user_dict["permissions"] = nettoyer_permissions(user_dict.get("permissions"))
    
    await db.users.insert_one(user_dict)
    
    # Retourner l'utilisateur sans le mot de passe
    return User(**{k: v for k, v in user_dict.items() if k != "hashed_password"})

@app.get("/api/users/{user_id}", response_model=User)
async def get_user(
    user_id: str,
    current_user: dict = Depends(admin_support())
):
    """Récupérer un utilisateur spécifique (Admin et Support seulement)"""
    try:
        # Essayer avec l'ID standard ou MongoDB ObjectId
        user = await db.users.find_one({"$or": [{"id": user_id}, {"_id": user_id}]})
        if not user:
            try:
                user = await db.users.find_one({"_id": ObjectId(user_id)})
            except:
                pass
        
        if not user:
            raise HTTPException(status_code=404, detail="Utilisateur non trouvé")
        
        # Transformer l'ID MongoDB en ID string si nécessaire
        user["id"] = str(user["_id"]) if "_id" in user else user.get("id")
        if "_id" in user:
            del user["_id"]
        
        # Retourner sans le mot de passe
        user_without_password = {k: v for k, v in user.items() if k != "hashed_password"}
        return User(**user_without_password)
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la récupération de l'utilisateur: {str(e)}")

@app.put("/api/users/{user_id}", response_model=User)
async def update_user(
    user_id: str,
    user_update: UserUpdate,
    current_user: dict = Depends(check_permissions(["admin"]))
):
    """Mettre à jour un utilisateur (Admin seulement)"""
    update_data = {k: v for k, v in user_update.model_dump().items() if v is not None}
    if "permissions" in update_data:
        update_data["permissions"] = nettoyer_permissions(update_data["permissions"])
    
    if not update_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Aucune donnée à mettre à jour"
        )
    
    result = await db.users.update_one(
        {"$or": [{"id": user_id}, {"_id": user_id}]},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        try:
            result = await db.users.update_one(
                {"_id": ObjectId(user_id)},
                {"$set": update_data}
            )
        except:
            pass
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Utilisateur non trouvé")
    
    # Récupérer l'utilisateur mis à jour
    return await get_user(user_id, current_user)

@app.delete("/api/users/{user_id}")
async def delete_user(
    user_id: str,
    current_user: dict = Depends(check_permissions(["admin"]))
):
    """Supprimer un utilisateur (Admin seulement)"""
    # Empêcher la suppression de son propre compte
    if user_id == current_user.get("id"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Vous ne pouvez pas supprimer votre propre compte"
        )
    
    result = await db.users.delete_one({"$or": [{"id": user_id}, {"_id": user_id}]})
    
    if result.deleted_count == 0:
        try:
            result = await db.users.delete_one({"_id": ObjectId(user_id)})
        except:
            pass
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Utilisateur non trouvé")
    
    return {"message": "Utilisateur supprimé avec succès"}

# ===== Mot de passe oublié =====
# Un lien à usage unique (1 heure) envoyé par e-mail quand le serveur d'envoi est configuré (variables SMTP_*).
# Sans serveur d'envoi, la demande est transmise aux administrateurs, qui donnent un mot de passe provisoire.
DUREE_LIEN_REINITIALISATION = timedelta(hours=1)
DELAI_ENTRE_DEMANDES = timedelta(minutes=2)

def _hacher_jeton(jeton: str) -> str:
    return hashlib.sha256(jeton.encode()).hexdigest()

def envoi_email_configure() -> bool:
    return bool(os.environ.get("SMTP_HOST") and os.environ.get("SMTP_FROM"))

def _envoyer_email(destinataire: str, sujet: str, texte: str):
    """Envoie un e-mail texte par le serveur SMTP configuré (port 465 : SSL, sinon STARTTLS si possible)."""
    message = EmailMessage()
    message["From"] = os.environ["SMTP_FROM"]
    message["To"] = destinataire
    message["Subject"] = sujet
    message.set_content(texte)
    hote, port = os.environ["SMTP_HOST"], int(os.environ.get("SMTP_PORT") or 587)
    utilisateur, mot_de_passe = os.environ.get("SMTP_USER"), os.environ.get("SMTP_PASSWORD")
    if port == 465:
        serveur = smtplib.SMTP_SSL(hote, port, timeout=20)
    else:
        serveur = smtplib.SMTP(hote, port, timeout=20)
        serveur.ehlo()
        if serveur.has_extn("starttls"):
            serveur.starttls()
            serveur.ehlo()
    with serveur:
        if utilisateur:
            serveur.login(utilisateur, mot_de_passe or "")
        serveur.send_message(message)

def _adresse_application(request: Request) -> str:
    return (os.environ.get("APP_URL") or request.headers.get("origin") or str(request.base_url)).rstrip("/")

def _verifier_nouveau_mot_de_passe(mot_de_passe: str, email: str):
    if len(mot_de_passe or "") < 6:
        raise HTTPException(status_code=400, detail="Le nouveau mot de passe doit contenir au moins 6 caractères")
    if mot_de_passe_trop_simple(mot_de_passe, email):
        raise HTTPException(status_code=400, detail="Ce mot de passe est trop simple, choisissez-en un autre")

async def _remplacer_mot_de_passe(email: str, mot_de_passe: str, provisoire: bool):
    """Nouveau mot de passe ; les sessions ouvertes avec l'ancien sont fermées."""
    await db.users.update_one({"email": email}, {"$set": {
        "hashed_password": hash_password(mot_de_passe), "doit_changer_mot_de_passe": provisoire}})
    await db.sessions.update_many({"user_email": email}, {"$set": {"is_revoked": True}})

@app.post("/api/auth/reset-password")
async def reset_password_request(reset_data: PasswordReset, request: Request):
    """Mot de passe oublié : lien par e-mail, ou demande transmise aux administrateurs.
    La réponse est la même que le compte existe ou non."""
    mode = "email" if envoi_email_configure() else "admin"
    reponse = {"mode": mode, "message": (
        "Si ce compte existe, un lien de réinitialisation vient d'être envoyé à cette adresse e-mail (valable 1 heure)."
        if mode == "email" else
        "Si ce compte existe, votre demande a été transmise à un administrateur, qui vous donnera un mot de passe provisoire.")}
    user = await get_user_by_email(reset_data.email.strip())
    if not user or not user.get("is_active", True):
        return reponse
    maintenant = datetime.now()
    # Une demande toutes les deux minutes au plus par compte
    if await db.reinitialisations_mdp.find_one({"email": user["email"], "date_demande": {"$gt": maintenant - DELAI_ENTRE_DEMANDES}}):
        return reponse
    jeton = secrets.token_urlsafe(32)
    demande = {
        "id": str(uuid.uuid4()), "email": user["email"], "nom": _nom_technicien(user), "role": user.get("role"),
        "jeton_hash": _hacher_jeton(jeton), "date_demande": maintenant,
        "expire": maintenant + DUREE_LIEN_REINITIALISATION, "statut": "en_attente", "mode": mode,
    }
    await db.reinitialisations_mdp.insert_one(demande)
    if mode == "email":
        lien = f"{_adresse_application(request)}/?reinitialisation={jeton}"
        try:
            await asyncio.to_thread(_envoyer_email, user["email"], "FleetMaster : réinitialisation du mot de passe",
                f"Bonjour {demande['nom'] or ''},\n\n"
                f"Pour choisir un nouveau mot de passe, ouvrez ce lien (valable 1 heure, une seule fois) :\n{lien}\n\n"
                "Si vous n'avez rien demandé, ignorez ce message : votre mot de passe reste inchangé.\n")
        except Exception as erreur:
            # L'envoi a échoué : la demande reste visible des administrateurs
            print(f"Envoi de l'e-mail de réinitialisation impossible pour {user['email']}: {erreur}")
            await db.reinitialisations_mdp.update_one({"id": demande["id"]}, {"$set": {"mode": "admin", "erreur_envoi": str(erreur)[:200]}})
    return reponse

@app.post("/api/auth/reset-password/confirm")
async def reset_password_confirm(reset_data: PasswordResetConfirm):
    """Nouveau mot de passe choisi depuis le lien reçu par e-mail (usage unique)"""
    demande = await db.reinitialisations_mdp.find_one({"jeton_hash": _hacher_jeton(reset_data.token or ""), "statut": "en_attente"})
    if not demande or demande["expire"] < datetime.now():
        raise HTTPException(status_code=400, detail="Ce lien n'est plus valable : refaites une demande depuis la page de connexion")
    _verifier_nouveau_mot_de_passe(reset_data.new_password, demande["email"])
    await _remplacer_mot_de_passe(demande["email"], reset_data.new_password, provisoire=False)
    # Le lien ne sert qu'une fois ; les autres demandes du compte sont closes aussi
    await db.reinitialisations_mdp.update_many({"email": demande["email"], "statut": "en_attente"},
                                              {"$set": {"statut": "traitee", "date_traitement": datetime.now(), "traitee_par": "lien e-mail"}})
    return {"message": "Mot de passe réinitialisé : vous pouvez vous connecter"}

@app.get("/api/auth/demandes-reinitialisation")
async def demandes_reinitialisation(current_user: dict = Depends(check_permissions(["admin"]))):
    """Demandes « mot de passe oublié » en attente d'un administrateur (une par compte, 7 derniers jours)"""
    demandes = {}
    curseur = db.reinitialisations_mdp.find({"statut": "en_attente", "date_demande": {"$gt": datetime.now() - timedelta(days=7)}})
    async for d in curseur.sort("date_demande", -1):
        if d["email"] not in demandes:
            demandes[d["email"]] = {k: d.get(k) for k in ("id", "email", "nom", "role", "date_demande", "mode", "erreur_envoi")}
    return list(demandes.values())

@app.post("/api/auth/demandes-reinitialisation/{demande_id}/traiter")
async def traiter_demande_reinitialisation(demande_id: str, current_user: dict = Depends(check_permissions(["admin"]))):
    """L'administrateur donne un mot de passe provisoire (affiché une fois), à changer à la prochaine connexion"""
    demande = await db.reinitialisations_mdp.find_one({"id": demande_id, "statut": "en_attente"})
    if not demande or not await get_user_by_email(demande["email"]):
        raise HTTPException(status_code=404, detail="Demande introuvable ou déjà traitée")
    provisoire = "".join(secrets.choice("ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789") for _ in range(10))
    await _remplacer_mot_de_passe(demande["email"], provisoire, provisoire=True)
    await db.reinitialisations_mdp.update_many({"email": demande["email"], "statut": "en_attente"}, {"$set": {
        "statut": "traitee", "date_traitement": datetime.now(), "traitee_par": current_user.get("email")}})
    return {"email": demande["email"], "nom": demande.get("nom"), "mot_de_passe_provisoire": provisoire}

@app.delete("/api/auth/demandes-reinitialisation/{demande_id}")
async def ignorer_demande_reinitialisation(demande_id: str, current_user: dict = Depends(check_permissions(["admin"]))):
    """Ignorer une demande (le mot de passe ne change pas)"""
    demande = await db.reinitialisations_mdp.find_one({"id": demande_id})
    if not demande:
        raise HTTPException(status_code=404, detail="Demande introuvable")
    await db.reinitialisations_mdp.update_many({"email": demande["email"], "statut": "en_attente"}, {"$set": {
        "statut": "ignoree", "date_traitement": datetime.now(), "traitee_par": current_user.get("email")}})
    return {"message": "Demande ignorée"}

# Routes Taux de change
class TauxChangeMiseAJour(BaseModel):
    taux: float


@app.get("/api/taux-change", response_model=TauxChange)
async def get_taux_change():
    taux = await _taux_actif()
    if not taux:
        return TauxChange(taux=TAUX_CHANGE["USD_TO_FC"])
    # Garde le calcul aligné sur la base (autre processus, modification depuis un autre serveur)
    _appliquer_taux(taux["taux"])
    taux = dict(taux)
    taux["id"] = taux.get("id") or str(taux.get("_id"))
    taux.pop("_id", None)
    return TauxChange(**taux)


@app.put("/api/taux-change", response_model=TauxChange)
async def update_taux_change(donnees: TauxChangeMiseAJour, current_user: dict = Depends(admin_support())):
    """Mettre à jour le taux de change (francs pour 1 USD) - Admin et Support uniquement"""
    return TauxChange(**await enregistrer_taux_change(donnees.taux, current_user))


@app.get("/api/taux-change/historique")
async def historique_taux_change(current_user: dict = Depends(admin_support())):
    """Les 20 derniers taux enregistrés, du plus récent au plus ancien"""
    lignes = await db.taux_change.find({}, {"_id": 0}).sort("date_creation", -1).to_list(20)
    return [{"taux": l.get("taux"), "date_creation": l.get("date_creation"), "modifie_par": l.get("modifie_par"),
             "actif": l.get("actif", False)} for l in lignes]


# ==========================================
# Routes Cartes SIM
# ==========================================
@app.get("/api/simcards", response_model=List[SimCard])
async def get_simcards(current_user: dict = Depends(all_authenticated())):
    simcards = []
    async for sim in db.simcards.find():
        sim["id"] = str(sim.pop("_id"))
        simcards.append(SimCard(**sim))
    return simcards

@app.post("/api/simcards", response_model=SimCard)
async def create_simcard(simcard: SimCard, current_user: dict = Depends(technicien_manager_admin())):
    """Enregistrer une carte SIM - Technicien (sur le terrain), Manager et Admin"""
    simcard.numero = simcard.numero.strip()
    if not simcard.numero:
        raise HTTPException(status_code=400, detail="Saisissez le numéro de la carte SIM")
    if await db.simcards.find_one({"numero": simcard.numero}):
        raise HTTPException(status_code=400, detail="Cette carte SIM est déjà enregistrée")
    if current_user.get("role") == "technicien":
        simcard.enregistre_par = _nom_technicien(current_user) or current_user.get("email")
    sim_dict = simcard.model_dump(by_alias=True, exclude={"id"})
    result = await db.simcards.insert_one(sim_dict)
    sim_dict.pop("_id", None)
    sim_dict["id"] = str(result.inserted_id)
    return SimCard(**sim_dict)

@app.put("/api/simcards/{sim_id}", response_model=SimCard)
async def update_simcard(sim_id: str, simcard: SimCard, current_user: dict = Depends(manager_and_admin())):
    sim_dict = simcard.model_dump(by_alias=True, exclude={"id"})
    result = await db.simcards.update_one({"_id": ObjectId(sim_id)}, {"$set": sim_dict})
    if result.modified_count == 0 and result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Carte SIM non trouvee")
    sim_dict["id"] = sim_id
    return SimCard(**sim_dict)

@app.delete("/api/simcards/{sim_id}")
async def delete_simcard(sim_id: str, current_user: dict = Depends(check_permissions(["admin"]))):
    result = await db.simcards.delete_one({"_id": ObjectId(sim_id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Carte SIM non trouvee")
    return {"message": "Carte SIM supprimee avec succes"}

# ==========================================
# Routes Chauffeurs
# ==========================================
@app.get("/api/chauffeurs", response_model=List[Chauffeur])
async def get_chauffeurs(current_user: dict = Depends(all_authenticated())):
    chauffeurs = []
    async for chauff in db.chauffeurs.find():
        chauff["id"] = str(chauff.pop("_id"))
        chauffeurs.append(Chauffeur(**chauff))
    return chauffeurs

@app.post("/api/chauffeurs", response_model=Chauffeur)
async def create_chauffeur(chauffeur: Chauffeur, current_user: dict = Depends(technicien_manager_admin())):
    """Enregistrer un chauffeur - Technicien (sur le terrain), Manager et Admin"""
    chauffeur.numero_puce_demarrage = chauffeur.numero_puce_demarrage.strip()
    if not chauffeur.numero_puce_demarrage:
        raise HTTPException(status_code=400, detail="Saisissez le numéro de la puce de démarrage")
    if await db.chauffeurs.find_one({"numero_puce_demarrage": chauffeur.numero_puce_demarrage}):
        raise HTTPException(status_code=400, detail="Cette puce de démarrage est déjà attribuée à un chauffeur")
    if current_user.get("role") == "technicien":
        chauffeur.enregistre_par = _nom_technicien(current_user) or current_user.get("email")
    chauff_dict = chauffeur.model_dump(by_alias=True, exclude={"id"})
    result = await db.chauffeurs.insert_one(chauff_dict)
    chauff_dict.pop("_id", None)
    chauff_dict["id"] = str(result.inserted_id)
    return Chauffeur(**chauff_dict)

@app.put("/api/chauffeurs/{chauff_id}", response_model=Chauffeur)
async def update_chauffeur(chauff_id: str, chauffeur: Chauffeur, current_user: dict = Depends(manager_and_admin())):
    chauff_dict = chauffeur.model_dump(by_alias=True, exclude={"id"})
    result = await db.chauffeurs.update_one({"_id": ObjectId(chauff_id)}, {"$set": chauff_dict})
    if result.modified_count == 0 and result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Chauffeur non trouve")
    chauff_dict["id"] = chauff_id
    return Chauffeur(**chauff_dict)

@app.delete("/api/chauffeurs/{chauff_id}")
async def delete_chauffeur(chauff_id: str, current_user: dict = Depends(check_permissions(["admin"]))):
    result = await db.chauffeurs.delete_one({"_id": ObjectId(chauff_id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Chauffeur non trouve")
    return {"message": "Chauffeur supprime avec succes"}

# Routes Clients (Manager et Admin)
@app.get("/api/clients", response_model=List[Client])
async def get_clients(current_user: dict = Depends(all_authenticated())):
    """Récupérer tous les clients - Tous les utilisateurs authentifiés"""
    clients = []
    en_cours = await clients_avec_abonnement_en_cours()
    async for client in db.clients.find():
        # Les abonnements portent l'id d'origine du client (avant normalisation)
        id_abonnements = client.get("id") or str(client.get("_id"))
        # Normaliser les données pour compatibilité ancien/nouveau schéma
        client = normalize_client(dict(client))
        client["abonnement_actif"] = id_abonnements in en_cours
        try:
            clients.append(Client(**client))
        except Exception as e:
            print(f"Erreur normalisation client {client.get('id', 'unknown')}: {e}")
            continue
    return clients

@app.get("/api/clients/{client_id}", response_model=Client)
async def get_client(client_id: str, current_user: dict = Depends(all_authenticated())):
    """Récupérer un client spécifique - Tous les utilisateurs authentifiés"""
    # Chercher par id UUID d'abord
    client = await db.clients.find_one({"id": client_id})
    
    # Si pas trouvé, essayer par MongoDB _id
    if not client:
        try:
            from bson import ObjectId
            client = await db.clients.find_one({"_id": ObjectId(client_id)})
        except:
            pass
    
    if not client:
        raise HTTPException(status_code=404, detail="Client non trouvé")
    
    # Normaliser les données pour compatibilité ancien/nouveau schéma
    client = normalize_client(dict(client))
    
    return Client(**client)

@app.post("/api/clients", response_model=Client)
async def create_client(client: Client, current_user: dict = Depends(comptable_manager_admin())):
    """Créer un client - Comptable, Manager et Admin"""
    client.id = str(uuid.uuid4())
    client.date_creation = datetime.now()
    client_dict = client.model_dump(exclude=CHAMPS_CLIENT_HORS_FORMULAIRE)
    client_dict["archive"] = False
    await db.clients.insert_one(client_dict)
    return client

@app.put("/api/clients/{client_id}", response_model=Client)
async def update_client(client_id: str, client: Client, current_user: dict = Depends(manager_and_admin())):
    # Ne pas écraser l'identifiant ni la date de création d'origine
    client_dict = client.model_dump(exclude={"id", "date_creation"} | CHAMPS_CLIENT_HORS_FORMULAIRE)
    client.id = client_id
    avant = await db.clients.find_one({"$or": [{"id": client_id}, {"_id": client_id}]}) or {}
    
    # Chercher par id ou _id
    result = await db.clients.update_one(
        {"$or": [{"id": client_id}, {"_id": client_id}]},
        {"$set": client_dict}
    )
    
    if result.matched_count == 0:
        # Si pas trouvé, essayer de convertir l'ID MongoDB
        try:
            from bson import ObjectId
            result = await db.clients.update_one(
                {"_id": ObjectId(client_id)},
                {"$set": client_dict}
            )
        except:
            pass
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Client non trouvé")

    # Véhicules ajoutés (ou formule choisie) : abonnement + proforma, comme à la création du client
    existant = await db.clients.find_one({"$or": [{"id": client_id}, {"_id": client_id}]})
    if existant and existant.get("id"):
        await creer_abonnements_et_proforma(existant["id"], client.vehicules, avant.get("vehicules"))

    return client

async def clients_avec_abonnement_en_cours(maintenant: Optional[datetime] = None) -> set:
    """Ids des clients qui ont au moins un abonnement actif non expiré"""
    maintenant = maintenant or datetime.now()
    return set(await db.vehicle_subscriptions.distinct(
        "client_id", {"status": "active", "end_date": {"$gt": maintenant}}
    ))

async def _client_par_id(client_id: str) -> dict:
    """Client cherché par son id, ou par l'_id MongoDB (celui que renvoie la liste des clients)"""
    client = await db.clients.find_one({"id": client_id})
    if not client:
        try:
            from bson import ObjectId
            client = await db.clients.find_one({"_id": ObjectId(client_id)})
        except Exception:
            client = None
    if not client:
        raise HTTPException(status_code=404, detail="Client non trouvé")
    return client

@app.post("/api/clients/{client_id}/archiver")
async def archiver_client(client_id: str, current_user: dict = Depends(manager_and_admin())):
    """Désactive et archive un client dont l'abonnement est expiré - Manager et Admin"""
    client = await _client_par_id(client_id)
    en_cours = await db.vehicle_subscriptions.find_one(
        {"client_id": client.get("id") or str(client["_id"]), "status": "active", "end_date": {"$gt": datetime.now()}},
        sort=[("end_date", -1)],
    )
    if en_cours:
        raise HTTPException(
            status_code=400,
            detail=f"Ce client a encore un abonnement en cours jusqu'au {en_cours['end_date']:%d/%m/%Y}. "
                   "On ne peut l'archiver qu'une fois l'abonnement expiré.",
        )
    await db.clients.update_one({"_id": client["_id"]}, {"$set": {"archive": True, "date_archivage": datetime.now()}})
    return {"message": "Client archivé"}

@app.post("/api/clients/{client_id}/desarchiver")
async def desarchiver_client(client_id: str, current_user: dict = Depends(manager_and_admin())):
    """Réactive un client archivé - Manager et Admin"""
    client = await _client_par_id(client_id)
    await db.clients.update_one({"_id": client["_id"]}, {"$set": {"archive": False, "date_archivage": None}})
    return {"message": "Client réactivé"}

@app.delete("/api/clients/{client_id}")
async def delete_client(client_id: str, current_user: dict = Depends(manager_and_admin())):
    """Supprimer un client - Manager et Admin uniquement"""
    # Chercher par id ou _id
    result = await db.clients.delete_one({"$or": [{"id": client_id}, {"_id": client_id}]})
    
    if result.deleted_count == 0:
        # Si pas trouvé, essayer de convertir l'ID MongoDB
        try:
            from bson import ObjectId
            result = await db.clients.delete_one({"_id": ObjectId(client_id)})
        except:
            pass
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Client non trouvé")
    
    return {"message": "Client supprimé"}

# Routes Produits (Manager et Admin, sauf consultation pour tous)
@app.get("/api/services", response_model=List[Service])
async def get_services(current_user: dict = Depends(all_authenticated())):
    """Récupérer tous les produits - Tous les utilisateurs authentifiés"""
    produits = []
    async for service in db.services.find():
        # Normaliser les données pour compatibilité ancien/nouveau schéma
        service = normalize_service(dict(service))
        
        # Assurer la compatibilité avec les anciens produits
        if "prix_usd" not in service and "prix" in service:
            service["prix_usd"] = service["prix"]
        
        # Calculer le prix FC si pas défini
        if "prix_fc" not in service or service["prix_fc"] is None:
            if "prix_usd" in service:
                service["prix_fc"] = convertir_devise(service["prix_usd"], "USD", "FC", TAUX_CHANGE["USD_TO_FC"])
            else:
                service["prix_fc"] = 0
                
        # Assurer que prix_usd existe
        if "prix_usd" not in service:
            service["prix_usd"] = service.get("prix", 0)
        
        try:
            produits.append(Service(**service))
        except Exception as e:
            print(f"Erreur normalisation service {service.get('id', 'unknown')}: {e}")
            continue
    return produits

@app.get("/api/services/{service_id}", response_model=Service)
async def get_service(service_id: str, current_user: dict = Depends(all_authenticated())):
    """Récupérer un service - Tous les utilisateurs authentifiés"""
    service = await trouver_service(service_id)
    if not service:
        raise HTTPException(status_code=404, detail="Service non trouvé")
    
    # Normaliser les données pour compatibilité ancien/nouveau schéma
    service = normalize_service(dict(service))
    
    # Assurer la compatibilité avec les anciens produits
    if "prix_usd" not in service and "prix" in service:
        service["prix_usd"] = service["prix"]
    
    # Calculer le prix FC si pas défini
    if "prix_fc" not in service or service["prix_fc"] is None:
        if "prix_usd" in service:
            service["prix_fc"] = convertir_devise(service["prix_usd"], "USD", "FC", TAUX_CHANGE["USD_TO_FC"])
        else:
            service["prix_fc"] = 0
            
    # Assurer que prix_usd existe
    if "prix_usd" not in service:
        service["prix_usd"] = service.get("prix", 0)
    
    return Service(**service)

@app.post("/api/services", response_model=Service)
async def create_service(service: Service, current_user: dict = Depends(comptable_manager_admin())):
    """Créer un service - Comptable, Manager et Admin"""
    service.id = str(uuid.uuid4())
    service.date_creation = datetime.now()
    
    # Calculer automatiquement le prix FC
    if service.prix_fc is None:
        service.prix_fc = convertir_devise(service.prix_usd, "USD", "FC", TAUX_CHANGE["USD_TO_FC"])
    
    service_dict = service.model_dump()
    await db.services.insert_one(service_dict)
    return service

@app.put("/api/services/{service_id}", response_model=Service)
async def update_service(service_id: str, service: Service, current_user: dict = Depends(manager_and_admin())):
    """Modifier un service - Manager et Admin uniquement"""
    service.id = service_id
    
    # Recalculer le prix FC
    if service.prix_fc is None:
        service.prix_fc = convertir_devise(service.prix_usd, "USD", "FC", TAUX_CHANGE["USD_TO_FC"])
    
    service_dict = service.model_dump()
    if "_id" in service_dict:
        del service_dict["_id"]
    
    # Chercher par id ou _id
    result = await db.services.update_one(
        {"$or": [{"id": service_id}, {"_id": service_id}]},
        {"$set": service_dict}
    )
    
    if result.matched_count == 0:
        # Si pas trouvé, essayer de convertir l'ID MongoDB
        try:
            from bson import ObjectId
            result = await db.services.update_one(
                {"_id": ObjectId(service_id)},
                {"$set": service_dict}
            )
        except:
            pass
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Service non trouvé")
    
    return service

@app.delete("/api/services/{service_id}")
async def delete_service(service_id: str, current_user: dict = Depends(manager_and_admin())):
    """Supprimer un service - Manager et Admin uniquement"""
    # Chercher par id ou _id
    result = await db.services.delete_one({"$or": [{"id": service_id}, {"_id": service_id}]})
    
    if result.deleted_count == 0:
        # Si pas trouvé, essayer de convertir l'ID MongoDB
        try:
            from bson import ObjectId
            result = await db.services.delete_one({"_id": ObjectId(service_id)})
        except:
            pass
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Service non trouvé")
    
    return {"message": "Service supprimé"}

# Gestion des stocks - Version améliorée avec ajouter/soustraire
@app.put("/api/services/{service_id}/stock")
async def update_stock(service_id: str, request: dict, current_user: dict = Depends(manager_and_admin())):
    """Mettre à jour le stock d'un service avec opération ajouter/soustraire - Manager et Admin uniquement"""
    operation = request.get("operation")  # "ajouter" ou "soustraire"
    quantite = request.get("quantite")
    motif = request.get("motif")
    
    # Validation des paramètres avec sécurité renforcée
    if not operation or not isinstance(operation, str):
        raise HTTPException(status_code=422, detail="Opération requise ('ajouter' ou 'soustraire')")
    
    operation = operation.strip().lower()
    if operation not in ["ajouter", "soustraire"]:
        raise HTTPException(status_code=422, detail="Opération doit être 'ajouter' ou 'soustraire'")
    
    if quantite is None:
        raise HTTPException(status_code=422, detail="Quantité requise")
    
    if not motif or not isinstance(motif, str) or not motif.strip():
        raise HTTPException(status_code=422, detail="Motif requis pour toute modification de stock")
    
    # Validation sécurisée de la quantité
    try:
        quantite = int(quantite)
        if quantite <= 0 or quantite > 1000000:  # Limite raisonnable
            raise HTTPException(status_code=422, detail="La quantité doit être positive et inférieure à 1,000,000")
    except (ValueError, TypeError):
        raise HTTPException(status_code=422, detail="La quantité doit être un nombre entier valide")
    
    # Chercher par id ou _id
    service = await db.services.find_one({"$or": [{"id": service_id}, {"_id": service_id}]})
    
    if not service:
        # Si pas trouvé, essayer de convertir l'ID MongoDB
        try:
            service = await db.services.find_one({"_id": ObjectId(service_id)})
        except:
            pass
    
    if not service:
        raise HTTPException(status_code=404, detail="Service non trouvé")
    
    # Vérifier que la gestion de stock est activée
    if not service.get("gestion_stock", False):
        raise HTTPException(status_code=400, detail="La gestion de stock n'est pas activée pour ce service")
    
    stock_avant = service.get("stock_actuel", 0)
    stock_minimum = service.get("stock_minimum", 0)
    stock_maximum = service.get("stock_maximum", 1000000)
    
    # Calculer le nouveau stock
    if operation == "ajouter":
        nouveau_stock = stock_avant + quantite
        type_mouvement = "entree"
    else:  # soustraire
        nouveau_stock = stock_avant - quantite
        type_mouvement = "sortie"
    
    # Vérifier les limites de stock
    if nouveau_stock < 0:
        raise HTTPException(
            status_code=400, 
            detail=f"Impossible de soustraire {quantite} unités. Stock actuel: {stock_avant}. Le stock ne peut pas être négatif."
        )
    
    if nouveau_stock > stock_maximum:
        raise HTTPException(
            status_code=400, 
            detail=f"Impossible d'ajouter {quantite} unités. Stock maximum autorisé: {stock_maximum}. Le nouveau stock serait: {nouveau_stock}"
        )
    
    # Vérifier si le stock sera en dessous du minimum
    warning_message = None
    if nouveau_stock < stock_minimum:
        warning_message = f"Attention: Le stock sera en dessous du minimum recommandé ({stock_minimum})"
    
    # Mettre à jour le stock
    update_result = await db.services.update_one(
        {"$or": [{"id": service_id}, {"_id": service_id}]},
        {"$set": {"stock_actuel": nouveau_stock}}
    )
    
    if update_result.matched_count == 0:
        try:
            await db.services.update_one(
                {"_id": ObjectId(service_id)},
                {"$set": {"stock_actuel": nouveau_stock}}
            )
        except:
            pass
    
    # Enregistrer le mouvement
    mouvement = {
        "id": str(uuid.uuid4()),
        "service_id": service_id,  # Utiliser l'ID passé en paramètre
        "type_mouvement": type_mouvement,
        "quantite": quantite if operation == "ajouter" else -quantite,
        "stock_avant": stock_avant,
        "stock_après": nouveau_stock,
        "motif": motif.strip(),
        "operation": operation,
        "utilisateur": current_user.get("email", ""),
        "date_mouvement": datetime.now()
    }
    
    await db.mouvements_services.insert_one(mouvement)
    
    response = {
        "message": f"Stock mis à jour: {operation} {quantite} unités",
        "ancien_stock": stock_avant,
        "nouveau_stock": nouveau_stock,
        "operation": operation,
        "quantite": quantite
    }
    
    if warning_message:
        response["warning"] = warning_message
    
    return response

@app.get("/api/services/{service_id}/mouvements")
async def get_mouvements_services(service_id: str, current_user: dict = Depends(get_current_user)):
    mouvements = []
    # Chercher par id ou _id
    async for mouvement in db.mouvements_services.find({
        "$or": [{"service_id": service_id}, {"service_id": str(service_id)}]
    }).sort("date_mouvement", -1):
        mouvement["id"] = str(mouvement["_id"]) if "_id" in mouvement else mouvement.get("id")
        if "_id" in mouvement:
            del mouvement["_id"]
        mouvements.append(mouvement)
    
    # Si aucun mouvement trouvé avec l'ID donné, essayer de chercher par ObjectId
    if not mouvements:
        try:
            from bson import ObjectId
            async for mouvement in db.mouvements_services.find({"service_id": ObjectId(service_id)}).sort("date_mouvement", -1):
                mouvement["id"] = str(mouvement["_id"]) if "_id" in mouvement else mouvement.get("id")
                if "_id" in mouvement:
                    del mouvement["_id"]
                mouvements.append(mouvement)
        except:
            pass
    
    return mouvements

# Routes Factures (Comptable, Manager et Admin)
@app.get("/api/factures", response_model=List[Facture])
async def get_factures(current_user: dict = Depends(comptable_manager_admin())):
    """Récupérer toutes les factures - Comptable, Manager et Admin"""
    factures = []
    async for facture in db.factures.find().sort("date_creation", -1):
        # Normaliser les données pour compatibilité ancien/nouveau schéma
        facture = normalize_facture(dict(facture))
        try:
            factures.append(Facture(**facture))
        except Exception as e:
            print(f"Erreur normalisation facture {facture.get('id', 'unknown')}: {e}")
            continue
    return factures

@app.get("/api/factures/{facture_id}", response_model=Facture)
async def get_facture(facture_id: str, current_user: dict = Depends(comptable_manager_admin())):
    """Récupérer une facture - Comptable, Manager et Admin"""
    # Utiliser la même logique de recherche que les autres fonctions
    facture = await db.factures.find_one({"$or": [{"id": facture_id}, {"_id": facture_id}]})
    
    if not facture:
        # Si pas trouvé, essayer de convertir l'ID MongoDB
        try:
            from bson import ObjectId
            facture = await db.factures.find_one({"_id": ObjectId(facture_id)})
        except:
            pass
    
    if not facture:
        raise HTTPException(status_code=404, detail="Facture non trouvée")
    
    # Normaliser les données pour compatibilité ancien/nouveau schéma
    facture = normalize_facture(dict(facture))
    return Facture(**facture)

@app.post("/api/factures", response_model=Facture)
async def create_facture(facture_data: dict, current_user: dict = Depends(comptable_manager_admin())):
    """Créer une facture - Comptable, Manager et Admin"""
    facture = await hydrate_document(facture_data, Facture, LigneFacture)
    facture.id = str(uuid.uuid4())
    facture.numero = generate_invoice_number()
    facture.date_creation = datetime.now()
    if not facture.date_echeance:
        facture.date_echeance = datetime.now() + timedelta(days=30)
    
    # Vérifier et mettre à jour les stocks SEULEMENT si la facture n'est pas encore créée
    stocks_mis_a_jour = []
    try:
        for ligne in facture.lignes:
            service = await db.services.find_one({"id": ligne.service_id})
            if service and service.get("gestion_stock", False):
                stock_actuel = service.get("stock_actuel", 0)
                if stock_actuel < ligne.quantite:
                    # Annuler les mises à jour déjà effectuées
                    for stock_info in stocks_mis_a_jour:
                        await db.services.update_one(
                            {"id": stock_info["service_id"]},
                            {"$set": {"stock_actuel": stock_info["ancien_stock"]}}
                        )
                    raise HTTPException(
                        status_code=400, 
                        detail=f"Stock insuffisant pour {service['nom']}. Stock disponible: {stock_actuel}, demandé: {ligne.quantite}. Vous ne pouvez pas facturer plus que le stock disponible."
                    )
                
                # Mettre à jour le stock
                nouveau_stock = stock_actuel - int(ligne.quantite)
                await db.services.update_one(
                    {"id": ligne.service_id},
                    {"$set": {"stock_actuel": nouveau_stock}}
                )
                
                # Enregistrer le mouvement
                mouvement = {
                    "id": str(uuid.uuid4()),
                    "service_id": ligne.service_id,
                    "type_mouvement": "sortie",
                    "quantite": -int(ligne.quantite),
                    "stock_avant": stock_actuel,
                    "stock_après": nouveau_stock,
                    "motif": f"Vente - Facture {facture.numero}",
                    "date_mouvement": datetime.now()
                }
                await db.mouvements_services.insert_one(mouvement)
                
                stocks_mis_a_jour.append({
                    "service_id": ligne.service_id,
                    "ancien_stock": stock_actuel,
                    "nouveau_stock": nouveau_stock
                })
        
        # Sauvegarder la facture
        facture_dict = facture.model_dump()
        await db.factures.insert_one(facture_dict)
        
        print(f"✅ Facture {facture.numero} créée avec succès")
        if stocks_mis_a_jour:
            print(f"📦 Stocks mis à jour pour {len(stocks_mis_a_jour)} service(s)")
            for stock_info in stocks_mis_a_jour:
                print(f"   - Service {stock_info['service_id']}: {stock_info['ancien_stock']} → {stock_info['nouveau_stock']}")
        
        return facture
        
    except HTTPException:
        raise
    except Exception as e:
        # En cas d'erreur, restaurer les stocks
        for stock_info in stocks_mis_a_jour:
            await db.services.update_one(
                {"id": stock_info["service_id"]},
                {"$set": {"stock_actuel": stock_info["ancien_stock"]}}
            )
        raise HTTPException(status_code=500, detail=f"Erreur lors de la création de la facture: {str(e)}")

@app.put("/api/factures/{facture_id}", response_model=Facture)
async def update_facture(facture_id: str, facture: Facture, current_user: dict = Depends(comptable_manager_admin())):
    facture.id = facture_id
    facture_dict = facture.dict()
    if "_id" in facture_dict:
        del facture_dict["_id"]
    
    # Utiliser la même logique de recherche que les autres fonctions
    result = await db.factures.update_one(
        {"$or": [{"id": facture_id}, {"_id": facture_id}]},
        {"$set": facture_dict}
    )
    
    if result.matched_count == 0:
        # Si pas trouvé, essayer de convertir l'ID MongoDB
        try:
            from bson import ObjectId
            result = await db.factures.update_one(
                {"_id": ObjectId(facture_id)},
                {"$set": facture_dict}
            )
        except:
            pass
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Facture non trouvée")
    
    return facture

@app.post("/api/factures/{facture_id}/envoyer")
async def envoyer_facture(facture_id: str, background_tasks: BackgroundTasks, current_user: dict = Depends(comptable_manager_admin())):
    """Envoyer une facture - Comptable, Manager et Admin"""
    # Utiliser la même logique de recherche que les autres fonctions
    facture = await db.factures.find_one({"$or": [{"id": facture_id}, {"_id": facture_id}]})
    
    if not facture:
        # Si pas trouvé, essayer de convertir l'ID MongoDB
        try:
            from bson import ObjectId
            facture = await db.factures.find_one({"_id": ObjectId(facture_id)})
        except:
            pass
    
    if not facture:
        raise HTTPException(status_code=404, detail="Facture non trouvée")
    
    # Simulation d'envoi email
    background_tasks.add_task(simulate_email_send, facture["client_email"], facture["numero"])
    
    # Mettre à jour le statut - utiliser le même ID que celui trouvé
    if "_id" in facture and not facture.get("id"):
        # Facture trouvée avec ObjectId MongoDB
        await db.factures.update_one(
            {"_id": facture["_id"]},
            {"$set": {"statut": "envoyee", "date_envoi": datetime.now()}}
        )
    else:
        # Facture trouvée avec ID UUID
        await db.factures.update_one(
            {"id": facture["id"]},
            {"$set": {"statut": "envoyee", "date_envoi": datetime.now()}}
        )
    
    return {"message": "Facture envoyée par email"}

async def trouver_facture(facture_id: str):
    """Retrouve une facture par son champ id ou par son _id (l'API expose l'_id)"""
    facture = await db.factures.find_one({"id": facture_id})
    if not facture and ObjectId.is_valid(facture_id):
        facture = await db.factures.find_one({"_id": ObjectId(facture_id)})
    return facture

async def recalculer_statut_facture(facture: dict):
    """Somme les paiements encaissés et met à jour le statut de la facture"""
    ids = list({str(facture["_id"]), facture.get("id") or str(facture["_id"])})
    total_paye = 0.0
    async for p in db.paiements.find({"facture_id": {"$in": ids}, "statut": {"$in": ["completed", "valide"]}}):
        total_paye += float(p.get("montant_usd") or 0)
    total_paye = round(total_paye, 2)
    total_du = round(float(facture.get("total_ttc_usd") or 0), 2)
    if total_paye >= total_du - 0.01 and total_du > 0:
        statut = "payee"
    elif total_paye > 0:
        statut = "partiellement_payee"
    elif facture.get("statut") in ("payee", "partiellement_payee"):
        statut = "envoyee"
    else:
        statut = facture.get("statut", "brouillon")
    changements = {"montant_paye_usd": total_paye, "statut": statut,
                   "date_paiement": datetime.now() if statut == "payee" else None}
    await db.factures.update_one({"_id": facture["_id"]}, {"$set": changements})
    return changements

class PaiementCreate(BaseModel):
    facture_id: str
    montant: float
    devise: str = "USD"  # USD ou FC
    methode_paiement: str = "especes"  # especes, virement, mobile_money, carte, cheque
    date_paiement: Optional[datetime] = None
    reference_transaction: Optional[str] = None
    notes: Optional[str] = None

@app.post("/api/paiements")
async def enregistrer_paiement(donnees: PaiementCreate, current_user: dict = Depends(comptable_manager_admin())):
    """Enregistre un paiement (total ou partiel) sur une facture - Comptable, Manager et Admin"""
    facture = await trouver_facture(donnees.facture_id)
    if not facture:
        raise HTTPException(status_code=404, detail="Facture non trouvée")
    if facture.get("statut") == "annulee":
        raise HTTPException(status_code=400, detail="Impossible d'encaisser une facture annulée")
    if donnees.montant <= 0:
        raise HTTPException(status_code=400, detail="Le montant doit être supérieur à zéro")

    devise = (donnees.devise or "USD").upper()
    # Une facture garde le taux du jour de sa création : payer son reste en FC la solde exactement
    taux = taux_de_la_facture(facture)
    if devise == "FC":
        montant_fc = round(donnees.montant, 2)
        montant_usd = round(donnees.montant / taux, 2)
    else:
        devise = "USD"
        montant_usd = round(donnees.montant, 2)
        montant_fc = round(donnees.montant * taux, 2)

    deja_paye = float(facture.get("montant_paye_usd") or 0)
    reste = round(float(facture.get("total_ttc_usd") or 0) - deja_paye, 2)
    if montant_usd > reste + 0.01:
        raise HTTPException(status_code=400, detail=f"Le montant dépasse le reste à payer ({reste:.2f} USD)")

    paiement = {
        "id": str(uuid.uuid4()),
        "facture_id": facture.get("id") or str(facture["_id"]),
        "facture_numero": facture.get("numero", ""),
        "client_nom": facture.get("client_nom", ""),
        "montant_usd": montant_usd,
        "montant_fc": montant_fc,
        "devise_paiement": devise,
        "methode_paiement": donnees.methode_paiement,
        "statut": "completed",
        "transaction_id": donnees.reference_transaction,
        "date_paiement": donnees.date_paiement or datetime.now(),
        "notes": donnees.notes,
        "createur_id": current_user.get("id"),
        "date_creation": datetime.now(),
    }
    # Encaissement : le paiement est inscrit au journal de caisse
    entree_caisse = await db.transactions.insert_one({
        "type": "entree",
        "montant": montant_usd,
        "devise": devise,
        "montant_devise": montant_fc if devise == "FC" else montant_usd,
        "date": paiement["date_paiement"],
        "categorie": "Paiement facture",
        "description": f"Facture {paiement['facture_numero']} – {paiement['client_nom']}".strip(" –"),
        "moyen_paiement": donnees.methode_paiement,
        "createur_id": current_user.get("id"),
        "date_creation": datetime.now(),
        "paiement_id": paiement["id"],
    })
    paiement["caisse_transaction_id"] = str(entree_caisse.inserted_id)
    await db.paiements.insert_one(dict(paiement))
    facture_maj = await recalculer_statut_facture(facture)
    return {"paiement": paiement, "facture": facture_maj}

@app.post("/api/paiements/simulate")
async def simulate_payment(request: dict, current_user: dict = Depends(comptable_manager_admin())):
    """Simuler un paiement - Comptable, Manager et Admin"""
    facture_id = request.get("facture_id")
    devise_paiement = request.get("devise_paiement", "USD")
    
    if not facture_id:
        raise HTTPException(status_code=400, detail="facture_id requis")
    
    # Chercher par id ou _id comme dans les autres fonctions
    facture = await db.factures.find_one({"$or": [{"id": facture_id}, {"_id": facture_id}]})
    
    if not facture:
        # Si pas trouvé, essayer de convertir l'ID MongoDB
        try:
            from bson import ObjectId
            facture = await db.factures.find_one({"_id": ObjectId(facture_id)})
        except:
            pass
    
    if not facture:
        print(f"❌ PAIEMENT SIMULÉ - Facture avec ID {facture_id} non trouvée")
        raise HTTPException(status_code=404, detail="Facture non trouvée")
    
    print(f"✅ PAIEMENT SIMULÉ - Facture trouvée: {facture.get('numero', 'N/A')}")
    
    # Créer un enregistrement de paiement simulé
    paiement = {
        "id": str(uuid.uuid4()),
        "facture_id": facture_id,
        "facture_numero": facture["numero"],
        "montant_usd": facture["total_ttc_usd"],
        "montant_fc": facture["total_ttc_fc"],
        "devise_paiement": devise_paiement,
        "methode_paiement": "stripe_simulation",
        "statut": "pending",
        "transaction_id": f"sim_tx_{uuid.uuid4().hex[:8]}",
        "date_paiement": datetime.now(),
        "notes": "Paiement simulé pour démonstration"
    }
    
    await db.paiements.insert_one(paiement)
    
    # Simulation du lien de paiement Stripe
    payment_url = f"https://checkout.stripe.com/pay/cs_test_simulate_{facture_id}"
    
    print(f"💳 PAIEMENT SIMULÉ - Création du lien de paiement pour la facture {facture['numero']}")
    print(f"   Montant: {facture['total_ttc_usd']} USD / {facture['total_ttc_fc']} FC")
    print(f"   Devise: {devise_paiement}")
    
    return {
        "payment_url": payment_url,
        "session_id": f"cs_test_simulate_{facture_id}",
        "paiement_id": paiement["id"],
        "transaction_id": paiement["transaction_id"],
        "message": "Lien de paiement généré (simulation)"
    }

@app.post("/api/factures/{facture_id}/payer")
async def marquer_payee(facture_id: str, paiement_id: Optional[str] = None, current_user: dict = Depends(comptable_manager_admin())):
    """Marquer une facture comme payée - Comptable, Manager et Admin"""
    print(f"🔍 MARQUAGE PAYÉE - Tentative de marquage pour ID: {facture_id}")
    
    # D'abord, vérifier si la facture existe avec find_one (même logique que simulate_payment)
    facture = await db.factures.find_one({"$or": [{"id": facture_id}, {"_id": facture_id}]})
    
    if not facture:
        # Si pas trouvé, essayer de convertir l'ID MongoDB
        try:
            from bson import ObjectId
            facture = await db.factures.find_one({"_id": ObjectId(facture_id)})
            print(f"✅ MARQUAGE PAYÉE - Facture trouvée avec ObjectId: {facture_id}")
        except Exception as e:
            print(f"❌ MARQUAGE PAYÉE - Erreur ObjectId: {e}")
            pass
    else:
        print(f"✅ MARQUAGE PAYÉE - Facture trouvée avec requête $or: {facture.get('numero', 'N/A')}")
    
    if not facture:
        print(f"❌ MARQUAGE PAYÉE - Facture avec ID {facture_id} non trouvée")
        raise HTTPException(status_code=404, detail="Facture non trouvée")
    
    # Maintenant, marquer la facture comme payée en utilisant le même ID que celui trouvé
    # Si on a trouvé avec ObjectId, utiliser l'_id, sinon utiliser l'id
    if "_id" in facture and not facture.get("id"):
        # Facture trouvée avec ObjectId MongoDB
        result = await db.factures.update_one(
            {"_id": facture["_id"]},
            {"$set": {"statut": "payee", "date_paiement": datetime.now()}}
        )
        print(f"🔄 MARQUAGE PAYÉE - Mise à jour avec _id MongoDB: {facture['_id']}")
    else:
        # Facture trouvée avec ID UUID
        result = await db.factures.update_one(
            {"id": facture["id"]},
            {"$set": {"statut": "payee", "date_paiement": datetime.now()}}
        )
        print(f"🔄 MARQUAGE PAYÉE - Mise à jour avec ID UUID: {facture['id']}")
    
    if result.matched_count == 0:
        print(f"❌ MARQUAGE PAYÉE - Aucune facture mise à jour malgré la présence")
        raise HTTPException(status_code=404, detail="Erreur lors de la mise à jour de la facture")
    
    print(f"✅ MARQUAGE PAYÉE - Facture {facture.get('numero', 'N/A')} marquée comme payée")
    
    # Si aucun paiement_id n'est fourni, créer un enregistrement de paiement manuel
    if not paiement_id:
        print(f"💳 MARQUAGE PAYÉE - Création d'un enregistrement de paiement manuel")
        
        # Créer un enregistrement de paiement pour l'historique
        paiement_manuel = {
            "id": str(uuid.uuid4()),
            "facture_id": facture.get("id") or str(facture.get("_id")),
            "facture_numero": facture["numero"],
            "montant_usd": facture["total_ttc_usd"],
            "montant_fc": facture["total_ttc_fc"],
            "devise_paiement": "USD",  # Par défaut USD pour marquage manuel
            "methode_paiement": "manuel",
            "statut": "completed",
            "transaction_id": f"manual_{uuid.uuid4().hex[:8]}",
            "date_paiement": datetime.now(),
            "notes": "Paiement marqué manuellement comme payé"
        }
        
        await db.paiements.insert_one(paiement_manuel)
        print(f"✅ MARQUAGE PAYÉE - Enregistrement de paiement créé avec ID: {paiement_manuel['id']}")
    else:
        # Mettre à jour le statut du paiement existant
        paiement_result = await db.paiements.update_one(
            {"$or": [{"id": paiement_id}, {"_id": paiement_id}]},
            {"$set": {"statut": "completed", "date_paiement": datetime.now()}}
        )
        
        if paiement_result.matched_count == 0:
            try:
                await db.paiements.update_one(
                    {"_id": ObjectId(paiement_id)},
                    {"$set": {"statut": "completed", "date_paiement": datetime.now()}}
                )
            except:
                pass
    
    return {"message": "Facture marquée comme payée"}

# Nouveaux endpoints pour annuler et supprimer des factures
@app.post("/api/factures/{facture_id}/annuler")
async def annuler_facture(facture_id: str, motif: str = Query("Non précisé", description="Motif de l'annulation"), current_user: dict = Depends(comptable_manager_admin())):
    """Annuler une facture - Comptable, Manager et Admin"""
    print(f"🚫 ANNULATION FACTURE - Tentative d'annulation pour ID: {facture_id}, Motif: {motif}")
    
    # Vérifier si la facture existe
    facture = await db.factures.find_one({"$or": [{"id": facture_id}, {"_id": facture_id}]})
    
    if not facture:
        try:
            from bson import ObjectId
            facture = await db.factures.find_one({"_id": ObjectId(facture_id)})
        except:
            pass
    
    if not facture:
        raise HTTPException(status_code=404, detail="Facture non trouvée")
    
    # Vérifier que la facture peut être annulée
    if facture.get("statut") == "annulee":
        raise HTTPException(status_code=400, detail="La facture est déjà annulée")
    
    if facture.get("statut") == "payee":
        raise HTTPException(status_code=400, detail="Impossible d'annuler une facture payée")

    # Un encaissement reste en caisse : il faut d'abord supprimer les paiements de la facture
    ids_facture = [i for i in (facture.get("id"), str(facture["_id"])) if i]
    if await db.paiements.count_documents({"facture_id": {"$in": ids_facture}}) > 0:
        raise HTTPException(status_code=400, detail="Cette facture a déjà reçu un paiement : supprimez d'abord ses paiements dans la page Paiements, puis annulez-la")
    
    # Restaurer les stocks si nécessaire
    if facture.get("statut") in ["brouillon", "envoyee"] and facture.get("lignes"):
        for ligne in facture["lignes"]:
            service = await db.services.find_one({"id": ligne["service_id"]})
            if service and service.get("gestion_stock", False):
                nouveau_stock = service.get("stock_actuel", 0) + int(ligne["quantite"])
                await db.services.update_one(
                    {"id": ligne["service_id"]},
                    {"$set": {"stock_actuel": nouveau_stock}}
                )
                
                # Enregistrer le mouvement de stock
                mouvement = {
                    "id": str(uuid.uuid4()),
                    "service_id": ligne["service_id"],
                    "type_mouvement": "entree",
                    "quantite": int(ligne["quantite"]),
                    "stock_avant": service.get("stock_actuel", 0),
                    "stock_après": nouveau_stock,
                    "motif": f"Annulation facture {facture.get('numero', 'N/A')} - {motif}",
                    "date_mouvement": datetime.now()
                }
                await db.mouvements_services.insert_one(mouvement)
    
    # Mettre à jour le statut de la facture
    update_data = {
        "statut": "annulee",
        "date_annulation": datetime.now(),
        "motif_annulation": motif,
        "utilisateur_annulation": current_user.get("email", "")
    }
    
    if "_id" in facture and not facture.get("id"):
        result = await db.factures.update_one(
            {"_id": facture["_id"]},
            {"$set": update_data}
        )
    else:
        result = await db.factures.update_one(
            {"id": facture["id"]},
            {"$set": update_data}
        )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Erreur lors de l'annulation de la facture")
    
    print(f"✅ ANNULATION FACTURE - Facture {facture.get('numero', 'N/A')} annulée avec succès")
    
    return {"message": "Facture annulée avec succès"}

@app.delete("/api/factures/{facture_id}")
async def supprimer_facture(facture_id: str, motif: str = Query("Non précisé", description="Motif de la suppression"), current_user: dict = Depends(comptable_manager_admin())):
    """Supprimer une facture - Comptable, Manager et Admin"""
    print(f"🗑️ SUPPRESSION FACTURE - Tentative de suppression pour ID: {facture_id}, Motif: {motif}")
    
    # Vérifier si la facture existe
    facture = await db.factures.find_one({"$or": [{"id": facture_id}, {"_id": facture_id}]})
    
    if not facture:
        try:
            from bson import ObjectId
            facture = await db.factures.find_one({"_id": ObjectId(facture_id)})
        except:
            pass
    
    if not facture:
        raise HTTPException(status_code=404, detail="Facture non trouvée")
    
    # Vérifier que la facture peut être supprimée
    if facture.get("statut") == "payee":
        raise HTTPException(status_code=400, detail="Impossible de supprimer une facture payée")
    
    # Restaurer les stocks si nécessaire
    if facture.get("statut") in ["brouillon", "envoyee", "annulee"] and facture.get("lignes"):
        for ligne in facture["lignes"]:
            service = await db.services.find_one({"id": ligne["service_id"]})
            if service and service.get("gestion_stock", False):
                # Seulement restaurer si la facture n'était pas encore annulée
                if facture.get("statut") != "annulee":
                    nouveau_stock = service.get("stock_actuel", 0) + int(ligne["quantite"])
                    await db.services.update_one(
                        {"id": ligne["service_id"]},
                        {"$set": {"stock_actuel": nouveau_stock}}
                    )
                    
                    # Enregistrer le mouvement de stock
                    mouvement = {
                        "id": str(uuid.uuid4()),
                        "service_id": ligne["service_id"],
                        "type_mouvement": "entree",
                        "quantite": int(ligne["quantite"]),
                        "stock_avant": service.get("stock_actuel", 0),
                        "stock_après": nouveau_stock,
                        "motif": f"Suppression facture {facture.get('numero', 'N/A')} - {motif}",
                        "date_mouvement": datetime.now()
                    }
                    await db.mouvements_services.insert_one(mouvement)
    
    # Sauvegarder la facture dans un historique de suppression
    facture_archive = {
        "id": str(uuid.uuid4()),
        "facture_originale": facture,
        "motif_suppression": motif,
        "utilisateur_suppression": current_user.get("email", ""),
        "date_suppression": datetime.now()
    }
    await db.factures_supprimees.insert_one(facture_archive)
    
    # Supprimer les paiements associés
    await db.paiements.delete_many({"facture_id": facture.get("id") or str(facture.get("_id"))})
    
    # Supprimer la facture
    if "_id" in facture and not facture.get("id"):
        result = await db.factures.delete_one({"_id": facture["_id"]})
    else:
        result = await db.factures.delete_one({"id": facture["id"]})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Erreur lors de la suppression de la facture")
    
    print(f"✅ SUPPRESSION FACTURE - Facture {facture.get('numero', 'N/A')} supprimée avec succès")
    
    return {"message": "Facture supprimée avec succès"}


@app.get("/api/devis", response_model=List[Devis])
async def get_devis(current_user: dict = Depends(manager_and_admin())):
    """Récupérer tous les devis - Manager et Admin"""
    try:
        devis = []
        async for d in db.devis.find().sort("date_creation", -1):
            # Normaliser les données pour compatibilité ancien/nouveau schéma
            d = normalize_devis(dict(d))
            # Validation des données avant création du modèle
            try:
                devis.append(Devis(**d))
            except Exception as validation_error:
                # Log l'erreur mais continue avec les autres devis
                print(f"Erreur validation devis {d.get('id', 'unknown')}: {validation_error}")
                continue
        return devis
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la récupération des devis: {str(e)}")

@app.get("/api/devis/{devis_id}", response_model=Devis)
async def get_devis_by_id(devis_id: str, current_user: dict = Depends(manager_and_admin())):
    """Récupérer un devis spécifique - Manager et Admin"""
    devis = await db.devis.find_one({"$or": [{"id": devis_id}, {"_id": devis_id}]})
    
    if not devis:
        try:
            from bson import ObjectId
            devis = await db.devis.find_one({"_id": ObjectId(devis_id)})
        except:
            pass
    
    if not devis:
        raise HTTPException(status_code=404, detail="Devis non trouvé")
    
    # Normaliser les données pour compatibilité ancien/nouveau schéma
    devis = normalize_devis(dict(devis))
    return Devis(**devis)

@app.post("/api/devis", response_model=Devis)
async def create_devis(devis_data: dict, current_user: dict = Depends(manager_and_admin())):
    """Créer un nouveau devis - Manager et Admin"""
    devis = await hydrate_document(devis_data, Devis, LigneDevis)
    devis.id = str(uuid.uuid4())
    devis.numero = generate_devis_number()
    devis.date_creation = datetime.now()
    devis.date_expiration = calculer_date_expiration(devis.validite_jours)
    
    devis_dict = devis.dict()
    result = await db.devis.insert_one(devis_dict)
    
    return devis

@app.put("/api/devis/{devis_id}")
async def update_devis_status(devis_id: str, statut: str, current_user: dict = Depends(manager_and_admin())):
    """Mettre à jour le statut d'un devis - Manager et Admin"""
    result = await db.devis.update_one(
        {"$or": [{"id": devis_id}, {"_id": devis_id}]},
        {"$set": {"statut": statut, "date_acceptation": datetime.now() if statut == "accepte" else None}}
    )
    
    if result.matched_count == 0:
        try:
            await db.devis.update_one(
                {"_id": ObjectId(devis_id)},
                {"$set": {"statut": statut, "date_acceptation": datetime.now() if statut == "accepte" else None}}
            )
        except:
            pass
    
    return {"message": f"Devis mis à jour avec le statut: {statut}"}

@app.post("/api/devis/{devis_id}/convertir-facture")
async def convertir_devis_facture(devis_id: str, current_user: dict = Depends(manager_and_admin())):
    """Convertir un devis en facture - Manager et Admin"""
    devis = await db.devis.find_one({"$or": [{"id": devis_id}, {"_id": devis_id}]})
    
    if not devis:
        try:
            devis = await db.devis.find_one({"_id": ObjectId(devis_id)})
        except:
            pass
    
    if not devis:
        raise HTTPException(status_code=404, detail="Devis non trouvé")
    
    if devis["statut"] != "accepte":
        raise HTTPException(status_code=400, detail="Seuls les devis acceptés peuvent être convertis en facture")
    
    # Créer une facture à partir du devis
    facture = Facture(
        id=str(uuid.uuid4()),
        numero=generate_invoice_number(),
        client_id=devis["client_id"],
        client_nom=devis["client_nom"],
        client_email=devis["client_email"],
        client_adresse=devis.get("client_adresse"),
        devise=devis["devise"],
        lignes=[LigneFacture(**ligne) for ligne in devis["lignes"]],
        total_ht_usd=devis["total_ht_usd"],
        total_ht_fc=devis["total_ht_fc"],
        total_tva_usd=devis["total_tva_usd"],
        total_tva_fc=devis["total_tva_fc"],
        total_ttc_usd=devis["total_ttc_usd"],
        total_ttc_fc=devis["total_ttc_fc"],
        date_creation=datetime.now(),
        notes=devis.get("notes", "Facture générée à partir du devis " + devis["numero"])
    )
    
    facture_dict = facture.dict()
    await db.factures.insert_one(facture_dict)
    
    # Mettre à jour le devis avec l'ID de la facture
    await db.devis.update_one(
        {"$or": [{"id": devis_id}, {"_id": devis_id}]},
        {"$set": {"facture_id": facture.id}}
    )
    
    return {"message": "Devis converti en facture", "facture_id": facture.id, "facture_numero": facture.numero}

@app.delete("/api/devis/{devis_id}")
async def supprimer_devis(devis_id: str, motif: str = Query("Non précisé", description="Motif de la suppression"), current_user: dict = Depends(manager_and_admin())):
    """Supprimer un devis - Manager et Admin"""
    print(f"🗑️ SUPPRESSION DEVIS - Tentative de suppression pour ID: {devis_id}, Motif: {motif}")
    
    # Vérifier si le devis existe
    devis = await db.devis.find_one({"$or": [{"id": devis_id}, {"_id": devis_id}]})
    
    if not devis:
        try:
            from bson import ObjectId
            devis = await db.devis.find_one({"_id": ObjectId(devis_id)})
        except:
            pass
    
    if not devis:
        raise HTTPException(status_code=404, detail="Devis non trouvé")
    
    # Vérifier que le devis peut être supprimé
    if devis.get("statut") == "accepte" and devis.get("facture_id"):
        raise HTTPException(status_code=400, detail="Impossible de supprimer un devis déjà converti en facture")
    
    # Sauvegarder le devis dans un historique de suppression
    devis_archive = {
        "id": str(uuid.uuid4()),
        "devis_original": devis,
        "motif_suppression": motif,
        "utilisateur_suppression": current_user.get("email", ""),
        "date_suppression": datetime.now()
    }
    await db.devis_supprimes.insert_one(devis_archive)
    
    # Supprimer le devis
    if "_id" in devis and not devis.get("id"):
        result = await db.devis.delete_one({"_id": devis["_id"]})
    else:
        result = await db.devis.delete_one({"id": devis["id"]})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Erreur lors de la suppression du devis")
    
    print(f"✅ SUPPRESSION DEVIS - Devis {devis.get('numero', 'N/A')} supprimé avec succès")
    
    return {"message": "Devis supprimé avec succès"}

# PROFORMA Routes
@app.get("/api/proformas", response_model=List[Proforma])
async def get_proformas(current_user: dict = Depends(manager_and_admin())):
    """Récupérer tous les proformas - Manager et Admin"""
    try:
        proformas = []
        async for p in db.proformas.find().sort("date_creation", -1):
            # Normaliser les données pour compatibilité ancien/nouveau schéma
            p = normalize_proforma(dict(p))
            try:
                proformas.append(Proforma(**p))
            except Exception as validation_error:
                print(f"Erreur validation proforma {p.get('id', 'unknown')}: {validation_error}")
                continue
        return proformas
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la récupération des proformas: {str(e)}")

@app.get("/api/proformas/{proforma_id}", response_model=Proforma)
async def get_proforma_by_id(proforma_id: str, current_user: dict = Depends(manager_and_admin())):
    """Récupérer un proforma spécifique - Manager et Admin"""
    proforma = await db.proformas.find_one({"$or": [{"id": proforma_id}, {"_id": proforma_id}]})
    
    if not proforma:
        try:
            from bson import ObjectId
            proforma = await db.proformas.find_one({"_id": ObjectId(proforma_id)})
        except:
            pass
    
    if not proforma:
        raise HTTPException(status_code=404, detail="Proforma non trouvé")
    
    # Normaliser les données pour compatibilité ancien/nouveau schéma
    proforma = normalize_proforma(dict(proforma))
    return Proforma(**proforma)

@app.post("/api/proformas", response_model=Proforma)
async def create_proforma(proforma_data: dict, current_user: dict = Depends(manager_and_admin())):
    """Créer un nouveau proforma - Manager et Admin"""
    proforma = await hydrate_document(proforma_data, Proforma, LigneProforma)
    proforma.id = str(uuid.uuid4())
    proforma.numero = generate_proforma_number()
    proforma.date_creation = datetime.now()
    proforma.date_expiration = calculer_date_expiration(proforma.validite_jours)
    
    proforma_dict = proforma.dict()
    result = await db.proformas.insert_one(proforma_dict)
    
    return proforma

@app.put("/api/proformas/{proforma_id}")
async def update_proforma_status(proforma_id: str, statut: str, current_user: dict = Depends(manager_and_admin())):
    """Mettre à jour le statut d'un proforma - Manager et Admin"""
    result = await db.proformas.update_one(
        {"$or": [{"id": proforma_id}, {"_id": proforma_id}]},
        {"$set": {"statut": statut}}
    )
    
    if result.matched_count == 0:
        try:
            await db.proformas.update_one(
                {"_id": ObjectId(proforma_id)},
                {"$set": {"statut": statut}}
            )
        except:
            pass
    
    return {"message": f"Proforma mis à jour avec le statut: {statut}"}

@app.delete("/api/proformas/{proforma_id}")
async def supprimer_proforma(proforma_id: str, motif: str = Query("Non précisé", description="Motif de la suppression"), current_user: dict = Depends(manager_and_admin())):
    """Supprimer un proforma - Manager et Admin"""
    print(f"🗑️ SUPPRESSION PROFORMA - Tentative de suppression pour ID: {proforma_id}, Motif: {motif}")
    
    # Vérifier si le proforma existe
    proforma = await db.proformas.find_one({"$or": [{"id": proforma_id}, {"_id": proforma_id}]})
    
    if not proforma:
        try:
            from bson import ObjectId
            proforma = await db.proformas.find_one({"_id": ObjectId(proforma_id)})
        except:
            pass
    
    if not proforma:
        raise HTTPException(status_code=404, detail="Proforma non trouvé")
    
    # Vérifier que le proforma peut être supprimé
    if proforma.get("statut") == "convertie" and proforma.get("facture_id"):
        raise HTTPException(status_code=400, detail="Impossible de supprimer un proforma déjà converti en facture")
    
    # Sauvegarder le proforma dans un historique de suppression
    proforma_archive = {
        "id": str(uuid.uuid4()),
        "proforma_original": proforma,
        "motif_suppression": motif,
        "utilisateur_suppression": current_user.get("email", ""),
        "date_suppression": datetime.now()
    }
    await db.proformas_supprimes.insert_one(proforma_archive)
    
    # Supprimer le proforma
    if "_id" in proforma and not proforma.get("id"):
        result = await db.proformas.delete_one({"_id": proforma["_id"]})
    else:
        result = await db.proformas.delete_one({"id": proforma["id"]})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Erreur lors de la suppression du proforma")
    
    print(f"✅ SUPPRESSION PROFORMA - Proforma {proforma.get('numero', 'N/A')} supprimé avec succès")
    
    return {"message": "Proforma supprimé avec succès"}

# CONVERSION Routes
@app.post("/api/devis/{devis_id}/convert-to-proforma")
async def convertir_devis_proforma(devis_id: str, current_user: dict = Depends(manager_and_admin())):
    """Convertir un devis en proforma - Manager et Admin"""
    devis = await db.devis.find_one({"$or": [{"id": devis_id}, {"_id": devis_id}]})
    
    if not devis:
        try:
            devis = await db.devis.find_one({"_id": ObjectId(devis_id)})
        except:
            pass
    
    if not devis:
        raise HTTPException(status_code=404, detail="Devis non trouvé")
    
    # Créer un proforma à partir du devis
    proforma = Proforma(
        id=str(uuid.uuid4()),
        numero=generate_proforma_number(),
        devis_id=str(devis["_id"]) if "_id" in devis else devis.get("id"),
        client_id=devis["client_id"],
        client_nom=devis["client_nom"],
        client_email=devis["client_email"],
        client_adresse=devis.get("client_adresse"),
        devise=devis["devise"],
        lignes=[LigneProforma(**ligne) for ligne in devis["lignes"]],
        total_ht_usd=devis["total_ht_usd"],
        total_ht_fc=devis["total_ht_fc"],
        total_tva_usd=devis["total_tva_usd"],
        total_tva_fc=devis["total_tva_fc"],
        total_ttc_usd=devis["total_ttc_usd"],
        total_ttc_fc=devis["total_ttc_fc"],
        date_creation=datetime.now(),
        notes=devis.get("notes", "Proforma généré à partir du devis " + devis.get("numero", "")),
        conditions=devis.get("conditions")
    )
    
    proforma_dict = proforma.dict()
    await db.proformas.insert_one(proforma_dict)
    
    # Marquer le devis comme "converti"
    await db.devis.update_one(
        {"$or": [{"id": devis_id}, {"_id": devis_id}]},
        {"$set": {"statut": "converti"}}
    )
    
    return {"message": "Devis converti en proforma", "proforma_id": proforma.id, "proforma_numero": proforma.numero}

@app.post("/api/proformas/{proforma_id}/convert-to-facture")
async def convertir_proforma_facture(proforma_id: str, current_user: dict = Depends(manager_and_admin())):
    """Convertir un proforma en facture - Manager et Admin"""
    proforma = await db.proformas.find_one({"$or": [{"id": proforma_id}, {"_id": proforma_id}]})
    
    if not proforma:
        try:
            proforma = await db.proformas.find_one({"_id": ObjectId(proforma_id)})
        except:
            pass
    
    if not proforma:
        raise HTTPException(status_code=404, detail="Proforma non trouvé")
    if proforma.get("statut") == "convertie" or proforma.get("facture_id"):
        raise HTTPException(status_code=409, detail="Ce proforma a déjà été converti en facture")
    
    # Créer une facture à partir du proforma
    facture = Facture(
        id=str(uuid.uuid4()),
        numero=generate_invoice_number(),
        client_id=proforma["client_id"],
        client_nom=proforma["client_nom"],
        client_email=proforma["client_email"],
        client_adresse=proforma.get("client_adresse"),
        devise=proforma["devise"],
        lignes=[LigneFacture(**ligne) for ligne in proforma["lignes"]],
        total_ht_usd=proforma["total_ht_usd"],
        total_ht_fc=proforma["total_ht_fc"],
        total_tva_usd=proforma["total_tva_usd"],
        total_tva_fc=proforma["total_tva_fc"],
        total_ttc_usd=proforma["total_ttc_usd"],
        total_ttc_fc=proforma["total_ttc_fc"],
        date_creation=datetime.now(),
        notes=proforma.get("notes", "Facture générée à partir du proforma " + proforma.get("numero", ""))
    )
    
    facture_dict = facture.dict()
    await db.factures.insert_one(facture_dict)
    
    # Marquer le proforma comme "convertie" et lier la facture. L'application envoie l'_id Mongo
    # en texte : on met à jour le document trouvé, sinon la conversion pourrait être refaite.
    await db.proformas.update_one({"_id": proforma["_id"]}, {"$set": {"statut": "convertie", "facture_id": facture.id}})
    # Abonnements de véhicules facturés par ce proforma : ils pointent désormais vers la facture
    ids_proforma = [i for i in (proforma.get("id"), str(proforma["_id"])) if i]
    # Proforma de renouvellement facturé : chaque abonnement repart pour une période depuis son échéance
    async for abonnement in db.vehicle_subscriptions.find({"proforma_renouvellement_id": {"$in": ids_proforma}}):
        plan = await get_subscription_plan_by_id(abonnement["plan_id"]) or {}
        debut = abonnement["end_date"]
        await db.vehicle_subscriptions.update_one({"_id": abonnement["_id"]}, {
            "$set": {"start_date": debut, "end_date": calculate_subscription_end_date(debut, plan.get("billing_cycle", "annual"))},
            "$unset": {"proforma_renouvellement_id": ""},
        })
    await db.vehicle_subscriptions.update_many({"last_invoice_id": {"$in": ids_proforma}}, {"$set": {"last_invoice_id": facture.id}})
    
    return {"message": "Proforma converti en facture", "facture_id": facture.id, "facture_numero": facture.numero}

# OPPORTUNITÉS Routes
@app.get("/api/opportunites")
async def get_opportunites(
    client_id: str = Query(None, description="Filtrer par client"),
    etape: str = Query(None, description="Filtrer par étape"),
    priorite: str = Query(None, description="Filtrer par priorité"),
    commercial_id: str = Query(None, description="Filtrer par commercial"),
    search: str = Query(None, description="Recherche dans titre et description"),
    current_user: dict = Depends(manager_and_admin())
):
    """Récupérer toutes les opportunités avec filtres optionnels - Manager et Admin"""
    
    # Construire la query MongoDB
    query = {}
    
    if client_id:
        query["client_id"] = client_id
    
    if etape:
        query["etape"] = etape
    
    if priorite:
        query["priorite"] = priorite
    
    if commercial_id:
        query["commercial_id"] = commercial_id
    
    if search:
        query["$or"] = [
            {"titre": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}}
        ]
    
    opportunites = []
    async for opp in db.opportunites.find(query).sort("date_creation", -1):
        opp["id"] = str(opp["_id"]) if "_id" in opp else opp.get("id")
        if "_id" in opp:
            del opp["_id"]
        opportunites.append(opp)
    
    return opportunites

@app.get("/api/opportunites/filtres")
async def get_opportunites_filtres(current_user: dict = Depends(manager_and_admin())):
    """Récupérer les options de filtrage pour les opportunités"""
    
    # Récupérer les étapes distinctes
    etapes = await db.opportunites.distinct("etape")
    
    # Récupérer les priorités distinctes
    priorites = await db.opportunites.distinct("priorite")
    
    # Récupérer les commerciaux distinctes
    commerciaux = await db.opportunites.distinct("commercial_id")
    
    # Récupérer les clients qui ont des opportunités
    clients_avec_opportunites = await db.opportunites.distinct("client_id")
    clients_info = []
    for client_id in clients_avec_opportunites:
        client = await db.clients.find_one({"id": client_id})
        if client:
            clients_info.append({
                "id": client_id,
                "nom": client.get("nom", "Client inconnu")
            })
    
    return {
        "etapes": etapes,
        "priorites": priorites,
        "commerciaux": commerciaux,
        "clients": clients_info
    }

@app.post("/api/opportunites", response_model=Opportunite)
async def create_opportunite(opportunite_data: dict, current_user: dict = Depends(manager_and_admin())):
    """Créer une nouvelle opportunité - Manager et Admin"""
    if opportunite_data.get("valeur_estimee_fc") in (None, ""):
        opportunite_data["valeur_estimee_fc"] = convertir_devise(
            float(opportunite_data.get("valeur_estimee_usd") or 0), "USD", "FC")
    opportunite = await hydrate_document(opportunite_data, Opportunite)
    opportunite.id = str(uuid.uuid4())
    opportunite.date_creation = datetime.now()
    opportunite.commercial_id = current_user["id"]
    
    # Ajuster la probabilité selon l'étape
    if not opportunite.probabilite or opportunite.probabilite == 50:
        opportunite.probabilite = calculer_etape_probabilite(opportunite.etape)
    
    opportunite_dict = opportunite.dict()
    result = await db.opportunites.insert_one(opportunite_dict)
    
    return opportunite

@app.put("/api/opportunites/{opportunite_id}")
async def update_opportunite(opportunite_id: str, opportunite_update: dict, current_user: dict = Depends(manager_and_admin())):
    """Mettre à jour une opportunité - Manager et Admin"""
    
    # Ajuster la probabilité selon l'étape
    if "etape" in opportunite_update:
        opportunite_update["probabilite"] = calculer_etape_probabilite(opportunite_update["etape"])
        if opportunite_update["etape"] in ["ferme_gagne", "ferme_perdu"]:
            opportunite_update["date_cloture_reelle"] = datetime.now()
    
    result = await db.opportunites.update_one(
        {"$or": [{"id": opportunite_id}, {"_id": opportunite_id}]},
        {"$set": opportunite_update}
    )
    
    if result.matched_count == 0:
        try:
            await db.opportunites.update_one(
                {"_id": ObjectId(opportunite_id)},
                {"$set": opportunite_update}
            )
        except:
            pass
    
@app.delete("/api/opportunites/{opportunite_id}")
async def supprimer_opportunite(opportunite_id: str, current_user: dict = Depends(manager_and_admin())):
    """Supprimer une opportunité - Manager et Admin"""
    filtre = {"id": opportunite_id}
    if not await db.opportunites.find_one(filtre) and ObjectId.is_valid(opportunite_id):
        filtre = {"_id": ObjectId(opportunite_id)}
    result = await db.opportunites.delete_one(filtre)
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Opportunité non trouvée")
    return {"message": "Opportunité supprimée"}

@app.post("/api/opportunites/{opportunite_id}/lier-client")
async def lier_opportunite_client(opportunite_id: str, request: dict, current_user: dict = Depends(manager_and_admin())):
    """Lier une opportunité à un client supplémentaire - Manager et Admin"""
    nouveau_client_id = request.get("client_id")
    
    if not nouveau_client_id:
        raise HTTPException(status_code=400, detail="client_id requis")
    
    # Vérifier que le client existe
    client = await db.clients.find_one({"$or": [{"id": nouveau_client_id}, {"_id": nouveau_client_id}]})
    if not client:
        try:
            from bson import ObjectId
            client = await db.clients.find_one({"_id": ObjectId(nouveau_client_id)})
        except:
            pass
    
    if not client:
        raise HTTPException(status_code=404, detail="Client non trouvé")
    
    # Vérifier que l'opportunité existe
    opportunite = await db.opportunites.find_one({"$or": [{"id": opportunite_id}, {"_id": opportunite_id}]})
    if not opportunite:
        try:
            from bson import ObjectId
            opportunite = await db.opportunites.find_one({"_id": ObjectId(opportunite_id)})
        except:
            pass
    
    if not opportunite:
        raise HTTPException(status_code=404, detail="Opportunité non trouvée")
    
    # Créer une nouvelle opportunité liée au nouveau client
    nouvelle_opportunite = Opportunite(
        id=str(uuid.uuid4()),
        titre=f"{opportunite['titre']} - {client['nom']}",
        description=f"Opportunité liée - {opportunite.get('description', '')}",
        client_id=nouveau_client_id,
        client_nom=client["nom"],
        valeur_estimee_usd=opportunite["valeur_estimee_usd"],
        valeur_estimee_fc=opportunite["valeur_estimee_fc"],
        devise=opportunite["devise"],
        probabilite=opportunite["probabilite"],
        etape=opportunite["etape"],
        priorite=opportunite["priorite"],
        date_creation=datetime.now(),
        date_cloture_prevue=opportunite.get("date_cloture_prevue"),
        notes=f"Opportunité liée à {opportunite.get('titre', '')} (ID: {opportunite_id})",
        commercial_id=current_user["id"]
    )
    
    # Insérer la nouvelle opportunité
    nouvelle_opportunite_dict = nouvelle_opportunite.dict()
    await db.opportunites.insert_one(nouvelle_opportunite_dict)
    
    # Mettre à jour l'opportunité originale pour ajouter une référence
    await db.opportunites.update_one(
        {"$or": [{"id": opportunite_id}, {"_id": opportunite_id}]},
        {"$addToSet": {"opportunites_liees": nouvelle_opportunite.id}}
    )
    
    # Mettre à jour la nouvelle opportunité pour ajouter une référence à l'originale
    await db.opportunites.update_one(
        {"id": nouvelle_opportunite.id},
        {"$set": {"opportunite_source": opportunite_id, "opportunites_liees": [opportunite_id]}}
    )
    
    return {
        "message": "Opportunité liée avec succès",
        "nouvelle_opportunite_id": nouvelle_opportunite.id,
        "client_nom": client["nom"]
    }

@app.get("/api/opportunites/{opportunite_id}/liees")
async def get_opportunites_liees(opportunite_id: str, current_user: dict = Depends(manager_and_admin())):
    """Récupérer les opportunités liées à une opportunité - Manager et Admin"""
    
    # Chercher les opportunités liées (celles qui ont cette opportunité comme source)
    opportunites_liees = []
    async for opp in db.opportunites.find({"opportunite_source": opportunite_id}):
        opp["id"] = str(opp["_id"]) if "_id" in opp else opp.get("id")
        if "_id" in opp:
            del opp["_id"]
        opportunites_liees.append(opp)
    
    # Chercher aussi les opportunités qui ont cette opportunité dans leurs opportunites_liees
    async for opp in db.opportunites.find({"opportunites_liees": opportunite_id}):
        opp["id"] = str(opp["_id"]) if "_id" in opp else opp.get("id")
        if "_id" in opp:
            del opp["_id"]
        if opp not in opportunites_liees:
            opportunites_liees.append(opp)
    
    return opportunites_liees

# COMMANDES Routes
@app.get("/api/commandes", response_model=List[Commande])
async def get_commandes(current_user: dict = Depends(manager_and_admin())):
    """Récupérer toutes les commandes - Manager et Admin"""
    commandes = []
    async for cmd in db.commandes.find().sort("date_creation", -1):
        cmd["id"] = str(cmd["_id"]) if "_id" in cmd else cmd.get("id")
        if "_id" in cmd:
            del cmd["_id"]
        commandes.append(cmd)
    return commandes

@app.post("/api/commandes", response_model=Commande)
async def create_commande(commande: Commande, current_user: dict = Depends(manager_and_admin())):
    """Créer une nouvelle commande - Manager et Admin"""
    commande.id = str(uuid.uuid4())
    commande.numero = generate_commande_number()
    commande.date_creation = datetime.now()
    
    commande_dict = commande.dict()
    result = await db.commandes.insert_one(commande_dict)
    
    return commande

@app.put("/api/commandes/{commande_id}/statut")
async def update_commande_statut(commande_id: str, statut: str, current_user: dict = Depends(manager_and_admin())):
    """Mettre à jour le statut d'une commande - Manager et Admin"""
    update_data = {"statut": statut}
    
    if statut == "confirmee":
        update_data["date_confirmation"] = datetime.now()
    elif statut == "livree":
        update_data["date_livraison_reelle"] = datetime.now()
    
    result = await db.commandes.update_one(
        {"$or": [{"id": commande_id}, {"_id": commande_id}]},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        try:
            await db.commandes.update_one(
                {"_id": ObjectId(commande_id)},
                {"$set": update_data}
            )
        except:
            pass
    
    return {"message": f"Commande mise à jour avec le statut: {statut}"}

# STATISTIQUES VENTE
@app.get("/api/vente/stats", response_model=VenteStats)
async def get_vente_stats(current_user: dict = Depends(manager_and_admin())):
    """Récupérer les statistiques de vente - Manager et Admin"""
    
    # Statistiques générales
    total_devis = await db.devis.count_documents({})
    total_devis_acceptes = await db.devis.count_documents({"statut": "accepte"})
    taux_conversion_devis = (total_devis_acceptes / total_devis * 100) if total_devis > 0 else 0
    
    total_opportunites = await db.opportunites.count_documents({})
    opportunites_en_cours = await db.opportunites.count_documents({"etape": {"$nin": ["ferme_gagne", "ferme_perdu"]}})
    
    total_commandes = await db.commandes.count_documents({})
    commandes_en_cours = await db.commandes.count_documents({"statut": {"$nin": ["livree", "annulee"]}})
    
    # Valeur du pipeline
    pipeline_cursor = db.opportunites.find({"etape": {"$nin": ["ferme_gagne", "ferme_perdu"]}})
    valeur_pipeline_usd = 0
    valeur_pipeline_fc = 0
    
    async for opp in pipeline_cursor:
        valeur_pipeline_usd += opp.get("valeur_estimee_usd", 0) * (opp.get("probabilite", 0) / 100)
        valeur_pipeline_fc += opp.get("valeur_estimee_fc", 0) * (opp.get("probabilite", 0) / 100)
    
    # CA mensuel devis et commandes
    now = datetime.now()
    debut_mois = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    devis_mois = db.devis.find({"statut": "accepte", "date_acceptation": {"$gte": debut_mois}})
    ca_devis_mois_usd = 0
    ca_devis_mois_fc = 0
    
    async for devis in devis_mois:
        ca_devis_mois_usd += devis.get("total_ttc_usd", 0)
        ca_devis_mois_fc += devis.get("total_ttc_fc", 0)
    
    commandes_mois = db.commandes.find({"statut": "livree", "date_livraison_reelle": {"$gte": debut_mois}})
    ca_commandes_mois_usd = 0
    ca_commandes_mois_fc = 0
    
    async for cmd in commandes_mois:
        ca_commandes_mois_usd += cmd.get("total_usd", 0)
        ca_commandes_mois_fc += cmd.get("total_fc", 0)
    
    # Top clients et produits (simplifié pour l'instant)
    top_clients = []
    top_services = []
    
    return VenteStats(
        total_devis=total_devis,
        total_devis_acceptes=total_devis_acceptes,
        taux_conversion_devis=round(taux_conversion_devis, 2),
        total_opportunites=total_opportunites,
        opportunites_en_cours=opportunites_en_cours,
        valeur_pipeline_usd=round(valeur_pipeline_usd, 2),
        valeur_pipeline_fc=round(valeur_pipeline_fc, 2),
        total_commandes=total_commandes,
        commandes_en_cours=commandes_en_cours,
        ca_devis_mois_usd=round(ca_devis_mois_usd, 2),
        ca_devis_mois_fc=round(ca_devis_mois_fc, 2),
        ca_commandes_mois_usd=round(ca_commandes_mois_usd, 2),
        ca_commandes_mois_fc=round(ca_commandes_mois_fc, 2),
        top_clients=top_clients,
        top_services=top_services
    )

@app.get("/api/paiements")
async def get_paiements(page: int = Query(1, ge=1), limit: int = Query(10, ge=1, le=1000),
                        facture_id: Optional[str] = Query(None, description="Filtrer par facture"),
                        current_user: dict = Depends(comptable_manager_admin())):
    """Récupérer tous les paiements avec pagination - Comptable, Manager et Admin"""
    skip = (page - 1) * limit
    
    # Compter le total des paiements
    query = {}
    if facture_id:
        facture = await trouver_facture(facture_id)
        ids = [facture_id] + ([facture.get("id"), str(facture["_id"])] if facture else [])
        query = {"facture_id": {"$in": [i for i in ids if i]}}
    total_paiements = await db.paiements.count_documents(query)
    
    # Récupérer les paiements avec pagination
    paiements = []
    async for paiement in db.paiements.find(query).sort("date_paiement", -1).skip(skip).limit(limit):
        # Normaliser les données pour compatibilité ancien/nouveau schéma
        paiement = normalize_paiement(dict(paiement))
        paiements.append(paiement)
    
    # Calculer les métadonnées de pagination
    total_pages = (total_paiements + limit - 1) // limit
    has_next = page < total_pages
    has_prev = page > 1
    
    return {
        "paiements": paiements,
        "pagination": {
            "page": page,
            "limit": limit,
            "total": total_paiements,
            "total_pages": total_pages,
            "has_next": has_next,
            "has_prev": has_prev
        }
    }

@app.delete("/api/paiements/{paiement_id}")
async def supprimer_paiement(paiement_id: str, motif: str = Query("Non précisé", description="Motif de la suppression"), current_user: dict = Depends(comptable_manager_admin())):
    """Supprimer un paiement - Comptable, Manager et Admin"""
    print(f"🗑️ SUPPRESSION PAIEMENT - Tentative de suppression pour ID: {paiement_id}, Motif: {motif}")
    
    # Vérifier si le paiement existe
    paiement = await db.paiements.find_one({"$or": [{"id": paiement_id}, {"_id": paiement_id}]})
    
    if not paiement:
        try:
            from bson import ObjectId
            paiement = await db.paiements.find_one({"_id": ObjectId(paiement_id)})
        except:
            pass
    
    if not paiement:
        raise HTTPException(status_code=404, detail="Paiement non trouvé")
    
    # Vérifier le statut du paiement
    if paiement.get("statut") == "valide":
        raise HTTPException(status_code=400, detail="Impossible de supprimer un paiement validé")
    
    # Sauvegarder le paiement dans un historique de suppression
    paiement_archive = {
        "id": str(uuid.uuid4()),
        "paiement_original": paiement,
        "motif_suppression": motif,
        "utilisateur_suppression": current_user.get("email", ""),
        "date_suppression": datetime.now()
    }
    await db.paiements_supprimes.insert_one(paiement_archive)
    
    # Supprimer le paiement
    if "_id" in paiement and not paiement.get("id"):
        result = await db.paiements.delete_one({"_id": paiement["_id"]})
    else:
        result = await db.paiements.delete_one({"id": paiement["id"]})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Erreur lors de la suppression du paiement")

    # Retirer l'entrée de caisse créée par ce paiement
    if paiement.get("caisse_transaction_id") and ObjectId.is_valid(paiement["caisse_transaction_id"]):
        await db.transactions.delete_one({"_id": ObjectId(paiement["caisse_transaction_id"])})
    elif paiement.get("id"):
        await db.transactions.delete_many({"paiement_id": paiement["id"]})

    # Recalculer le statut de la facture associée
    if paiement.get("facture_id"):
        facture = await trouver_facture(paiement["facture_id"])
        if facture:
            await recalculer_statut_facture(facture)
    
    print(f"✅ SUPPRESSION PAIEMENT - Paiement {paiement.get('reference_paiement', 'N/A')} supprimé avec succès")
    
    return {"message": "Paiement supprimé avec succès"}

# Simulation des intégrations
async def simulate_email_send(email: str, numero_facture: str):
    """Simule l'envoi d'email"""
    print(f"📧 EMAIL SIMULÉ - Envoi de la facture {numero_facture} à {email}")

# Route Statistics
@app.get("/api/stats", response_model=StatsResponse)
async def get_stats(current_user: dict = Depends(all_authenticated())):
    """Récupérer les statistiques - Tous les utilisateurs authentifiés"""
    total_clients = await db.clients.count_documents({})
    total_services = await db.services.count_documents({"actif": True})
    total_factures = await db.factures.count_documents({})
    
    # Calculer le CA mensuel et annuel
    now = datetime.now()
    debut_mois = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    debut_annee = now.replace(month=1, day=1, hour=0, minute=0, second=0, microsecond=0)
    
    factures_mois = []
    async for facture in db.factures.find({
        "statut": "payee",
        "date_paiement": {"$gte": debut_mois}
    }):
        factures_mois.append(facture)
    
    factures_annee = []
    async for facture in db.factures.find({
        "statut": "payee",
        "date_paiement": {"$gte": debut_annee}
    }):
        factures_annee.append(facture)
    
    ca_mensuel_usd = sum(f.get("total_ttc_usd", 0) for f in factures_mois)
    ca_mensuel_fc = sum(f.get("total_ttc_fc", 0) for f in factures_mois)
    ca_annuel_usd = sum(f.get("total_ttc_usd", 0) for f in factures_annee)
    ca_annuel_fc = sum(f.get("total_ttc_fc", 0) for f in factures_annee)
    
    # Factures impayées
    factures_impayees = []
    async for facture in db.factures.find({"statut": {"$in": ["envoyee", "brouillon"]}}):
        factures_impayees.append(facture)
    
    nb_impayees = len(factures_impayees)
    montant_impaye_usd = sum(f.get("total_ttc_usd", 0) for f in factures_impayees)
    montant_impaye_fc = sum(f.get("total_ttc_fc", 0) for f in factures_impayees)
    
    # Produits en stock bas
    services_stock_bas = await db.services.count_documents({
        "gestion_stock": True,
        "$expr": {"$lt": ["$stock_actuel", "$stock_minimum"]}
    })
    
    # Taux de change actuel
    taux = await db.taux_change.find_one({"actif": True}, sort=[("date_creation", -1)])
    taux_actuel = taux.get("taux", 2800.0) if taux else 2800.0
    
    # Calculer le revenue total incluant toutes les factures (pas seulement les payées)
    toutes_factures = []
    async for facture in db.factures.find({}):  # Toutes les factures, tous statuts
        toutes_factures.append(facture)
    
    total_revenue_usd = sum(f.get("total_ttc_usd", 0) for f in toutes_factures)
    
    return StatsResponse(
        total_clients=total_clients,
        total_services=total_services,
        total_factures=total_factures,
        ca_mensuel_usd=ca_mensuel_usd,
        ca_mensuel_fc=ca_mensuel_fc,
        ca_annuel_usd=ca_annuel_usd,
        ca_annuel_fc=ca_annuel_fc,
        factures_impayees=nb_impayees,
        montant_impaye_usd=montant_impaye_usd,
        montant_impaye_fc=montant_impaye_fc,
        services_stock_bas=services_stock_bas,
        taux_change_actuel=taux_actuel,
        totalRevenue=total_revenue_usd
    )

@app.post("/api/paiements/{paiement_id}/valider")
async def valider_paiement(paiement_id: str, current_user: dict = Depends(comptable_manager_admin())):
    """Valider un paiement - Comptable, Manager et Admin"""
    """Valide un paiement en changeant son statut vers 'completed'"""
    # Chercher le paiement
    paiement = await db.paiements.find_one({"$or": [{"id": paiement_id}, {"_id": paiement_id}]})
    
    if not paiement:
        try:
            paiement = await db.paiements.find_one({"_id": ObjectId(paiement_id)})
        except:
            pass
    
    if not paiement:
        raise HTTPException(status_code=404, detail="Paiement non trouvé")
    
    # Mettre à jour le statut du paiement
    result = await db.paiements.update_one(
        {"$or": [{"id": paiement_id}, {"_id": paiement_id}]},
        {"$set": {"statut": "completed", "date_paiement": datetime.now()}}
    )
    
    if result.matched_count == 0:
        try:
            await db.paiements.update_one(
                {"_id": ObjectId(paiement_id)},
                {"$set": {"statut": "completed", "date_paiement": datetime.now()}}
            )
        except:
            pass
    
    # Marquer la facture correspondante comme payée
    facture_id = paiement.get("facture_id")
    if facture_id:
        await db.factures.update_one(
            {"$or": [{"id": facture_id}, {"_id": facture_id}]},
            {"$set": {"statut": "payee", "date_paiement": datetime.now()}}
        )
    
    return {"message": "Paiement validé et facture marquée comme payée"}

@app.get("/api/conversion")
async def convertir_montant(montant: float, devise_source: str, devise_cible: str):
    """Convertit un montant d'une devise à une autre"""
    if devise_source == devise_cible:
        return {"montant_converti": montant, "taux": 1.0}
    
    taux = TAUX_CHANGE.get(f"{devise_source}_TO_{devise_cible}")
    if not taux:
        # Récupérer le taux depuis la base de données
        taux_db = await db.taux_change.find_one({"actif": True}, sort=[("date_creation", -1)])
        if taux_db:
            if devise_source == "USD" and devise_cible == "FC":
                taux = taux_db.get("taux", 2800.0)
            elif devise_source == "FC" and devise_cible == "USD":
                taux = 1.0 / taux_db.get("taux", 2800.0)
        else:
            taux = 1.0
    
    montant_converti = convertir_devise(montant, devise_source, devise_cible, taux)
    
    return {
        "montant_converti": montant_converti,
        "taux": taux,
        "devise_source": devise_source,
        "devise_cible": devise_cible
    }

# ===== CONFIGURATION ROUTES =====

@app.post("/api/config/logo")
async def upload_logo_config(request: dict, current_user: dict = Depends(admin_support())):
    """Téléverser un nouveau logo - Support seulement"""
    try:
        logo_data = request.get("logo")
        filename = request.get("filename", "logo.png")
        
        if not logo_data:
            raise HTTPException(status_code=400, detail="Aucune image fournie")
        
        # Sauvegarder dans la base de données (ou fichier selon votre préférence)
        config_update = {
            "logo_url": logo_data,
            "logo_filename": filename,
            "updated_at": datetime.now(),
            "updated_by": current_user["id"]
        }
        
        # Mettre à jour ou créer la configuration
        await db.app_config.update_one(
            {"type": "logo"},
            {"$set": config_update},
            upsert=True
        )
        
        return {"message": "Logo mis à jour avec succès", "logo_url": logo_data}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la mise à jour du logo: {str(e)}")

@app.put("/api/config/app")
async def update_app_config(config: dict, current_user: dict = Depends(admin_support())):
    """Mettre à jour la configuration de l'application - Support seulement"""
    try:
        config_update = {
            **config,
            "updated_at": datetime.now(),
            "updated_by": current_user["id"]
        }
        
        # Mettre à jour la configuration générale
        await db.app_config.update_one(
            {"type": "general"},
            {"$set": config_update},
            upsert=True
        )
        
        return {"message": "Configuration mise à jour avec succès"}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la mise à jour de la configuration: {str(e)}")

@app.get("/api/config")
async def get_app_config(current_user: dict = Depends(admin_support())):
    """Récupérer la configuration de l'application - Support seulement"""
    try:
        # Récupérer la configuration générale
        general_config = await db.app_config.find_one({"type": "general"}) or {}
        logo_config = await db.app_config.find_one({"type": "logo"}) or {}
        
        config = {
            "appName": general_config.get("appName", "FacturApp"),
            "theme": general_config.get("theme", "light"),
            "language": general_config.get("language", "fr"),
            "logoUrl": logo_config.get("logo_url", "/logo.png")
        }
        
        return config
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la récupération de la configuration: {str(e)}")

async def _categories_initialisees():
    """Crée la liste de catégories par défaut une seule fois (première utilisation).
    Ensuite, les suppressions sont définitives, même si la liste devient vide."""
    if await db.app_config.find_one({"key": "categories_initialisees"}):
        return
    if CATEGORIES_SERVICE and await db.categories.count_documents({}) == 0:
        await db.categories.insert_many([dict(c) for c in CATEGORIES_SERVICE])
    await db.app_config.insert_one({"key": "categories_initialisees", "value": True, "date_creation": datetime.now()})

async def _trouver_categorie(category_id: str):
    return await db.categories.find_one({"$or": [{"id": category_id}, {"nom": category_id}]}, {"_id": 0})

@app.get("/api/categories")
async def get_categories(current_user: dict = Depends(get_current_user)):
    """Récupérer toutes les catégories de services disponibles"""
    await _categories_initialisees()
    return [c async for c in db.categories.find({}, {"_id": 0})]

@app.post("/api/categories")
async def create_category(category_data: dict, current_user: dict = Depends(manager_and_admin())):
    """Créer une nouvelle catégorie de service"""
    await _categories_initialisees()
    nom = (category_data.get("nom") or "").strip()
    if not nom:
        raise HTTPException(status_code=400, detail="Le nom de la catégorie est obligatoire")
    if await db.categories.find_one({"nom": nom}):
        raise HTTPException(status_code=400, detail="Cette catégorie existe déjà")
    ids = [int(c["id"]) async for c in db.categories.find({}, {"id": 1}) if str(c.get("id", "")).isdigit()]
    new_category = {"id": str(max(ids) + 1 if ids else 1), "nom": nom, "description": category_data.get("description", "")}
    await db.categories.insert_one(dict(new_category))
    return new_category

@app.put("/api/categories/{category_id}")
async def update_category(category_id: str, category_data: dict, current_user: dict = Depends(manager_and_admin())):
    """Modifier une catégorie existante"""
    await _categories_initialisees()
    category = await _trouver_categorie(category_id)
    if not category:
        raise HTTPException(status_code=404, detail="Catégorie non trouvée")
    changements = {k: category_data[k] for k in ("nom", "description") if category_data.get(k) is not None}
    await db.categories.update_one({"id": category["id"]}, {"$set": changements})
    return {**category, **changements}

@app.delete("/api/categories/{category_id}")
async def delete_category(category_id: str, current_user: dict = Depends(manager_and_admin())):
    """Supprimer une catégorie"""
    await _categories_initialisees()
    category = await _trouver_categorie(category_id)
    if not category:
        raise HTTPException(status_code=404, detail="Catégorie non trouvée")
    await db.categories.delete_one({"id": category["id"]})
    return {"message": "Catégorie supprimée avec succès", "category": category}

@app.put("/api/users/{user_id}/status")
async def toggle_user_status(user_id: str, status_data: dict, current_user: dict = Depends(admin_support())):
    """Activer/désactiver un utilisateur - Admin et Support seulement"""
    try:
        is_active = status_data.get("is_active", True)
        
        result = await db.users.update_one(
            {"$or": [{"id": user_id}, {"_id": user_id}]},
            {"$set": {"is_active": is_active, "updated_at": datetime.now()}}
        )
        
        if result.matched_count == 0:
            try:
                await db.users.update_one(
                    {"_id": ObjectId(user_id)},
                    {"$set": {"is_active": is_active, "updated_at": datetime.now()}}
                )
            except:
                pass
        
        return {"message": f"Utilisateur {'activé' if is_active else 'désactivé'} avec succès"}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors du changement de statut: {str(e)}")

@app.put("/api/users/{user_id}/role")
async def change_user_role(user_id: str, role_data: dict, current_user: dict = Depends(admin_support())):
    """Changer le rôle d'un utilisateur - Admin et Support seulement"""
    try:
        new_role = role_data.get("role")
        valid_roles = ["admin", "manager", "comptable", "utilisateur", "support", "technicien"]
        
        if new_role not in valid_roles:
            raise HTTPException(status_code=400, detail="Rôle invalide")
        
        result = await db.users.update_one(
            {"$or": [{"id": user_id}, {"_id": user_id}]},
            {"$set": {"role": new_role, "updated_at": datetime.now()}}
        )
        
        if result.matched_count == 0:
            try:
                await db.users.update_one(
                    {"_id": ObjectId(user_id)},
                    {"$set": {"role": new_role, "updated_at": datetime.now()}}
                )
            except:
                pass
        
        return {"message": f"Rôle utilisateur mis à jour vers {new_role}"}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la mise à jour du rôle: {str(e)}")

@app.get("/api/health")
async def health_check():
    return {"status": "healthy", "message": "Application de facturation opérationnelle"}

# ===== ENDPOINTS SÉPARÉS POUR GESTION UTILISATEURS ET PARAMÈTRES =====

# Les endpoints /api/users sont maintenant gérés avec les permissions admin_support() ci-dessus
@app.get("/api/parametres")
async def get_parametres(current_user: dict = Depends(admin_support())):
    """Obtenir les paramètres système - Support seulement"""
    try:
        # Statistiques système
        stats = {
            "total_users": await db.users.count_documents({}),
            "total_clients": await db.clients.count_documents({}),
            "total_services": await db.services.count_documents({}),
            "total_factures": await db.factures.count_documents({}),
            "total_devis": await db.devis.count_documents({}),
            "factures_payees": await db.factures.count_documents({"statut": "payee"}),
            "factures_en_attente": await db.factures.count_documents({"statut": {"$in": ["brouillon", "envoyee"]}})
        }
        
        # Taux de change actuel
        taux_change = {
            "taux_change_actuel": TAUX_CHANGE["USD_TO_FC"],
            "derniere_modification": datetime.utcnow()
        }
        
        return {
            "stats": stats,
            "taux_change": taux_change,
            "version": {
                "app": "FacturApp",
                "version": "1.0.0",
                "backend": "FastAPI"
            }
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la récupération des paramètres: {str(e)}")

@app.post("/api/parametres/taux-change")
async def update_taux_change_parametres(taux_data: dict, current_user: dict = Depends(admin_support())):
    """Mettre à jour le taux de change - Support seulement"""
    try:
        nouveau_taux = (await enregistrer_taux_change(taux_data.get("taux"), current_user))["taux"]
        
        return {
            "message": "Taux de change mis à jour avec succès",
            "nouveau_taux": float(nouveau_taux),
            "date_modification": datetime.utcnow()
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la mise à jour du taux: {str(e)}")

@app.get("/api/parametres/health")
async def system_health(current_user: dict = Depends(admin_support())):
    """Vérifier la santé du système - Support seulement"""
    try:
        # Vérifier la connexion MongoDB
        try:
            await db.users.count_documents({})
            db_status = "operational"
        except:
            db_status = "error"
        
        return {
            "status": "healthy",
            "timestamp": datetime.utcnow(),
            "services": {
                "database": db_status,
                "api": "operational",
                "auth": "operational"
            },
            "version": "1.0.0"
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la vérification de santé: {str(e)}")

@app.post("/api/parametres/backup")
async def create_backup(current_user: dict = Depends(admin_support())):
    """Créer une sauvegarde du système - Support seulement"""
    try:
        # Simulation de sauvegarde
        backup_info = {
            "filename": f"facturapp_backup_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.json",
            "timestamp": datetime.utcnow(),
            "created_by": current_user.get("email"),
            "size": "estimated 2.5 MB",
            "status": "success"
        }
        
        return {
            "message": "Sauvegarde créée avec succès",
            "backup": backup_info
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la création de la sauvegarde: {str(e)}")

@app.get("/api/parametres/logs")
async def get_system_logs(current_user: dict = Depends(admin_support())):
    """Obtenir les logs système - Support seulement"""
    try:
        # Simulation des logs système
        logs = [
            {
                "timestamp": datetime.utcnow().isoformat(),
                "level": "INFO",
                "message": f"Authentification réussie pour {current_user.get('email')}",
                "module": "AUTH"
            },
            {
                "timestamp": (datetime.utcnow() - timedelta(minutes=5)).isoformat(),
                "level": "INFO",
                "message": "Nouvelle facture créée",
                "module": "FACTURE"
            },
            {
                "timestamp": (datetime.utcnow() - timedelta(minutes=10)).isoformat(),
                "level": "INFO",
                "message": "Mise à jour du taux de change",
                "module": "PARAMETRES"
            }
        ]
        
        return {"logs": logs}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la récupération des logs: {str(e)}")

# ===== ROUTES GESTION D'OUTILS =====

@app.get("/api/outils", response_model=List[Outil])
async def get_outils(current_user: dict = Depends(technicien_manager_admin())):
    """Récupérer tous les outils - Technicien, Manager et Admin"""
    try:
        outils = []
        cursor = db.outils.find({})
        async for outil in cursor:
            # Normaliser les données pour compatibilité ancien/nouveau schéma
            outil = normalize_outil(dict(outil))
            try:
                outils.append(Outil(**outil))
            except Exception as e:
                print(f"Erreur normalisation outil {outil.get('id', 'unknown')}: {e}")
                continue
        return outils
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la récupération des outils: {str(e)}")

@app.post("/api/outils", response_model=Outil)
async def create_outil(outil: OutilCreate, current_user: dict = Depends(technicien_manager_admin())):
    """Enregistrer un outil - Technicien (sur le terrain), Manager et Admin"""
    outil.nom = outil.nom.strip()
    if not outil.nom:
        raise HTTPException(status_code=400, detail="Saisissez le nom de l'outil")
    if outil.quantite_stock < 0:
        raise HTTPException(status_code=400, detail="La quantité ne peut pas être négative")
    try:
        nouveau_outil = outil.dict()
        if current_user.get("role") == "technicien":
            nouveau_outil["enregistre_par"] = _nom_technicien(current_user) or current_user.get("email")
        
        # Récupérer le nom de l'entrepôt si un entrepôt est spécifié
        entrepot_nom = None
        if nouveau_outil.get("entrepot_id"):
            # First try with the id field (UUID)
            entrepot = await db.entrepots.find_one({"id": nouveau_outil["entrepot_id"]})
            if not entrepot:
                # Try with ObjectId as fallback
                try:
                    from bson import ObjectId
                    entrepot = await db.entrepots.find_one({"_id": ObjectId(nouveau_outil["entrepot_id"])})
                except:
                    pass
            
            if entrepot:
                entrepot_nom = entrepot["nom"]
        
        nouveau_outil.update({
            "id": str(uuid.uuid4()),
            "entrepot_nom": entrepot_nom,
            "quantite_disponible": nouveau_outil["quantite_stock"],
            "date_creation": datetime.now(),
            "date_modification": datetime.now()
        })
        
        await db.outils.insert_one(nouveau_outil)
        
        # Enregistrer un mouvement de stock initial si quantité > 0
        if nouveau_outil["quantite_stock"] > 0:
            mouvement = {
                "id": str(uuid.uuid4()),
                "outil_id": nouveau_outil["id"],
                "type_mouvement": "approvisionnement",
                "quantite": nouveau_outil["quantite_stock"],
                "stock_avant": 0,
                "stock_apres": nouveau_outil["quantite_stock"],
                "motif": "Stock initial",
                "prix_unitaire_usd": nouveau_outil.get("prix_unitaire_usd"),
                "fournisseur": nouveau_outil.get("fournisseur"),
                "date_mouvement": datetime.now(),
                "fait_par": current_user["email"]
            }
            await db.mouvements_outils.insert_one(mouvement)
        
        # insert_one ajoute _id au dict : on renvoie l'id enregistré (uuid), pas l'_id Mongo
        nouveau_outil.pop("_id", None)
        return Outil(**nouveau_outil)
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la création de l'outil: {str(e)}")

@app.put("/api/outils/{outil_id}", response_model=Outil)
async def update_outil(outil_id: str, outil_data: OutilCreate, current_user: dict = Depends(manager_admin())):
    """Mettre à jour un outil - Manager et Admin uniquement"""
    try:
        outil_update = outil_data.dict()
        outil_update["date_modification"] = datetime.now()
        
        # Vérifier que l'outil existe
        outil_existant = await db.outils.find_one({"$or": [{"id": outil_id}, {"_id": outil_id}]})
        if not outil_existant:
            try:
                outil_existant = await db.outils.find_one({"_id": ObjectId(outil_id)})
            except:
                pass
                
        if not outil_existant:
            raise HTTPException(status_code=404, detail="Outil non trouvé")
        
        # Le stock change uniquement par approvisionnement, affectation ou retour (traçabilité)
        outil_update.pop("quantite_stock", None)
        
        result = await db.outils.update_one(
            {"$or": [{"id": outil_id}, {"_id": outil_id}]},
            {"$set": outil_update}
        )
        
        if result.matched_count == 0:
            try:
                await db.outils.update_one(
                    {"_id": ObjectId(outil_id)},
                    {"$set": outil_update}
                )
            except:
                pass
        
        # Récupérer l'outil mis à jour
        outil_maj = await db.outils.find_one({"$or": [{"id": outil_id}, {"_id": outil_id}]})
        if not outil_maj:
            try:
                outil_maj = await db.outils.find_one({"_id": ObjectId(outil_id)})
            except:
                pass
        
        outil_maj["id"] = str(outil_maj["_id"]) if "_id" in outil_maj else outil_maj.get("id")
        if "_id" in outil_maj:
            del outil_maj["_id"]
        return Outil(**outil_maj)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la mise à jour de l'outil: {str(e)}")

@app.delete("/api/outils/{outil_id}")
async def delete_outil(outil_id: str, current_user: dict = Depends(manager_admin())):
    """Supprimer un outil - Manager et Admin uniquement"""
    try:
        # Vérifier s'il y a des affectations actives
        affectations_actives = await db.affectations_outils.count_documents({
            "outil_id": outil_id,
            "statut": "affecte"
        })
        
        if affectations_actives > 0:
            raise HTTPException(
                status_code=400, 
                detail="Impossible de supprimer l'outil : des affectations sont encore actives"
            )
        
        result = await db.outils.delete_one({"$or": [{"id": outil_id}, {"_id": outil_id}]})
        
        if result.deleted_count == 0:
            try:
                result = await db.outils.delete_one({"_id": ObjectId(outil_id)})
            except:
                pass
                
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Outil non trouvé")
        
        return {"message": "Outil supprimé avec succès"}
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la suppression de l'outil: {str(e)}")


@app.get("/api/outils/technicien/mes-outils", response_model=List[Outil])
async def get_mes_outils_technicien(current_user: dict = Depends(get_current_user)):
    """Récupérer les outils assignés au technicien connecté"""
    try:
        if current_user.get('role') != 'technicien':
            raise HTTPException(status_code=403, detail="Accès réservé aux techniciens")
        
        outils = []
        ids = await db.affectations_outils.distinct("outil_id", {"technicien_id": current_user.get('id'), "statut": "affecte"})
        object_ids = [ObjectId(i) for i in ids if ObjectId.is_valid(i)]
        cursor = db.outils.find({"$or": [{"technicien_id": current_user.get('id')}, {"id": {"$in": ids}}, {"_id": {"$in": object_ids}}]})
        async for outil in cursor:
            outil["id"] = str(outil["_id"]) if "_id" in outil else outil.get("id")
            if "_id" in outil:
                del outil["_id"]
            outils.append(Outil(**outil))
        return outils
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la récupération des outils: {str(e)}")


# EQUIPEMENTS Routes
@app.get("/api/equipements", response_model=List[Equipement])
async def get_equipements(current_user: dict = Depends(get_current_user)):
    """Récupérer tous les équipements"""
    try:
        equipements = []
        # Tout le monde voit le stock (le technicien enregistre et affecte aussi les équipements)
        cursor = db.equipements.find({}).sort("date_creation", -1)
        async for equip in cursor:
            # Normaliser les données pour compatibilité ancien/nouveau schéma
            equip = normalize_equipement(dict(equip))
            try:
                equipements.append(Equipement(**equip))
            except Exception as e:
                print(f"Erreur normalisation équipement {equip.get('id', 'unknown')}: {e}")
                continue
        return equipements
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la récupération des équipements: {str(e)}")

@app.get("/api/equipements/{equipement_id}", response_model=Equipement)
async def get_equipement_by_id(equipement_id: str, current_user: dict = Depends(get_current_user)):
    """Récupérer un équipement spécifique"""
    equipement = await db.equipements.find_one({"$or": [{"id": equipement_id}, {"_id": equipement_id}]})
    
    if not equipement:
        try:
            from bson import ObjectId
            equipement = await db.equipements.find_one({"_id": ObjectId(equipement_id)})
        except:
            pass
    
    if not equipement:
        raise HTTPException(status_code=404, detail="Équipement non trouvé")
    
    # Normaliser les données pour compatibilité ancien/nouveau schéma
    equipement = normalize_equipement(dict(equipement))
    return Equipement(**equipement)

@app.post("/api/equipements", response_model=Equipement)
async def create_equipement(equipement: Equipement, current_user: dict = Depends(technicien_manager_admin())):
    """Enregistrer un équipement - Technicien (sur le terrain), Manager et Admin"""
    equipement.nom = equipement.nom.strip()
    if not equipement.nom:
        raise HTTPException(status_code=400, detail="Saisissez le nom de l'équipement")
    equipement.enregistre_par = None
    if current_user.get("role") == "technicien":
        equipement.enregistre_par = _nom_technicien(current_user) or current_user.get("email")
    equipement.id = str(uuid.uuid4())
    equipement.technicien_id = equipement.technicien_nom = equipement.date_affectation = None
    equipement.quantite_stock = max(0, equipement.quantite_stock or 0)
    equipement.quantite_disponible = equipement.quantite_stock
    equipement.date_creation = datetime.now()
    equipement.date_modification = datetime.now()
    
    equipement_dict = equipement.dict()
    result = await db.equipements.insert_one(equipement_dict)
    if equipement.quantite_stock > 0:
        await _mouvement_equipement(equipement.id, equipement.nom, "approvisionnement", equipement.quantite_stock,
                                    0, equipement.quantite_stock, "Stock initial", current_user,
                                    prix=equipement.prix_achat_usd, fournisseur=equipement.fournisseur)
    
    return equipement

@app.put("/api/equipements/{equipement_id}", response_model=Equipement)
async def update_equipement(equipement_id: str, equipement_data: Equipement, current_user: dict = Depends(manager_and_admin())):
    """Mettre à jour un équipement"""
    # Le stock et l'affectation changent uniquement par approvisionnement, affectation ou retour
    equipement_dict = equipement_data.dict(exclude={'id', 'date_creation', 'technicien_id', 'technicien_nom', 'date_affectation',
                                                     'quantite_stock', 'quantite_disponible', 'enregistre_par'})
    equipement_dict['date_modification'] = datetime.now()
    
    result = await db.equipements.update_one(
        {"$or": [{"id": equipement_id}, {"_id": equipement_id}]},
        {"$set": equipement_dict}
    )
    
    if result.matched_count == 0:
        try:
            await db.equipements.update_one(
                {"_id": ObjectId(equipement_id)},
                {"$set": equipement_dict}
            )
        except:
            pass
    
    return await get_equipement_by_id(equipement_id, current_user)

async def _trouver_equipement_brut(equipement_id: str):
    equipement = await db.equipements.find_one({"$or": [{"id": equipement_id}, {"_id": equipement_id}]})
    if not equipement:
        try:
            equipement = await db.equipements.find_one({"_id": ObjectId(equipement_id)})
        except Exception:
            equipement = None
    if not equipement:
        raise HTTPException(status_code=404, detail="Équipement non trouvé")
    return equipement

async def _cloturer_affectation_equipement(equipement_id: str, utilisateur: dict, maintenant: datetime):
    await db.affectations_equipements.update_many(
        {"equipement_id": equipement_id, "statut": "affecte"},
        {"$set": {"statut": "retire", "date_retrait": maintenant, "retire_par": utilisateur["email"]}}
    )

async def _mouvement_equipement(equipement_id, equipement_nom, type_mouvement, quantite, stock_avant, stock_apres, motif,
                                utilisateur, prix=None, fournisseur=None):
    await db.mouvements_equipements.insert_one({
        "id": str(uuid.uuid4()),
        "equipement_id": equipement_id,
        "equipement_nom": equipement_nom,
        "type_mouvement": type_mouvement,
        "quantite": quantite,
        "stock_avant": stock_avant,
        "stock_apres": stock_apres,
        "motif": motif,
        "prix_unitaire_usd": prix,
        "fournisseur": fournisseur,
        "date_mouvement": datetime.now(),
        "fait_par": utilisateur["email"]
    })

def _quantites_equipement(equipement: dict):
    normalise = normalize_equipement(dict(equipement))
    return normalise["quantite_stock"], normalise["quantite_disponible"]

@app.post("/api/equipements/{equipement_id}/approvisionner", response_model=Equipement)
async def approvisionner_equipement(equipement_id: str, approvisionnement: ApprovisionnementOutil, current_user: dict = Depends(manager_and_admin())):
    """Ajouter des unités au stock d'un équipement"""
    if approvisionnement.quantite_ajoutee <= 0:
        raise HTTPException(status_code=400, detail="La quantité doit être supérieure à 0")
    equipement = await _trouver_equipement_brut(equipement_id)
    stock, dispo = _quantites_equipement(equipement)
    maj = {
        "quantite_stock": stock + approvisionnement.quantite_ajoutee,
        "quantite_disponible": dispo + approvisionnement.quantite_ajoutee,
        "date_modification": datetime.now()
    }
    if approvisionnement.prix_unitaire_usd:
        maj["prix_achat_usd"] = approvisionnement.prix_unitaire_usd
    if approvisionnement.fournisseur:
        maj["fournisseur"] = approvisionnement.fournisseur
    await db.equipements.update_one({"_id": equipement["_id"]}, {"$set": maj})
    await _mouvement_equipement(equipement_id, equipement.get("nom"), "approvisionnement", approvisionnement.quantite_ajoutee,
                                stock, maj["quantite_stock"], approvisionnement.notes or "Approvisionnement", current_user,
                                prix=approvisionnement.prix_unitaire_usd or equipement.get("prix_achat_usd"),
                                fournisseur=approvisionnement.fournisseur or equipement.get("fournisseur"))
    return await get_equipement_by_id(equipement_id, current_user)

@app.post("/api/equipements/{equipement_id}/affecter", response_model=Equipement)
async def affecter_equipement(equipement_id: str, affectation: AffectationEquipementCreate, current_user: dict = Depends(technicien_manager_admin())):
    """Affecter une quantité d'un équipement à un technicien - Technicien, Manager et Admin"""
    equipement = await _trouver_equipement_brut(equipement_id)
    technicien = await _exiger_technicien(affectation.technicien_id)
    stock, dispo = _quantites_equipement(equipement)
    if affectation.quantite <= 0:
        raise HTTPException(status_code=400, detail="La quantité doit être supérieure à 0")
    if affectation.quantite > dispo:
        raise HTTPException(status_code=400, detail=f"Quantité non disponible. Disponible : {dispo}")
    maintenant = datetime.now()
    await db.affectations_equipements.insert_one({
        "id": str(uuid.uuid4()),
        "equipement_id": equipement_id,
        "equipement_nom": equipement.get("nom"),
        "numero_serie": equipement.get("numero_serie"),
        "technicien_id": affectation.technicien_id,
        "technicien_nom": _nom_technicien(technicien),
        "quantite": affectation.quantite,
        "date_affectation": maintenant,
        "statut": "affecte",
        "notes": affectation.notes,
        "affecte_par": current_user["email"]
    })
    await db.equipements.update_one({"_id": equipement["_id"]}, {"$set": {
        "quantite_stock": stock, "quantite_disponible": dispo - affectation.quantite, "date_modification": maintenant
    }})
    await _mouvement_equipement(equipement_id, equipement.get("nom"), "affectation", affectation.quantite, dispo,
                                dispo - affectation.quantite, f"Affectation à {_nom_technicien(technicien)}", current_user)
    return await get_equipement_by_id(equipement_id, current_user)

@app.get("/api/affectations-equipements")
async def get_affectations_equipements(current_user: dict = Depends(technicien_manager_admin())):
    """Affectations d'équipements (un technicien ne voit que les siennes)"""
    filtre = {"technicien_id": current_user["id"]} if current_user.get("role") == "technicien" else {}
    return [a async for a in db.affectations_equipements.find(filtre, {"_id": 0}).sort("date_affectation", -1)]

@app.put("/api/affectations-equipements/{affectation_id}/retourner")
async def retourner_equipement(affectation_id: str, retour: RetourEquipement, current_user: dict = Depends(technicien_manager_admin())):
    """Enregistrer le retour d'un équipement affecté"""
    affectation = await db.affectations_equipements.find_one({"id": affectation_id, "statut": "affecte"})
    if not affectation:
        raise HTTPException(status_code=404, detail="Affectation non trouvée ou déjà retournée")
    if current_user.get("role") == "technicien" and current_user["id"] != affectation["technicien_id"]:
        raise HTTPException(status_code=403, detail="Vous ne pouvez retourner que vos propres équipements")
    if retour.etat_retour not in ("bon", "endommage", "perdu"):
        raise HTTPException(status_code=400, detail="État de retour invalide")
    maintenant = datetime.now()
    quantite = affectation.get("quantite", 1)
    await db.affectations_equipements.update_one({"_id": affectation["_id"]}, {"$set": {
        "statut": "retourne" if retour.etat_retour == "bon" else retour.etat_retour,
        "date_retour": maintenant,
        "notes_retour": retour.notes_retour,
        "retour_par": current_user["email"]
    }})
    equipement = await _trouver_equipement_brut(affectation["equipement_id"])
    stock, dispo = _quantites_equipement(equipement)
    if retour.etat_retour == "bon":
        nouvelle_dispo, nouveau_stock = dispo + quantite, stock
    else:
        # Endommagé ou perdu : l'unité sort du stock
        nouvelle_dispo, nouveau_stock = dispo, max(0, stock - quantite)
    maj = {"quantite_stock": nouveau_stock, "quantite_disponible": nouvelle_dispo, "date_modification": maintenant}
    if equipement.get("technicien_id") == affectation["technicien_id"]:
        maj.update({"technicien_id": None, "technicien_nom": None, "date_affectation": None})
    await db.equipements.update_one({"_id": equipement["_id"]}, {"$set": maj})
    await _mouvement_equipement(affectation["equipement_id"], affectation.get("equipement_nom"), "retour", quantite, dispo, nouvelle_dispo,
                                f"Retour {retour.etat_retour} de {affectation.get('technicien_nom')} - {retour.notes_retour or 'Aucune note'}", current_user)
    return {"message": "Retour enregistré", "etat": retour.etat_retour}

@app.get("/api/equipements/rapports/mouvements")
async def rapport_mouvements_equipements(date_debut: Optional[str] = None, date_fin: Optional[str] = None,
                                         current_user: dict = Depends(technicien_manager_admin())):
    """Approvisionnements, affectations et retours d'équipements sur une période"""
    filtre = {}
    try:
        if date_debut or date_fin:
            filtre["date_mouvement"] = {}
            if date_debut:
                filtre["date_mouvement"]["$gte"] = datetime.strptime(date_debut, "%Y-%m-%d")
            if date_fin:
                filtre["date_mouvement"]["$lte"] = datetime.strptime(date_fin, "%Y-%m-%d").replace(hour=23, minute=59, second=59)
    except ValueError:
        raise HTTPException(status_code=400, detail="Format de date invalide. Utilisez YYYY-MM-DD")
    return {"mouvements": [m async for m in db.mouvements_equipements.find(filtre, {"_id": 0}).sort("date_mouvement", -1)]}

class SuppressionMouvements(BaseModel):
    outils: List[str] = []
    equipements: List[str] = []

def _filtre_ids_mouvements(ids: List[str]) -> dict:
    """Retrouve un mouvement par son champ id ou par son _id MongoDB (anciens mouvements)"""
    ids = [i for i in dict.fromkeys(ids) if i]
    object_ids = [ObjectId(i) for i in ids if ObjectId.is_valid(i)]
    return {"$or": [{"id": {"$in": ids}}, {"_id": {"$in": object_ids}}]}

@app.post("/api/stock/mouvements/supprimer")
async def supprimer_mouvements_stock(selection: SuppressionMouvements, current_user: dict = Depends(manager_and_admin())):
    """Suppression en masse de lignes de l'historique des mouvements (le stock n'est pas modifié)"""
    if not selection.outils and not selection.equipements:
        raise HTTPException(status_code=400, detail="Aucun mouvement sélectionné")
    if len(selection.outils) + len(selection.equipements) > 1000:
        raise HTTPException(status_code=400, detail="1000 mouvements au maximum par suppression")
    supprimes = 0
    if selection.outils:
        supprimes += (await db.mouvements_outils.delete_many(_filtre_ids_mouvements(selection.outils))).deleted_count
    if selection.equipements:
        supprimes += (await db.mouvements_equipements.delete_many(_filtre_ids_mouvements(selection.equipements))).deleted_count
    return {"message": f"{supprimes} mouvement(s) supprimé(s)", "supprimes": supprimes}

@app.get("/api/equipements/{equipement_id}/affectations")
async def historique_affectations_equipement(equipement_id: str, current_user: dict = Depends(manager_and_admin())):
    """Historique des affectations d'un équipement"""
    return [a async for a in db.affectations_equipements.find({"equipement_id": equipement_id}, {"_id": 0}).sort("date_affectation", -1)]

@app.delete("/api/equipements/{equipement_id}")
async def supprimer_equipement(equipement_id: str, current_user: dict = Depends(manager_and_admin())):
    """Supprimer un équipement"""
    equipement = await db.equipements.find_one({"$or": [{"id": equipement_id}, {"_id": equipement_id}]})
    
    if not equipement:
        try:
            from bson import ObjectId
            equipement = await db.equipements.find_one({"_id": ObjectId(equipement_id)})
        except:
            pass
    
    if not equipement:
        raise HTTPException(status_code=404, detail="Équipement non trouvé")
    
    if await db.affectations_equipements.count_documents({"equipement_id": equipement_id, "statut": "affecte"}):
        raise HTTPException(status_code=400, detail="Cet équipement est encore chez un technicien : enregistrez d'abord son retour")
    
    if "_id" in equipement and not equipement.get("id"):
        result = await db.equipements.delete_one({"_id": equipement["_id"]})
    else:
        result = await db.equipements.delete_one({"id": equipement["id"]})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Erreur lors de la suppression de l'équipement")
    
    return {"message": "Équipement supprimé avec succès"}


# ========== PARAMÈTRES D'ENTREPRISE ==========

@app.get("/api/settings", response_model=EntrepriseSettings)
async def get_settings(current_user: dict = Depends(get_current_user)):
    """Récupérer les paramètres de l'entreprise"""
    from uuid import uuid4
    from datetime import timezone
    settings = await db.entreprise_settings.find_one({}, {"_id": 0})
    
    if not settings:
        # Créer les paramètres par défaut si ils n'existent pas
        default_settings = EntrepriseSettings().dict()
        default_settings['id'] = str(uuid4())
        default_settings['date_modification'] = datetime.now(timezone.utc).isoformat()
        await db.entreprise_settings.insert_one(default_settings)
        return EntrepriseSettings(**default_settings)
    
    return EntrepriseSettings(**settings)

@app.put("/api/settings", response_model=EntrepriseSettings)
async def update_settings(settings: EntrepriseSettings, current_user: dict = Depends(manager_and_admin())):
    """Mettre à jour les paramètres de l'entreprise - Admin et Manager"""
    from uuid import uuid4
    from datetime import timezone
    settings_dict = settings.dict(exclude={'id'})
    settings_dict['date_modification'] = datetime.now(timezone.utc).isoformat()
    
    # Vérifier si des paramètres existent déjà
    existing = await db.entreprise_settings.find_one({})
    
    if existing:
        # Mettre à jour
        await db.entreprise_settings.update_one(
            {"id": existing.get("id")},
            {"$set": settings_dict}
        )
    else:
        # Créer
        settings_dict['id'] = str(uuid4())
        await db.entreprise_settings.insert_one(settings_dict)
    
    return await get_settings(current_user)

@app.post("/api/settings/upload-logo")
async def upload_logo_settings(file: UploadFile = File(...), current_user: dict = Depends(manager_and_admin())):
    """Uploader un logo d'entreprise - Admin et Manager"""
    from uuid import uuid4
    from datetime import timezone
    try:
        # Créer le dossier uploads s'il n'existe pas
        os.makedirs(uploads_dir, exist_ok=True)
        
        # Vérifier le type de fichier
        allowed_extensions = ['jpg', 'jpeg', 'png', 'gif', 'webp']
        file_extension = file.filename.split('.')[-1].lower() if '.' in file.filename else 'png'
        if file_extension not in allowed_extensions:
            raise HTTPException(status_code=400, detail=f"Type de fichier non autorisé. Extensions autorisées: {', '.join(allowed_extensions)}")
        
        # Générer un nom de fichier unique
        filename = f"logo_{uuid4()}.{file_extension}"
        file_path = os.path.join(uploads_dir, filename)
        
        # Sauvegarder le fichier
        content = await file.read()
        with open(file_path, "wb") as buffer:
            buffer.write(content)
        
        # URL du logo (relatif)
        logo_url = f"/api/uploads/{filename}"
        
        # Mettre à jour les paramètres avec le nouveau logo
        await db.entreprise_settings.update_one(
            {},
            {"$set": {"logo_url": logo_url, "date_modification": datetime.now(timezone.utc).isoformat()}},
            upsert=True
        )
        
        return {"logo_url": logo_url, "message": "Logo uploadé avec succès"}
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"Erreur upload logo: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Erreur lors de l'upload: {str(e)}")


@app.post("/api/outils/{outil_id}/approvisionner")
async def approvisionner_outil(outil_id: str, approvisionnement: ApprovisionnementOutil, current_user: dict = Depends(manager_admin())):
    """Approvisionner un outil - Manager et Admin uniquement"""
    try:
        # Récupérer l'outil
        outil = await db.outils.find_one({"$or": [{"id": outil_id}, {"_id": outil_id}]})
        if not outil:
            try:
                outil = await db.outils.find_one({"_id": ObjectId(outil_id)})
            except:
                pass
                
        if not outil:
            raise HTTPException(status_code=404, detail="Outil non trouvé")
        
        # Mettre à jour les quantités
        ancien_stock = outil.get("quantite_stock", 0)
        ancienne_dispo = outil.get("quantite_disponible", 0)
        
        nouveau_stock = ancien_stock + approvisionnement.quantite_ajoutee
        nouvelle_dispo = ancienne_dispo + approvisionnement.quantite_ajoutee
        
        # Mettre à jour l'outil
        update_data = {
            "quantite_stock": nouveau_stock,
            "quantite_disponible": nouvelle_dispo,
            "date_modification": datetime.now()
        }
        
        if approvisionnement.prix_unitaire_usd:
            update_data["prix_unitaire_usd"] = approvisionnement.prix_unitaire_usd
        if approvisionnement.fournisseur:
            update_data["fournisseur"] = approvisionnement.fournisseur
        if approvisionnement.date_achat:
            update_data["date_achat"] = approvisionnement.date_achat
        
        result = await db.outils.update_one(
            {"$or": [{"id": outil_id}, {"_id": outil_id}]},
            {"$set": update_data}
        )
        
        if result.matched_count == 0:
            try:
                result = await db.outils.update_one(
                    {"_id": ObjectId(outil_id)},
                    {"$set": update_data}
                )
            except:
                pass
                
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Outil non trouvé pour mise à jour")
        
        # Enregistrer le mouvement
        mouvement = {
            "id": str(uuid.uuid4()),
            "outil_id": outil_id,
            "type_mouvement": "approvisionnement",
            "quantite": approvisionnement.quantite_ajoutee,
            "stock_avant": ancien_stock,
            "stock_apres": nouveau_stock,
            "motif": approvisionnement.notes or "Approvisionnement",
            "prix_unitaire_usd": approvisionnement.prix_unitaire_usd or outil.get("prix_unitaire_usd"),
            "fournisseur": approvisionnement.fournisseur or outil.get("fournisseur"),
            "date_mouvement": datetime.now(),
            "fait_par": current_user["email"]
        }
        await db.mouvements_outils.insert_one(mouvement)
        
        return {
            "message": "Outil approvisionné avec succès",
            "quantite_ajoutee": approvisionnement.quantite_ajoutee,
            "nouveau_stock": nouveau_stock,
            "nouvelle_disponibilite": nouvelle_dispo
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de l'approvisionnement: {str(e)}")

# Routes Affectations d'outils
@app.get("/api/affectations", response_model=List[AffectationOutil])
async def get_affectations(current_user: dict = Depends(technicien_manager_admin())):
    """Récupérer les affectations d'outils"""
    try:
        # Si c'est un technicien, ne montrer que ses propres affectations
        if current_user.get("role") == "technicien":
            filter_query = {"technicien_id": current_user["id"]}
        else:
            filter_query = {}
        
        affectations = []
        cursor = db.affectations_outils.find(filter_query).sort("date_affectation", -1)
        async for affectation in cursor:
            affectation["id"] = str(affectation["_id"]) if "_id" in affectation else affectation.get("id")
            if "_id" in affectation:
                del affectation["_id"]
            affectations.append(AffectationOutil(**affectation))
        return affectations
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la récupération des affectations: {str(e)}")

@app.post("/api/outils/{outil_id}/affecter", response_model=AffectationOutil)
async def affecter_outil(outil_id: str, affectation: AffectationOutilCreate, current_user: dict = Depends(technicien_manager_admin())):
    """Affecter un outil à un technicien - Technicien, Manager et Admin"""
    try:
        # Vérifier que l'outil existe
        outil = await db.outils.find_one({"$or": [{"id": outil_id}, {"_id": outil_id}]})
        if not outil:
            try:
                outil = await db.outils.find_one({"_id": ObjectId(outil_id)})
            except:
                pass
                
        if not outil:
            raise HTTPException(status_code=404, detail="Outil non trouvé")
        
        # Vérifier la disponibilité
        if outil.get("quantite_disponible", 0) < affectation.quantite_affectee:
            raise HTTPException(
                status_code=400, 
                detail=f"Quantité non disponible. Disponible: {outil.get('quantite_disponible', 0)}"
            )
        
        # Vérifier que le technicien existe
        technicien = await db.users.find_one({
            "$or": [{"id": affectation.technicien_id}, {"_id": affectation.technicien_id}],
            "role": "technicien"
        })
        if not technicien:
            try:
                technicien = await db.users.find_one({
                    "_id": ObjectId(affectation.technicien_id),
                    "role": "technicien"
                })
            except:
                pass
                
        if not technicien:
            raise HTTPException(status_code=404, detail="Technicien non trouvé")
        
        # Créer l'affectation
        nouvelle_affectation = {
            "id": str(uuid.uuid4()),
            "outil_id": outil_id,
            "outil_nom": outil["nom"],
            "technicien_id": affectation.technicien_id,
            "technicien_nom": _nom_technicien(technicien),
            "quantite_affectee": affectation.quantite_affectee,
            "date_affectation": datetime.now(),
            "date_retour_prevue": affectation.date_retour_prevue,
            "statut": "affecte",
            "notes_affectation": affectation.notes_affectation,
            "affecte_par": current_user["email"]
        }
        
        await db.affectations_outils.insert_one(nouvelle_affectation)
        
        # Mettre à jour la disponibilité de l'outil
        nouvelle_dispo = outil.get("quantite_disponible", 0) - affectation.quantite_affectee
        await db.outils.update_one({"_id": outil["_id"]}, {"$set": {"quantite_disponible": nouvelle_dispo}})
        
        # Enregistrer le mouvement
        mouvement = {
            "id": str(uuid.uuid4()),
            "outil_id": outil_id,
            "type_mouvement": "affectation",
            "quantite": affectation.quantite_affectee,
            "stock_avant": outil.get("quantite_disponible", 0),
            "stock_apres": nouvelle_dispo,
            "motif": f"Affectation à {_nom_technicien(technicien)}",
            "date_mouvement": datetime.now(),
            "fait_par": current_user["email"]
        }
        await db.mouvements_outils.insert_one(mouvement)
        
        nouvelle_affectation["id"] = str(nouvelle_affectation["_id"]) if "_id" in nouvelle_affectation else nouvelle_affectation.get("id")
        if "_id" in nouvelle_affectation:
            del nouvelle_affectation["_id"]
        return AffectationOutil(**nouvelle_affectation)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de l'affectation: {str(e)}")

@app.put("/api/affectations/{affectation_id}/retourner")
async def retourner_outil(affectation_id: str, retour: RetourOutil, current_user: dict = Depends(technicien_manager_admin())):
    """Retourner un outil - Technicien, Manager et Admin"""
    try:
        # Récupérer l'affectation
        affectation = await db.affectations_outils.find_one({
            "$or": [{"id": affectation_id}, {"_id": affectation_id}],
            "statut": "affecte"
        })
        if not affectation:
            try:
                affectation = await db.affectations_outils.find_one({
                    "_id": ObjectId(affectation_id),
                    "statut": "affecte"
                })
            except:
                pass
                
        if not affectation:
            raise HTTPException(status_code=404, detail="Affectation non trouvée ou déjà retournée")
        
        # Vérifier que c'est le technicien concerné ou un manager/admin
        if (current_user.get("role") == "technicien" and 
            current_user["id"] != affectation["technicien_id"]):
            raise HTTPException(status_code=403, detail="Vous ne pouvez retourner que vos propres outils")
        
        # Vérifier la quantité
        if retour.quantite_retournee > affectation["quantite_affectee"]:
            raise HTTPException(
                status_code=400,
                detail="Quantité retournée supérieure à la quantité affectée"
            )
        
        # Mettre à jour l'affectation
        nouveau_statut = "retourne" if retour.etat_retour == "bon" else retour.etat_retour
        
        await db.affectations_outils.update_one(
            {"_id": affectation["_id"]},
            {"$set": {
                "statut": nouveau_statut,
                "date_retour_effective": datetime.now(),
                "notes_retour": retour.notes_retour
            }}
        )
        
        # Mettre à jour la disponibilité de l'outil seulement si en bon état
        outil = await _trouver_outil_brut(affectation["outil_id"])
        if outil and retour.etat_retour == "bon":
            nouvelle_dispo = outil.get("quantite_disponible", 0) + retour.quantite_retournee
            await db.outils.update_one({"_id": outil["_id"]}, {"$set": {"quantite_disponible": nouvelle_dispo}})
        elif outil:
            # Endommagé ou perdu : les unités sortent du stock
            nouveau_stock = max(0, outil.get("quantite_stock", 0) - retour.quantite_retournee)
            await db.outils.update_one({"_id": outil["_id"]}, {"$set": {"quantite_stock": nouveau_stock}})
        
        # Enregistrer le mouvement
        mouvement = {
            "id": str(uuid.uuid4()),
            "outil_id": affectation["outil_id"],
            "type_mouvement": "retour",
            "quantite": retour.quantite_retournee,
            "stock_avant": "N/A",
            "stock_apres": "N/A",
            "motif": f"Retour {retour.etat_retour} - {retour.notes_retour or 'Aucune note'}",
            "date_mouvement": datetime.now(),
            "fait_par": current_user["email"]
        }
        await db.mouvements_outils.insert_one(mouvement)
        
        return {
            "message": "Outil retourné avec succès",
            "quantite_retournee": retour.quantite_retournee,
            "etat": retour.etat_retour
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors du retour: {str(e)}")

@app.put("/api/affectations/{affectation_id}")
async def update_affectation(affectation_id: str, affectation_update: AffectationOutilUpdate, current_user: dict = Depends(manager_admin())):
    """Modifier une affectation d'outil - Manager et Admin uniquement"""
    try:
        # Vérifier que l'affectation existe
        affectation = await db.affectations_outils.find_one({"$or": [{"id": affectation_id}, {"_id": affectation_id}]})
        if not affectation:
            try:
                affectation = await db.affectations_outils.find_one({"_id": ObjectId(affectation_id)})
            except:
                pass
                
        if not affectation:
            raise HTTPException(status_code=404, detail="Affectation non trouvée")
        
        # Préparer les données de mise à jour
        update_data = {}
        for field, value in affectation_update.dict(exclude_none=True).items():
            if value is not None:
                update_data[field] = value
        
        if not update_data:
            raise HTTPException(status_code=400, detail="Aucune donnée à mettre à jour")
        
        # Si on modifie la quantité affectée, vérifier la disponibilité
        if "quantite_affectee" in update_data:
            nouvelle_quantite = update_data["quantite_affectee"]
            ancienne_quantite = affectation.get("quantite_affectee", 0)
            difference = nouvelle_quantite - ancienne_quantite
            
            if difference != 0:
                # Récupérer l'outil
                outil = await db.outils.find_one({"$or": [{"id": affectation["outil_id"]}, {"_id": affectation["outil_id"]}]})
                if not outil:
                    try:
                        outil = await db.outils.find_one({"_id": ObjectId(affectation["outil_id"])})
                    except:
                        pass
                        
                if not outil:
                    raise HTTPException(status_code=404, detail="Outil associé non trouvé")
                
                # Vérifier la disponibilité si on augmente la quantité
                if difference > 0 and outil.get("quantite_disponible", 0) < difference:
                    raise HTTPException(
                        status_code=400, 
                        detail=f"Quantité non disponible. Disponible: {outil.get('quantite_disponible', 0)}, Demandé: {difference}"
                    )
                
                # Mettre à jour la disponibilité de l'outil
                nouvelle_dispo = outil.get("quantite_disponible", 0) - difference
                await db.outils.update_one(
                    {"$or": [{"id": affectation["outil_id"]}, {"_id": affectation["outil_id"]}]},
                    {"$set": {"quantite_disponible": nouvelle_dispo}}
                )
                
                # Enregistrer le mouvement
                mouvement = {
                    "id": str(uuid.uuid4()),
                    "outil_id": affectation["outil_id"],
                    "type_mouvement": "modification_affectation",
                    "quantite": difference,
                    "stock_avant": outil.get("quantite_disponible", 0),
                    "stock_apres": nouvelle_dispo,
                    "motif": f"Modification affectation - Différence: {difference}",
                    "date_mouvement": datetime.now(),
                    "fait_par": current_user["email"]
                }
                await db.mouvements_outils.insert_one(mouvement)
        
        # Mettre à jour l'affectation
        await db.affectations_outils.update_one(
            {"$or": [{"id": affectation_id}, {"_id": affectation_id}]},
            {"$set": update_data}
        )
        
        # Récupérer l'affectation mise à jour
        affectation_updated = await db.affectations_outils.find_one({"$or": [{"id": affectation_id}, {"_id": affectation_id}]})
        if not affectation_updated:
            try:
                affectation_updated = await db.affectations_outils.find_one({"_id": ObjectId(affectation_id)})
            except:
                pass
        
        affectation_updated["id"] = str(affectation_updated["_id"]) if "_id" in affectation_updated else affectation_updated.get("id")
        if "_id" in affectation_updated:
            del affectation_updated["_id"]
        
        return AffectationOutil(**affectation_updated)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la mise à jour: {str(e)}")

@app.delete("/api/affectations/{affectation_id}")
async def delete_affectation(affectation_id: str, motif: str = Query("Non précisé", description="Motif de suppression"), current_user: dict = Depends(manager_admin())):
    """Supprimer une affectation d'outil - Manager et Admin uniquement"""
    try:
        # Vérifier que l'affectation existe
        affectation = await db.affectations_outils.find_one({"$or": [{"id": affectation_id}, {"_id": affectation_id}]})
        if not affectation:
            try:
                affectation = await db.affectations_outils.find_one({"_id": ObjectId(affectation_id)})
            except:
                pass
                
        if not affectation:
            raise HTTPException(status_code=404, detail="Affectation non trouvée")
        
        # Vérifier que l'affectation n'est pas encore retournée
        if affectation.get("statut") not in ["affecte"]:
            raise HTTPException(status_code=400, detail="Seules les affectations actives peuvent être supprimées")
        
        # Récupérer l'outil pour restaurer la disponibilité
        outil = await db.outils.find_one({"$or": [{"id": affectation["outil_id"]}, {"_id": affectation["outil_id"]}]})
        if not outil:
            try:
                outil = await db.outils.find_one({"_id": ObjectId(affectation["outil_id"])})
            except:
                pass
                
        if outil:
            # Restaurer la disponibilité
            quantite_a_restaurer = affectation.get("quantite_affectee", 0)
            nouvelle_dispo = outil.get("quantite_disponible", 0) + quantite_a_restaurer
            await db.outils.update_one(
                {"$or": [{"id": affectation["outil_id"]}, {"_id": affectation["outil_id"]}]},
                {"$set": {"quantite_disponible": nouvelle_dispo}}
            )
            
            # Enregistrer le mouvement
            mouvement = {
                "id": str(uuid.uuid4()),
                "outil_id": affectation["outil_id"],
                "type_mouvement": "suppression_affectation",
                "quantite": quantite_a_restaurer,
                "stock_avant": outil.get("quantite_disponible", 0),
                "stock_apres": nouvelle_dispo,
                "motif": f"Suppression affectation - {motif}",
                "date_mouvement": datetime.now(),
                "fait_par": current_user["email"]
            }
            await db.mouvements_outils.insert_one(mouvement)
        
        # Archiver l'affectation avant suppression
        affectation_archive = {
            **affectation,
            "date_suppression": datetime.now(),
            "supprime_par": current_user["email"],
            "motif_suppression": motif
        }
        await db.affectations_outils_supprimees.insert_one(affectation_archive)
        
        # Supprimer l'affectation
        await db.affectations_outils.delete_one({"$or": [{"id": affectation_id}, {"_id": affectation_id}]})
        
        return {"message": "Affectation supprimée avec succès", "id": affectation_id}
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la suppression: {str(e)}")
@app.get("/api/outils/rapports/mouvements")
async def get_rapport_mouvements_outils(
    date_debut: Optional[str] = None,
    date_fin: Optional[str] = None,
    entrepot_id: Optional[str] = None,
    type_mouvement: Optional[str] = None,
    current_user: dict = Depends(technicien_manager_admin())
):
    """Rapport complet des mouvements d'outils avec filtres"""
    try:
        # Construire les filtres
        filters = {}
        
        # Filtre par dates
        if date_debut or date_fin:
            try:
                filters["date_mouvement"] = {}
                if date_debut:
                    filters["date_mouvement"]["$gte"] = datetime.strptime(date_debut, "%Y-%m-%d")
                if date_fin:
                    filters["date_mouvement"]["$lte"] = datetime.strptime(date_fin, "%Y-%m-%d").replace(hour=23, minute=59, second=59)
            except ValueError:
                raise HTTPException(status_code=400, detail="Format de date invalide. Utilisez YYYY-MM-DD")
        
        # Filtre par entrepôt (via jointure avec les outils)
        entrepot_filter = {}
        if entrepot_id:
            entrepot_filter = {"entrepot_id": entrepot_id}
        
        # Filtre par type de mouvement
        if type_mouvement:
            filters["type_mouvement"] = type_mouvement
        
        # Pipeline d'agrégation pour joindre avec les outils et entrepôts
        pipeline = [
            {"$match": filters},
            {
                "$lookup": {
                    "from": "outils",
                    "localField": "outil_id",
                    "foreignField": "id",
                    "as": "outil_info"
                }
            },
            {"$unwind": {"path": "$outil_info", "preserveNullAndEmptyArrays": True}},
            {
                "$lookup": {
                    "from": "entrepots", 
                    "localField": "outil_info.entrepot_id",
                    "foreignField": "id",
                    "as": "entrepot_info"
                }
            },
            {"$unwind": {"path": "$entrepot_info", "preserveNullAndEmptyArrays": True}},
            {"$sort": {"date_mouvement": -1}}
        ]
        
        # Appliquer le filtre d'entrepôt si spécifié
        if entrepot_id:
            pipeline.insert(2, {"$match": {"outil_info.entrepot_id": entrepot_id}})
        
        mouvements = []
        cursor = db.mouvements_outils.aggregate(pipeline)
        
        noms_outils = {}
        async for mouvement in cursor:
            if not mouvement.get("outil_info"):
                # Mouvement enregistré avec l'identifiant Mongo de l'outil
                if mouvement.get("outil_id") not in noms_outils:
                    noms_outils[mouvement.get("outil_id")] = await _trouver_outil_brut(mouvement.get("outil_id")) if mouvement.get("outil_id") else None
                mouvement["outil_info"] = noms_outils[mouvement.get("outil_id")] or {}
            mouvement_data = {
                "id": str(mouvement["_id"]) if "_id" in mouvement else mouvement.get("id"),
                "outil_id": mouvement.get("outil_id"),
                "outil_nom": mouvement.get("outil_info", {}).get("nom") or mouvement.get("outil_nom") or "Outil supprimé",
                "outil_reference": mouvement.get("outil_info", {}).get("reference"),
                "entrepot_nom": mouvement.get("entrepot_info", {}).get("nom"),
                "type_mouvement": mouvement.get("type_mouvement"),
                "quantite": mouvement.get("quantite"),
                "stock_avant": mouvement.get("stock_avant"),
                "stock_apres": mouvement.get("stock_apres"),
                "motif": mouvement.get("motif"),
                "prix_unitaire_usd": mouvement.get("prix_unitaire_usd"),
                "fournisseur": mouvement.get("fournisseur"),
                "date_mouvement": mouvement.get("date_mouvement"),
                "fait_par": mouvement.get("fait_par")
            }
            mouvements.append(mouvement_data)
        
        # Statistiques du rapport
        stats = {
            "total_mouvements": len(mouvements),
            "approvisionnements": len([m for m in mouvements if m["type_mouvement"] == "approvisionnement"]),
            "affectations": len([m for m in mouvements if m["type_mouvement"] == "affectation"]),
            "retours": len([m for m in mouvements if m["type_mouvement"] == "retour"]),
            "periode": {
                "debut": date_debut or "Début",
                "fin": date_fin or "Aujourd'hui"
            }
        }
        
        return {
            "mouvements": mouvements,
            "statistiques": stats
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la génération du rapport: {str(e)}")


@app.get("/api/outils/{outil_id}/mouvements")
async def get_mouvements_outil(outil_id: str, current_user: dict = Depends(technicien_manager_admin())):
    """Récupérer l'historique des mouvements d'un outil"""
    try:
        mouvements = []
        cursor = db.mouvements_outils.find({"outil_id": outil_id}).sort("date_mouvement", -1)
        async for mouvement in cursor:
            mouvement["id"] = str(mouvement["_id"]) if "_id" in mouvement else mouvement.get("id")
            if "_id" in mouvement:
                del mouvement["_id"]
            mouvements.append(mouvement)
        
        return {"mouvements": mouvements}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la récupération des mouvements: {str(e)}")

# ===== ROUTES GESTION D'ENTREPÔTS =====

@app.get("/api/entrepots", response_model=List[Entrepot])
async def get_entrepots(current_user: dict = Depends(technicien_manager_admin())):
    """Récupérer tous les entrepôts - Technicien, Manager et Admin"""
    try:
        entrepots = []
        cursor = db.entrepots.find({})
        async for entrepot in cursor:
            entrepot["id"] = str(entrepot["_id"]) if "_id" in entrepot else entrepot.get("id")
            if "_id" in entrepot:
                del entrepot["_id"]
            entrepots.append(Entrepot(**entrepot))
        return entrepots
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la récupération des entrepôts: {str(e)}")

@app.post("/api/entrepots", response_model=Entrepot)
async def create_entrepot(entrepot: EntrepotCreate, current_user: dict = Depends(manager_admin())):
    """Créer un nouvel entrepôt - Manager et Admin uniquement"""
    try:
        nouvel_entrepot = entrepot.dict()
        nouvel_entrepot.update({
            "id": str(uuid.uuid4()),
            "date_creation": datetime.now(),
            "date_modification": datetime.now()
        })
        
        await db.entrepots.insert_one(nouvel_entrepot)
        
        nouvel_entrepot["id"] = str(nouvel_entrepot["_id"]) if "_id" in nouvel_entrepot else nouvel_entrepot.get("id")
        if "_id" in nouvel_entrepot:
            del nouvel_entrepot["_id"]
        return Entrepot(**nouvel_entrepot)
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la création de l'entrepôt: {str(e)}")

@app.get("/api/entrepots/{entrepot_id}", response_model=Entrepot)
async def get_entrepot(entrepot_id: str, current_user: dict = Depends(technicien_manager_admin())):
    """Récupérer un entrepôt spécifique"""
    try:
        entrepot = await db.entrepots.find_one({"$or": [{"id": entrepot_id}, {"_id": entrepot_id}]})
        if not entrepot:
            try:
                entrepot = await db.entrepots.find_one({"_id": ObjectId(entrepot_id)})
            except:
                pass
                
        if not entrepot:
            raise HTTPException(status_code=404, detail="Entrepôt non trouvé")
        
        entrepot["id"] = str(entrepot["_id"]) if "_id" in entrepot else entrepot.get("id")
        if "_id" in entrepot:
            del entrepot["_id"]
        return Entrepot(**entrepot)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la récupération de l'entrepôt: {str(e)}")

@app.put("/api/entrepots/{entrepot_id}", response_model=Entrepot)
async def update_entrepot(entrepot_id: str, entrepot_data: EntrepotCreate, current_user: dict = Depends(manager_admin())):
    """Mettre à jour un entrepôt - Manager et Admin uniquement"""
    try:
        entrepot_update = entrepot_data.dict()
        entrepot_update["date_modification"] = datetime.now()
        
        result = await db.entrepots.update_one(
            {"$or": [{"id": entrepot_id}, {"_id": entrepot_id}]},
            {"$set": entrepot_update}
        )
        
        if result.matched_count == 0:
            try:
                result = await db.entrepots.update_one(
                    {"_id": ObjectId(entrepot_id)},
                    {"$set": entrepot_update}
                )
            except:
                pass
                
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Entrepôt non trouvé")
        
        # Récupérer l'entrepôt mis à jour
        entrepot_maj = await db.entrepots.find_one({"$or": [{"id": entrepot_id}, {"_id": entrepot_id}]})
        if not entrepot_maj:
            try:
                entrepot_maj = await db.entrepots.find_one({"_id": ObjectId(entrepot_id)})
            except:
                pass
        
        entrepot_maj["id"] = str(entrepot_maj["_id"]) if "_id" in entrepot_maj else entrepot_maj.get("id")
        if "_id" in entrepot_maj:
            del entrepot_maj["_id"]
        return Entrepot(**entrepot_maj)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la mise à jour de l'entrepôt: {str(e)}")

@app.delete("/api/entrepots/{entrepot_id}")
async def delete_entrepot(entrepot_id: str, current_user: dict = Depends(manager_admin())):
    """Supprimer un entrepôt - Manager et Admin uniquement"""
    try:
        # Vérifier s'il y a des outils dans cet entrepôt
        outils_count = await db.outils.count_documents({"entrepot_id": entrepot_id})
        
        if outils_count > 0:
            raise HTTPException(
                status_code=400, 
                detail=f"Impossible de supprimer l'entrepôt : {outils_count} outil(s) sont encore stocké(s) dans cet entrepôt"
            )
        
        result = await db.entrepots.delete_one({"$or": [{"id": entrepot_id}, {"_id": entrepot_id}]})
        
        if result.deleted_count == 0:
            try:
                result = await db.entrepots.delete_one({"_id": ObjectId(entrepot_id)})
            except:
                pass
                
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Entrepôt non trouvé")
        
        return {"message": "Entrepôt supprimé avec succès"}
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la suppression de l'entrepôt: {str(e)}")

# ===== ROUTES RAPPORTS OUTILS =====

@app.get("/api/outils/stats", response_model=StatsOutils)
async def get_stats_outils(current_user: dict = Depends(technicien_manager_admin())):
    """Récupérer les statistiques des outils"""
    try:
        # Statistiques globales
        total_outils = await db.outils.count_documents({})
        total_stock = await db.outils.aggregate([
            {"$group": {"_id": None, "total": {"$sum": "$quantite_stock"}}}
        ]).to_list(1)
        total_disponible = await db.outils.aggregate([
            {"$group": {"_id": None, "total": {"$sum": "$quantite_disponible"}}}
        ]).to_list(1)
        
        total_stock_val = total_stock[0]["total"] if total_stock else 0
        total_disponible_val = total_disponible[0]["total"] if total_disponible else 0
        total_affecte = total_stock_val - total_disponible_val
        
        # Outils par entrepôt
        outils_par_entrepot = {}
        pipeline = [
            {
                "$group": {
                    "_id": "$entrepot_nom",
                    "count": {"$sum": 1},
                    "stock": {"$sum": "$quantite_stock"}
                }
            }
        ]
        
        cursor = db.outils.aggregate(pipeline)
        async for item in cursor:
            entrepot_nom = item["_id"] or "Sans entrepôt"
            outils_par_entrepot[entrepot_nom] = {
                "count": item["count"],
                "stock": item["stock"]
            }
        
        # Outils par état
        outils_par_etat = {}
        pipeline_etat = [
            {"$group": {"_id": "$etat", "count": {"$sum": 1}}}
        ]
        
        cursor_etat = db.outils.aggregate(pipeline_etat)
        async for item in cursor_etat:
            outils_par_etat[item["_id"]] = item["count"]
        
        # Affectations actives
        affectations_actives = await db.affectations_outils.count_documents({"statut": "affecte"})
        
        return StatsOutils(
            total_outils=total_outils,
            total_stock=total_stock_val,
            total_disponible=total_disponible_val,
            total_affecte=total_affecte,
            outils_par_entrepot=outils_par_entrepot,
            outils_par_etat=outils_par_etat,
            affectations_actives=affectations_actives
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la récupération des statistiques: {str(e)}")

@app.get("/api/outils/rapports/stock-par-entrepot")
async def get_rapport_stock_entrepots(current_user: dict = Depends(technicien_manager_admin())):
    """Rapport des stocks par entrepôt"""
    try:
        # Pipeline d'agrégation pour grouper les outils par entrepôt
        pipeline = [
            {
                "$group": {
                    "_id": "$entrepot_id",
                    "total_outils": {"$sum": 1},
                    "stock_total": {"$sum": "$quantite_stock"},
                    "stock_disponible": {"$sum": "$quantite_disponible"},
                    "valeur_totale_usd": {"$sum": {"$multiply": ["$quantite_stock", "$prix_unitaire_usd"]}},
                    "outils": {
                        "$push": {
                            "nom": "$nom",
                            "reference": "$reference", 
                            "quantite_stock": "$quantite_stock",
                            "quantite_disponible": "$quantite_disponible",
                            "prix_unitaire_usd": "$prix_unitaire_usd"
                        }
                    }
                }
            },
            {
                "$lookup": {
                    "from": "entrepots",
                    "localField": "_id", 
                    "foreignField": "id",
                    "as": "entrepot_info"
                }
            },
            {"$unwind": {"path": "$entrepot_info", "preserveNullAndEmptyArrays": True}}
        ]
        
        stocks_par_entrepot = []
        cursor = db.outils.aggregate(pipeline)
        
        async for stock in cursor:
            stock_data = {
                "entrepot_id": stock.get("_id"),
                "entrepot_nom": stock.get("entrepot_info", {}).get("nom", "Sans entrepôt"),
                "entrepot_adresse": stock.get("entrepot_info", {}).get("adresse", "N/A"),
                "total_outils": stock.get("total_outils", 0),
                "stock_total": stock.get("stock_total", 0),
                "stock_disponible": stock.get("stock_disponible", 0),
                "stock_affecte": stock.get("stock_total", 0) - stock.get("stock_disponible", 0),
                "valeur_totale_usd": round(stock.get("valeur_totale_usd", 0), 2),
                "outils": stock.get("outils", [])
            }
            stocks_par_entrepot.append(stock_data)
        
        # Statistiques globales
        stats = {
            "nombre_entrepots": len(stocks_par_entrepot),
            "stock_total_global": sum([s["stock_total"] for s in stocks_par_entrepot]),
            "stock_disponible_global": sum([s["stock_disponible"] for s in stocks_par_entrepot]),
            "valeur_totale_globale_usd": round(sum([s["valeur_totale_usd"] for s in stocks_par_entrepot]), 2)
        }
        
        return {
            "stocks_par_entrepot": stocks_par_entrepot,
            "statistiques_globales": stats
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la génération du rapport de stock: {str(e)}")

@app.get("/api/outils/{outil_id}", response_model=Outil)
async def get_outil(outil_id: str, current_user: dict = Depends(technicien_manager_admin())):
    """Récupérer un outil spécifique"""
    try:
        outil = await db.outils.find_one({"$or": [{"id": outil_id}, {"_id": outil_id}]})
        if not outil:
            try:
                outil = await db.outils.find_one({"_id": ObjectId(outil_id)})
            except:
                pass
                
        if not outil:
            raise HTTPException(status_code=404, detail="Outil non trouvé")
        
        # Normaliser les données pour compatibilité ancien/nouveau schéma
        outil = normalize_outil(dict(outil))
        return Outil(**outil)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la récupération de l'outil: {str(e)}")

@app.get("/api/affectations/techniciens")
async def get_techniciens(current_user: dict = Depends(manager_admin())):
    """Récupérer la liste des techniciens pour affectation - Manager et Admin uniquement"""
    try:
        techniciens = []
        cursor = db.users.find({"role": "technicien", "is_active": True})
        async for technicien in cursor:
            technicien_data = {
                "id": technicien.get("id", str(technicien["_id"])),
                "nom": technicien["nom"],
                "prenom": technicien["prenom"],
                "email": technicien["email"]
            }
            techniciens.append(technicien_data)
        
        return techniciens
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la récupération des techniciens: {str(e)}")

@app.get("/api/affectations/stats")
async def get_stats_affectations(current_user: dict = Depends(technicien_manager_admin())):
    """Récupérer les statistiques des affectations"""
    try:
        # Si c'est un technicien, ne montrer que ses propres stats
        if current_user.get("role") == "technicien":
            filter_query = {"technicien_id": current_user["id"]}
        else:
            filter_query = {}
        
        total_affectations = await db.affectations_outils.count_documents(filter_query)
        affectations_actives = await db.affectations_outils.count_documents({**filter_query, "statut": "affecte"})
        affectations_retournees = await db.affectations_outils.count_documents({**filter_query, "statut": "retourne"})
        outils_perdus = await db.affectations_outils.count_documents({**filter_query, "statut": "perdu"})
        outils_endommages = await db.affectations_outils.count_documents({**filter_query, "statut": "endommage"})
        
        return {
            "total_affectations": total_affectations,
            "affectations_actives": affectations_actives,
            "affectations_retournees": affectations_retournees,
            "outils_perdus": outils_perdus,
            "outils_endommages": outils_endommages
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la récupération des statistiques d'affectations: {str(e)}")

@app.get("/api/rapports/dashboard")
async def get_dashboard_rapports(current_user: dict = Depends(technicien_manager_admin())):
    """Dashboard global des rapports d'outils"""
    try:
        # Statistiques générales
        stats_outils = await get_stats_outils(current_user)
        stats_affectations = await get_stats_affectations(current_user)
        
        # Mouvements récents (derniers 30 jours)
        date_limite = datetime.now() - timedelta(days=30)
        mouvements_recents = await db.mouvements_outils.count_documents({
            "date_mouvement": {"$gte": date_limite}
        })
        
        # Entrepôts avec le plus d'activité
        pipeline_activite = [
            {"$match": {"date_mouvement": {"$gte": date_limite}}},
            {
                "$lookup": {
                    "from": "outils",
                    "localField": "outil_id",
                    "foreignField": "id",
                    "as": "outil_info"
                }
            },
            {"$unwind": {"path": "$outil_info", "preserveNullAndEmptyArrays": True}},
            {
                "$group": {
                    "_id": "$outil_info.entrepot_nom",
                    "activite": {"$sum": 1}
                }
            },
            {"$sort": {"activite": -1}},
            {"$limit": 5}
        ]
        
        entrepots_actifs = []
        cursor = db.mouvements_outils.aggregate(pipeline_activite)
        async for item in cursor:
            entrepots_actifs.append({
                "entrepot": item["_id"] or "Sans entrepôt",
                "activite": item["activite"]
            })
        
        return {
            "stats_outils": stats_outils.dict(),
            "stats_affectations": stats_affectations,
            "mouvements_recents_30j": mouvements_recents,
            "entrepots_plus_actifs": entrepots_actifs,
            "date_generation": datetime.now()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la génération du dashboard: {str(e)}")

@app.post("/api/rapports/export")
async def export_rapport(
    export_data: dict,
    current_user: dict = Depends(technicien_manager_admin())
):
    """Exporter un rapport au format JSON"""
    try:
        type_rapport = export_data.get("type", "stocks")
        format_export = export_data.get("format", "json")
        
        if format_export != "json":
            raise HTTPException(status_code=400, detail="Seul le format JSON est supporté actuellement")
        
        if type_rapport == "stocks":
            data = await get_rapport_stock_entrepots(current_user)
        elif type_rapport == "mouvements":
            data = await get_rapport_mouvements_outils(
                export_data.get("date_debut"),
                export_data.get("date_fin"),
                export_data.get("entrepot_id"),
                export_data.get("type_mouvement"),
                current_user
            )
        else:
            raise HTTPException(status_code=400, detail="Type de rapport non supporté")
        
        return {
            "export_data": data,
            "type_rapport": type_rapport,
            "format": format_export,
            "date_export": datetime.now(),
            "exporte_par": current_user["email"]
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de l'export: {str(e)}")

# ==============================================================================
# ENDPOINTS DE RAPPORTS COMPLETS - SYSTÈME DE GARAGE AUTOMOBILE
# ==============================================================================

@app.get("/api/rapports/clients")
async def get_rapport_clients(
    date_debut: Optional[str] = None,
    date_fin: Optional[str] = None,
    current_user: dict = Depends(manager_and_admin())
):
    """Rapport détaillé des clients avec leurs véhicules et historique"""
    try:
        # Construire les filtres de dates
        date_filter = {}
        if date_debut and date_fin:
            try:
                debut = datetime.strptime(date_debut, "%Y-%m-%d")
                fin = datetime.strptime(date_fin, "%Y-%m-%d")
                date_filter = {
                    "date_creation": {
                        "$gte": debut,
                        "$lte": fin.replace(hour=23, minute=59, second=59)
                    }
                }
            except ValueError:
                raise HTTPException(status_code=400, detail="Format de date invalide. Utilisez YYYY-MM-DD")

        # Récupérer les clients avec leurs informations
        clients_data = []
        cursor = db.clients.find(date_filter)
        
        async for client in cursor:
            # Calculer le nombre de factures du client
            nb_factures = await db.factures.count_documents({"client_id": client.get("id", str(client["_id"]))})
            
            # Calculer le CA généré par le client
            factures_client = []
            async for facture in db.factures.find({
                "client_id": client.get("id", str(client["_id"])),
                "statut": "payee"
            }):
                factures_client.append(facture)
            
            ca_usd = sum(f.get("total_ttc_usd", 0) for f in factures_client)
            ca_fc = sum(f.get("total_ttc_fc", 0) for f in factures_client)
            
            # Préparer les données du client
            client_data = {
                "id": client.get("id", str(client["_id"])),
                "nom_complet": " ".join(filter(None, [client.get('nom'), client.get('postnom'), client.get('prenom')])),
                "email": client.get("email"),
                "telephone": client.get("telephone"),
                "ville": client.get("ville"),
                "nb_vehicules": len(client.get("vehicules", [])),
                "vehicules": client.get("vehicules", []),
                "date_creation": client.get("date_creation"),
                "nb_factures": nb_factures,
                "ca_genere_usd": ca_usd,
                "ca_genere_fc": ca_fc,
                "derniere_facture": None
            }
            
            # Trouver la dernière facture
            if factures_client:
                derniere_facture = max(factures_client, key=lambda f: f.get("date_creation", datetime.min))
                client_data["derniere_facture"] = derniere_facture.get("date_creation")
            
            clients_data.append(client_data)
        
        # Statistiques globales
        total_clients = len(clients_data)
        total_vehicules = sum(c["nb_vehicules"] for c in clients_data)
        ca_total_usd = sum(c["ca_genere_usd"] for c in clients_data)
        ca_total_fc = sum(c["ca_genere_fc"] for c in clients_data)
        
        # Analyse par formule de service
        formules_stats = {}
        for client in clients_data:
            for vehicule in client["vehicules"]:
                formule = vehicule.get("formule", "Basic")
                if formule not in formules_stats:
                    formules_stats[formule] = {"count": 0, "clients": []}
                formules_stats[formule]["count"] += 1
                if client["id"] not in formules_stats[formule]["clients"]:
                    formules_stats[formule]["clients"].append(client["id"])
        
        # Marques les plus populaires
        marques_stats = {}
        for client in clients_data:
            for vehicule in client["vehicules"]:
                marque = vehicule.get("marque", "Non spécifiée")
                marques_stats[marque] = marques_stats.get(marque, 0) + 1
        
        return {
            "clients": sorted(clients_data, key=lambda x: x["ca_genere_usd"], reverse=True),
            "statistiques": {
                "total_clients": total_clients,
                "total_vehicules": total_vehicules,
                "ca_total_usd": ca_total_usd,
                "ca_total_fc": ca_total_fc,
                "ca_moyen_par_client_usd": ca_total_usd / total_clients if total_clients > 0 else 0,
                "periode": {
                    "debut": date_debut or "Début",
                    "fin": date_fin or "Aujourd'hui"
                }
            },
            "analyses": {
                "repartition_formules": formules_stats,
                "marques_populaires": dict(sorted(marques_stats.items(), key=lambda x: x[1], reverse=True)[:10])
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la génération du rapport clients: {str(e)}")

@app.get("/api/rapports/services") 
async def get_rapport_services(
    date_debut: Optional[str] = None,
    date_fin: Optional[str] = None,
    current_user: dict = Depends(manager_and_admin())
):
    """Rapport de performance des services avec analyse de rentabilité"""
    try:
        # Construire les filtres de dates
        date_filter = {}
        if date_debut and date_fin:
            try:
                debut = datetime.strptime(date_debut, "%Y-%m-%d")
                fin = datetime.strptime(date_fin, "%Y-%m-%d")
                date_filter = {
                    "date_creation": {
                        "$gte": debut,
                        "$lte": fin.replace(hour=23, minute=59, second=59)
                    }
                }
            except ValueError:
                raise HTTPException(status_code=400, detail="Format de date invalide. Utilisez YYYY-MM-DD")

        # Récupérer tous les services
        services_data = []
        cursor = db.services.find({"actif": True})
        
        async for service in cursor:
            service_id = service.get("id", str(service["_id"]))
            
            # Compter les factures contenant ce service dans la période
            facture_filter = date_filter.copy()
            facture_filter["lignes.service_id"] = service_id
            facture_filter["statut"] = "payee"
            
            nb_fois_vendu = 0
            ca_genere_usd = 0
            ca_genere_fc = 0
            quantite_totale = 0
            
            async for facture in db.factures.find(facture_filter):
                for item in facture.get("lignes", []):
                    if item.get("service_id") == service_id:
                        nb_fois_vendu += 1
                        quantite_totale += item.get("quantite", 0)
                        ca_genere_usd += item.get("quantite", 0) * item.get("prix_unitaire_usd", 0)
                        ca_genere_fc += item.get("quantite", 0) * item.get("prix_unitaire_fc", 0)
            
            # Calculer les métriques
            service_data = {
                "id": service_id,
                "nom": service.get("nom"),
                "categorie": service.get("categorie", "Général"),
                "prix_usd": service.get("prix_usd"),
                "prix_fc": service.get("prix_fc"),
                "duree_estimee": service.get("duree_estimee", "Non spécifiée"),
                "nb_fois_vendu": nb_fois_vendu,
                "quantite_totale": quantite_totale,
                "ca_genere_usd": ca_genere_usd,
                "ca_genere_fc": ca_genere_fc,
                "rentabilite": ca_genere_usd / service.get("prix_usd", 1) if service.get("prix_usd", 0) > 0 else 0
            }
            
            services_data.append(service_data)
        
        # Trier par CA décroissant
        services_data.sort(key=lambda x: x["ca_genere_usd"], reverse=True)
        
        # Statistiques globales
        total_services = len(services_data)
        services_vendus = len([s for s in services_data if s["nb_fois_vendu"] > 0])
        ca_total_usd = sum(s["ca_genere_usd"] for s in services_data)
        ca_total_fc = sum(s["ca_genere_fc"] for s in services_data)
        
        # Top 5 services les plus vendus
        top_services = services_data[:5]
        
        # Analyse par catégorie
        categories_stats = {}
        for service in services_data:
            cat = service["categorie"]
            if cat not in categories_stats:
                categories_stats[cat] = {
                    "nb_services": 0,
                    "nb_ventes": 0,
                    "ca_usd": 0,
                    "ca_fc": 0
                }
            categories_stats[cat]["nb_services"] += 1
            categories_stats[cat]["nb_ventes"] += service["nb_fois_vendu"]
            categories_stats[cat]["ca_usd"] += service["ca_genere_usd"]
            categories_stats[cat]["ca_fc"] += service["ca_genere_fc"]
        
        return {
            "services": services_data,
            "top_services": top_services,
            "statistiques": {
                "total_services": total_services,
                "services_vendus": services_vendus,
                "services_non_vendus": total_services - services_vendus,
                "ca_total_usd": ca_total_usd,
                "ca_total_fc": ca_total_fc,
                "ca_moyen_par_service_usd": ca_total_usd / services_vendus if services_vendus > 0 else 0,
                "periode": {
                    "debut": date_debut or "Début",
                    "fin": date_fin or "Aujourd'hui"
                }
            },
            "analyses": {
                "repartition_categories": categories_stats
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la génération du rapport services: {str(e)}")

@app.get("/api/rapports/financier")
async def get_rapport_financier(
    date_debut: Optional[str] = None,
    date_fin: Optional[str] = None,
    grouper_par: str = "mois",  # jour, semaine, mois, annee
    current_user: dict = Depends(manager_and_admin())
):
    """Rapport financier détaillé avec évolution temporelle"""
    try:
        # Construire les filtres de dates
        if date_debut and date_fin:
            try:
                debut = datetime.strptime(date_debut, "%Y-%m-%d")
                fin = datetime.strptime(date_fin, "%Y-%m-%d")
            except ValueError:
                raise HTTPException(status_code=400, detail="Format de date invalide. Utilisez YYYY-MM-DD")
        else:
            # Par défaut, les 12 derniers mois
            fin = datetime.now()
            debut = fin.replace(year=fin.year - 1)

        # Pipeline d'agrégation pour les factures payées
        groupement_format = {
            "jour": "%Y-%m-%d",
            "semaine": "%Y-W%U", 
            "mois": "%Y-%m",
            "annee": "%Y"
        }
        
        pipeline_ca = [
            {
                "$match": {
                    "statut": "payee",
                    "date_paiement": {"$gte": debut, "$lte": fin}
                }
            },
            {
                "$group": {
                    "_id": {"$dateToString": {"format": groupement_format.get(grouper_par, "%Y-%m"), "date": "$date_paiement"}},
                    "nb_factures": {"$sum": 1},
                    "ca_usd": {"$sum": "$total_ttc_usd"},
                    "ca_fc": {"$sum": "$total_ttc_fc"}
                }
            },
            {"$sort": {"_id": 1}}
        ]
        
        evolution_ca = []
        cursor = db.factures.aggregate(pipeline_ca)
        async for periode in cursor:
            evolution_ca.append({
                "periode": periode["_id"],
                "nb_factures": periode["nb_factures"],
                "ca_usd": periode["ca_usd"],
                "ca_fc": periode["ca_fc"]
            })
        
        # Factures impayées avec ancienneté
        factures_impayees = []
        cursor_impayees = db.factures.find({"statut": {"$in": ["envoyee", "brouillon"]}})
        
        async for facture in cursor_impayees:
            date_facture = facture.get("date_creation", datetime.now())
            anciennete = (datetime.now() - date_facture).days
            
            factures_impayees.append({
                "id": facture.get("id", str(facture["_id"])),
                "numero": facture.get("numero"),
                "client_nom": facture.get("client_nom"),
                "total_usd": facture.get("total_ttc_usd", 0),
                "total_fc": facture.get("total_ttc_fc", 0),
                "date_creation": date_facture,
                "anciennete_jours": anciennete,
                "statut": facture.get("statut")
            })
        
        # Trier par ancienneté décroissante
        factures_impayees.sort(key=lambda x: x["anciennete_jours"], reverse=True)
        
        # Répartition des factures par statut
        pipeline_statuts = [
            {"$match": {"date_creation": {"$gte": debut, "$lte": fin}}},
            {"$group": {"_id": "$statut", "count": {"$sum": 1}, "montant_usd": {"$sum": "$total_ttc_usd"}}}
        ]
        
        repartition_statuts = {}
        cursor_statuts = db.factures.aggregate(pipeline_statuts)
        async for statut in cursor_statuts:
            repartition_statuts[statut["_id"]] = {
                "count": statut["count"],
                "montant_usd": statut["montant_usd"]
            }
        
        # Statistiques globales
        ca_total_usd = sum(p["ca_usd"] for p in evolution_ca)
        ca_total_fc = sum(p["ca_fc"] for p in evolution_ca)
        nb_factures_total = sum(p["nb_factures"] for p in evolution_ca)
        
        montant_impaye_usd = sum(f["total_usd"] for f in factures_impayees)
        montant_impaye_fc = sum(f["total_fc"] for f in factures_impayees)
        
        # Panier moyen
        panier_moyen_usd = ca_total_usd / nb_factures_total if nb_factures_total > 0 else 0
        
        return {
            "evolution_ca": evolution_ca,
            "factures_impayees": factures_impayees,
            "statistiques": {
                "periode": {
                    "debut": debut.strftime("%Y-%m-%d"),
                    "fin": fin.strftime("%Y-%m-%d"),
                    "groupement": grouper_par
                },
                "ca_total_usd": ca_total_usd,
                "ca_total_fc": ca_total_fc,
                "nb_factures_payees": nb_factures_total,
                "nb_factures_impayees": len(factures_impayees),
                "montant_impaye_usd": montant_impaye_usd,
                "montant_impaye_fc": montant_impaye_fc,
                "panier_moyen_usd": panier_moyen_usd,
                "taux_recouvrement": (ca_total_usd / (ca_total_usd + montant_impaye_usd) * 100) if (ca_total_usd + montant_impaye_usd) > 0 else 0
            },
            "analyses": {
                "repartition_statuts": repartition_statuts
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la génération du rapport financier: {str(e)}")

@app.get("/api/rapports/analytique")
async def get_rapport_analytique(current_user: dict = Depends(manager_and_admin())):
    """Rapport analytique global avec KPIs et tendances"""
    try:
        # Date de référence
        now = datetime.now()
        debut_mois = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        debut_mois_precedent = (debut_mois - timedelta(days=1)).replace(day=1)
        debut_annee = now.replace(month=1, day=1, hour=0, minute=0, second=0, microsecond=0)
        
        # KPIs principaux
        
        # 1. Clients
        total_clients = await db.clients.count_documents({})
        nouveaux_clients_mois = await db.clients.count_documents({"date_creation": {"$gte": debut_mois}})
        nouveaux_clients_mois_precedent = await db.clients.count_documents({
            "date_creation": {"$gte": debut_mois_precedent, "$lt": debut_mois}
        })
        
        # 2. Factures et CA
        factures_mois = []
        async for f in db.factures.find({"statut": "payee", "date_paiement": {"$gte": debut_mois}}):
            factures_mois.append(f)
        
        factures_mois_precedent = []
        async for f in db.factures.find({
            "statut": "payee", 
            "date_paiement": {"$gte": debut_mois_precedent, "$lt": debut_mois}
        }):
            factures_mois_precedent.append(f)
        
        ca_mois_usd = sum(f.get("total_ttc_usd", 0) for f in factures_mois)
        ca_mois_precedent_usd = sum(f.get("total_ttc_usd", 0) for f in factures_mois_precedent)
        
        # 3. Services les plus demandés (top 5)
        pipeline_services_populaires = [
            {"$unwind": "$items"},
            {"$group": {
                "_id": "$items.service_id",
                "nom_service": {"$first": "$items.nom"},
                "nb_ventes": {"$sum": "$items.quantite"},
                "ca_genere": {"$sum": {"$multiply": ["$items.quantite", "$items.prix_unitaire_usd"]}}
            }},
            {"$sort": {"nb_ventes": -1}},
            {"$limit": 5}
        ]
        
        services_populaires = []
        cursor = db.factures.aggregate(pipeline_services_populaires)
        async for service in cursor:
            services_populaires.append({
                "service_id": service["_id"],
                "nom": service["nom_service"],
                "nb_ventes": service["nb_ventes"],
                "ca_genere_usd": service["ca_genere"]
            })
        
        # 4. Répartition géographique des clients
        pipeline_geo = [
            {"$group": {"_id": "$ville", "count": {"$sum": 1}}},
            {"$sort": {"count": -1}},
            {"$limit": 10}
        ]
        
        repartition_geo = []
        cursor_geo = db.clients.aggregate(pipeline_geo)
        async for ville in cursor_geo:
            repartition_geo.append({
                "ville": ville["_id"] or "Non spécifiée",
                "nb_clients": ville["count"]
            })
        
        # 5. Évolution mensuelle des 12 derniers mois
        evolution_mensuelle = []
        for i in range(12):
            mois_debut = (now.replace(day=1) - timedelta(days=32 * i)).replace(day=1)
            mois_fin = (mois_debut + timedelta(days=32)).replace(day=1) - timedelta(days=1)
            
            factures_mois_i = []
            async for f in db.factures.find({
                "statut": "payee",
                "date_paiement": {"$gte": mois_debut, "$lte": mois_fin}
            }):
                factures_mois_i.append(f)
            
            nouveaux_clients_mois_i = await db.clients.count_documents({
                "date_creation": {"$gte": mois_debut, "$lte": mois_fin}
            })
            
            evolution_mensuelle.append({
                "mois": mois_debut.strftime("%Y-%m"),
                "ca_usd": sum(f.get("total_ttc_usd", 0) for f in factures_mois_i),
                "nb_factures": len(factures_mois_i),
                "nouveaux_clients": nouveaux_clients_mois_i
            })
        
        evolution_mensuelle.reverse()  # Du plus ancien au plus récent
        
        # Calcul des variations
        variation_clients = ((nouveaux_clients_mois - nouveaux_clients_mois_precedent) / nouveaux_clients_mois_precedent * 100) if nouveaux_clients_mois_precedent > 0 else 0
        variation_ca = ((ca_mois_usd - ca_mois_precedent_usd) / ca_mois_precedent_usd * 100) if ca_mois_precedent_usd > 0 else 0
        
        return {
            "kpis": {
                "total_clients": total_clients,
                "nouveaux_clients_mois": nouveaux_clients_mois,
                "variation_clients_pct": variation_clients,
                "ca_mois_usd": ca_mois_usd,
                "variation_ca_pct": variation_ca,
                "nb_factures_mois": len(factures_mois),
                "panier_moyen_usd": ca_mois_usd / len(factures_mois) if len(factures_mois) > 0 else 0
            },
            "tendances": {
                "evolution_mensuelle": evolution_mensuelle,
                "services_populaires": services_populaires,
                "repartition_geographique": repartition_geo
            },
            "comparaisons": {
                "mois_actuel": {
                    "ca_usd": ca_mois_usd,
                    "nb_factures": len(factures_mois),
                    "nouveaux_clients": nouveaux_clients_mois
                },
                "mois_precedent": {
                    "ca_usd": ca_mois_precedent_usd,
                    "nb_factures": len(factures_mois_precedent),
                    "nouveaux_clients": nouveaux_clients_mois_precedent
                }
            },
            "date_generation": now
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la génération du rapport analytique: {str(e)}")

@app.get("/api/rapports/complet")
async def get_rapport_complet(
    date_debut: Optional[str] = None,
    date_fin: Optional[str] = None,
    inclure_details: bool = False,
    current_user: dict = Depends(manager_and_admin())
):
    """Rapport complet combinant tous les modules (clients, services, financier, analytique)"""
    try:
        # Utiliser les endpoints existants pour récupérer les données
        
        # Rapport clients (sans détails pour éviter la surcharge)
        clients_data = await get_rapport_clients(date_debut, date_fin, current_user)
        
        # Rapport services
        services_data = await get_rapport_services(date_debut, date_fin, current_user)
        
        # Rapport financier (groupé par mois par défaut)
        financier_data = await get_rapport_financier(date_debut, date_fin, "mois", current_user)
        
        # Rapport analytique
        analytique_data = await get_rapport_analytique(current_user)
        
        # Résumé exécutif
        resume_executif = {
            "periode": {
                "debut": date_debut or "Début",
                "fin": date_fin or "Aujourd'hui"
            },
            "metriques_cles": {
                "total_clients": clients_data["statistiques"]["total_clients"],
                "total_vehicules": clients_data["statistiques"]["total_vehicules"],
                "ca_total_usd": financier_data["statistiques"]["ca_total_usd"],
                "ca_total_fc": financier_data["statistiques"]["ca_total_fc"],
                "nb_factures_payees": financier_data["statistiques"]["nb_factures_payees"],
                "nb_factures_impayees": financier_data["statistiques"]["nb_factures_impayees"],
                "taux_recouvrement": financier_data["statistiques"]["taux_recouvrement"],
                "panier_moyen_usd": financier_data["statistiques"]["panier_moyen_usd"]
            },
            "top_performers": {
                "meilleur_client": clients_data["clients"][0] if clients_data["clients"] else None,
                "service_star": services_data["top_services"][0] if services_data["top_services"] else None,
                "marque_populaire": list(clients_data["analyses"]["marques_populaires"].keys())[0] if clients_data["analyses"]["marques_populaires"] else None
            }
        }
        
        # Structure du rapport complet
        rapport_complet = {
            "resume_executif": resume_executif,
            "modules": {
                "clients": {
                    "statistiques": clients_data["statistiques"],
                    "analyses": clients_data["analyses"],
                    "details": clients_data["clients"] if inclure_details else []
                },
                "services": {
                    "statistiques": services_data["statistiques"],
                    "top_services": services_data["top_services"],
                    "analyses": services_data["analyses"],
                    "details": services_data["services"] if inclure_details else []
                },
                "financier": {
                    "statistiques": financier_data["statistiques"],
                    "evolution_ca": financier_data["evolution_ca"],
                    "analyses": financier_data["analyses"],
                    "factures_impayees": financier_data["factures_impayees"] if inclure_details else []
                },
                "analytique": {
                    "kpis": analytique_data["kpis"],
                    "tendances": analytique_data["tendances"],
                    "comparaisons": analytique_data["comparaisons"]
                }
            },
            "metadata": {
                "date_generation": datetime.now(),
                "genere_par": current_user["email"],
                "inclure_details": inclure_details,
                "version": "1.0"
            }
        }
        
        return rapport_complet
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la génération du rapport complet: {str(e)}")

# ===== SUBSCRIPTION MANAGEMENT ENDPOINTS =====

@app.get("/api/subscription-plans", response_model=List[SubscriptionPlan])
async def get_subscription_plans(current_user: dict = Depends(all_authenticated())):
    """Récupérer tous les plans d'abonnement"""
    plans = []
    async for plan in db.subscription_plans.find({"is_active": True}).sort("price_usd", 1):
        # Keep the original UUID id if it exists, otherwise use MongoDB _id
        if "id" not in plan and "_id" in plan:
            plan["id"] = str(plan["_id"])
        if "_id" in plan:
            del plan["_id"]
        plans.append(SubscriptionPlan(**plan))
    return plans

@app.get("/api/subscription-plans/{plan_id}", response_model=SubscriptionPlan)
async def get_subscription_plan(
    plan_id: str,
    current_user: dict = Depends(all_authenticated())
):
    """Récupérer un plan d'abonnement spécifique"""
    plan = await get_subscription_plan_by_id(plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Plan d'abonnement non trouvé")
    return SubscriptionPlan(**plan)

@app.post("/api/subscription-plans", response_model=SubscriptionPlan)
async def create_subscription_plan(
    plan_data: SubscriptionPlanCreate,
    current_user: dict = Depends(admin_only())
):
    """Créer un nouveau plan d'abonnement (Admin seulement)"""
    # Vérifier si un plan avec ce nom existe déjà
    existing_plan = await get_subscription_plan_by_name(plan_data.name)
    if existing_plan:
        raise HTTPException(
            status_code=400,
            detail="Un plan avec ce nom existe déjà"
        )
    
    # Calculer le prix FC si pas fourni
    prix_fc = plan_data.price_fc
    if prix_fc is None:
        prix_fc = convertir_devise(plan_data.price_usd, "USD", "FC")
    
    # Créer le nouveau plan
    new_plan = {
        "id": str(uuid.uuid4()),
        "name": plan_data.name,
        "price_usd": plan_data.price_usd,
        "price_fc": prix_fc,
        "description": plan_data.description,
        "features": plan_data.features or [],
        "is_active": True,
        "billing_cycle": plan_data.billing_cycle,
        "date_created": datetime.now(),
        "date_modified": datetime.now()
    }
    
    await db.subscription_plans.insert_one(new_plan)
    
    return SubscriptionPlan(**new_plan)

@app.put("/api/subscription-plans/{plan_id}", response_model=SubscriptionPlan)
async def update_subscription_plan(
    plan_id: str,
    plan_update: SubscriptionPlanUpdate,
    current_user: dict = Depends(admin_only())
):
    """Mettre à jour un plan d'abonnement (Admin seulement)"""
    existing_plan = await get_subscription_plan_by_id(plan_id)
    if not existing_plan:
        raise HTTPException(status_code=404, detail="Plan d'abonnement non trouvé")
    
    # Préparer les données de mise à jour
    update_data = {k: v for k, v in plan_update.model_dump().items() if v is not None}
    
    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="Aucune donnée à mettre à jour"
        )
    
    # Recalculer le prix FC si le prix USD a changé
    if "price_usd" in update_data and "price_fc" not in update_data:
        update_data["price_fc"] = convertir_devise(update_data["price_usd"], "USD", "FC")
    
    update_data["date_modified"] = datetime.now()
    
    # Mise à jour en base
    await db.subscription_plans.update_one(
        {"id": plan_id},
        {"$set": update_data}
    )
    
    # Récupérer le plan mis à jour
    updated_plan = await get_subscription_plan_by_id(plan_id)
    return SubscriptionPlan(**updated_plan)

@app.delete("/api/subscription-plans/{plan_id}")
async def delete_subscription_plan(
    plan_id: str,
    current_user: dict = Depends(admin_only())
):
    """Désactiver un plan d'abonnement (Admin seulement)"""
    existing_plan = await get_subscription_plan_by_id(plan_id)
    if not existing_plan:
        raise HTTPException(status_code=404, detail="Plan d'abonnement non trouvé")
    
    # Vérifier s'il y a des abonnements actifs pour ce plan
    active_subscriptions = await db.vehicle_subscriptions.count_documents({
        "plan_id": plan_id,
        "status": "active"
    })
    
    if active_subscriptions > 0:
        # Désactiver le plan au lieu de le supprimer
        await db.subscription_plans.update_one(
            {"id": plan_id},
            {"$set": {"is_active": False, "date_modified": datetime.now()}}
        )
        return {
            "message": f"Plan désactivé (il y a {active_subscriptions} abonnements actifs)"
        }
    else:
        # Supprimer complètement le plan
        await db.subscription_plans.delete_one({"id": plan_id})
        return {"message": "Plan d'abonnement supprimé avec succès"}

@app.get("/api/clients/{client_id}/subscriptions", response_model=ClientSubscriptionSummary)
async def get_client_subscriptions(
    client_id: str,
    current_user: dict = Depends(all_authenticated())
):
    """Récupérer les abonnements d'un client"""
    # Récupérer le client avec gestion ObjectId/UUID
    client = await db.clients.find_one({"id": client_id})
    
    # Si pas trouvé, essayer par MongoDB _id
    if not client:
        try:
            from bson import ObjectId
            client = await db.clients.find_one({"_id": ObjectId(client_id)})
        except:
            pass
    
    if not client:
        raise HTTPException(status_code=404, detail="Client non trouvé")
    
    # Nettoyer l'ID du client
    if "id" not in client and "_id" in client:
        client["id"] = str(client["_id"])
    if "_id" in client:
        del client["_id"]
    
    # Utiliser l'ID nettoyé pour chercher les abonnements
    client_search_id = client["id"]
    
    # Récupérer tous les abonnements du client
    subscriptions = []
    async for subscription in db.vehicle_subscriptions.find({"client_id": client_search_id}):
        subscription["id"] = str(subscription["_id"]) if "_id" in subscription else subscription.get("id")
        if "_id" in subscription:
            del subscription["_id"]
        subscriptions.append(VehicleSubscription(**subscription))
    
    # Calculer les statistiques
    active_subscriptions = len([s for s in subscriptions if s.status == "active"])
    total_monthly_usd = sum([s.price_usd / 12 for s in subscriptions if s.status == "active"])
    total_monthly_fc = sum([s.price_fc / 12 for s in subscriptions if s.status == "active"])
    total_annual_usd = sum([s.price_usd for s in subscriptions if s.status == "active"])
    total_annual_fc = sum([s.price_fc for s in subscriptions if s.status == "active"])
    
    # Trouver la prochaine date de renouvellement
    next_renewal = None
    for subscription in subscriptions:
        if subscription.status == "active" and subscription.end_date:
            if next_renewal is None or subscription.end_date < next_renewal:
                next_renewal = subscription.end_date
    
    client_name = " ".join(filter(None, [client.get('nom'), client.get('postnom'), client.get('prenom')]))
    
    return ClientSubscriptionSummary(
        client_id=client_search_id,
        client_name=client_name,
        total_vehicles=len(client.get("vehicules", [])),
        active_subscriptions=active_subscriptions,
        total_monthly_usd=total_monthly_usd,
        total_monthly_fc=total_monthly_fc,
        total_annual_usd=total_annual_usd,
        total_annual_fc=total_annual_fc,
        next_renewal_date=next_renewal,
        subscriptions=subscriptions
    )

@app.post("/api/clients/{client_id}/subscriptions")
async def create_vehicle_subscription(
    client_id: str,
    subscription_data: VehicleSubscriptionCreate,
    current_user: dict = Depends(comptable_manager_admin())
):
    """Créer un abonnement pour un véhicule du client"""
    # Vérifier que le client existe avec gestion ObjectId/UUID
    client = await db.clients.find_one({"id": client_id})
    
    # Si pas trouvé, essayer par MongoDB _id
    if not client:
        try:
            from bson import ObjectId
            client = await db.clients.find_one({"_id": ObjectId(client_id)})
        except:
            pass
    
    if not client:
        raise HTTPException(status_code=404, detail="Client non trouvé")
    
    # Nettoyer l'ID du client
    if "id" not in client and "_id" in client:
        client["id"] = str(client["_id"])
    if "_id" in client:
        del client["_id"]
    
    # Utiliser l'ID nettoyé pour les abonnements
    clean_client_id = client["id"]
    
    # Vérifier l'index du véhicule
    vehicules = client.get("vehicules", [])
    if subscription_data.vehicle_index >= len(vehicules):
        raise HTTPException(status_code=400, detail="Index de véhicule invalide")
    
    # Récupérer le plan d'abonnement
    plan = await get_subscription_plan_by_id(subscription_data.plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Plan d'abonnement non trouvé")
    
    # Vérifier s'il y a déjà un abonnement actif pour ce véhicule
    existing_subscription = await db.vehicle_subscriptions.find_one({
        "client_id": clean_client_id,
        "vehicle_index": subscription_data.vehicle_index,
        "status": "active"
    })
    
    if existing_subscription:
        raise HTTPException(
            status_code=400,
            detail="Il y a déjà un abonnement actif pour ce véhicule"
        )
    
    # Créer l'abonnement
    start_date = subscription_data.start_date or datetime.now()
    end_date = calculate_subscription_end_date(start_date, plan["billing_cycle"])
    
    new_subscription = VehicleSubscription(
        id=str(uuid.uuid4()),
        client_id=clean_client_id,
        vehicle_index=subscription_data.vehicle_index,
        plan_id=subscription_data.plan_id,
        plan_name=plan["name"],
        price_usd=plan["price_usd"],
        price_fc=plan.get("price_fc", convertir_devise(plan["price_usd"], "USD", "FC")),
        start_date=start_date,
        end_date=end_date,
        status="active",
        auto_renewal=subscription_data.auto_renewal,
        date_created=datetime.now(),
        date_modified=datetime.now()
    )
    
    subscription_dict = new_subscription.model_dump()
    await db.vehicle_subscriptions.insert_one(subscription_dict)
    
    return {
        "message": "Abonnement créé avec succès",
        "subscription": new_subscription,
        "vehicle": vehicules[subscription_data.vehicle_index]
    }

@app.put("/api/vehicle-subscriptions/{subscription_id}")
async def update_vehicle_subscription(
    subscription_id: str,
    update_data: dict,
    current_user: dict = Depends(comptable_manager_admin())
):
    """Mettre à jour un abonnement de véhicule"""
    # Vérifier que l'abonnement existe (chercher par id ou _id)
    subscription = await db.vehicle_subscriptions.find_one({"id": subscription_id})
    if not subscription:
        try:
            from bson import ObjectId
            subscription = await db.vehicle_subscriptions.find_one({"_id": ObjectId(subscription_id)})
        except:
            pass
    
    if not subscription:
        raise HTTPException(status_code=404, detail="Abonnement non trouvé")
    
    # Si on change le plan, récupérer les nouvelles données
    if "plan_id" in update_data:
        new_plan = await get_subscription_plan_by_id(update_data["plan_id"])
        if not new_plan:
            raise HTTPException(status_code=404, detail="Nouveau plan d'abonnement non trouvé")
        
        # Calculer la nouvelle date de fin basée sur le nouveau plan
        start_date = datetime.fromisoformat(subscription["start_date"]) if isinstance(subscription["start_date"], str) else subscription["start_date"]
        end_date = calculate_subscription_end_date(start_date, new_plan["billing_cycle"])
        
        update_data.update({
            "plan_name": new_plan["name"],
            "price_usd": new_plan["price_usd"],
            "price_fc": new_plan.get("price_fc", convertir_devise(new_plan["price_usd"], "USD", "FC")),
            "end_date": end_date
        })
    
    update_data["date_modified"] = datetime.now()
    
    # Déterminer la clé de recherche basée sur comment on a trouvé l'abonnement
    if "id" in subscription and subscription.get("id"):
        search_key = {"id": subscription["id"]}
    else:
        # Si on a trouvé par _id, utiliser _id pour la mise à jour
        search_key = {"_id": subscription["_id"]}
    
    # Mettre à jour l'abonnement
    await db.vehicle_subscriptions.update_one(
        search_key,
        {"$set": update_data}
    )
    
    # Récupérer l'abonnement mis à jour
    updated_subscription = await db.vehicle_subscriptions.find_one(search_key)
    if not updated_subscription:
        raise HTTPException(status_code=500, detail="Erreur lors de la récupération de l'abonnement mis à jour")
    
    if "_id" in updated_subscription:
        updated_subscription["id"] = str(updated_subscription["_id"])
        del updated_subscription["_id"]
    
    return {
        "message": "Abonnement mis à jour avec succès",
        "subscription": VehicleSubscription(**updated_subscription)
    }

class CorrectionAbonnement(BaseModel):
    """Correction manuelle d'un abonnement enregistré par erreur (statut, date de fin)"""
    status: Literal["active", "expired", "cancelled"]
    end_date: Optional[datetime] = None

@app.put("/api/vehicle-subscriptions/{subscription_id}/corriger")
async def corriger_abonnement(
    subscription_id: str,
    correction: CorrectionAbonnement,
    current_user: dict = Depends(manager_and_admin())
):
    """Corriger le statut ou la date de fin d'un abonnement - Manager et Admin"""
    abonnement = await db.vehicle_subscriptions.find_one({"id": subscription_id})
    if not abonnement:
        try:
            from bson import ObjectId
            abonnement = await db.vehicle_subscriptions.find_one({"_id": ObjectId(subscription_id)})
        except Exception:
            abonnement = None
    if not abonnement:
        raise HTTPException(status_code=404, detail="Abonnement non trouvé")
    if correction.status == "active" and correction.end_date and correction.end_date <= datetime.now():
        raise HTTPException(status_code=400, detail="Un abonnement en cours doit avoir une date de fin à venir.")
    changements = {"status": correction.status, "date_modified": datetime.now()}
    if correction.end_date:
        changements["end_date"] = correction.end_date
    await db.vehicle_subscriptions.update_one({"_id": abonnement["_id"]}, {"$set": changements})
    return {"message": "Abonnement corrigé"}

@app.patch("/api/vehicle-subscriptions/{subscription_id}/toggle-renewal")
async def toggle_subscription_renewal(
    subscription_id: str,
    current_user: dict = Depends(comptable_manager_admin())
):
    """Toggle le renouvellement automatique d'un abonnement"""
    # Vérifier que l'abonnement existe (chercher par id ou _id)
    subscription = await db.vehicle_subscriptions.find_one({"id": subscription_id})
    if not subscription:
        try:
            from bson import ObjectId
            subscription = await db.vehicle_subscriptions.find_one({"_id": ObjectId(subscription_id)})
        except:
            pass
    
    if not subscription:
        raise HTTPException(status_code=404, detail="Abonnement non trouvé")
    
    # Toggle auto_renewal
    new_auto_renewal = not subscription.get("auto_renewal", True)
    
    # Déterminer la clé de recherche basée sur comment on a trouvé l'abonnement
    if "id" in subscription and subscription.get("id"):
        search_key = {"id": subscription["id"]}
    else:
        # Si on a trouvé par _id, utiliser _id pour la mise à jour
        search_key = {"_id": subscription["_id"]}
    
    await db.vehicle_subscriptions.update_one(
        search_key,
        {"$set": {
            "auto_renewal": new_auto_renewal,
            "date_modified": datetime.now()
        }}
    )
    
    return {
        "message": "Renouvellement automatique mis à jour",
        "auto_renewal": new_auto_renewal
    }

# Modifier l'endpoint de création de client pour générer automatiquement la facture proforma
@app.post("/api/clients/{client_id}/generate-proforma")
async def generate_proforma_for_client(
    client_id: str,
    current_user: dict = Depends(comptable_manager_admin())
):
    """Générer une facture proforma pour tous les abonnements actifs du client"""
    # Vérifier que le client existe avec gestion ObjectId/UUID
    client = await db.clients.find_one({"id": client_id})
    
    # Si pas trouvé, essayer par MongoDB _id
    if not client:
        try:
            from bson import ObjectId
            client = await db.clients.find_one({"_id": ObjectId(client_id)})
        except:
            pass
    
    if not client:
        raise HTTPException(status_code=404, detail="Client non trouvé")
    
    # Nettoyer l'ID du client
    if "id" not in client and "_id" in client:
        client["id"] = str(client["_id"])
    if "_id" in client:
        del client["_id"]
    
    # Utiliser l'ID nettoyé pour chercher les abonnements
    clean_client_id = client["id"]
    
    # Récupérer tous les abonnements actifs du client
    subscriptions = []
    async for subscription in db.vehicle_subscriptions.find({
        "client_id": clean_client_id,
        "status": "active"
    }):
        subscription["id"] = str(subscription["_id"]) if "_id" in subscription else subscription.get("id")
        if "_id" in subscription:
            del subscription["_id"]
        subscriptions.append(subscription)
    
    if not subscriptions:
        raise HTTPException(
            status_code=400,
            detail="Aucun abonnement actif trouvé pour ce client"
        )
    
    # Générer la facture proforma
    proforma_id = await create_proforma_invoice_for_subscriptions(clean_client_id, subscriptions)
    
    if not proforma_id:
        raise HTTPException(
            status_code=500,
            detail="Erreur lors de la génération de la facture proforma"
        )
    
    # Mettre à jour les abonnements avec l'ID de la facture
    for subscription in subscriptions:
        await db.vehicle_subscriptions.update_one(
            {"id": subscription["id"]},
            {"$set": {
                "last_invoice_id": proforma_id,
                "date_modified": datetime.now()
            }}
        )
    
    return {
        "message": "Facture proforma générée avec succès",
        "proforma_id": proforma_id,
        "subscriptions_count": len(subscriptions)
    }

async def creer_abonnements_et_proforma(client_id: str, vehicules, anciens_vehicules=None) -> tuple:
    """Crée un abonnement pour chaque véhicule ayant une formule et pas encore d'abonnement actif,
    puis un proforma regroupant ces abonnements. Un véhicule avec une date de réabonnement
    (client déjà abonné) n'est pas facturé maintenant. Retourne (abonnements créés, id du proforma)."""
    subscriptions_created = []
    a_facturer = []
    for vehicle_index, vehicule in enumerate(vehicules or []):
        formule = vehicule.get("formule") if isinstance(vehicule, dict) else getattr(vehicule, "formule", None)
        if not formule:
            continue
        reabonnement = vehicule.get("date_reabonnement") if isinstance(vehicule, dict) else getattr(vehicule, "date_reabonnement", None)
        if isinstance(reabonnement, str):
            reabonnement = datetime.fromisoformat(reabonnement)
        deja_abonne = await db.vehicle_subscriptions.find_one(
            {"client_id": client_id, "vehicle_index": vehicle_index, "status": "active"}
        )
        if deja_abonne:
            # Date de réabonnement saisie ou changée après coup : l'abonnement en cours s'arrête à cette date
            anciens = anciens_vehicules or []
            ancienne = anciens[vehicle_index].get("date_reabonnement") if vehicle_index < len(anciens) and isinstance(anciens[vehicle_index], dict) else None
            if reabonnement and reabonnement != ancienne:
                await db.vehicle_subscriptions.update_one(
                    {"_id": deja_abonne["_id"]},
                    {"$set": {"end_date": reabonnement, "date_modified": datetime.now()}}
                )
            continue
        plan = await get_subscription_plan_by_name(formule)
        if not plan:
            continue
        if reabonnement:
            # Abonnement déjà payé hors FleetMaster : il court jusqu'à la date de réabonnement
            end_date = reabonnement
            start_date = end_date - (calculate_subscription_end_date(end_date, plan["billing_cycle"]) - end_date)
        else:
            start_date = datetime.now()
            end_date = calculate_subscription_end_date(start_date, plan["billing_cycle"])
        new_subscription = VehicleSubscription(
            id=str(uuid.uuid4()),
            client_id=client_id,
            vehicle_index=vehicle_index,
            plan_id=plan["id"],
            plan_name=plan["name"],
            price_usd=plan["price_usd"],
            price_fc=plan.get("price_fc", convertir_devise(plan["price_usd"], "USD", "FC")),
            start_date=start_date,
            end_date=end_date,
            status="active",
            auto_renewal=True,
            date_created=datetime.now(),
            date_modified=datetime.now()
        )
        subscription_dict = new_subscription.model_dump()
        await db.vehicle_subscriptions.insert_one(subscription_dict)
        subscriptions_created.append(subscription_dict)
        if not reabonnement:
            a_facturer.append(subscription_dict)

    proforma_id = None
    if a_facturer:
        proforma_id = await create_proforma_invoice_for_subscriptions(client_id, a_facturer)
        for subscription in a_facturer:
            await db.vehicle_subscriptions.update_one(
                {"id": subscription["id"]},
                {"$set": {"last_invoice_id": proforma_id, "date_modified": datetime.now()}}
            )
    return subscriptions_created, proforma_id

@app.post("/api/clients/with-proforma")
async def create_client_with_proforma(
    client: Client, 
    current_user: dict = Depends(comptable_manager_admin())
):
    """Créer un client et générer automatiquement une facture proforma si des véhicules ont des formules"""
    # Créer le client
    client.id = str(uuid.uuid4())
    client.date_creation = datetime.now()
    client_dict = client.model_dump()
    await db.clients.insert_one(client_dict)
    
    # Créer les abonnements et générer la facture proforma si nécessaire
    subscriptions_created, proforma_id = await creer_abonnements_et_proforma(client.id, client.vehicules)

    # Nettoyer le client_dict pour éviter les problèmes de sérialisation
    clean_client_dict = {}
    for key, value in client_dict.items():
        if key != "_id":  # Exclure _id MongoDB
            clean_client_dict[key] = value
    
    return {
        "client_id": client.id,
        "proforma_id": proforma_id,
        "client": clean_client_dict,
        "subscriptions_created": len(subscriptions_created)
    }


# MISSIONS Routes
@app.get("/api/missions", response_model=List[Mission])
async def get_missions(current_user: dict = Depends(get_current_user)):
    """Récupérer les missions - Filtré par rôle"""
    try:
        missions = []
        
        # Si technicien, ne voir que ses missions assignées
        if current_user.get('role') == 'technicien':
            query = {"technicien_id": current_user.get('id')}
        else:
            # Admin et Manager voient toutes les missions
            query = {}
        
        async for m in db.missions.find(query).sort("date_creation", -1):
            # Normaliser les données pour compatibilité ancien/nouveau schéma
            m = normalize_mission(dict(m))
            try:
                missions.append(Mission(**m))
            except Exception as validation_error:
                print(f"Erreur validation mission {m.get('id', 'unknown')}: {validation_error}")
                continue
        return missions
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la récupération des missions: {str(e)}")

@app.get("/api/missions/{mission_id}", response_model=Mission)
async def get_mission_by_id(mission_id: str, current_user: dict = Depends(manager_and_admin())):
    """Récupérer une mission spécifique - Manager et Admin"""
    mission = await db.missions.find_one({"$or": [{"id": mission_id}, {"_id": mission_id}]})
    
    if not mission:
        try:
            from bson import ObjectId
            mission = await db.missions.find_one({"_id": ObjectId(mission_id)})
        except:
            pass
    
    if not mission:
        raise HTTPException(status_code=404, detail="Mission non trouvée")
    
    # Normaliser les données pour compatibilité ancien/nouveau schéma
    mission = normalize_mission(dict(mission))
    return Mission(**mission)

@app.post("/api/missions", response_model=Mission)
async def create_mission(mission: Mission, current_user: dict = Depends(technicien_manager_admin())):
    """Créer une mission ou une installation - Manager et Admin ; un technicien planifie les siennes"""
    if current_user.get("role") == "technicien":
        mission.technicien_id = current_user.get("id")
        mission.statut = "planifiee"
        mission.rapports_installation = []
        mission.rapport_installation = mission.rapport_mission = None
    technicien = await _exiger_technicien(mission.technicien_id)
    mission.technicien_nom = _nom_technicien(technicien)
    mission.technicien_email = technicien.get("email")
    mission.id = str(uuid.uuid4())
    mission.date_creation = datetime.now()
    
    mission_dict = mission.dict()
    result = await db.missions.insert_one(mission_dict)
    
    return mission

# Ce qu'un technicien peut reprogrammer sur sa propre mission (pas le statut, ni les rapports)
CHAMPS_PLANIFICATION = ("titre", "province", "pays", "nombre_jours", "installation", "equipement", "vehicule",
                        "date_debut", "date_fin", "client_id", "client_nom", "description", "outils_assignes")

@app.put("/api/missions/{mission_id}", response_model=Mission)
async def update_mission(mission_id: str, mission_data: Mission, current_user: dict = Depends(technicien_manager_admin())):
    """Mettre à jour une mission - Manager et Admin ; un technicien reprogramme ses missions non clôturées"""
    if current_user.get("role") == "technicien":
        mission = await _mission_pour_rapport(mission_id, current_user)
        if mission.get("statut") in ("terminee", "annulee"):
            raise HTTPException(status_code=400, detail="La mission est clôturée : elle ne peut plus être reprogrammée")
        champs = mission_data.model_dump(include=set(CHAMPS_PLANIFICATION))
        await db.missions.update_one({"_id": mission["_id"]}, {"$set": champs})
        return await _mission_a_jour(mission)
    technicien = await _exiger_technicien(mission_data.technicien_id)
    mission_data.technicien_nom = _nom_technicien(technicien)
    mission_data.technicien_email = technicien.get("email")
    mission_dict = mission_data.dict(exclude={'id', 'date_creation'})
    
    result = await db.missions.update_one(
        {"$or": [{"id": mission_id}, {"_id": mission_id}]},
        {"$set": mission_dict}
    )
    
    if result.matched_count == 0:
        try:
            await db.missions.update_one(
                {"_id": ObjectId(mission_id)},
                {"$set": mission_dict}
            )
        except:
            pass
    
    return await get_mission_by_id(mission_id, current_user)

async def _mission_pour_rapport(mission_id: str, current_user: dict) -> dict:
    """Mission dont l'utilisateur peut écrire les rapports : technicien assigné, manager ou admin."""
    mission = await db.missions.find_one({"$or": [{"id": mission_id}, {"_id": mission_id}]})
    if not mission and ObjectId.is_valid(mission_id):
        mission = await db.missions.find_one({"_id": ObjectId(mission_id)})
    if not mission:
        raise HTTPException(status_code=404, detail="Mission non trouvée")
    if current_user.get("role") == "technicien" and mission.get("technicien_id") != current_user.get("id"):
        raise HTTPException(status_code=403, detail="Seul le technicien assigné peut rédiger les rapports de cette mission")
    return mission

def fin_prevue_mission(mission: dict) -> Optional[date]:
    """Dernier jour prévu : date de fin, sinon date de début + nombre de jours - 1."""
    def en_date(v):
        if isinstance(v, datetime):
            return v.date()
        if isinstance(v, str) and v:
            try:
                return datetime.fromisoformat(v[:10]).date()
            except ValueError:
                return None
        return None
    fin = en_date(mission.get("date_fin"))
    if fin:
        return fin
    debut = en_date(mission.get("date_debut"))
    if debut:
        return debut + timedelta(days=max(int(mission.get("nombre_jours") or 1), 1) - 1)
    return None

async def _mission_a_jour(mission: dict) -> Mission:
    return Mission(**normalize_mission(dict(await db.missions.find_one({"_id": mission["_id"]}))))

async def _client_de_mission(mission: dict) -> Optional[dict]:
    client_id = mission.get("client_id")
    if not client_id:
        return None
    client = await db.clients.find_one({"$or": [{"id": client_id}, {"_id": client_id}]})
    if not client and ObjectId.is_valid(client_id):
        client = await db.clients.find_one({"_id": ObjectId(client_id)})
    return client

def _libelle_vehicule(v: dict) -> str:
    return " ".join(x for x in [v.get("marque"), v.get("modele")] if x) or "Véhicule"

async def _simcard(sim_id: str) -> Optional[dict]:
    return await db.simcards.find_one({"_id": ObjectId(sim_id)}) if sim_id and ObjectId.is_valid(sim_id) else None

@app.get("/api/missions/{mission_id}/donnees-rapport")
async def donnees_rapport_installation(mission_id: str, current_user: dict = Depends(technicien_manager_admin())):
    """Ce que le formulaire du rapport d'installation propose : véhicules du client,
    équipements affectés au technicien de la mission, cartes SIM disponibles"""
    mission = await _mission_pour_rapport(mission_id, current_user)
    client = await _client_de_mission(mission)
    vehicules = [{"index": i, "libelle": _libelle_vehicule(v), "plaque": v.get("plaque"), "chassis": v.get("numero_chassis")}
                 for i, v in enumerate((client or {}).get("vehicules") or [])]
    equipements = []
    async for a in db.affectations_equipements.find({"technicien_id": mission.get("technicien_id"), "statut": "affecte"}):
        equipements.append({"affectation_id": a["id"], "equipement_id": a.get("equipement_id"),
                            "nom": a.get("equipement_nom"), "numero_serie": a.get("numero_serie"),
                            "quantite": a.get("quantite", 1)})
    simcards = []
    async for sim in db.simcards.find({"statut": "Actif"}):
        if not (sim.get("vehicule_affecte") or "").strip():
            simcards.append({"id": str(sim["_id"]), "numero": sim.get("numero"), "operateur": sim.get("operateur"),
                             "iccid": sim.get("numero_puce_ccid")})
    return {"client": (client or {}).get("nom"), "technicien": mission.get("technicien_nom"),
            "vehicules": vehicules, "equipements": equipements, "simcards": simcards}

@app.post("/api/missions/{mission_id}/rapports-installation", response_model=Mission)
async def ajouter_rapport_installation(mission_id: str, rapport: RapportInstallationJour,
                                       current_user: dict = Depends(technicien_manager_admin())):
    """Rapport d'installation du jour (journalier, plusieurs possibles pendant la mission)"""
    mission = await _mission_pour_rapport(mission_id, current_user)
    if mission.get("statut") in ("terminee", "annulee"):
        raise HTTPException(status_code=400, detail="La mission est clôturée : plus de rapport d'installation possible")
    try:
        jour = datetime.fromisoformat(rapport.date[:10]).date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Date invalide")
    if jour > datetime.now().date():
        raise HTTPException(status_code=400, detail="Un rapport ne peut pas être daté dans le futur")
    if not rapport.travaux.strip():
        raise HTTPException(status_code=400, detail="Décrivez les travaux réalisés")

    # Véhicule : celui de la fiche du client, sinon saisie libre
    vehicule, plaque = (rapport.vehicule or "").strip() or None, (rapport.plaque or "").strip() or None
    if rapport.vehicule_index is not None:
        client = await _client_de_mission(mission)
        liste = (client or {}).get("vehicules") or []
        if not 0 <= rapport.vehicule_index < len(liste):
            raise HTTPException(status_code=400, detail="Véhicule introuvable dans la fiche du client")
        v = liste[rapport.vehicule_index]
        vehicule, plaque = _libelle_vehicule(v), v.get("plaque") or plaque
    repere_vehicule = " — ".join(x for x in [vehicule, plaque] if x) or "véhicule non précisé"

    # Équipement : doit être affecté au technicien de la mission, en quantité suffisante
    affectation = None
    if rapport.affectation_equipement_id:
        affectation = await db.affectations_equipements.find_one({"id": rapport.affectation_equipement_id, "statut": "affecte"})
        if not affectation or affectation.get("technicien_id") != mission.get("technicien_id"):
            raise HTTPException(status_code=400, detail="Cet équipement n'est pas affecté au technicien de la mission")
        if rapport.quantite_installee < 1 or rapport.quantite_installee > affectation.get("quantite", 1):
            raise HTTPException(status_code=400, detail=f"Quantité invalide : {affectation.get('quantite', 1)} en possession du technicien")

    # Carte SIM : active et pas encore installée
    sim = None
    if rapport.simcard_id:
        sim = await _simcard(rapport.simcard_id)
        if not sim or sim.get("statut") != "Actif" or (sim.get("vehicule_affecte") or "").strip():
            raise HTTPException(status_code=400, detail="Cette carte SIM n'est pas disponible")

    maintenant = datetime.now()
    if affectation:
        q = rapport.quantite_installee
        reste = affectation.get("quantite", 1) - q
        await db.affectations_equipements.update_one({"_id": affectation["_id"]}, {"$set": {
            "quantite": reste, **({"statut": "installe", "date_installation": maintenant} if reste == 0 else {})}})
        equipement = await _trouver_equipement_brut(affectation["equipement_id"])
        stock, dispo = _quantites_equipement(equipement)
        # Installé chez le client : l'unité quitte le stock (elle était déjà hors du disponible)
        await db.equipements.update_one({"_id": equipement["_id"]}, {"$set": {
            "quantite_stock": max(0, stock - q), "date_modification": maintenant}})
        await _mouvement_equipement(affectation["equipement_id"], affectation.get("equipement_nom"), "installation", q,
                                    stock, max(0, stock - q),
                                    f"Installé sur {repere_vehicule} (mission « {mission.get('titre')} ») par {affectation.get('technicien_nom')}",
                                    current_user)
    if sim:
        await db.simcards.update_one({"_id": sim["_id"]}, {"$set": {"vehicule_affecte": repere_vehicule}})

    entree = {
        "id": str(uuid.uuid4()),
        "date": jour.isoformat(),
        "vehicule": vehicule,
        "plaque": plaque,
        "vehicule_index": rapport.vehicule_index,
        "equipement": ({"affectation_id": affectation["id"], "equipement_id": affectation.get("equipement_id"),
                        "nom": affectation.get("equipement_nom"), "numero_serie": affectation.get("numero_serie"),
                        "quantite": rapport.quantite_installee} if affectation else None),
        "simcard": ({"id": str(sim["_id"]), "numero": sim.get("numero"), "operateur": sim.get("operateur"),
                     "iccid": sim.get("numero_puce_ccid")} if sim else None),
        "travaux": rapport.travaux.strip(),
        "observations": (rapport.observations or "").strip() or None,
        "auteur": _nom_technicien(current_user) or current_user.get("email"),
        "auteur_id": current_user.get("id"),
        "date_saisie": datetime.now(),
    }
    maj = {"$push": {"rapports_installation": entree}}
    if mission.get("statut", "planifiee") == "planifiee":
        maj["$set"] = {"statut": "en_cours"}
    await db.missions.update_one({"_id": mission["_id"]}, maj)
    return await _mission_a_jour(mission)

@app.delete("/api/missions/{mission_id}/rapports-installation/{rapport_id}", response_model=Mission)
async def supprimer_rapport_installation(mission_id: str, rapport_id: str,
                                         current_user: dict = Depends(technicien_manager_admin())):
    """Supprimer un rapport journalier : son auteur, un manager ou un admin"""
    mission = await _mission_pour_rapport(mission_id, current_user)
    entree = next((r for r in mission.get("rapports_installation", []) if r.get("id") == rapport_id), None)
    if not entree:
        raise HTTPException(status_code=404, detail="Rapport non trouvé")
    if current_user.get("role") == "technicien" and entree.get("auteur_id") != current_user.get("id"):
        raise HTTPException(status_code=403, detail="Vous ne pouvez supprimer que vos propres rapports")
    if mission.get("statut") in ("terminee", "annulee"):
        raise HTTPException(status_code=400, detail="La mission est clôturée : ses rapports ne peuvent plus être supprimés")

    # Annuler l'installation : l'équipement revient chez le technicien, la carte SIM redevient disponible
    eq = entree.get("equipement")
    if eq and eq.get("affectation_id"):
        affectation = await db.affectations_equipements.find_one({"id": eq["affectation_id"]})
        q = int(eq.get("quantite") or 1)
        if affectation:
            await db.affectations_equipements.update_one({"_id": affectation["_id"]}, {
                "$set": {"quantite": affectation.get("quantite", 0) + q, "statut": "affecte"},
                "$unset": {"date_installation": ""}})
        try:
            equipement = await _trouver_equipement_brut(eq["equipement_id"])
            stock, _ = _quantites_equipement(equipement)
            await db.equipements.update_one({"_id": equipement["_id"]}, {"$set": {"quantite_stock": stock + q}})
            await _mouvement_equipement(eq["equipement_id"], eq.get("nom"), "annulation_installation", q, stock, stock + q,
                                        f"Rapport d'installation du {entree.get('date')} supprimé : retour chez le technicien",
                                        current_user)
        except HTTPException:
            pass  # équipement supprimé entre-temps
    if entree.get("simcard") and entree["simcard"].get("id"):
        sim = await _simcard(entree["simcard"]["id"])
        if sim:
            await db.simcards.update_one({"_id": sim["_id"]}, {"$set": {"vehicule_affecte": None}})
    await db.missions.update_one({"_id": mission["_id"]}, {"$pull": {"rapports_installation": {"id": rapport_id}}})
    return await _mission_a_jour(mission)

@app.put("/api/missions/{mission_id}/rapport-mission", response_model=Mission)
async def enregistrer_rapport_mission(mission_id: str, rapport: RapportMissionFinal,
                                      current_user: dict = Depends(technicien_manager_admin())):
    """Rapport de mission (final) : rédigé à la fin de la mission, il la clôture"""
    mission = await _mission_pour_rapport(mission_id, current_user)
    if mission.get("statut") == "annulee":
        raise HTTPException(status_code=400, detail="Mission annulée")
    fin = fin_prevue_mission(mission)
    aujourdhui = datetime.now().date()
    # Le technicien attend le dernier jour prévu ; un manager ou un admin peut clôturer plus tôt (mission écourtée)
    if current_user.get("role") == "technicien" and fin and aujourdhui < fin:
        raise HTTPException(status_code=400,
                            detail=f"Le rapport de mission se rédige à la fin de la mission, à partir du {fin.strftime('%d/%m/%Y')}")
    if not rapport.rapport_mission.strip():
        raise HTTPException(status_code=400, detail="Le rapport de mission est vide")
    maintenant = datetime.now()
    maj = {
        "rapport_mission": rapport.rapport_mission.strip(),
        "statut": "terminee",
        "date_rapport": maintenant,
        "rapport_par": _nom_technicien(current_user) or current_user.get("email"),
    }
    if not mission.get("date_fin"):
        maj["date_fin"] = maintenant
    await db.missions.update_one({"_id": mission["_id"]}, {"$set": maj})
    return await _mission_a_jour(mission)

@app.delete("/api/missions/{mission_id}")
async def supprimer_mission(mission_id: str, current_user: dict = Depends(manager_and_admin())):
    """Supprimer une mission - Manager et Admin"""
    mission = await db.missions.find_one({"$or": [{"id": mission_id}, {"_id": mission_id}]})
    
    if not mission:
        try:
            from bson import ObjectId
            mission = await db.missions.find_one({"_id": ObjectId(mission_id)})
        except:
            pass
    
    if not mission:
        raise HTTPException(status_code=404, detail="Mission non trouvée")
    
    # Supprimer la mission
    if "_id" in mission and not mission.get("id"):
        result = await db.missions.delete_one({"_id": mission["_id"]})
    else:
        result = await db.missions.delete_one({"id": mission["id"]})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Erreur lors de la suppression de la mission")
    
    return {"message": "Mission supprimée avec succès"}


@app.get("/api/missions/stats/technicien")
async def get_missions_stats_technicien(current_user: dict = Depends(get_current_user)):
    """Obtenir les statistiques de missions pour un technicien"""
    try:
        user_id = current_user.get('id')
        
        # Compter les missions par statut pour ce technicien
        total_missions = await db.missions.count_documents({"technicien_id": user_id})
        missions_planifiees = await db.missions.count_documents({"technicien_id": user_id, "statut": "planifiee"})
        missions_en_cours = await db.missions.count_documents({"technicien_id": user_id, "statut": "en_cours"})
        missions_terminees = await db.missions.count_documents({"technicien_id": user_id, "statut": "terminee"})
        
        return {
            "total": total_missions,
            "planifiees": missions_planifiees,
            "en_cours": missions_en_cours,
            "terminees": missions_terminees
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de la récupération des statistiques: {str(e)}")


# Route de test pour l'API
@app.get("/api/test")
async def test_api():
    """Route de test pour vérifier que l'API fonctionne"""
    return {
        "message": "FacturApp API FastAPI est fonctionnel !",
        "version": "2.1.0",
        "framework": "FastAPI + MongoDB",
        "endpoints_outils": {
            "entrepots": "/api/entrepots",
            "outils": "/api/outils", 
            "affectations": "/api/affectations",
            "rapports": "/api/rapports/*"
        },
        "nouveaux_rapports": {
            "clients": "/api/rapports/clients",
            "services": "/api/rapports/services", 
            "financier": "/api/rapports/financier",
            "analytique": "/api/rapports/analytique"
        },
        "endpoints_abonnements": {
            "plans": "/api/subscription-plans",
            "client_subscriptions": "/api/clients/{client_id}/subscriptions",
            "create_with_proforma": "/api/clients/with-proforma",
            "generate_proforma": "/api/clients/{client_id}/generate-proforma"
        }
    }


# ===== ROUTES EXPORT =====

@app.get("/api/export/database")
async def export_database(current_user: dict = Depends(admin_only())):
    """Exporter toutes les données de la base de données - Admin uniquement"""
    from fastapi.responses import Response
    
    try:
        export_data = {
            "export_date": datetime.now().isoformat(),
            "export_by": current_user.get("email", "unknown"),
            "database_name": "billing_app",
            "collections": {}
        }
        
        collections_to_export = [
            "users", "clients", "services", "factures", "devis", "proformas",
            "paiements", "missions", "outils", "equipements", "entreprise_settings",
            "notifications", "abonnements", "transactions", "rappels", "opportunites"
        ]
        
        for collection_name in collections_to_export:
            try:
                collection = db[collection_name]
                documents = []
                async for doc in collection.find():
                    if "_id" in doc:
                        doc["_id"] = str(doc["_id"])
                    for key, value in list(doc.items()):
                        if isinstance(value, datetime):
                            doc[key] = value.isoformat()
                    documents.append(doc)
                export_data["collections"][collection_name] = {
                    "count": len(documents),
                    "data": documents
                }
            except Exception as e:
                export_data["collections"][collection_name] = {
                    "count": 0,
                    "data": [],
                    "error": str(e)
                }
        
        json_content = json.dumps(export_data, indent=2, ensure_ascii=False, default=str)
        filename = "facturapp_database_" + datetime.now().strftime("%Y%m%d_%H%M%S") + ".json"
        
        return Response(
            content=json_content,
            media_type="application/json",
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de l'export: {str(e)}")


@app.get("/api/export/application")
async def export_application(current_user: dict = Depends(admin_only())):
    """Exporter le code source de l'application - Admin uniquement"""
    import zipfile
    import io
    from fastapi.responses import StreamingResponse
    
    try:
        zip_buffer = io.BytesIO()
        
        with zipfile.ZipFile(zip_buffer, "w", zipfile.ZIP_DEFLATED) as zip_file:
            base_path = "/app"
            folders_to_export = ["backend", "frontend/src", "frontend/public"]
            files_to_export = ["frontend/package.json", "frontend/tailwind.config.js"]
            exclude_patterns = [".env", "node_modules", "__pycache__", ".git", "build", "dist", ".pyc", "uploads"]
            
            def should_exclude(path):
                for pattern in exclude_patterns:
                    if pattern in path:
                        return True
                return False
            
            for folder in folders_to_export:
                folder_path = os.path.join(base_path, folder)
                if os.path.exists(folder_path):
                    for root, dirs, files in os.walk(folder_path):
                        dirs[:] = [d for d in dirs if not should_exclude(d)]
                        for file in files:
                            file_path = os.path.join(root, file)
                            if not should_exclude(file_path):
                                arcname = os.path.relpath(file_path, base_path)
                                try:
                                    zip_file.write(file_path, arcname)
                                except:
                                    pass
            
            for file in files_to_export:
                file_path = os.path.join(base_path, file)
                if os.path.exists(file_path):
                    try:
                        zip_file.write(file_path, file)
                    except:
                        pass
            
            env_backend = "# Configuration Backend\nMONGO_URL=mongodb://localhost:27017\nDB_NAME=billing_app\nJWT_SECRET=votre_secret_jwt\nENVIRONMENT=production\n"
            zip_file.writestr("backend/.env.example", env_backend)
            
            env_frontend = "# Configuration Frontend\nREACT_APP_BACKEND_URL=http://localhost:8001\n"
            zip_file.writestr("frontend/.env.example", env_frontend)
        
        zip_buffer.seek(0)
        
        return StreamingResponse(
            zip_buffer,
            media_type="application/zip",
            headers={"Content-Disposition": "attachment; filename=facturapp_source.zip"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur lors de l'export: {str(e)}")


@app.get("/api/export/documentation")
async def export_documentation(current_user: dict = Depends(admin_only())):
    """Générer la documentation d'installation dynamique - Admin uniquement"""
    from fastapi.responses import Response
    import inspect
    
    doc_date = datetime.now().strftime("%Y-%m-%d %H:%M")
    
    # Collecter dynamiquement les informations sur les collections
    collections_info = []
    collections_to_check = [
        ("users", "Utilisateurs du système"),
        ("clients", "Clients de l'entreprise"),
        ("services", "Services/Produits proposés"),
        ("factures", "Factures émises"),
        ("devis", "Devis clients"),
        ("proformas", "Factures proforma"),
        ("paiements", "Paiements reçus"),
        ("missions", "Missions terrain"),
        ("outils", "Outils disponibles"),
        ("equipements", "Équipements d'installation"),
        ("entreprise_settings", "Paramètres entreprise"),
        ("notifications", "Notifications système"),
        ("abonnements", "Abonnements clients")
    ]
    
    for coll_name, description in collections_to_check:
        try:
            count = await db[coll_name].count_documents({})
            collections_info.append(f"| {coll_name} | {description} | {count} |")
        except:
            collections_info.append(f"| {coll_name} | {description} | 0 |")
    
    collections_table = "\n".join(collections_info)
    
    # Collecter dynamiquement les routes API
    api_routes = []
    for route in app.routes:
        if hasattr(route, 'path') and route.path.startswith('/api'):
            methods = getattr(route, 'methods', {'GET'})
            method_str = ', '.join(methods - {'HEAD', 'OPTIONS'}) if methods else 'GET'
            if method_str:
                api_routes.append(f"| `{method_str}` | `{route.path}` |")
    
    # Grouper les routes par catégorie
    route_categories = {
        "Authentification": [],
        "Clients": [],
        "Services": [],
        "Factures": [],
        "Devis": [],
        "Proformas": [],
        "Paiements": [],
        "Missions": [],
        "Outils": [],
        "Equipements": [],
        "Paramètres": [],
        "Export": [],
        "Autres": []
    }
    
    for route in app.routes:
        if hasattr(route, 'path') and route.path.startswith('/api'):
            methods = getattr(route, 'methods', {'GET'})
            method_str = ', '.join(methods - {'HEAD', 'OPTIONS'}) if methods else ''
            if not method_str:
                continue
            
            path = route.path
            entry = f"| `{method_str}` | `{path}` |"
            
            if '/auth' in path:
                route_categories["Authentification"].append(entry)
            elif '/client' in path:
                route_categories["Clients"].append(entry)
            elif '/service' in path:
                route_categories["Services"].append(entry)
            elif '/facture' in path:
                route_categories["Factures"].append(entry)
            elif '/devis' in path:
                route_categories["Devis"].append(entry)
            elif '/proforma' in path:
                route_categories["Proformas"].append(entry)
            elif '/paiement' in path:
                route_categories["Paiements"].append(entry)
            elif '/mission' in path:
                route_categories["Missions"].append(entry)
            elif '/outil' in path:
                route_categories["Outils"].append(entry)
            elif '/equipement' in path:
                route_categories["Equipements"].append(entry)
            elif '/setting' in path:
                route_categories["Paramètres"].append(entry)
            elif '/export' in path:
                route_categories["Export"].append(entry)
            else:
                route_categories["Autres"].append(entry)
    
    # Construire la section des routes
    routes_section = ""
    for category, routes in route_categories.items():
        if routes:
            routes_section += f"\n### {category}\n| Méthode | Endpoint |\n|---------|----------|\n"
            routes_section += "\n".join(routes[:15])  # Limiter à 15 par catégorie
            if len(routes) > 15:
                routes_section += f"\n| ... | +{len(routes)-15} autres endpoints |"
            routes_section += "\n"
    
    # Lire les dépendances Python
    try:
        with open('/app/backend/requirements.txt', 'r') as f:
            python_deps = f.read().strip().split('\n')[:20]
            python_deps_str = '\n'.join([f"- {dep}" for dep in python_deps if dep.strip()])
    except:
        python_deps_str = "- fastapi\n- uvicorn\n- motor\n- pydantic\n- python-jose\n- bcrypt"
    
    # Lire les dépendances Node
    try:
        with open('/app/frontend/package.json', 'r') as f:
            pkg = json.load(f)
            deps = list(pkg.get('dependencies', {}).keys())[:15]
            node_deps_str = '\n'.join([f"- {dep}" for dep in deps])
    except:
        node_deps_str = "- react\n- axios\n- tailwindcss"
    
    documentation = f"""# FacturApp - Guide d'Installation Complet

> 📅 **Document généré automatiquement le**: {doc_date}
> 
> Ce document est mis à jour automatiquement à chaque export pour refléter l'état actuel de l'application.

---

## 📋 Table des matières
1. [Vue d'ensemble](#vue-densemble)
2. [Prérequis](#prérequis)
3. [Installation](#installation)
4. [Configuration](#configuration)
5. [Base de données](#base-de-données)
6. [API Endpoints](#api-endpoints)
7. [Déploiement Production](#déploiement-production)
8. [Dépannage](#dépannage)

---

## 🎯 Vue d'ensemble

**FacturApp** est une application de gestion de facturation complète comprenant:
- Gestion des clients et contacts
- Création de factures, devis et proformas
- Suivi des paiements
- Gestion des missions terrain
- Inventaire d'outils et équipements
- Système de notifications
- Gestion des abonnements
- Export de données et documentation

### Architecture
```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Frontend      │────▶│    Backend      │────▶│   MongoDB       │
│   React 18      │     │   FastAPI       │     │   Database      │
│   Port 3000     │     │   Port 8001     │     │   Port 27017    │
└─────────────────┘     └─────────────────┘     └─────────────────┘
```

---

## 🔧 Prérequis

### Système d'exploitation
- Ubuntu 20.04+ / Debian 11+ / CentOS 8+
- Windows 10+ avec WSL2
- macOS 11+

### Logiciels requis
| Logiciel | Version minimum | Vérification |
|----------|-----------------|--------------|
| Python | 3.9+ | `python3 --version` |
| Node.js | 18+ | `node --version` |
| npm/yarn | 8+ / 1.22+ | `npm --version` |
| MongoDB | 5.0+ | `mongod --version` |

---

## 📦 Installation

### 1. Installation de MongoDB

#### Ubuntu/Debian
```bash
# Importer la clé GPG
wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -

# Ajouter le dépôt
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list

# Installer
sudo apt-get update
sudo apt-get install -y mongodb-org

# Démarrer et activer
sudo systemctl start mongod
sudo systemctl enable mongod

# Vérifier
mongosh --eval "db.runCommand({{ ping: 1 }})"
```

### 2. Installation du Backend

```bash
# Extraire les fichiers
unzip facturapp_source.zip -d /var/www/facturapp
cd /var/www/facturapp/backend

# Créer l'environnement virtuel
python3 -m venv venv
source venv/bin/activate

# Installer les dépendances
pip install --upgrade pip
pip install -r requirements.txt

# Configurer l'environnement
cp .env.example .env
nano .env
```

### 3. Installation du Frontend

```bash
cd /var/www/facturapp/frontend

# Installer les dépendances
npm install
# ou
yarn install

# Configurer l'environnement
cp .env.example .env
nano .env

# Build pour production
npm run build
```

---

## ⚙️ Configuration

### Variables d'environnement Backend (.env)
```bash
# Base de données MongoDB
MONGO_URL=mongodb://localhost:27017
DB_NAME=billing_app

# Sécurité JWT (générer avec: python3 -c "import secrets; print(secrets.token_hex(32))")
JWT_SECRET=VOTRE_CLE_SECRETE_TRES_LONGUE_ET_UNIQUE

# Environnement
ENVIRONMENT=production
```

### Variables d'environnement Frontend (.env)
```bash
# URL du backend API
REACT_APP_BACKEND_URL=http://votre-domaine.com/api
# ou pour un serveur local
REACT_APP_BACKEND_URL=http://localhost:8001
```

---

## 🗄️ Base de données

### Collections MongoDB (État actuel)

| Collection | Description | Documents |
|------------|-------------|-----------|
{collections_table}

### Import des données exportées

```python
import json
from pymongo import MongoClient
from datetime import datetime

# Charger le fichier exporté
with open('facturapp_database.json', 'r', encoding='utf-8') as f:
    data = json.load(f)

print(f"Export du: {{data['export_date']}}")
print(f"Exporté par: {{data['export_by']}}")

# Connexion à MongoDB
client = MongoClient('mongodb://localhost:27017')
db = client['billing_app']

# Importer chaque collection
for collection_name, collection_data in data['collections'].items():
    if collection_data['data']:
        # Supprimer les données existantes (optionnel)
        db[collection_name].delete_many({{}})
        
        # Importer les nouvelles données
        db[collection_name].insert_many(collection_data['data'])
        print(f"✓ {{collection_name}}: {{len(collection_data['data'])}} documents importés")

print("\\n✅ Import terminé!")
client.close()
```

### Créer un utilisateur administrateur

```python
from pymongo import MongoClient
import bcrypt
from uuid import uuid4
from datetime import datetime

client = MongoClient('mongodb://localhost:27017')
db = client['billing_app']

# Générer le mot de passe hashé
password = 'VotreMotDePasse123'
hashed = bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

# Créer l'admin
admin = {{
    "id": str(uuid4()),
    "email": "admin@votreentreprise.com",
    "nom": "Admin",
    "prenom": "Super",
    "hashed_password": hashed,
    "role": "admin",
    "actif": True,
    "date_creation": datetime.utcnow().isoformat()
}}

db.users.insert_one(admin)
print("✅ Administrateur créé!")
print(f"   Email: admin@votreentreprise.com")
print(f"   Mot de passe: {{password}}")
client.close()
```

---

## 🔌 API Endpoints

L'application expose les endpoints suivants (générés automatiquement):
{routes_section}

---

## 🚀 Déploiement Production

### Option 1: Supervisor (Recommandé)

```bash
sudo apt-get install supervisor
sudo mkdir -p /var/log/facturapp
```

Créer `/etc/supervisor/conf.d/facturapp.conf`:
```ini
[program:facturapp-backend]
directory=/var/www/facturapp/backend
command=/var/www/facturapp/backend/venv/bin/uvicorn server:app --host 0.0.0.0 --port 8001
user=www-data
autostart=true
autorestart=true
stderr_logfile=/var/log/facturapp/backend.err.log
stdout_logfile=/var/log/facturapp/backend.out.log
environment=PYTHONUNBUFFERED="1"
```

```bash
sudo supervisorctl reread
sudo supervisorctl update
sudo supervisorctl start facturapp-backend
```

### Option 2: Systemd

Créer `/etc/systemd/system/facturapp.service`:
```ini
[Unit]
Description=FacturApp Backend
After=network.target mongodb.service

[Service]
User=www-data
Group=www-data
WorkingDirectory=/var/www/facturapp/backend
Environment="PATH=/var/www/facturapp/backend/venv/bin"
ExecStart=/var/www/facturapp/backend/venv/bin/uvicorn server:app --host 0.0.0.0 --port 8001
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable facturapp
sudo systemctl start facturapp
```

### Configuration Nginx

```nginx
server {{
    listen 80;
    server_name votre-domaine.com;

    # Frontend React
    location / {{
        root /var/www/facturapp/frontend/build;
        index index.html;
        try_files $uri $uri/ /index.html;
    }}

    # API Backend
    location /api {{
        proxy_pass http://127.0.0.1:8001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 86400;
    }}

    # Fichiers uploadés
    location /api/uploads {{
        proxy_pass http://127.0.0.1:8001/api/uploads;
    }}
}}
```

### SSL avec Certbot
```bash
sudo apt-get install certbot python3-certbot-nginx
sudo certbot --nginx -d votre-domaine.com
```

---

## 🐛 Dépannage

### Le backend ne démarre pas
```bash
# Vérifier les logs
tail -100 /var/log/facturapp/backend.err.log

# Tester manuellement
cd /var/www/facturapp/backend
source venv/bin/activate
python3 -c "import server; print('OK')"
uvicorn server:app --host 0.0.0.0 --port 8001
```

### MongoDB ne répond pas
```bash
sudo systemctl status mongod
sudo journalctl -u mongod -n 50
```

### Erreurs de permissions
```bash
sudo chown -R www-data:www-data /var/www/facturapp
sudo chmod -R 755 /var/www/facturapp
sudo chmod -R 777 /var/www/facturapp/backend/uploads
```

### Le frontend affiche une page blanche
```bash
# Vérifier le build
ls -la /var/www/facturapp/frontend/build/

# Reconstruire
cd /var/www/facturapp/frontend
npm run build
```

### Erreur CORS
Vérifiez que `REACT_APP_BACKEND_URL` pointe vers la bonne URL.

---

## 📚 Dépendances

### Backend Python
{python_deps_str}

### Frontend Node.js
{node_deps_str}

---

## 📞 Informations

- **Version**: 1.0.0
- **Document généré**: {doc_date}
- **Base de données**: billing_app
- **Collections**: {len(collections_to_check)}
- **Endpoints API**: {len([r for r in app.routes if hasattr(r, 'path') and r.path.startswith('/api')])}

---

*Ce document a été généré automatiquement par FacturApp.*
"""
    
    return Response(
        content=documentation,
        media_type="text/markdown",
        headers={"Content-Disposition": "attachment; filename=facturapp_installation_guide.md"}
    )



# --- RAPPELS ROUTES ---

@app.get("/api/rappels", response_model=List[Rappel])
async def get_rappels(current_user: dict = Depends(get_current_user)):
    try:
        # Le calendrier est personnel, on ne retourne que les rappels créés par l'utilisateur connecté
        user_id = current_user.get("id")
        rappels_cursor = db["rappels"].find({"createur_id": user_id}).sort("date_prevue", 1)
        rappels = await rappels_cursor.to_list(length=100)
        
        result = []
        for r in rappels:
            r["id"] = str(r["_id"])
            result.append(Rappel(**r))
            
        return result
    except Exception as e:
        print(f"Error getting rappels: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# ==========================================
# GESTION DE LA CAISSE (TRANSACTIONS)
# ==========================================

def normaliser_montants_caisse(donnees: dict) -> dict:
    """Complète devise / montant_devise / montant (équivalent USD) d'une opération de caisse"""
    devise = (donnees.get("devise") or "USD").upper()
    if devise not in ("USD", "FC"):
        raise HTTPException(status_code=400, detail="Devise inconnue (USD ou FC)")
    montant_devise = donnees.get("montant_devise")
    if montant_devise is None:
        if devise == "FC":
            raise HTTPException(status_code=400, detail="Montant en FC manquant")
        montant_devise = donnees.get("montant")
    if montant_devise is None or float(montant_devise) <= 0:
        raise HTTPException(status_code=400, detail="Le montant doit être supérieur à zéro")
    montant_devise = round(float(montant_devise), 2)
    donnees["devise"] = devise
    donnees["montant_devise"] = montant_devise
    donnees["montant"] = round(montant_devise * TAUX_CHANGE["FC_TO_USD"], 2) if devise == "FC" else montant_devise
    return donnees

@app.get("/api/transactions", response_model=List[Transaction])
async def get_transactions(current_user: dict = Depends(comptable_manager_admin())):
    try:
        transactions = []
        cursor = db.transactions.find().sort("date", -1)
        async for t in cursor:
            t["id"] = str(t["_id"])
            t.setdefault("devise", "USD")
            if t.get("montant_devise") is None:
                t["montant_devise"] = t.get("montant")
            transactions.append(Transaction(**t))
        return transactions
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/transactions", response_model=Transaction)
async def create_transaction(transaction: Transaction, current_user: dict = Depends(comptable_manager_admin())):
    try:
        transaction_dict = normaliser_montants_caisse(transaction.dict(exclude={"id", "paiement_id"}))
        transaction_dict["createur_id"] = current_user.get("id", "")
        transaction_dict["date_creation"] = datetime.now()
        
        result = await db.transactions.insert_one(transaction_dict)
        transaction_dict["id"] = str(result.inserted_id)
        return Transaction(**transaction_dict)
    except HTTPException:
        raise
    except Exception as e:
        print("ERROR IN TRANSACTION POST:", e, type(e))
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/api/transactions/{transaction_id}", response_model=Transaction)
async def update_transaction(transaction_id: str, transaction: Transaction, current_user: dict = Depends(comptable_manager_admin())):
    try:
        existant = await db.transactions.find_one({"_id": ObjectId(transaction_id)}) if ObjectId.is_valid(transaction_id) else None
        if not existant:
            raise HTTPException(status_code=404, detail="Transaction non trouvée")
        if existant.get("paiement_id"):
            raise HTTPException(status_code=400, detail="Cette entrée provient d'un paiement de facture : modifiez ou supprimez le paiement depuis la page Paiements")
        transaction_dict = transaction.dict(exclude={"id", "createur_id", "date_creation", "paiement_id"}, exclude_unset=True)
        if {"montant", "montant_devise", "devise"} & set(transaction_dict):
            base = {"devise": existant.get("devise", "USD"), **transaction_dict}
            if "devise" in transaction_dict and "montant_devise" not in transaction_dict and transaction_dict["devise"] != existant.get("devise", "USD"):
                base.pop("montant_devise", None)
            transaction_dict.update(normaliser_montants_caisse(base))
        result = await db.transactions.update_one(
            {"_id": ObjectId(transaction_id)},
            {"$set": transaction_dict}
        )
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Transaction non trouvée")
            
        updated_doc = await db.transactions.find_one({"_id": ObjectId(transaction_id)})
        updated_doc["id"] = str(updated_doc["_id"])
        return Transaction(**updated_doc)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/transactions/{transaction_id}")
async def delete_transaction(transaction_id: str, current_user: dict = Depends(comptable_manager_admin())):
    try:
        existant = await db.transactions.find_one({"_id": ObjectId(transaction_id)}) if ObjectId.is_valid(transaction_id) else None
        if not existant:
            raise HTTPException(status_code=404, detail="Transaction non trouvée")
        if existant.get("paiement_id"):
            raise HTTPException(status_code=400, detail="Cette entrée provient d'un paiement de facture : modifiez ou supprimez le paiement depuis la page Paiements")
        result = await db.transactions.delete_one({"_id": ObjectId(transaction_id)})
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Transaction non trouvée")
        return {"status": "success", "message": "Transaction supprimée"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/rappels", response_model=Rappel)
async def create_rappel(rappel: Rappel, current_user: dict = Depends(get_current_user)):
    try:
        rappel_dict = rappel.dict(exclude={"id"})
        rappel_dict["date_creation"] = datetime.now()
        rappel_dict["createur_id"] = current_user.get("id")
        
        result = await db["rappels"].insert_one(rappel_dict)
        rappel_dict["id"] = str(result.inserted_id)
        
        return Rappel(**rappel_dict)
    except Exception as e:
        print(f"Error creating rappel: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/api/rappels/{rappel_id}", response_model=Rappel)
async def update_rappel(rappel_id: str, rappel: Rappel, current_user: dict = Depends(get_current_user)):
    try:
        update_data = rappel.dict(exclude={"id", "date_creation", "createur_id"}, exclude_unset=True)
        
        result = await db["rappels"].update_one(
            {"_id": ObjectId(rappel_id), "createur_id": current_user.get("id")},
            {"$set": update_data}
        )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Rappel non trouvÃ©")
            
        updated = await db["rappels"].find_one({"_id": ObjectId(rappel_id)})
        updated["id"] = str(updated["_id"])
        
        return Rappel(**updated)
    except Exception as e:
        print(f"Error updating rappel: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/rappels/{rappel_id}")
async def delete_rappel(rappel_id: str, current_user: dict = Depends(get_current_user)):
    try:
        result = await db["rappels"].delete_one({
            "_id": ObjectId(rappel_id),
            "createur_id": current_user.get("id")
        })
        
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Rappel non trouvÃ©")
            
        return {"success": True, "message": "Rappel supprimÃ©"}
    except Exception as e:
        print(f"Error deleting rappel: {e}")
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)

