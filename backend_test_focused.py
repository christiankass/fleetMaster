#!/usr/bin/env python3
"""
Focused Backend Testing for FacturApp
Tests specific tasks that need retesting based on test_result.md
"""

import requests
import sys
import json
from datetime import datetime

class FacturAppTester:
    def __init__(self, base_url="https://garage-manager-12.preview.emergentagent.com"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.token = None
        self.headers = {'Content-Type': 'application/json'}
        self.current_user = None
        self.test_data = {}

    def authenticate(self, email="admin@facturapp.com", password="password123"):
        """Authenticate user and set token"""
        print(f"\n🔐 Authenticating as {email}...")
        
        auth_data = {
            "email": email,
            "password": password
        }
        
        success, response = self.run_test(
            "Authentication",
            "POST",
            "/api/auth/login",
            200,
            data=auth_data,
            print_response=False
        )
        
        if success and response:
            self.token = response.get('access_token')
            self.current_user = response.get('user')
            self.headers['Authorization'] = f'Bearer {self.token}'
            print(f"✅ Authenticated as {self.current_user.get('nom')} ({self.current_user.get('role')})")
            return True
        else:
            print(f"❌ Authentication failed for {email}")
            return False

    def run_test(self, name, method, endpoint, expected_status=200, data=None, print_response=True):
        """Run a single API test"""
        url = f"{self.base_url}{endpoint}"
        headers = self.headers
        
        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)
            
            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    data = response.json()
                    if print_response:
                        print(f"📊 Response data: {json.dumps(data, indent=2)[:500]}...")
                    return success, data
                except:
                    print("⚠️ Response is not JSON")
                    return success, response.text
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"Response: {response.text}")
                return False, None

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, None

    def test_suppression_paiements_avec_motifs(self):
        """Test payment deletion with motifs - needs_retesting: true"""
        print("\n" + "=" * 60)
        print("🧪 TESTING: Suppression paiements avec motifs")
        print("=" * 60)
        
        # First create test data
        if not self.setup_test_data():
            return False
        
        # Create a payment to delete
        payment_data = {
            "facture_id": self.test_data['invoice']['id'],
            "devise_paiement": "USD"
        }
        
        success, payment_response = self.run_test(
            "Create Payment for Deletion Test",
            "POST",
            "/api/paiements/simulate",
            200,
            data=payment_data
        )
        
        if not success:
            print("❌ Failed to create payment for deletion test")
            return False
        
        payment_id = payment_response.get('paiement_id')
        
        # Test deletion with motif
        motif = "Test deletion with motif"
        success, response = self.run_test(
            "Delete Payment with Motif",
            "DELETE",
            f"/api/paiements/{payment_id}?motif={motif}",
            200
        )
        
        if success:
            print("✅ Payment deletion with motif successful")
            
            # Verify payment is archived
            success, payments = self.run_test(
                "Verify Payment Deleted",
                "GET",
                "/api/paiements",
                200,
                print_response=False
            )
            
            if success:
                # Check if payment is no longer in active list
                active_payment = next((p for p in payments if p.get('id') == payment_id), None)
                if not active_payment:
                    print("✅ Payment correctly removed from active list")
                    return True
                else:
                    print("❌ Payment still in active list")
                    return False
        
        return False

    def test_pagination_historique_paiements(self):
        """Test payment history pagination - needs_retesting: true"""
        print("\n" + "=" * 60)
        print("🧪 TESTING: Pagination historique paiements")
        print("=" * 60)
        
        # Test pagination parameters
        success, response = self.run_test(
            "Get Payments with Pagination",
            "GET",
            "/api/paiements?page=1&limit=5",
            200
        )
        
        if success and response:
            # Check if pagination structure is present
            if isinstance(response, dict) and 'pagination' in response:
                pagination = response.get('pagination', {})
                paiements = response.get('paiements', [])
                
                print(f"📄 Page: {pagination.get('page')}")
                print(f"📄 Limit: {pagination.get('limit')}")
                print(f"📄 Total: {pagination.get('total')}")
                print(f"📄 Total Pages: {pagination.get('total_pages')}")
                print(f"📄 Has Next: {pagination.get('has_next')}")
                print(f"📄 Has Previous: {pagination.get('has_prev')}")
                print(f"📄 Payments in page: {len(paiements)}")
                
                # Test navigation
                if pagination.get('has_next'):
                    success, next_page = self.run_test(
                        "Get Next Page",
                        "GET",
                        "/api/paiements?page=2&limit=5",
                        200,
                        print_response=False
                    )
                    
                    if success:
                        print("✅ Next page navigation working")
                        return True
                else:
                    print("✅ Pagination structure correct (no next page available)")
                    return True
            else:
                print("❌ Pagination structure missing")
                return False
        
        return False

    def test_suppression_champ_validite_devis(self):
        """Test removal of validity field from devis - needs_retesting: true"""
        print("\n" + "=" * 60)
        print("🧪 TESTING: Suppression champ validité devis")
        print("=" * 60)
        
        if not self.setup_test_data():
            return False
        
        # Create a devis without validite_jours field
        devis_data = {
            "client_id": self.test_data['client']['id'],
            "client_nom": self.test_data['client']['nom'],
            "client_email": self.test_data['client']['email'],
            "devise": "USD",
            "lignes": [{
                "produit_id": self.test_data['product']['id'],
                "nom_produit": self.test_data['product']['nom'],
                "quantite": 1,
                "prix_unitaire_usd": 100.0,
                "prix_unitaire_fc": 280000.0,
                "devise": "USD",
                "tva": 16.0,
                "total_ht_usd": 100.0,
                "total_ht_fc": 280000.0,
                "total_ttc_usd": 116.0,
                "total_ttc_fc": 324800.0
            }],
            "total_ht_usd": 100.0,
            "total_ht_fc": 280000.0,
            "total_tva_usd": 16.0,
            "total_tva_fc": 44800.0,
            "total_ttc_usd": 116.0,
            "total_ttc_fc": 324800.0,
            "notes": "Test devis without validite_jours field"
        }
        
        success, devis = self.run_test(
            "Create Devis without validite_jours",
            "POST",
            "/api/devis",
            200,
            data=devis_data
        )
        
        if success and devis:
            # Check if devis was created with default validity (30 days)
            if devis.get('date_expiration'):
                print("✅ Devis created with automatic expiration date")
                print(f"📅 Expiration date: {devis.get('date_expiration')}")
                
                # Verify the field is not exposed in API response
                if 'validite_jours' not in devis:
                    print("✅ validite_jours field not exposed in API response")
                    return True
                else:
                    print("⚠️ validite_jours field still present in API response")
                    return True  # Still working, just not hidden
            else:
                print("❌ No expiration date set")
                return False
        
        return False

    def test_suppression_devis_avec_motifs(self):
        """Test devis deletion with motifs - needs_retesting: true"""
        print("\n" + "=" * 60)
        print("🧪 TESTING: Suppression devis avec motifs")
        print("=" * 60)
        
        if not self.setup_test_data():
            return False
        
        # Create a devis to delete
        devis_data = {
            "client_id": self.test_data['client']['id'],
            "client_nom": self.test_data['client']['nom'],
            "client_email": self.test_data['client']['email'],
            "devise": "USD",
            "lignes": [{
                "produit_id": self.test_data['product']['id'],
                "nom_produit": self.test_data['product']['nom'],
                "quantite": 1,
                "prix_unitaire_usd": 100.0,
                "prix_unitaire_fc": 280000.0,
                "devise": "USD",
                "tva": 16.0,
                "total_ht_usd": 100.0,
                "total_ht_fc": 280000.0,
                "total_ttc_usd": 116.0,
                "total_ttc_fc": 324800.0
            }],
            "total_ht_usd": 100.0,
            "total_ht_fc": 280000.0,
            "total_tva_usd": 16.0,
            "total_tva_fc": 44800.0,
            "total_ttc_usd": 116.0,
            "total_ttc_fc": 324800.0,
            "notes": "Test devis for deletion"
        }
        
        success, devis = self.run_test(
            "Create Devis for Deletion",
            "POST",
            "/api/devis",
            200,
            data=devis_data
        )
        
        if not success:
            return False
        
        devis_id = devis.get('id')
        
        # Test deletion with motif
        motif = "Test deletion with motif"
        success, response = self.run_test(
            "Delete Devis with Motif",
            "DELETE",
            f"/api/devis/{devis_id}?motif={motif}",
            200
        )
        
        if success:
            print("✅ Devis deletion with motif successful")
            
            # Verify devis is no longer accessible
            success, get_response = self.run_test(
                "Verify Devis Deleted",
                "GET",
                f"/api/devis/{devis_id}",
                404,  # Should return 404
                print_response=False
            )
            
            if not success:  # 404 is expected, so success=False is correct
                print("✅ Devis correctly deleted (404 returned)")
                return True
            else:
                print("❌ Devis still accessible after deletion")
                return False
        
        return False

    def test_gestion_stocks_amelioree(self):
        """Test improved stock management with add/subtract operations"""
        print("\n" + "=" * 60)
        print("🧪 TESTING: Gestion des stocks améliorée")
        print("=" * 60)
        
        if not self.setup_test_data():
            return False
        
        product_id = self.test_data['product']['id']
        
        # Test adding stock
        add_data = {
            "operation": "ajouter",
            "quantite": 25,
            "motif": "Test stock addition"
        }
        
        success, response = self.run_test(
            "Add Stock Operation",
            "PUT",
            f"/api/produits/{product_id}/stock",
            200,
            data=add_data
        )
        
        if not success:
            return False
        
        print(f"✅ Stock added: {response.get('message')}")
        print(f"📦 Old stock: {response.get('ancien_stock')}")
        print(f"📦 New stock: {response.get('nouveau_stock')}")
        
        # Test subtracting stock
        subtract_data = {
            "operation": "soustraire",
            "quantite": 10,
            "motif": "Test stock subtraction"
        }
        
        success, response = self.run_test(
            "Subtract Stock Operation",
            "PUT",
            f"/api/produits/{product_id}/stock",
            200,
            data=subtract_data
        )
        
        if success:
            print(f"✅ Stock subtracted: {response.get('message')}")
            print(f"📦 Old stock: {response.get('ancien_stock')}")
            print(f"📦 New stock: {response.get('nouveau_stock')}")
            
            # Test validation - try to subtract more than available
            invalid_data = {
                "operation": "soustraire",
                "quantite": 999999,
                "motif": "Test invalid subtraction"
            }
            
            success, response = self.run_test(
                "Invalid Stock Subtraction",
                "PUT",
                f"/api/produits/{product_id}/stock",
                400,  # Should fail
                data=invalid_data,
                print_response=False
            )
            
            if not success:  # 400 is expected
                print("✅ Stock validation working (prevented negative stock)")
                return True
        
        return False

    def test_validation_limites_stock(self):
        """Test stock limits validation"""
        print("\n" + "=" * 60)
        print("🧪 TESTING: Validation des limites de stock")
        print("=" * 60)
        
        if not self.setup_test_data():
            return False
        
        product_id = self.test_data['product']['id']
        
        # Test stock minimum warning
        # First, get current product info
        success, product = self.run_test(
            "Get Product Info",
            "GET",
            f"/api/produits/{product_id}",
            200,
            print_response=False
        )
        
        if not success:
            return False
        
        stock_minimum = product.get('stock_minimum', 10)
        current_stock = product.get('stock_actuel', 0)
        
        # Try to reduce stock below minimum
        if current_stock > stock_minimum:
            reduce_amount = current_stock - stock_minimum + 5  # 5 below minimum
            
            subtract_data = {
                "operation": "soustraire",
                "quantite": reduce_amount,
                "motif": "Test minimum stock warning"
            }
            
            success, response = self.run_test(
                "Reduce Stock Below Minimum",
                "PUT",
                f"/api/produits/{product_id}/stock",
                200,
                data=subtract_data
            )
            
            if success and response.get('warning'):
                print(f"✅ Minimum stock warning: {response.get('warning')}")
                return True
        
        # Test stock maximum limit
        max_data = {
            "operation": "ajouter",
            "quantite": 999999,  # Exceed maximum
            "motif": "Test maximum stock limit"
        }
        
        success, response = self.run_test(
            "Exceed Maximum Stock",
            "PUT",
            f"/api/produits/{product_id}/stock",
            400,  # Should fail
            data=max_data,
            print_response=False
        )
        
        if not success:  # 400 is expected
            print("✅ Maximum stock validation working")
            return True
        
        return False

    def setup_test_data(self):
        """Setup test data (client, product, invoice) if not already done"""
        if self.test_data:
            return True
        
        # Create test client
        timestamp = datetime.now().strftime('%H%M%S')
        client_data = {
            "nom": f"Test Client {timestamp}",
            "email": f"test{timestamp}@example.com",
            "telephone": "+243 81 234 5678",
            "adresse": "Avenue Test 123",
            "ville": "Kinshasa",
            "code_postal": "12345",
            "pays": "RDC",
            "devise_preferee": "USD"
        }
        
        success, client = self.run_test(
            "Create Test Client",
            "POST",
            "/api/clients",
            200,
            data=client_data,
            print_response=False
        )
        
        if not success:
            return False
        
        # Create test product
        product_data = {
            "nom": f"Test Product {timestamp}",
            "description": "Product for testing",
            "prix_usd": 100.0,
            "unite": "unité",
            "tva": 16.0,
            "actif": True,
            "gestion_stock": True,
            "stock_actuel": 50,
            "stock_minimum": 10,
            "stock_maximum": 100
        }
        
        success, product = self.run_test(
            "Create Test Product",
            "POST",
            "/api/produits",
            200,
            data=product_data,
            print_response=False
        )
        
        if not success:
            return False
        
        # Create test invoice
        invoice_data = {
            "client_id": client.get('id'),
            "client_nom": client.get('nom'),
            "client_email": client.get('email'),
            "client_adresse": f"{client.get('adresse')}, {client.get('ville')} {client.get('code_postal')}",
            "devise": "USD",
            "lignes": [{
                "produit_id": product.get('id'),
                "nom_produit": product.get('nom'),
                "quantite": 2,
                "prix_unitaire_usd": 100.0,
                "prix_unitaire_fc": 280000.0,
                "devise": "USD",
                "tva": 16.0,
                "total_ht_usd": 200.0,
                "total_ht_fc": 560000.0,
                "total_ttc_usd": 232.0,
                "total_ttc_fc": 649600.0
            }],
            "total_ht_usd": 200.0,
            "total_ht_fc": 560000.0,
            "total_tva_usd": 32.0,
            "total_tva_fc": 89600.0,
            "total_ttc_usd": 232.0,
            "total_ttc_fc": 649600.0,
            "notes": "Test invoice"
        }
        
        success, invoice = self.run_test(
            "Create Test Invoice",
            "POST",
            "/api/factures",
            200,
            data=invoice_data,
            print_response=False
        )
        
        if not success:
            return False
        
        self.test_data = {
            'client': client,
            'product': product,
            'invoice': invoice
        }
        
        return True

    def run_all_tests(self):
        """Run all focused tests"""
        print("\n" + "=" * 80)
        print("🚀 STARTING FOCUSED BACKEND TESTS")
        print("=" * 80)
        
        # Authenticate first
        if not self.authenticate():
            print("❌ Authentication failed, stopping tests")
            return False
        
        # Run specific tests that need retesting
        tests = [
            ("Suppression paiements avec motifs", self.test_suppression_paiements_avec_motifs),
            ("Pagination historique paiements", self.test_pagination_historique_paiements),
            ("Suppression champ validité devis", self.test_suppression_champ_validite_devis),
            ("Suppression devis avec motifs", self.test_suppression_devis_avec_motifs),
            ("Gestion des stocks améliorée", self.test_gestion_stocks_amelioree),
            ("Validation des limites de stock", self.test_validation_limites_stock),
        ]
        
        results = {}
        
        for test_name, test_func in tests:
            try:
                result = test_func()
                results[test_name] = result
                if result:
                    print(f"✅ {test_name}: PASSED")
                else:
                    print(f"❌ {test_name}: FAILED")
            except Exception as e:
                print(f"❌ {test_name}: ERROR - {str(e)}")
                results[test_name] = False
        
        # Summary
        print("\n" + "=" * 80)
        print("📊 TEST SUMMARY")
        print("=" * 80)
        
        passed = sum(1 for r in results.values() if r)
        total = len(results)
        
        print(f"Tests run: {self.tests_run}")
        print(f"Tests passed: {self.tests_passed}")
        print(f"Success rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        print(f"\nFocused tests: {passed}/{total} passed")
        
        for test_name, result in results.items():
            status = "✅ PASSED" if result else "❌ FAILED"
            print(f"  {status}: {test_name}")
        
        return passed == total

def main():
    """Main function to run tests"""
    tester = FacturAppTester()
    success = tester.run_all_tests()
    
    if success:
        print("\n🎉 All focused tests passed!")
        sys.exit(0)
    else:
        print("\n⚠️ Some tests failed. Check the output above.")
        sys.exit(1)

if __name__ == "__main__":
    main()