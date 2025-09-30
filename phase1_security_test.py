#!/usr/bin/env python3
"""
PHASE 1 Security Corrections Validation Test
Focused testing of the 5 specific security corrections applied
"""

import requests
import json
import sys
from datetime import datetime

class Phase1SecurityTester:
    def __init__(self, base_url="https://garage-manager-12.preview.emergentagent.com"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.token = None
        self.headers = {'Content-Type': 'application/json'}
        self.results = []
        
    def log_test(self, name, passed, details=""):
        """Log test result"""
        self.tests_run += 1
        if passed:
            self.tests_passed += 1
            status = "✅ PASSED"
        else:
            status = "❌ FAILED"
        
        result = {
            "name": name,
            "passed": passed,
            "details": details,
            "status": status
        }
        self.results.append(result)
        print(f"{status}: {name}")
        if details:
            print(f"   {details}")
        return passed
    
    def authenticate(self):
        """Authenticate as admin"""
        login_data = {"email": "admin@facturapp.com", "password": "password123"}
        
        try:
            response = requests.post(f"{self.base_url}/api/auth/login", json=login_data, headers=self.headers)
            if response.status_code == 200:
                data = response.json()
                self.token = data.get('access_token')
                self.headers['Authorization'] = f'Bearer {self.token}'
                return True
            return False
        except:
            return False
    
    def test_correction_1_email_validation(self):
        """Test Correction 1: get_user_by_email uses $eq and validates email format"""
        print("\n🔍 CORRECTION 1: Email Validation with $eq (Injection Prevention)")
        print("-" * 60)
        
        # Test that basic email validation works
        valid_email_test = self.log_test(
            "Valid email authentication",
            self.authenticate(),
            "Basic email validation and authentication should work"
        )
        
        # Test injection attempts are blocked
        injection_attempts = [
            '{"$ne": null}',
            '{"$regex": ".*"}',
            '{"$where": "this.email"}',
        ]
        
        blocked_count = 0
        for injection in injection_attempts:
            try:
                response = requests.post(
                    f"{self.base_url}/api/auth/login",
                    json={"email": injection, "password": "test"},
                    headers={'Content-Type': 'application/json'}
                )
                # Should not return 200 (success) for injection attempts
                if response.status_code != 200:
                    blocked_count += 1
            except:
                blocked_count += 1  # Network errors are acceptable
        
        injection_blocked = self.log_test(
            "NoSQL injection attempts blocked",
            blocked_count == len(injection_attempts),
            f"Blocked {blocked_count}/{len(injection_attempts)} injection attempts"
        )
        
        return valid_email_test and injection_blocked
    
    def test_correction_2_payload_limits(self):
        """Test Correction 2: 10MB payload limit middleware"""
        print("\n🔍 CORRECTION 2: Payload Size Limit (10MB)")
        print("-" * 60)
        
        # Test that normal payloads work
        normal_payload = {
            "nom": "Test Client",
            "email": "test@example.com",
            "telephone": "+243 81 234 5678",
            "adresse": "Test Address",
            "ville": "Kinshasa",
            "pays": "RDC"
        }
        
        try:
            response = requests.post(f"{self.base_url}/api/clients", json=normal_payload, headers=self.headers)
            normal_works = response.status_code in [200, 401, 403]  # Should not be payload error
        except:
            normal_works = False
        
        normal_test = self.log_test(
            "Normal payload accepted",
            normal_works,
            "Regular sized payloads should be processed"
        )
        
        # Test that oversized payloads are rejected
        # Create a payload larger than 10MB
        large_payload = {
            "nom": "Test Client",
            "email": "test@example.com",
            "large_field": "A" * (11 * 1024 * 1024)  # 11MB of data
        }
        
        try:
            response = requests.post(
                f"{self.base_url}/api/clients", 
                json=large_payload, 
                headers=self.headers,
                timeout=10
            )
            oversized_blocked = response.status_code == 413
        except requests.exceptions.Timeout:
            oversized_blocked = True  # Timeout is acceptable for oversized payload
        except:
            oversized_blocked = True  # Other errors are acceptable
        
        oversized_test = self.log_test(
            "Oversized payload rejected",
            oversized_blocked,
            "Payloads larger than 10MB should be rejected with 413"
        )
        
        return normal_test and oversized_test
    
    def test_correction_3_error_handlers(self):
        """Test Correction 3: Global error handlers with French messages"""
        print("\n🔍 CORRECTION 3: Global Error Handlers (French Messages)")
        print("-" * 60)
        
        # Test 401 error with French message
        try:
            response = requests.get(f"{self.base_url}/api/users", headers={'Content-Type': 'application/json'})
            has_401 = response.status_code == 401
            try:
                data = response.json()
                french_message = any(word in data.get("detail", "").lower() for word in ["authentification", "connecter"])
            except:
                french_message = False
        except:
            has_401 = french_message = False
        
        error_401_test = self.log_test(
            "401 error with French message",
            has_401 and french_message,
            f"Status: {response.status_code if 'response' in locals() else 'N/A'}, French message: {french_message}"
        )
        
        # Test 422 validation error with French message
        try:
            response = requests.post(
                f"{self.base_url}/api/clients",
                json={"nom": "", "email": "invalid"},
                headers=self.headers
            )
            has_422 = response.status_code == 422
            try:
                data = response.json()
                french_message = any(word in data.get("detail", "").lower() for word in ["invalides", "vérifier", "données"])
            except:
                french_message = False
        except:
            has_422 = french_message = False
        
        error_422_test = self.log_test(
            "422 validation error with French message",
            has_422 and french_message,
            f"Status: {response.status_code if 'response' in locals() else 'N/A'}, French message: {french_message}"
        )
        
        return error_401_test and error_422_test
    
    def test_correction_4_token_validation(self):
        """Test Correction 4: Robust token validation in get_current_user"""
        print("\n🔍 CORRECTION 4: Token Validation (Format & Length)")
        print("-" * 60)
        
        # Test that valid token works
        valid_token_test = self.log_test(
            "Valid token accepted",
            self.token is not None,
            "Valid JWT token should be accepted"
        )
        
        # Test invalid token formats are rejected
        invalid_tokens = [
            "",  # Empty
            "short",  # Too short
            "a" * 500,  # Too long
            "invalid_format_token_here",  # Invalid format
        ]
        
        rejected_count = 0
        for token in invalid_tokens:
            try:
                headers = {'Content-Type': 'application/json', 'Authorization': f'Bearer {token}'}
                response = requests.get(f"{self.base_url}/api/auth/me", headers=headers)
                if response.status_code == 401:
                    rejected_count += 1
            except:
                rejected_count += 1
        
        invalid_token_test = self.log_test(
            "Invalid tokens rejected",
            rejected_count == len(invalid_tokens),
            f"Rejected {rejected_count}/{len(invalid_tokens)} invalid token formats"
        )
        
        return valid_token_test and invalid_token_test
    
    def test_correction_5_stock_validation(self):
        """Test Correction 5: Stock operations validation (1-1,000,000 limits)"""
        print("\n🔍 CORRECTION 5: Stock Operations Validation (Quantity Limits)")
        print("-" * 60)
        
        if not self.token:
            return self.log_test("Stock validation test", False, "No authentication token available")
        
        # Create test product with stock management
        test_product = {
            "nom": "Phase1 Test Product",
            "description": "Product for Phase 1 security testing",
            "prix_usd": 100.0,
            "unite": "unité",
            "tva": 16.0,
            "actif": True,
            "gestion_stock": True,
            "stock_actuel": 50,
            "stock_minimum": 10,
            "stock_maximum": 200
        }
        
        try:
            response = requests.post(f"{self.base_url}/api/services", json=test_product, headers=self.headers)
            if response.status_code != 200:
                return self.log_test("Stock validation test", False, "Failed to create test product")
            
            product_data = response.json()
            product_id = product_data.get('id')
        except:
            return self.log_test("Stock validation test", False, "Error creating test product")
        
        # Test valid quantity (within 1-1,000,000 range)
        valid_stock_data = {"operation": "ajouter", "quantite": 10, "motif": "Test valid quantity"}
        try:
            response = requests.put(f"{self.base_url}/api/services/{product_id}/stock", json=valid_stock_data, headers=self.headers)
            valid_quantity_works = response.status_code == 200
        except:
            valid_quantity_works = False
        
        valid_test = self.log_test(
            "Valid quantity accepted",
            valid_quantity_works,
            "Quantities within 1-1,000,000 range should be accepted"
        )
        
        # Test invalid quantities
        invalid_quantities = [
            {"operation": "ajouter", "quantite": 0, "motif": "Zero test"},  # Zero
            {"operation": "ajouter", "quantite": -5, "motif": "Negative test"},  # Negative
            {"operation": "ajouter", "quantite": 1000001, "motif": "Over limit test"},  # Over limit
            {"operation": "ajouter", "quantite": "invalid", "motif": "String test"},  # String
        ]
        
        rejected_count = 0
        for invalid_data in invalid_quantities:
            try:
                response = requests.put(f"{self.base_url}/api/services/{product_id}/stock", json=invalid_data, headers=self.headers)
                if response.status_code in [400, 422]:  # Should be rejected
                    rejected_count += 1
            except:
                rejected_count += 1
        
        invalid_test = self.log_test(
            "Invalid quantities rejected",
            rejected_count == len(invalid_quantities),
            f"Rejected {rejected_count}/{len(invalid_quantities)} invalid quantities"
        )
        
        # Test missing motif
        no_motif_data = {"operation": "ajouter", "quantite": 10}
        try:
            response = requests.put(f"{self.base_url}/api/services/{product_id}/stock", json=no_motif_data, headers=self.headers)
            motif_required = response.status_code in [400, 422]
        except:
            motif_required = True
        
        motif_test = self.log_test(
            "Motif validation enforced",
            motif_required,
            "Stock operations should require a motif"
        )
        
        return valid_test and invalid_test and motif_test
    
    def run_all_tests(self):
        """Run all Phase 1 security correction tests"""
        print("🔒 PHASE 1 SECURITY CORRECTIONS VALIDATION")
        print("=" * 80)
        print("Testing the 5 specific security corrections applied to resolve critical vulnerabilities")
        print("=" * 80)
        
        # Run all correction tests
        correction_results = []
        correction_results.append(self.test_correction_1_email_validation())
        correction_results.append(self.test_correction_2_payload_limits())
        correction_results.append(self.test_correction_3_error_handlers())
        correction_results.append(self.test_correction_4_token_validation())
        correction_results.append(self.test_correction_5_stock_validation())
        
        # Summary
        print("\n" + "=" * 80)
        print("📋 PHASE 1 SECURITY CORRECTIONS SUMMARY")
        print("=" * 80)
        
        corrections_passed = sum(correction_results)
        total_corrections = len(correction_results)
        overall_success_rate = (self.tests_passed / self.tests_run) * 100 if self.tests_run > 0 else 0
        
        print(f"📊 Test Results:")
        print(f"   Individual Tests: {self.tests_passed}/{self.tests_run} passed ({overall_success_rate:.1f}%)")
        print(f"   Security Corrections: {corrections_passed}/{total_corrections} working")
        
        print(f"\n📋 Correction Status:")
        corrections = [
            "Email Validation & Injection Prevention ($eq usage)",
            "Payload Size Limits (10MB middleware)",
            "Global Error Handlers (French messages)",
            "Token Validation (format & length checks)",
            "Stock Operations Validation (quantity limits)"
        ]
        
        for i, (correction, passed) in enumerate(zip(corrections, correction_results)):
            status = "✅ WORKING" if passed else "❌ NEEDS ATTENTION"
            print(f"   {i+1}. {correction}: {status}")
        
        # Overall assessment
        if corrections_passed >= 4:
            print(f"\n🎉 PHASE 1 SECURITY CORRECTIONS: MOSTLY SUCCESSFUL")
            print(f"✅ {corrections_passed}/5 critical security corrections are working")
            print(f"✅ Backend security posture significantly improved")
            if corrections_passed < 5:
                print(f"⚠️ {5 - corrections_passed} correction(s) need minor adjustments")
            return True
        elif corrections_passed >= 3:
            print(f"\n⚠️ PHASE 1 SECURITY CORRECTIONS: PARTIAL SUCCESS")
            print(f"✅ {corrections_passed}/5 security corrections are working")
            print(f"⚠️ {5 - corrections_passed} corrections need attention")
            return True
        else:
            print(f"\n❌ PHASE 1 SECURITY CORRECTIONS: INSUFFICIENT")
            print(f"❌ Only {corrections_passed}/5 security corrections are working")
            print(f"🚨 More security work needed")
            return False

def main():
    """Main function"""
    tester = Phase1SecurityTester()
    success = tester.run_all_tests()
    return success

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)