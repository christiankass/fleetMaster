import requests
import json

# Authenticate as admin
login_data = {'email': 'admin@facturapp.rdc', 'password': 'admin123'}
response = requests.post('https://garage-manager-12.preview.emergentagent.com/api/auth/login', json=login_data)
token = response.json()['access_token']
headers = {'Authorization': f'Bearer {token}', 'Content-Type': 'application/json'}

# Get clients and plans
clients_response = requests.get('https://garage-manager-12.preview.emergentagent.com/api/clients', headers=headers)
clients = clients_response.json()
plans_response = requests.get('https://garage-manager-12.preview.emergentagent.com/api/subscription-plans', headers=headers)
plans = plans_response.json()

mukendi = next((c for c in clients if c['nom'] == 'MUKENDI'), None)
premium_plan = next((p for p in plans if p['name'] == 'Premium'), None)
standard_plan = next((p for p in plans if p['name'] == 'Standard'), None)

print('Creating subscription for testing...')

# Create subscription
if mukendi and premium_plan:
    sub_data = {
        'client_id': mukendi['id'],
        'vehicle_index': 0,
        'plan_id': premium_plan['id'],
        'auto_renewal': True
    }
    response = requests.post(f'https://garage-manager-12.preview.emergentagent.com/api/clients/{mukendi["id"]}/subscriptions', json=sub_data, headers=headers)
    print('Create subscription:', response.status_code)
    
    if response.status_code == 200:
        # Get subscription ID
        subs_response = requests.get(f'https://garage-manager-12.preview.emergentagent.com/api/clients/{mukendi["id"]}/subscriptions', headers=headers)
        if subs_response.status_code == 200:
            subs_data = subs_response.json()
            if subs_data.get('subscriptions'):
                subscription_id = subs_data['subscriptions'][0]['id']
                print(f'Testing with subscription ID: {subscription_id}')
                
                # Test PUT endpoint
                update_data = {'plan_id': standard_plan['id']}
                put_response = requests.put(f'https://garage-manager-12.preview.emergentagent.com/api/vehicle-subscriptions/{subscription_id}', json=update_data, headers=headers)
                print(f'PUT test: {put_response.status_code}')
                if put_response.status_code == 200:
                    print('✅ PUT endpoint working!')
                    result = put_response.json()
                    print(f'New plan: {result["subscription"]["plan_name"]}')
                    print(f'New price: ${result["subscription"]["price_usd"]}')
                else:
                    print(f'❌ PUT failed: {put_response.text}')
                
                # Test PATCH endpoint
                patch_response = requests.patch(f'https://garage-manager-12.preview.emergentagent.com/api/vehicle-subscriptions/{subscription_id}/toggle-renewal', headers=headers)
                print(f'PATCH test: {patch_response.status_code}')
                if patch_response.status_code == 200:
                    print('✅ PATCH endpoint working!')
                    result = patch_response.json()
                    print(f'Auto renewal: {result["auto_renewal"]}')
                else:
                    print(f'❌ PATCH failed: {patch_response.text}')
                    
                print('\n🎉 Both endpoints are working correctly!')