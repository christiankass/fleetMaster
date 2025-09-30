#!/usr/bin/env python3
"""
Test détaillé pour identifier le problème exact de suppression de catégories
"""

import requests
import json
import sys
from datetime import datetime

class DetailedCategoriesTest:
    def __init__(self, base_url="https://garage-manager-12.preview.emergentagent.com"):
        self.base_url = base_url
        self.headers = {'Content-Type': 'application/json'}
        self.token = None
        
    def authenticate(self):
        """Authentification"""
        auth_data = {"email": "admin@facturapp.rdc", "password": "admin123"}
        
        response = requests.post(f"{self.base_url}/api/auth/login", json=auth_data, headers=self.headers)
        
        if response.status_code == 200:
            data = response.json()
            self.token = data.get('access_token')
            self.headers['Authorization'] = f'Bearer {self.token}'
            return True
        return False
    
    def get_categories(self):
        """Récupérer les catégories"""
        response = requests.get(f"{self.base_url}/api/categories", headers=self.headers)
        if response.status_code == 200:
            return response.json()
        return None
    
    def create_category(self, name, description):
        """Créer une catégorie"""
        data = {"nom": name, "description": description}
        response = requests.post(f"{self.base_url}/api/categories", json=data, headers=self.headers)
        if response.status_code == 200:
            return response.json()
        return None
    
    def delete_category(self, category_id):
        """Supprimer une catégorie"""
        response = requests.delete(f"{self.base_url}/api/categories/{category_id}", headers=self.headers)
        if response.status_code == 200:
            return response.json()
        return None, response.status_code, response.text
    
    def test_id_collision_issue(self):
        """Test pour identifier le problème de collision d'IDs"""
        print("🔍 TEST DÉTAILLÉ: Problème de collision d'IDs")
        print("="*60)
        
        # Étape 1: Récupérer l'état initial
        print("📋 Étape 1: État initial des catégories")
        initial_categories = self.get_categories()
        if not initial_categories:
            print("❌ Impossible de récupérer les catégories")
            return False
        
        print(f"Nombre initial: {len(initial_categories)}")
        for cat in initial_categories:
            print(f"  - ID: '{cat['id']}' | Nom: '{cat['nom']}'")
        
        # Étape 2: Créer une nouvelle catégorie
        print("\n📋 Étape 2: Création d'une nouvelle catégorie")
        timestamp = datetime.now().strftime("%H%M%S")
        new_cat_name = f"Test Catégorie {timestamp}"
        new_category = self.create_category(new_cat_name, "Description test")
        
        if not new_category:
            print("❌ Impossible de créer la catégorie")
            return False
        
        new_id = new_category['id']
        print(f"✅ Catégorie créée: ID='{new_id}', Nom='{new_category['nom']}'")
        
        # Étape 3: Vérifier l'état après création
        print("\n📋 Étape 3: État après création")
        after_create_categories = self.get_categories()
        print(f"Nombre après création: {len(after_create_categories)}")
        
        # Trouver la catégorie créée
        created_found = False
        for cat in after_create_categories:
            if cat['id'] == new_id:
                created_found = True
                print(f"✅ Catégorie créée trouvée: ID='{cat['id']}', Nom='{cat['nom']}'")
                break
        
        if not created_found:
            print(f"❌ Catégorie créée avec ID '{new_id}' non trouvée!")
            return False
        
        # Étape 4: Supprimer la catégorie créée
        print(f"\n📋 Étape 4: Suppression de la catégorie ID='{new_id}'")
        delete_result = self.delete_category(new_id)
        
        if delete_result is None:
            print("❌ Échec de suppression")
            return False
        
        print(f"✅ Réponse suppression: {json.dumps(delete_result, indent=2, ensure_ascii=False)}")
        
        # Analyser la réponse
        deleted_cat_info = delete_result.get('category', {})
        deleted_id = deleted_cat_info.get('id')
        deleted_name = deleted_cat_info.get('nom')
        
        print(f"📊 Analyse réponse:")
        print(f"  - ID demandé pour suppression: '{new_id}'")
        print(f"  - ID dans la réponse: '{deleted_id}'")
        print(f"  - Nom dans la réponse: '{deleted_name}'")
        print(f"  - Nom attendu: '{new_cat_name}'")
        
        # Vérifier la cohérence
        if deleted_id == new_id and deleted_name == new_cat_name:
            print("✅ Cohérence: La bonne catégorie a été supprimée")
        else:
            print("❌ PROBLÈME: Une mauvaise catégorie a été supprimée!")
            print(f"   Attendu: ID='{new_id}', Nom='{new_cat_name}'")
            print(f"   Reçu: ID='{deleted_id}', Nom='{deleted_name}'")
        
        # Étape 5: Vérifier l'état final
        print("\n📋 Étape 5: État final après suppression")
        final_categories = self.get_categories()
        print(f"Nombre final: {len(final_categories)}")
        
        # Vérifier que la catégorie n'existe plus
        still_exists = False
        for cat in final_categories:
            if cat['id'] == new_id:
                still_exists = True
                print(f"❌ Catégorie ID='{new_id}' encore présente: '{cat['nom']}'")
                break
        
        if not still_exists:
            print(f"✅ Catégorie ID='{new_id}' correctement supprimée")
        
        # Vérifier si une autre catégorie a disparu
        print("\n📊 Comparaison avant/après:")
        initial_ids = {cat['id']: cat['nom'] for cat in initial_categories}
        final_ids = {cat['id']: cat['nom'] for cat in final_categories}
        
        # Catégories qui ont disparu
        disappeared = []
        for cat_id, cat_name in initial_ids.items():
            if cat_id not in final_ids:
                disappeared.append((cat_id, cat_name))
        
        if disappeared:
            print("❌ Catégories qui ont disparu:")
            for cat_id, cat_name in disappeared:
                print(f"   - ID='{cat_id}', Nom='{cat_name}'")
        else:
            print("✅ Aucune catégorie initiale n'a disparu")
        
        return len(disappeared) == 0 and not still_exists
    
    def test_multiple_operations(self):
        """Test avec plusieurs opérations pour identifier les patterns"""
        print("\n🔍 TEST: Opérations multiples")
        print("="*60)
        
        # Créer plusieurs catégories
        created_categories = []
        for i in range(3):
            timestamp = datetime.now().strftime("%H%M%S%f")
            name = f"Multi Test {i+1} {timestamp}"
            cat = self.create_category(name, f"Description {i+1}")
            if cat:
                created_categories.append(cat)
                print(f"✅ Créé: ID='{cat['id']}', Nom='{cat['nom']}'")
        
        if len(created_categories) != 3:
            print("❌ Impossible de créer toutes les catégories de test")
            return False
        
        # Récupérer l'état
        before_delete = self.get_categories()
        print(f"\n📊 État avant suppressions: {len(before_delete)} catégories")
        
        # Supprimer les catégories dans l'ordre inverse
        for i, cat in enumerate(reversed(created_categories)):
            cat_id = cat['id']
            cat_name = cat['nom']
            
            print(f"\n🗑️ Suppression {i+1}/3: ID='{cat_id}', Nom='{cat_name}'")
            
            delete_result = self.delete_category(cat_id)
            if delete_result:
                returned_cat = delete_result.get('category', {})
                returned_id = returned_cat.get('id')
                returned_name = returned_cat.get('nom')
                
                print(f"📊 Réponse: ID='{returned_id}', Nom='{returned_name}'")
                
                if returned_id == cat_id and returned_name == cat_name:
                    print("✅ Bonne catégorie supprimée")
                else:
                    print("❌ ERREUR: Mauvaise catégorie supprimée!")
                    return False
            else:
                print("❌ Échec suppression")
                return False
        
        # Vérifier l'état final
        after_delete = self.get_categories()
        print(f"\n📊 État après suppressions: {len(after_delete)} catégories")
        
        # Vérifier qu'aucune des catégories créées n'existe plus
        remaining_created = []
        created_ids = {cat['id'] for cat in created_categories}
        
        for cat in after_delete:
            if cat['id'] in created_ids:
                remaining_created.append(cat)
        
        if remaining_created:
            print("❌ Catégories créées encore présentes:")
            for cat in remaining_created:
                print(f"   - ID='{cat['id']}', Nom='{cat['nom']}'")
            return False
        else:
            print("✅ Toutes les catégories créées ont été supprimées")
            return True
    
    def run_all_tests(self):
        """Exécuter tous les tests détaillés"""
        print("🚀 TESTS DÉTAILLÉS - DIAGNOSTIC SUPPRESSION CATÉGORIES")
        print("="*80)
        
        if not self.authenticate():
            print("❌ Échec authentification")
            return False
        
        print("✅ Authentification réussie")
        
        # Test 1: Problème de collision d'IDs
        test1_success = self.test_id_collision_issue()
        
        # Test 2: Opérations multiples
        test2_success = self.test_multiple_operations()
        
        # Résumé
        print("\n" + "="*80)
        print("📋 RÉSUMÉ TESTS DÉTAILLÉS")
        print("="*80)
        
        print(f"✅ Test collision IDs: {'RÉUSSI' if test1_success else 'ÉCHEC'}")
        print(f"✅ Test opérations multiples: {'RÉUSSI' if test2_success else 'ÉCHEC'}")
        
        if test1_success and test2_success:
            print("\n🎉 DIAGNOSTIC: Aucun problème détecté dans les tests détaillés")
            return True
        else:
            print("\n🚨 DIAGNOSTIC: Problèmes confirmés dans la suppression de catégories")
            return False

def main():
    tester = DetailedCategoriesTest()
    return tester.run_all_tests()

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)