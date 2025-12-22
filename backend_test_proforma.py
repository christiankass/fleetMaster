#!/usr/bin/env python3
"""
Tests complets du système PROFORMA - FacturApp
Tests selon spécifications review request:
- CRUD complet des proformas
- Validation structure (client, lignes, totaux, dates)
- Numérotation automatique PRO-YYYYMMDD-XXXXXX
- Conversion Devis → Proforma
- Conversion Proforma → Facture
- Workflow complet Devis → Proforma → Facture
- Contraintes de suppression
"""

import requests
import json
import sys
from datetime import datetime
import re

# Configuration
BACKEND_URL = "https://invoice-manager-236.preview.emergentagent.com/api"
LOGIN_EMAIL = "test@admin.com"
LOGIN_PASSWORD = "admin123"

class ProformaSystemTester:
    def __init__(self):
        self.session = requests.Session()
        self.token = None
        self.headers = {}
        self.test_results = {
            "passed": 0,
            "failed": 0,
            "total": 0
        }
        
    def log_test(self, test_name, passed, message=""):
        """Enregistrer le résultat d'un test"""
        self.test_results["total"] += 1
        if passed:
            self.test_results["passed"] += 1
            print(f"✅ {test_name}: RÉUSSI {message}")
        else:
            self.test_results["failed"] += 1
            print(f"❌ {test_name}: ÉCHEC {message}")
        return passed
        
    def login(self):
        """Authentification JWT"""
        print("🔐 Authentification...")
        try:
            response = self.session.post(f"{BACKEND_URL}/auth/login", json={
                "email": LOGIN_EMAIL,
                "password": LOGIN_PASSWORD
            })
            
            if response.status_code == 200:
                data = response.json()
                self.token = data.get("access_token")
                self.headers = {"Authorization": f"Bearer {self.token}"}
                print(f"✅ Authentification réussie: {LOGIN_EMAIL}")
                return True
            else:
                print(f"❌ Échec authentification: {response.status_code}")
                return False
        except Exception as e:
            print(f"❌ Erreur authentification: {e}")
            return False
    
    def test_get_proformas(self):
        """TEST 1: GET /api/proformas - Liste tous les proformas"""
        print("\n" + "="*80)
        print("TEST 1: GET /api/proformas - Liste des proformas")
        print("="*80)
        
        try:
            response = self.session.get(f"{BACKEND_URL}/proformas", headers=self.headers)
            
            if response.status_code == 200:
                proformas = response.json()
                self.log_test("GET /api/proformas", True, f"- {len(proformas)} proformas trouvés")
                
                # Afficher les proformas existants
                if proformas:
                    print(f"\n📋 Proformas existants:")
                    for p in proformas[:5]:  # Afficher les 5 premiers
                        print(f"   - {p.get('numero', 'N/A')}: {p.get('client_nom', 'N/A')} - Statut: {p.get('statut', 'N/A')}")
                
                return True, proformas
            else:
                self.log_test("GET /api/proformas", False, f"- Status {response.status_code}")
                return False, []
                
        except Exception as e:
            self.log_test("GET /api/proformas", False, f"- Erreur: {e}")
            return False, []
    
    def test_create_proforma(self, clients, services):
        """TEST 2: POST /api/proformas - Créer un proforma"""
        print("\n" + "="*80)
        print("TEST 2: POST /api/proformas - Création proforma")
        print("="*80)
        
        if not clients or not services:
            self.log_test("POST /api/proformas", False, "- Clients ou services manquants")
            return False, None
        
        # Préparer les données
        client = clients[0]
        service = services[0]
        
        prix_usd = service.get('prix_usd', 100)
        prix_fc = service.get('prix_fc', 280000)
        quantite = 2
        tva = 16.0
        
        total_ht_usd = prix_usd * quantite
        total_ht_fc = prix_fc * quantite
        total_tva_usd = total_ht_usd * (tva / 100)
        total_tva_fc = total_ht_fc * (tva / 100)
        total_ttc_usd = total_ht_usd + total_tva_usd
        total_ttc_fc = total_ht_fc + total_tva_fc
        
        proforma_data = {
            "client_id": client.get('id'),
            "client_nom": f"{client.get('nom', '')} {client.get('postnom', '')} {client.get('prenom', '')}".strip(),
            "client_email": client.get('email'),
            "client_adresse": client.get('adresse', ''),
            "devise": "USD",
            "lignes": [
                {
                    "service_id": service.get('id'),
                    "nom_service": service.get('nom'),
                    "quantite": quantite,
                    "prix_unitaire_usd": prix_usd,
                    "prix_unitaire_fc": prix_fc,
                    "devise": "USD",
                    "tva": tva,
                    "total_ht_usd": total_ht_usd,
                    "total_ht_fc": total_ht_fc,
                    "total_ttc_usd": total_ttc_usd,
                    "total_ttc_fc": total_ttc_fc
                }
            ],
            "total_ht_usd": total_ht_usd,
            "total_ht_fc": total_ht_fc,
            "total_tva_usd": total_tva_usd,
            "total_tva_fc": total_tva_fc,
            "total_ttc_usd": total_ttc_usd,
            "total_ttc_fc": total_ttc_fc,
            "statut": "brouillon",
            "validite_jours": 30,
            "notes": "Proforma de test - Système PROFORMA"
        }
        
        try:
            response = self.session.post(f"{BACKEND_URL}/proformas", 
                                       headers=self.headers, 
                                       json=proforma_data)
            
            if response.status_code in [200, 201]:
                proforma = response.json()
                numero = proforma.get('numero', 'N/A')
                
                # Vérifier le format du numéro
                numero_valide = bool(re.match(r'^PRO-\d{8}-[A-F0-9]{6}$', numero))
                
                self.log_test("POST /api/proformas", True, f"- Numéro: {numero}")
                self.log_test("Format numéro PRO-YYYYMMDD-XXXXXX", numero_valide, f"- {numero}")
                
                print(f"\n📄 Proforma créé:")
                print(f"   ID: {proforma.get('id')}")
                print(f"   Numéro: {numero}")
                print(f"   Client: {proforma.get('client_nom')}")
                print(f"   Total TTC USD: ${proforma.get('total_ttc_usd')}")
                print(f"   Statut: {proforma.get('statut')}")
                
                return True, proforma
            else:
                self.log_test("POST /api/proformas", False, f"- Status {response.status_code}")
                print(f"   Réponse: {response.text[:200]}")
                return False, None
                
        except Exception as e:
            self.log_test("POST /api/proformas", False, f"- Erreur: {e}")
            return False, None
    
    def test_get_proforma_by_id(self, proforma_id):
        """TEST 3: GET /api/proformas/{id} - Détails d'un proforma"""
        print("\n" + "="*80)
        print("TEST 3: GET /api/proformas/{id} - Détails proforma")
        print("="*80)
        
        try:
            response = self.session.get(f"{BACKEND_URL}/proformas/{proforma_id}", 
                                       headers=self.headers)
            
            if response.status_code == 200:
                proforma = response.json()
                self.log_test("GET /api/proformas/{id}", True, f"- Proforma {proforma.get('numero')}")
                
                # Valider la structure
                champs_requis = ['id', 'numero', 'client_id', 'client_nom', 'client_email', 
                               'lignes', 'total_ht_usd', 'total_ttc_usd', 'statut', 'date_creation']
                
                champs_manquants = [c for c in champs_requis if c not in proforma]
                
                if not champs_manquants:
                    self.log_test("Structure proforma complète", True, "- Tous les champs présents")
                else:
                    self.log_test("Structure proforma complète", False, f"- Champs manquants: {champs_manquants}")
                
                # Valider les lignes
                lignes = proforma.get('lignes', [])
                if lignes:
                    ligne = lignes[0]
                    champs_ligne = ['service_id', 'nom_service', 'quantite', 'prix_unitaire_usd', 
                                  'total_ht_usd', 'total_ttc_usd', 'tva']
                    champs_ligne_manquants = [c for c in champs_ligne if c not in ligne]
                    
                    if not champs_ligne_manquants:
                        self.log_test("Structure lignes proforma", True, "- Tous les champs présents")
                    else:
                        self.log_test("Structure lignes proforma", False, f"- Champs manquants: {champs_ligne_manquants}")
                
                return True, proforma
            else:
                self.log_test("GET /api/proformas/{id}", False, f"- Status {response.status_code}")
                return False, None
                
        except Exception as e:
            self.log_test("GET /api/proformas/{id}", False, f"- Erreur: {e}")
            return False, None
    
    def test_update_proforma_status(self, proforma_id):
        """TEST 4: PUT /api/proformas/{id} - Mise à jour statut"""
        print("\n" + "="*80)
        print("TEST 4: PUT /api/proformas/{id} - Mise à jour statut")
        print("="*80)
        
        try:
            # Mettre à jour le statut à "envoye"
            response = self.session.put(f"{BACKEND_URL}/proformas/{proforma_id}?statut=envoye", 
                                       headers=self.headers)
            
            if response.status_code == 200:
                self.log_test("PUT /api/proformas/{id}", True, "- Statut mis à jour")
                
                # Vérifier que le statut a bien été mis à jour
                response_get = self.session.get(f"{BACKEND_URL}/proformas/{proforma_id}", 
                                               headers=self.headers)
                if response_get.status_code == 200:
                    proforma = response_get.json()
                    statut_actuel = proforma.get('statut')
                    
                    if statut_actuel == "envoye":
                        self.log_test("Vérification statut mis à jour", True, f"- Statut: {statut_actuel}")
                    else:
                        self.log_test("Vérification statut mis à jour", False, f"- Statut: {statut_actuel} (attendu: envoye)")
                
                return True
            else:
                self.log_test("PUT /api/proformas/{id}", False, f"- Status {response.status_code}")
                return False
                
        except Exception as e:
            self.log_test("PUT /api/proformas/{id}", False, f"- Erreur: {e}")
            return False
    
    def test_create_devis_for_conversion(self, clients, services):
        """TEST 5a: Créer un devis pour tester la conversion"""
        print("\n" + "="*80)
        print("TEST 5a: Création devis pour conversion")
        print("="*80)
        
        if not clients or not services:
            self.log_test("Création devis", False, "- Clients ou services manquants")
            return False, None
        
        client = clients[0]
        service = services[0]
        
        prix_usd = service.get('prix_usd', 100)
        prix_fc = service.get('prix_fc', 280000)
        quantite = 1
        tva = 16.0
        
        total_ht_usd = prix_usd * quantite
        total_ht_fc = prix_fc * quantite
        total_tva_usd = total_ht_usd * (tva / 100)
        total_tva_fc = total_ht_fc * (tva / 100)
        total_ttc_usd = total_ht_usd + total_tva_usd
        total_ttc_fc = total_ht_fc + total_tva_fc
        
        devis_data = {
            "client_id": client.get('id'),
            "client_nom": f"{client.get('nom', '')} {client.get('postnom', '')} {client.get('prenom', '')}".strip(),
            "client_email": client.get('email'),
            "client_adresse": client.get('adresse', ''),
            "devise": "USD",
            "lignes": [
                {
                    "service_id": service.get('id'),
                    "nom_service": service.get('nom'),
                    "quantite": quantite,
                    "prix_unitaire_usd": prix_usd,
                    "prix_unitaire_fc": prix_fc,
                    "devise": "USD",
                    "tva": tva,
                    "total_ht_usd": total_ht_usd,
                    "total_ht_fc": total_ht_fc,
                    "total_ttc_usd": total_ttc_usd,
                    "total_ttc_fc": total_ttc_fc
                }
            ],
            "total_ht_usd": total_ht_usd,
            "total_ht_fc": total_ht_fc,
            "total_tva_usd": total_tva_usd,
            "total_tva_fc": total_tva_fc,
            "total_ttc_usd": total_ttc_usd,
            "total_ttc_fc": total_ttc_fc,
            "statut": "brouillon",
            "validite_jours": 30,
            "notes": "Devis de test pour conversion en proforma"
        }
        
        try:
            response = self.session.post(f"{BACKEND_URL}/devis", 
                                       headers=self.headers, 
                                       json=devis_data)
            
            if response.status_code in [200, 201]:
                devis = response.json()
                self.log_test("Création devis", True, f"- Numéro: {devis.get('numero')}")
                print(f"   ID: {devis.get('id')}")
                print(f"   Client: {devis.get('client_nom')}")
                print(f"   Total: ${devis.get('total_ttc_usd')}")
                return True, devis
            else:
                self.log_test("Création devis", False, f"- Status {response.status_code}")
                return False, None
                
        except Exception as e:
            self.log_test("Création devis", False, f"- Erreur: {e}")
            return False, None
    
    def test_convert_devis_to_proforma(self, devis_id):
        """TEST 5b: POST /api/devis/{id}/convert-to-proforma"""
        print("\n" + "="*80)
        print("TEST 5b: POST /api/devis/{id}/convert-to-proforma - Conversion Devis → Proforma")
        print("="*80)
        
        try:
            response = self.session.post(f"{BACKEND_URL}/devis/{devis_id}/convert-to-proforma", 
                                        headers=self.headers)
            
            if response.status_code == 200:
                result = response.json()
                proforma_id = result.get('proforma_id')
                proforma_numero = result.get('proforma_numero')
                
                self.log_test("Conversion Devis → Proforma", True, f"- Proforma: {proforma_numero}")
                
                # Vérifier que le devis a été marqué "converti"
                response_devis = self.session.get(f"{BACKEND_URL}/devis/{devis_id}", 
                                                 headers=self.headers)
                if response_devis.status_code == 200:
                    devis = response_devis.json()
                    statut_devis = devis.get('statut')
                    
                    if statut_devis == "converti":
                        self.log_test("Devis marqué 'converti'", True, f"- Statut: {statut_devis}")
                    else:
                        self.log_test("Devis marqué 'converti'", False, f"- Statut: {statut_devis}")
                
                # Vérifier que le proforma a été créé avec les bonnes données
                response_proforma = self.session.get(f"{BACKEND_URL}/proformas/{proforma_id}", 
                                                    headers=self.headers)
                if response_proforma.status_code == 200:
                    proforma = response_proforma.json()
                    
                    # Vérifier que devis_id est présent
                    if proforma.get('devis_id') == devis_id:
                        self.log_test("Proforma lié au devis", True, f"- devis_id: {devis_id}")
                    else:
                        self.log_test("Proforma lié au devis", False, f"- devis_id manquant ou incorrect")
                    
                    # Vérifier que les données ont été copiées
                    devis_data = response_devis.json()
                    if (proforma.get('client_id') == devis_data.get('client_id') and
                        proforma.get('total_ttc_usd') == devis_data.get('total_ttc_usd')):
                        self.log_test("Données copiées correctement", True, "- Client et totaux identiques")
                    else:
                        self.log_test("Données copiées correctement", False, "- Différences détectées")
                
                return True, proforma_id
            else:
                self.log_test("Conversion Devis → Proforma", False, f"- Status {response.status_code}")
                print(f"   Réponse: {response.text[:200]}")
                return False, None
                
        except Exception as e:
            self.log_test("Conversion Devis → Proforma", False, f"- Erreur: {e}")
            return False, None
    
    def test_convert_proforma_to_facture(self, proforma_id):
        """TEST 6: POST /api/proformas/{id}/convert-to-facture"""
        print("\n" + "="*80)
        print("TEST 6: POST /api/proformas/{id}/convert-to-facture - Conversion Proforma → Facture")
        print("="*80)
        
        try:
            # Récupérer le proforma avant conversion
            response_proforma_avant = self.session.get(f"{BACKEND_URL}/proformas/{proforma_id}", 
                                                       headers=self.headers)
            proforma_avant = response_proforma_avant.json() if response_proforma_avant.status_code == 200 else {}
            
            # Convertir en facture
            response = self.session.post(f"{BACKEND_URL}/proformas/{proforma_id}/convert-to-facture", 
                                        headers=self.headers)
            
            if response.status_code == 200:
                result = response.json()
                facture_id = result.get('facture_id')
                facture_numero = result.get('facture_numero')
                
                self.log_test("Conversion Proforma → Facture", True, f"- Facture: {facture_numero}")
                
                # Vérifier que le proforma a été marqué "convertie"
                response_proforma = self.session.get(f"{BACKEND_URL}/proformas/{proforma_id}", 
                                                    headers=self.headers)
                if response_proforma.status_code == 200:
                    proforma = response_proforma.json()
                    statut_proforma = proforma.get('statut')
                    facture_id_proforma = proforma.get('facture_id')
                    
                    if statut_proforma == "convertie":
                        self.log_test("Proforma marqué 'convertie'", True, f"- Statut: {statut_proforma}")
                    else:
                        self.log_test("Proforma marqué 'convertie'", False, f"- Statut: {statut_proforma}")
                    
                    if facture_id_proforma == facture_id:
                        self.log_test("Proforma lié à la facture", True, f"- facture_id: {facture_id}")
                    else:
                        self.log_test("Proforma lié à la facture", False, f"- facture_id manquant ou incorrect")
                
                # Vérifier que la facture a été créée avec les bonnes données
                response_facture = self.session.get(f"{BACKEND_URL}/factures/{facture_id}", 
                                                   headers=self.headers)
                if response_facture.status_code == 200:
                    facture = response_facture.json()
                    
                    # Vérifier que les données ont été copiées
                    if (facture.get('client_id') == proforma_avant.get('client_id') and
                        facture.get('total_ttc_usd') == proforma_avant.get('total_ttc_usd')):
                        self.log_test("Données copiées correctement", True, "- Client et totaux identiques")
                    else:
                        self.log_test("Données copiées correctement", False, "- Différences détectées")
                
                return True, facture_id
            else:
                self.log_test("Conversion Proforma → Facture", False, f"- Status {response.status_code}")
                print(f"   Réponse: {response.text[:200]}")
                return False, None
                
        except Exception as e:
            self.log_test("Conversion Proforma → Facture", False, f"- Erreur: {e}")
            return False, None
    
    def test_delete_proforma_constraint(self, proforma_id):
        """TEST 7: DELETE /api/proformas/{id} - Contrainte suppression proforma convertie"""
        print("\n" + "="*80)
        print("TEST 7: DELETE /api/proformas/{id} - Contrainte suppression")
        print("="*80)
        
        try:
            # Tenter de supprimer un proforma converti en facture
            response = self.session.delete(f"{BACKEND_URL}/proformas/{proforma_id}?motif=Test+suppression", 
                                          headers=self.headers)
            
            # On s'attend à un échec (400) car le proforma est converti
            if response.status_code == 400:
                self.log_test("Contrainte suppression proforma convertie", True, "- Suppression bloquée comme attendu")
                return True
            elif response.status_code == 200:
                self.log_test("Contrainte suppression proforma convertie", False, "- Suppression autorisée (devrait être bloquée)")
                return False
            else:
                self.log_test("Contrainte suppression proforma convertie", False, f"- Status inattendu: {response.status_code}")
                return False
                
        except Exception as e:
            self.log_test("Contrainte suppression proforma convertie", False, f"- Erreur: {e}")
            return False
    
    def test_delete_proforma_success(self, proforma_id):
        """TEST 8: DELETE /api/proformas/{id} - Suppression réussie avec archivage"""
        print("\n" + "="*80)
        print("TEST 8: DELETE /api/proformas/{id} - Suppression avec archivage")
        print("="*80)
        
        try:
            # Supprimer un proforma non converti
            response = self.session.delete(f"{BACKEND_URL}/proformas/{proforma_id}?motif=Test+suppression+archivage", 
                                          headers=self.headers)
            
            if response.status_code == 200:
                self.log_test("Suppression proforma", True, "- Proforma supprimé")
                
                # Vérifier que le proforma n'existe plus
                response_get = self.session.get(f"{BACKEND_URL}/proformas/{proforma_id}", 
                                               headers=self.headers)
                if response_get.status_code == 404:
                    self.log_test("Vérification suppression", True, "- Proforma introuvable (supprimé)")
                else:
                    self.log_test("Vérification suppression", False, "- Proforma encore présent")
                
                return True
            else:
                self.log_test("Suppression proforma", False, f"- Status {response.status_code}")
                return False
                
        except Exception as e:
            self.log_test("Suppression proforma", False, f"- Erreur: {e}")
            return False
    
    def test_complete_workflow(self, clients, services):
        """TEST 9: Workflow complet Devis → Proforma → Facture"""
        print("\n" + "="*80)
        print("TEST 9: WORKFLOW COMPLET - Devis → Proforma → Facture")
        print("="*80)
        
        # Étape 1: Créer un devis
        print("\n📝 Étape 1: Création devis")
        success, devis = self.test_create_devis_for_conversion(clients, services)
        if not success or not devis:
            self.log_test("Workflow complet", False, "- Échec création devis")
            return False
        
        devis_id = devis.get('id')
        devis_numero = devis.get('numero')
        print(f"   ✅ Devis créé: {devis_numero}")
        
        # Étape 2: Convertir en proforma
        print("\n📄 Étape 2: Conversion Devis → Proforma")
        success, proforma_id = self.test_convert_devis_to_proforma(devis_id)
        if not success or not proforma_id:
            self.log_test("Workflow complet", False, "- Échec conversion Devis → Proforma")
            return False
        
        # Récupérer le proforma
        response_proforma = self.session.get(f"{BACKEND_URL}/proformas/{proforma_id}", 
                                            headers=self.headers)
        if response_proforma.status_code == 200:
            proforma = response_proforma.json()
            proforma_numero = proforma.get('numero')
            print(f"   ✅ Proforma créé: {proforma_numero}")
        
        # Étape 3: Convertir en facture
        print("\n🧾 Étape 3: Conversion Proforma → Facture")
        success, facture_id = self.test_convert_proforma_to_facture(proforma_id)
        if not success or not facture_id:
            self.log_test("Workflow complet", False, "- Échec conversion Proforma → Facture")
            return False
        
        # Récupérer la facture
        response_facture = self.session.get(f"{BACKEND_URL}/factures/{facture_id}", 
                                           headers=self.headers)
        if response_facture.status_code == 200:
            facture = response_facture.json()
            facture_numero = facture.get('numero')
            print(f"   ✅ Facture créée: {facture_numero}")
        
        # Vérification finale du workflow
        print("\n🔍 Vérification finale du workflow:")
        print(f"   Devis: {devis_numero} (statut: converti)")
        print(f"   Proforma: {proforma_numero} (statut: convertie)")
        print(f"   Facture: {facture_numero}")
        
        self.log_test("Workflow complet Devis → Proforma → Facture", True, "- Toutes les étapes réussies")
        return True
    
    def get_clients_and_services(self):
        """Récupérer les clients et services pour les tests"""
        print("\n📋 Récupération des données de test...")
        
        # Récupérer les clients
        try:
            response = self.session.get(f"{BACKEND_URL}/clients", headers=self.headers)
            clients = response.json() if response.status_code == 200 else []
            print(f"   ✅ {len(clients)} clients disponibles")
        except:
            clients = []
            print("   ❌ Erreur récupération clients")
        
        # Récupérer les services
        try:
            response = self.session.get(f"{BACKEND_URL}/services", headers=self.headers)
            services = response.json() if response.status_code == 200 else []
            print(f"   ✅ {len(services)} services disponibles")
        except:
            services = []
            print("   ❌ Erreur récupération services")
        
        return clients, services
    
    def run_all_tests(self):
        """Exécuter tous les tests du système PROFORMA"""
        print("="*80)
        print("🎯 TESTS COMPLETS SYSTÈME PROFORMA - FACTURAPP")
        print("="*80)
        print("Credentials: test@admin.com / admin123")
        print("Backend URL: https://invoice-manager-236.preview.emergentagent.com")
        print("="*80)
        
        # Authentification
        if not self.login():
            print("\n❌ ÉCHEC: Impossible de continuer sans authentification")
            return
        
        # Récupérer les données de test
        clients, services = self.get_clients_and_services()
        
        if not clients or not services:
            print("\n❌ ÉCHEC: Clients ou services manquants pour les tests")
            return
        
        # TEST 1: Liste des proformas
        self.test_get_proformas()
        
        # TEST 2: Créer un proforma
        success, proforma_test = self.test_create_proforma(clients, services)
        proforma_test_id = proforma_test.get('id') if proforma_test else None
        
        # TEST 3: Détails d'un proforma
        if proforma_test_id:
            self.test_get_proforma_by_id(proforma_test_id)
        
        # TEST 4: Mise à jour statut
        if proforma_test_id:
            self.test_update_proforma_status(proforma_test_id)
        
        # TEST 5: Conversion Devis → Proforma
        success_devis, devis_test = self.test_create_devis_for_conversion(clients, services)
        if success_devis and devis_test:
            devis_test_id = devis_test.get('id')
            success_conv, proforma_from_devis_id = self.test_convert_devis_to_proforma(devis_test_id)
            
            # TEST 6: Conversion Proforma → Facture
            if success_conv and proforma_from_devis_id:
                success_facture, facture_id = self.test_convert_proforma_to_facture(proforma_from_devis_id)
                
                # TEST 7: Contrainte suppression proforma convertie
                if success_facture:
                    self.test_delete_proforma_constraint(proforma_from_devis_id)
        
        # TEST 8: Suppression proforma avec archivage
        if proforma_test_id:
            self.test_delete_proforma_success(proforma_test_id)
        
        # TEST 9: Workflow complet
        self.test_complete_workflow(clients, services)
        
        # Résumé final
        self.print_summary()
    
    def print_summary(self):
        """Afficher le résumé des tests"""
        print("\n" + "="*80)
        print("📊 RÉSUMÉ DES TESTS SYSTÈME PROFORMA")
        print("="*80)
        
        total = self.test_results["total"]
        passed = self.test_results["passed"]
        failed = self.test_results["failed"]
        success_rate = (passed / total * 100) if total > 0 else 0
        
        print(f"\n✅ Tests réussis: {passed}/{total}")
        print(f"❌ Tests échoués: {failed}/{total}")
        print(f"📈 Taux de réussite: {success_rate:.1f}%")
        
        if failed == 0:
            print("\n🎉 TOUS LES TESTS SONT RÉUSSIS!")
            print("✅ Le système PROFORMA est complètement fonctionnel")
            print("✅ Tous les endpoints CRUD opérationnels")
            print("✅ Conversions Devis → Proforma → Facture fonctionnelles")
            print("✅ Contraintes de suppression respectées")
            print("✅ Numérotation automatique PRO-YYYYMMDD-XXXXXX correcte")
        else:
            print(f"\n⚠️  {failed} test(s) ont échoué")
            print("🔧 Corrections nécessaires avant mise en production")
        
        print("="*80)

if __name__ == "__main__":
    tester = ProformaSystemTester()
    tester.run_all_tests()
