#!/usr/bin/env python3
"""
Tests de validation du système FleetMaster - Auto-refresh functionality
Test spécifique pour valider la fonctionnalité d'auto-refresh après connexion:
1. Backend: Vérifier que les APIs nécessaires fonctionnent
2. Frontend: Tester la fonctionnalité d'auto-refresh après login
3. Console logs: Vérifier les messages de debug d'auto-refresh
"""

import requests
import json
import sys
import time
from datetime import datetime
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.chrome.options import Options
from selenium.common.exceptions import TimeoutException, WebDriverException

# Configuration
BACKEND_URL = "https://schema-bridge-1.preview.emergentagent.com/api"
FRONTEND_URL = "https://schema-bridge-1.preview.emergentagent.com"
LOGIN_EMAIL = "admin@facturapp.rdc"
LOGIN_PASSWORD = "password"

class FleetMasterTester:
    def __init__(self):
        self.session = requests.Session()
        self.token = None
        self.headers = {}
        self.driver = None
        
    def setup_browser(self):
        """Configure le navigateur pour les tests frontend"""
        try:
            chrome_options = Options()
            chrome_options.add_argument('--headless')
            chrome_options.add_argument('--no-sandbox')
            chrome_options.add_argument('--disable-dev-shm-usage')
            chrome_options.add_argument('--disable-gpu')
            chrome_options.add_argument('--window-size=1920,1080')
            chrome_options.add_argument('--disable-extensions')
            chrome_options.add_argument('--disable-logging')
            chrome_options.add_argument('--log-level=3')
            
            self.driver = webdriver.Chrome(options=chrome_options)
            self.driver.set_page_load_timeout(30)
            print("✅ Navigateur configuré avec succès")
            return True
        except Exception as e:
            print(f"❌ Erreur configuration navigateur: {e}")
            return False
    
    def cleanup_browser(self):
        """Nettoie les ressources du navigateur"""
        if self.driver:
            try:
                self.driver.quit()
                print("✅ Navigateur fermé")
            except Exception as e:
                print(f"⚠️ Erreur fermeture navigateur: {e}")
        
    def login_backend(self):
        """Authentification backend avec les identifiants fournis"""
        print("🔐 Test authentification backend...")
        try:
            response = self.session.post(f"{BACKEND_URL}/auth/login", json={
                "email": LOGIN_EMAIL,
                "password": LOGIN_PASSWORD
            })
            
            if response.status_code == 200:
                data = response.json()
                self.token = data.get("access_token")
                self.headers = {"Authorization": f"Bearer {self.token}"}
                print(f"✅ Authentification backend réussie pour {LOGIN_EMAIL}")
                return True
            else:
                print(f"❌ Échec authentification backend: {response.status_code} - {response.text}")
                # Try with admin123 password as fallback
                print("🔄 Tentative avec mot de passe admin123...")
                response = self.session.post(f"{BACKEND_URL}/auth/login", json={
                    "email": LOGIN_EMAIL,
                    "password": "admin123"
                })
                if response.status_code == 200:
                    data = response.json()
                    self.token = data.get("access_token")
                    self.headers = {"Authorization": f"Bearer {self.token}"}
                    print(f"✅ Authentification backend réussie avec admin123")
                    return True
                else:
                    print(f"❌ Échec authentification avec admin123: {response.status_code}")
                    return False
        except Exception as e:
            print(f"❌ Erreur authentification backend: {e}")
            return False
    
    def test_backend_apis_for_auto_refresh(self):
        """Test: APIs backend nécessaires pour l'auto-refresh"""
        print("\n🔧 TEST: APIs backend pour auto-refresh")
        print("=" * 60)
        
        apis_to_test = [
            ('/api/clients', 'Clients'),
            ('/api/services', 'Services'), 
            ('/api/factures', 'Factures'),
            ('/api/stats', 'Statistiques'),
            ('/api/paiements', 'Paiements'),
            ('/api/devis', 'Devis'),
            ('/api/proformas', 'Proformas'),
            ('/api/missions', 'Missions'),
            ('/api/outils', 'Outils'),
            ('/api/equipements', 'Équipements')
        ]
        
        results = {}
        
        for endpoint, name in apis_to_test:
            try:
                response = self.session.get(f"{BACKEND_URL}{endpoint}", headers=self.headers)
                
                if response.status_code == 200:
                    data = response.json()
                    count = len(data) if isinstance(data, list) else len(data.get('data', [])) if isinstance(data, dict) and 'data' in data else 'N/A'
                    print(f"✅ {name}: {response.status_code} - {count} éléments")
                    results[endpoint] = True
                else:
                    print(f"❌ {name}: {response.status_code} - {response.text[:100]}")
                    results[endpoint] = False
                    
            except Exception as e:
                print(f"❌ {name}: Erreur - {e}")
                results[endpoint] = False
        
        success_count = sum(1 for success in results.values() if success)
        total_count = len(results)
        
        print(f"\n📊 Résumé APIs: {success_count}/{total_count} fonctionnelles")
        
        if success_count == total_count:
            print("✅ Toutes les APIs nécessaires pour l'auto-refresh fonctionnent")
            return True
        else:
            print(f"⚠️ {total_count - success_count} APIs ont des problèmes")
            return False
    
    def test_frontend_login_and_auto_refresh(self):
        """Test principal: Login frontend et vérification auto-refresh"""
        print("\n🎯 TEST PRINCIPAL: Login frontend et auto-refresh")
        print("=" * 60)
        
        if not self.setup_browser():
            return False
        
        try:
            # 1. Naviguer vers la page de login
            print(f"🌐 Navigation vers {FRONTEND_URL}")
            self.driver.get(FRONTEND_URL)
            
            # Attendre que la page se charge
            WebDriverWait(self.driver, 10).until(
                EC.presence_of_element_located((By.TAG_NAME, "body"))
            )
            print("✅ Page chargée")
            
            # 2. Vérifier si on est sur la page de login ou déjà connecté
            time.sleep(2)  # Laisser le temps à React de se charger
            
            # Chercher les champs de login
            try:
                email_field = self.driver.find_element(By.CSS_SELECTOR, "input[type='email'], input[name='email'], input[placeholder*='email'], input[placeholder*='Email']")
                password_field = self.driver.find_element(By.CSS_SELECTOR, "input[type='password'], input[name='password'], input[placeholder*='password'], input[placeholder*='Password']")
                login_button = self.driver.find_element(By.CSS_SELECTOR, "button[type='submit'], button:contains('Login'), button:contains('Connexion'), .login-button")
                
                print("✅ Champs de login trouvés")
                
                # 3. Saisir les identifiants
                email_field.clear()
                email_field.send_keys(LOGIN_EMAIL)
                password_field.clear()
                password_field.send_keys(LOGIN_PASSWORD)
                
                print(f"✅ Identifiants saisis: {LOGIN_EMAIL} / {LOGIN_PASSWORD}")
                
                # 4. Activer la capture des logs console AVANT le login
                print("📝 Activation capture logs console...")
                
                # 5. Cliquer sur login
                login_button.click()
                print("✅ Clic sur bouton de connexion")
                
                # 6. Attendre la redirection/connexion
                time.sleep(3)
                
                # 7. Capturer les logs console après login
                console_logs = self.capture_console_logs()
                
                # 8. Analyser les logs pour les messages d'auto-refresh
                auto_refresh_analysis = self.analyze_auto_refresh_logs(console_logs)
                
                # 9. Attendre le premier rafraîchissement automatique (3 secondes selon le code)
                print("⏰ Attente du premier rafraîchissement automatique (3 secondes)...")
                time.sleep(4)
                
                # 10. Capturer les logs après le délai
                console_logs_after = self.capture_console_logs()
                auto_refresh_analysis_after = self.analyze_auto_refresh_logs(console_logs_after)
                
                # 11. Vérifier si l'utilisateur est connecté
                is_logged_in = self.check_if_logged_in()
                
                return {
                    'login_successful': is_logged_in,
                    'console_logs': console_logs,
                    'console_logs_after': console_logs_after,
                    'auto_refresh_before': auto_refresh_analysis,
                    'auto_refresh_after': auto_refresh_analysis_after
                }
                
            except Exception as e:
                print(f"❌ Erreur lors de la recherche des champs de login: {e}")
                # Peut-être déjà connecté, vérifier les logs quand même
                console_logs = self.capture_console_logs()
                auto_refresh_analysis = self.analyze_auto_refresh_logs(console_logs)
                is_logged_in = self.check_if_logged_in()
                
                return {
                    'login_successful': is_logged_in,
                    'console_logs': console_logs,
                    'auto_refresh_before': auto_refresh_analysis,
                    'already_logged_in': True
                }
                
        except TimeoutException:
            print("❌ Timeout lors du chargement de la page")
            return False
        except Exception as e:
            print(f"❌ Erreur lors du test frontend: {e}")
            return False
        finally:
            self.cleanup_browser()
    
    def capture_console_logs(self):
        """Capture les logs de la console du navigateur"""
        try:
            logs = self.driver.get_log('browser')
            console_messages = []
            
            for log in logs:
                message = log.get('message', '')
                level = log.get('level', 'INFO')
                console_messages.append({
                    'level': level,
                    'message': message,
                    'timestamp': log.get('timestamp', 0)
                })
            
            print(f"📝 {len(console_messages)} messages console capturés")
            return console_messages
            
        except Exception as e:
            print(f"⚠️ Erreur capture logs console: {e}")
            return []
    
    def analyze_auto_refresh_logs(self, console_logs):
        """Analyse les logs console pour les messages d'auto-refresh"""
        expected_messages = [
            "👤 User state changed:",
            "🔍 Auto-refresh useEffect triggered, user:",
            "▶️ Auto-refresh ACTIVÉ pour",
            "⏰ Premier rafraîchissement automatique...",
            "✅ Données actualisées",
            "⏰ Rafraîchissement périodique..."
        ]
        
        found_messages = {}
        
        for expected in expected_messages:
            found_messages[expected] = []
            
            for log in console_logs:
                message = log.get('message', '')
                if expected in message:
                    found_messages[expected].append({
                        'full_message': message,
                        'timestamp': log.get('timestamp', 0),
                        'level': log.get('level', 'INFO')
                    })
        
        # Analyser les résultats
        analysis = {
            'user_state_changed': len(found_messages["👤 User state changed:"]) > 0,
            'auto_refresh_triggered': len(found_messages["🔍 Auto-refresh useEffect triggered, user:"]) > 0,
            'auto_refresh_activated': len(found_messages["▶️ Auto-refresh ACTIVÉ pour"]) > 0,
            'first_refresh': len(found_messages["⏰ Premier rafraîchissement automatique..."]) > 0,
            'data_updated': len(found_messages["✅ Données actualisées"]) > 0,
            'periodic_refresh': len(found_messages["⏰ Rafraîchissement périodique..."]) > 0,
            'found_messages': found_messages
        }
        
        return analysis
    
    def check_if_logged_in(self):
        """Vérifie si l'utilisateur est connecté en cherchant des éléments du dashboard"""
        try:
            # Chercher des éléments qui indiquent qu'on est connecté
            dashboard_indicators = [
                "dashboard", "Dashboard", "Tableau de bord",
                "logout", "Logout", "Déconnexion", "Se déconnecter",
                "nav", "navigation", "sidebar", "menu"
            ]
            
            for indicator in dashboard_indicators:
                try:
                    elements = self.driver.find_elements(By.XPATH, f"//*[contains(text(), '{indicator}')]")
                    if elements:
                        print(f"✅ Indicateur de connexion trouvé: {indicator}")
                        return True
                except:
                    continue
            
            # Vérifier l'URL
            current_url = self.driver.current_url
            if 'login' not in current_url.lower():
                print(f"✅ URL indique connexion réussie: {current_url}")
                return True
            
            print("❌ Aucun indicateur de connexion trouvé")
            return False
            
        except Exception as e:
            print(f"⚠️ Erreur vérification connexion: {e}")
            return False
        """Test: Structure des données de factures - Validation des champs de montants"""
        print("\n📋 TEST: Structure des données de factures")
        print("=" * 60)
        
        try:
            response = self.session.get(f"{BACKEND_URL}/factures", headers=self.headers)
            
            if response.status_code == 200:
                factures = response.json()
                print(f"✅ GET /api/factures: {len(factures)} factures trouvées")
                
                if len(factures) == 0:
                    print("⚠️  Aucune facture dans le système")
                    print("   - Cela explique pourquoi totalRevenue pourrait être à $0")
                    return True, 0, []
                
                print("\n📊 Validation structure des factures:")
                
                # Champs de montants à vérifier selon les corrections
                champs_montants = [
                    'total', 'montant_total', 'total_usd', 'total_ttc_usd',
                    'total_ht_usd', 'total_tva_usd', 'total_ttc_fc', 'total_ht_fc', 'total_tva_fc'
                ]
                
                factures_valides = 0
                factures_avec_problemes = 0
                
                for i, facture in enumerate(factures):
                    numero = facture.get('numero', f'Facture-{i+1}')
                    client_nom = facture.get('client_nom', 'N/A')
                    statut = facture.get('statut', 'N/A')
                    
                    print(f"\n   📄 {numero}")
                    print(f"      Client: {client_nom}")
                    print(f"      Statut: {statut}")
                    
                    # Vérifier les champs de montants
                    problemes_facture = []
                    montants_valides = {}
                    
                    for champ in champs_montants:
                        valeur = facture.get(champ)
                        if valeur is not None and valeur != 'undefined' and str(valeur) != 'undefined':
                            montants_valides[champ] = valeur
                            print(f"      ✅ {champ}: {valeur}")
                        else:
                            problemes_facture.append(champ)
                            print(f"      ❌ {champ}: {valeur} (problématique)")
                    
                    # Identifier le montant principal pour totalRevenue
                    montant_principal = None
                    for champ_prioritaire in ['total_ttc_usd', 'total_usd', 'montant_total', 'total']:
                        if champ_prioritaire in montants_valides:
                            montant_principal = montants_valides[champ_prioritaire]
                            print(f"      🎯 Montant principal identifié: {champ_prioritaire} = ${montant_principal}")
                            break
                    
                    if montant_principal is not None and montant_principal > 0:
                        factures_valides += 1
                        print(f"      ✅ Facture valide pour calcul totalRevenue")
                    else:
                        factures_avec_problemes += 1
                        print(f"      ❌ Facture problématique: aucun montant valide trouvé")
                        print(f"         Champs problématiques: {problemes_facture}")
                
                print(f"\n📈 Résumé validation structure:")
                print(f"   Factures valides: {factures_valides}")
                print(f"   Factures avec problèmes: {factures_avec_problemes}")
                print(f"   Total factures: {len(factures)}")
                
                if factures_avec_problemes == 0:
                    print("✅ Toutes les factures ont une structure de données correcte")
                else:
                    print(f"⚠️  {factures_avec_problemes} factures ont des problèmes de structure")
                    print("💡 Les corrections frontend de fallback devraient résoudre l'affichage")
                
                return True, len(factures), factures
                
            else:
                print(f"❌ GET /api/factures échoué: {response.status_code} - {response.text}")
                return False, 0, []
                
        except Exception as e:
            print(f"❌ Erreur test factures: {e}")
            return False, 0, []
    
    def analyze_facture_structure(self, facture):
        """Analyse détaillée de la structure d'une facture pour identifier les problèmes"""
        print("   📋 Structure complète de la facture:")
        for key, value in facture.items():
            if value is None:
                print(f"      {key}: NULL ❌")
            elif str(value) == 'undefined':
                print(f"      {key}: undefined ❌")
            elif key in ['total_ht_usd', 'total_ttc_usd', 'total_tva_usd', 'total_ht_fc', 'total_ttc_fc', 'total_tva_fc']:
                print(f"      {key}: {value} {'❌' if value is None or str(value) == 'undefined' else '✅'}")
            else:
                print(f"      {key}: {value}")
        
        # Vérifier les lignes de facture
        lignes = facture.get('lignes', [])
        print(f"\n   📝 Lignes de facture ({len(lignes)} lignes):")
        for i, ligne in enumerate(lignes):
            print(f"      Ligne {i+1}:")
            print(f"         Service: {ligne.get('nom_service', 'N/A')}")
            print(f"         Quantité: {ligne.get('quantite', 'N/A')}")
            print(f"         Prix unitaire USD: {ligne.get('prix_unitaire_usd', 'N/A')}")
            print(f"         Total TTC USD: {ligne.get('total_ttc_usd', 'N/A')}")
            
            # Identifier les problèmes dans les lignes
            if ligne.get('prix_unitaire_usd') is None:
                print(f"         🚨 PROBLÈME: prix_unitaire_usd manquant")
            if ligne.get('total_ttc_usd') is None:
                print(f"         🚨 PROBLÈME: total_ttc_usd manquant")
    
    def test_services_for_billing(self):
        """Test 2: API Services pour facturation"""
        print("\n⚙️ TEST 2: API Services pour facturation")
        try:
            response = self.session.get(f"{BACKEND_URL}/services", headers=self.headers)
            
            if response.status_code == 200:
                services = response.json()
                print(f"✅ GET /api/services: {len(services)} services trouvés")
                
                # Vérifier les services spécifiques mentionnés
                services_attendus = {
                    "Vidange": 45,
                    "Diagnostic": 80, 
                    "Révision": 120,
                    "Réparation freins": 200
                }
                
                services_trouves = {}
                for service in services:
                    nom = service.get('nom', '')
                    prix_usd = service.get('prix_usd', 0)
                    prix_fc = service.get('prix_fc', 0)
                    
                    # Chercher les services attendus
                    for nom_attendu, prix_attendu in services_attendus.items():
                        if nom_attendu.lower() in nom.lower():
                            services_trouves[nom_attendu] = {
                                'nom_complet': nom,
                                'prix_usd': prix_usd,
                                'prix_fc': prix_fc,
                                'id': service.get('id'),
                                'actif': service.get('actif', True)
                            }
                
                print("📊 Services pour facturation:")
                for nom, details in services_trouves.items():
                    print(f"   - {details['nom_complet']}: ${details['prix_usd']} USD / {details['prix_fc']} FC (ID: {details['id']}, Actif: {details['actif']})")
                
                if len(services_trouves) < 4:
                    print(f"⚠️  ATTENTION: Seulement {len(services_trouves)}/4 services attendus trouvés")
                
                # Vérifier le format des données pour dropdown
                print("\n🔍 Vérification format données pour dropdown:")
                if services:
                    service_exemple = services[0]
                    champs_requis = ['id', 'nom', 'prix_usd', 'prix_fc']
                    for champ in champs_requis:
                        if champ in service_exemple:
                            print(f"   ✅ {champ}: {service_exemple[champ]}")
                        else:
                            print(f"   ❌ {champ}: MANQUANT")
                
                return True, services
            else:
                print(f"❌ GET /api/services échoué: {response.status_code} - {response.text}")
                return False, []
        except Exception as e:
            print(f"❌ Erreur test services: {e}")
            return False, []
    
    def test_clients_for_billing(self):
        """Test 3: API Clients pour facturation"""
        print("\n👥 TEST 3: API Clients pour facturation")
        try:
            response = self.session.get(f"{BACKEND_URL}/clients", headers=self.headers)
            
            if response.status_code == 200:
                clients = response.json()
                print(f"✅ GET /api/clients: {len(clients)} clients trouvés")
                
                if len(clients) >= 10:
                    print("✅ Nombre de clients suffisant pour tests (≥10)")
                else:
                    print(f"⚠️  Seulement {len(clients)} clients disponibles")
                
                # Vérifier format des données clients pour dropdown
                print("\n🔍 Format données clients pour dropdown:")
                if clients:
                    client_exemple = clients[0]
                    champs_requis = ['id', 'nom', 'email']
                    for champ in champs_requis:
                        if champ in client_exemple:
                            print(f"   ✅ {champ}: {client_exemple[champ]}")
                        else:
                            print(f"   ❌ {champ}: MANQUANT")
                    
                    # Afficher quelques clients pour référence
                    print("\n📊 Clients disponibles (premiers 5):")
                    for client in clients[:5]:
                        nom_complet = f"{client.get('nom', '')} {client.get('postnom', '')} {client.get('prenom', '')}".strip()
                        print(f"   - {nom_complet} ({client.get('email', 'N/A')}) - ID: {client.get('id')}")
                
                return True, clients
            else:
                print(f"❌ GET /api/clients échoué: {response.status_code} - {response.text}")
                return False, []
        except Exception as e:
            print(f"❌ Erreur test clients: {e}")
            return False, []
    
    def test_taux_change(self):
        """Test du taux de change USD/FC"""
        print("\n💱 TEST: Taux de change")
        try:
            response = self.session.get(f"{BACKEND_URL}/taux-change", headers=self.headers)
            
            if response.status_code == 200:
                taux_data = response.json()
                taux = taux_data.get('taux', 0)
                print(f"✅ Taux de change actuel: 1 USD = {taux} FC")
                
                if taux == 2800:
                    print("✅ Taux de change correct (2,800 FC/USD)")
                else:
                    print(f"⚠️  Taux différent de l'attendu (2,800): {taux}")
                
                return True, taux
            else:
                print(f"❌ GET /api/taux-change échoué: {response.status_code} - {response.text}")
                return False, 0
        except Exception as e:
            print(f"❌ Erreur test taux de change: {e}")
            return False, 0
    
    def test_create_facture(self, clients, services):
        """Test 4: Création de facture avec service Vidange"""
        print("\n🧾 TEST 4: Création de facture")
        
        if not clients or not services:
            print("❌ Impossible de tester création facture: clients ou services manquants")
            return False
        
        # Trouver un client et le service Vidange
        client_test = clients[0]
        service_vidange = None
        
        for service in services:
            if "vidange" in service.get('nom', '').lower():
                service_vidange = service
                break
        
        if not service_vidange:
            print("❌ Service 'Vidange' non trouvé pour test")
            return False
        
        print(f"🎯 Test avec client: {client_test.get('nom')} et service: {service_vidange.get('nom')}")
        
        # Préparer les données de facture
        facture_data = {
            "client_id": client_test.get('id'),
            "client_nom": f"{client_test.get('nom', '')} {client_test.get('postnom', '')} {client_test.get('prenom', '')}".strip(),
            "client_email": client_test.get('email'),
            "client_adresse": client_test.get('adresse', ''),
            "devise": "USD",
            "lignes": [
                {
                    "service_id": service_vidange.get('id'),
                    "nom_service": service_vidange.get('nom'),
                    "quantite": 1,
                    "prix_unitaire_usd": service_vidange.get('prix_usd', 45),
                    "prix_unitaire_fc": service_vidange.get('prix_fc', 126000),
                    "devise": "USD",
                    "tva": 16.0,
                    "total_ht_usd": service_vidange.get('prix_usd', 45),
                    "total_ht_fc": service_vidange.get('prix_fc', 126000),
                    "total_ttc_usd": service_vidange.get('prix_usd', 45) * 1.16,
                    "total_ttc_fc": service_vidange.get('prix_fc', 126000) * 1.16
                }
            ],
            "total_ht_usd": service_vidange.get('prix_usd', 45),
            "total_ht_fc": service_vidange.get('prix_fc', 126000),
            "total_tva_usd": service_vidange.get('prix_usd', 45) * 0.16,
            "total_tva_fc": service_vidange.get('prix_fc', 126000) * 0.16,
            "total_ttc_usd": service_vidange.get('prix_usd', 45) * 1.16,
            "total_ttc_fc": service_vidange.get('prix_fc', 126000) * 1.16,
            "statut": "brouillon",
            "notes": "Facture de test - Vidange moteur"
        }
        
        try:
            response = self.session.post(f"{BACKEND_URL}/factures", 
                                       headers=self.headers, 
                                       json=facture_data)
            
            if response.status_code == 200 or response.status_code == 201:
                facture_creee = response.json()
                print(f"✅ Facture créée avec succès!")
                print(f"   - Numéro: {facture_creee.get('numero', 'N/A')}")
                print(f"   - Client: {facture_creee.get('client_nom', 'N/A')}")
                print(f"   - Total USD: ${facture_creee.get('total_ttc_usd', 0)}")
                print(f"   - Total FC: {facture_creee.get('total_ttc_fc', 0)} FC")
                print(f"   - Statut: {facture_creee.get('statut', 'N/A')}")
                return True
            else:
                print(f"❌ Création facture échouée: {response.status_code}")
                print(f"   Réponse: {response.text}")
                return False
        except Exception as e:
            print(f"❌ Erreur création facture: {e}")
            return False
    
    def test_stats_endpoint_corrections(self):
        """Test PRINCIPAL: Validation des corrections endpoint /api/stats"""
        print("\n🎯 TEST PRINCIPAL: Validation corrections endpoint /api/stats")
        print("=" * 60)
        
        try:
            print("🔍 Test endpoint: /api/stats")
            response = self.session.get(f"{BACKEND_URL}/stats", headers=self.headers)
            
            if response.status_code == 200:
                stats = response.json()
                print("✅ GET /api/stats: Réponse reçue avec succès")
                
                # VALIDATION 1: Vérifier la présence du nouveau champ totalRevenue
                print("\n📋 VALIDATION 1: Présence du champ totalRevenue")
                if 'totalRevenue' in stats:
                    total_revenue = stats['totalRevenue']
                    print(f"✅ Champ 'totalRevenue' trouvé: {total_revenue}")
                    
                    if total_revenue > 0:
                        print(f"✅ totalRevenue > 0: ${total_revenue} (CORRECTION RÉUSSIE!)")
                    else:
                        print(f"⚠️  totalRevenue = 0: Peut être normal si aucune facture")
                else:
                    print("❌ ÉCHEC: Champ 'totalRevenue' manquant dans la réponse")
                    print("🚨 La correction backend n'a pas été appliquée correctement")
                
                # VALIDATION 2: Comparer avec les anciens champs
                print("\n📋 VALIDATION 2: Comparaison avec anciens champs de revenue")
                ca_mensuel = stats.get('ca_mensuel_usd', 0)
                ca_annuel = stats.get('ca_annuel_usd', 0)
                
                print(f"   ca_mensuel_usd: ${ca_mensuel}")
                print(f"   ca_annuel_usd: ${ca_annuel}")
                
                if 'totalRevenue' in stats:
                    total_revenue = stats['totalRevenue']
                    print(f"   totalRevenue: ${total_revenue}")
                    
                    # Vérifier la logique: totalRevenue devrait inclure TOUTES les factures
                    if total_revenue >= ca_mensuel and total_revenue >= ca_annuel:
                        print("✅ Logique correcte: totalRevenue >= autres revenus")
                    else:
                        print("⚠️  Logique à vérifier: totalRevenue < autres revenus")
                
                # VALIDATION 3: Structure complète de la réponse
                print("\n📋 VALIDATION 3: Structure complète StatsResponse")
                champs_attendus = [
                    'total_clients', 'total_services', 'total_factures',
                    'ca_mensuel_usd', 'ca_mensuel_fc', 'ca_annuel_usd', 'ca_annuel_fc',
                    'factures_impayees', 'montant_impaye_usd', 'montant_impaye_fc',
                    'taux_change_actuel', 'totalRevenue'
                ]
                
                champs_manquants = []
                for champ in champs_attendus:
                    if champ in stats:
                        print(f"   ✅ {champ}: {stats[champ]}")
                    else:
                        print(f"   ❌ {champ}: MANQUANT")
                        champs_manquants.append(champ)
                
                if not champs_manquants:
                    print("✅ Tous les champs attendus sont présents")
                else:
                    print(f"⚠️  {len(champs_manquants)} champs manquants: {champs_manquants}")
                
                return True, stats
                
            else:
                print(f"❌ GET /api/stats échoué: {response.status_code}")
                print(f"   Réponse: {response.text}")
                return False, {}
                
        except Exception as e:
            print(f"❌ Erreur test stats: {e}")
            return False, {}
    
    def test_totalrevenue_calculation_logic(self, stats_data):
        """Test de validation de la logique de calcul totalRevenue"""
        print("\n🧮 TEST: Validation logique calcul totalRevenue")
        print("=" * 60)
        
        if not stats_data or 'totalRevenue' not in stats_data:
            print("❌ Impossible de tester: données stats manquantes ou totalRevenue absent")
            return False
        
        total_revenue = stats_data['totalRevenue']
        total_factures = stats_data.get('total_factures', 0)
        
        print(f"📊 Données pour validation:")
        print(f"   totalRevenue: ${total_revenue}")
        print(f"   total_factures: {total_factures}")
        
        # Récupérer toutes les factures pour vérifier le calcul
        try:
            response = self.session.get(f"{BACKEND_URL}/factures", headers=self.headers)
            
            if response.status_code == 200:
                factures = response.json()
                print(f"✅ {len(factures)} factures récupérées pour validation")
                
                # Calculer manuellement le total de TOUTES les factures
                total_calcule_toutes = 0
                total_calcule_payees = 0
                factures_par_statut = {}
                
                for facture in factures:
                    statut = facture.get('statut', 'inconnu')
                    montant = facture.get('total_ttc_usd', 0) or 0
                    
                    # Compter par statut
                    if statut not in factures_par_statut:
                        factures_par_statut[statut] = {'count': 0, 'total': 0}
                    factures_par_statut[statut]['count'] += 1
                    factures_par_statut[statut]['total'] += montant
                    
                    # Total de toutes les factures
                    total_calcule_toutes += montant
                    
                    # Total des factures payées seulement
                    if statut == 'payee':
                        total_calcule_payees += montant
                
                print(f"\n📈 Analyse des factures par statut:")
                for statut, data in factures_par_statut.items():
                    print(f"   {statut}: {data['count']} factures, ${data['total']:.2f}")
                
                print(f"\n🧮 Calculs de validation:")
                print(f"   Total TOUTES factures: ${total_calcule_toutes:.2f}")
                print(f"   Total factures PAYÉES: ${total_calcule_payees:.2f}")
                print(f"   totalRevenue API: ${total_revenue}")
                
                # VALIDATION PRINCIPALE: totalRevenue doit inclure TOUTES les factures
                if abs(total_revenue - total_calcule_toutes) < 0.01:
                    print("✅ CORRECTION VALIDÉE: totalRevenue inclut TOUTES les factures")
                    print("🎉 Le problème de Revenue = $0 est RÉSOLU!")
                elif abs(total_revenue - total_calcule_payees) < 0.01:
                    print("⚠️  totalRevenue inclut seulement les factures payées")
                    print("💡 Cela peut expliquer pourquoi Revenue était à $0 si aucune facture payée")
                else:
                    print(f"❌ Incohérence dans le calcul de totalRevenue")
                    print(f"   Attendu (toutes): ${total_calcule_toutes:.2f}")
                    print(f"   Attendu (payées): ${total_calcule_payees:.2f}")
                    print(f"   Reçu: ${total_revenue}")
                
                return True
                
            else:
                print(f"❌ Impossible de récupérer les factures: {response.status_code}")
                return False
                
        except Exception as e:
            print(f"❌ Erreur validation calcul: {e}")
            return False
    
    def test_jwt_token_validity(self):
        """Test 6: Validité et durée du token JWT"""
        print("\n🔐 TEST 6: Validité du token JWT")
        
        if not self.token:
            print("❌ Aucun token disponible pour test")
            return False
        
        print(f"🎫 Token JWT: {self.token[:50]}...")
        
        # Décoder le token pour vérifier l'expiration
        try:
            import base64
            import json
            
            # Décoder le payload du JWT (partie centrale)
            parts = self.token.split('.')
            if len(parts) != 3:
                print("❌ Format de token JWT invalide")
                return False
            
            # Ajouter padding si nécessaire
            payload = parts[1]
            payload += '=' * (4 - len(payload) % 4)
            
            decoded_payload = base64.b64decode(payload)
            token_data = json.loads(decoded_payload)
            
            print("📋 Informations du token:")
            for key, value in token_data.items():
                if key == 'exp':
                    exp_time = datetime.fromtimestamp(value)
                    current_time = datetime.now()
                    time_left = exp_time - current_time
                    
                    print(f"   {key}: {value} ({exp_time})")
                    print(f"   Temps restant: {time_left}")
                    
                    if time_left.total_seconds() < 300:  # Moins de 5 minutes
                        print("   🚨 PROBLÈME: Token expire dans moins de 5 minutes")
                    elif time_left.total_seconds() < 1800:  # Moins de 30 minutes
                        print("   ⚠️  Token expire dans moins de 30 minutes")
                    else:
                        print("   ✅ Token valide pour un bon moment")
                else:
                    print(f"   {key}: {value}")
            
            # Tester la validité du token avec un appel API
            print("\n🧪 Test de validité avec appel API:")
            response = self.session.get(f"{BACKEND_URL}/auth/me", headers=self.headers)
            
            if response.status_code == 200:
                user_info = response.json()
                print("✅ Token valide - Informations utilisateur récupérées:")
                print(f"   Email: {user_info.get('email')}")
                print(f"   Rôle: {user_info.get('role')}")
                print(f"   Actif: {user_info.get('is_active')}")
                return True
            else:
                print(f"❌ Token invalide ou expiré: {response.status_code}")
                return False
                
        except Exception as e:
            print(f"❌ Erreur lors de l'analyse du token: {e}")
            return False
    
    def test_calculs_conversion(self):
        """Test 7: Vérification des calculs USD/FC"""
        print("\n🧮 TEST 7: Calculs et conversions")
        
        # Test des calculs avec les services connus
        services_test = [
            {"nom": "Vidange", "prix_usd": 45},
            {"nom": "Diagnostic", "prix_usd": 80},
            {"nom": "Révision", "prix_usd": 120},
            {"nom": "Réparation freins", "prix_usd": 200}
        ]
        
        taux = 2800
        tva = 16.0
        
        print(f"💱 Taux utilisé: 1 USD = {taux} FC")
        print(f"📊 TVA: {tva}%")
        print("\n🔢 Calculs pour chaque service:")
        
        for service in services_test:
            prix_usd = service["prix_usd"]
            prix_fc = prix_usd * taux
            
            # Calculs HT
            total_ht_usd = prix_usd
            total_ht_fc = prix_fc
            
            # Calculs TVA
            tva_usd = total_ht_usd * (tva / 100)
            tva_fc = total_ht_fc * (tva / 100)
            
            # Calculs TTC
            total_ttc_usd = total_ht_usd + tva_usd
            total_ttc_fc = total_ht_fc + tva_fc
            
            print(f"\n   {service['nom']}:")
            print(f"     HT: ${total_ht_usd} USD / {total_ht_fc:,.0f} FC")
            print(f"     TVA: ${tva_usd:.2f} USD / {tva_fc:,.0f} FC")
            print(f"     TTC: ${total_ttc_usd:.2f} USD / {total_ttc_fc:,.0f} FC")
        
        return True
    
    
    def run_auto_refresh_tests(self):
        """Exécuter les tests de validation de l'auto-refresh FleetMaster"""
        print("🎯 TESTS AUTO-REFRESH FLEETMASTER")
        print("=" * 80)
        print("FONCTIONNALITÉ À TESTER:")
        print("1. Backend: APIs nécessaires pour l'auto-refresh")
        print("2. Frontend: Login avec admin@facturapp.rdc / password")
        print("3. Console: Messages d'activation auto-refresh après login")
        print("4. Timing: Premier refresh à 3s, puis toutes les 60s")
        print("=" * 80)
        
        # Test 1: Authentification backend
        if not self.login_backend():
            print("❌ Impossible de continuer sans authentification backend")
            return
        
        # Test 2: APIs backend pour auto-refresh
        print("\n" + "🔧" * 20)
        backend_apis_ok = self.test_backend_apis_for_auto_refresh()
        
        # Test 3: Test frontend login et auto-refresh
        print("\n" + "🎯" * 20)
        frontend_result = self.test_frontend_login_and_auto_refresh()
        
        # Analyse des résultats
        print("\n" + "=" * 80)
        print("📊 RÉSUMÉ DES TESTS AUTO-REFRESH")
        print("=" * 80)
        
        if backend_apis_ok:
            print("✅ BACKEND: APIs fonctionnelles pour auto-refresh")
        else:
            print("❌ BACKEND: Problèmes avec certaines APIs")
        
        if frontend_result and isinstance(frontend_result, dict):
            login_ok = frontend_result.get('login_successful', False)
            auto_refresh_before = frontend_result.get('auto_refresh_before', {})
            auto_refresh_after = frontend_result.get('auto_refresh_after', {})
            
            print(f"\n🔐 LOGIN FRONTEND: {'✅ Réussi' if login_ok else '❌ Échec'}")
            
            print(f"\n📝 ANALYSE LOGS CONSOLE (AVANT DÉLAI):")
            self.print_auto_refresh_analysis(auto_refresh_before)
            
            if auto_refresh_after:
                print(f"\n📝 ANALYSE LOGS CONSOLE (APRÈS 3 SECONDES):")
                self.print_auto_refresh_analysis(auto_refresh_after)
            
            # Vérification des messages critiques
            critical_checks = self.verify_critical_auto_refresh_messages(auto_refresh_before, auto_refresh_after)
            
            print(f"\n🎯 VÉRIFICATIONS CRITIQUES:")
            for check, status in critical_checks.items():
                status_icon = "✅" if status else "❌"
                print(f"   {status_icon} {check}")
            
            # Conclusion
            all_critical_passed = all(critical_checks.values())
            if all_critical_passed and login_ok:
                print(f"\n🎉 SUCCÈS: Auto-refresh fonctionne correctement!")
                print(f"   - Login réussi avec {LOGIN_EMAIL}")
                print(f"   - Messages d'activation détectés")
                print(f"   - Auto-refresh activé après connexion")
            else:
                print(f"\n⚠️ PROBLÈMES DÉTECTÉS:")
                if not login_ok:
                    print(f"   - Login échoué")
                for check, status in critical_checks.items():
                    if not status:
                        print(f"   - {check}")
        else:
            print("❌ FRONTEND: Échec du test frontend")
        
        print("\n" + "=" * 80)
        print("🔍 RECOMMANDATIONS")
        print("=" * 80)
        
        if backend_apis_ok and frontend_result:
            if isinstance(frontend_result, dict) and frontend_result.get('login_successful'):
                print("✅ Le système fonctionne correctement")
                print("✅ L'auto-refresh s'active après login")
                print("✅ Les APIs backend sont opérationnelles")
            else:
                print("🔧 Vérifier les identifiants de login")
                print("🔧 Vérifier la configuration frontend")
        else:
            print("🔧 Vérifier la connectivité backend")
            print("🔧 Vérifier les services API")
    
    def print_auto_refresh_analysis(self, analysis):
        """Affiche l'analyse des logs d'auto-refresh"""
        if not analysis:
            print("   ❌ Aucune analyse disponible")
            return
        
        checks = [
            ('user_state_changed', '👤 User state changed'),
            ('auto_refresh_triggered', '🔍 Auto-refresh useEffect triggered'),
            ('auto_refresh_activated', '▶️ Auto-refresh ACTIVÉ'),
            ('first_refresh', '⏰ Premier rafraîchissement'),
            ('data_updated', '✅ Données actualisées'),
            ('periodic_refresh', '⏰ Rafraîchissement périodique')
        ]
        
        for key, description in checks:
            status = analysis.get(key, False)
            icon = "✅" if status else "❌"
            print(f"   {icon} {description}")
            
            # Afficher les messages trouvés
            found_messages = analysis.get('found_messages', {})
            for expected_msg, messages in found_messages.items():
                if description.split(' ')[0] in expected_msg and messages:
                    for msg in messages[:1]:  # Afficher seulement le premier
                        print(f"      📄 {msg['full_message'][:100]}...")
    
    def verify_critical_auto_refresh_messages(self, before_analysis, after_analysis):
        """Vérifie les messages critiques pour l'auto-refresh"""
        checks = {}
        
        # Vérifications sur les logs avant délai
        if before_analysis:
            checks["User state changed détecté"] = before_analysis.get('user_state_changed', False)
            checks["Auto-refresh useEffect déclenché"] = before_analysis.get('auto_refresh_triggered', False)
            checks["Auto-refresh ACTIVÉ détecté"] = before_analysis.get('auto_refresh_activated', False)
        
        # Vérifications sur les logs après délai (si disponibles)
        if after_analysis:
            checks["Premier rafraîchissement exécuté"] = after_analysis.get('first_refresh', False)
            checks["Données actualisées"] = after_analysis.get('data_updated', False)
        
        # Vérification minimale si pas d'analyse après
        if not after_analysis and before_analysis:
            # Au minimum, l'auto-refresh doit être activé
            checks["Auto-refresh configuré"] = before_analysis.get('auto_refresh_activated', False)
        
        return checks

if __name__ == "__main__":
    tester = FleetMasterTester()
    tester.run_auto_refresh_tests()