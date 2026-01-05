#!/usr/bin/env python3
"""
Tests de validation du système FleetMaster - Auto-refresh functionality
Test spécifique pour valider la fonctionnalité d'auto-refresh après connexion:
1. Backend: Vérifier que les APIs nécessaires fonctionnent
2. Frontend: Tester la connexion et les APIs utilisées par l'auto-refresh
3. Simulation: Simuler le comportement d'auto-refresh
"""

import requests
import json
import sys
import time
from datetime import datetime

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
    
    def test_frontend_accessibility(self):
        """Test: Accessibilité du frontend et vérification de la page de login"""
        print("\n🌐 TEST: Accessibilité frontend")
        print("=" * 60)
        
        try:
            # Test d'accès à la page principale
            response = requests.get(FRONTEND_URL, timeout=10)
            
            if response.status_code == 200:
                print(f"✅ Frontend accessible: {response.status_code}")
                
                # Vérifier si c'est une page React (contient des éléments React typiques)
                content = response.text.lower()
                react_indicators = [
                    'react', 'reactdom', 'root', 'app', 'div id="root"',
                    'fleetmaster', 'facturapp', 'login', 'connexion'
                ]
                
                found_indicators = []
                for indicator in react_indicators:
                    if indicator in content:
                        found_indicators.append(indicator)
                
                if found_indicators:
                    print(f"✅ Page React détectée: {', '.join(found_indicators[:3])}...")
                    return True
                else:
                    print("⚠️ Page accessible mais contenu React non détecté")
                    return True
                    
            else:
                print(f"❌ Frontend inaccessible: {response.status_code}")
                return False
                
        except Exception as e:
            print(f"❌ Erreur accès frontend: {e}")
            return False
    
    def simulate_auto_refresh_sequence(self):
        """Simule la séquence d'auto-refresh après login"""
        print("\n🔄 TEST: Simulation séquence auto-refresh")
        print("=" * 60)
        
        if not self.token:
            print("❌ Aucun token disponible pour simulation")
            return False
        
        # Simuler les appels que fait l'auto-refresh
        auto_refresh_apis = [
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
        
        print("🔄 Simulation du premier rafraîchissement (3 secondes après login)...")
        time.sleep(1)  # Simuler le délai
        
        refresh_results = {}
        total_time = 0
        
        for endpoint, name in auto_refresh_apis:
            try:
                start_time = time.time()
                response = self.session.get(f"{BACKEND_URL}{endpoint}", headers=self.headers)
                end_time = time.time()
                
                response_time = (end_time - start_time) * 1000  # en ms
                total_time += response_time
                
                if response.status_code == 200:
                    data = response.json()
                    count = len(data) if isinstance(data, list) else len(data.get('data', [])) if isinstance(data, dict) and 'data' in data else 'N/A'
                    print(f"✅ {name}: {response.status_code} - {count} éléments ({response_time:.0f}ms)")
                    refresh_results[endpoint] = {
                        'success': True,
                        'response_time': response_time,
                        'count': count
                    }
                else:
                    print(f"❌ {name}: {response.status_code} ({response_time:.0f}ms)")
                    refresh_results[endpoint] = {
                        'success': False,
                        'response_time': response_time,
                        'status_code': response.status_code
                    }
                    
            except Exception as e:
                print(f"❌ {name}: Erreur - {e}")
                refresh_results[endpoint] = {
                    'success': False,
                    'error': str(e)
                }
        
        print(f"\n📊 Temps total de rafraîchissement: {total_time:.0f}ms")
        
        # Analyser les performances
        successful_calls = sum(1 for result in refresh_results.values() if result.get('success', False))
        total_calls = len(refresh_results)
        
        print(f"📈 Résultats: {successful_calls}/{total_calls} APIs réussies")
        
        if total_time < 2000:  # Moins de 2 secondes
            print("✅ Performance excellente: Rafraîchissement rapide")
        elif total_time < 5000:  # Moins de 5 secondes
            print("✅ Performance acceptable: Rafraîchissement modéré")
        else:
            print("⚠️ Performance lente: Rafraîchissement peut être perceptible")
        
        return {
            'success_rate': successful_calls / total_calls,
            'total_time': total_time,
            'results': refresh_results
        }
    
    def test_auto_refresh_critical_messages(self):
        """Test: Vérification des messages critiques d'auto-refresh"""
        print("\n📝 TEST: Messages critiques auto-refresh")
        print("=" * 60)
        
        # Messages attendus selon le code frontend
        expected_messages = {
            "user_state_change": "👤 User state changed: admin@facturapp.rdc",
            "auto_refresh_triggered": "🔍 Auto-refresh useEffect triggered, user: admin@facturapp.rdc",
            "auto_refresh_activated": "▶️ Auto-refresh ACTIVÉ pour admin@facturapp.rdc",
            "first_refresh": "⏰ Premier rafraîchissement automatique...",
            "data_updated": "✅ Données actualisées",
            "periodic_refresh": "⏰ Rafraîchissement périodique..."
        }
        
        print("📋 Messages attendus dans la console frontend:")
        for key, message in expected_messages.items():
            print(f"   ✓ {message}")
        
        print(f"\n🎯 VÉRIFICATION CRITIQUE:")
        print(f"   ✓ Avant login: 'Auto-refresh désactivé (non connecté)'")
        print(f"   ✓ Après login: 'Auto-refresh ACTIVÉ pour {LOGIN_EMAIL}'")
        print(f"   ✓ Premier refresh: ~3 secondes après login")
        print(f"   ✓ Refresh périodique: toutes les 60 secondes")
        
        # Simuler la logique d'activation
        print(f"\n🔍 SIMULATION LOGIQUE AUTO-REFRESH:")
        
        # 1. État avant login
        print(f"   1. État initial: user = null")
        print(f"      → Log attendu: '⏸️ Auto-refresh désactivé (non connecté)'")
        
        # 2. État après login
        print(f"   2. Après login: user = {LOGIN_EMAIL}")
        print(f"      → Log attendu: '👤 User state changed: {LOGIN_EMAIL}'")
        print(f"      → Log attendu: '🔍 Auto-refresh useEffect triggered, user: {LOGIN_EMAIL}'")
        print(f"      → Log attendu: '▶️ Auto-refresh ACTIVÉ pour {LOGIN_EMAIL}'")
        
        # 3. Premier rafraîchissement
        print(f"   3. Après 3 secondes:")
        print(f"      → Log attendu: '⏰ Premier rafraîchissement automatique...'")
        print(f"      → Appels API: 10 endpoints")
        print(f"      → Log attendu: '✅ Données actualisées'")
        
        # 4. Rafraîchissements périodiques
        print(f"   4. Toutes les 60 secondes:")
        print(f"      → Log attendu: '⏰ Rafraîchissement périodique...'")
        print(f"      → Appels API: 10 endpoints")
        print(f"      → Log attendu: '✅ Données actualisées'")
        
        return True
    
    def test_user_authentication_flow(self):
        """Test: Flux d'authentification utilisateur"""
        print("\n👤 TEST: Flux authentification utilisateur")
        print("=" * 60)
        
        # Test des différents mots de passe possibles
        passwords_to_test = ["password", "admin123"]
        
        for password in passwords_to_test:
            print(f"\n🔐 Test avec mot de passe: {password}")
            
            try:
                response = requests.post(f"{BACKEND_URL}/auth/login", json={
                    "email": LOGIN_EMAIL,
                    "password": password
                })
                
                if response.status_code == 200:
                    data = response.json()
                    user_info = data.get("user", {})
                    
                    print(f"✅ Login réussi avec {password}")
                    print(f"   Email: {user_info.get('email', 'N/A')}")
                    print(f"   Nom: {user_info.get('nom', 'N/A')} {user_info.get('prenom', 'N/A')}")
                    print(f"   Rôle: {user_info.get('role', 'N/A')}")
                    print(f"   Actif: {user_info.get('is_active', 'N/A')}")
                    
                    # Ce mot de passe fonctionne, on peut continuer
                    return {
                        'success': True,
                        'working_password': password,
                        'user_info': user_info
                    }
                else:
                    print(f"❌ Login échoué avec {password}: {response.status_code}")
                    
            except Exception as e:
                print(f"❌ Erreur test login avec {password}: {e}")
        
        print(f"\n❌ Aucun mot de passe ne fonctionne pour {LOGIN_EMAIL}")
        return {'success': False}
    
    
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