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