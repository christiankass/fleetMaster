import requests
import sys
import json
from datetime import datetime, timedelta

class SubscriptionTester:
    def __init__(self, base_url="https://autofix-admin-3.preview.emergentagent.com"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.token = None
        self.headers = {'Content-Type': 'application/json'}
        self.current_user = None
        self.test_client = None
        self.test_plans = []
        self.test_subscriptions = []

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

    def authenticate(self, email="admin@facturapp.rdc", password="admin123"):
        """Authenticate with the API"""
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
            print("❌ Authentication failed")
            return False

    def test_subscription_plans_crud(self):
        """Test all subscription plans CRUD operations"""
        print("\n" + "=" * 60)
        print("📋 TESTING SUBSCRIPTION PLANS CRUD OPERATIONS")
        print("=" * 60)
        
        # 1. Test GET /api/subscription-plans - Get all plans
        print("\n🔍 Testing GET /api/subscription-plans")
        success, plans = self.run_test(
            "Get All Subscription Plans",
            "GET",
            "/api/subscription-plans",
            200
        )
        
        if not success:
            print("❌ Failed to get subscription plans")
            return False
        
        print(f"📋 Found {len(plans)} subscription plans")
        
        # Verify default plans exist (Basic $220, Standard $250, Premium $350)
        expected_plans = [
            {"name": "Basic", "price_usd": 220.0},
            {"name": "Standard", "price_usd": 250.0},
            {"name": "Premium", "price_usd": 350.0}
        ]
        
        for expected_plan in expected_plans:
            found_plan = next((p for p in plans if p.get('name') == expected_plan['name']), None)
            if found_plan:
                if found_plan.get('price_usd') == expected_plan['price_usd']:
                    print(f"✅ {expected_plan['name']} plan found with correct price: ${expected_plan['price_usd']}")
                else:
                    print(f"❌ {expected_plan['name']} plan found but wrong price: ${found_plan.get('price_usd')} (expected ${expected_plan['price_usd']})")
            else:
                print(f"❌ {expected_plan['name']} plan not found")
        
        self.test_plans = plans
        
        # 2. Test GET /api/subscription-plans/{id} - Get specific plan
        if plans:
            plan_id = plans[0].get('id')
            print(f"\n🔍 Testing GET /api/subscription-plans/{plan_id}")
            success, specific_plan = self.run_test(
                "Get Specific Subscription Plan",
                "GET",
                f"/api/subscription-plans/{plan_id}",
                200
            )
            
            if success:
                print(f"✅ Retrieved plan: {specific_plan.get('name')} - ${specific_plan.get('price_usd')}")
            else:
                print("❌ Failed to get specific subscription plan")
        
        # 3. Test POST /api/subscription-plans - Create new plan (admin only)
        print("\n🔍 Testing POST /api/subscription-plans - Create new plan")
        new_plan_data = {
            "name": "Enterprise",
            "price_usd": 500.0,
            "price_fc": 1400000.0,
            "description": "Enterprise plan with all features",
            "features": [
                "All Premium features",
                "Priority support",
                "Custom integrations",
                "Dedicated account manager"
            ],
            "billing_cycle": "annual"
        }
        
        success, created_plan = self.run_test(
            "Create New Subscription Plan",
            "POST",
            "/api/subscription-plans",
            200,
            data=new_plan_data
        )
        
        if success:
            print(f"✅ Created new plan: {created_plan.get('name')} - ${created_plan.get('price_usd')}")
            self.test_plans.append(created_plan)
        else:
            print("❌ Failed to create new subscription plan")
        
        # 4. Test PUT /api/subscription-plans/{id} - Update existing plan (admin only)
        if created_plan:
            plan_id = created_plan.get('id')
            print(f"\n🔍 Testing PUT /api/subscription-plans/{plan_id} - Update plan price")
            
            update_data = {
                "price_usd": 550.0,
                "price_fc": 1540000.0,
                "description": "Updated Enterprise plan with enhanced features"
            }
            
            success, updated_plan = self.run_test(
                "Update Subscription Plan",
                "PUT",
                f"/api/subscription-plans/{plan_id}",
                200,
                data=update_data
            )
            
            if success:
                print(f"✅ Updated plan price: ${updated_plan.get('price_usd')} (was ${created_plan.get('price_usd')})")
            else:
                print("❌ Failed to update subscription plan")
        
        # 5. Test DELETE /api/subscription-plans/{id} - Disable/delete plan
        if created_plan:
            plan_id = created_plan.get('id')
            print(f"\n🔍 Testing DELETE /api/subscription-plans/{plan_id} - Disable plan")
            
            success, response = self.run_test(
                "Disable Subscription Plan",
                "DELETE",
                f"/api/subscription-plans/{plan_id}",
                200
            )
            
            if success:
                print("✅ Successfully disabled subscription plan")
            else:
                print("❌ Failed to disable subscription plan")
        
        return True

    def create_test_client_with_vehicles(self):
        """Create a test client with multiple vehicles for subscription testing"""
        print("\n🔍 Creating test client with vehicles for subscription testing")
        
        timestamp = datetime.now().strftime('%H%M%S')
        client_data = {
            "nom": f"SUBSCRIPTION_TEST_{timestamp}",
            "postnom": "Client",
            "prenom": "Test",
            "email": f"subscription_test_{timestamp}@example.com",
            "telephone": "+243 81 234 5678",
            "adresse": "Avenue Test Subscription 123",
            "ville": "Kinshasa",
            "code_postal": "12345",
            "pays": "RDC",
            "devise_preferee": "USD",
            "vehicules": [
                {
                    "marque": "Toyota",
                    "modele": "Camry",
                    "numero_chassis": f"TEST{timestamp}001",
                    "plaque": f"KIN-{timestamp[:3]}-AB",
                    "formule": "Premium"
                },
                {
                    "marque": "Honda",
                    "modele": "Civic",
                    "numero_chassis": f"TEST{timestamp}002",
                    "plaque": f"KIN-{timestamp[:3]}-CD",
                    "formule": "Standard"
                },
                {
                    "marque": "BMW",
                    "modele": "X3",
                    "numero_chassis": f"TEST{timestamp}003",
                    "plaque": f"KIN-{timestamp[:3]}-EF",
                    "formule": "Basic"
                }
            ]
        }
        
        success, client = self.run_test(
            "Create Test Client with Vehicles",
            "POST",
            "/api/clients",
            200,
            data=client_data
        )
        
        if success:
            self.test_client = client
            print(f"✅ Created test client with {len(client.get('vehicules', []))} vehicles")
            return True
        else:
            print("❌ Failed to create test client")
            return False

    def test_client_subscriptions(self):
        """Test client subscription management"""
        print("\n" + "=" * 60)
        print("🚗 TESTING CLIENT SUBSCRIPTION MANAGEMENT")
        print("=" * 60)
        
        if not self.test_client:
            if not self.create_test_client_with_vehicles():
                return False
        
        client_id = self.test_client.get('id')
        
        # 1. Test GET /api/clients/{id}/subscriptions - Get client subscription summary
        print(f"\n🔍 Testing GET /api/clients/{client_id}/subscriptions")
        success, subscription_summary = self.run_test(
            "Get Client Subscription Summary",
            "GET",
            f"/api/clients/{client_id}/subscriptions",
            200
        )
        
        if success:
            print(f"✅ Client subscription summary retrieved")
            print(f"📊 Total vehicles: {subscription_summary.get('total_vehicles')}")
            print(f"📊 Active subscriptions: {subscription_summary.get('active_subscriptions')}")
            print(f"💰 Total monthly USD: ${subscription_summary.get('total_monthly_usd')}")
            print(f"💰 Total annual USD: ${subscription_summary.get('total_annual_usd')}")
        else:
            print("❌ Failed to get client subscription summary")
            return False
        
        # 2. Test POST /api/clients/{id}/subscriptions - Create subscription for specific vehicle
        if self.test_plans:
            # Get a plan to subscribe to
            premium_plan = next((p for p in self.test_plans if p.get('name') == 'Premium'), self.test_plans[0])
            plan_id = premium_plan.get('id')
            
            print(f"\n🔍 Testing POST /api/clients/{client_id}/subscriptions - Create vehicle subscription")
            
            subscription_data = {
                "client_id": client_id,
                "vehicle_index": 0,  # First vehicle
                "plan_id": plan_id,
                "start_date": datetime.now().isoformat(),
                "auto_renewal": True
            }
            
            success, created_subscription = self.run_test(
                "Create Vehicle Subscription",
                "POST",
                f"/api/clients/{client_id}/subscriptions",
                200,
                data=subscription_data
            )
            
            if success:
                print(f"✅ Created subscription for vehicle index 0")
                print(f"📋 Plan: {created_subscription.get('plan_name')}")
                print(f"💰 Price: ${created_subscription.get('price_usd')}")
                print(f"📅 Start date: {created_subscription.get('start_date')}")
                self.test_subscriptions.append(created_subscription)
            else:
                print("❌ Failed to create vehicle subscription")
                return False
            
            # Create subscription for second vehicle
            if len(self.test_client.get('vehicules', [])) > 1:
                standard_plan = next((p for p in self.test_plans if p.get('name') == 'Standard'), self.test_plans[0])
                
                subscription_data_2 = {
                    "client_id": client_id,
                    "vehicle_index": 1,  # Second vehicle
                    "plan_id": standard_plan.get('id'),
                    "start_date": datetime.now().isoformat(),
                    "auto_renewal": True
                }
                
                success, created_subscription_2 = self.run_test(
                    "Create Second Vehicle Subscription",
                    "POST",
                    f"/api/clients/{client_id}/subscriptions",
                    200,
                    data=subscription_data_2
                )
                
                if success:
                    print(f"✅ Created subscription for vehicle index 1")
                    self.test_subscriptions.append(created_subscription_2)
        
        # 3. Verify data integrity
        print(f"\n🔍 Verifying subscription data integrity")
        
        # Check that client exists
        success, client_check = self.run_test(
            "Verify Client Exists",
            "GET",
            f"/api/clients/{client_id}",
            200,
            print_response=False
        )
        
        if not success:
            print("❌ Client verification failed")
            return False
        
        # Check that vehicle indices are valid
        vehicles = client_check.get('vehicules', [])
        for subscription in self.test_subscriptions:
            vehicle_index = subscription.get('vehicle_index')
            if vehicle_index >= len(vehicles):
                print(f"❌ Invalid vehicle index {vehicle_index} for client with {len(vehicles)} vehicles")
                return False
            else:
                print(f"✅ Vehicle index {vehicle_index} is valid")
        
        # Check that plans are valid
        for subscription in self.test_subscriptions:
            plan_id = subscription.get('plan_id')
            plan_exists = any(p.get('id') == plan_id for p in self.test_plans)
            if not plan_exists:
                print(f"❌ Invalid plan ID {plan_id}")
                return False
            else:
                print(f"✅ Plan ID {plan_id} is valid")
        
        return True

    def test_proforma_invoice_generation(self):
        """Test proforma invoice generation for subscriptions"""
        print("\n" + "=" * 60)
        print("📄 TESTING PROFORMA INVOICE GENERATION")
        print("=" * 60)
        
        if not self.test_client or not self.test_subscriptions:
            print("❌ Need test client and subscriptions for proforma testing")
            return False
        
        client_id = self.test_client.get('id')
        
        # 1. Test POST /api/clients/{id}/generate-proforma - Generate proforma for active subscriptions
        print(f"\n🔍 Testing POST /api/clients/{client_id}/generate-proforma")
        
        success, proforma_response = self.run_test(
            "Generate Proforma Invoice for Subscriptions",
            "POST",
            f"/api/clients/{client_id}/generate-proforma",
            200
        )
        
        if not success:
            print("❌ Failed to generate proforma invoice")
            return False
        
        proforma_id = proforma_response.get('proforma_id')
        proforma_numero = proforma_response.get('proforma_numero')
        
        print(f"✅ Generated proforma invoice")
        print(f"📄 Proforma ID: {proforma_id}")
        print(f"📄 Proforma Number: {proforma_numero}")
        
        # 2. Verify proforma invoice structure
        print(f"\n🔍 Verifying proforma invoice structure")
        
        success, proforma_invoice = self.run_test(
            "Get Generated Proforma Invoice",
            "GET",
            f"/api/factures/{proforma_id}",
            200
        )
        
        if not success:
            print("❌ Failed to retrieve proforma invoice")
            return False
        
        # Verify proforma invoice properties
        expected_properties = {
            'statut': 'proforma',
            'client_id': client_id,
            'total_ht_usd': lambda x: x > 0,
            'total_ht_fc': lambda x: x > 0,
            'total_tva_usd': lambda x: x > 0,
            'total_tva_fc': lambda x: x > 0,
            'total_ttc_usd': lambda x: x > 0,
            'total_ttc_fc': lambda x: x > 0
        }
        
        for prop, expected_value in expected_properties.items():
            actual_value = proforma_invoice.get(prop)
            if callable(expected_value):
                if expected_value(actual_value):
                    print(f"✅ {prop}: {actual_value} (valid)")
                else:
                    print(f"❌ {prop}: {actual_value} (invalid)")
                    return False
            else:
                if actual_value == expected_value:
                    print(f"✅ {prop}: {actual_value}")
                else:
                    print(f"❌ {prop}: {actual_value} (expected {expected_value})")
                    return False
        
        # Verify TVA is 16%
        total_ht_usd = proforma_invoice.get('total_ht_usd', 0)
        total_tva_usd = proforma_invoice.get('total_tva_usd', 0)
        expected_tva = total_ht_usd * 0.16
        
        if abs(total_tva_usd - expected_tva) < 0.01:
            print(f"✅ TVA calculation correct: {total_tva_usd} (16% of {total_ht_usd})")
        else:
            print(f"❌ TVA calculation incorrect: {total_tva_usd} (expected {expected_tva})")
            return False
        
        # Verify currency conversion (USD to FC)
        total_ttc_usd = proforma_invoice.get('total_ttc_usd', 0)
        total_ttc_fc = proforma_invoice.get('total_ttc_fc', 0)
        expected_fc = total_ttc_usd * 2800  # Default exchange rate
        
        if abs(total_ttc_fc - expected_fc) < 1:  # Allow 1 FC difference for rounding
            print(f"✅ Currency conversion correct: {total_ttc_fc} FC (${total_ttc_usd} * 2800)")
        else:
            print(f"❌ Currency conversion incorrect: {total_ttc_fc} FC (expected {expected_fc})")
            return False
        
        # Verify invoice lines
        lignes = proforma_invoice.get('lignes', [])
        if len(lignes) == len(self.test_subscriptions):
            print(f"✅ Correct number of invoice lines: {len(lignes)}")
        else:
            print(f"❌ Incorrect number of invoice lines: {len(lignes)} (expected {len(self.test_subscriptions)})")
            return False
        
        # Verify each line corresponds to a subscription
        for i, ligne in enumerate(lignes):
            service_name = ligne.get('nom_service', '')
            if 'Abonnement' in service_name and 'Véhicule' in service_name:
                print(f"✅ Line {i+1}: {service_name}")
            else:
                print(f"❌ Line {i+1}: Invalid service name '{service_name}'")
                return False
        
        return True

    def test_client_with_proforma_creation(self):
        """Test POST /api/clients/with-proforma - Create client with automatic proforma generation"""
        print("\n" + "=" * 60)
        print("🏗️ TESTING CLIENT CREATION WITH AUTOMATIC PROFORMA")
        print("=" * 60)
        
        timestamp = datetime.now().strftime('%H%M%S')
        
        # Get available plans
        if not self.test_plans:
            print("❌ No subscription plans available")
            return False
        
        premium_plan = next((p for p in self.test_plans if p.get('name') == 'Premium'), self.test_plans[0])
        standard_plan = next((p for p in self.test_plans if p.get('name') == 'Standard'), self.test_plans[0])
        
        client_with_proforma_data = {
            "nom": f"PROFORMA_CLIENT_{timestamp}",
            "postnom": "Auto",
            "prenom": "Generated",
            "email": f"proforma_client_{timestamp}@example.com",
            "telephone": "+243 81 987 6543",
            "adresse": "Avenue Proforma Test 456",
            "ville": "Kinshasa",
            "code_postal": "54321",
            "pays": "RDC",
            "devise_preferee": "USD",
            "vehicules": [
                {
                    "marque": "Mercedes-Benz",
                    "modele": "C-Class",
                    "numero_chassis": f"PROF{timestamp}001",
                    "plaque": f"KIN-{timestamp[:3]}-GH",
                    "formule": "Premium"
                },
                {
                    "marque": "Audi",
                    "modele": "A4",
                    "numero_chassis": f"PROF{timestamp}002",
                    "plaque": f"KIN-{timestamp[:3]}-IJ",
                    "formule": "Standard"
                }
            ]
        }
        
        print(f"\n🔍 Testing POST /api/clients/with-proforma")
        
        success, response = self.run_test(
            "Create Client with Automatic Proforma Generation",
            "POST",
            "/api/clients/with-proforma",
            200,
            data=client_with_proforma_data
        )
        
        if not success:
            print("❌ Failed to create client with proforma")
            return False
        
        client_id = response.get('client_id')
        proforma_id = response.get('proforma_id')
        
        print(f"✅ Created client with automatic proforma generation")
        print(f"👤 Client ID: {client_id}")
        print(f"📄 Proforma ID: {proforma_id}")
        
        # Verify client was created
        success, created_client = self.run_test(
            "Verify Created Client",
            "GET",
            f"/api/clients/{client_id}",
            200,
            print_response=False
        )
        
        if not success:
            print("❌ Failed to verify created client")
            return False
        
        print(f"✅ Client verified: {created_client.get('nom')} with {len(created_client.get('vehicules', []))} vehicles")
        
        # Verify proforma was created
        success, created_proforma = self.run_test(
            "Verify Created Proforma",
            "GET",
            f"/api/factures/{proforma_id}",
            200,
            print_response=False
        )
        
        if not success:
            print("❌ Failed to verify created proforma")
            return False
        
        print(f"✅ Proforma verified: {created_proforma.get('numero')} with status '{created_proforma.get('statut')}'")
        
        # Verify proforma has correct number of lines (one per vehicle with formule)
        lignes = created_proforma.get('lignes', [])
        vehicles_with_formule = [v for v in created_client.get('vehicules', []) if v.get('formule')]
        
        if len(lignes) == len(vehicles_with_formule):
            print(f"✅ Proforma has correct number of lines: {len(lignes)} (for {len(vehicles_with_formule)} vehicles with formules)")
        else:
            print(f"❌ Proforma has incorrect number of lines: {len(lignes)} (expected {len(vehicles_with_formule)})")
            return False
        
        return True

    def test_authentication_and_permissions(self):
        """Test authentication and permissions for subscription endpoints"""
        print("\n" + "=" * 60)
        print("🔐 TESTING AUTHENTICATION & PERMISSIONS")
        print("=" * 60)
        
        # Test different user roles
        test_users = [
            {"email": "admin@facturapp.rdc", "password": "admin123", "role": "admin", "should_create_plans": True},
            {"email": "manager@demo.com", "password": "manager123", "role": "manager", "should_create_plans": False},
            {"email": "comptable@demo.com", "password": "comptable123", "role": "comptable", "should_create_plans": False}
        ]
        
        for user_info in test_users:
            print(f"\n🔍 Testing with {user_info['role']} user: {user_info['email']}")
            
            # Create a new tester instance for this user
            user_tester = SubscriptionTester(self.base_url)
            
            if not user_tester.authenticate(user_info['email'], user_info['password']):
                print(f"❌ Authentication failed for {user_info['role']}")
                continue
            
            # Test subscription plan creation (should only work for admin)
            test_plan_data = {
                "name": f"Test Plan {user_info['role']}",
                "price_usd": 100.0,
                "description": f"Test plan created by {user_info['role']}",
                "billing_cycle": "annual"
            }
            
            expected_status = 200 if user_info['should_create_plans'] else 403
            
            success, response = user_tester.run_test(
                f"Create Plan as {user_info['role']}",
                "POST",
                "/api/subscription-plans",
                expected_status,
                data=test_plan_data,
                print_response=False
            )
            
            if user_info['should_create_plans']:
                if success:
                    print(f"✅ {user_info['role']} can create subscription plans (EXPECTED)")
                else:
                    print(f"❌ {user_info['role']} cannot create subscription plans (UNEXPECTED)")
            else:
                if not success:  # Got expected 403
                    print(f"✅ {user_info['role']} cannot create subscription plans (EXPECTED - 403 Forbidden)")
                else:
                    print(f"❌ {user_info['role']} can create subscription plans (UNEXPECTED)")
        
        return True

    def test_complete_subscription_workflow(self):
        """Test complete end-to-end subscription workflow"""
        print("\n" + "=" * 60)
        print("🔄 TESTING COMPLETE SUBSCRIPTION WORKFLOW")
        print("=" * 60)
        
        # Step 1: Verify subscription plans exist
        print("Step 1: Verify subscription plans")
        if not self.test_plans:
            success, plans = self.run_test(
                "Get Subscription Plans for Workflow",
                "GET",
                "/api/subscription-plans",
                200,
                print_response=False
            )
            if success:
                self.test_plans = plans
            else:
                print("❌ Cannot proceed without subscription plans")
                return False
        
        print(f"✅ {len(self.test_plans)} subscription plans available")
        
        # Step 2: Create client with vehicles
        print("\nStep 2: Create client with vehicles")
        if not self.create_test_client_with_vehicles():
            return False
        
        # Step 3: Create subscriptions for vehicles
        print("\nStep 3: Create subscriptions for vehicles")
        client_id = self.test_client.get('id')
        vehicles = self.test_client.get('vehicules', [])
        
        for i, vehicle in enumerate(vehicles):
            # Match formule to plan
            formule = vehicle.get('formule', 'Basic')
            plan = next((p for p in self.test_plans if p.get('name') == formule), self.test_plans[0])
            
            subscription_data = {
                "client_id": client_id,
                "vehicle_index": i,
                "plan_id": plan.get('id'),
                "start_date": datetime.now().isoformat(),
                "auto_renewal": True
            }
            
            success, subscription = self.run_test(
                f"Create Subscription for Vehicle {i+1} ({vehicle.get('marque')} {vehicle.get('modele')})",
                "POST",
                f"/api/clients/{client_id}/subscriptions",
                200,
                data=subscription_data,
                print_response=False
            )
            
            if success:
                self.test_subscriptions.append(subscription)
                print(f"✅ Subscription created: {plan.get('name')} plan for {vehicle.get('marque')} {vehicle.get('modele')}")
            else:
                print(f"❌ Failed to create subscription for vehicle {i+1}")
                return False
        
        # Step 4: Generate proforma invoice
        print("\nStep 4: Generate proforma invoice")
        success, proforma_response = self.run_test(
            "Generate Proforma for Complete Workflow",
            "POST",
            f"/api/clients/{client_id}/generate-proforma",
            200,
            print_response=False
        )
        
        if not success:
            print("❌ Failed to generate proforma invoice")
            return False
        
        proforma_id = proforma_response.get('proforma_id')
        print(f"✅ Proforma invoice generated: {proforma_id}")
        
        # Step 5: Verify complete workflow
        print("\nStep 5: Verify complete workflow")
        
        # Get client subscription summary
        success, summary = self.run_test(
            "Get Final Subscription Summary",
            "GET",
            f"/api/clients/{client_id}/subscriptions",
            200,
            print_response=False
        )
        
        if success:
            print(f"✅ Final summary: {summary.get('active_subscriptions')} active subscriptions")
            print(f"💰 Total annual cost: ${summary.get('total_annual_usd')} USD / {summary.get('total_annual_fc')} FC")
        
        # Get proforma invoice
        success, proforma = self.run_test(
            "Get Final Proforma Invoice",
            "GET",
            f"/api/factures/{proforma_id}",
            200,
            print_response=False
        )
        
        if success:
            print(f"✅ Final proforma: {proforma.get('numero')} - ${proforma.get('total_ttc_usd')} USD")
        
        print("\n🎉 COMPLETE SUBSCRIPTION WORKFLOW SUCCESSFUL!")
        return True

    def run_all_tests(self):
        """Run all subscription system tests"""
        print("🚀 STARTING SUBSCRIPTION SYSTEM TESTS")
        print("=" * 80)
        
        # Authenticate as admin
        if not self.authenticate():
            print("❌ Failed to authenticate - cannot run tests")
            return False
        
        test_results = []
        
        # Run all test suites
        test_suites = [
            ("Subscription Plans CRUD", self.test_subscription_plans_crud),
            ("Client Subscriptions", self.test_client_subscriptions),
            ("Proforma Invoice Generation", self.test_proforma_invoice_generation),
            ("Client with Proforma Creation", self.test_client_with_proforma_creation),
            ("Authentication & Permissions", self.test_authentication_and_permissions),
            ("Complete Subscription Workflow", self.test_complete_subscription_workflow)
        ]
        
        for suite_name, test_method in test_suites:
            print(f"\n{'='*20} {suite_name} {'='*20}")
            try:
                result = test_method()
                test_results.append((suite_name, result))
                if result:
                    print(f"✅ {suite_name}: PASSED")
                else:
                    print(f"❌ {suite_name}: FAILED")
            except Exception as e:
                print(f"❌ {suite_name}: ERROR - {str(e)}")
                test_results.append((suite_name, False))
        
        # Final summary
        print("\n" + "=" * 80)
        print("📊 SUBSCRIPTION SYSTEM TEST SUMMARY")
        print("=" * 80)
        
        passed_tests = sum(1 for _, result in test_results if result)
        total_tests = len(test_results)
        
        print(f"Tests run: {self.tests_run}")
        print(f"Tests passed: {self.tests_passed}")
        print(f"Success rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        print(f"\nTest suites: {passed_tests}/{total_tests} passed")
        
        for suite_name, result in test_results:
            status = "✅ PASSED" if result else "❌ FAILED"
            print(f"  {status}: {suite_name}")
        
        overall_success = passed_tests == total_tests
        
        if overall_success:
            print("\n🎉 ALL SUBSCRIPTION SYSTEM TESTS PASSED!")
        else:
            print(f"\n⚠️ {total_tests - passed_tests} TEST SUITE(S) FAILED")
        
        return overall_success

if __name__ == "__main__":
    tester = SubscriptionTester()
    success = tester.run_all_tests()
    sys.exit(0 if success else 1)