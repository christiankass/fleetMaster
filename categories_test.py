#!/usr/bin/env python3
"""
Test rapide des endpoints de catégories pour vérifier les fonctionnalités CRUD
Contexte: Boutons "Modifier" et "Supprimer" ajoutés dans le modal "Voir toutes les catégories"
Tests: GET, POST, PUT, DELETE /api/categories avec authentification admin@facturapp.rdc/admin123
"""

import requests
import json
import sys
from datetime import datetime

class CategoriesAPITester:
    def __init__(self, base_url="https://garage-manager-12.preview.emergentagent.com"):
        self.base_url = base_url
        self.headers = {'Content-Type': 'application/json'}
        self.token = None
        self.test_results = []
        self.created_category_id = None
        self.tests_run = 0
        self.tests_passed = 0

    def log_test(self, test_name, success, details, response_data=None):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            
        result = {
            "test": test_name,
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat(),
            "response_data": response_data
        }
        self.test_results.append(result)
        
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}: {details}")
        
        if response_data and success and len(str(response_data)) < 300:
            print(f"   📊 Response: {response_data}")
        elif response_data and success:
            print(f"   📊 Response preview: {str(response_data)[:200]}...")
    
    def run_api_test(self, name, method, endpoint, expected_status=200, data=None):
        """Execute a single API test"""
        url = f"{self.base_url}{endpoint}"
        
        print(f"\n🔍 {name}")
        print(f"   {method} {endpoint}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=self.headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=self.headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=self.headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=self.headers, timeout=10)
            
            success = response.status_code == expected_status
            
            if success:
                try:
                    response_data = response.json()
                    self.log_test(name, True, f"Status {response.status_code} - Success", response_data)
                    return True, response_data
                except:
                    self.log_test(name, True, f"Status {response.status_code} - Success (non-JSON)", response.text)
                    return True, response.text
            else:
                self.log_test(name, False, f"Expected {expected_status}, got {response.status_code}: {response.text[:200]}")
                return False, None

        except Exception as e:
            self.log_test(name, False, f"Request failed: {str(e)}")
            return False, None

    def test_backend_health(self):
        """Test if backend is accessible"""
        try:
            url = f"{self.base_url}/api/health"
            response = requests.get(url, headers=self.headers, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                self.log_test(
                    "Backend Health Check", 
                    True, 
                    f"Backend accessible - Status: {data.get('status', 'unknown')}", 
                    data
                )
                return True
            else:
                self.log_test(
                    "Backend Health Check", 
                    False, 
                    f"Backend returned status {response.status_code}: {response.text[:100]}"
                )
                return False
                
        except Exception as e:
            self.log_test(
                "Backend Health Check", 
                False, 
                f"Backend inaccessible - Error: {str(e)}"
            )
            return False

    def authenticate_admin(self):
        """Authenticate as admin user"""
        print(f"\n🔐 Authentification avec admin@facturapp.rdc...")
        
        auth_data = {
            "email": "admin@facturapp.rdc",
            "password": "admin123"
        }
        
        try:
            url = f"{self.base_url}/api/auth/login"
            response = requests.post(url, json=auth_data, headers=self.headers, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                self.token = data.get('access_token')
                
                if self.token:
                    self.headers['Authorization'] = f'Bearer {self.token}'
                    user_info = data.get('user', {})
                    
                    self.log_test(
                        "Admin Authentication", 
                        True, 
                        f"Successfully authenticated as {user_info.get('nom', 'admin')} ({user_info.get('role', 'unknown')})"
                    )
                    return True
                else:
                    self.log_test("Admin Authentication", False, "No access token in response")
                    return False
            else:
                self.log_test("Admin Authentication", False, f"Authentication failed: {response.status_code} - {response.text[:100]}")
                return False
                
        except Exception as e:
            self.log_test("Admin Authentication", False, f"Authentication request failed: {str(e)}")
            return False
    
    def test_get_categories(self):
        """Test 1: GET /api/categories - Affichage des catégories"""
        success, data = self.run_api_test(
            "GET /api/categories - Récupération liste des catégories",
            "GET",
            "/api/categories"
        )
        
        if success and data:
            print(f"   📋 Nombre de catégories: {len(data)}")
            if len(data) > 0:
                print(f"   📋 Exemples de catégories:")
                for i, cat in enumerate(data[:3]):  # Afficher les 3 premières
                    print(f"      {i+1}. {cat.get('nom')} - {cat.get('description')}")
            return True, data
        return False, None

    def test_post_categories(self):
        """Test 2: POST /api/categories - Création d'une nouvelle catégorie"""
        timestamp = datetime.now().strftime('%H%M%S')
        
        new_category = {
            "nom": f"Test Catégorie {timestamp}",
            "description": f"Catégorie de test créée le {datetime.now().strftime('%d/%m/%Y à %H:%M:%S')}"
        }
        
        success, data = self.run_api_test(
            "POST /api/categories - Création nouvelle catégorie",
            "POST",
            "/api/categories",
            200,
            data=new_category
        )
        
        if success and data:
            self.created_category_id = data.get('id')
            print(f"   ✅ Catégorie créée avec ID: {self.created_category_id}")
            print(f"   📋 Nom: {data.get('nom')}")
            print(f"   📋 Description: {data.get('description')}")
            return True, data
        return False, None

    def test_put_categories(self):
        """Test 3: PUT /api/categories/{id} - Modification d'une catégorie"""
        if not self.created_category_id:
            self.log_test("PUT /api/categories/{id}", False, "Aucune catégorie créée pour le test de modification")
            return False, None
        
        updated_category = {
            "nom": f"Catégorie Modifiée {datetime.now().strftime('%H%M%S')}",
            "description": f"Description mise à jour le {datetime.now().strftime('%d/%m/%Y à %H:%M:%S')}"
        }
        
        success, data = self.run_api_test(
            f"PUT /api/categories/{self.created_category_id} - Modification catégorie",
            "PUT",
            f"/api/categories/{self.created_category_id}",
            200,
            data=updated_category
        )
        
        if success and data:
            print(f"   ✅ Catégorie modifiée avec succès")
            print(f"   📋 Nouveau nom: {data.get('nom')}")
            print(f"   📋 Nouvelle description: {data.get('description')}")
            return True, data
        return False, None

    def test_delete_categories(self):
        """Test 4: DELETE /api/categories/{id} - Suppression d'une catégorie"""
        if not self.created_category_id:
            self.log_test("DELETE /api/categories/{id}", False, "Aucune catégorie créée pour le test de suppression")
            return False, None
        
        success, data = self.run_api_test(
            f"DELETE /api/categories/{self.created_category_id} - Suppression catégorie",
            "DELETE",
            f"/api/categories/{self.created_category_id}",
            200
        )
        
        if success:
            print(f"   ✅ Catégorie supprimée avec succès")
            
            # Vérifier que la catégorie n'existe plus en récupérant la liste
            verify_success, verify_data = self.run_api_test(
                "Vérification suppression - GET /api/categories",
                "GET",
                "/api/categories",
                200
            )
            
            if verify_success and verify_data:
                # Chercher si la catégorie supprimée existe encore
                found = any(cat.get('id') == self.created_category_id for cat in verify_data if isinstance(cat, dict))
                if not found:
                    print(f"   ✅ Vérification: catégorie bien supprimée de la liste")
                    return True, data
                else:
                    print(f"   ⚠️ Vérification: la catégorie existe encore dans la liste après suppression")
                    return False, None
            else:
                print(f"   ⚠️ Impossible de vérifier la suppression")
                return success, data
        return False, None

    def test_data_consistency(self):
        """Test 5: Cohérence des données après opérations CRUD"""
        print(f"\n🔍 Test de cohérence des données")
        
        # Récupérer la liste avant
        success_before, data_before = self.run_api_test(
            "Cohérence - Liste avant création",
            "GET",
            "/api/categories",
            200
        )
        
        if not success_before:
            self.log_test("Data Consistency", False, "Impossible de récupérer la liste initiale")
            return False
        
        count_before = len(data_before) if data_before else 0
        print(f"   📊 Nombre de catégories avant: {count_before}")
        
        # Créer une catégorie temporaire
        temp_category = {
            "nom": f"Temp Cohérence {datetime.now().strftime('%H%M%S')}",
            "description": "Catégorie temporaire pour test de cohérence"
        }
        
        success_create, created_data = self.run_api_test(
            "Cohérence - Création temporaire",
            "POST",
            "/api/categories",
            200,
            data=temp_category
        )
        
        if not success_create:
            self.log_test("Data Consistency", False, "Impossible de créer catégorie temporaire")
            return False
        
        temp_id = created_data.get('id')
        
        # Récupérer la liste après création
        success_after, data_after = self.run_api_test(
            "Cohérence - Liste après création",
            "GET",
            "/api/categories",
            200
        )
        
        if not success_after:
            self.log_test("Data Consistency", False, "Impossible de récupérer la liste après création")
            return False
        
        count_after = len(data_after) if data_after else 0
        print(f"   📊 Nombre de catégories après création: {count_after}")
        
        if count_after == count_before + 1:
            print("   ✅ Cohérence création: compteur correct (+1)")
        else:
            self.log_test("Data Consistency", False, f"Incohérence création: attendu {count_before + 1}, reçu {count_after}")
            return False
        
        # Supprimer la catégorie temporaire
        success_delete, _ = self.run_api_test(
            "Cohérence - Suppression temporaire",
            "DELETE",
            f"/api/categories/{temp_id}",
            200
        )
        
        if not success_delete:
            self.log_test("Data Consistency", False, "Impossible de supprimer catégorie temporaire")
            return False
        
        # Récupérer la liste après suppression
        success_final, data_final = self.run_api_test(
            "Cohérence - Liste après suppression",
            "GET",
            "/api/categories",
            200
        )
        
        if not success_final:
            self.log_test("Data Consistency", False, "Impossible de récupérer la liste finale")
            return False
        
        count_final = len(data_final) if data_final else 0
        print(f"   📊 Nombre de catégories après suppression: {count_final}")
        
        if count_final == count_before:
            self.log_test("Data Consistency", True, "Cohérence maintenue: compteur correct (retour initial)")
            return True
        else:
            self.log_test("Data Consistency", False, f"Incohérence suppression: attendu {count_before}, reçu {count_final}")
            return False

    def run_comprehensive_test(self):
        """Run all categories CRUD tests"""
        print("=" * 80)
        print("🧪 TESTS RAPIDES DES ENDPOINTS DE CATÉGORIES")
        print("=" * 80)
        print("Contexte: Vérification des boutons Modifier/Supprimer dans modal 'Voir toutes les catégories'")
        print("Tests: GET, POST, PUT, DELETE /api/categories")
        print("Authentification: admin@facturapp.rdc/admin123")
        print("=" * 80)
        
        # Test 0: Backend Health
        print("\n📋 Test 0: Backend Accessibility")
        backend_ok = self.test_backend_health()
        
        if not backend_ok:
            print("\n❌ CRITICAL: Backend is not accessible. Cannot proceed with categories testing.")
            return self.generate_report()
        
        # Test 1: Authentication
        print("\n📋 Test 1: Admin Authentication")
        auth_ok = self.authenticate_admin()
        
        if not auth_ok:
            print("\n❌ CRITICAL: Authentication failed. Cannot proceed with authenticated tests.")
            return self.generate_report()
        
        # Test 2: GET /api/categories
        print(f"\n{'='*50}")
        print("📋 Test 2: GET /api/categories (AFFICHAGE)")
        print(f"{'='*50}")
        success_get, categories_data = self.test_get_categories()
        
        # Test 3: POST /api/categories
        print(f"\n{'='*50}")
        print("📋 Test 3: POST /api/categories (CRÉATION)")
        print(f"{'='*50}")
        success_post, _ = self.test_post_categories()
        
        # Test 4: PUT /api/categories/{id}
        print(f"\n{'='*50}")
        print("📋 Test 4: PUT /api/categories/{id} (MODIFICATION)")
        print(f"{'='*50}")
        success_put, _ = self.test_put_categories()
        
        # Test 5: DELETE /api/categories/{id}
        print(f"\n{'='*50}")
        print("📋 Test 5: DELETE /api/categories/{id} (SUPPRESSION)")
        print(f"{'='*50}")
        success_delete, _ = self.test_delete_categories()
        
        # Test 6: Data consistency
        print(f"\n{'='*50}")
        print("📋 Test 6: COHÉRENCE DES DONNÉES")
        print(f"{'='*50}")
        success_consistency = self.test_data_consistency()
        
        return self.generate_report()
    
    def generate_report(self):
        """Generate comprehensive test report"""
        print("\n" + "=" * 80)
        print("📊 RÉSUMÉ DES TESTS DES ENDPOINTS DE CATÉGORIES")
        print("=" * 80)
        
        total_tests = self.tests_run
        passed_tests = self.tests_passed
        failed_tests = total_tests - passed_tests
        
        print(f"📈 Statistiques: {passed_tests}/{total_tests} tests réussis ({(passed_tests/total_tests*100):.1f}%)")
        
        # Categorize results by CRUD operations
        crud_results = {
            "GET": [],
            "POST": [],
            "PUT": [],
            "DELETE": [],
            "AUTH": [],
            "OTHER": []
        }
        
        for result in self.test_results:
            test_name = result['test']
            if 'GET' in test_name and 'categories' in test_name:
                crud_results["GET"].append(result)
            elif 'POST' in test_name and 'categories' in test_name:
                crud_results["POST"].append(result)
            elif 'PUT' in test_name and 'categories' in test_name:
                crud_results["PUT"].append(result)
            elif 'DELETE' in test_name and 'categories' in test_name:
                crud_results["DELETE"].append(result)
            elif 'Authentication' in test_name:
                crud_results["AUTH"].append(result)
            else:
                crud_results["OTHER"].append(result)
        
        # Report CRUD operations status
        print(f"\n🎯 RÉSULTATS PAR OPÉRATION CRUD:")
        
        crud_operations = [
            ("GET /api/categories (Affichage)", "GET"),
            ("POST /api/categories (Création)", "POST"), 
            ("PUT /api/categories/{id} (Modification)", "PUT"),
            ("DELETE /api/categories/{id} (Suppression)", "DELETE")
        ]
        
        all_crud_working = True
        
        for operation_name, operation_key in crud_operations:
            results = crud_results[operation_key]
            if results:
                success = any(r['success'] for r in results)
                status = "✅ FONCTIONNEL" if success else "❌ DÉFAILLANT"
                print(f"   {status} - {operation_name}")
                if not success:
                    all_crud_working = False
                    # Show error details
                    for result in results:
                        if not result['success']:
                            print(f"      ❌ {result['details']}")
            else:
                print(f"   ⚠️ NON TESTÉ - {operation_name}")
                all_crud_working = False
        
        # Authentication status
        auth_results = crud_results["AUTH"]
        auth_working = any(r['success'] for r in auth_results) if auth_results else False
        auth_status = "✅ FONCTIONNELLE" if auth_working else "❌ DÉFAILLANTE"
        print(f"   {auth_status} - Authentification admin@facturapp.rdc/admin123")
        
        # Other tests
        other_results = crud_results["OTHER"]
        if other_results:
            print(f"\n🔍 AUTRES TESTS:")
            for result in other_results:
                status = "✅" if result['success'] else "❌"
                print(f"   {status} {result['test']}: {result['details']}")
        
        # Final conclusion
        print(f"\n🎯 CONCLUSION FINALE:")
        
        if all_crud_working and auth_working:
            print(f"🎉 TOUS LES ENDPOINTS CRUD FONCTIONNENT CORRECTEMENT!")
            print(f"✅ GET /api/categories: Affichage des catégories ✓")
            print(f"✅ POST /api/categories: Création de nouvelles catégories ✓")
            print(f"✅ PUT /api/categories/{{id}}: Modification des catégories ✓")
            print(f"✅ DELETE /api/categories/{{id}}: Suppression des catégories ✓")
            print(f"✅ Authentification admin@facturapp.rdc/admin123 ✓")
            print(f"\n🎯 Les boutons 'Modifier' et 'Supprimer' du modal peuvent fonctionner normalement!")
            
        elif auth_working and any(crud_results[op] and any(r['success'] for r in crud_results[op]) for op in ["GET", "POST", "PUT", "DELETE"]):
            print(f"⚠️ FONCTIONNALITÉ PARTIELLE:")
            print(f"✅ Authentification fonctionne")
            
            working_ops = []
            failing_ops = []
            
            for operation_name, operation_key in crud_operations:
                results = crud_results[operation_key]
                if results and any(r['success'] for r in results):
                    working_ops.append(operation_name)
                else:
                    failing_ops.append(operation_name)
            
            if working_ops:
                print(f"✅ Opérations fonctionnelles: {', '.join(working_ops)}")
            if failing_ops:
                print(f"❌ Opérations défaillantes: {', '.join(failing_ops)}")
                
        else:
            print(f"❌ PROBLÈMES CRITIQUES DÉTECTÉS:")
            if not auth_working:
                print(f"❌ Authentification échouée - Impossible de tester les endpoints")
            if not any(crud_results[op] and any(r['success'] for r in crud_results[op]) for op in ["GET", "POST", "PUT", "DELETE"]):
                print(f"❌ Aucun endpoint CRUD fonctionnel")
        
        print("=" * 80)
        
        return {
            "total_tests": total_tests,
            "passed_tests": passed_tests,
            "failed_tests": failed_tests,
            "success_rate": passed_tests/total_tests*100 if total_tests > 0 else 0,
            "all_crud_working": all_crud_working,
            "auth_working": auth_working,
            "test_results": self.test_results
        }

def main():
    """Main test execution"""
    print("🚀 Starting Categories CRUD API Testing...")
    
    tester = CategoriesAPITester()
    report = tester.run_comprehensive_test()
    
    # Exit with appropriate code
    if report['auth_working'] and report['all_crud_working']:
        print(f"\n🎉 TESTS TERMINÉS AVEC SUCCÈS - Tous les endpoints CRUD fonctionnent!")
        sys.exit(0)  # Success
    elif report['auth_working']:
        print(f"\n⚠️ TESTS TERMINÉS AVEC PROBLÈMES PARTIELS - Certains endpoints ne fonctionnent pas")
        sys.exit(1)  # Partial failure
    else:
        print(f"\n❌ TESTS TERMINÉS AVEC ÉCHECS CRITIQUES - Authentification ou backend inaccessible")
        sys.exit(2)  # Critical failure

if __name__ == "__main__":
    main()