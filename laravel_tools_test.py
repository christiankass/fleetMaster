#!/usr/bin/env python3
"""
Test complet du backend Laravel pour FacturApp - Gestion d'outils
Basé sur les spécifications du test_result.md

Tests prioritaires selon la demande:
1. Authentification Laravel (priorité critique)
2. Entrepôts (/api/entrepots)
3. Outils (/api/outils)
4. Affectations (/api/affectations)
5. Rapports (/api/rapports)
"""

import requests
import json
import sys
from datetime import datetime
import uuid

class FacturAppLaravelTester:
    def __init__(self):
        # URL du backend depuis le fichier .env du frontend
        self.base_url = "https://garage-manager-12.preview.emergentagent.com"
        self.api_url = f"{self.base_url}/api"
        
        # Utilisateurs de test selon les spécifications
        self.test_users = {
            "admin": {"email": "admin@facturapp.com", "password": "password123"},
            "manager": {"email": "manager@facturapp.com", "password": "password123"},
            "technicien": {"email": "technicien@facturapp.com", "password": "password123"}
        }
        
        self.tokens = {}
        self.test_results = []
        self.critical_issues = []
        self.minor_issues = []
        
    def log_result(self, test_name, success, message, is_critical=False):
        """Enregistre le résultat d'un test"""
        result = {
            "test": test_name,
            "success": success,
            "message": message,
            "timestamp": datetime.now().isoformat(),
            "critical": is_critical
        }
        self.test_results.append(result)
        
        if not success:
            if is_critical:
                self.critical_issues.append(f"❌ CRITIQUE: {test_name} - {message}")
            else:
                self.minor_issues.append(f"⚠️ MINEUR: {test_name} - {message}")
        
        status = "✅" if success else ("❌" if is_critical else "⚠️")
        print(f"{status} {test_name}: {message}")
    
    def test_backend_health(self):
        """Test de santé du backend Laravel"""
        try:
            response = requests.get(f"{self.api_url}/test", timeout=10)
            if response.status_code == 200:
                data = response.json()
                if "Laravel" in data.get("framework", ""):
                    self.log_result("Backend Health", True, f"Laravel backend accessible - {data.get('framework')} sur {data.get('database')}")
                    return True
                else:
                    self.log_result("Backend Health", False, f"Backend non-Laravel détecté: {data}", True)
                    return False
            else:
                self.log_result("Backend Health", False, f"Backend inaccessible - HTTP {response.status_code}", True)
                return False
        except Exception as e:
            self.log_result("Backend Health", False, f"Erreur de connexion backend: {str(e)}", True)
            return False
    
    def test_authentication(self):
        """Test d'authentification JWT pour tous les rôles"""
        auth_success = True
        
        for role, credentials in self.test_users.items():
            try:
                # Test de login
                login_data = {
                    "email": credentials["email"],
                    "password": credentials["password"]
                }
                
                response = requests.post(f"{self.api_url}/auth/login", json=login_data, timeout=10)
                
                if response.status_code == 200:
                    data = response.json()
                    if "access_token" in data:
                        self.tokens[role] = data["access_token"]
                        user_info = data.get("user", {})
                        self.log_result(f"Auth Login {role.title()}", True, 
                                      f"Connexion réussie - Token JWT obtenu, rôle: {user_info.get('role', 'N/A')}")
                        
                        # Test du endpoint /me
                        headers = {"Authorization": f"Bearer {self.tokens[role]}"}
                        me_response = requests.get(f"{self.api_url}/auth/me", headers=headers, timeout=10)
                        
                        if me_response.status_code == 200:
                            me_data = me_response.json()
                            self.log_result(f"Auth Me {role.title()}", True, 
                                          f"Endpoint /me fonctionnel - Email: {me_data.get('email')}")
                        else:
                            self.log_result(f"Auth Me {role.title()}", False, 
                                          f"Endpoint /me échoué - HTTP {me_response.status_code}", True)
                            auth_success = False
                    else:
                        self.log_result(f"Auth Login {role.title()}", False, 
                                      f"Token manquant dans la réponse: {data}", True)
                        auth_success = False
                else:
                    self.log_result(f"Auth Login {role.title()}", False, 
                                  f"Échec connexion - HTTP {response.status_code}: {response.text}", True)
                    auth_success = False
                    
            except Exception as e:
                self.log_result(f"Auth Login {role.title()}", False, f"Erreur: {str(e)}", True)
                auth_success = False
        
        return auth_success
    
    def test_entrepots_crud(self):
        """Test CRUD complet des entrepôts"""
        if "admin" not in self.tokens:
            self.log_result("Entrepôts CRUD", False, "Token admin manquant", True)
            return False
        
        headers = {"Authorization": f"Bearer {self.tokens['admin']}"}
        entrepot_success = True
        
        try:
            # Test GET /api/entrepots (liste)
            response = requests.get(f"{self.api_url}/entrepots", headers=headers, timeout=10)
            if response.status_code == 200:
                entrepots = response.json()
                self.log_result("Entrepôts Liste", True, f"{len(entrepots)} entrepôts trouvés")
            else:
                self.log_result("Entrepôts Liste", False, f"Échec liste - HTTP {response.status_code}", True)
                entrepot_success = False
            
            # Test POST /api/entrepots (création)
            nouveau_entrepot = {
                "nom": f"Entrepôt Test {uuid.uuid4().hex[:6]}",
                "description": "Entrepôt créé par les tests automatisés",
                "adresse": "123 Rue de Test, Kinshasa",
                "responsable": "Jean Dupont",
                "capacite_max": 1000,
                "statut": "actif"
            }
            
            response = requests.post(f"{self.api_url}/entrepots", json=nouveau_entrepot, headers=headers, timeout=10)
            if response.status_code in [200, 201]:
                entrepot_data = response.json()
                entrepot_id = entrepot_data.get("id") or entrepot_data.get("uuid")
                self.log_result("Entrepôts Création", True, f"Entrepôt créé avec ID: {entrepot_id}")
                
                if entrepot_id:
                    # Test GET /api/entrepots/{id} (détail)
                    response = requests.get(f"{self.api_url}/entrepots/{entrepot_id}", headers=headers, timeout=10)
                    if response.status_code == 200:
                        self.log_result("Entrepôts Détail", True, "Récupération détail réussie")
                    else:
                        self.log_result("Entrepôts Détail", False, f"Échec détail - HTTP {response.status_code}")
                    
                    # Test PUT /api/entrepots/{id} (modification)
                    update_data = {"description": "Description mise à jour par test"}
                    response = requests.put(f"{self.api_url}/entrepots/{entrepot_id}", json=update_data, headers=headers, timeout=10)
                    if response.status_code == 200:
                        self.log_result("Entrepôts Modification", True, "Modification réussie")
                    else:
                        self.log_result("Entrepôts Modification", False, f"Échec modification - HTTP {response.status_code}")
                    
                    # Test DELETE /api/entrepots/{id} (suppression)
                    response = requests.delete(f"{self.api_url}/entrepots/{entrepot_id}", headers=headers, timeout=10)
                    if response.status_code in [200, 204]:
                        self.log_result("Entrepôts Suppression", True, "Suppression réussie")
                    else:
                        self.log_result("Entrepôts Suppression", False, f"Échec suppression - HTTP {response.status_code}")
            else:
                self.log_result("Entrepôts Création", False, f"Échec création - HTTP {response.status_code}: {response.text}", True)
                entrepot_success = False
                
        except Exception as e:
            self.log_result("Entrepôts CRUD", False, f"Erreur: {str(e)}", True)
            entrepot_success = False
        
        return entrepot_success
    
    def test_outils_crud(self):
        """Test CRUD complet des outils"""
        if "admin" not in self.tokens:
            self.log_result("Outils CRUD", False, "Token admin manquant", True)
            return False
        
        headers = {"Authorization": f"Bearer {self.tokens['admin']}"}
        outils_success = True
        
        try:
            # Test GET /api/outils (liste avec filtres)
            response = requests.get(f"{self.api_url}/outils", headers=headers, timeout=10)
            if response.status_code == 200:
                outils = response.json()
                self.log_result("Outils Liste", True, f"{len(outils)} outils trouvés")
            else:
                self.log_result("Outils Liste", False, f"Échec liste - HTTP {response.status_code}", True)
                outils_success = False
            
            # Test POST /api/outils (création)
            nouvel_outil = {
                "nom": f"Outil Test {uuid.uuid4().hex[:6]}",
                "description": "Outil créé par les tests automatisés",
                "reference": f"REF-{uuid.uuid4().hex[:8].upper()}",
                "quantite_stock": 10,
                "prix_unitaire_usd": 25.50,
                "fournisseur": "Fournisseur Test",
                "etat": "neuf",
                "localisation": "Zone A-1"
            }
            
            response = requests.post(f"{self.api_url}/outils", json=nouvel_outil, headers=headers, timeout=10)
            if response.status_code in [200, 201]:
                outil_data = response.json()
                outil_id = outil_data.get("id") or outil_data.get("uuid")
                self.log_result("Outils Création", True, f"Outil créé avec ID: {outil_id}")
                
                if outil_id:
                    # Test GET /api/outils/{id} (détail)
                    response = requests.get(f"{self.api_url}/outils/{outil_id}", headers=headers, timeout=10)
                    if response.status_code == 200:
                        self.log_result("Outils Détail", True, "Récupération détail réussie")
                    else:
                        self.log_result("Outils Détail", False, f"Échec détail - HTTP {response.status_code}")
                    
                    # Test POST /api/outils/{id}/approvisionner (approvisionnement)
                    appro_data = {
                        "quantite_ajoutee": 5,
                        "prix_unitaire_usd": 25.50,
                        "fournisseur": "Fournisseur Test",
                        "notes": "Approvisionnement test"
                    }
                    response = requests.post(f"{self.api_url}/outils/{outil_id}/approvisionner", json=appro_data, headers=headers, timeout=10)
                    if response.status_code == 200:
                        self.log_result("Outils Approvisionnement", True, "Approvisionnement réussi")
                    else:
                        self.log_result("Outils Approvisionnement", False, f"Échec approvisionnement - HTTP {response.status_code}")
                    
                    # Test GET /api/outils/{id}/mouvements (historique)
                    response = requests.get(f"{self.api_url}/outils/{outil_id}/mouvements", headers=headers, timeout=10)
                    if response.status_code == 200:
                        mouvements = response.json()
                        self.log_result("Outils Historique", True, f"{len(mouvements)} mouvements trouvés")
                    else:
                        self.log_result("Outils Historique", False, f"Échec historique - HTTP {response.status_code}")
                    
                    # Test DELETE /api/outils/{id} (suppression)
                    response = requests.delete(f"{self.api_url}/outils/{outil_id}", headers=headers, timeout=10)
                    if response.status_code in [200, 204]:
                        self.log_result("Outils Suppression", True, "Suppression réussie")
                    else:
                        self.log_result("Outils Suppression", False, f"Échec suppression - HTTP {response.status_code}")
            else:
                self.log_result("Outils Création", False, f"Échec création - HTTP {response.status_code}: {response.text}", True)
                outils_success = False
            
            # Test GET /api/outils/stats (statistiques)
            response = requests.get(f"{self.api_url}/outils/stats", headers=headers, timeout=10)
            if response.status_code == 200:
                stats = response.json()
                self.log_result("Outils Statistiques", True, f"Statistiques récupérées: {stats}")
            else:
                self.log_result("Outils Statistiques", False, f"Échec stats - HTTP {response.status_code}")
                
        except Exception as e:
            self.log_result("Outils CRUD", False, f"Erreur: {str(e)}", True)
            outils_success = False
        
        return outils_success
    
    def test_affectations(self):
        """Test des affectations d'outils"""
        if "admin" not in self.tokens:
            self.log_result("Affectations", False, "Token admin manquant", True)
            return False
        
        headers = {"Authorization": f"Bearer {self.tokens['admin']}"}
        affectations_success = True
        
        try:
            # Test GET /api/affectations (liste avec filtres par rôle)
            response = requests.get(f"{self.api_url}/affectations", headers=headers, timeout=10)
            if response.status_code == 200:
                affectations = response.json()
                self.log_result("Affectations Liste", True, f"{len(affectations)} affectations trouvées")
            else:
                self.log_result("Affectations Liste", False, f"Échec liste - HTTP {response.status_code}", True)
                affectations_success = False
            
            # Test GET /api/affectations/stats (statistiques)
            response = requests.get(f"{self.api_url}/affectations/stats", headers=headers, timeout=10)
            if response.status_code == 200:
                stats = response.json()
                self.log_result("Affectations Stats", True, f"Statistiques récupérées")
            else:
                self.log_result("Affectations Stats", False, f"Échec stats - HTTP {response.status_code}")
            
            # Test GET /api/affectations/techniciens (liste des techniciens)
            response = requests.get(f"{self.api_url}/affectations/techniciens", headers=headers, timeout=10)
            if response.status_code == 200:
                techniciens = response.json()
                self.log_result("Affectations Techniciens", True, f"{len(techniciens)} techniciens trouvés")
            else:
                self.log_result("Affectations Techniciens", False, f"Échec techniciens - HTTP {response.status_code}")
                
        except Exception as e:
            self.log_result("Affectations", False, f"Erreur: {str(e)}", True)
            affectations_success = False
        
        return affectations_success
    
    def test_rapports(self):
        """Test des rapports avancés"""
        if "admin" not in self.tokens:
            self.log_result("Rapports", False, "Token admin manquant", True)
            return False
        
        headers = {"Authorization": f"Bearer {self.tokens['admin']}"}
        rapports_success = True
        
        try:
            # Test GET /api/rapports/mouvements (avec filtres date/entrepôt/type)
            response = requests.get(f"{self.api_url}/rapports/mouvements", headers=headers, timeout=10)
            if response.status_code == 200:
                mouvements = response.json()
                self.log_result("Rapports Mouvements", True, f"Rapport mouvements généré")
            else:
                self.log_result("Rapports Mouvements", False, f"Échec mouvements - HTTP {response.status_code}", True)
                rapports_success = False
            
            # Test GET /api/rapports/stock-par-entrepot
            response = requests.get(f"{self.api_url}/rapports/stock-par-entrepot", headers=headers, timeout=10)
            if response.status_code == 200:
                stock_rapport = response.json()
                self.log_result("Rapports Stock Entrepôt", True, f"Rapport stock par entrepôt généré")
            else:
                self.log_result("Rapports Stock Entrepôt", False, f"Échec stock entrepôt - HTTP {response.status_code}", True)
                rapports_success = False
            
            # Test GET /api/rapports/dashboard
            response = requests.get(f"{self.api_url}/rapports/dashboard", headers=headers, timeout=10)
            if response.status_code == 200:
                dashboard = response.json()
                self.log_result("Rapports Dashboard", True, f"Dashboard généré")
            else:
                self.log_result("Rapports Dashboard", False, f"Échec dashboard - HTTP {response.status_code}", True)
                rapports_success = False
            
            # Test POST /api/rapports/export
            export_data = {"type": "mouvements", "format": "json"}
            response = requests.post(f"{self.api_url}/rapports/export", json=export_data, headers=headers, timeout=10)
            if response.status_code == 200:
                self.log_result("Rapports Export", True, f"Export réussi")
            else:
                self.log_result("Rapports Export", False, f"Échec export - HTTP {response.status_code}")
                
        except Exception as e:
            self.log_result("Rapports", False, f"Erreur: {str(e)}", True)
            rapports_success = False
        
        return rapports_success
    
    def test_permissions_roles(self):
        """Test des permissions par rôle"""
        permissions_success = True
        
        # Test avec technicien - doit voir seulement ses affectations
        if "technicien" in self.tokens:
            headers = {"Authorization": f"Bearer {self.tokens['technicien']}"}
            
            # Technicien doit pouvoir voir ses affectations
            response = requests.get(f"{self.api_url}/affectations", headers=headers, timeout=10)
            if response.status_code == 200:
                self.log_result("Permissions Technicien Affectations", True, "Technicien peut voir ses affectations")
            else:
                self.log_result("Permissions Technicien Affectations", False, f"Technicien ne peut pas voir affectations - HTTP {response.status_code}")
            
            # Technicien ne doit pas pouvoir créer d'entrepôts
            nouveau_entrepot = {"nom": "Test Technicien", "adresse": "Test"}
            response = requests.post(f"{self.api_url}/entrepots", json=nouveau_entrepot, headers=headers, timeout=10)
            if response.status_code == 403:
                self.log_result("Permissions Technicien Entrepôts", True, "Technicien correctement bloqué pour création entrepôts")
            else:
                self.log_result("Permissions Technicien Entrepôts", False, f"Technicien peut créer entrepôts - HTTP {response.status_code}")
                permissions_success = False
        
        return permissions_success
    
    def run_comprehensive_tests(self):
        """Exécute tous les tests de manière séquentielle"""
        print("🚀 DÉBUT DES TESTS BACKEND LARAVEL FACTURAPP - GESTION D'OUTILS")
        print("=" * 80)
        
        # Test 1: Santé du backend (critique)
        backend_healthy = self.test_backend_health()
        if not backend_healthy:
            print("\n❌ ARRÊT DES TESTS - Backend Laravel inaccessible")
            return self.generate_report()
        
        # Test 2: Authentification (critique)
        auth_success = self.test_authentication()
        if not auth_success:
            print("\n❌ ARRÊT DES TESTS - Authentification échouée")
            return self.generate_report()
        
        # Test 3: CRUD Entrepôts
        print("\n📦 TESTS ENTREPÔTS")
        print("-" * 40)
        self.test_entrepots_crud()
        
        # Test 4: CRUD Outils
        print("\n🔧 TESTS OUTILS")
        print("-" * 40)
        self.test_outils_crud()
        
        # Test 5: Affectations
        print("\n👨‍🔧 TESTS AFFECTATIONS")
        print("-" * 40)
        self.test_affectations()
        
        # Test 6: Rapports
        print("\n📊 TESTS RAPPORTS")
        print("-" * 40)
        self.test_rapports()
        
        # Test 7: Permissions par rôle
        print("\n🔐 TESTS PERMISSIONS")
        print("-" * 40)
        self.test_permissions_roles()
        
        return self.generate_report()
    
    def generate_report(self):
        """Génère le rapport final des tests"""
        total_tests = len(self.test_results)
        successful_tests = len([r for r in self.test_results if r["success"]])
        success_rate = (successful_tests / total_tests * 100) if total_tests > 0 else 0
        
        print("\n" + "=" * 80)
        print("📋 RAPPORT FINAL DES TESTS")
        print("=" * 80)
        print(f"📊 STATISTIQUES:")
        print(f"   • Total des tests: {total_tests}")
        print(f"   • Tests réussis: {successful_tests}")
        print(f"   • Tests échoués: {total_tests - successful_tests}")
        print(f"   • Taux de réussite: {success_rate:.1f}%")
        
        if self.critical_issues:
            print(f"\n🚨 PROBLÈMES CRITIQUES ({len(self.critical_issues)}):")
            for issue in self.critical_issues:
                print(f"   {issue}")
        
        if self.minor_issues:
            print(f"\n⚠️ PROBLÈMES MINEURS ({len(self.minor_issues)}):")
            for issue in self.minor_issues:
                print(f"   {issue}")
        
        if not self.critical_issues and not self.minor_issues:
            print("\n🎉 TOUS LES TESTS SONT PASSÉS AVEC SUCCÈS!")
        
        # Déterminer le statut global
        if len(self.critical_issues) == 0:
            if success_rate >= 90:
                status = "EXCELLENT"
            elif success_rate >= 75:
                status = "BON"
            else:
                status = "ACCEPTABLE"
        else:
            status = "CRITIQUE"
        
        print(f"\n🎯 STATUT GLOBAL: {status}")
        print("=" * 80)
        
        return {
            "status": status,
            "success_rate": success_rate,
            "total_tests": total_tests,
            "successful_tests": successful_tests,
            "critical_issues": len(self.critical_issues),
            "minor_issues": len(self.minor_issues),
            "backend_accessible": len([r for r in self.test_results if r["test"] == "Backend Health" and r["success"]]) > 0
        }

def main():
    """Fonction principale"""
    tester = FacturAppLaravelTester()
    report = tester.run_comprehensive_tests()
    
    # Code de sortie basé sur le statut
    if report["status"] == "CRITIQUE":
        sys.exit(1)
    elif report["critical_issues"] > 0:
        sys.exit(2)
    else:
        sys.exit(0)

if __name__ == "__main__":
    main()