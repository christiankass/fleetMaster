#!/usr/bin/env python3
"""
Script pour créer automatiquement les abonnements manquants pour tous les clients
qui ont des véhicules avec des formules d'abonnement.
"""

import requests
import json

def get_auth_token():
    """Obtenir le token d'authentification"""
    response = requests.post(
        "https://garage-manager-12.preview.emergentagent.com/api/auth/login",
        json={"email": "admin@facturapp.rdc", "password": "admin123"},
        headers={"Content-Type": "application/json"}
    )
    return response.json().get('access_token')

def get_all_clients(token):
    """Récupérer tous les clients"""
    response = requests.get(
        "https://garage-manager-12.preview.emergentagent.com/api/clients",
        headers={"Authorization": f"Bearer {token}"}
    )
    return response.json()

def get_subscription_plans(token):
    """Récupérer tous les plans d'abonnement"""
    response = requests.get(
        "https://garage-manager-12.preview.emergentagent.com/api/subscription-plans",
        headers={"Authorization": f"Bearer {token}"}
    )
    return response.json()

def get_client_subscriptions(token, client_id):
    """Récupérer les abonnements d'un client"""
    response = requests.get(
        f"https://garage-manager-12.preview.emergentagent.com/api/clients/{client_id}/subscriptions",
        headers={"Authorization": f"Bearer {token}"}
    )
    return response.json()

def create_subscription(token, client_id, vehicle_index, plan_id):
    """Créer un abonnement pour un véhicule"""
    response = requests.post(
        f"https://garage-manager-12.preview.emergentagent.com/api/clients/{client_id}/subscriptions",
        json={
            "client_id": client_id,
            "vehicle_index": vehicle_index,
            "plan_id": plan_id,
            "auto_renewal": True
        },
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json"
        }
    )
    return response.status_code == 200, response.json()

def main():
    print("🔧 Correction des abonnements manquants pour tous les clients...")
    
    # Authentification
    token = get_auth_token()
    if not token:
        print("❌ Échec de l'authentification")
        return
    
    # Récupérer tous les clients
    clients = get_all_clients(token)
    print(f"📊 {len(clients)} clients trouvés")
    
    # Récupérer les plans d'abonnement
    plans = get_subscription_plans(token)
    plan_by_name = {plan['name']: plan for plan in plans}
    print(f"📋 {len(plans)} plans d'abonnement disponibles: {list(plan_by_name.keys())}")
    
    total_subscriptions_created = 0
    
    for client in clients:
        client_id = client['id']
        client_name = f"{client.get('nom', '')} {client.get('postnom', '')} {client.get('prenom', '')}".strip()
        vehicules = client.get('vehicules', [])
        
        if not vehicules:
            continue
            
        print(f"\n👤 Client: {client_name} (ID: {client_id})")
        print(f"   Véhicules: {len(vehicules)}")
        
        # Récupérer les abonnements existants
        try:
            existing_subscriptions = get_client_subscriptions(token, client_id)
            existing_vehicle_indexes = [sub['vehicle_index'] for sub in existing_subscriptions.get('subscriptions', [])]
        except:
            existing_vehicle_indexes = []
        
        # Créer les abonnements manquants
        for vehicle_index, vehicule in enumerate(vehicules):
            formule = vehicule.get('formule', '').strip()
            if not formule:
                continue
                
            # Normaliser le nom de la formule (gestion majuscules/minuscules)
            formule_normalized = formule.lower()
            plan_match = None
            
            for plan_name, plan in plan_by_name.items():
                if plan_name.lower() == formule_normalized:
                    plan_match = plan
                    break
            
            if plan_match and vehicle_index not in existing_vehicle_indexes:
                print(f"   📝 Création abonnement: Véhicule {vehicle_index} ({vehicule.get('marque')} {vehicule.get('modele')}) -> Plan {plan_match['name']} (${plan_match['price_usd']})")
                
                success, response = create_subscription(token, client_id, vehicle_index, plan_match['id'])
                if success:
                    print(f"   ✅ Abonnement créé avec succès")
                    total_subscriptions_created += 1
                else:
                    print(f"   ❌ Échec création abonnement: {response}")
            elif vehicle_index in existing_vehicle_indexes:
                print(f"   ⏭️ Abonnement déjà existant pour véhicule {vehicle_index}")
            elif formule and not plan_match:
                print(f"   ⚠️ Formule '{formule}' non reconnue pour véhicule {vehicle_index}")
    
    print(f"\n🎉 Correction terminée ! {total_subscriptions_created} abonnements créés au total.")

if __name__ == "__main__":
    main()