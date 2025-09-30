#!/usr/bin/env python3
"""
Comprehensive Backend Testing for FacturApp
Tests exhaustifs et détaillés du backend FastAPI pour détecter toutes les erreurs et failles possibles
"""

import requests
import sys
import json
import time
import uuid
from datetime import datetime, timedelta
from typing import Dict, List, Any, Optional

class ComprehensiveFacturAppTester:
    def __init__(self, base_url="https://garage-manager-12.preview.emergentagent.com"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.critical_issues = []
        self.major_issues = []
        self.minor_issues = []
        self.headers = {'Content-Type': 'application/json'}
        self.tokens = {}  # Store tokens for different users
        self.test_data = {}  # Store created test data
        
        # Test users for different roles
        self.test_users = [
            {"email": "admin@facturapp.com", "password": "password123", "role": "admin"},
            {"email": "admin@facturapp.rdc", "password": "admin123", "role": "admin"},
            {"email": "manager@demo.com", "password": "manager123", "role": "manager"},
            {"email": "comptable@demo.com", "password": "comptable123", "role": "comptable"},
            {"email": "user@demo.com", "password": "user123", "role": "utilisateur"},
            {"email": "support@facturapp.rdc", "password": "support123", "role": "support"},
            {"email": "technicien@facturapp.com", "password": "password123", "role": "technicien"}
        ]

    def log_issue(self, severity: str, title: str, description: str, endpoint: str = None):
        """Log an issue with severity level"""
        issue = {
            "title": title,
            "description": description,
            "endpoint": endpoint,
            "timestamp": datetime.now().isoformat()
        }
        
        if severity == "critical":
            self.critical_issues.append(issue)
            print(f"🚨 CRITICAL: {title}")
        elif severity == "major":
            self.major_issues.append(issue)
            print(f"⚠️ MAJOR: {title}")
        elif severity == "minor":
            self.minor_issues.append(issue)
            print(f"ℹ️ MINOR: {title}")

    def run_test(self, name: str, method: str, endpoint: str, expected_status: int = 200, 
                 data: Dict = None, headers: Dict = None, timeout: int = 30) -> tuple:
        """Run a single API test with comprehensive error handling"""
        url = f"{self.base_url}{endpoint}"
        test_headers = self.headers.copy()
        if headers:
            test_headers.update(headers)
        
        self.tests_run += 1
        print(f"\n🔍 [{self.tests_run}] Testing {name}...")
        print(f"   {method} {endpoint}")
        
        try:
            start_time = time.time()
            
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=timeout)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=timeout)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=timeout)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=timeout)
            else:
                raise ValueError(f"Unsupported HTTP method: {method}")
            
            response_time = time.time() - start_time
            
            # Check response time
            if response_time > 5.0:
                self.log_issue("major", f"Slow Response Time: {name}", 
                             f"Response took {response_time:.2f}s (>5s threshold)", endpoint)
            elif response_time > 10.0:
                self.log_issue("critical", f"Very Slow Response: {name}", 
                             f"Response took {response_time:.2f}s (>10s threshold)", endpoint)
            
            success = response.status_code == expected_status
            
            if success:
                self.tests_passed += 1
                print(f"✅ PASSED - Status: {response.status_code} ({response_time:.2f}s)")
                
                try:
                    response_data = response.json()
                    return True, response_data
                except json.JSONDecodeError:
                    if response.text:
                        print(f"⚠️ Non-JSON response: {response.text[:200]}...")
                        if expected_status == 200:
                            self.log_issue("minor", f"Non-JSON Response: {name}", 
                                         f"Expected JSON but got: {response.text[:100]}", endpoint)
                    return True, response.text
            else:
                print(f"❌ FAILED - Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response.text[:500]}")
                
                # Log different types of failures
                if response.status_code == 500:
                    self.log_issue("critical", f"Server Error: {name}", 
                                 f"500 Internal Server Error: {response.text[:200]}", endpoint)
                elif response.status_code == 404:
                    self.log_issue("major", f"Not Found: {name}", 
                                 f"404 Not Found: {endpoint}", endpoint)
                elif response.status_code == 403:
                    self.log_issue("major", f"Permission Denied: {name}", 
                                 f"403 Forbidden: {response.text[:200]}", endpoint)
                elif response.status_code == 401:
                    self.log_issue("major", f"Authentication Failed: {name}", 
                                 f"401 Unauthorized: {response.text[:200]}", endpoint)
                else:
                    self.log_issue("major", f"Unexpected Status: {name}", 
                                 f"Expected {expected_status}, got {response.status_code}: {response.text[:200]}", endpoint)
                
                return False, response.text

        except requests.exceptions.Timeout:
            print(f"❌ TIMEOUT - Request timed out after {timeout}s")
            self.log_issue("critical", f"Timeout: {name}", 
                         f"Request timed out after {timeout}s", endpoint)
            return False, "Timeout"
            
        except requests.exceptions.ConnectionError as e:
            print(f"❌ CONNECTION ERROR - {str(e)}")
            self.log_issue("critical", f"Connection Error: {name}", 
                         f"Connection failed: {str(e)}", endpoint)
            return False, f"Connection Error: {str(e)}"
            
        except Exception as e:
            print(f"❌ UNEXPECTED ERROR - {str(e)}")
            self.log_issue("critical", f"Unexpected Error: {name}", 
                         f"Unexpected error: {str(e)}", endpoint)
            return False, f"Error: {str(e)}"

    def authenticate_user(self, email: str, password: str) -> bool:
        """Authenticate a user and store the token"""
        print(f"\n🔐 Authenticating user: {email}")
        
        login_data = {"email": email, "password": password}
        success, response = self.run_test(
            f"Login {email}",
            "POST",
            "/api/auth/login",
            200,
            data=login_data
        )
        
        if success and isinstance(response, dict):
            token = response.get("access_token")
            if token:
                self.tokens[email] = f"Bearer {token}"
                print(f"✅ Authentication successful for {email}")
                return True
            else:
                self.log_issue("critical", f"Authentication Token Missing: {email}", 
                             "Login successful but no access_token in response", "/api/auth/login")
        else:
            self.log_issue("critical", f"Authentication Failed: {email}", 
                         f"Login failed for {email}: {response}", "/api/auth/login")
        
        return False

    def test_health_and_basic_endpoints(self):
        """Test basic health and configuration endpoints"""
        print("\n" + "="*80)
        print("🏥 TESTING HEALTH AND BASIC ENDPOINTS")
        print("="*80)
        
        # Test health endpoint
        success, data = self.run_test("Health Check", "GET", "/api/health")
        if not success:
            self.log_issue("critical", "Health Endpoint Failed", 
                         "Basic health check endpoint is not responding", "/api/health")
        
        # Test stats endpoint (should require authentication)
        success, data = self.run_test("Stats Without Auth", "GET", "/api/stats", 401)
        if not success and "401" not in str(data):
            self.log_issue("major", "Stats Endpoint Security Issue", 
                         "Stats endpoint should require authentication", "/api/stats")
        
        # Test exchange rate endpoint
        success, data = self.run_test("Exchange Rate", "GET", "/api/taux-change")
        if success and isinstance(data, dict):
            rate = data.get("taux")
            if not rate or rate <= 0:
                self.log_issue("major", "Invalid Exchange Rate", 
                             f"Exchange rate is invalid: {rate}", "/api/taux-change")
            else:
                print(f"💱 Exchange rate: {rate} FC/USD")

    def test_authentication_security(self):
        """Test authentication and security measures"""
        print("\n" + "="*80)
        print("🔐 TESTING AUTHENTICATION & SECURITY")
        print("="*80)
        
        # Test invalid credentials
        invalid_credentials = [
            {"email": "invalid@test.com", "password": "wrongpassword"},
            {"email": "admin@facturapp.com", "password": "wrongpassword"},
            {"email": "", "password": "password123"},
            {"email": "admin@facturapp.com", "password": ""},
        ]
        
        for creds in invalid_credentials:
            success, response = self.run_test(
                f"Invalid Login: {creds['email']}",
                "POST",
                "/api/auth/login",
                401,
                data=creds
            )
            if not success and "401" not in str(response):
                self.log_issue("critical", "Authentication Security Flaw", 
                             f"Invalid credentials should return 401: {creds}", "/api/auth/login")
        
        # Test SQL injection attempts
        sql_injection_attempts = [
            {"email": "admin@facturapp.com'; DROP TABLE users; --", "password": "password123"},
            {"email": "admin@facturapp.com", "password": "password123' OR '1'='1"},
        ]
        
        for attempt in sql_injection_attempts:
            success, response = self.run_test(
                f"SQL Injection Test: {attempt['email'][:20]}...",
                "POST",
                "/api/auth/login",
                401,
                data=attempt
            )
            if success:
                self.log_issue("critical", "Potential SQL Injection Vulnerability", 
                             f"SQL injection attempt succeeded: {attempt}", "/api/auth/login")
        
        # Authenticate all test users
        for user in self.test_users:
            self.authenticate_user(user["email"], user["password"])

    def test_user_management_endpoints(self):
        """Test user management endpoints with different roles"""
        print("\n" + "="*80)
        print("👥 TESTING USER MANAGEMENT ENDPOINTS")
        print("="*80)
        
        # Test with admin user
        admin_token = self.tokens.get("admin@facturapp.rdc")
        if not admin_token:
            self.log_issue("critical", "Admin Token Missing", 
                         "Cannot test user management without admin token", "/api/users")
            return
        
        auth_headers = {"Authorization": admin_token}
        
        # Test GET /api/users
        success, users_data = self.run_test(
            "Get All Users (Admin)",
            "GET",
            "/api/users",
            200,
            headers=auth_headers
        )
        
        if success and isinstance(users_data, list):
            print(f"👥 Found {len(users_data)} users")
            
            # Validate user data structure
            for user in users_data[:3]:  # Check first 3 users
                required_fields = ["id", "email", "nom", "prenom", "role"]
                for field in required_fields:
                    if field not in user:
                        self.log_issue("major", f"User Data Missing Field: {field}", 
                                     f"User object missing required field: {field}", "/api/users")
                
                # Check for password leakage
                if "password" in user or "hashed_password" in user:
                    self.log_issue("critical", "Password Data Leakage", 
                                 "User endpoint returning password data", "/api/users")
        
        # Test user creation
        timestamp = datetime.now().strftime('%H%M%S')
        new_user_data = {
            "email": f"test_user_{timestamp}@test.com",
            "nom": f"Test_{timestamp}",
            "prenom": f"User_{timestamp}",
            "password": "testpassword123",
            "role": "utilisateur"
        }
        
        success, created_user = self.run_test(
            "Create New User (Admin)",
            "POST",
            "/api/users",
            200,
            data=new_user_data,
            headers=auth_headers
        )
        
        if success and isinstance(created_user, dict):
            user_id = created_user.get("id")
            if user_id:
                self.test_data["created_user_id"] = user_id
                
                # Test user update
                update_data = {
                    "nom": f"Updated_{timestamp}",
                    "prenom": f"Test_{timestamp}"
                }
                
                success, updated_user = self.run_test(
                    "Update User (Admin)",
                    "PUT",
                    f"/api/users/{user_id}",
                    200,
                    data=update_data,
                    headers=auth_headers
                )
                
                if not success:
                    self.log_issue("major", "User Update Failed", 
                                 f"Failed to update user {user_id}", f"/api/users/{user_id}")
                
                # Test user retrieval
                success, retrieved_user = self.run_test(
                    "Get Specific User (Admin)",
                    "GET",
                    f"/api/users/{user_id}",
                    200,
                    headers=auth_headers
                )
                
                if not success:
                    self.log_issue("major", "User Retrieval Failed", 
                                 f"Failed to retrieve user {user_id}", f"/api/users/{user_id}")
        
        # Test permissions with different roles
        for user in self.test_users:
            if user["role"] in ["utilisateur", "comptable", "manager", "technicien"]:
                user_token = self.tokens.get(user["email"])
                if user_token:
                    user_headers = {"Authorization": user_token}
                    
                    # These users should NOT be able to access user management
                    success, response = self.run_test(
                        f"Get Users ({user['role']})",
                        "GET",
                        "/api/users",
                        403,  # Should be forbidden
                        headers=user_headers
                    )
                    
                    if success and "403" not in str(response):
                        self.log_issue("critical", f"Permission Bypass: {user['role']}", 
                                     f"User with role {user['role']} can access user management", "/api/users")

    def test_client_management(self):
        """Test client management endpoints"""
        print("\n" + "="*80)
        print("👤 TESTING CLIENT MANAGEMENT")
        print("="*80)
        
        # Test with different user roles
        test_roles = [
            {"email": "admin@facturapp.rdc", "role": "admin", "should_create": True},
            {"email": "manager@demo.com", "role": "manager", "should_create": True},
            {"email": "comptable@demo.com", "role": "comptable", "should_create": True},  # This is the fix we need to test
            {"email": "user@demo.com", "role": "utilisateur", "should_create": False}
        ]
        
        for role_test in test_roles:
            token = self.tokens.get(role_test["email"])
            if not token:
                continue
                
            headers = {"Authorization": token}
            
            # Test GET clients (all authenticated users should be able to read)
            success, clients_data = self.run_test(
                f"Get Clients ({role_test['role']})",
                "GET",
                "/api/clients",
                200,
                headers=headers
            )
            
            if not success:
                self.log_issue("major", f"Client Read Access Failed: {role_test['role']}", 
                             f"User {role_test['role']} cannot read clients", "/api/clients")
            
            # Test POST clients (only certain roles should be able to create)
            timestamp = datetime.now().strftime('%H%M%S')
            client_data = {
                "nom": f"Test Client {timestamp}",
                "email": f"client_{timestamp}@test.com",
                "telephone": "+243 81 234 5678",
                "adresse": "Avenue Test 123",
                "ville": "Kinshasa",
                "pays": "RDC",
                "devise_preferee": "USD",
                "vehicules": [
                    {
                        "marque": "Toyota",
                        "modele": "Camry",
                        "numero_chassis": f"TEST{timestamp}",
                        "plaque": f"TEST-{timestamp}",
                        "formule": "Premium"
                    }
                ]
            }
            
            expected_status = 200 if role_test["should_create"] else 403
            success, response = self.run_test(
                f"Create Client ({role_test['role']})",
                "POST",
                "/api/clients",
                expected_status,
                data=client_data,
                headers=headers
            )
            
            if role_test["should_create"] and not success:
                self.log_issue("critical", f"Client Creation Failed: {role_test['role']}", 
                             f"User {role_test['role']} should be able to create clients but cannot", "/api/clients")
            elif not role_test["should_create"] and success:
                self.log_issue("critical", f"Permission Bypass: {role_test['role']}", 
                             f"User {role_test['role']} should NOT be able to create clients but can", "/api/clients")
            
            # Store created client for further testing
            if success and isinstance(response, dict) and role_test["role"] == "admin":
                client_id = response.get("id")
                if client_id:
                    self.test_data["test_client"] = response

    def test_service_management(self):
        """Test service/product management endpoints"""
        print("\n" + "="*80)
        print("📦 TESTING SERVICE/PRODUCT MANAGEMENT")
        print("="*80)
        
        # Test with different user roles
        test_roles = [
            {"email": "admin@facturapp.rdc", "role": "admin", "should_create": True},
            {"email": "manager@demo.com", "role": "manager", "should_create": True},
            {"email": "comptable@demo.com", "role": "comptable", "should_create": True},  # This is the fix we need to test
            {"email": "user@demo.com", "role": "utilisateur", "should_create": False}
        ]
        
        for role_test in test_roles:
            token = self.tokens.get(role_test["email"])
            if not token:
                continue
                
            headers = {"Authorization": token}
            
            # Test GET services
            success, services_data = self.run_test(
                f"Get Services ({role_test['role']})",
                "GET",
                "/api/services",
                200,
                headers=headers
            )
            
            if not success:
                self.log_issue("major", f"Service Read Access Failed: {role_test['role']}", 
                             f"User {role_test['role']} cannot read services", "/api/services")
            
            # Test POST services
            timestamp = datetime.now().strftime('%H%M%S')
            service_data = {
                "nom": f"Test Service {timestamp}",
                "description": f"Service de test créé par {role_test['role']}",
                "prix_usd": 150.0,
                "unite": "service",
                "tva": 16.0,
                "actif": True,
                "duree_estimee": "2 heures",
                "categorie": "Test",
                "gestion_stock": True,
                "stock_actuel": 50,
                "stock_minimum": 10,
                "stock_maximum": 100
            }
            
            expected_status = 200 if role_test["should_create"] else 403
            success, response = self.run_test(
                f"Create Service ({role_test['role']})",
                "POST",
                "/api/services",
                expected_status,
                data=service_data,
                headers=headers
            )
            
            if role_test["should_create"] and not success:
                self.log_issue("critical", f"Service Creation Failed: {role_test['role']}", 
                             f"User {role_test['role']} should be able to create services but cannot", "/api/services")
            elif not role_test["should_create"] and success:
                self.log_issue("critical", f"Permission Bypass: {role_test['role']}", 
                             f"User {role_test['role']} should NOT be able to create services but can", "/api/services")
            
            # Store created service for further testing
            if success and isinstance(response, dict) and role_test["role"] == "admin":
                service_id = response.get("id")
                if service_id:
                    self.test_data["test_service"] = response

    def test_invoice_management(self):
        """Test invoice management endpoints"""
        print("\n" + "="*80)
        print("🧾 TESTING INVOICE MANAGEMENT")
        print("="*80)
        
        # Need client and service for invoice testing
        if "test_client" not in self.test_data or "test_service" not in self.test_data:
            self.log_issue("major", "Missing Test Data", 
                         "Cannot test invoices without test client and service", "/api/factures")
            return
        
        admin_token = self.tokens.get("admin@facturapp.rdc")
        if not admin_token:
            return
            
        headers = {"Authorization": admin_token}
        client = self.test_data["test_client"]
        service = self.test_data["test_service"]
        
        # Test GET invoices
        success, invoices_data = self.run_test(
            "Get All Invoices",
            "GET",
            "/api/factures",
            200,
            headers=headers
        )
        
        if not success:
            self.log_issue("major", "Invoice Read Failed", 
                         "Cannot retrieve invoices list", "/api/factures")
            return
        
        # Create test invoice
        prix_usd = float(service.get('prix_usd', 150))
        prix_fc = prix_usd * 2800  # Default exchange rate
        quantite = 2
        tva = float(service.get('tva', 16.0))
        
        total_ht_usd = prix_usd * quantite
        total_ht_fc = prix_fc * quantite
        total_tva_usd = total_ht_usd * (tva/100)
        total_tva_fc = total_ht_fc * (tva/100)
        total_ttc_usd = total_ht_usd + total_tva_usd
        total_ttc_fc = total_ht_fc + total_tva_fc
        
        invoice_data = {
            "client_id": client.get('id'),
            "client_nom": client.get('nom'),
            "client_email": client.get('email'),
            "client_adresse": f"{client.get('adresse', '')}, {client.get('ville', '')}",
            "devise": "USD",
            "lignes": [
                {
                    "service_id": service.get('id'),
                    "nom_service": service.get('nom'),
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
            "notes": "Test invoice for comprehensive testing"
        }
        
        success, created_invoice = self.run_test(
            "Create Test Invoice",
            "POST",
            "/api/factures",
            200,
            data=invoice_data,
            headers=headers
        )
        
        if success and isinstance(created_invoice, dict):
            invoice_id = created_invoice.get("id")
            if invoice_id:
                self.test_data["test_invoice"] = created_invoice
                
                # Test invoice retrieval
                success, retrieved_invoice = self.run_test(
                    "Get Specific Invoice",
                    "GET",
                    f"/api/factures/{invoice_id}",
                    200,
                    headers=headers
                )
                
                if not success:
                    self.log_issue("major", "Invoice Retrieval Failed", 
                                 f"Cannot retrieve invoice {invoice_id}", f"/api/factures/{invoice_id}")
                
                # Test invoice status updates
                success, sent_invoice = self.run_test(
                    "Send Invoice",
                    "POST",
                    f"/api/factures/{invoice_id}/envoyer",
                    200,
                    headers=headers
                )
                
                if not success:
                    self.log_issue("major", "Invoice Send Failed", 
                                 f"Cannot send invoice {invoice_id}", f"/api/factures/{invoice_id}/envoyer")

    def test_payment_simulation(self):
        """Test payment simulation and processing"""
        print("\n" + "="*80)
        print("💳 TESTING PAYMENT SIMULATION")
        print("="*80)
        
        if "test_invoice" not in self.test_data:
            self.log_issue("major", "Missing Invoice for Payment Test", 
                         "Cannot test payments without test invoice", "/api/paiements")
            return
        
        admin_token = self.tokens.get("admin@facturapp.rdc")
        if not admin_token:
            return
            
        headers = {"Authorization": admin_token}
        invoice = self.test_data["test_invoice"]
        invoice_id = invoice.get("id")
        
        # Test payment simulation
        payment_data = {
            "facture_id": invoice_id,
            "devise_paiement": "USD"
        }
        
        success, payment_response = self.run_test(
            "Simulate Payment",
            "POST",
            "/api/paiements/simulate",
            200,
            data=payment_data,
            headers=headers
        )
        
        if success and isinstance(payment_response, dict):
            payment_id = payment_response.get("paiement_id")
            transaction_id = payment_response.get("transaction_id")
            
            if not payment_id:
                self.log_issue("major", "Payment Simulation Missing ID", 
                             "Payment simulation successful but no payment_id returned", "/api/paiements/simulate")
            
            if not transaction_id:
                self.log_issue("minor", "Payment Simulation Missing Transaction ID", 
                             "Payment simulation successful but no transaction_id returned", "/api/paiements/simulate")
            
            # Test marking invoice as paid
            if payment_id:
                success, paid_response = self.run_test(
                    "Mark Invoice as Paid",
                    "POST",
                    f"/api/factures/{invoice_id}/payer",
                    200,
                    data={"paiement_id": payment_id},
                    headers=headers
                )
                
                if not success:
                    self.log_issue("critical", "Mark Invoice as Paid Failed", 
                                 f"Cannot mark invoice {invoice_id} as paid", f"/api/factures/{invoice_id}/payer")
        else:
            self.log_issue("critical", "Payment Simulation Failed", 
                         f"Payment simulation failed for invoice {invoice_id}", "/api/paiements/simulate")

    def test_stock_management(self):
        """Test stock management functionality"""
        print("\n" + "="*80)
        print("📦 TESTING STOCK MANAGEMENT")
        print("="*80)
        
        if "test_service" not in self.test_data:
            self.log_issue("major", "Missing Service for Stock Test", 
                         "Cannot test stock without test service", "/api/services/*/stock")
            return
        
        admin_token = self.tokens.get("admin@facturapp.rdc")
        if not admin_token:
            return
            
        headers = {"Authorization": admin_token}
        service = self.test_data["test_service"]
        service_id = service.get("id")
        
        if not service.get("gestion_stock"):
            print("⚠️ Test service doesn't have stock management enabled")
            return
        
        # Test stock increase
        stock_data = {
            "operation": "ajouter",
            "quantite": 25,
            "motif": "Test stock increase for comprehensive testing"
        }
        
        success, stock_response = self.run_test(
            "Increase Stock",
            "PUT",
            f"/api/services/{service_id}/stock",
            200,
            data=stock_data,
            headers=headers
        )
        
        if not success:
            self.log_issue("major", "Stock Increase Failed", 
                         f"Cannot increase stock for service {service_id}", f"/api/services/{service_id}/stock")
        
        # Test stock decrease
        stock_data = {
            "operation": "soustraire",
            "quantite": 10,
            "motif": "Test stock decrease for comprehensive testing"
        }
        
        success, stock_response = self.run_test(
            "Decrease Stock",
            "PUT",
            f"/api/services/{service_id}/stock",
            200,
            data=stock_data,
            headers=headers
        )
        
        if not success:
            self.log_issue("major", "Stock Decrease Failed", 
                         f"Cannot decrease stock for service {service_id}", f"/api/services/{service_id}/stock")
        
        # Test stock movements history
        success, movements = self.run_test(
            "Get Stock Movements",
            "GET",
            f"/api/services/{service_id}/mouvements",
            200,
            headers=headers
        )
        
        if not success:
            self.log_issue("major", "Stock Movements Failed", 
                         f"Cannot retrieve stock movements for service {service_id}", f"/api/services/{service_id}/mouvements")
        
        # Test invalid stock operations
        invalid_operations = [
            {"operation": "soustraire", "quantite": 1000, "motif": "Test negative stock prevention"},
            {"operation": "ajouter", "quantite": -5, "motif": "Test negative quantity"},
            {"operation": "invalid", "quantite": 5, "motif": "Test invalid operation"},
            {"operation": "ajouter", "quantite": 5, "motif": ""},  # Empty motif
        ]
        
        for invalid_op in invalid_operations:
            success, response = self.run_test(
                f"Invalid Stock Operation: {invalid_op['operation']}",
                "PUT",
                f"/api/services/{service_id}/stock",
                400,  # Should return 400 Bad Request
                data=invalid_op,
                headers=headers
            )
            
            if success and "400" not in str(response):
                self.log_issue("major", f"Stock Validation Failed: {invalid_op['operation']}", 
                             f"Invalid stock operation was accepted: {invalid_op}", f"/api/services/{service_id}/stock")

    def test_tools_and_warehouses(self):
        """Test tools and warehouse management"""
        print("\n" + "="*80)
        print("🔧 TESTING TOOLS AND WAREHOUSES")
        print("="*80)
        
        admin_token = self.tokens.get("admin@facturapp.rdc")
        if not admin_token:
            return
            
        headers = {"Authorization": admin_token}
        
        # Test warehouses
        success, warehouses = self.run_test(
            "Get All Warehouses",
            "GET",
            "/api/entrepots",
            200,
            headers=headers
        )
        
        if success and isinstance(warehouses, list):
            print(f"🏭 Found {len(warehouses)} warehouses")
            if warehouses:
                warehouse = warehouses[0]
                warehouse_id = warehouse.get("id")
                
                # Test tools
                success, tools = self.run_test(
                    "Get All Tools",
                    "GET",
                    "/api/outils",
                    200,
                    headers=headers
                )
                
                if success and isinstance(tools, list):
                    print(f"🔧 Found {len(tools)} tools")
                    
                    # Create a test tool
                    timestamp = datetime.now().strftime('%H%M%S')
                    tool_data = {
                        "nom": f"Test Tool {timestamp}",
                        "description": "Tool for comprehensive testing",
                        "reference": f"TEST-{timestamp}",
                        "entrepot_id": warehouse_id,
                        "quantite_stock": 20,
                        "prix_unitaire_usd": 75.0,
                        "fournisseur": "Test Supplier",
                        "etat": "neuf"
                    }
                    
                    success, created_tool = self.run_test(
                        "Create Test Tool",
                        "POST",
                        "/api/outils",
                        200,
                        data=tool_data,
                        headers=headers
                    )
                    
                    if success and isinstance(created_tool, dict):
                        tool_id = created_tool.get("id")
                        if tool_id:
                            # Test tool provisioning
                            provision_data = {
                                "quantite_ajoutee": 10,
                                "prix_unitaire_usd": 75.0,
                                "fournisseur": "Test Supplier",
                                "notes": "Test provisioning"
                            }
                            
                            success, provision_response = self.run_test(
                                "Provision Tool",
                                "POST",
                                f"/api/outils/{tool_id}/approvisionner",
                                200,
                                data=provision_data,
                                headers=headers
                            )
                            
                            if not success:
                                self.log_issue("major", "Tool Provisioning Failed", 
                                             f"Cannot provision tool {tool_id}", f"/api/outils/{tool_id}/approvisionner")
                            
                            # Test tool movements
                            success, movements = self.run_test(
                                "Get Tool Movements",
                                "GET",
                                f"/api/outils/{tool_id}/mouvements",
                                200,
                                headers=headers
                            )
                            
                            if not success:
                                self.log_issue("major", "Tool Movements Failed", 
                                             f"Cannot get movements for tool {tool_id}", f"/api/outils/{tool_id}/mouvements")
                    else:
                        self.log_issue("major", "Tool Creation Failed", 
                                     "Cannot create test tool", "/api/outils")
                else:
                    self.log_issue("major", "Tools List Failed", 
                                 "Cannot retrieve tools list", "/api/outils")
            else:
                self.log_issue("major", "No Warehouses Found", 
                             "No warehouses available for testing", "/api/entrepots")
        else:
            self.log_issue("major", "Warehouses List Failed", 
                         "Cannot retrieve warehouses list", "/api/entrepots")

    def test_reports_and_analytics(self):
        """Test reporting and analytics endpoints"""
        print("\n" + "="*80)
        print("📊 TESTING REPORTS AND ANALYTICS")
        print("="*80)
        
        admin_token = self.tokens.get("admin@facturapp.rdc")
        if not admin_token:
            return
            
        headers = {"Authorization": admin_token}
        
        # Test dashboard stats
        success, stats = self.run_test(
            "Get Dashboard Stats",
            "GET",
            "/api/stats",
            200,
            headers=headers
        )
        
        if success and isinstance(stats, dict):
            # Validate stats structure
            required_stats = ["total_clients", "total_services", "total_factures", 
                            "ca_mensuel_usd", "ca_mensuel_fc", "taux_change_actuel"]
            
            for stat in required_stats:
                if stat not in stats:
                    self.log_issue("major", f"Missing Dashboard Stat: {stat}", 
                                 f"Dashboard stats missing required field: {stat}", "/api/stats")
                elif not isinstance(stats[stat], (int, float)):
                    self.log_issue("minor", f"Invalid Dashboard Stat Type: {stat}", 
                                 f"Dashboard stat {stat} has invalid type: {type(stats[stat])}", "/api/stats")
        
        # Test various report endpoints
        report_endpoints = [
            "/api/rapports/clients",
            "/api/rapports/services", 
            "/api/rapports/financier",
            "/api/rapports/analytique",
            "/api/rapports/complet"
        ]
        
        for endpoint in report_endpoints:
            success, report_data = self.run_test(
                f"Get Report: {endpoint.split('/')[-1]}",
                "GET",
                endpoint,
                200,
                headers=headers
            )
            
            if not success:
                self.log_issue("major", f"Report Failed: {endpoint}", 
                             f"Cannot retrieve report from {endpoint}", endpoint)
        
        # Test reports with date filters
        date_params = "?date_debut=2025-01-01&date_fin=2025-01-31"
        success, filtered_report = self.run_test(
            "Get Filtered Report",
            "GET",
            f"/api/rapports/financier{date_params}",
            200,
            headers=headers
        )
        
        if not success:
            self.log_issue("major", "Filtered Report Failed", 
                         "Cannot retrieve report with date filters", f"/api/rapports/financier{date_params}")

    def test_edge_cases_and_error_handling(self):
        """Test edge cases and error handling"""
        print("\n" + "="*80)
        print("🧪 TESTING EDGE CASES AND ERROR HANDLING")
        print("="*80)
        
        admin_token = self.tokens.get("admin@facturapp.rdc")
        if not admin_token:
            return
            
        headers = {"Authorization": admin_token}
        
        # Test with invalid IDs
        invalid_ids = ["invalid-id", "123", "00000000-0000-0000-0000-000000000000", 
                      "' OR '1'='1", "<script>alert('xss')</script>"]
        
        for invalid_id in invalid_ids:
            endpoints_to_test = [
                f"/api/clients/{invalid_id}",
                f"/api/services/{invalid_id}",
                f"/api/factures/{invalid_id}",
                f"/api/users/{invalid_id}"
            ]
            
            for endpoint in endpoints_to_test:
                success, response = self.run_test(
                    f"Invalid ID Test: {endpoint}",
                    "GET",
                    endpoint,
                    404,  # Should return 404
                    headers=headers
                )
                
                if success and "404" not in str(response):
                    self.log_issue("major", f"Invalid ID Handling: {endpoint}", 
                                 f"Invalid ID {invalid_id} should return 404", endpoint)
        
        # Test with malformed JSON
        malformed_data = [
            '{"invalid": json}',
            '{"missing_quote: "value"}',
            '{"trailing_comma": "value",}',
        ]
        
        for malformed in malformed_data:
            try:
                response = requests.post(
                    f"{self.base_url}/api/clients",
                    data=malformed,
                    headers={"Authorization": admin_token, "Content-Type": "application/json"},
                    timeout=10
                )
                
                if response.status_code == 200:
                    self.log_issue("major", "Malformed JSON Accepted", 
                                 f"Malformed JSON was accepted: {malformed[:50]}", "/api/clients")
            except:
                pass  # Expected to fail
        
        # Test extremely large payloads
        large_data = {
            "nom": "A" * 10000,  # Very long name
            "email": "test@example.com",
            "description": "B" * 50000  # Very long description
        }
        
        success, response = self.run_test(
            "Large Payload Test",
            "POST",
            "/api/clients",
            400,  # Should reject large payloads
            data=large_data,
            headers=headers
        )
        
        if success and "400" not in str(response):
            self.log_issue("minor", "Large Payload Accepted", 
                         "Extremely large payload was accepted", "/api/clients")

    def test_concurrent_requests(self):
        """Test concurrent request handling"""
        print("\n" + "="*80)
        print("🔄 TESTING CONCURRENT REQUESTS")
        print("="*80)
        
        admin_token = self.tokens.get("admin@facturapp.rdc")
        if not admin_token:
            return
        
        import threading
        import time
        
        results = []
        
        def make_request(endpoint, name):
            try:
                start_time = time.time()
                response = requests.get(
                    f"{self.base_url}{endpoint}",
                    headers={"Authorization": admin_token},
                    timeout=15
                )
                end_time = time.time()
                
                results.append({
                    "name": name,
                    "status": response.status_code,
                    "time": end_time - start_time,
                    "success": response.status_code == 200
                })
            except Exception as e:
                results.append({
                    "name": name,
                    "status": "error",
                    "time": 0,
                    "success": False,
                    "error": str(e)
                })
        
        # Create multiple concurrent requests
        threads = []
        endpoints = [
            ("/api/clients", "Clients"),
            ("/api/services", "Services"),
            ("/api/factures", "Invoices"),
            ("/api/stats", "Stats"),
            ("/api/entrepots", "Warehouses")
        ]
        
        print("🔄 Making 10 concurrent requests...")
        for i in range(2):  # 2 rounds of 5 requests each
            for endpoint, name in endpoints:
                thread = threading.Thread(target=make_request, args=(endpoint, f"{name}_{i}"))
                threads.append(thread)
                thread.start()
        
        # Wait for all threads to complete
        for thread in threads:
            thread.join()
        
        # Analyze results
        successful_requests = [r for r in results if r["success"]]
        failed_requests = [r for r in results if not r["success"]]
        
        print(f"✅ Successful requests: {len(successful_requests)}/{len(results)}")
        print(f"❌ Failed requests: {len(failed_requests)}")
        
        if failed_requests:
            self.log_issue("major", "Concurrent Request Failures", 
                         f"{len(failed_requests)} out of {len(results)} concurrent requests failed", "multiple")
        
        # Check for extremely slow responses under load
        slow_requests = [r for r in successful_requests if r["time"] > 10]
        if slow_requests:
            self.log_issue("major", "Slow Concurrent Responses", 
                         f"{len(slow_requests)} requests took >10s under concurrent load", "multiple")

    def generate_comprehensive_report(self):
        """Generate a comprehensive test report"""
        print("\n" + "="*80)
        print("📋 COMPREHENSIVE TEST REPORT")
        print("="*80)
        
        total_issues = len(self.critical_issues) + len(self.major_issues) + len(self.minor_issues)
        success_rate = (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0
        
        print(f"\n📊 OVERALL STATISTICS:")
        print(f"   Total Tests Run: {self.tests_run}")
        print(f"   Tests Passed: {self.tests_passed}")
        print(f"   Success Rate: {success_rate:.1f}%")
        print(f"   Total Issues Found: {total_issues}")
        
        print(f"\n🚨 CRITICAL ISSUES ({len(self.critical_issues)}):")
        for i, issue in enumerate(self.critical_issues, 1):
            print(f"   {i}. {issue['title']}")
            print(f"      {issue['description']}")
            if issue['endpoint']:
                print(f"      Endpoint: {issue['endpoint']}")
            print()
        
        print(f"\n⚠️ MAJOR ISSUES ({len(self.major_issues)}):")
        for i, issue in enumerate(self.major_issues, 1):
            print(f"   {i}. {issue['title']}")
            print(f"      {issue['description']}")
            if issue['endpoint']:
                print(f"      Endpoint: {issue['endpoint']}")
            print()
        
        print(f"\nℹ️ MINOR ISSUES ({len(self.minor_issues)}):")
        for i, issue in enumerate(self.minor_issues, 1):
            print(f"   {i}. {issue['title']}")
            print(f"      {issue['description']}")
            if issue['endpoint']:
                print(f"      Endpoint: {issue['endpoint']}")
            print()
        
        # Determine overall system health
        if len(self.critical_issues) == 0 and len(self.major_issues) <= 2:
            health_status = "🟢 HEALTHY"
            health_description = "System is functioning well with minimal issues"
        elif len(self.critical_issues) <= 2 and len(self.major_issues) <= 5:
            health_status = "🟡 NEEDS ATTENTION"
            health_description = "System has some issues that should be addressed"
        else:
            health_status = "🔴 CRITICAL"
            health_description = "System has serious issues that require immediate attention"
        
        print(f"\n🏥 SYSTEM HEALTH: {health_status}")
        print(f"   {health_description}")
        
        # Specific recommendations
        print(f"\n💡 RECOMMENDATIONS:")
        
        if any("Permission" in issue['title'] for issue in self.critical_issues):
            print("   🔐 SECURITY: Review and fix permission system immediately")
        
        if any("Authentication" in issue['title'] for issue in self.critical_issues):
            print("   🔐 AUTHENTICATION: Fix authentication system immediately")
        
        if any("500" in issue['description'] for issue in self.critical_issues):
            print("   🐛 SERVER ERRORS: Investigate and fix server errors")
        
        if any("Timeout" in issue['title'] for issue in self.critical_issues + self.major_issues):
            print("   ⚡ PERFORMANCE: Optimize slow endpoints and database queries")
        
        if len(self.critical_issues) == 0 and len(self.major_issues) == 0:
            print("   ✅ System is functioning well - continue with regular monitoring")
        
        return {
            "total_tests": self.tests_run,
            "passed_tests": self.tests_passed,
            "success_rate": success_rate,
            "critical_issues": len(self.critical_issues),
            "major_issues": len(self.major_issues),
            "minor_issues": len(self.minor_issues),
            "health_status": health_status,
            "issues": {
                "critical": self.critical_issues,
                "major": self.major_issues,
                "minor": self.minor_issues
            }
        }

def main():
    """Main testing function"""
    print("🚀 STARTING COMPREHENSIVE FACTURAPP BACKEND TESTING")
    print("="*80)
    print("Objectif: Identifier TOUTES les failles, erreurs 500, problèmes de permissions,")
    print("problèmes de données, vulnérabilités de sécurité, et dysfonctionnements.")
    print("="*80)
    
    tester = ComprehensiveFacturAppTester()
    
    try:
        # Run all test suites
        tester.test_health_and_basic_endpoints()
        tester.test_authentication_security()
        tester.test_user_management_endpoints()
        tester.test_client_management()
        tester.test_service_management()
        tester.test_invoice_management()
        tester.test_payment_simulation()
        tester.test_stock_management()
        tester.test_tools_and_warehouses()
        tester.test_reports_and_analytics()
        tester.test_edge_cases_and_error_handling()
        tester.test_concurrent_requests()
        
        # Generate final report
        report = tester.generate_comprehensive_report()
        
        print(f"\n🎯 TESTING COMPLETED")
        print(f"   Report generated with {report['total_tests']} tests")
        print(f"   Success rate: {report['success_rate']:.1f}%")
        print(f"   Issues found: {report['critical_issues']} critical, {report['major_issues']} major, {report['minor_issues']} minor")
        
        return report
        
    except KeyboardInterrupt:
        print("\n⚠️ Testing interrupted by user")
        return tester.generate_comprehensive_report()
    except Exception as e:
        print(f"\n❌ Unexpected error during testing: {str(e)}")
        return tester.generate_comprehensive_report()

if __name__ == "__main__":
    report = main()
    
    # Exit with appropriate code
    if report["critical_issues"] > 0:
        sys.exit(2)  # Critical issues found
    elif report["major_issues"] > 3:
        sys.exit(1)  # Too many major issues
    else:
        sys.exit(0)  # Success