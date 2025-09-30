#!/usr/bin/env python3
"""
Test spécifique pour diagnostiquer le problème de suppression de catégorie
Signalé par l'utilisateur: "y'a erreur lors de la suppression de categorie"

Tests à effectuer:
1. DELETE /api/categories/{id} avec différents types d'IDs
2. Vérifier la structure de réponse de l'endpoint DELETE
3. Tester GET /api/categories après suppression
4. Scénario de test complet: créer → supprimer → vérifier
"""

import requests
import json
import sys
from datetime import datetime

class CategoriesDeletionTester:
    def __init__(self, base_url="https://garage-manager-12.preview.emergentagent.com"):
        self.base_url = base_url
        self.headers = {'Content-Type': 'application/json'}
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        
    def log(self, message, level="INFO"):
        """Log avec timestamp"""
        timestamp = datetime.now().strftime("%H:%M:%S")
        print(f"[{timestamp}] {level}: {message}")
        
    def authenticate(self, email="admin@facturapp.rdc", password="admin123"):
        """Authentification pour les tests"""
        self.log("🔐 Authentification en cours...")
        
        auth_data = {
            "email": email,
            "password": password
        }
        
        try:
            response = requests.post(
                f"{self.base_url}/api/auth/login",
                json=auth_data,
                headers=self.headers
            )
            
            if response.status_code == 200:
                data = response.json()
                self.token = data.get('access_token')
                self.headers['Authorization'] = f'Bearer {self.token}'
                user_info = data.get('user', {})
                self.log(f"✅ Authentification réussie - Utilisateur: {user_info.get('email')} ({user_info.get('role')})")
                return True
            else:
                self.log(f"❌ Échec authentification - Status: {response.status_code}, Response: {response.text}", "ERROR")
                return False
                
        except Exception as e:
            self.log(f"❌ Erreur authentification: {str(e)}", "ERROR")
            return False
    
    def run_test(self, test_name, method, endpoint, expected_status=200, data=None, description=""):
        """Exécuter un test API"""
        self.tests_run += 1
        url = f"{self.base_url}{endpoint}"
        
        self.log(f"🔍 Test {self.tests_run}: {test_name}")
        if description:
            self.log(f"   Description: {description}")
        self.log(f"   {method} {endpoint}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=self.headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=self.headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=self.headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=self.headers)
            else:
                self.log(f"❌ Méthode HTTP non supportée: {method}", "ERROR")
                return False, None
            
            success = response.status_code == expected_status
            
            if success:
                self.tests_passed += 1
                self.log(f"✅ RÉUSSI - Status: {response.status_code}")
                
                try:
                    response_data = response.json()
                    self.log(f"📊 Réponse: {json.dumps(response_data, indent=2, ensure_ascii=False)[:500]}...")
                    return True, response_data
                except:
                    self.log(f"📊 Réponse (non-JSON): {response.text[:200]}...")
                    return True, response.text
            else:
                self.log(f"❌ ÉCHEC - Attendu: {expected_status}, Reçu: {response.status_code}", "ERROR")
                self.log(f"📊 Réponse d'erreur: {response.text}", "ERROR")
                return False, None
                
        except Exception as e:
            self.log(f"❌ ERREUR EXCEPTION: {str(e)}", "ERROR")
            return False, None
    
    def test_get_categories_initial(self):
        """Test 1: Récupérer la liste initiale des catégories"""
        self.log("\n" + "="*60)
        self.log("TEST 1: RÉCUPÉRATION LISTE INITIALE DES CATÉGORIES")
        self.log("="*60)
        
        success, categories = self.run_test(
            "GET Categories Initial",
            "GET",
            "/api/categories",
            200,
            description="Récupérer toutes les catégories pour analyse"
        )
        
        if success and categories:
            self.log(f"📋 Nombre total de catégories: {len(categories)}")
            
            # Analyser les types d'IDs
            string_ids = []
            numeric_ids = []
            
            for cat in categories:
                cat_id = cat.get('id')
                if cat_id:
                    if cat_id.isdigit():
                        numeric_ids.append(cat_id)
                    else:
                        string_ids.append(cat_id)
                    
                    self.log(f"   - ID: '{cat_id}' | Nom: '{cat.get('nom')}' | Type: {'Numérique' if cat_id.isdigit() else 'String'}")
            
            self.log(f"📊 Analyse des IDs:")
            self.log(f"   - IDs numériques (string): {len(numeric_ids)} → {numeric_ids[:5]}...")
            self.log(f"   - IDs non-numériques: {len(string_ids)} → {string_ids[:5]}...")
            
            return categories
        else:
            self.log("❌ Impossible de récupérer les catégories initiales", "ERROR")
            return None
    
    def test_delete_string_id(self, categories):
        """Test 2: Supprimer une catégorie avec ID string numérique"""
        self.log("\n" + "="*60)
        self.log("TEST 2: SUPPRESSION CATÉGORIE AVEC ID STRING NUMÉRIQUE")
        self.log("="*60)
        
        if not categories:
            self.log("❌ Pas de catégories disponibles pour le test", "ERROR")
            return False
        
        # Trouver une catégorie avec ID numérique (comme "1", "2", etc.)
        target_category = None
        for cat in categories:
            if cat.get('id', '').isdigit():
                target_category = cat
                break
        
        if not target_category:
            self.log("❌ Aucune catégorie avec ID numérique trouvée", "ERROR")
            return False
        
        category_id = target_category['id']
        category_name = target_category['nom']
        
        self.log(f"🎯 Catégorie cible: ID='{category_id}', Nom='{category_name}'")
        
        # Test de suppression
        success, response = self.run_test(
            f"DELETE Category ID '{category_id}'",
            "DELETE",
            f"/api/categories/{category_id}",
            200,
            description=f"Supprimer la catégorie '{category_name}' avec ID string numérique '{category_id}'"
        )
        
        if success:
            self.log(f"✅ Suppression réussie pour ID string numérique '{category_id}'")
            
            # Vérifier la structure de la réponse
            if isinstance(response, dict):
                if 'message' in response:
                    self.log(f"📝 Message de confirmation: {response['message']}")
                if 'category' in response:
                    deleted_cat = response['category']
                    self.log(f"📋 Catégorie supprimée: {deleted_cat.get('nom')} (ID: {deleted_cat.get('id')})")
                    
            return True, category_id
        else:
            self.log(f"❌ Échec suppression pour ID string numérique '{category_id}'", "ERROR")
            return False, None
    
    def test_verify_deletion(self, deleted_id):
        """Test 3: Vérifier que la catégorie supprimée n'apparaît plus"""
        self.log("\n" + "="*60)
        self.log("TEST 3: VÉRIFICATION DE LA SUPPRESSION")
        self.log("="*60)
        
        if not deleted_id:
            self.log("❌ Pas d'ID de catégorie supprimée à vérifier", "ERROR")
            return False
        
        # Récupérer la liste mise à jour
        success, updated_categories = self.run_test(
            "GET Categories After Deletion",
            "GET",
            "/api/categories",
            200,
            description="Vérifier que la catégorie supprimée n'apparaît plus dans la liste"
        )
        
        if success and updated_categories:
            # Vérifier que la catégorie supprimée n'est plus présente
            found_deleted = False
            for cat in updated_categories:
                if cat.get('id') == deleted_id:
                    found_deleted = True
                    break
            
            if not found_deleted:
                self.log(f"✅ Catégorie ID '{deleted_id}' correctement supprimée de la liste")
                self.log(f"📊 Nombre de catégories après suppression: {len(updated_categories)}")
                return True
            else:
                self.log(f"❌ Catégorie ID '{deleted_id}' encore présente dans la liste!", "ERROR")
                return False
        else:
            self.log("❌ Impossible de vérifier la suppression", "ERROR")
            return False
    
    def test_create_and_delete_scenario(self):
        """Test 4: Scénario complet - Créer puis supprimer une catégorie"""
        self.log("\n" + "="*60)
        self.log("TEST 4: SCÉNARIO COMPLET CRÉATION → SUPPRESSION")
        self.log("="*60)
        
        # Créer une nouvelle catégorie
        timestamp = datetime.now().strftime("%H%M%S")
        new_category_data = {
            "nom": f"Test Catégorie {timestamp}",
            "description": f"Catégorie de test créée à {datetime.now().strftime('%H:%M:%S')}"
        }
        
        self.log(f"🆕 Création d'une nouvelle catégorie: {new_category_data['nom']}")
        
        success, created_category = self.run_test(
            "CREATE New Category",
            "POST",
            "/api/categories",
            200,
            data=new_category_data,
            description="Créer une nouvelle catégorie pour test de suppression"
        )
        
        if not success or not created_category:
            self.log("❌ Échec de création de la catégorie de test", "ERROR")
            return False
        
        created_id = created_category.get('id')
        created_name = created_category.get('nom')
        
        self.log(f"✅ Catégorie créée avec succès: ID='{created_id}', Nom='{created_name}'")
        
        # Supprimer la catégorie créée
        self.log(f"🗑️ Suppression de la catégorie créée: ID='{created_id}'")
        
        success, delete_response = self.run_test(
            f"DELETE Created Category ID '{created_id}'",
            "DELETE",
            f"/api/categories/{created_id}",
            200,
            description=f"Supprimer la catégorie créée '{created_name}'"
        )
        
        if success:
            self.log(f"✅ Suppression réussie pour la catégorie créée ID '{created_id}'")
            
            # Vérifier que la catégorie n'existe plus
            return self.test_verify_deletion(created_id)
        else:
            self.log(f"❌ Échec suppression pour la catégorie créée ID '{created_id}'", "ERROR")
            return False
    
    def test_delete_nonexistent_category(self):
        """Test 5: Tenter de supprimer une catégorie inexistante"""
        self.log("\n" + "="*60)
        self.log("TEST 5: SUPPRESSION CATÉGORIE INEXISTANTE")
        self.log("="*60)
        
        # Utiliser un ID qui n'existe certainement pas
        nonexistent_id = "99999"
        
        self.log(f"🚫 Test suppression catégorie inexistante: ID='{nonexistent_id}'")
        
        success, response = self.run_test(
            f"DELETE Nonexistent Category ID '{nonexistent_id}'",
            "DELETE",
            f"/api/categories/{nonexistent_id}",
            404,  # Attendu: 404 Not Found
            description="Vérifier la gestion d'erreur pour catégorie inexistante"
        )
        
        if success:
            self.log(f"✅ Gestion d'erreur correcte pour catégorie inexistante (404)")
            return True
        else:
            self.log(f"❌ Gestion d'erreur incorrecte pour catégorie inexistante", "ERROR")
            return False
    
    def test_delete_response_structure(self):
        """Test 6: Analyser la structure de réponse des endpoints DELETE"""
        self.log("\n" + "="*60)
        self.log("TEST 6: ANALYSE STRUCTURE RÉPONSE DELETE")
        self.log("="*60)
        
        # Créer une catégorie temporaire pour analyser la réponse de suppression
        temp_category_data = {
            "nom": "Catégorie Temporaire Analyse",
            "description": "Catégorie temporaire pour analyser la structure de réponse DELETE"
        }
        
        success, temp_category = self.run_test(
            "CREATE Temp Category for Analysis",
            "POST",
            "/api/categories",
            200,
            data=temp_category_data
        )
        
        if not success:
            self.log("❌ Impossible de créer catégorie temporaire pour analyse", "ERROR")
            return False
        
        temp_id = temp_category.get('id')
        
        # Analyser la réponse DELETE
        success, delete_response = self.run_test(
            f"DELETE Temp Category for Analysis ID '{temp_id}'",
            "DELETE",
            f"/api/categories/{temp_id}",
            200,
            description="Analyser la structure de réponse DELETE"
        )
        
        if success and delete_response:
            self.log("📊 ANALYSE STRUCTURE RÉPONSE DELETE:")
            
            if isinstance(delete_response, dict):
                self.log(f"   - Type: Objet JSON")
                self.log(f"   - Clés disponibles: {list(delete_response.keys())}")
                
                if 'message' in delete_response:
                    self.log(f"   - Message: '{delete_response['message']}'")
                
                if 'category' in delete_response:
                    deleted_cat = delete_response['category']
                    self.log(f"   - Catégorie supprimée incluse: {type(deleted_cat)}")
                    if isinstance(deleted_cat, dict):
                        self.log(f"     - ID: '{deleted_cat.get('id')}'")
                        self.log(f"     - Nom: '{deleted_cat.get('nom')}'")
                        self.log(f"     - Description: '{deleted_cat.get('description')}'")
                
                # Vérifier la cohérence
                if 'category' in delete_response:
                    returned_cat = delete_response['category']
                    if returned_cat.get('id') == temp_id:
                        self.log("✅ Cohérence: ID de la catégorie supprimée correspond")
                    else:
                        self.log("❌ Incohérence: ID de la catégorie supprimée ne correspond pas", "ERROR")
                
                return True
            else:
                self.log(f"   - Type: {type(delete_response)}")
                self.log(f"   - Contenu: {str(delete_response)[:200]}...")
                return True
        else:
            self.log("❌ Échec analyse structure réponse DELETE", "ERROR")
            return False
    
    def run_comprehensive_test(self):
        """Exécuter tous les tests de diagnostic"""
        self.log("🚀 DÉBUT DES TESTS DE DIAGNOSTIC - SUPPRESSION CATÉGORIES")
        self.log("="*80)
        
        # Authentification
        if not self.authenticate():
            self.log("❌ Échec authentification - Arrêt des tests", "ERROR")
            return False
        
        # Test 1: Liste initiale
        categories = self.test_get_categories_initial()
        
        # Test 2: Suppression ID string numérique
        delete_success, deleted_id = False, None
        if categories:
            delete_success, deleted_id = self.test_delete_string_id(categories)
        
        # Test 3: Vérification suppression
        verify_success = False
        if delete_success and deleted_id:
            verify_success = self.test_verify_deletion(deleted_id)
        
        # Test 4: Scénario complet
        scenario_success = self.test_create_and_delete_scenario()
        
        # Test 5: Catégorie inexistante
        error_handling_success = self.test_delete_nonexistent_category()
        
        # Test 6: Structure réponse
        structure_success = self.test_delete_response_structure()
        
        # Résumé final
        self.log("\n" + "="*80)
        self.log("📋 RÉSUMÉ DIAGNOSTIC SUPPRESSION CATÉGORIES")
        self.log("="*80)
        
        results = [
            ("Récupération liste initiale", categories is not None),
            ("Suppression ID string numérique", delete_success),
            ("Vérification suppression", verify_success),
            ("Scénario création→suppression", scenario_success),
            ("Gestion erreur 404", error_handling_success),
            ("Structure réponse DELETE", structure_success)
        ]
        
        for test_name, success in results:
            status = "✅ RÉUSSI" if success else "❌ ÉCHEC"
            self.log(f"{status}: {test_name}")
        
        total_success = sum(1 for _, success in results if success)
        total_tests = len(results)
        
        self.log(f"\n📊 STATISTIQUES GLOBALES:")
        self.log(f"   - Tests API exécutés: {self.tests_run}")
        self.log(f"   - Tests API réussis: {self.tests_passed}")
        self.log(f"   - Taux de réussite API: {(self.tests_passed/self.tests_run*100):.1f}%")
        self.log(f"   - Scénarios fonctionnels réussis: {total_success}/{total_tests}")
        
        # Diagnostic final
        if total_success == total_tests:
            self.log("\n🎉 DIAGNOSTIC: AUCUN PROBLÈME DÉTECTÉ")
            self.log("✅ Tous les tests de suppression de catégories ont réussi")
            self.log("✅ Les endpoints DELETE /api/categories/{id} fonctionnent correctement")
            self.log("✅ La gestion d'erreurs est appropriée")
            return True
        else:
            self.log("\n🚨 DIAGNOSTIC: PROBLÈMES DÉTECTÉS")
            self.log(f"❌ {total_tests - total_success} test(s) ont échoué")
            self.log("❌ Il y a des problèmes avec la suppression de catégories")
            
            # Recommandations
            self.log("\n💡 RECOMMANDATIONS:")
            if not delete_success:
                self.log("   - Vérifier l'implémentation de DELETE /api/categories/{id}")
                self.log("   - Contrôler la gestion des IDs string numériques")
            if not verify_success:
                self.log("   - Vérifier la cohérence des données après suppression")
            if not error_handling_success:
                self.log("   - Améliorer la gestion d'erreurs pour les catégories inexistantes")
            
            return False

def main():
    """Point d'entrée principal"""
    print("🔍 DIAGNOSTIC PROBLÈME SUPPRESSION CATÉGORIES")
    print("Problème signalé: 'y'a erreur lors de la suppression de categorie'")
    print("="*80)
    
    tester = CategoriesDeletionTester()
    success = tester.run_comprehensive_test()
    
    print("\n" + "="*80)
    if success:
        print("🎉 DIAGNOSTIC TERMINÉ: AUCUN PROBLÈME DÉTECTÉ")
        print("Les fonctionnalités de suppression de catégories fonctionnent correctement.")
    else:
        print("🚨 DIAGNOSTIC TERMINÉ: PROBLÈMES IDENTIFIÉS")
        print("Des problèmes ont été détectés dans la suppression de catégories.")
    
    return success

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)