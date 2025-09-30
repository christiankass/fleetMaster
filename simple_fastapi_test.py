#!/usr/bin/env python3
"""
Simple FastAPI Migration Test - Core Functionality
"""

import requests
import json

def test_fastapi_migration():
    base_url = "https://garage-manager-12.preview.emergentagent.com"
    
    print("🚀 FastAPI Migration Test - Core Functionality")
    print("=" * 60)
    
    # Test 1: API Health
    print("\n1. Testing API Health...")
    try:
        response = requests.get(f"{base_url}/api/test")
        if response.status_code == 200:
            data = response.json()
            print(f"✅ API Health: {data.get('message')}")
            print(f"📋 Framework: {data.get('framework')}")
        else:
            print(f"❌ API Health failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ API Health error: {e}")
        return False
    
    # Test 2: Authentication
    print("\n2. Testing Authentication...")
    auth_data = {"email": "admin@facturapp.com", "password": "password123"}
    
    try:
        response = requests.post(f"{base_url}/api/auth/login", json=auth_data)
        if response.status_code == 200:
            auth_result = response.json()
            token = auth_result.get('access_token')
            user = auth_result.get('user')
            print(f"✅ Authentication successful")
            print(f"👤 User: {user.get('nom')} {user.get('prenom')} ({user.get('role')})")
            
            headers = {'Authorization': f'Bearer {token}', 'Content-Type': 'application/json'}
        else:
            print(f"❌ Authentication failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Authentication error: {e}")
        return False
    
    # Test 3: Entrepôts (Warehouses)
    print("\n3. Testing Entrepôts (Warehouses)...")
    try:
        response = requests.get(f"{base_url}/api/entrepots", headers=headers)
        if response.status_code == 200:
            entrepots = response.json()
            print(f"✅ Found {len(entrepots)} warehouses")
            
            # Show first few warehouses
            for i, entrepot in enumerate(entrepots[:3]):
                print(f"  🏭 {i+1}. {entrepot.get('nom')} - {entrepot.get('statut')}")
            
            if len(entrepots) >= 6:  # Should have migrated warehouses
                print(f"✅ Migration verification: Found {len(entrepots)} warehouses (expected ≥6)")
            else:
                print(f"⚠️ Migration verification: Only {len(entrepots)} warehouses found")
        else:
            print(f"❌ Entrepôts failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Entrepôts error: {e}")
        return False
    
    # Test 4: Outils (Tools)
    print("\n4. Testing Outils (Tools)...")
    try:
        response = requests.get(f"{base_url}/api/outils", headers=headers)
        if response.status_code == 200:
            outils = response.json()
            print(f"✅ Found {len(outils)} tools")
            
            # Show first few tools
            for i, outil in enumerate(outils[:3]):
                print(f"  🔧 {i+1}. {outil.get('nom')} - Stock: {outil.get('quantite_stock')}")
        else:
            print(f"❌ Outils failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Outils error: {e}")
        return False
    
    # Test 5: Create New Tool
    print("\n5. Testing Tool Creation...")
    if entrepots:
        new_tool_data = {
            "nom": "Test Tool FastAPI",
            "description": "Tool created for FastAPI migration test",
            "reference": "TFA-001",
            "entrepot_id": entrepots[0].get('id'),
            "quantite_stock": 10,
            "prix_unitaire_usd": 100.0,
            "fournisseur": "Test Supplier",
            "etat": "neuf"
        }
        
        try:
            response = requests.post(f"{base_url}/api/outils", json=new_tool_data, headers=headers)
            if response.status_code == 200:
                created_tool = response.json()
                print(f"✅ Tool created: {created_tool.get('nom')}")
                print(f"🏭 Warehouse: {created_tool.get('entrepot_nom')}")
            else:
                print(f"❌ Tool creation failed: {response.status_code}")
                print(f"Response: {response.text}")
                return False
        except Exception as e:
            print(f"❌ Tool creation error: {e}")
            return False
    
    # Test 6: Affectations
    print("\n6. Testing Affectations...")
    try:
        response = requests.get(f"{base_url}/api/affectations", headers=headers)
        if response.status_code == 200:
            affectations = response.json()
            print(f"✅ Found {len(affectations)} assignments")
        else:
            print(f"❌ Affectations failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Affectations error: {e}")
        return False
    
    # Test 7: Tool Statistics
    print("\n7. Testing Tool Statistics...")
    try:
        response = requests.get(f"{base_url}/api/outils/stats", headers=headers)
        if response.status_code == 200:
            stats = response.json()
            print(f"✅ Statistics retrieved")
            print(f"📊 Total tools: {stats.get('total_outils')}")
            print(f"📦 Total stock: {stats.get('total_stock')}")
            print(f"✅ Available: {stats.get('total_disponible')}")
        else:
            print(f"❌ Statistics failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Statistics error: {e}")
        return False
    
    print("\n" + "=" * 60)
    print("🎉 FastAPI Migration Test COMPLETED SUCCESSFULLY!")
    print("✅ Laravel → FastAPI/MongoDB migration is FUNCTIONAL")
    print("✅ Backend FastAPI operational")
    print("✅ JWT authentication working")
    print("✅ Warehouse management working")
    print("✅ Tool management working")
    print("✅ MongoDB integration working")
    print("=" * 60)
    
    return True

if __name__ == "__main__":
    success = test_fastapi_migration()
    exit(0 if success else 1)