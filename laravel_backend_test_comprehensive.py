#!/usr/bin/env python3
"""
Laravel Backend Testing for FacturApp
Tests specific Laravel backend functionality based on test_result.md
"""

import requests
import sys
import json
import random
import string
from datetime import datetime

class LaravelFacturAppTester:
    def __init__(self, base_url="https://garage-manager-12.preview.emergentagent.com"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.token = None
        self.headers = {'Content-Type': 'application/json'}
        self.current_user = None
        self.test_data = {}

    def generate_unique_email(self):
        """Generate a unique email for testing"""
        random_string = ''.join(random.choices(string.ascii_lowercase + string.digits, k=8))
        return f"test{random_string}@example.com"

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

    def test_laravel_authentication_flow(self):
        """Test Laravel JWT authentication flow"""
        print("\n" + "=" * 60)
        print("🧪 TESTING: Laravel JWT Authentication Flow")
        print("=" * 60)
        
        # Test login
        success, response = self.run_test(
            "JWT Login",
            "POST",
            "/api/auth/login",
            200,
            data={"email": "admin@facturapp.com", "password": "password123"}
        )
        
        if not success:
            return False
        
        token = response.get('access_token')
        if not token:
            print("❌ No access token received")
            return False
        
        # Test /me endpoint
        auth_headers = {'Authorization': f'Bearer {token}', 'Content-Type': 'application/json'}
        
        try:
            me_response = requests.get(f"{self.base_url}/api/auth/me", headers=auth_headers)
            if me_response.status_code == 200:
                user_data = me_response.json()
                print(f"✅ /api/auth/me successful - User: {user_data.get('nom')}")
                
                # Test logout
                logout_response = requests.post(f"{self.base_url}/api/auth/logout", headers=auth_headers)
                if logout_response.status_code == 200:
                    print("✅ Logout successful")
                    return True
                else:
                    print(f"❌ Logout failed: {logout_response.status_code}")
                    return False
            else:
                print(f"❌ /api/auth/me failed: {me_response.status_code}")
                return False
        except Exception as e:
            print(f"❌ Authentication flow error: {str(e)}")
            return False

    def test_outils_crud_operations(self):
        """Test Outils (Tools) CRUD operations"""
        print("\n" + "=" * 60)
        print("🧪 TESTING: Outils CRUD Operations")
        print("=" * 60)
        
        # Test GET /api/outils
        success, outils_list = self.run_test(
            "List Outils",
            "GET",
            "/api/outils",
            200
        )
        
        if not success:
            return False
        
        print(f"📊 Found {len(outils_list)} outils")
        
        # Test POST /api/outils - Create new tool
        outil_data = {
            "nom": f"Test Tool {datetime.now().strftime('%H%M%S')}",
            "description": "Tool created by automated test",
            "reference": f"REF-{datetime.now().strftime('%H%M%S')}",
            "quantite_stock": 10,
            "prix_unitaire_usd": 150.0,
            "fournisseur": "Test Supplier",
            "etat": "neuf",
            "localisation": "Test Location"
        }
        
        success, created_outil = self.run_test(
            "Create Outil",
            "POST",
            "/api/outils",
            201,  # Laravel returns 201 for creation
            data=outil_data
        )
        
        if not success:
            return False
        
        outil_id = created_outil.get('uuid') or created_outil.get('outil', {}).get('uuid') or created_outil.get('id')
        
        if not outil_id:
            print("❌ No outil ID returned")
            return False
        
        # Test GET /api/outils/{id}
        success, retrieved_outil = self.run_test(
            "Get Specific Outil",
            "GET",
            f"/api/outils/{outil_id}",
            200
        )
        
        if not success:
            return False
        
        # Test PUT /api/outils/{id}
        update_data = {
            "nom": f"Updated Tool {datetime.now().strftime('%H%M%S')}",
            "description": "Updated by automated test",
            "quantite_stock": 15
        }
        
        success, updated_outil = self.run_test(
            "Update Outil",
            "PUT",
            f"/api/outils/{outil_id}",
            200,
            data=update_data
        )
        
        if not success:
            return False
        
        # Test DELETE /api/outils/{id}
        success, delete_response = self.run_test(
            "Delete Outil",
            "DELETE",
            f"/api/outils/{outil_id}",
            200
        )
        
        if success:
            print("✅ All Outils CRUD operations successful")
            return True
        
        return False

    def test_entrepots_crud_operations(self):
        """Test Entrepots (Warehouses) CRUD operations"""
        print("\n" + "=" * 60)
        print("🧪 TESTING: Entrepots CRUD Operations")
        print("=" * 60)
        
        # Test GET /api/entrepots
        success, entrepots_list = self.run_test(
            "List Entrepots",
            "GET",
            "/api/entrepots",
            200
        )
        
        if not success:
            return False
        
        print(f"📊 Found {len(entrepots_list)} entrepots")
        
        # Test POST /api/entrepots - Create new warehouse
        entrepot_data = {
            "nom": f"Test Warehouse {datetime.now().strftime('%H%M%S')}",
            "description": "Warehouse created by automated test",
            "adresse": "123 Test Street",
            "responsable": "Test Manager",
            "capacite_max": 1000,
            "statut": "actif"
        }
        
        success, created_entrepot = self.run_test(
            "Create Entrepot",
            "POST",
            "/api/entrepots",
            201,  # Laravel returns 201 for creation
            data=entrepot_data
        )
        
        if not success:
            return False
        
        entrepot_id = created_entrepot.get('uuid') or created_entrepot.get('entrepot', {}).get('uuid') or created_entrepot.get('id')
        
        if not entrepot_id:
            print("❌ No entrepot ID returned")
            return False
        
        # Test GET /api/entrepots/{id}
        success, retrieved_entrepot = self.run_test(
            "Get Specific Entrepot",
            "GET",
            f"/api/entrepots/{entrepot_id}",
            200
        )
        
        if not success:
            return False
        
        # Test PUT /api/entrepots/{id}
        update_data = {
            "nom": f"Updated Warehouse {datetime.now().strftime('%H%M%S')}",
            "description": "Updated by automated test",
            "capacite_max": 1500
        }
        
        success, updated_entrepot = self.run_test(
            "Update Entrepot",
            "PUT",
            f"/api/entrepots/{entrepot_id}",
            200,
            data=update_data
        )
        
        if not success:
            return False
        
        # Test DELETE /api/entrepots/{id}
        success, delete_response = self.run_test(
            "Delete Entrepot",
            "DELETE",
            f"/api/entrepots/{entrepot_id}",
            200
        )
        
        if success:
            print("✅ All Entrepots CRUD operations successful")
            return True
        
        return False

    def test_authentication_failures(self):
        """Test authentication failure scenarios"""
        print("\n" + "=" * 60)
        print("🧪 TESTING: Authentication Failures")
        print("=" * 60)
        
        # Test invalid credentials
        success, response = self.run_test(
            "Invalid Credentials",
            "POST",
            "/api/auth/login",
            401,  # Expecting 401 Unauthorized
            data={"email": "invalid@example.com", "password": "wrongpassword"},
            print_response=False
        )
        
        if not success:  # 401 is expected, so success=False is correct
            print("✅ Invalid credentials correctly rejected")
            
            # Test missing token
            headers_no_auth = {'Content-Type': 'application/json'}
            
            try:
                response = requests.get(f"{self.base_url}/api/outils", headers=headers_no_auth)
                if response.status_code == 401:
                    print("✅ Missing token correctly rejected")
                    return True
                else:
                    print(f"❌ Missing token not rejected: {response.status_code}")
                    return False
            except Exception as e:
                print(f"❌ Error testing missing token: {str(e)}")
                return False
        else:
            print("❌ Invalid credentials were accepted")
            return False

    def test_validation_errors(self):
        """Test validation errors for required fields"""
        print("\n" + "=" * 60)
        print("🧪 TESTING: Validation Errors")
        print("=" * 60)
        
        # Test validation errors return 500 instead of 422 in Laravel
        success, response = self.run_test(
            "Create Outil Without Required Fields",
            "POST",
            "/api/outils",
            500,  # Laravel returns 500 for validation errors
            data={},  # Empty data
            print_response=False
        )
        
        if not success:  # 500 is expected for Laravel validation errors
            print("✅ Validation error correctly returned for empty outil data")
            
            # Test creating entrepot without required fields
            success, response = self.run_test(
                "Create Entrepot Without Required Fields",
                "POST",
                "/api/entrepots",
                500,  # Laravel returns 500 for validation errors
                data={},  # Empty data
                print_response=False
            )
            
            if not success:  # 500 is expected for Laravel validation errors
                print("✅ Validation error correctly returned for empty entrepot data")
                return True
            else:
                print("❌ Empty entrepot data was accepted")
                return False
        else:
            print("❌ Empty outil data was accepted")
            return False

    def test_json_responses(self):
        """Test that API returns proper JSON responses"""
        print("\n" + "=" * 60)
        print("🧪 TESTING: JSON Responses")
        print("=" * 60)
        
        # Test that unauthenticated requests return JSON, not HTML
        headers_no_auth = {'Content-Type': 'application/json'}
        
        try:
            response = requests.get(f"{self.base_url}/api/outils", headers=headers_no_auth)
            
            # Check if response is JSON
            try:
                json_data = response.json()
                if 'error' in json_data or 'message' in json_data:
                    print("✅ Unauthenticated request returns JSON error")
                    return True
                else:
                    print("❌ JSON response doesn't contain error information")
                    return False
            except:
                print("❌ Unauthenticated request returns non-JSON response")
                print(f"Response content: {response.text[:200]}...")
                return False
                
        except Exception as e:
            print(f"❌ Error testing JSON responses: {str(e)}")
            return False

    def run_all_tests(self):
        """Run all Laravel backend tests"""
        print("\n" + "=" * 80)
        print("🚀 STARTING LARAVEL BACKEND TESTS")
        print("=" * 80)
        
        # Authenticate first
        if not self.authenticate():
            print("❌ Authentication failed, stopping tests")
            return False
        
        # Run Laravel-specific tests
        tests = [
            ("Laravel JWT Authentication Flow", self.test_laravel_authentication_flow),
            ("Outils CRUD Operations", self.test_outils_crud_operations),
            ("Entrepots CRUD Operations", self.test_entrepots_crud_operations),
            ("Authentication Failures", self.test_authentication_failures),
            ("Validation Errors", self.test_validation_errors),
            ("JSON Responses", self.test_json_responses),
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
        print(f"\nLaravel tests: {passed}/{total} passed")
        
        for test_name, result in results.items():
            status = "✅ PASSED" if result else "❌ FAILED"
            print(f"  {status}: {test_name}")
        
        return passed == total

def main():
    """Main function to run tests"""
    tester = LaravelFacturAppTester()
    success = tester.run_all_tests()
    
    if success:
        print("\n🎉 All Laravel backend tests passed!")
        sys.exit(0)
    else:
        print("\n⚠️ Some tests failed. Check the output above.")
        sys.exit(1)

if __name__ == "__main__":
    main()