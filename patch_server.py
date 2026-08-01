import re

with open('backend/server.py', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Add the hydrate_document function
hydrate_func = """
async def hydrate_document(data: dict, model_class, ligne_class=None):
    from fastapi import HTTPException
    client_id = data.get("client_id")
    client = await db.clients.find_one({"id": client_id})
    if not client:
        raise HTTPException(status_code=404, detail="Client non trouvé")
        
    devise = data.get("devise", "USD")
    items = data.get("items", [])
    
    taux_db = await db.taux_change.find_one({"actif": True}, sort=[("date_creation", -1)])
    taux = taux_db.get("taux", 2800.0) if taux_db else 2800.0
    
    tva_percent = 16.0
    
    doc_dict = {
        **data,
        "client_nom": f"{client.get('prenom', '')} {client.get('nom', '')}".strip(),
        "client_email": client.get("email", ""),
        "client_adresse": client.get("adresse", ""),
    }
    
    if ligne_class and items:
        lignes = []
        total_ht_usd = 0.0
        total_ht_fc = 0.0
        
        for item in items:
            service_id = item.get("service_id")
            quantite = float(item.get("quantite", 1))
            prix_unitaire = float(item.get("prix_unitaire", 0))
            
            if devise == "FC":
                prix_unitaire_usd = prix_unitaire / taux
                prix_unitaire_fc = prix_unitaire
            else:
                prix_unitaire_usd = prix_unitaire
                prix_unitaire_fc = prix_unitaire * taux
                
            service = await db.services.find_one({"id": service_id})
            nom_service = item.get("description") or (service["nom"] if service else "Service")
            
            ligne_ht_usd = prix_unitaire_usd * quantite
            ligne_ht_fc = prix_unitaire_fc * quantite
            
            ligne_kwargs = {
                "service_id": service_id,
                "nom_service": nom_service,
                "quantite": quantite,
                "prix_unitaire_usd": prix_unitaire_usd,
                "prix_unitaire_fc": prix_unitaire_fc,
                "devise": devise,
                "tva": tva_percent,
                "total_ht_usd": ligne_ht_usd,
                "total_ht_fc": ligne_ht_fc,
                "total_ttc_usd": ligne_ht_usd * (1 + tva_percent/100),
                "total_ttc_fc": ligne_ht_fc * (1 + tva_percent/100)
            }
            valid_keys = ligne_class.model_fields.keys()
            filtered_kwargs = {k: v for k, v in ligne_kwargs.items() if k in valid_keys}
            
            lignes.append(ligne_class(**filtered_kwargs))
            
            total_ht_usd += ligne_ht_usd
            total_ht_fc += ligne_ht_fc
            
        total_tva_usd = total_ht_usd * (tva_percent/100)
        total_tva_fc = total_ht_fc * (tva_percent/100)
        total_ttc_usd = total_ht_usd + total_tva_usd
        total_ttc_fc = total_ht_fc + total_tva_fc
        
        doc_dict.update({
            "lignes": lignes,
            "total_ht_usd": total_ht_usd,
            "total_ht_fc": total_ht_fc,
            "total_tva_usd": total_tva_usd,
            "total_tva_fc": total_tva_fc,
            "total_ttc_usd": total_ttc_usd,
            "total_ttc_fc": total_ttc_fc,
            "total_usd": total_ttc_usd, 
        })
    elif "valeur_estimee_usd" in data:
        valeur_usd = float(data.get("valeur_estimee_usd", 0))
        doc_dict["valeur_estimee_fc"] = valeur_usd * taux
        
    valid_keys = model_class.model_fields.keys()
    filtered_doc = {k: v for k, v in doc_dict.items() if k in valid_keys}
    
    return model_class(**filtered_doc)

"""

content = content.replace("client = AsyncIOMotorClient(MONGODB_URL)", "client = AsyncIOMotorClient(MONGODB_URL)\n\n" + hydrate_func)

old_facture = r"async def create_facture\(facture: Facture, current_user: dict = Depends\(comptable_manager_admin\(\)\)\):\s*\"\"\"Créer une facture - Comptable, Manager et Admin\"\"\""
new_facture = """async def create_facture(facture_data: dict, current_user: dict = Depends(comptable_manager_admin())):
    \"\"\"Créer une facture - Comptable, Manager et Admin\"\"\"
    facture = await hydrate_document(facture_data, Facture, LigneFacture)"""
content = re.sub(old_facture, new_facture, content)

old_devis = r"async def create_devis\(devis: Devis, current_user: dict = Depends\(manager_and_admin\(\)\)\):\s*\"\"\"Créer un nouveau devis - Manager et Admin\"\"\""
new_devis = """async def create_devis(devis_data: dict, current_user: dict = Depends(manager_and_admin())):
    \"\"\"Créer un nouveau devis - Manager et Admin\"\"\"
    devis = await hydrate_document(devis_data, Devis, LigneDevis)"""
content = re.sub(old_devis, new_devis, content)

old_proforma = r"async def create_proforma\(proforma: Proforma, current_user: dict = Depends\(manager_and_admin\(\)\)\):\s*\"\"\"Créer une nouvelle facture proforma - Manager et Admin\"\"\""
new_proforma = """async def create_proforma(proforma_data: dict, current_user: dict = Depends(manager_and_admin())):
    \"\"\"Créer une nouvelle facture proforma - Manager et Admin\"\"\"
    proforma = await hydrate_document(proforma_data, Proforma, LigneProforma)"""
content = re.sub(old_proforma, new_proforma, content)

old_opportunite = r"async def create_opportunite\(opportunite: Opportunite, current_user: dict = Depends\(manager_and_admin\(\)\)\):\s*\"\"\"Créer une nouvelle opportunité - Manager et Admin\"\"\""
new_opportunite = """async def create_opportunite(opportunite_data: dict, current_user: dict = Depends(manager_and_admin())):
    \"\"\"Créer une nouvelle opportunité - Manager et Admin\"\"\"
    opportunite = await hydrate_document(opportunite_data, Opportunite)"""
content = re.sub(old_opportunite, new_opportunite, content)

old_commande = r"async def create_commande\(commande: Commande, current_user: dict = Depends\(manager_and_admin\(\)\)\):\s*\"\"\"Créer un bon de commande - Manager et Admin\"\"\""
new_commande = """async def create_commande(commande_data: dict, current_user: dict = Depends(manager_and_admin())):
    \"\"\"Créer un bon de commande - Manager et Admin\"\"\"
    commande = await hydrate_document(commande_data, Commande, LigneCommande)"""
content = re.sub(old_commande, new_commande, content)

with open('backend/server.py', 'w', encoding='utf-8') as f:
    f.write(content)

print("Patching complete.")
