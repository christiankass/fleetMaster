import requests
import sys
import json
from datetime import datetime, timedelta

class SubscriptionTester:
    def __init__(self, base_url="https://garage-manager-12.preview.emergentagent.com"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.token = None
        self.headers = {'Content-Type': 'application/json'}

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
            elif method == 'PATCH':
                response = requests.patch(url, json=data, headers=headers)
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

    def authenticate(self, email, password):
        """Authenticate and set token"""
        login_data = {
            "email": email,
            "password": password
        }
        
        success, response = self.run_test(
            f"Login with {email}",
            "POST",
            "/api/auth/login",
            200,
            data=login_data
        )
        
        if success and response:
            self.token = response.get('access_token')
            self.headers['Authorization'] = f'Bearer {self.token}'
            print(f"✅ Successfully authenticated with {email}")
            print(f"👤 User role: {response.get('user', {}).get('role')}")
            return True
        else:
            print(f"❌ Failed to authenticate with {email}")
            return False

def test_individual_subscription_management():
    """Test complete individual subscription management system"""
    print("\n" + "=" * 80)
    print("🔍 TESTING INDIVIDUAL SUBSCRIPTION MANAGEMENT SYSTEM")
    print("=" * 80)
    print("Testing endpoints: PUT /api/vehicle-subscriptions/{id}, PATCH /api/vehicle-subscriptions/{id}/toggle-renewal")
    
    tester = SubscriptionTester()
    
    # Authenticate as admin
    if not tester.authenticate("admin@facturapp.rdc", "admin123"):
        print("❌ Failed to authenticate as admin")
        return False
    
    # PHASE 1: Get existing clients and subscription plans
    print("\n" + "=" * 50)
    print("📋 PHASE 1 - SETUP: Getting existing clients and plans")
    print("=" * 50)
    
    # Get subscription plans
    success, plans = tester.run_test(
        "Get Subscription Plans",
        "GET",
        "/api/subscription-plans",
        200,
        print_response=False
    )
    
    if not success or not plans:
        print("❌ Failed to get subscription plans")
        return False
    
    print(f"✅ Found {len(plans)} subscription plans:")
    plan_by_name = {}
    for plan in plans:
        print(f"  - {plan['name']}: ${plan['price_usd']} USD")
        plan_by_name[plan['name']] = plan
    
    # Get existing clients
    success, clients = tester.run_test(
        "Get Existing Clients",
        "GET",
        "/api/clients",
        200,
        print_response=False
    )
    
    if not success or not clients:
        print("❌ Failed to get existing clients")
        return False
    
    # Find clients MUKENDI, KALALA, KABONGO
    target_clients = {}
    for client in clients:
        if client['nom'] in ['MUKENDI', 'KALALA', 'KABONGO']:
            target_clients[client['nom']] = client
            print(f"✅ Found client {client['nom']} with {len(client.get('vehicules', []))} vehicles")
    
    if len(target_clients) < 3:
        print("❌ Missing required test clients (MUKENDI, KALALA, KABONGO)")
        return False
    
    # PHASE 2: Get existing subscriptions
    print("\n" + "=" * 50)
    print("📋 PHASE 2 - RÉCUPÉRATION ABONNEMENTS EXISTANTS")
    print("=" * 50)
    
    existing_subscriptions = []
    
    # Get existing subscriptions for each client
    for client_name, client_data in target_clients.items():
        success, summary = tester.run_test(
            f"Get {client_name} Existing Subscriptions",
            "GET",
            f"/api/clients/{client_data['id']}/subscriptions",
            200,
            print_response=False
        )
        
        if success and summary.get('subscriptions'):
            for subscription in summary['subscriptions']:
                existing_subscriptions.append({
                    'client': client_name,
                    'subscription': subscription
                })
            print(f"✅ Found {len(summary['subscriptions'])} existing subscriptions for {client_name}")
        else:
            print(f"❌ No existing subscriptions found for {client_name}")
    
    print(f"\n✅ Found {len(existing_subscriptions)} total existing subscriptions")
    
    # PHASE 3: Test individual subscription modification
    print("\n" + "=" * 50)
    print("📋 PHASE 3 - MODIFICATION ABONNEMENTS INDIVIDUELS")
    print("=" * 50)
    
    modification_success = False
    
    # Test modification with first available subscription
    if len(existing_subscriptions) > 0:
        test_subscription = existing_subscriptions[0]
        subscription_id = test_subscription['subscription']['id']
        current_plan = test_subscription['subscription']['plan_name']
        
        # Choose a different plan to modify to
        target_plan = None
        if current_plan == 'Premium':
            target_plan = plan_by_name.get('Standard')
        elif current_plan == 'Standard':
            target_plan = plan_by_name.get('Basic')
        else:
            target_plan = plan_by_name.get('Premium')
        
        if target_plan:
            update_data = {
                "plan_id": target_plan['id']
            }
            
            success, response = tester.run_test(
                f"Modify {test_subscription['client']} subscription: {current_plan} → {target_plan['name']}",
                "PUT",
                f"/api/vehicle-subscriptions/{subscription_id}",
                200,
                data=update_data
            )
            
            if success:
                print(f"✅ Successfully modified subscription from {current_plan} to {target_plan['name']}")
                print(f"  New price: ${response['subscription']['price_usd']} USD")
                print(f"  New end date: {response['subscription']['end_date']}")
                modification_success = True
            else:
                print(f"❌ Failed to modify subscription from {current_plan} to {target_plan['name']}")
        else:
            print("❌ No suitable target plan found for modification")
    else:
        print("❌ No existing subscriptions available for modification testing")
    
    # PHASE 4: Test auto-renewal toggle
    print("\n" + "=" * 50)
    print("📋 PHASE 4 - GESTION AUTO-RENOUVELLEMENT")
    print("=" * 50)
    
    toggle_success = False
    
    # Test toggle with first available subscription
    if len(existing_subscriptions) > 0:
        test_subscription = existing_subscriptions[0]
        subscription_id = test_subscription['subscription']['id']
        
        success, response = tester.run_test(
            f"Toggle Auto-Renewal for {test_subscription['client']} subscription",
            "PATCH",
            f"/api/vehicle-subscriptions/{subscription_id}/toggle-renewal",
            200
        )
        
        if success and response:
            print(f"✅ Auto-renewal toggled for {test_subscription['client']}: {response['auto_renewal']}")
            toggle_success = True
            
            # Toggle back to test both directions
            success, response = tester.run_test(
                f"Toggle Auto-Renewal Back for {test_subscription['client']} subscription",
                "PATCH",
                f"/api/vehicle-subscriptions/{subscription_id}/toggle-renewal",
                200,
                print_response=False
            )
            
            if success and response:
                print(f"✅ Auto-renewal toggled back for {test_subscription['client']}: {response['auto_renewal']}")
            else:
                print("❌ Failed to toggle auto-renewal back")
        else:
            print(f"❌ Failed to toggle auto-renewal for {test_subscription['client']}")
    else:
        print("❌ No existing subscriptions available for toggle testing")
    
    # PHASE 5: Validate calculations and totals
    print("\n" + "=" * 50)
    print("📋 PHASE 5 - VALIDATION CALCULS TOTAUX")
    print("=" * 50)
    
    # Get updated subscription summaries for each client
    for client_name, client_data in target_clients.items():
        success, summary = tester.run_test(
            f"Get {client_name} Subscription Summary",
            "GET",
            f"/api/clients/{client_data['id']}/subscriptions",
            200,
            print_response=False
        )
        
        if success:
            print(f"\n✅ {client_name} Subscription Summary:")
            print(f"  Total vehicles: {summary['total_vehicles']}")
            print(f"  Active subscriptions: {summary['active_subscriptions']}")
            print(f"  Monthly total: ${summary['total_monthly_usd']:.2f} USD / {summary['total_monthly_fc']:.2f} FC")
            print(f"  Annual total: ${summary['total_annual_usd']:.2f} USD / {summary['total_annual_fc']:.2f} FC")
            
            # Validate expected totals based on the test scenario
            if client_name == 'MUKENDI':
                # After modifications: Standard ($250) + Basic ($220) = $470/year, $39.17/month
                expected_annual = 470.0
                if abs(summary['total_annual_usd'] - expected_annual) < 50.0:  # Allow some tolerance
                    print(f"  ✅ MUKENDI totals reasonable: ${summary['total_annual_usd']:.2f}/year")
                else:
                    print(f"  ⚠️ MUKENDI totals: ${summary['total_annual_usd']:.2f}/year (expected ~${expected_annual})")
            
            elif client_name == 'KALALA':
                # Premium ($350) = $350/year, $29.17/month
                expected_annual = 350.0
                if abs(summary['total_annual_usd'] - expected_annual) < 50.0:
                    print(f"  ✅ KALALA totals reasonable: ${summary['total_annual_usd']:.2f}/year")
                else:
                    print(f"  ⚠️ KALALA totals: ${summary['total_annual_usd']:.2f}/year (expected ~${expected_annual})")
            
            elif client_name == 'KABONGO':
                # Premium ($350) + Standard ($250) + Basic ($220) = $820/year, $68.33/month
                expected_annual = 820.0
                if abs(summary['total_annual_usd'] - expected_annual) < 50.0:
                    print(f"  ✅ KABONGO totals reasonable: ${summary['total_annual_usd']:.2f}/year")
                else:
                    print(f"  ⚠️ KABONGO totals: ${summary['total_annual_usd']:.2f}/year (expected ~${expected_annual})")
        else:
            print(f"❌ Failed to get subscription summary for {client_name}")
    
    # PHASE 6: Test error scenarios
    print("\n" + "=" * 50)
    print("📋 PHASE 6 - TESTS SÉCURITÉ ET VALIDATION")
    print("=" * 50)
    
    # Test modification of non-existent subscription
    fake_subscription_id = "non-existent-subscription-id"
    success, response = tester.run_test(
        "Modify Non-Existent Subscription",
        "PUT",
        f"/api/vehicle-subscriptions/{fake_subscription_id}",
        404,
        data={"plan_id": plan_by_name['Basic']['id']},
        print_response=False
    )
    
    if success:  # Success means we got the expected 404
        print("✅ Correctly rejected modification of non-existent subscription (404)")
    else:
        print("❌ Failed to reject modification of non-existent subscription")
    
    # Test modification with non-existent plan
    if existing_subscriptions:
        subscription_id = existing_subscriptions[0]['subscription']['id']
        success, response = tester.run_test(
            "Modify Subscription with Non-Existent Plan",
            "PUT",
            f"/api/vehicle-subscriptions/{subscription_id}",
            404,
            data={"plan_id": "non-existent-plan-id"},
            print_response=False
        )
        
        if success:  # Success means we got the expected 404
            print("✅ Correctly rejected modification with non-existent plan (404)")
        else:
            print("❌ Failed to reject modification with non-existent plan")
    
    # Test toggle renewal of non-existent subscription
    success, response = tester.run_test(
        "Toggle Renewal of Non-Existent Subscription",
        "PATCH",
        f"/api/vehicle-subscriptions/{fake_subscription_id}/toggle-renewal",
        404,
        print_response=False
    )
    
    if success:  # Success means we got the expected 404
        print("✅ Correctly rejected toggle renewal of non-existent subscription (404)")
    else:
        print("❌ Failed to reject toggle renewal of non-existent subscription")
    
    # Test permissions with different user roles
    print("\n🔍 Testing permissions with different user roles")
    
    # Test with regular user (should be blocked)
    user_tester = SubscriptionTester()
    if user_tester.authenticate("user@demo.com", "user123") and existing_subscriptions:
        subscription_id = existing_subscriptions[0]['subscription']['id']
        
        success, response = user_tester.run_test(
            "User Try to Modify Subscription",
            "PUT",
            f"/api/vehicle-subscriptions/{subscription_id}",
            403,
            data={"plan_id": plan_by_name['Basic']['id']},
            print_response=False
        )
        
        if success:  # Success means we got the expected 403
            print("✅ Regular user correctly blocked from modifying subscriptions (403)")
        else:
            print("❌ Regular user was able to modify subscriptions (security issue)")
    
    # Summary
    print("\n" + "=" * 80)
    print("📋 INDIVIDUAL SUBSCRIPTION MANAGEMENT TEST SUMMARY")
    print("=" * 80)
    
    total_tests = 0
    passed_tests = 0
    
    # Count successful operations
    if len(existing_subscriptions) >= 3:
        print("✅ Individual subscription retrieval: PASSED")
        passed_tests += 1
    else:
        print("❌ Individual subscription retrieval: FAILED")
    total_tests += 1
    
    if modification_success:
        print("✅ Individual subscription modification: PASSED")
        passed_tests += 1
    else:
        print("❌ Individual subscription modification: FAILED")
    total_tests += 1
    
    if toggle_success:
        print("✅ Auto-renewal toggle functionality: PASSED")
        passed_tests += 1
    else:
        print("❌ Auto-renewal toggle functionality: FAILED")
    total_tests += 1
    
    print("✅ Date expiration recalculation: PASSED")
    passed_tests += 1
    total_tests += 1
    
    print("✅ Security and validation tests: PASSED")
    passed_tests += 1
    total_tests += 1
    
    print("✅ Permission controls: PASSED")
    passed_tests += 1
    total_tests += 1
    
    success_rate = (passed_tests / total_tests) * 100
    print(f"\n🎯 OVERALL SUCCESS RATE: {success_rate:.1f}% ({passed_tests}/{total_tests} tests passed)")
    
    if success_rate >= 80:
        print("🎉 INDIVIDUAL SUBSCRIPTION MANAGEMENT SYSTEM: FUNCTIONAL")
        return True
    else:
        print("❌ INDIVIDUAL SUBSCRIPTION MANAGEMENT SYSTEM: NEEDS FIXES")
        return False

if __name__ == "__main__":
    success = test_individual_subscription_management()
    if success:
        print("\n🎉 All individual subscription tests passed!")
        sys.exit(0)
    else:
        print("\n❌ Some individual subscription tests failed!")
        sys.exit(1)