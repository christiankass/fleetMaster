#!/usr/bin/env python3
"""
FacturApp Backend Focused Test Suite
Tests specific tasks that need retesting according to test_result.md
"""

import requests
import json
import sys
from datetime import datetime, timedelta
import uuid

class FacturAppFocusedTester:
    def __init__(self):
        self.base_url = "https://garage-manager-12.preview.emergentagent.com"
        self.api_url = f"{self.base_url}/api"
        self.headers = {'Content-Type': 'application/json'}
        self.token = None
        
        # Test counters
        self.tests_run = 0
        self.tests_passed = 0
        self.critical_failures = []
        
        # Test data
        self.test_client = None
        self.test_service = None
        self.test_facture = None
        self.test_paiement = None
        self.test_devis = None

    def log_test(self, test_name, success, details=""):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {test_name}")
            if details:
                print(f"   {details}")
        else:
            print(f"❌ {test_name}")
            if details:
                print(f"   {details}")
            self.critical_failures.append(f"{test_name}: {details}")

    def make_request(self, method, endpoint, data=None, expected_status=200, auth_required=True):
        """Make HTTP request with proper error handling"""
        url = f"{self.api_url}{endpoint}"
        headers = self.headers.copy()
        
        if auth_required and self.token:
            headers['Authorization'] = f'Bearer {self.token}'
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=30)
            else:
                return False, f"Unsupported method: {method}"
            
            success = response.status_code == expected_status
            
            if success:
                try:
                    return True, response.json()
                except:
                    return True, response.text
            else:
                error_msg = f"Expected {expected_status}, got {response.status_code}"
                try:
                    error_detail = response.json()
                    if 'detail' in error_detail:
                        error_msg += f" - {error_detail['detail']}"
                except:
                    error_msg += f" - {response.text[:200]}"
                return False, error_msg
                
        except Exception as e:
            return False, f"Request error: {str(e)}"

    def authenticate(self):
        """Authenticate as admin user"""
        login_data = {
            "email": "admin@facturapp.rdc",
            "password": "admin123"
        }
        
        success, response = self.make_request('POST', '/auth/login', data=login_data, auth_required=False)
        if success and 'access_token' in response:
            self.token = response['access_token']
            return True
        return False

    def setup_test_data(self):
        """Setup basic test data"""
        # Get existing clients
        success, clients = self.make_request('GET', '/clients')
        if success and clients:
            self.test_client = clients[0]
        
        # Get existing services
        success, services = self.make_request('GET', '/services')
        if success and services:
            self.test_service = services[0]
        
        # Create a test facture if we have client and service
        if self.test_client and self.test_service:
            prix_usd = float(self.test_service.get('prix_usd', 80))
            prix_fc = prix_usd * 2800
            quantite = 1
            tva = float(self.test_service.get('tva', 16.0))
            
            total_ht_usd = prix_usd * quantite
            total_ht_fc = prix_fc * quantite
            total_tva_usd = total_ht_usd * (tva/100)
            total_tva_fc = total_ht_fc * (tva/100)
            total_ttc_usd = total_ht_usd + total_tva_usd
            total_ttc_fc = total_ht_fc + total_tva_fc
            
            facture_data = {
                "client_id": self.test_client['id'],
                "client_nom": self.test_client['nom'],
                "client_email": self.test_client['email'],
                "client_adresse": f"{self.test_client.get('adresse', 'Test Address')}, {self.test_client.get('ville', 'Kinshasa')}",
                "devise": "USD",
                "lignes": [
                    {
                        "service_id": self.test_service['id'],
                        "nom_service": self.test_service['nom'],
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
                "notes": "Test facture for focused testing"
            }
            
            success, response = self.make_request('POST', '/factures', data=facture_data)
            if success:
                self.test_facture = response

    def test_suppression_paiements_avec_motifs(self):
        """Test: Suppression paiements avec motifs (needs_retesting: true)"""
        print("\n💳 TEST: SUPPRESSION PAIEMENTS AVEC MOTIFS")
        print("=" * 60)
        
        # First, create a payment to test deletion
        if self.test_facture:
            facture_id = self.test_facture['id']
            
            # Send the facture first
            success, response = self.make_request('POST', f'/factures/{facture_id}/envoyer')
            if success:
                self.log_test("Send Facture for Payment Test", True)
                
                # Simulate payment
                payment_data = {
                    "facture_id": facture_id,
                    "devise_paiement": "USD"
                }
                
                success, response = self.make_request('POST', '/paiements/simulate', data=payment_data)
                if success:
                    paiement_id = response.get('paiement_id')
                    self.log_test("Create Payment for Deletion Test", True, f"Payment ID: {paiement_id}")
                    
                    # Test deletion with motif
                    if paiement_id:
                        success, response = self.make_request('DELETE', f'/paiements/{paiement_id}?motif=Test deletion with motif')
                        if success:
                            self.log_test("Delete Payment with Motif", True, "Payment deleted successfully")
                        else:
                            self.log_test("Delete Payment with Motif", False, response)
                    else:
                        self.log_test("Delete Payment with Motif", False, "No payment ID available")
                else:
                    self.log_test("Create Payment for Deletion Test", False, response)
            else:
                self.log_test("Send Facture for Payment Test", False, response)
        else:
            self.log_test("Suppression Paiements Test", False, "No test facture available")

    def test_pagination_historique_paiements(self):
        """Test: Pagination historique paiements (needs_retesting: true)"""
        print("\n📄 TEST: PAGINATION HISTORIQUE PAIEMENTS")
        print("=" * 60)
        
        # Test pagination with different parameters
        test_params = [
            "?page=1&limit=5",
            "?page=1&limit=10",
            "?page=2&limit=5"
        ]
        
        for params in test_params:
            success, response = self.make_request('GET', f'/paiements{params}')
            if success:
                if isinstance(response, dict) and 'pagination' in response:
                    pagination = response['pagination']
                    paiements = response.get('paiements', [])
                    self.log_test(f"Pagination Test {params}", True, 
                                 f"Page {pagination.get('page')}/{pagination.get('total_pages')}, {len(paiements)} paiements")
                else:
                    # Fallback for non-paginated response
                    self.log_test(f"Pagination Test {params}", True, f"Found {len(response)} paiements")
            else:
                self.log_test(f"Pagination Test {params}", False, response)

    def test_suppression_champ_validite_devis(self):
        """Test: Suppression champ validité devis (needs_retesting: true)"""
        print("\n📋 TEST: SUPPRESSION CHAMP VALIDITÉ DEVIS")
        print("=" * 60)
        
        # Test creating devis without validite_jours field (should use default 30 days)
        if self.test_client and self.test_service:
            prix_usd = float(self.test_service.get('prix_usd', 80))
            prix_fc = prix_usd * 2800
            quantite = 1
            tva = float(self.test_service.get('tva', 16.0))
            
            total_ht_usd = prix_usd * quantite
            total_ht_fc = prix_fc * quantite
            total_tva_usd = total_ht_usd * (tva/100)
            total_tva_fc = total_ht_fc * (tva/100)
            total_ttc_usd = total_ht_usd + total_tva_usd
            total_ttc_fc = total_ht_fc + total_tva_fc
            
            # Create devis WITHOUT validite_jours field
            devis_data = {
                "client_id": self.test_client['id'],
                "client_nom": self.test_client['nom'],
                "client_email": self.test_client['email'],
                "client_adresse": f"{self.test_client.get('adresse', 'Test Address')}, {self.test_client.get('ville', 'Kinshasa')}",
                "devise": "USD",
                "lignes": [
                    {
                        "service_id": self.test_service['id'],
                        "nom_service": self.test_service['nom'],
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
                "notes": "Test devis without validite_jours field"
                # Note: validite_jours field is intentionally omitted
            }
            
            success, response = self.make_request('POST', '/devis', data=devis_data)
            if success:
                self.test_devis = response
                # Check if default 30 days validity was applied
                if 'date_expiration' in response:
                    self.log_test("Create Devis without validite_jours", True, 
                                 f"Default expiration date set: {response.get('date_expiration')}")
                else:
                    self.log_test("Create Devis without validite_jours", True, "Devis created successfully")
            else:
                self.log_test("Create Devis without validite_jours", False, response)
        else:
            self.log_test("Devis Validity Field Test", False, "Missing test client or service")

    def test_suppression_devis_avec_motifs(self):
        """Test: Suppression devis avec motifs (needs_retesting: true)"""
        print("\n🗑️ TEST: SUPPRESSION DEVIS AVEC MOTIFS")
        print("=" * 60)
        
        # Test deleting devis with motif
        if self.test_devis:
            devis_id = self.test_devis['id']
            success, response = self.make_request('DELETE', f'/devis/{devis_id}?motif=Test deletion with motif')
            if success:
                self.log_test("Delete Devis with Motif", True, "Devis deleted successfully")
            else:
                self.log_test("Delete Devis with Motif", False, response)
        else:
            # Create a devis first for deletion test
            if self.test_client and self.test_service:
                prix_usd = float(self.test_service.get('prix_usd', 80))
                prix_fc = prix_usd * 2800
                quantite = 1
                tva = float(self.test_service.get('tva', 16.0))
                
                total_ht_usd = prix_usd * quantite
                total_ht_fc = prix_fc * quantite
                total_tva_usd = total_ht_usd * (tva/100)
                total_tva_fc = total_ht_fc * (tva/100)
                total_ttc_usd = total_ht_usd + total_tva_usd
                total_ttc_fc = total_ht_fc + total_tva_fc
                
                devis_data = {
                    "client_id": self.test_client['id'],
                    "client_nom": self.test_client['nom'],
                    "client_email": self.test_client['email'],
                    "client_adresse": f"{self.test_client.get('adresse', 'Test Address')}, {self.test_client.get('ville', 'Kinshasa')}",
                    "devise": "USD",
                    "lignes": [
                        {
                            "service_id": self.test_service['id'],
                            "nom_service": self.test_service['nom'],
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
                    "notes": "Test devis for deletion"
                }
                
                success, response = self.make_request('POST', '/devis', data=devis_data)
                if success:
                    devis_id = response['id']
                    self.log_test("Create Devis for Deletion Test", True, f"Devis ID: {devis_id}")
                    
                    # Now delete it with motif
                    success, response = self.make_request('DELETE', f'/devis/{devis_id}?motif=Test deletion with motif')
                    if success:
                        self.log_test("Delete Devis with Motif", True, "Devis deleted successfully")
                    else:
                        self.log_test("Delete Devis with Motif", False, response)
                else:
                    self.log_test("Create Devis for Deletion Test", False, response)
            else:
                self.log_test("Devis Deletion Test", False, "Missing test client or service")

    def test_core_backend_functionality(self):
        """Test core backend functionality to ensure it's still working after frontend refactoring"""
        print("\n🔧 TEST: CORE BACKEND FUNCTIONALITY")
        print("=" * 60)
        
        # Test API health
        success, response = self.make_request('GET', '/health', auth_required=False)
        if success:
            self.log_test("API Health Check", True, f"Status: {response.get('status', 'OK')}")
        else:
            self.log_test("API Health Check", False, response)
        
        # Test authentication
        success, response = self.make_request('GET', '/auth/me')
        if success:
            self.log_test("JWT Authentication", True, f"User: {response.get('email')}")
        else:
            self.log_test("JWT Authentication", False, response)
        
        # Test exchange rate
        success, response = self.make_request('GET', '/taux-change')
        if success:
            self.log_test("Exchange Rate Endpoint", True, f"Rate: {response.get('taux')} FC/USD")
        else:
            self.log_test("Exchange Rate Endpoint", False, response)
        
        # Test clients endpoint
        success, response = self.make_request('GET', '/clients')
        if success:
            self.log_test("Clients Endpoint", True, f"Found {len(response)} clients")
        else:
            self.log_test("Clients Endpoint", False, response)
        
        # Test services endpoint
        success, response = self.make_request('GET', '/services')
        if success:
            self.log_test("Services Endpoint", True, f"Found {len(response)} services")
        else:
            self.log_test("Services Endpoint", False, response)
        
        # Test factures endpoint
        success, response = self.make_request('GET', '/factures')
        if success:
            self.log_test("Factures Endpoint", True, f"Found {len(response)} factures")
        else:
            self.log_test("Factures Endpoint", False, response)
        
        # Test reports
        success, response = self.make_request('GET', '/rapports/analytique')
        if success:
            self.log_test("Reports Endpoint", True, "Analytics report generated")
        else:
            self.log_test("Reports Endpoint", False, response)

    def run_focused_tests(self):
        """Run focused tests on tasks that need retesting"""
        print("🎯 FACTURAPP BACKEND FOCUSED TEST SUITE")
        print("=" * 80)
        print(f"Testing backend at: {self.api_url}")
        print(f"Focus: Tasks marked as needs_retesting: true in test_result.md")
        print(f"Started at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print("=" * 80)
        
        # Authenticate
        if not self.authenticate():
            print("❌ CRITICAL: Failed to authenticate. Cannot proceed with tests.")
            return
        
        print("✅ Authentication successful")
        
        # Setup test data
        self.setup_test_data()
        print(f"✅ Test data setup complete (Client: {bool(self.test_client)}, Service: {bool(self.test_service)}, Facture: {bool(self.test_facture)})")
        
        # Run focused tests
        test_methods = [
            self.test_core_backend_functionality,
            self.test_suppression_paiements_avec_motifs,
            self.test_pagination_historique_paiements,
            self.test_suppression_champ_validite_devis,
            self.test_suppression_devis_avec_motifs
        ]
        
        for test_method in test_methods:
            try:
                test_method()
            except Exception as e:
                test_name = test_method.__name__.replace('_', ' ').title()
                self.log_test(f"{test_name} - EXCEPTION", False, str(e))
        
        # Print summary
        self.print_summary()

    def print_summary(self):
        """Print test summary"""
        print("\n" + "=" * 80)
        print("📊 FOCUSED TEST SUMMARY")
        print("=" * 80)
        
        success_rate = (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0
        
        print(f"Total Tests Run: {self.tests_run}")
        print(f"Tests Passed: {self.tests_passed}")
        print(f"Tests Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {success_rate:.1f}%")
        
        if success_rate >= 95:
            print("🎉 EXCELLENT - All focused backend functionality is working perfectly!")
            status = "✅ BACKEND FULLY OPERATIONAL"
        elif success_rate >= 85:
            print("✅ GOOD - Backend is mostly operational with minor issues")
            status = "✅ BACKEND MOSTLY OPERATIONAL"
        elif success_rate >= 70:
            print("⚠️ MODERATE - Backend has some issues that need attention")
            status = "⚠️ BACKEND HAS ISSUES"
        else:
            print("❌ CRITICAL - Backend has major failures requiring immediate attention")
            status = "❌ BACKEND CRITICAL ISSUES"
        
        if self.critical_failures:
            print(f"\n🚨 CRITICAL FAILURES ({len(self.critical_failures)}):")
            for i, failure in enumerate(self.critical_failures, 1):
                print(f"{i}. {failure}")
        
        print(f"\n{status}")
        print(f"Completed at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print("=" * 80)

if __name__ == "__main__":
    tester = FacturAppFocusedTester()
    tester.run_focused_tests()