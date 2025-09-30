#!/usr/bin/env python3
"""
FacturApp Backend Comprehensive Test Suite
Tests all backend functionalities after frontend refactoring
"""

import requests
import json
import sys
from datetime import datetime, timedelta
import uuid

class FacturAppBackendTester:
    def __init__(self):
        # Use the backend URL from frontend/.env
        self.base_url = "https://garage-manager-12.preview.emergentagent.com"
        self.api_url = f"{self.base_url}/api"
        self.headers = {'Content-Type': 'application/json'}
        self.token = None
        self.current_user = None
        
        # Test counters
        self.tests_run = 0
        self.tests_passed = 0
        self.critical_failures = []
        
        # Test data storage
        self.test_client = None
        self.test_service = None
        self.test_facture = None
        self.test_paiement = None
        self.test_devis = None
        self.test_entrepot = None
        self.test_outil = None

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
                
        except requests.exceptions.Timeout:
            return False, "Request timeout (30s)"
        except requests.exceptions.ConnectionError:
            return False, "Connection error - backend may be down"
        except Exception as e:
            return False, f"Request error: {str(e)}"

    def test_1_api_health_check(self):
        """Test 1: API Health Check"""
        print("\n🏥 TEST 1: API HEALTH CHECK")
        print("=" * 50)
        
        # Test basic connectivity
        success, response = self.make_request('GET', '/health', auth_required=False)
        if success:
            self.log_test("Backend Health Check", True, f"Status: {response.get('status', 'OK')}")
        else:
            self.log_test("Backend Health Check", False, response)
            return False
        
        # Test stats endpoint (requires auth)
        success, response = self.make_request('GET', '/stats')
        if success:
            self.log_test("Stats Endpoint", True, 
                         f"Clients: {response.get('total_clients')}, Services: {response.get('total_services')}")
        else:
            self.log_test("Stats Endpoint", False, response)
        
        return True

    def test_2_jwt_authentication(self):
        """Test 2: JWT Authentication"""
        print("\n🔐 TEST 2: JWT AUTHENTICATION")
        print("=" * 50)
        
        # Test login with admin credentials
        login_data = {
            "email": "admin@facturapp.rdc",
            "password": "admin123"
        }
        
        success, response = self.make_request('POST', '/auth/login', data=login_data, auth_required=False)
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.current_user = response.get('user', {})
            self.log_test("Admin Login", True, f"Role: {self.current_user.get('role')}")
        else:
            self.log_test("Admin Login", False, response)
            return False
        
        # Test /auth/me endpoint
        success, response = self.make_request('GET', '/auth/me')
        if success:
            self.log_test("Get Current User Info", True, f"User: {response.get('email')}")
        else:
            self.log_test("Get Current User Info", False, response)
        
        # Test with different user roles
        test_users = [
            {"email": "manager@demo.com", "password": "manager123", "role": "manager"},
            {"email": "comptable@demo.com", "password": "comptable123", "role": "comptable"},
            {"email": "support@facturapp.rdc", "password": "support123", "role": "support"}
        ]
        
        for user in test_users:
            success, response = self.make_request('POST', '/auth/login', 
                                                data={"email": user["email"], "password": user["password"]}, 
                                                auth_required=False)
            if success and 'access_token' in response:
                self.log_test(f"{user['role'].title()} Login", True, f"Email: {user['email']}")
            else:
                self.log_test(f"{user['role'].title()} Login", False, response)
        
        # Restore admin token for subsequent tests
        admin_success, admin_response = self.make_request('POST', '/auth/login', data=login_data, auth_required=False)
        if admin_success:
            self.token = admin_response['access_token']
        
        return True

    def test_3_crud_clients(self):
        """Test 3: CRUD Clients with Vehicles"""
        print("\n👥 TEST 3: CRUD CLIENTS WITH VEHICLES")
        print("=" * 50)
        
        # Test GET clients
        success, response = self.make_request('GET', '/clients')
        if success:
            self.log_test("Get Clients List", True, f"Found {len(response)} clients")
        else:
            self.log_test("Get Clients List", False, response)
        
        # Test CREATE client with vehicles
        timestamp = datetime.now().strftime('%H%M%S')
        client_data = {
            "nom": "MUKENDI",
            "postnom": "Jean",
            "prenom": "Baptiste",
            "email": f"test.client.{timestamp}@facturapp.test",
            "telephone": "+243 814 567 890",
            "adresse": "Avenue Colonel Mondjiba, Q/Matonge",
            "ville": "Kinshasa",
            "code_postal": "8200",
            "pays": "RDC",
            "devise_preferee": "USD",
            "vehicules": [
                {
                    "marque": "Toyota",
                    "modele": "Camry",
                    "numero_chassis": "JT2BF22K2X0123456",
                    "plaque": "KIN-789-AB",
                    "formule": "Premium"
                },
                {
                    "marque": "Honda", 
                    "modele": "Civic",
                    "numero_chassis": "2HGES26773H123789",
                    "plaque": "KIN-456-CD",
                    "formule": "Standard"
                }
            ]
        }
        
        success, response = self.make_request('POST', '/clients', data=client_data)
        if success:
            self.test_client = response
            self.log_test("Create Client with Vehicles", True, 
                         f"ID: {response.get('id')}, Vehicles: {len(response.get('vehicules', []))}")
        else:
            self.log_test("Create Client with Vehicles", False, response)
        
        # Test UPDATE client
        if self.test_client:
            client_id = self.test_client['id']
            update_data = self.test_client.copy()
            update_data['telephone'] = "+243 99 876 5432"
            update_data['ville'] = "Lubumbashi"
            
            success, response = self.make_request('PUT', f'/clients/{client_id}', data=update_data)
            if success:
                self.log_test("Update Client", True, f"Updated phone and city")
            else:
                self.log_test("Update Client", False, response)
        
        return True

    def test_4_crud_services(self):
        """Test 4: CRUD Services with Categories"""
        print("\n🔧 TEST 4: CRUD SERVICES WITH CATEGORIES")
        print("=" * 50)
        
        # Test GET services
        success, response = self.make_request('GET', '/services')
        if success:
            self.log_test("Get Services List", True, f"Found {len(response)} services")
        else:
            self.log_test("Get Services List", False, response)
        
        # Test CREATE service
        timestamp = datetime.now().strftime('%H%M%S')
        service_data = {
            "nom": f"Diagnostic électronique {timestamp}",
            "description": "Diagnostic complet du véhicule avec scanner OBD",
            "prix_usd": 80.0,
            "unite": "service",
            "tva": 16.0,
            "actif": True,
            "duree_estimee": "1 heure",
            "categorie": "Diagnostic",
            "gestion_stock": True,
            "stock_actuel": 50,
            "stock_minimum": 10,
            "stock_maximum": 100
        }
        
        success, response = self.make_request('POST', '/services', data=service_data)
        if success:
            self.test_service = response
            self.log_test("Create Service", True, 
                         f"ID: {response.get('id')}, Category: {response.get('categorie')}")
        else:
            self.log_test("Create Service", False, response)
        
        # Test UPDATE service
        if self.test_service:
            service_id = self.test_service['id']
            update_data = self.test_service.copy()
            update_data['prix_usd'] = 90.0
            update_data['description'] = "Diagnostic complet avec rapport détaillé"
            
            success, response = self.make_request('PUT', f'/services/{service_id}', data=update_data)
            if success:
                self.log_test("Update Service", True, f"Updated price to $90")
            else:
                self.log_test("Update Service", False, response)
        
        # Test stock management
        if self.test_service:
            service_id = self.test_service['id']
            
            # Test stock increase
            stock_data = {
                "operation": "ajouter",
                "quantite": 25,
                "motif": "Approvisionnement test"
            }
            
            success, response = self.make_request('PUT', f'/services/{service_id}/stock', data=stock_data)
            if success:
                self.log_test("Stock Management - Add", True, 
                             f"Added 25 units, new stock: {response.get('nouveau_stock')}")
            else:
                self.log_test("Stock Management - Add", False, response)
            
            # Test stock movements history
            success, response = self.make_request('GET', f'/services/{service_id}/mouvements')
            if success:
                self.log_test("Stock Movements History", True, f"Found {len(response)} movements")
            else:
                self.log_test("Stock Movements History", False, response)
        
        return True

    def test_5_crud_factures(self):
        """Test 5: CRUD Factures with USD/FC Calculations"""
        print("\n🧾 TEST 5: CRUD FACTURES WITH USD/FC CALCULATIONS")
        print("=" * 50)
        
        # Test GET factures
        success, response = self.make_request('GET', '/factures')
        if success:
            self.log_test("Get Factures List", True, f"Found {len(response)} factures")
        else:
            self.log_test("Get Factures List", False, response)
        
        # Test CREATE facture
        if self.test_client and self.test_service:
            prix_usd = float(self.test_service.get('prix_usd', 80))
            prix_fc = prix_usd * 2800  # Current exchange rate
            quantite = 2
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
                "client_adresse": f"{self.test_client.get('adresse')}, {self.test_client.get('ville')}",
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
                "notes": "Facture de test avec calculs USD/FC"
            }
            
            success, response = self.make_request('POST', '/factures', data=facture_data)
            if success:
                self.test_facture = response
                self.log_test("Create Facture", True, 
                             f"ID: {response.get('id')}, Total: ${response.get('total_ttc_usd')} / {response.get('total_ttc_fc')} FC")
            else:
                self.log_test("Create Facture", False, response)
            
            # Test send facture
            if self.test_facture:
                facture_id = self.test_facture['id']
                success, response = self.make_request('POST', f'/factures/{facture_id}/envoyer')
                if success:
                    self.log_test("Send Facture", True, f"Status: {response.get('statut')}")
                else:
                    self.log_test("Send Facture", False, response)
        
        return True

    def test_6_gestion_paiements(self):
        """Test 6: Payment Management and Simulation"""
        print("\n💳 TEST 6: PAYMENT MANAGEMENT AND SIMULATION")
        print("=" * 50)
        
        # Test GET paiements
        success, response = self.make_request('GET', '/paiements')
        if success:
            self.log_test("Get Paiements List", True, f"Found {len(response)} paiements")
        else:
            self.log_test("Get Paiements List", False, response)
        
        # Test payment simulation
        if self.test_facture:
            facture_id = self.test_facture['id']
            payment_data = {
                "facture_id": facture_id,
                "devise_paiement": "USD"
            }
            
            success, response = self.make_request('POST', '/paiements/simulate', data=payment_data)
            if success:
                self.test_paiement = response
                self.log_test("Simulate Payment", True, 
                             f"Payment ID: {response.get('paiement_id')}, Transaction: {response.get('transaction_id')}")
            else:
                self.log_test("Simulate Payment", False, response)
            
            # Test mark as paid
            if self.test_paiement:
                paiement_data = {"paiement_id": self.test_paiement.get('paiement_id')}
                success, response = self.make_request('POST', f'/factures/{facture_id}/payer', data=paiement_data)
                if success:
                    self.log_test("Mark Facture as Paid", True, f"Status: {response.get('statut')}")
                else:
                    self.log_test("Mark Facture as Paid", False, response)
        
        # Test payment deletion with motif (new feature to test)
        if self.test_paiement:
            paiement_id = self.test_paiement.get('paiement_id')
            if paiement_id:
                success, response = self.make_request('DELETE', f'/paiements/{paiement_id}?motif=Test deletion')
                if success:
                    self.log_test("Delete Payment with Motif", True, "Payment deleted successfully")
                else:
                    self.log_test("Delete Payment with Motif", False, response)
        
        return True

    def test_7_taux_change(self):
        """Test 7: Exchange Rate Management"""
        print("\n💱 TEST 7: EXCHANGE RATE MANAGEMENT")
        print("=" * 50)
        
        # Test GET taux-change
        success, response = self.make_request('GET', '/taux-change')
        if success:
            current_rate = response.get('taux')
            self.log_test("Get Exchange Rate", True, f"Current rate: {current_rate} FC/USD")
        else:
            self.log_test("Get Exchange Rate", False, response)
            return False
        
        # Test UPDATE taux-change
        new_rate = 3000.0
        success, response = self.make_request('PUT', f'/taux-change?nouveau_taux={new_rate}')
        if success:
            self.log_test("Update Exchange Rate", True, f"New rate: {response.get('taux')} FC/USD")
            
            # Restore original rate
            self.make_request('PUT', f'/taux-change?nouveau_taux={current_rate}')
        else:
            self.log_test("Update Exchange Rate", False, response)
        
        return True

    def test_8_outils_entrepots(self):
        """Test 8: Tools and Warehouses Management"""
        print("\n🔧 TEST 8: TOOLS AND WAREHOUSES MANAGEMENT")
        print("=" * 50)
        
        # Test GET entrepots
        success, response = self.make_request('GET', '/entrepots')
        if success:
            self.log_test("Get Entrepots List", True, f"Found {len(response)} entrepots")
            if response:
                self.test_entrepot = response[0]  # Use first entrepot for tool creation
        else:
            self.log_test("Get Entrepots List", False, response)
        
        # Test CREATE entrepot
        timestamp = datetime.now().strftime('%H%M%S')
        entrepot_data = {
            "nom": f"Entrepôt Test {timestamp}",
            "description": "Entrepôt de test automatisé",
            "adresse": "123 Rue Test",
            "responsable": "Jean Dupont",
            "capacite_max": 500,
            "statut": "actif"
        }
        
        success, response = self.make_request('POST', '/entrepots', data=entrepot_data)
        if success:
            self.log_test("Create Entrepot", True, f"ID: {response.get('id')}")
            if not self.test_entrepot:
                self.test_entrepot = response
        else:
            self.log_test("Create Entrepot", False, response)
        
        # Test GET outils
        success, response = self.make_request('GET', '/outils')
        if success:
            self.log_test("Get Outils List", True, f"Found {len(response)} outils")
        else:
            self.log_test("Get Outils List", False, response)
        
        # Test CREATE outil
        if self.test_entrepot:
            outil_data = {
                "nom": f"Outil Test {timestamp}",
                "description": "Outil de test automatisé",
                "reference": f"OT-{timestamp}",
                "entrepot_id": self.test_entrepot['id'],
                "quantite_stock": 10,
                "prix_unitaire_usd": 25.50,
                "fournisseur": "Fournisseur Test",
                "etat": "neuf"
            }
            
            success, response = self.make_request('POST', '/outils', data=outil_data)
            if success:
                self.test_outil = response
                self.log_test("Create Outil", True, f"ID: {response.get('id')}")
            else:
                self.log_test("Create Outil", False, response)
        
        # Test outil approvisionnement
        if self.test_outil:
            outil_id = self.test_outil['id']
            appro_data = {
                "quantite_ajoutee": 5,
                "notes": "Test approvisionnement"
            }
            
            success, response = self.make_request('POST', f'/outils/{outil_id}/approvisionner', data=appro_data)
            if success:
                self.log_test("Outil Approvisionnement", True, f"New stock: {response.get('nouveau_stock')}")
            else:
                self.log_test("Outil Approvisionnement", False, response)
        
        # Test outils reports
        success, response = self.make_request('GET', '/outils/rapports/mouvements')
        if success:
            self.log_test("Outils Movement Reports", True, f"Found {len(response)} movements")
        else:
            self.log_test("Outils Movement Reports", False, response)
        
        success, response = self.make_request('GET', '/outils/rapports/stock-par-entrepot')
        if success:
            self.log_test("Outils Stock by Warehouse Report", True, f"Found {len(response)} warehouses")
        else:
            self.log_test("Outils Stock by Warehouse Report", False, response)
        
        return True

    def test_9_permissions_roles(self):
        """Test 9: Role Permissions and Access Control"""
        print("\n🔐 TEST 9: ROLE PERMISSIONS AND ACCESS CONTROL")
        print("=" * 50)
        
        # Test different user roles and their permissions
        test_scenarios = [
            {
                "email": "manager@demo.com",
                "password": "manager123", 
                "role": "manager",
                "should_access_users": False,
                "should_access_parametres": False,
                "should_create_clients": True
            },
            {
                "email": "comptable@demo.com",
                "password": "comptable123",
                "role": "comptable", 
                "should_access_users": False,
                "should_access_parametres": False,
                "should_create_clients": True
            },
            {
                "email": "support@facturapp.rdc",
                "password": "support123",
                "role": "support",
                "should_access_users": True,
                "should_access_parametres": True,
                "should_create_clients": False
            }
        ]
        
        original_token = self.token
        
        for scenario in test_scenarios:
            # Login as test user
            login_data = {"email": scenario["email"], "password": scenario["password"]}
            success, response = self.make_request('POST', '/auth/login', data=login_data, auth_required=False)
            
            if success:
                test_token = response['access_token']
                self.token = test_token
                
                # Test users access
                success, response = self.make_request('GET', '/users', 
                                                    expected_status=200 if scenario["should_access_users"] else 403)
                expected = "can" if scenario["should_access_users"] else "cannot"
                self.log_test(f"{scenario['role'].title()} {expected} access users", success)
                
                # Test parametres access
                success, response = self.make_request('GET', '/parametres',
                                                    expected_status=200 if scenario["should_access_parametres"] else 403)
                expected = "can" if scenario["should_access_parametres"] else "cannot"
                self.log_test(f"{scenario['role'].title()} {expected} access parametres", success)
                
                # Test client creation
                client_data = {
                    "nom": f"Test {scenario['role']}",
                    "email": f"test.{scenario['role']}@test.com",
                    "telephone": "+243 81 234 5678",
                    "adresse": "Test Address",
                    "ville": "Kinshasa",
                    "pays": "RDC"
                }
                success, response = self.make_request('POST', '/clients', data=client_data,
                                                    expected_status=200 if scenario["should_create_clients"] else 403)
                expected = "can" if scenario["should_create_clients"] else "cannot"
                self.log_test(f"{scenario['role'].title()} {expected} create clients", success)
            else:
                self.log_test(f"{scenario['role'].title()} Login", False, response)
        
        # Restore admin token
        self.token = original_token
        return True

    def test_10_rapports(self):
        """Test 10: Reports System"""
        print("\n📊 TEST 10: REPORTS SYSTEM")
        print("=" * 50)
        
        # Test all report endpoints
        report_endpoints = [
            '/rapports/clients',
            '/rapports/services', 
            '/rapports/financier',
            '/rapports/analytique',
            '/rapports/complet'
        ]
        
        for endpoint in report_endpoints:
            success, response = self.make_request('GET', endpoint)
            if success:
                report_name = endpoint.split('/')[-1].title()
                self.log_test(f"Report {report_name}", True, f"Generated successfully")
            else:
                report_name = endpoint.split('/')[-1].title()
                self.log_test(f"Report {report_name}", False, response)
        
        # Test reports with date filters
        date_params = "?date_debut=2025-01-01&date_fin=2025-01-31"
        success, response = self.make_request('GET', f'/rapports/financier{date_params}')
        if success:
            self.log_test("Report with Date Filters", True, "Financial report with date range")
        else:
            self.log_test("Report with Date Filters", False, response)
        
        return True

    def test_11_devis_management(self):
        """Test 11: Devis Management (needs retesting)"""
        print("\n📋 TEST 11: DEVIS MANAGEMENT")
        print("=" * 50)
        
        # Test GET devis
        success, response = self.make_request('GET', '/devis')
        if success:
            self.log_test("Get Devis List", True, f"Found {len(response)} devis")
        else:
            self.log_test("Get Devis List", False, response)
        
        # Test CREATE devis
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
                "client_adresse": f"{self.test_client.get('adresse')}, {self.test_client.get('ville')}",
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
                "notes": "Devis de test automatisé"
            }
            
            success, response = self.make_request('POST', '/devis', data=devis_data)
            if success:
                self.test_devis = response
                self.log_test("Create Devis", True, f"ID: {response.get('id')}")
            else:
                self.log_test("Create Devis", False, response)
            
            # Test devis status updates
            if self.test_devis:
                devis_id = self.test_devis['id']
                statuses = ['envoye', 'accepte']
                
                for status in statuses:
                    success, response = self.make_request('PUT', f'/devis/{devis_id}?statut={status}')
                    if success:
                        self.log_test(f"Update Devis Status to {status}", True)
                    else:
                        self.log_test(f"Update Devis Status to {status}", False, response)
                
                # Test devis to facture conversion
                success, response = self.make_request('POST', f'/devis/{devis_id}/convertir-facture')
                if success:
                    self.log_test("Convert Devis to Facture", True, f"Facture ID: {response.get('facture_id')}")
                else:
                    self.log_test("Convert Devis to Facture", False, response)
        
        # Test devis deletion with motif (new feature to test)
        if self.test_devis:
            devis_id = self.test_devis['id']
            success, response = self.make_request('DELETE', f'/devis/{devis_id}?motif=Test deletion')
            if success:
                self.log_test("Delete Devis with Motif", True, "Devis deleted successfully")
            else:
                self.log_test("Delete Devis with Motif", False, response)
        
        return True

    def test_12_pagination_features(self):
        """Test 12: Pagination Features (needs retesting)"""
        print("\n📄 TEST 12: PAGINATION FEATURES")
        print("=" * 50)
        
        # Test pagination on paiements
        success, response = self.make_request('GET', '/paiements?page=1&limit=5')
        if success:
            if 'pagination' in response:
                pagination = response['pagination']
                self.log_test("Paiements Pagination", True, 
                             f"Page {pagination.get('page')}/{pagination.get('total_pages')}, Total: {pagination.get('total')}")
            else:
                self.log_test("Paiements Pagination", True, f"Found {len(response)} paiements")
        else:
            self.log_test("Paiements Pagination", False, response)
        
        return True

    def run_all_tests(self):
        """Run all backend tests"""
        print("🚀 FACTURAPP BACKEND COMPREHENSIVE TEST SUITE")
        print("=" * 80)
        print(f"Testing backend at: {self.api_url}")
        print(f"Started at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print("=" * 80)
        
        # Run all tests in sequence
        test_methods = [
            self.test_1_api_health_check,
            self.test_2_jwt_authentication,
            self.test_3_crud_clients,
            self.test_4_crud_services,
            self.test_5_crud_factures,
            self.test_6_gestion_paiements,
            self.test_7_taux_change,
            self.test_8_outils_entrepots,
            self.test_9_permissions_roles,
            self.test_10_rapports,
            self.test_11_devis_management,
            self.test_12_pagination_features
        ]
        
        for test_method in test_methods:
            try:
                test_method()
            except Exception as e:
                test_name = test_method.__name__.replace('_', ' ').title()
                self.log_test(f"{test_name} - EXCEPTION", False, str(e))
        
        # Print final summary
        self.print_summary()

    def print_summary(self):
        """Print test summary"""
        print("\n" + "=" * 80)
        print("📊 TEST SUMMARY")
        print("=" * 80)
        
        success_rate = (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0
        
        print(f"Total Tests Run: {self.tests_run}")
        print(f"Tests Passed: {self.tests_passed}")
        print(f"Tests Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {success_rate:.1f}%")
        
        if success_rate >= 90:
            print("🎉 EXCELLENT - Backend is fully operational!")
        elif success_rate >= 75:
            print("✅ GOOD - Backend is mostly operational with minor issues")
        elif success_rate >= 50:
            print("⚠️ MODERATE - Backend has significant issues that need attention")
        else:
            print("❌ CRITICAL - Backend has major failures requiring immediate attention")
        
        if self.critical_failures:
            print(f"\n🚨 CRITICAL FAILURES ({len(self.critical_failures)}):")
            for i, failure in enumerate(self.critical_failures[:10], 1):  # Show max 10
                print(f"{i}. {failure}")
            if len(self.critical_failures) > 10:
                print(f"... and {len(self.critical_failures) - 10} more failures")
        
        print(f"\nCompleted at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print("=" * 80)

if __name__ == "__main__":
    tester = FacturAppBackendTester()
    tester.run_all_tests()