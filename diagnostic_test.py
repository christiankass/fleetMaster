#!/usr/bin/env python3
"""
Diagnostic Test for FacturApp Critical Issues
Tests the three critical problems reported in test_result.md
"""

import requests
import json
import sys
from datetime import datetime

class FacturAppDiagnostic:
    def __init__(self):
        self.base_url = "https://garage-manager-12.preview.emergentagent.com"
        self.tests_run = 0
        self.tests_passed = 0
        self.admin_token = None
        self.support_token = None
        self.manager_token = None
        self.comptable_token = None
        self.user_token = None
        
        # Test results storage
        self.results = {
            "separation_user_params": {"status": "unknown", "details": []},
            "facture_permissions": {"status": "unknown", "details": []},
            "frontend_integration": {"status": "unknown", "details": []}
        }
    
    def log_test(self, test_name, success, details):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {test_name}: PASSED")
        else:
            print(f"❌ {test_name}: FAILED")
        
        if details:
            print(f"   Details: {details}")
        print()
    
    def authenticate_user(self, email, password, role_name):
        """Authenticate a user and return token"""
        try:
            response = requests.post(
                f"{self.base_url}/api/auth/login",
                json={"email": email, "password": password},
                headers={"Content-Type": "application/json"}
            )
            
            if response.status_code == 200:
                data = response.json()
                token = data.get("access_token")
                user_info = data.get("user", {})
                print(f"✅ {role_name} authentication successful: {email}")
                print(f"   Role: {user_info.get('role', 'unknown')}")
                return token
            else:
                print(f"❌ {role_name} authentication failed: {email}")
                print(f"   Status: {response.status_code}")
                print(f"   Response: {response.text}")
                return None
        except Exception as e:
            print(f"❌ {role_name} authentication error: {str(e)}")
            return None
    
    def setup_authentication(self):
        """Setup authentication for all user roles"""
        print("🔐 Setting up authentication for all user roles...")
        
        # Admin user
        self.admin_token = self.authenticate_user("admin@facturapp.com", "password123", "Admin")
        
        # Support user  
        self.support_token = self.authenticate_user("support@facturapp.rdc", "support123", "Support")
        
        # Manager user
        self.manager_token = self.authenticate_user("manager@demo.com", "manager123", "Manager")
        
        # Comptable user
        self.comptable_token = self.authenticate_user("comptable@demo.com", "comptable123", "Comptable")
        
        # Regular user
        self.user_token = self.authenticate_user("user@demo.com", "user123", "User")
        
        print(f"\n📊 Authentication Summary:")
        print(f"   Admin: {'✅' if self.admin_token else '❌'}")
        print(f"   Support: {'✅' if self.support_token else '❌'}")
        print(f"   Manager: {'✅' if self.manager_token else '❌'}")
        print(f"   Comptable: {'✅' if self.comptable_token else '❌'}")
        print(f"   User: {'✅' if self.user_token else '❌'}")
        print()
    
    def test_api_endpoint(self, endpoint, method="GET", token=None, data=None, expected_status=200):
        """Test an API endpoint"""
        headers = {"Content-Type": "application/json"}
        if token:
            headers["Authorization"] = f"Bearer {token}"
        
        try:
            if method == "GET":
                response = requests.get(f"{self.base_url}{endpoint}", headers=headers)
            elif method == "POST":
                response = requests.post(f"{self.base_url}{endpoint}", json=data, headers=headers)
            elif method == "PUT":
                response = requests.put(f"{self.base_url}{endpoint}", json=data, headers=headers)
            elif method == "DELETE":
                response = requests.delete(f"{self.base_url}{endpoint}", headers=headers)
            
            success = response.status_code == expected_status
            
            try:
                response_data = response.json()
            except:
                response_data = response.text
            
            return {
                "success": success,
                "status_code": response.status_code,
                "data": response_data,
                "expected_status": expected_status
            }
        except Exception as e:
            return {
                "success": False,
                "status_code": 0,
                "data": f"Exception: {str(e)}",
                "expected_status": expected_status
            }
    
    def test_separation_user_params(self):
        """TEST 1: Validation endpoint GET /api/users and permissions separation"""
        print("🎯 TEST 1: SÉPARATION UTILISATEUR/PARAMÈTRES")
        print("=" * 60)
        
        details = []
        all_passed = True
        
        # Test 1.1: GET /api/users with Admin (should work)
        print("1.1 Testing GET /api/users with Admin...")
        result = self.test_api_endpoint("/api/users", "GET", self.admin_token, expected_status=200)
        if result["success"]:
            users_count = len(result["data"]) if isinstance(result["data"], list) else 0
            details.append(f"✅ Admin can access GET /api/users ({users_count} users found)")
            print(f"   ✅ Admin access successful - {users_count} users returned")
        else:
            details.append(f"❌ Admin cannot access GET /api/users - Status: {result['status_code']}")
            print(f"   ❌ Admin access failed - Status: {result['status_code']}")
            print(f"   Response: {result['data']}")
            all_passed = False
        
        # Test 1.2: GET /api/users with Support (should work according to admin_support())
        print("\n1.2 Testing GET /api/users with Support...")
        if self.support_token:
            result = self.test_api_endpoint("/api/users", "GET", self.support_token, expected_status=200)
            if result["success"]:
                users_count = len(result["data"]) if isinstance(result["data"], list) else 0
                details.append(f"✅ Support can access GET /api/users ({users_count} users found)")
                print(f"   ✅ Support access successful - {users_count} users returned")
            else:
                details.append(f"❌ Support cannot access GET /api/users - Status: {result['status_code']}")
                print(f"   ❌ Support access failed - Status: {result['status_code']}")
                print(f"   Response: {result['data']}")
                all_passed = False
        else:
            details.append("❌ Support user not authenticated - cannot test")
            print("   ❌ Support user not authenticated")
            all_passed = False
        
        # Test 1.3: GET /api/users with Manager (should be blocked 403)
        print("\n1.3 Testing GET /api/users with Manager (should be 403)...")
        if self.manager_token:
            result = self.test_api_endpoint("/api/users", "GET", self.manager_token, expected_status=403)
            if result["success"]:
                details.append("✅ Manager correctly blocked from GET /api/users (403)")
                print("   ✅ Manager correctly blocked (403)")
            else:
                details.append(f"❌ Manager access issue - Expected 403, got {result['status_code']}")
                print(f"   ❌ Expected 403, got {result['status_code']}")
                print(f"   Response: {result['data']}")
                all_passed = False
        else:
            details.append("❌ Manager user not authenticated - cannot test")
            print("   ❌ Manager user not authenticated")
            all_passed = False
        
        # Test 1.4: Test parameters endpoints (should exist for Support)
        print("\n1.4 Testing /api/parametres endpoints...")
        if self.support_token:
            # Test GET /api/parametres
            result = self.test_api_endpoint("/api/parametres", "GET", self.support_token, expected_status=200)
            if result["success"]:
                details.append("✅ Support can access GET /api/parametres")
                print("   ✅ GET /api/parametres accessible by Support")
            else:
                details.append(f"❌ GET /api/parametres failed - Status: {result['status_code']}")
                print(f"   ❌ GET /api/parametres failed - Status: {result['status_code']}")
                if result['status_code'] == 404:
                    details.append("⚠️ Endpoint /api/parametres may not exist")
                    print("   ⚠️ Endpoint may not exist (404)")
        
        # Test 1.5: Admin should be blocked from /api/parametres (support_only)
        print("\n1.5 Testing Admin blocked from /api/parametres...")
        if self.admin_token:
            result = self.test_api_endpoint("/api/parametres", "GET", self.admin_token, expected_status=403)
            if result["success"]:
                details.append("✅ Admin correctly blocked from /api/parametres (403)")
                print("   ✅ Admin correctly blocked from parameters")
            else:
                details.append(f"❌ Admin access to parameters - Expected 403, got {result['status_code']}")
                print(f"   ❌ Expected 403, got {result['status_code']}")
                if result['status_code'] == 404:
                    details.append("⚠️ Endpoint /api/parametres may not exist")
                    print("   ⚠️ Endpoint may not exist (404)")
                all_passed = False
        
        self.results["separation_user_params"]["status"] = "working" if all_passed else "failed"
        self.results["separation_user_params"]["details"] = details
        
        print(f"\n📊 TEST 1 SUMMARY: {'✅ PASSED' if all_passed else '❌ FAILED'}")
        for detail in details:
            print(f"   {detail}")
        print()
    
    def test_facture_permissions(self):
        """TEST 2: Validation permissions factures and validation logic"""
        print("🎯 TEST 2: PERMISSIONS ET VALIDATION FACTURES")
        print("=" * 60)
        
        details = []
        all_passed = True
        
        # Test 2.1: GET /api/factures with different roles
        print("2.1 Testing GET /api/factures permissions...")
        
        # Admin should have access
        if self.admin_token:
            result = self.test_api_endpoint("/api/factures", "GET", self.admin_token, expected_status=200)
            if result["success"]:
                factures_count = len(result["data"]) if isinstance(result["data"], list) else 0
                details.append(f"✅ Admin can access GET /api/factures ({factures_count} factures)")
                print(f"   ✅ Admin access successful - {factures_count} factures")
            else:
                details.append(f"❌ Admin cannot access GET /api/factures - Status: {result['status_code']}")
                print(f"   ❌ Admin access failed - Status: {result['status_code']}")
                all_passed = False
        
        # Manager should have access
        if self.manager_token:
            result = self.test_api_endpoint("/api/factures", "GET", self.manager_token, expected_status=200)
            if result["success"]:
                details.append("✅ Manager can access GET /api/factures")
                print("   ✅ Manager access successful")
            else:
                details.append(f"❌ Manager cannot access GET /api/factures - Status: {result['status_code']}")
                print(f"   ❌ Manager access failed - Status: {result['status_code']}")
                all_passed = False
        
        # Comptable should have access
        if self.comptable_token:
            result = self.test_api_endpoint("/api/factures", "GET", self.comptable_token, expected_status=200)
            if result["success"]:
                details.append("✅ Comptable can access GET /api/factures")
                print("   ✅ Comptable access successful")
            else:
                details.append(f"❌ Comptable cannot access GET /api/factures - Status: {result['status_code']}")
                print(f"   ❌ Comptable access failed - Status: {result['status_code']}")
                all_passed = False
        
        # Regular user should be blocked (403)
        if self.user_token:
            result = self.test_api_endpoint("/api/factures", "GET", self.user_token, expected_status=403)
            if result["success"]:
                details.append("✅ Regular user correctly blocked from GET /api/factures (403)")
                print("   ✅ Regular user correctly blocked")
            else:
                details.append(f"❌ Regular user access issue - Expected 403, got {result['status_code']}")
                print(f"   ❌ Expected 403, got {result['status_code']}")
                all_passed = False
        
        # Test 2.2: Test comptable permissions for creating clients/products
        print("\n2.2 Testing Comptable permissions for clients/products...")
        
        if self.comptable_token:
            # Test creating client
            client_data = {
                "nom": "Test Client Comptable",
                "email": "test.comptable@example.com",
                "telephone": "+243123456789",
                "adresse": "Test Address",
                "ville": "Kinshasa",
                "pays": "RDC"
            }
            
            result = self.test_api_endpoint("/api/clients", "POST", self.comptable_token, client_data, expected_status=200)
            if result["success"]:
                details.append("✅ Comptable can create clients")
                print("   ✅ Comptable can create clients")
            else:
                if result["status_code"] == 403:
                    details.append("❌ Comptable cannot create clients (403 Permissions insuffisantes)")
                    print("   ❌ Comptable blocked from creating clients (403)")
                    all_passed = False
                else:
                    details.append(f"❌ Comptable client creation failed - Status: {result['status_code']}")
                    print(f"   ❌ Client creation failed - Status: {result['status_code']}")
                    all_passed = False
            
            # Test creating product
            product_data = {
                "nom": "Test Product Comptable",
                "description": "Test product for comptable",
                "prix_usd": 100.0,
                "unite": "unité",
                "tva": 16.0,
                "actif": True
            }
            
            result = self.test_api_endpoint("/api/produits", "POST", self.comptable_token, product_data, expected_status=200)
            if result["success"]:
                details.append("✅ Comptable can create products")
                print("   ✅ Comptable can create products")
            else:
                if result["status_code"] == 403:
                    details.append("❌ Comptable cannot create products (403 Permissions insuffisantes)")
                    print("   ❌ Comptable blocked from creating products (403)")
                    all_passed = False
                else:
                    details.append(f"❌ Comptable product creation failed - Status: {result['status_code']}")
                    print(f"   ❌ Product creation failed - Status: {result['status_code']}")
                    all_passed = False
        
        # Test 2.3: Test facture cancellation/deletion validation
        print("\n2.3 Testing facture cancellation/deletion validation...")
        
        # First, get existing factures to test with
        if self.admin_token:
            result = self.test_api_endpoint("/api/factures", "GET", self.admin_token, expected_status=200)
            if result["success"] and isinstance(result["data"], list) and len(result["data"]) > 0:
                test_facture = result["data"][0]
                facture_id = test_facture.get("id")
                facture_status = test_facture.get("statut", "unknown")
                
                print(f"   Testing with facture {facture_id} (status: {facture_status})")
                
                # Test cancellation
                if facture_status == "payee":
                    # Should prevent cancellation of paid invoices
                    result = self.test_api_endpoint(f"/api/factures/{facture_id}/annuler?motif=Test", "POST", self.admin_token, expected_status=400)
                    if result["success"]:
                        details.append("✅ Paid facture cancellation correctly prevented")
                        print("   ✅ Paid facture cancellation correctly prevented")
                    else:
                        details.append(f"❌ Paid facture cancellation validation failed - Status: {result['status_code']}")
                        print(f"   ❌ Paid facture cancellation should be prevented - Status: {result['status_code']}")
                        all_passed = False
                else:
                    # Should allow cancellation of non-paid invoices
                    result = self.test_api_endpoint(f"/api/factures/{facture_id}/annuler?motif=Test cancellation", "POST", self.admin_token, expected_status=200)
                    if result["success"]:
                        details.append("✅ Non-paid facture cancellation works")
                        print("   ✅ Non-paid facture cancellation works")
                    else:
                        details.append(f"❌ Non-paid facture cancellation failed - Status: {result['status_code']}")
                        print(f"   ❌ Non-paid facture cancellation failed - Status: {result['status_code']}")
                        all_passed = False
            else:
                details.append("⚠️ No factures found to test cancellation/deletion")
                print("   ⚠️ No factures found for testing")
        
        self.results["facture_permissions"]["status"] = "working" if all_passed else "failed"
        self.results["facture_permissions"]["details"] = details
        
        print(f"\n📊 TEST 2 SUMMARY: {'✅ PASSED' if all_passed else '❌ FAILED'}")
        for detail in details:
            print(f"   {detail}")
        print()
    
    def test_frontend_integration(self):
        """TEST 3: État de l'application frontend"""
        print("🎯 TEST 3: INTÉGRATION FRONTEND")
        print("=" * 60)
        
        details = []
        all_passed = True
        
        # Test 3.1: Basic API health check
        print("3.1 Testing basic API health...")
        result = self.test_api_endpoint("/api/test", "GET", expected_status=200)
        if result["success"]:
            details.append("✅ Backend API is accessible")
            print("   ✅ Backend API accessible")
        else:
            details.append(f"❌ Backend API not accessible - Status: {result['status_code']}")
            print(f"   ❌ Backend API not accessible - Status: {result['status_code']}")
            all_passed = False
        
        # Test 3.2: Dashboard data endpoints
        print("\n3.2 Testing dashboard data endpoints...")
        
        if self.admin_token:
            # Test clients endpoint
            result = self.test_api_endpoint("/api/clients", "GET", self.admin_token, expected_status=200)
            if result["success"]:
                clients_count = len(result["data"]) if isinstance(result["data"], list) else 0
                details.append(f"✅ Clients data available ({clients_count} clients)")
                print(f"   ✅ Clients: {clients_count} found")
            else:
                details.append(f"❌ Clients data not available - Status: {result['status_code']}")
                print(f"   ❌ Clients data failed - Status: {result['status_code']}")
                all_passed = False
            
            # Test products endpoint
            result = self.test_api_endpoint("/api/produits", "GET", self.admin_token, expected_status=200)
            if result["success"]:
                products_count = len(result["data"]) if isinstance(result["data"], list) else 0
                details.append(f"✅ Products data available ({products_count} products)")
                print(f"   ✅ Products: {products_count} found")
            else:
                details.append(f"❌ Products data not available - Status: {result['status_code']}")
                print(f"   ❌ Products data failed - Status: {result['status_code']}")
                all_passed = False
            
            # Test factures endpoint
            result = self.test_api_endpoint("/api/factures", "GET", self.admin_token, expected_status=200)
            if result["success"]:
                factures_count = len(result["data"]) if isinstance(result["data"], list) else 0
                details.append(f"✅ Factures data available ({factures_count} factures)")
                print(f"   ✅ Factures: {factures_count} found")
            else:
                details.append(f"❌ Factures data not available - Status: {result['status_code']}")
                print(f"   ❌ Factures data failed - Status: {result['status_code']}")
                all_passed = False
            
            # Test statistics endpoint
            result = self.test_api_endpoint("/api/stats", "GET", self.admin_token, expected_status=200)
            if result["success"]:
                stats_data = result["data"]
                if isinstance(stats_data, dict):
                    total_clients = stats_data.get("total_clients", 0)
                    total_produits = stats_data.get("total_produits", 0)
                    taux_change = stats_data.get("taux_change_actuel", 0)
                    details.append(f"✅ Statistics available (clients: {total_clients}, produits: {total_produits}, taux: {taux_change})")
                    print(f"   ✅ Statistics: clients={total_clients}, produits={total_produits}, taux={taux_change}")
                else:
                    details.append("⚠️ Statistics data format unexpected")
                    print("   ⚠️ Statistics data format unexpected")
            else:
                details.append(f"❌ Statistics not available - Status: {result['status_code']}")
                print(f"   ❌ Statistics failed - Status: {result['status_code']}")
                all_passed = False
        
        # Test 3.3: Exchange rate endpoint
        print("\n3.3 Testing exchange rate endpoint...")
        result = self.test_api_endpoint("/api/taux-change", "GET", expected_status=200)
        if result["success"]:
            taux_data = result["data"]
            if isinstance(taux_data, dict):
                taux = taux_data.get("taux", 0)
                details.append(f"✅ Exchange rate available ({taux} FC/USD)")
                print(f"   ✅ Exchange rate: {taux} FC/USD")
            else:
                details.append("⚠️ Exchange rate data format unexpected")
                print("   ⚠️ Exchange rate data format unexpected")
        else:
            details.append(f"❌ Exchange rate not available - Status: {result['status_code']}")
            print(f"   ❌ Exchange rate failed - Status: {result['status_code']}")
            all_passed = False
        
        self.results["frontend_integration"]["status"] = "working" if all_passed else "failed"
        self.results["frontend_integration"]["details"] = details
        
        print(f"\n📊 TEST 3 SUMMARY: {'✅ PASSED' if all_passed else '❌ FAILED'}")
        for detail in details:
            print(f"   {detail}")
        print()
    
    def run_diagnostic(self):
        """Run complete diagnostic"""
        print("🚀 FACTURAPP DIAGNOSTIC TEST - CRITICAL ISSUES")
        print("=" * 80)
        print(f"🌐 Backend URL: {self.base_url}")
        print(f"⏰ Test Time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print("=" * 80)
        
        # Setup authentication
        self.setup_authentication()
        
        # Run the three critical tests
        self.test_separation_user_params()
        self.test_facture_permissions()
        self.test_frontend_integration()
        
        # Final summary
        print("🎯 DIAGNOSTIC SUMMARY")
        print("=" * 80)
        
        total_issues = 0
        
        for test_name, result in self.results.items():
            status = result["status"]
            if status == "working":
                print(f"✅ {test_name.upper().replace('_', ' ')}: WORKING")
            elif status == "failed":
                print(f"❌ {test_name.upper().replace('_', ' ')}: FAILED")
                total_issues += 1
            else:
                print(f"⚠️ {test_name.upper().replace('_', ' ')}: UNKNOWN")
                total_issues += 1
        
        print(f"\n📊 Tests Run: {self.tests_run}")
        print(f"✅ Tests Passed: {self.tests_passed}")
        print(f"❌ Tests Failed: {self.tests_run - self.tests_passed}")
        if self.tests_run > 0:
            print(f"🎯 Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        else:
            print("🎯 Success Rate: N/A (no tests run)")
        
        if total_issues == 0:
            print(f"\n🎉 ALL CRITICAL ISSUES RESOLVED!")
            print("The reported problems appear to be false positives or have been fixed.")
        else:
            print(f"\n⚠️ {total_issues} CRITICAL ISSUE(S) CONFIRMED")
            print("These issues require immediate attention from the main agent.")
        
        print("=" * 80)
        
        return self.results

if __name__ == "__main__":
    diagnostic = FacturAppDiagnostic()
    results = diagnostic.run_diagnostic()
    
    # Exit with appropriate code
    if all(result["status"] == "working" for result in results.values()):
        sys.exit(0)  # All tests passed
    else:
        sys.exit(1)  # Some tests failed