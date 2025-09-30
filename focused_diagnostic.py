#!/usr/bin/env python3
"""
Focused Diagnostic Test for FacturApp Critical Issues
Tests the specific problems mentioned in the review request
"""

import requests
import json
import sys
from datetime import datetime

class FacturAppFocusedDiagnostic:
    def __init__(self):
        self.base_url = "https://garage-manager-12.preview.emergentagent.com"
        self.admin_token = None
        self.support_token = None
        self.manager_token = None
        self.comptable_token = None
        self.user_token = None
        
        # Test results
        self.issues_found = []
        self.issues_resolved = []
    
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
                print(f"✅ {role_name} authenticated: {email}")
                return token
            else:
                print(f"❌ {role_name} authentication failed: {email} - {response.status_code}")
                return None
        except Exception as e:
            print(f"❌ {role_name} authentication error: {str(e)}")
            return None
    
    def setup_authentication(self):
        """Setup authentication for all user roles"""
        print("🔐 Setting up authentication...")
        
        self.admin_token = self.authenticate_user("admin@facturapp.com", "password123", "Admin")
        self.support_token = self.authenticate_user("support@facturapp.rdc", "support123", "Support")
        self.manager_token = self.authenticate_user("manager@demo.com", "manager123", "Manager")
        self.comptable_token = self.authenticate_user("comptable@demo.com", "comptable123", "Comptable")
        self.user_token = self.authenticate_user("user@demo.com", "user123", "User")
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
            
            try:
                response_data = response.json()
            except:
                response_data = response.text
            
            return {
                "success": response.status_code == expected_status,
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
    
    def test_issue_1_get_users_endpoint(self):
        """Test Issue 1: GET /api/users endpoint existence and permissions"""
        print("🔍 ISSUE 1: GET /api/users ENDPOINT VALIDATION")
        print("-" * 50)
        
        # Test with Admin (should work)
        print("Testing GET /api/users with Admin...")
        result = self.test_api_endpoint("/api/users", "GET", self.admin_token, expected_status=200)
        if result["success"]:
            users_count = len(result["data"]) if isinstance(result["data"], list) else 0
            print(f"✅ Admin can access GET /api/users - {users_count} users found")
            self.issues_resolved.append("Admin can access GET /api/users endpoint")
        else:
            print(f"❌ Admin cannot access GET /api/users - Status: {result['status_code']}")
            if result['status_code'] == 405:
                self.issues_found.append("GET /api/users returns 405 Method Not Allowed")
            elif result['status_code'] == 404:
                self.issues_found.append("GET /api/users endpoint does not exist (404)")
            else:
                self.issues_found.append(f"GET /api/users fails with status {result['status_code']}")
        
        # Test with Support (should work according to admin_support())
        print("Testing GET /api/users with Support...")
        if self.support_token:
            result = self.test_api_endpoint("/api/users", "GET", self.support_token, expected_status=200)
            if result["success"]:
                users_count = len(result["data"]) if isinstance(result["data"], list) else 0
                print(f"✅ Support can access GET /api/users - {users_count} users found")
                self.issues_resolved.append("Support can access GET /api/users endpoint")
            else:
                print(f"❌ Support cannot access GET /api/users - Status: {result['status_code']}")
                if result['status_code'] == 405:
                    self.issues_found.append("Support gets 405 Method Not Allowed for GET /api/users")
                else:
                    self.issues_found.append(f"Support cannot access GET /api/users (status {result['status_code']})")
        
        # Test with Manager (should be blocked)
        print("Testing GET /api/users with Manager (should be 403)...")
        if self.manager_token:
            result = self.test_api_endpoint("/api/users", "GET", self.manager_token, expected_status=403)
            if result["success"]:
                print("✅ Manager correctly blocked from GET /api/users (403)")
                self.issues_resolved.append("Manager correctly blocked from GET /api/users")
            else:
                print(f"❌ Manager permission issue - Expected 403, got {result['status_code']}")
                self.issues_found.append(f"Manager permission issue for GET /api/users (got {result['status_code']} instead of 403)")
        
        print()
    
    def test_issue_2_facture_permissions(self):
        """Test Issue 2: Facture permissions and validation"""
        print("🔍 ISSUE 2: FACTURE PERMISSIONS AND VALIDATION")
        print("-" * 50)
        
        # Test comptable permissions for creating clients
        print("Testing Comptable permissions for creating clients...")
        if self.comptable_token:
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
                print("✅ Comptable can create clients")
                self.issues_resolved.append("Comptable can create clients")
            else:
                if result["status_code"] == 403:
                    print("❌ Comptable cannot create clients (403 Permissions insuffisantes)")
                    self.issues_found.append("Comptable cannot create clients (403 Permissions insuffisantes)")
                else:
                    print(f"❌ Comptable client creation failed - Status: {result['status_code']}")
                    self.issues_found.append(f"Comptable client creation failed (status {result['status_code']})")
        
        # Test comptable permissions for creating products
        print("Testing Comptable permissions for creating products...")
        if self.comptable_token:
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
                print("✅ Comptable can create products")
                self.issues_resolved.append("Comptable can create products")
            else:
                if result["status_code"] == 403:
                    print("❌ Comptable cannot create products (403 Permissions insuffisantes)")
                    self.issues_found.append("Comptable cannot create products (403 Permissions insuffisantes)")
                else:
                    print(f"❌ Comptable product creation failed - Status: {result['status_code']}")
                    self.issues_found.append(f"Comptable product creation failed (status {result['status_code']})")
        
        # Test regular user access to factures (should be blocked)
        print("Testing regular user access to /api/factures (should be 403)...")
        if self.user_token:
            result = self.test_api_endpoint("/api/factures", "GET", self.user_token, expected_status=403)
            if result["success"]:
                print("✅ Regular user correctly blocked from /api/factures (403)")
                self.issues_resolved.append("Regular user correctly blocked from /api/factures")
            else:
                print(f"❌ Regular user access issue - Expected 403, got {result['status_code']}")
                if result["status_code"] == 200:
                    self.issues_found.append("Regular user can access /api/factures (should be 403)")
                else:
                    self.issues_found.append(f"Regular user factures access unexpected status {result['status_code']}")
        
        print()
    
    def test_issue_3_frontend_data_loading(self):
        """Test Issue 3: Frontend data loading"""
        print("🔍 ISSUE 3: FRONTEND DATA LOADING")
        print("-" * 50)
        
        # Test basic API health
        print("Testing basic API health...")
        result = self.test_api_endpoint("/api/test", "GET", expected_status=200)
        if result["success"]:
            print("✅ Backend API is accessible")
            self.issues_resolved.append("Backend API is accessible")
        else:
            print(f"❌ Backend API not accessible - Status: {result['status_code']}")
            self.issues_found.append(f"Backend API not accessible (status {result['status_code']})")
        
        # Test dashboard data with admin token
        if self.admin_token:
            print("Testing dashboard data endpoints...")
            
            # Test clients
            result = self.test_api_endpoint("/api/clients", "GET", self.admin_token, expected_status=200)
            if result["success"]:
                clients_count = len(result["data"]) if isinstance(result["data"], list) else 0
                print(f"✅ Clients data available ({clients_count} clients)")
                self.issues_resolved.append(f"Clients data loads correctly ({clients_count} clients)")
            else:
                print(f"❌ Clients data not available - Status: {result['status_code']}")
                self.issues_found.append(f"Clients data not loading (status {result['status_code']})")
            
            # Test products
            result = self.test_api_endpoint("/api/produits", "GET", self.admin_token, expected_status=200)
            if result["success"]:
                products_count = len(result["data"]) if isinstance(result["data"], list) else 0
                print(f"✅ Products data available ({products_count} products)")
                self.issues_resolved.append(f"Products data loads correctly ({products_count} products)")
            else:
                print(f"❌ Products data not available - Status: {result['status_code']}")
                self.issues_found.append(f"Products data not loading (status {result['status_code']})")
            
            # Test statistics
            result = self.test_api_endpoint("/api/stats", "GET", self.admin_token, expected_status=200)
            if result["success"]:
                stats_data = result["data"]
                if isinstance(stats_data, dict):
                    total_clients = stats_data.get("total_clients", 0)
                    total_produits = stats_data.get("total_produits", 0)
                    taux_change = stats_data.get("taux_change_actuel", 0)
                    
                    if total_clients == 0 and total_produits == 0:
                        print("⚠️ Statistics show 0 for all values - potential frontend loading issue")
                        self.issues_found.append("Statistics show 0 values - frontend may not be loading data correctly")
                    else:
                        print(f"✅ Statistics available (clients: {total_clients}, produits: {total_produits}, taux: {taux_change})")
                        self.issues_resolved.append(f"Statistics load correctly (clients: {total_clients}, produits: {total_produits})")
                else:
                    print("⚠️ Statistics data format unexpected")
                    self.issues_found.append("Statistics data format unexpected")
            else:
                print(f"❌ Statistics not available - Status: {result['status_code']}")
                self.issues_found.append(f"Statistics not loading (status {result['status_code']})")
        
        print()
    
    def run_diagnostic(self):
        """Run focused diagnostic on the three critical issues"""
        print("🚀 FACTURAPP FOCUSED DIAGNOSTIC - CRITICAL ISSUES")
        print("=" * 80)
        print(f"🌐 Backend URL: {self.base_url}")
        print(f"⏰ Test Time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print("=" * 80)
        
        # Setup authentication
        self.setup_authentication()
        
        # Test the three specific issues
        self.test_issue_1_get_users_endpoint()
        self.test_issue_2_facture_permissions()
        self.test_issue_3_frontend_data_loading()
        
        # Final summary
        print("🎯 DIAGNOSTIC RESULTS")
        print("=" * 80)
        
        print("✅ ISSUES RESOLVED:")
        if self.issues_resolved:
            for issue in self.issues_resolved:
                print(f"   ✅ {issue}")
        else:
            print("   (None)")
        
        print("\n❌ ISSUES CONFIRMED:")
        if self.issues_found:
            for issue in self.issues_found:
                print(f"   ❌ {issue}")
        else:
            print("   (None)")
        
        print(f"\n📊 SUMMARY:")
        print(f"   Issues Resolved: {len(self.issues_resolved)}")
        print(f"   Issues Confirmed: {len(self.issues_found)}")
        
        if len(self.issues_found) == 0:
            print(f"\n🎉 ALL REPORTED ISSUES APPEAR TO BE RESOLVED!")
            print("The problems mentioned in the review request may be false positives or have been fixed.")
        else:
            print(f"\n⚠️ {len(self.issues_found)} CRITICAL ISSUE(S) CONFIRMED")
            print("These issues require immediate attention from the main agent.")
        
        print("=" * 80)
        
        return {
            "issues_resolved": self.issues_resolved,
            "issues_found": self.issues_found,
            "total_resolved": len(self.issues_resolved),
            "total_found": len(self.issues_found)
        }

if __name__ == "__main__":
    diagnostic = FacturAppFocusedDiagnostic()
    results = diagnostic.run_diagnostic()
    
    # Exit with appropriate code
    if results["total_found"] == 0:
        sys.exit(0)  # All issues resolved
    else:
        sys.exit(1)  # Some issues confirmed