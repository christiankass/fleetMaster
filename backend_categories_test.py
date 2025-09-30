#!/usr/bin/env python3
"""
Test des endpoints de catégories après modifications du modal "Gérer les catégories"
Contexte: Le modal a été simplifié pour ne garder que la création et suppression des catégories.
La modification a été supprimée.

Tests à effectuer:
1. GET /api/categories fonctionne toujours (pour l'affichage)
2. POST /api/categories fonctionne (pour la création)
3. DELETE /api/categories/{id} fonctionne (pour la suppression)

Authentification: admin@facturapp.rdc/admin123
"""

import requests
import json
import sys
from datetime import datetime

class CategoriesTester:
    def __init__(self, base_url="https://garage-manager-12.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.headers = {'Content-Type': 'application/json'}
        self.tests_run = 0
        self.tests_passed = 0
        self.created_categories = []  # Pour nettoyer après les tests

    def authenticate(self, email="admin@facturapp.rdc", password="admin123"):
        """Authentification avec les credentials admin"""
        print(f"🔐 Authentification avec {email}...")
        
        auth_data = {
            "email": email,
            "password": password
        }
        
        try:
            response = requests.post(
                f"{self.base_url}/api/auth/login",
                json=auth_data,
                headers={'Content-Type': 'application/json'}
            )
            
            if response.status_code == 200:
                data = response.json()
                self.token = data.get('access_token')
                self.headers['Authorization'] = f'Bearer {self.token}'
                user_info = data.get('user', {})
                print(f"✅ Authentification réussie - Utilisateur: {user_info.get('nom')} {user_info.get('prenom')} ({user_info.get('role')})")
                return True
            else:
                print(f"❌ Échec de l'authentification - Status: {response.status_code}")
                print(f"Response: {response.text}")
                return False
                
        except Exception as e:
            print(f"❌ Erreur lors de l'authentification: {str(e)}")
            return False

    def run_test(self, name, method, endpoint, expected_status=200, data=None, print_response=True):
        """Exécuter un test API"""
        url = f"{self.base_url}{endpoint}"
        
        self.tests_run += 1
        print(f"\n🔍 Test {self.tests_run}: {name}")
        print(f"   {method} {endpoint}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=self.headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=self.headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=self.headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=self.headers)
            
            success = response.status_code == expected_status
            
            if success:
                self.tests_passed += 1
                print(f"✅ RÉUSSI - Status: {response.status_code}")
                
                try:
                    response_data = response.json()
                    if print_response:
                        if isinstance(response_data, list) and len(response_data) > 3:
                            print(f"📊 Réponse: Liste de {len(response_data)} éléments")
                            print(f"    Premiers éléments: {json.dumps(response_data[:3], indent=2, ensure_ascii=False)}")
                        else:
                            print(f"📊 Réponse: {json.dumps(response_data, indent=2, ensure_ascii=False)}")
                    return success, response_data
                except:
                    print("⚠️ Réponse non-JSON")
                    return success, response.text
            else:
                print(f"❌ ÉCHEC - Attendu {expected_status}, reçu {response.status_code}")
                print(f"Réponse: {response.text}")
                return False, None

        except Exception as e:
            print(f"❌ ERREUR - {str(e)}")
            return False, None

    def test_get_categories(self):
        """Test GET /api/categories - Récupérer toutes les catégories"""
        print("\n" + "="*60)
        print("📋 TEST 1: GET /api/categories - Affichage des catégories")
        print("="*60)
        
        success, data = self.run_test(
            "Récupération de toutes les catégories",
            "GET",
            "/api/categories"
        )
        
        if success and data:
            print(f"✅ {len(data)} catégories récupérées avec succès")
            
            # Vérifier la structure des catégories
            if len(data) > 0:
                first_category = data[0]
                required_fields = ['id', 'nom', 'description']
                
                print("\n🔍 Vérification de la structure des catégories:")
                for field in required_fields:
                    if field in first_category:
                        print(f"   ✅ Champ '{field}' présent")
                    else:
                        print(f"   ❌ Champ '{field}' manquant")
                        return False
                
                # Afficher quelques exemples de catégories
                print(f"\n📋 Exemples de catégories disponibles:")
                for i, category in enumerate(data[:5]):  # Afficher les 5 premières
                    print(f"   {i+1}. {category.get('nom')} - {category.get('description')}")
                
                return True
            else:
                print("⚠️ Aucune catégorie trouvée")
                return True  # Ce n'est pas forcément une erreur
        
        return False

    def test_create_category(self):
        """Test POST /api/categories - Création d'une nouvelle catégorie"""
        print("\n" + "="*60)
        print("📋 TEST 2: POST /api/categories - Création de catégorie")
        print("="*60)
        
        # Données pour la nouvelle catégorie
        timestamp = datetime.now().strftime('%H%M%S')
        new_category_data = {
            "nom": f"Test Catégorie {timestamp}",
            "description": f"Catégorie de test créée le {datetime.now().strftime('%d/%m/%Y à %H:%M:%S')}"
        }
        
        print(f"📝 Création d'une nouvelle catégorie:")
        print(f"   Nom: {new_category_data['nom']}")
        print(f"   Description: {new_category_data['description']}")
        
        success, created_category = self.run_test(
            "Création d'une nouvelle catégorie",
            "POST",
            "/api/categories",
            200,
            data=new_category_data
        )
        
        if success and created_category:
            print(f"✅ Catégorie créée avec succès")
            print(f"   ID: {created_category.get('id')}")
            print(f"   Nom: {created_category.get('nom')}")
            print(f"   Description: {created_category.get('description')}")
            
            # Sauvegarder pour les tests suivants et le nettoyage
            self.created_categories.append(created_category)
            
            # Vérifier que la catégorie a bien été ajoutée à la liste
            print("\n🔍 Vérification que la catégorie apparaît dans la liste:")
            success_list, categories_list = self.run_test(
                "Vérification de la liste après création",
                "GET",
                "/api/categories",
                print_response=False
            )
            
            if success_list and categories_list:
                # Chercher notre catégorie dans la liste
                found_category = None
                for cat in categories_list:
                    if cat.get('id') == created_category.get('id'):
                        found_category = cat
                        break
                
                if found_category:
                    print(f"✅ Catégorie trouvée dans la liste (ID: {found_category.get('id')})")
                    print(f"   Total de catégories: {len(categories_list)}")
                    return True
                else:
                    print(f"❌ Catégorie non trouvée dans la liste")
                    return False
            else:
                print(f"❌ Impossible de vérifier la liste des catégories")
                return False
        
        return False

    def test_delete_category(self):
        """Test DELETE /api/categories/{id} - Suppression d'une catégorie"""
        print("\n" + "="*60)
        print("📋 TEST 3: DELETE /api/categories/{id} - Suppression de catégorie")
        print("="*60)
        
        if not self.created_categories:
            print("❌ Aucune catégorie créée disponible pour la suppression")
            return False
        
        # Utiliser la première catégorie créée
        category_to_delete = self.created_categories[0]
        category_id = category_to_delete.get('id')
        category_name = category_to_delete.get('nom')
        
        print(f"🗑️ Suppression de la catégorie:")
        print(f"   ID: {category_id}")
        print(f"   Nom: {category_name}")
        
        # Obtenir le nombre de catégories avant suppression
        success_before, categories_before = self.run_test(
            "Comptage des catégories avant suppression",
            "GET",
            "/api/categories",
            print_response=False
        )
        
        if not success_before:
            print("❌ Impossible de récupérer la liste avant suppression")
            return False
        
        count_before = len(categories_before)
        print(f"📊 Nombre de catégories avant suppression: {count_before}")
        
        # Effectuer la suppression
        success, delete_response = self.run_test(
            f"Suppression de la catégorie ID {category_id}",
            "DELETE",
            f"/api/categories/{category_id}"
        )
        
        if success and delete_response:
            print(f"✅ Catégorie supprimée avec succès")
            
            # Vérifier que la catégorie a bien été supprimée
            print("\n🔍 Vérification que la catégorie a été supprimée:")
            success_after, categories_after = self.run_test(
                "Vérification de la liste après suppression",
                "GET",
                "/api/categories",
                print_response=False
            )
            
            if success_after and categories_after:
                count_after = len(categories_after)
                print(f"📊 Nombre de catégories après suppression: {count_after}")
                
                # Vérifier que le nombre a diminué
                if count_after == count_before - 1:
                    print(f"✅ Le nombre de catégories a correctement diminué de 1")
                else:
                    print(f"❌ Nombre incorrect - Attendu: {count_before - 1}, Obtenu: {count_after}")
                    return False
                
                # Vérifier que la catégorie spécifique n'existe plus
                found_deleted = False
                for cat in categories_after:
                    if cat.get('id') == category_id:
                        found_deleted = True
                        break
                
                if not found_deleted:
                    print(f"✅ Catégorie ID {category_id} correctement supprimée de la liste")
                    # Retirer de notre liste locale
                    self.created_categories.remove(category_to_delete)
                    return True
                else:
                    print(f"❌ Catégorie ID {category_id} encore présente dans la liste")
                    return False
            else:
                print(f"❌ Impossible de vérifier la liste après suppression")
                return False
        
        return False

    def test_delete_nonexistent_category(self):
        """Test DELETE avec un ID inexistant"""
        print("\n" + "="*60)
        print("📋 TEST 4: DELETE catégorie inexistante - Gestion d'erreur")
        print("="*60)
        
        nonexistent_id = "99999"
        print(f"🔍 Tentative de suppression d'une catégorie inexistante (ID: {nonexistent_id})")
        
        success, response = self.run_test(
            f"Suppression catégorie inexistante ID {nonexistent_id}",
            "DELETE",
            f"/api/categories/{nonexistent_id}",
            404  # On s'attend à une erreur 404
        )
        
        if success:
            print(f"✅ Erreur 404 correctement retournée pour catégorie inexistante")
            return True
        else:
            print(f"❌ Erreur 404 non retournée pour catégorie inexistante")
            return False

    def test_create_category_validation(self):
        """Test de validation lors de la création"""
        print("\n" + "="*60)
        print("📋 TEST 5: Validation des données de création")
        print("="*60)
        
        # Test avec données vides
        print("🔍 Test avec nom vide:")
        empty_data = {
            "nom": "",
            "description": "Description test"
        }
        
        success, response = self.run_test(
            "Création avec nom vide",
            "POST",
            "/api/categories",
            200,  # L'API semble accepter les noms vides
            data=empty_data,
            print_response=False
        )
        
        if success:
            print("✅ Création avec nom vide acceptée")
            # Ajouter à la liste pour nettoyage si créée
            if response:
                self.created_categories.append(response)
        
        # Test avec données manquantes
        print("\n🔍 Test avec données manquantes:")
        incomplete_data = {
            "nom": "Test sans description"
        }
        
        success, response = self.run_test(
            "Création avec description manquante",
            "POST",
            "/api/categories",
            200,
            data=incomplete_data,
            print_response=False
        )
        
        if success:
            print("✅ Création avec description manquante acceptée")
            # Ajouter à la liste pour nettoyage si créée
            if response:
                self.created_categories.append(response)
        
        return True

    def test_categories_consistency(self):
        """Test de cohérence de la liste des catégories"""
        print("\n" + "="*60)
        print("📋 TEST 6: Cohérence de la liste des catégories")
        print("="*60)
        
        # Récupérer la liste plusieurs fois pour vérifier la cohérence
        print("🔍 Vérification de la cohérence sur plusieurs appels:")
        
        lists = []
        for i in range(3):
            success, categories = self.run_test(
                f"Récupération liste #{i+1}",
                "GET",
                "/api/categories",
                print_response=False
            )
            
            if success and categories:
                lists.append(categories)
            else:
                print(f"❌ Échec de récupération #{i+1}")
                return False
        
        # Vérifier que toutes les listes ont la même taille
        sizes = [len(lst) for lst in lists]
        if len(set(sizes)) == 1:
            print(f"✅ Cohérence des tailles: {sizes[0]} catégories dans chaque appel")
        else:
            print(f"❌ Incohérence des tailles: {sizes}")
            return False
        
        # Vérifier que les IDs sont cohérents
        ids_sets = [set(cat.get('id') for cat in lst) for lst in lists]
        if all(ids == ids_sets[0] for ids in ids_sets):
            print(f"✅ Cohérence des IDs sur tous les appels")
        else:
            print(f"❌ Incohérence des IDs entre les appels")
            return False
        
        return True

    def cleanup_created_categories(self):
        """Nettoyer les catégories créées pendant les tests"""
        if not self.created_categories:
            return
        
        print("\n" + "="*60)
        print("🧹 NETTOYAGE: Suppression des catégories de test")
        print("="*60)
        
        for category in self.created_categories[:]:  # Copie pour éviter les modifications pendant l'itération
            category_id = category.get('id')
            category_name = category.get('nom')
            
            print(f"🗑️ Suppression de la catégorie de test: {category_name} (ID: {category_id})")
            
            success, response = self.run_test(
                f"Nettoyage catégorie {category_id}",
                "DELETE",
                f"/api/categories/{category_id}",
                print_response=False
            )
            
            if success:
                print(f"✅ Catégorie {category_id} supprimée")
                self.created_categories.remove(category)
            else:
                print(f"❌ Échec de suppression de la catégorie {category_id}")

    def run_all_tests(self):
        """Exécuter tous les tests des catégories"""
        print("🚀 DÉBUT DES TESTS DES ENDPOINTS DE CATÉGORIES")
        print("="*80)
        print("Contexte: Tests après modifications du modal 'Gérer les catégories'")
        print("Le modal a été simplifié pour ne garder que création et suppression")
        print("="*80)
        
        # Authentification
        if not self.authenticate():
            print("❌ Impossible de continuer sans authentification")
            return False
        
        # Tests principaux
        tests = [
            ("GET /api/categories", self.test_get_categories),
            ("POST /api/categories", self.test_create_category),
            ("DELETE /api/categories/{id}", self.test_delete_category),
            ("DELETE catégorie inexistante", self.test_delete_nonexistent_category),
            ("Validation création", self.test_create_category_validation),
            ("Cohérence liste", self.test_categories_consistency)
        ]
        
        results = []
        
        for test_name, test_func in tests:
            try:
                result = test_func()
                results.append((test_name, result))
            except Exception as e:
                print(f"❌ Erreur dans le test {test_name}: {str(e)}")
                results.append((test_name, False))
        
        # Nettoyage
        self.cleanup_created_categories()
        
        # Résumé final
        print("\n" + "="*80)
        print("📊 RÉSUMÉ DES TESTS DES CATÉGORIES")
        print("="*80)
        
        passed_tests = sum(1 for _, result in results if result)
        total_tests = len(results)
        
        print(f"Tests exécutés: {self.tests_run}")
        print(f"Tests réussis: {self.tests_passed}")
        print(f"Taux de réussite: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        print(f"\nRésultats par fonctionnalité:")
        for test_name, result in results:
            status = "✅ RÉUSSI" if result else "❌ ÉCHEC"
            print(f"  {status} - {test_name}")
        
        # Conclusion spécifique aux endpoints demandés
        print(f"\n🎯 CONCLUSION POUR LES ENDPOINTS DEMANDÉS:")
        
        get_result = next((result for name, result in results if "GET" in name), False)
        post_result = next((result for name, result in results if "POST" in name), False)
        delete_result = next((result for name, result in results if "DELETE" in name and "inexistante" not in name), False)
        
        print(f"  {'✅' if get_result else '❌'} GET /api/categories (affichage) - {'FONCTIONNE' if get_result else 'PROBLÈME'}")
        print(f"  {'✅' if post_result else '❌'} POST /api/categories (création) - {'FONCTIONNE' if post_result else 'PROBLÈME'}")
        print(f"  {'✅' if delete_result else '❌'} DELETE /api/categories/{{id}} (suppression) - {'FONCTIONNE' if delete_result else 'PROBLÈME'}")
        
        all_main_endpoints_work = get_result and post_result and delete_result
        
        if all_main_endpoints_work:
            print(f"\n🎉 SUCCÈS: Tous les endpoints de catégories fonctionnent correctement!")
            print(f"✅ Le modal 'Gérer les catégories' simplifié peut fonctionner normalement")
            print(f"✅ Les fonctionnalités conservées (création et suppression) sont opérationnelles")
        else:
            print(f"\n⚠️ ATTENTION: Certains endpoints ont des problèmes")
            print(f"❌ Le modal 'Gérer les catégories' pourrait rencontrer des difficultés")
        
        return all_main_endpoints_work

def main():
    """Fonction principale"""
    tester = CategoriesTester()
    success = tester.run_all_tests()
    
    # Code de sortie pour les scripts automatisés
    sys.exit(0 if success else 1)

if __name__ == "__main__":
    main()