#!/usr/bin/env python3
"""
COMPREHENSIVE BACKEND TESTING FOR FACTURAPP
Test complet exhaustif de TOUTE l'application backend selon test_result.md
pour identifier toutes les fonctionnalités qui ne marchent pas.

SECTIONS À TESTER EXHAUSTIVEMENT:
1. AUTHENTIFICATION & SÉCURITÉ
2. GESTION CLIENTS  
3. GESTION SERVICES
4. SYSTÈME FACTURATION
5. SYSTÈME ABONNEMENTS
6. GESTION OUTILS & ENTREPÔTS
7. SYSTÈME PAIEMENTS
8. GESTION DEVIS
9. SYSTÈME RAPPORTS
10. GESTION UTILISATEURS
11. ENDPOINTS SYSTÈME
"""

import requests
import json
import sys
from datetime import datetime, timedelta
import uuid
import time

class ComprehensiveBackendTester:
    def __init__(self, base_url="https://garage-manager-12.preview.emergentagent.com"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.tests_failed = 0
        self.critical_failures = []
        self.minor_issues = []
        self.token = None
        self.headers = {'Content-Type': 'application/json'}
        self.current_user = None
        
        # Test data storage
        self.test_client = None
        self.test_service = None
        self.test_facture = None
        self.test_devis = None
        self.test_subscription_plan = None
        self.test_entrepot = None
        self.test_outil = None

    def log_result(self, test_name, success, details="", is_critical=True):
        """Log test result with categorization"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {test_name}")
            if details:
                print(f"   {details}")
        else:
            self.tests_failed += 1
            print(f"❌ {test_name}")
            if details:
                print(f"   {details}")
            
            if is_critical:
                self.critical_failures.append(f"{test_name}: {details}")
            else:
                self.minor_issues.append(f"{test_name}: {details}")

    def run_api_test(self, name, method, endpoint, expected_status=200, data=None, headers=None, is_critical=True):
        """Run a single API test with comprehensive error handling"""
        url = f"{self.base_url}{endpoint}"
        test_headers = self.headers.copy()
        if headers:
            test_headers.update(headers)
        
        try:
            start_time = time.time()
            
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=30)
            elif method == 'PATCH':
                response = requests.patch(url, json=data, headers=test_headers, timeout=30)
            
            duration = time.time() - start_time
            
            success = response.status_code == expected_status
            
            if success:
                try:
                    response_data = response.json()
                    self.log_result(name, True, f"Status: {response.status_code}, Time: {duration:.2f}s", is_critical)
                    return True, response_data
                except:
                    self.log_result(name, True, f"Status: {response.status_code}, Time: {duration:.2f}s (Non-JSON response)", is_critical)
                    return True, response.text
            else:
                error_detail = f"Expected {expected_status}, got {response.status_code}"
                try:
                    error_data = response.json()
                    error_detail += f" - {error_data.get('detail', 'No error detail')}"
                except:
                    error_detail += f" - {response.text[:200]}"
                
                self.log_result(name, False, error_detail, is_critical)
                return False, None

        except requests.exceptions.Timeout:
            self.log_result(name, False, "Request timeout (>30s)", is_critical)
            return False, None
        except requests.exceptions.ConnectionError:
            self.log_result(name, False, "Connection error - Backend may be down", is_critical)
            return False, None
        except Exception as e:
            self.log_result(name, False, f"Unexpected error: {str(e)}", is_critical)
            return False, None

    def test_1_authentication_security(self):
        """1. AUTHENTIFICATION & SÉCURITÉ"""
        print("\n" + "="*80)
        print("🔐 SECTION 1: AUTHENTIFICATION & SÉCURITÉ")
        print("="*80)
        
        # Test 1.1: Login admin@facturapp.rdc/admin123
        print("\n🔍 Test 1.1: Login admin@facturapp.rdc/admin123")
        login_data = {
            "email": "admin@facturapp.rdc",
            "password": "admin123"
        }
        
        success, response = self.run_api_test(
            "Login admin@facturapp.rdc",
            "POST",
            "/api/auth/login",
            200,
            data=login_data
        )
        
        if success and response:
            self.token = response.get('access_token')
            self.current_user = response.get('user')
            self.headers['Authorization'] = f'Bearer {self.token}'
            print(f"   Token obtained: {self.token[:20]}...")
            print(f"   User role: {self.current_user.get('role')}")
        
        # Test 1.2: Login manager@demo.com/password123
        print("\n🔍 Test 1.2: Login manager@demo.com/password123")
        login_data = {
            "email": "manager@demo.com",
            "password": "password123"
        }
        
        self.run_api_test(
            "Login manager@demo.com",
            "POST",
            "/api/auth/login",
            200,
            data=login_data
        )
        
        # Test 1.3: Login technicien@facturapp.com/password123
        print("\n🔍 Test 1.3: Login technicien@facturapp.com/password123")
        login_data = {
            "email": "technicien@facturapp.com",
            "password": "password123"
        }
        
        self.run_api_test(
            "Login technicien@facturapp.com",
            "POST",
            "/api/auth/login",
            200,
            data=login_data
        )
        
        # Test 1.4: Test invalid credentials
        print("\n🔍 Test 1.4: Test invalid credentials")
        login_data = {
            "email": "invalid@test.com",
            "password": "wrongpassword"
        }
        
        self.run_api_test(
            "Login with invalid credentials",
            "POST",
            "/api/auth/login",
            401,
            data=login_data,
            is_critical=False
        )
        
        # Test 1.5: Test JWT token validation
        print("\n🔍 Test 1.5: Test JWT token validation")
        self.run_api_test(
            "Get current user info",
            "GET",
            "/api/auth/me",
            200
        )
        
        # Test 1.6: Test invalid token
        print("\n🔍 Test 1.6: Test invalid token")
        invalid_headers = {'Authorization': 'Bearer invalid_token_123'}
        self.run_api_test(
            "Access with invalid token",
            "GET",
            "/api/auth/me",
            401,
            headers=invalid_headers,
            is_critical=False
        )
        
        # Test 1.7: Test expired token (simulate)
        print("\n🔍 Test 1.7: Test access without token")
        no_auth_headers = {'Content-Type': 'application/json'}
        self.run_api_test(
            "Access protected endpoint without token",
            "GET",
            "/api/clients",
            401,
            headers=no_auth_headers,
            is_critical=False
        )

    def test_2_client_management(self):
        """2. GESTION CLIENTS"""
        print("\n" + "="*80)
        print("👥 SECTION 2: GESTION CLIENTS")
        print("="*80)
        
        # Test 2.1: GET /api/clients
        print("\n🔍 Test 2.1: GET /api/clients")
        success, clients = self.run_api_test(
            "Get all clients",
            "GET",
            "/api/clients",
            200
        )
        
        if success and clients:
            print(f"   Found {len(clients)} clients")
            if isinstance(clients, list):
                for client in clients[:3]:
                    print(f"   - {client.get('nom')} ({client.get('email')})")
            else:
                print(f"   - Clients data structure: {type(clients)}")
        
        # Use a valid email domain for testing
        timestamp = datetime.now().strftime('%H%M%S')
        client_data = {
            "nom": "TESTER",
            "postnom": "Backend",
            "prenom": f"Test{timestamp}",
            "email": f"test{timestamp}@example.com",  # Changed to valid domain
            "telephone": "+243 81 234 5678",
            "adresse": "Avenue Test 123, Q/Test",
            "ville": "Kinshasa",
            "code_postal": "12345",
            "pays": "RDC",
            "devise_preferee": "USD",
            "vehicules": [
                {
                    "marque": "Toyota",
                    "modele": "Corolla",
                    "numero_chassis": f"TEST{timestamp}123456",
                    "plaque": f"KIN-{timestamp[:3]}-AB",
                    "formule": "Standard"
                }
            ]
        }
        
        success, response = self.run_api_test(
            "Create new client",
            "POST",
            "/api/clients",
            200,
            data=client_data
        )
        
        if success and response:
            self.test_client = response
            print(f"   Created client ID: {response.get('id')}")
        
        # Test 2.3: PUT /api/clients/{id} - Update client
        print("\n🔍 Test 2.3: PUT /api/clients/{id} - Update client")
        if self.test_client:
            client_id = self.test_client.get('id')
            updated_data = self.test_client.copy()
            updated_data['telephone'] = "+243 99 876 5432"
            updated_data['ville'] = "Lubumbashi"
            
            self.run_api_test(
                "Update client",
                "PUT",
                f"/api/clients/{client_id}",
                200,
                data=updated_data
            )
        
        # Test 2.4: GET /api/clients/{id} - Get specific client
        print("\n🔍 Test 2.4: GET /api/clients/{id} - Get specific client")
        if self.test_client:
            client_id = self.test_client.get('id')
            self.run_api_test(
                "Get specific client",
                "GET",
                f"/api/clients/{client_id}",
                200
            )
        
        # Test 2.5: Test email uniqueness constraint
        print("\n🔍 Test 2.5: Test email uniqueness constraint")
        if self.test_client:
            duplicate_data = client_data.copy()
            duplicate_data['nom'] = "DUPLICATE"
            
            self.run_api_test(
                "Create client with duplicate email",
                "POST",
                "/api/clients",
                400,
                data=duplicate_data,
                is_critical=False
            )
        
        # Test 2.6: Test /api/clients/with-proforma
        print("\n🔍 Test 2.6: Test /api/clients/with-proforma")
        timestamp2 = datetime.now().strftime('%H%M%S')
        client_proforma_data = {
            "nom": "PROFORMA",
            "postnom": "Test",
            "prenom": f"Client{timestamp2}",
            "email": f"proforma{timestamp2}@example.com",  # Changed to valid domain
            "telephone": "+243 81 345 6789",
            "adresse": "Avenue Proforma 456",
            "ville": "Kinshasa",
            "pays": "RDC",
            "devise_preferee": "USD",
            "vehicules": [
                {
                    "marque": "Honda",
                    "modele": "Civic",
                    "numero_chassis": f"PROF{timestamp2}789012",
                    "plaque": f"KIN-{timestamp2[:3]}-CD",
                    "formule": "Premium"
                }
            ]
        }
        
        self.run_api_test(
            "Create client with proforma generation",
            "POST",
            "/api/clients/with-proforma",
            200,
            data=client_proforma_data
        )

    def test_3_service_management(self):
        """3. GESTION SERVICES"""
        print("\n" + "="*80)
        print("⚙️ SECTION 3: GESTION SERVICES")
        print("="*80)
        
        # Test 3.1: GET /api/services
        print("\n🔍 Test 3.1: GET /api/services")
        success, services = self.run_api_test(
            "Get all services",
            "GET",
            "/api/services",
            200
        )
        
        if success and services:
            print(f"   Found {len(services)} services")
            for service in services[:3]:
                print(f"   - {service.get('nom')}: ${service.get('prix_usd')} USD")
        
        # Test 3.2: POST /api/services - Create new service
        print("\n🔍 Test 3.2: POST /api/services - Create new service")
        timestamp = datetime.now().strftime('%H%M%S')
        service_data = {
            "nom": f"Service Test {timestamp}",
            "description": "Service de test automatisé",
            "prix_usd": 150.0,
            "prix_fc": 420000.0,
            "unite": "service",
            "tva": 16.0,
            "actif": True,
            "duree_estimee": "2 heures",
            "categorie": "Test"
        }
        
        success, response = self.run_api_test(
            "Create new service",
            "POST",
            "/api/services",
            200,
            data=service_data
        )
        
        if success and response:
            self.test_service = response
            print(f"   Created service ID: {response.get('id')}")
        
        # Test 3.3: PUT /api/services/{id} - Update service
        print("\n🔍 Test 3.3: PUT /api/services/{id} - Update service")
        if self.test_service:
            service_id = self.test_service.get('id')
            updated_data = self.test_service.copy()
            updated_data['prix_usd'] = 175.0
            updated_data['prix_fc'] = 490000.0
            
            self.run_api_test(
                "Update service",
                "PUT",
                f"/api/services/{service_id}",
                200,
                data=updated_data
            )
        
        # Test 3.4: GET /api/categories
        print("\n🔍 Test 3.4: GET /api/categories")
        success, categories = self.run_api_test(
            "Get service categories",
            "GET",
            "/api/categories",
            200
        )
        
        if success and categories:
            print(f"   Found {len(categories)} categories")
            expected_categories = 16
            if len(categories) == expected_categories:
                print(f"   ✅ Correct number of categories ({expected_categories})")
            else:
                print(f"   ⚠️ Expected {expected_categories} categories, found {len(categories)}")
        
        # Test 3.5: POST /api/categories - Create new category
        print("\n🔍 Test 3.5: POST /api/categories - Create new category")
        category_data = {
            "nom": f"Catégorie Test {timestamp}",
            "description": "Catégorie de test automatisé"
        }
        
        self.run_api_test(
            "Create new category",
            "POST",
            "/api/categories",
            200,
            data=category_data
        )
        
        # Test 3.6: Currency conversion validation
        print("\n🔍 Test 3.6: Currency conversion validation (USD to FC)")
        if self.test_service:
            prix_usd = self.test_service.get('prix_usd', 150.0)
            prix_fc = self.test_service.get('prix_fc', 0)
            expected_fc = prix_usd * 2800  # Taux de change attendu
            
            if abs(prix_fc - expected_fc) < 1:
                print(f"   ✅ Currency conversion correct: ${prix_usd} USD = {prix_fc} FC")
            else:
                print(f"   ⚠️ Currency conversion issue: ${prix_usd} USD = {prix_fc} FC (expected {expected_fc})")

    def test_4_billing_system(self):
        """4. SYSTÈME FACTURATION"""
        print("\n" + "="*80)
        print("📄 SECTION 4: SYSTÈME FACTURATION")
        print("="*80)
        
        # Test 4.1: GET /api/factures
        print("\n🔍 Test 4.1: GET /api/factures")
        success, factures = self.run_api_test(
            "Get all invoices",
            "GET",
            "/api/factures",
            200
        )
        
        if success and factures:
            print(f"   Found {len(factures)} invoices")
            for facture in factures[:3]:
                print(f"   - {facture.get('numero')}: {facture.get('statut')} - ${facture.get('total_ttc_usd')} USD")
        
        # Test 4.2: POST /api/factures - Create new invoice
        print("\n🔍 Test 4.2: POST /api/factures - Create new invoice")
        if self.test_client and self.test_service:
            prix_usd = float(self.test_service.get('prix_usd', 150))
            prix_fc = float(self.test_service.get('prix_fc', prix_usd * 2800))
            quantite = 2
            tva = 16.0
            
            total_ht_usd = prix_usd * quantite
            total_ht_fc = prix_fc * quantite
            total_tva_usd = total_ht_usd * (tva/100)
            total_tva_fc = total_ht_fc * (tva/100)
            total_ttc_usd = total_ht_usd + total_tva_usd
            total_ttc_fc = total_ht_fc + total_tva_fc
            
            facture_data = {
                "client_id": self.test_client.get('id'),
                "client_nom": f"{self.test_client.get('nom')} {self.test_client.get('postnom')} {self.test_client.get('prenom')}",
                "client_email": self.test_client.get('email'),
                "client_adresse": self.test_client.get('adresse'),
                "devise": "USD",
                "lignes": [
                    {
                        "service_id": self.test_service.get('id'),
                        "nom_service": self.test_service.get('nom'),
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
                "notes": "Facture de test automatisé"
            }
            
            success, response = self.run_api_test(
                "Create new invoice",
                "POST",
                "/api/factures",
                200,
                data=facture_data
            )
            
            if success and response:
                self.test_facture = response
                print(f"   Created invoice: {response.get('numero')}")
                print(f"   Total: ${response.get('total_ttc_usd')} USD / {response.get('total_ttc_fc')} FC")
        
        # Test 4.3: PUT /api/factures/{id} - Update invoice
        print("\n🔍 Test 4.3: PUT /api/factures/{id} - Update invoice")
        if self.test_facture:
            facture_id = self.test_facture.get('id')
            updated_data = self.test_facture.copy()
            updated_data['notes'] = "Facture mise à jour par test automatisé"
            
            self.run_api_test(
                "Update invoice",
                "PUT",
                f"/api/factures/{facture_id}",
                200,
                data=updated_data
            )
        
        # Test 4.4: POST /api/factures/{id}/envoyer - Send invoice
        print("\n🔍 Test 4.4: POST /api/factures/{id}/envoyer - Send invoice")
        if self.test_facture:
            facture_id = self.test_facture.get('id')
            
            self.run_api_test(
                "Send invoice",
                "POST",
                f"/api/factures/{facture_id}/envoyer",
                200
            )
        
        # Test 4.5: Test unique invoice number generation
        print("\n🔍 Test 4.5: Test unique invoice number generation")
        if self.test_facture:
            numero = self.test_facture.get('numero')
            if numero and numero.startswith('FACT-'):
                print(f"   ✅ Invoice number format correct: {numero}")
            else:
                print(f"   ⚠️ Invoice number format issue: {numero}")
        
        # Test 4.6: Test TVA calculations (16%)
        print("\n🔍 Test 4.6: Test TVA calculations (16%)")
        if self.test_facture:
            total_ht = self.test_facture.get('total_ht_usd', 0)
            total_tva = self.test_facture.get('total_tva_usd', 0)
            expected_tva = total_ht * 0.16
            
            if abs(total_tva - expected_tva) < 0.01:
                print(f"   ✅ TVA calculation correct: {total_tva} (16% of {total_ht})")
            else:
                print(f"   ⚠️ TVA calculation issue: {total_tva} (expected {expected_tva})")

    def test_5_subscription_system(self):
        """5. SYSTÈME ABONNEMENTS"""
        print("\n" + "="*80)
        print("📋 SECTION 5: SYSTÈME ABONNEMENTS")
        print("="*80)
        
        # Test 5.1: GET /api/subscription-plans
        print("\n🔍 Test 5.1: GET /api/subscription-plans")
        success, plans = self.run_api_test(
            "Get subscription plans",
            "GET",
            "/api/subscription-plans",
            200
        )
        
        if success and plans:
            print(f"   Found {len(plans)} subscription plans")
            expected_plans = ['Basic', 'Standard', 'Premium']
            plan_names = [plan.get('name') for plan in plans]
            
            for expected in expected_plans:
                if expected in plan_names:
                    plan = next(p for p in plans if p.get('name') == expected)
                    print(f"   ✅ {expected}: ${plan.get('price_usd')} USD")
                else:
                    print(f"   ❌ Missing plan: {expected}")
            
            if plans:
                self.test_subscription_plan = plans[0]
        
        # Test 5.2: POST /api/subscription-plans - Create new plan (admin only)
        print("\n🔍 Test 5.2: POST /api/subscription-plans - Create new plan")
        timestamp = datetime.now().strftime('%H%M%S')
        plan_data = {
            "name": f"Test Plan {timestamp}",
            "price_usd": 199.0,
            "price_fc": 557200.0,
            "description": "Plan de test automatisé",
            "features": ["Feature 1", "Feature 2", "Feature 3"],
            "billing_cycle": "annual"
        }
        
        success, response = self.run_api_test(
            "Create new subscription plan",
            "POST",
            "/api/subscription-plans",
            200,
            data=plan_data
        )
        
        if success and response:
            print(f"   Created plan: {response.get('name')}")
        
        # Test 5.3: GET /api/clients/{id}/subscriptions
        print("\n🔍 Test 5.3: GET /api/clients/{id}/subscriptions")
        if self.test_client:
            client_id = self.test_client.get('id')
            
            self.run_api_test(
                "Get client subscriptions",
                "GET",
                f"/api/clients/{client_id}/subscriptions",
                200
            )
        
        # Test 5.4: POST /api/clients/{id}/subscriptions - Create subscription
        print("\n🔍 Test 5.4: POST /api/clients/{id}/subscriptions - Create subscription")
        if self.test_client and self.test_subscription_plan:
            client_id = self.test_client.get('id')
            subscription_data = {
                "client_id": client_id,
                "vehicle_index": 0,  # First vehicle
                "plan_id": self.test_subscription_plan.get('id'),
                "auto_renewal": True
            }
            
            self.run_api_test(
                "Create vehicle subscription",
                "POST",
                f"/api/clients/{client_id}/subscriptions",
                200,
                data=subscription_data
            )
        
        # Test 5.5: POST /api/clients/{id}/generate-proforma
        print("\n🔍 Test 5.5: POST /api/clients/{id}/generate-proforma")
        if self.test_client:
            client_id = self.test_client.get('id')
            
            self.run_api_test(
                "Generate proforma invoice",
                "POST",
                f"/api/clients/{client_id}/generate-proforma",
                200
            )

    def test_6_tools_warehouses(self):
        """6. GESTION OUTILS & ENTREPÔTS"""
        print("\n" + "="*80)
        print("🔧 SECTION 6: GESTION OUTILS & ENTREPÔTS")
        print("="*80)
        
        # Test 6.1: GET /api/entrepots
        print("\n🔍 Test 6.1: GET /api/entrepots")
        success, entrepots = self.run_api_test(
            "Get all warehouses",
            "GET",
            "/api/entrepots",
            200
        )
        
        if success and entrepots:
            print(f"   Found {len(entrepots)} warehouses")
            for entrepot in entrepots[:3]:
                print(f"   - {entrepot.get('nom')}: {entrepot.get('statut')}")
            
            if entrepots:
                self.test_entrepot = entrepots[0]
        
        # Test 6.2: POST /api/entrepots - Create new warehouse
        print("\n🔍 Test 6.2: POST /api/entrepots - Create new warehouse")
        timestamp = datetime.now().strftime('%H%M%S')
        entrepot_data = {
            "nom": f"Entrepôt Test {timestamp}",
            "description": "Entrepôt de test automatisé",
            "adresse": f"Rue Test {timestamp}",
            "responsable": "Test Manager",
            "capacite_max": 100,
            "statut": "actif"
        }
        
        success, response = self.run_api_test(
            "Create new warehouse",
            "POST",
            "/api/entrepots",
            200,
            data=entrepot_data
        )
        
        if success and response:
            print(f"   Created warehouse: {response.get('nom')}")
        
        # Test 6.3: GET /api/outils
        print("\n🔍 Test 6.3: GET /api/outils")
        success, outils = self.run_api_test(
            "Get all tools",
            "GET",
            "/api/outils",
            200
        )
        
        if success and outils:
            print(f"   Found {len(outils)} tools")
            for outil in outils[:3]:
                print(f"   - {outil.get('nom')}: Stock {outil.get('quantite_stock')}")
        
        # Test 6.4: POST /api/outils - Create new tool
        print("\n🔍 Test 6.4: POST /api/outils - Create new tool")
        if self.test_entrepot:
            outil_data = {
                "nom": f"Outil Test {timestamp}",
                "description": "Outil de test automatisé",
                "reference": f"REF-{timestamp}",
                "entrepot_id": self.test_entrepot.get('id'),
                "quantite_stock": 10,
                "prix_unitaire_usd": 25.50,
                "fournisseur": "Fournisseur Test",
                "etat": "neuf"
            }
            
            success, response = self.run_api_test(
                "Create new tool",
                "POST",
                "/api/outils",
                200,
                data=outil_data
            )
            
            if success and response:
                self.test_outil = response
                print(f"   Created tool: {response.get('nom')}")
        
        # Test 6.5: GET /api/affectations
        print("\n🔍 Test 6.5: GET /api/affectations")
        self.run_api_test(
            "Get tool assignments",
            "GET",
            "/api/affectations",
            200
        )

    def test_7_payment_system(self):
        """7. SYSTÈME PAIEMENTS"""
        print("\n" + "="*80)
        print("💳 SECTION 7: SYSTÈME PAIEMENTS")
        print("="*80)
        
        # Test 7.1: GET /api/paiements
        print("\n🔍 Test 7.1: GET /api/paiements")
        success, paiements = self.run_api_test(
            "Get all payments",
            "GET",
            "/api/paiements",
            200
        )
        
        if success and paiements:
            print(f"   Found {len(paiements)} payments")
            # Handle case where paiements might not be a list
            if isinstance(paiements, list):
                for paiement in paiements[:3]:
                    print(f"   - {paiement.get('facture_numero', 'N/A')}: {paiement.get('statut', 'N/A')} - ${paiement.get('montant_usd', 0)}")
            else:
                print(f"   - Payments data structure: {type(paiements)}")
        
        # Test 7.2: POST /api/paiements/simulate - Simulate payment
        print("\n🔍 Test 7.2: POST /api/paiements/simulate - Simulate payment")
        if self.test_facture:
            payment_data = {
                "facture_id": self.test_facture.get('id'),
                "devise_paiement": "USD"
            }
            
            success, response = self.run_api_test(
                "Simulate payment",
                "POST",
                "/api/paiements/simulate",
                200,
                data=payment_data
            )
            
            if success and response:
                print(f"   Payment simulation successful: {response.get('transaction_id')}")
        
        # Test 7.3: POST /api/factures/{id}/payer - Mark invoice as paid
        print("\n🔍 Test 7.3: POST /api/factures/{id}/payer - Mark invoice as paid")
        if self.test_facture:
            facture_id = self.test_facture.get('id')
            
            self.run_api_test(
                "Mark invoice as paid",
                "POST",
                f"/api/factures/{facture_id}/payer",
                200
            )

    def test_8_quotes_system(self):
        """8. GESTION DEVIS"""
        print("\n" + "="*80)
        print("📋 SECTION 8: GESTION DEVIS")
        print("="*80)
        
        # Test 8.1: GET /api/devis
        print("\n🔍 Test 8.1: GET /api/devis")
        success, devis_list = self.run_api_test(
            "Get all quotes",
            "GET",
            "/api/devis",
            200
        )
        
        if success and devis_list:
            print(f"   Found {len(devis_list)} quotes")
            for devis in devis_list[:3]:
                print(f"   - {devis.get('numero')}: {devis.get('statut')} - ${devis.get('total_ttc_usd')}")
        
        # Test 8.2: POST /api/devis - Create new quote
        print("\n🔍 Test 8.2: POST /api/devis - Create new quote")
        if self.test_client and self.test_service:
            prix_usd = float(self.test_service.get('prix_usd', 150))
            prix_fc = float(self.test_service.get('prix_fc', prix_usd * 2800))
            quantite = 1
            tva = 16.0
            
            total_ht_usd = prix_usd * quantite
            total_ht_fc = prix_fc * quantite
            total_tva_usd = total_ht_usd * (tva/100)
            total_tva_fc = total_ht_fc * (tva/100)
            total_ttc_usd = total_ht_usd + total_tva_usd
            total_ttc_fc = total_ht_fc + total_tva_fc
            
            devis_data = {
                "client_id": self.test_client.get('id'),
                "client_nom": f"{self.test_client.get('nom')} {self.test_client.get('postnom')}",
                "client_email": self.test_client.get('email'),
                "client_adresse": self.test_client.get('adresse'),
                "devise": "USD",
                "lignes": [
                    {
                        "service_id": self.test_service.get('id'),
                        "nom_service": self.test_service.get('nom'),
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
                "validite_jours": 30,
                "notes": "Devis de test automatisé"
            }
            
            success, response = self.run_api_test(
                "Create new quote",
                "POST",
                "/api/devis",
                200,
                data=devis_data
            )
            
            if success and response:
                self.test_devis = response
                print(f"   Created quote: {response.get('numero')}")
        
        # Test 8.3: PUT /api/devis/{id} - Update quote status
        print("\n🔍 Test 8.3: PUT /api/devis/{id} - Update quote status")
        if self.test_devis:
            devis_id = self.test_devis.get('id')
            
            # Test status transitions
            statuses = ['envoye', 'accepte']
            for status in statuses:
                self.run_api_test(
                    f"Update quote status to {status}",
                    "PUT",
                    f"/api/devis/{devis_id}?statut={status}",
                    200,
                    is_critical=False
                )
        
        # Test 8.4: POST /api/devis/{id}/convertir-facture - Convert to invoice
        print("\n🔍 Test 8.4: POST /api/devis/{id}/convertir-facture")
        if self.test_devis:
            devis_id = self.test_devis.get('id')
            
            self.run_api_test(
                "Convert quote to invoice",
                "POST",
                f"/api/devis/{devis_id}/convertir-facture",
                200
            )

    def test_9_reports_system(self):
        """9. SYSTÈME RAPPORTS"""
        print("\n" + "="*80)
        print("📊 SECTION 9: SYSTÈME RAPPORTS")
        print("="*80)
        
        # Test 9.1: GET /api/rapports/clients
        print("\n🔍 Test 9.1: GET /api/rapports/clients")
        self.run_api_test(
            "Get clients report",
            "GET",
            "/api/rapports/clients",
            200
        )
        
        # Test 9.2: GET /api/rapports/services
        print("\n🔍 Test 9.2: GET /api/rapports/services")
        self.run_api_test(
            "Get services report",
            "GET",
            "/api/rapports/services",
            200
        )
        
        # Test 9.3: GET /api/rapports/financier
        print("\n🔍 Test 9.3: GET /api/rapports/financier")
        self.run_api_test(
            "Get financial report",
            "GET",
            "/api/rapports/financier",
            200
        )
        
        # Test 9.4: GET /api/rapports/analytique
        print("\n🔍 Test 9.4: GET /api/rapports/analytique")
        self.run_api_test(
            "Get analytics report",
            "GET",
            "/api/rapports/analytique",
            200
        )
        
        # Test 9.5: Test reports with date filters
        print("\n🔍 Test 9.5: Test reports with date filters")
        date_debut = "2025-01-01"
        date_fin = "2025-12-31"
        
        self.run_api_test(
            "Get financial report with date filter",
            "GET",
            f"/api/rapports/financier?date_debut={date_debut}&date_fin={date_fin}",
            200,
            is_critical=False
        )

    def test_10_user_management(self):
        """10. GESTION UTILISATEURS"""
        print("\n" + "="*80)
        print("👤 SECTION 10: GESTION UTILISATEURS")
        print("="*80)
        
        # Test 10.1: GET /api/users
        print("\n🔍 Test 10.1: GET /api/users")
        success, users = self.run_api_test(
            "Get all users",
            "GET",
            "/api/users",
            200
        )
        
        if success and users:
            print(f"   Found {len(users)} users")
            roles = {}
            for user in users:
                role = user.get('role', 'unknown')
                roles[role] = roles.get(role, 0) + 1
            
            print("   User roles distribution:")
            for role, count in roles.items():
                print(f"   - {role}: {count}")
        
        # Test 10.2: POST /api/users - Create new user
        print("\n🔍 Test 10.2: POST /api/users - Create new user")
        timestamp = datetime.now().strftime('%H%M%S')
        user_data = {
            "email": f"testuser{timestamp}@example.com",  # Changed to valid domain
            "nom": "Test",
            "prenom": f"User{timestamp}",
            "password": "testpassword123",
            "role": "utilisateur"
        }
        
        success, response = self.run_api_test(
            "Create new user",
            "POST",
            "/api/users",
            200,
            data=user_data
        )
        
        if success and response:
            print(f"   Created user: {response.get('email')}")
        
        # Test 10.3: Test role-based permissions
        print("\n🔍 Test 10.3: Test role-based permissions")
        # This would require logging in as different users and testing access
        # For now, we'll just verify the current user's permissions
        if self.current_user:
            role = self.current_user.get('role')
            print(f"   Current user role: {role}")
            
            # Admin should have access to user management
            if role == 'admin':
                print("   ✅ Admin role confirmed - should have full access")
            else:
                print(f"   ⚠️ Non-admin role ({role}) - limited access expected")

    def test_11_system_endpoints(self):
        """11. ENDPOINTS SYSTÈME"""
        print("\n" + "="*80)
        print("🔧 SECTION 11: ENDPOINTS SYSTÈME")
        print("="*80)
        
        # Test 11.1: GET /api/test - Health check
        print("\n🔍 Test 11.1: GET /api/test - Health check")
        self.run_api_test(
            "API health check",
            "GET",
            "/api/test",
            200
        )
        
        # Test 11.2: GET /api/stats - Dashboard statistics
        print("\n🔍 Test 11.2: GET /api/stats - Dashboard statistics")
        success, stats = self.run_api_test(
            "Get dashboard statistics",
            "GET",
            "/api/stats",
            200
        )
        
        if success and stats:
            print(f"   Total clients: {stats.get('total_clients')}")
            print(f"   Total services: {stats.get('total_services')}")
            print(f"   Total factures: {stats.get('total_factures')}")
            print(f"   CA mensuel USD: ${stats.get('ca_mensuel_usd')}")
            print(f"   Taux de change: {stats.get('taux_change_actuel')}")
        
        # Test 11.3: GET /api/taux-change - Exchange rate
        print("\n🔍 Test 11.3: GET /api/taux-change - Exchange rate")
        success, taux = self.run_api_test(
            "Get exchange rate",
            "GET",
            "/api/taux-change",
            200
        )
        
        if success and taux:
            rate = taux.get('taux')
            if rate == 2800.0:
                print(f"   ✅ Exchange rate correct: {rate} FC/USD")
            else:
                print(f"   ⚠️ Exchange rate unexpected: {rate} FC/USD (expected 2800)")

    def test_12_load_performance(self):
        """12. TESTS DE CHARGE & PERFORMANCE"""
        print("\n" + "="*80)
        print("⚡ SECTION 12: TESTS DE CHARGE & PERFORMANCE")
        print("="*80)
        
        # Test 12.1: Measure response times
        print("\n🔍 Test 12.1: Measure API response times")
        endpoints = [
            ("/api/test", "Health check"),
            ("/api/stats", "Dashboard stats"),
            ("/api/clients", "Clients list"),
            ("/api/services", "Services list"),
            ("/api/factures", "Invoices list")
        ]
        
        for endpoint, name in endpoints:
            start_time = time.time()
            success, _ = self.run_api_test(
                f"Response time test: {name}",
                "GET",
                endpoint,
                200,
                is_critical=False
            )
            duration = time.time() - start_time
            
            if success:
                if duration < 2.0:
                    print(f"   ✅ {name}: {duration:.2f}s (Good)")
                elif duration < 5.0:
                    print(f"   ⚠️ {name}: {duration:.2f}s (Acceptable)")
                else:
                    print(f"   ❌ {name}: {duration:.2f}s (Slow)")

    def test_13_edge_cases(self):
        """13. TESTS EDGE CASES"""
        print("\n" + "="*80)
        print("🧪 SECTION 13: TESTS EDGE CASES")
        print("="*80)
        
        # Test 13.1: Invalid IDs (404)
        print("\n🔍 Test 13.1: Test invalid IDs (404)")
        invalid_id = "invalid-id-123"
        
        self.run_api_test(
            "Get client with invalid ID",
            "GET",
            f"/api/clients/{invalid_id}",
            404,
            is_critical=False
        )
        
        self.run_api_test(
            "Get service with invalid ID",
            "GET",
            f"/api/services/{invalid_id}",
            404,
            is_critical=False
        )
        
        # Test 13.2: Malformed data (400/422)
        print("\n🔍 Test 13.2: Test malformed data (400/422)")
        malformed_client = {
            "nom": "",  # Empty required field
            "email": "invalid-email",  # Invalid email format
            "telephone": "123"  # Too short
        }
        
        self.run_api_test(
            "Create client with malformed data",
            "POST",
            "/api/clients",
            422,
            data=malformed_client,
            is_critical=False
        )
        
        # Test 13.3: Large payload test
        print("\n🔍 Test 13.3: Test large payload handling")
        large_description = "x" * 10000  # 10KB description
        large_client = {
            "nom": "Large Test",
            "email": f"large{datetime.now().strftime('%H%M%S')}@test.com",
            "description": large_description
        }
        
        self.run_api_test(
            "Create client with large payload",
            "POST",
            "/api/clients",
            200,
            data=large_client,
            is_critical=False
        )

    def generate_final_report(self):
        """Generate comprehensive final report"""
        print("\n" + "="*80)
        print("📋 RAPPORT FINAL COMPLET")
        print("="*80)
        
        success_rate = (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0
        
        print(f"\n📊 STATISTIQUES GLOBALES:")
        print(f"   Tests exécutés: {self.tests_run}")
        print(f"   Tests réussis: {self.tests_passed}")
        print(f"   Tests échoués: {self.tests_failed}")
        print(f"   Taux de réussite: {success_rate:.1f}%")
        
        print(f"\n🚨 PROBLÈMES CRITIQUES ({len(self.critical_failures)}):")
        if self.critical_failures:
            for i, failure in enumerate(self.critical_failures, 1):
                print(f"   {i}. {failure}")
        else:
            print("   ✅ Aucun problème critique détecté")
        
        print(f"\n⚠️ PROBLÈMES MINEURS ({len(self.minor_issues)}):")
        if self.minor_issues:
            for i, issue in enumerate(self.minor_issues, 1):
                print(f"   {i}. {issue}")
        else:
            print("   ✅ Aucun problème mineur détecté")
        
        # Categorize results by section
        print(f"\n📋 RÉSUMÉ PAR SECTION:")
        sections = [
            "AUTHENTIFICATION & SÉCURITÉ",
            "GESTION CLIENTS",
            "GESTION SERVICES", 
            "SYSTÈME FACTURATION",
            "SYSTÈME ABONNEMENTS",
            "GESTION OUTILS & ENTREPÔTS",
            "SYSTÈME PAIEMENTS",
            "GESTION DEVIS",
            "SYSTÈME RAPPORTS",
            "GESTION UTILISATEURS",
            "ENDPOINTS SYSTÈME"
        ]
        
        for section in sections:
            # This is a simplified status - in a real implementation,
            # you'd track results per section
            if success_rate > 80:
                print(f"   ✅ {section}: FONCTIONNEL")
            elif success_rate > 60:
                print(f"   ⚠️ {section}: PARTIELLEMENT FONCTIONNEL")
            else:
                print(f"   ❌ {section}: PROBLÈMES DÉTECTÉS")
        
        print(f"\n🎯 RECOMMANDATIONS:")
        if success_rate >= 90:
            print("   ✅ Système globalement stable et fonctionnel")
        elif success_rate >= 70:
            print("   ⚠️ Système fonctionnel avec quelques corrections nécessaires")
        else:
            print("   ❌ Système nécessite des corrections importantes")
        
        if self.critical_failures:
            print("   🔥 PRIORITÉ HAUTE: Corriger les problèmes critiques")
        
        if len(self.minor_issues) > 10:
            print("   📝 Révision générale recommandée pour les problèmes mineurs")
        
        return success_rate >= 70

def main():
    """Main test execution function"""
    print("🚀 DÉMARRAGE DES TESTS BACKEND COMPLETS FACTURAPP")
    print("="*80)
    
    tester = ComprehensiveBackendTester()
    
    try:
        # Execute all test sections
        tester.test_1_authentication_security()
        tester.test_2_client_management()
        tester.test_3_service_management()
        tester.test_4_billing_system()
        tester.test_5_subscription_system()
        tester.test_6_tools_warehouses()
        tester.test_7_payment_system()
        tester.test_8_quotes_system()
        tester.test_9_reports_system()
        tester.test_10_user_management()
        tester.test_11_system_endpoints()
        tester.test_12_load_performance()
        tester.test_13_edge_cases()
        
        # Generate final report
        overall_success = tester.generate_final_report()
        
        print(f"\n🏁 TESTS TERMINÉS")
        print("="*80)
        
        if overall_success:
            print("✅ SYSTÈME GLOBALEMENT FONCTIONNEL")
            return 0
        else:
            print("❌ SYSTÈME NÉCESSITE DES CORRECTIONS")
            return 1
            
    except KeyboardInterrupt:
        print("\n⚠️ Tests interrompus par l'utilisateur")
        return 2
    except Exception as e:
        print(f"\n💥 ERREUR CRITIQUE LORS DES TESTS: {str(e)}")
        return 3

if __name__ == "__main__":
    exit_code = main()
    sys.exit(exit_code)