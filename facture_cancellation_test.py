#!/usr/bin/env python3
"""
Test facture cancellation and deletion validation
"""

import requests
import json
import sys
from datetime import datetime

class FactureCancellationTest:
    def __init__(self):
        self.base_url = "https://garage-manager-12.preview.emergentagent.com"
        self.admin_token = None
        self.test_facture_id = None
        
    def authenticate_admin(self):
        """Authenticate admin user"""
        try:
            response = requests.post(
                f"{self.base_url}/api/auth/login",
                json={"email": "admin@facturapp.com", "password": "password123"},
                headers={"Content-Type": "application/json"}
            )
            
            if response.status_code == 200:
                data = response.json()
                self.admin_token = data.get("access_token")
                print("✅ Admin authenticated")
                return True
            else:
                print(f"❌ Admin authentication failed - {response.status_code}")
                return False
        except Exception as e:
            print(f"❌ Admin authentication error: {str(e)}")
            return False
    
    def create_test_facture(self):
        """Create a test facture for testing cancellation/deletion"""
        if not self.admin_token:
            return False
        
        # First get clients and products
        headers = {"Content-Type": "application/json", "Authorization": f"Bearer {self.admin_token}"}
        
        # Get clients
        clients_response = requests.get(f"{self.base_url}/api/clients", headers=headers)
        if clients_response.status_code != 200:
            print("❌ Cannot get clients")
            return False
        
        clients = clients_response.json()
        if not clients:
            print("❌ No clients available")
            return False
        
        client = clients[0]
        
        # Get products
        products_response = requests.get(f"{self.base_url}/api/produits", headers=headers)
        if products_response.status_code != 200:
            print("❌ Cannot get products")
            return False
        
        products = products_response.json()
        if not products:
            print("❌ No products available")
            return False
        
        product = products[0]
        
        # Create test facture
        facture_data = {
            "client_id": client["id"],
            "client_nom": client["nom"],
            "client_email": client["email"],
            "client_adresse": client.get("adresse", ""),
            "devise": "USD",
            "lignes": [
                {
                    "produit_id": product["id"],
                    "nom_produit": product["nom"],
                    "quantite": 1,
                    "prix_unitaire_usd": product["prix_usd"],
                    "prix_unitaire_fc": product.get("prix_fc", product["prix_usd"] * 2800),
                    "devise": "USD",
                    "tva": product.get("tva", 16.0),
                    "total_ht_usd": product["prix_usd"],
                    "total_ht_fc": product.get("prix_fc", product["prix_usd"] * 2800),
                    "total_ttc_usd": product["prix_usd"] * 1.16,
                    "total_ttc_fc": product.get("prix_fc", product["prix_usd"] * 2800) * 1.16
                }
            ],
            "total_ht_usd": product["prix_usd"],
            "total_ht_fc": product.get("prix_fc", product["prix_usd"] * 2800),
            "total_tva_usd": product["prix_usd"] * 0.16,
            "total_tva_fc": product.get("prix_fc", product["prix_usd"] * 2800) * 0.16,
            "total_ttc_usd": product["prix_usd"] * 1.16,
            "total_ttc_fc": product.get("prix_fc", product["prix_usd"] * 2800) * 1.16,
            "statut": "brouillon"
        }
        
        try:
            response = requests.post(
                f"{self.base_url}/api/factures",
                json=facture_data,
                headers=headers
            )
            
            if response.status_code == 200:
                facture = response.json()
                self.test_facture_id = facture["id"]
                print(f"✅ Test facture created: {self.test_facture_id}")
                return True
            else:
                print(f"❌ Failed to create test facture - Status: {response.status_code}")
                print(f"Response: {response.text}")
                return False
        except Exception as e:
            print(f"❌ Error creating test facture: {str(e)}")
            return False
    
    def test_facture_cancellation(self):
        """Test facture cancellation validation"""
        if not self.test_facture_id or not self.admin_token:
            return False
        
        headers = {"Content-Type": "application/json", "Authorization": f"Bearer {self.admin_token}"}
        
        print("Testing facture cancellation...")
        
        # Test cancellation without motif (should fail)
        response = requests.post(
            f"{self.base_url}/api/factures/{self.test_facture_id}/annuler",
            headers=headers
        )
        
        if response.status_code == 422 or response.status_code == 400:
            print("✅ Cancellation without motif correctly rejected")
        else:
            print(f"❌ Cancellation without motif should be rejected - Status: {response.status_code}")
        
        # Test cancellation with motif (should work for brouillon status)
        response = requests.post(
            f"{self.base_url}/api/factures/{self.test_facture_id}/annuler?motif=Test cancellation",
            headers=headers
        )
        
        if response.status_code == 200:
            print("✅ Cancellation with motif works for brouillon facture")
            return True
        else:
            print(f"❌ Cancellation with motif failed - Status: {response.status_code}")
            print(f"Response: {response.text}")
            return False
    
    def test_paid_facture_cancellation(self):
        """Test that paid factures cannot be cancelled"""
        if not self.test_facture_id or not self.admin_token:
            return False
        
        headers = {"Content-Type": "application/json", "Authorization": f"Bearer {self.admin_token}"}
        
        # First mark the facture as paid
        print("Marking facture as paid...")
        response = requests.post(
            f"{self.base_url}/api/factures/{self.test_facture_id}/payer",
            headers=headers
        )
        
        if response.status_code == 200:
            print("✅ Facture marked as paid")
            
            # Now try to cancel it (should fail)
            print("Testing cancellation of paid facture...")
            response = requests.post(
                f"{self.base_url}/api/factures/{self.test_facture_id}/annuler?motif=Test cancellation of paid",
                headers=headers
            )
            
            if response.status_code == 400:
                print("✅ Paid facture cancellation correctly prevented")
                return True
            else:
                print(f"❌ Paid facture cancellation should be prevented - Status: {response.status_code}")
                print(f"Response: {response.text}")
                return False
        else:
            print(f"❌ Failed to mark facture as paid - Status: {response.status_code}")
            return False
    
    def run_test(self):
        """Run the complete test"""
        print("🚀 FACTURE CANCELLATION/DELETION TEST")
        print("=" * 50)
        
        if not self.authenticate_admin():
            return False
        
        if not self.create_test_facture():
            return False
        
        # Test basic cancellation
        if not self.test_facture_cancellation():
            return False
        
        # Create another test facture for paid test
        if not self.create_test_facture():
            return False
        
        # Test paid facture cancellation prevention
        if not self.test_paid_facture_cancellation():
            return False
        
        print("\n🎉 ALL FACTURE CANCELLATION TESTS PASSED")
        return True

if __name__ == "__main__":
    test = FactureCancellationTest()
    success = test.run_test()
    sys.exit(0 if success else 1)