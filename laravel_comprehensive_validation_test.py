#!/usr/bin/env python3
"""
Validation complète du backend Laravel pour la gestion d'outils de FacturApp
Tests complets selon les spécifications POST-CONFIGURATION DATABASE
"""

import requests
import sys
import json
import random
import string
from datetime import datetime, timedelta

class FacturAppLaravelTester:
    def __init__(self, base_url="https://garage-manager-12.preview.emergentagent.com"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.token = None
        self.headers = {'Content-Type': 'application/json'}
        self.current_user = None
        self.test_data = {}
        self.test_results = []

    def log_test(self, phase, test_name, status, details=""):
        """Log test results"""
        result = {
            'phase': phase,
            'test': test_name,
            'status': status,
            'details': details,
            'timestamp': datetime.now().isoformat()
        }
        self.test_results.append(result)
        
        status_icon = "✅" if status == "PASSED" else "❌" if status == "FAILED" else "⚠️"
        print(f"{status_icon} {phase} - {test_name}: {status}")
        if details:
            print(f"   📝 {details}")

    def run_test(self, test_name, method, endpoint, expected_status, data=None, params=None, headers=None):
        """Run a single test"""
        self.tests_run += 1
        
        # Merge headers
        test_headers = self.headers.copy()
        if headers:
            test_headers.update(headers)
        
        url = f"{self.base_url}{endpoint}"
        
        try:
            if method == "GET":
                response = requests.get(url, headers=test_headers, params=params, timeout=30)
            elif method == "POST":
                response = requests.post(url, headers=test_headers, json=data, params=params, timeout=30)
            elif method == "PUT":
                response = requests.put(url, headers=test_headers, json=data, params=params, timeout=30)
            elif method == "DELETE":
                response = requests.delete(url, headers=test_headers, params=params, timeout=30)
            else:
                raise ValueError(f"Unsupported method: {method}")
            
            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
            
            try:
                response_data = response.json()
            except:
                response_data = response.text
            
            return success, response_data, response.status_code
            
        except Exception as e:
            print(f"❌ Error in {test_name}: {str(e)}")
            return False, str(e), 0

    def authenticate(self, email, password):
        """Authenticate user and set token"""
        print(f"\n🔐 Authenticating as {email}...")
        
        auth_data = {
            "email": email,
            "password": password
        }
        
        success, response_data, status_code = self.run_test(
            "Authentication",
            "POST",
            "/api/auth/login",
            200,
            data=auth_data
        )
        
        if success and isinstance(response_data, dict):
            self.token = response_data.get('access_token')
            self.current_user = response_data.get('user')
            self.headers['Authorization'] = f'Bearer {self.token}'
            print(f"✅ Authenticated as {self.current_user.get('nom', 'Unknown')} ({self.current_user.get('role', 'Unknown')})")
            return True
        else:
            print(f"❌ Authentication failed: {response_data}")
            return False

    def test_phase_1_authentication_permissions(self):
        """Phase 1: Authentification & Permissions"""
        print("\n" + "="*80)
        print("🔐 PHASE 1: AUTHENTIFICATION & PERMISSIONS")
        print("="*80)
        
        # Test users from the specifications
        test_users = [
            ("admin@facturapp.com", "password123", "Admin"),
            ("manager@facturapp.com", "password123", "Manager"),
            ("technicien@facturapp.com", "password123", "Technicien")
        ]
        
        for email, password, role in test_users:
            if self.authenticate(email, password):
                self.log_test("Phase 1", f"Login {role}", "PASSED", f"Successfully authenticated {email}")
                
                # Test /api/auth/me
                success, response_data, status_code = self.run_test(
                    f"Get User Info {role}",
                    "GET",
                    "/api/auth/me",
                    200
                )
                
                if success:
                    self.log_test("Phase 1", f"User Info {role}", "PASSED", f"Retrieved user data for {email}")
                else:
                    self.log_test("Phase 1", f"User Info {role}", "FAILED", f"Failed to get user info: {response_data}")
                
                # Reset token for next user
                self.token = None
                self.headers = {'Content-Type': 'application/json'}
            else:
                self.log_test("Phase 1", f"Login {role}", "FAILED", f"Authentication failed for {email}")

    def test_phase_2_entrepots_management(self):
        """Phase 2: Gestion des Entrepôts"""
        print("\n" + "="*80)
        print("🏭 PHASE 2: GESTION DES ENTREPÔTS")
        print("="*80)
        
        # Authenticate as admin for this phase
        if not self.authenticate("admin@facturapp.com", "password123"):
            self.log_test("Phase 2", "Admin Authentication", "FAILED", "Cannot proceed without admin access")
            return
        
        # GET /api/entrepots (liste des entrepôts créés par les seeders)
        success, response_data, status_code = self.run_test(
            "List Entrepots",
            "GET",
            "/api/entrepots",
            200
        )
        
        if success:
            entrepots_count = len(response_data) if isinstance(response_data, list) else 0
            self.log_test("Phase 2", "List Entrepots", "PASSED", f"Found {entrepots_count} entrepots")
            self.test_data['entrepots'] = response_data
        else:
            self.log_test("Phase 2", "List Entrepots", "FAILED", f"Status: {status_code}, Response: {response_data}")
            return
        
        # POST /api/entrepots (créer "Entrepôt Test Migration")
        new_entrepot_data = {
            "nom": "Entrepôt Test Migration",
            "description": "Entrepôt créé pour les tests de migration",
            "adresse": "123 Rue de Test, Kinshasa",
            "responsable": "Test Manager",
            "capacite_max": 1000,
            "statut": "actif"
        }
        
        success, response_data, status_code = self.run_test(
            "Create Entrepot",
            "POST",
            "/api/entrepots",
            201,
            data=new_entrepot_data
        )
        
        if success:
            self.test_data['created_entrepot'] = response_data
            entrepot_id = response_data.get('uuid') or response_data.get('id')
            self.log_test("Phase 2", "Create Entrepot", "PASSED", f"Created entrepot with ID: {entrepot_id}")
            
            # GET /api/entrepots/{id} (détail entrepôt)
            success, response_data, status_code = self.run_test(
                "Get Entrepot Detail",
                "GET",
                f"/api/entrepots/{entrepot_id}",
                200
            )
            
            if success:
                self.log_test("Phase 2", "Get Entrepot Detail", "PASSED", f"Retrieved details for entrepot {entrepot_id}")
                
                # PUT /api/entrepots/{id} (modification)
                update_data = {
                    "nom": "Entrepôt Test Migration - Modifié",
                    "description": "Entrepôt modifié pour les tests",
                    "adresse": "456 Avenue Modifiée, Kinshasa",
                    "responsable": "Test Manager Updated",
                    "capacite_max": 1500,
                    "statut": "actif"
                }
                
                success, response_data, status_code = self.run_test(
                    "Update Entrepot",
                    "PUT",
                    f"/api/entrepots/{entrepot_id}",
                    200,
                    data=update_data
                )
                
                if success:
                    self.log_test("Phase 2", "Update Entrepot", "PASSED", f"Updated entrepot {entrepot_id}")
                else:
                    self.log_test("Phase 2", "Update Entrepot", "FAILED", f"Status: {status_code}, Response: {response_data}")
            else:
                self.log_test("Phase 2", "Get Entrepot Detail", "FAILED", f"Status: {status_code}, Response: {response_data}")
        else:
            self.log_test("Phase 2", "Create Entrepot", "FAILED", f"Status: {status_code}, Response: {response_data}")

    def test_phase_3_outils_management(self):
        """Phase 3: Gestion des Outils"""
        print("\n" + "="*80)
        print("🔧 PHASE 3: GESTION DES OUTILS")
        print("="*80)
        
        # Ensure we're authenticated as admin
        if not self.token:
            if not self.authenticate("admin@facturapp.com", "password123"):
                self.log_test("Phase 3", "Admin Authentication", "FAILED", "Cannot proceed without admin access")
                return
        
        # GET /api/outils (liste initiale - probablement vide)
        success, response_data, status_code = self.run_test(
            "List Outils",
            "GET",
            "/api/outils",
            200
        )
        
        if success:
            outils_count = len(response_data) if isinstance(response_data, list) else 0
            self.log_test("Phase 3", "List Outils", "PASSED", f"Found {outils_count} outils")
            self.test_data['initial_outils'] = response_data
        else:
            self.log_test("Phase 3", "List Outils", "FAILED", f"Status: {status_code}, Response: {response_data}")
            return
        
        # Get entrepot ID for tool creation
        entrepot_id = None
        if 'created_entrepot' in self.test_data:
            entrepot_id = self.test_data['created_entrepot'].get('uuid') or self.test_data['created_entrepot'].get('id')
        elif 'entrepots' in self.test_data and self.test_data['entrepots']:
            entrepot_id = self.test_data['entrepots'][0].get('uuid') or self.test_data['entrepots'][0].get('id')
        
        # POST /api/outils (créer outil "Marteau Test" dans entrepôt créé)
        new_outil_data = {
            "nom": "Marteau Test",
            "description": "Marteau créé pour les tests de migration",
            "reference": "MAR-TEST-001",
            "entrepot_id": entrepot_id,
            "quantite_stock": 10,
            "prix_unitaire_usd": 25.50,
            "fournisseur": "Test Tools Inc",
            "etat": "neuf",
            "localisation": "Étagère A1",
            "numero_serie": "MAR001"
        }
        
        success, response_data, status_code = self.run_test(
            "Create Outil",
            "POST",
            "/api/outils",
            201,
            data=new_outil_data
        )
        
        if success:
            self.test_data['created_outil'] = response_data
            outil_id = response_data.get('uuid') or response_data.get('id')
            self.log_test("Phase 3", "Create Outil", "PASSED", f"Created outil 'Marteau Test' with ID: {outil_id}")
            
            # GET /api/outils/{id} (détail outil avec relations)
            success, response_data, status_code = self.run_test(
                "Get Outil Detail",
                "GET",
                f"/api/outils/{outil_id}",
                200
            )
            
            if success:
                self.log_test("Phase 3", "Get Outil Detail", "PASSED", f"Retrieved details for outil {outil_id}")
                
                # POST /api/outils/{id}/approvisionner (ajouter stock)
                approvisionnement_data = {
                    "quantite_ajoutee": 5,
                    "prix_unitaire_usd": 25.50,
                    "fournisseur": "Test Tools Inc",
                    "notes": "Approvisionnement test migration"
                }
                
                success, response_data, status_code = self.run_test(
                    "Approvisionner Outil",
                    "POST",
                    f"/api/outils/{outil_id}/approvisionner",
                    200,
                    data=approvisionnement_data
                )
                
                if success:
                    self.log_test("Phase 3", "Approvisionner Outil", "PASSED", f"Added stock to outil {outil_id}")
                    
                    # GET /api/outils/{id}/mouvements (vérifier historique)
                    success, response_data, status_code = self.run_test(
                        "Get Outil Mouvements",
                        "GET",
                        f"/api/outils/{outil_id}/mouvements",
                        200
                    )
                    
                    if success:
                        mouvements_count = len(response_data) if isinstance(response_data, list) else 0
                        self.log_test("Phase 3", "Get Outil Mouvements", "PASSED", f"Found {mouvements_count} movements")
                    else:
                        self.log_test("Phase 3", "Get Outil Mouvements", "FAILED", f"Status: {status_code}, Response: {response_data}")
                else:
                    self.log_test("Phase 3", "Approvisionner Outil", "FAILED", f"Status: {status_code}, Response: {response_data}")
            else:
                self.log_test("Phase 3", "Get Outil Detail", "FAILED", f"Status: {status_code}, Response: {response_data}")
        else:
            self.log_test("Phase 3", "Create Outil", "FAILED", f"Status: {status_code}, Response: {response_data}")
        
        # GET /api/outils/stats (statistiques)
        success, response_data, status_code = self.run_test(
            "Get Outils Stats",
            "GET",
            "/api/outils/stats",
            200
        )
        
        if success:
            self.log_test("Phase 3", "Get Outils Stats", "PASSED", "Retrieved outils statistics")
        else:
            self.log_test("Phase 3", "Get Outils Stats", "FAILED", f"Status: {status_code}, Response: {response_data}")

    def test_phase_4_affectations_outils(self):
        """Phase 4: Affectations d'Outils"""
        print("\n" + "="*80)
        print("👨‍🔧 PHASE 4: AFFECTATIONS D'OUTILS")
        print("="*80)
        
        # Ensure we're authenticated as admin
        if not self.token:
            if not self.authenticate("admin@facturapp.com", "password123"):
                self.log_test("Phase 4", "Admin Authentication", "FAILED", "Cannot proceed without admin access")
                return
        
        # GET /api/affectations (liste vide initialement)
        success, response_data, status_code = self.run_test(
            "List Affectations",
            "GET",
            "/api/affectations",
            200
        )
        
        if success:
            affectations_count = len(response_data) if isinstance(response_data, list) else 0
            self.log_test("Phase 4", "List Affectations", "PASSED", f"Found {affectations_count} affectations")
        else:
            self.log_test("Phase 4", "List Affectations", "FAILED", f"Status: {status_code}, Response: {response_data}")
        
        # GET /api/affectations/techniciens (liste des techniciens disponibles)
        success, response_data, status_code = self.run_test(
            "List Techniciens",
            "GET",
            "/api/affectations/techniciens",
            200
        )
        
        if success:
            techniciens_count = len(response_data) if isinstance(response_data, list) else 0
            self.log_test("Phase 4", "List Techniciens", "PASSED", f"Found {techniciens_count} techniciens")
            self.test_data['techniciens'] = response_data
        else:
            self.log_test("Phase 4", "List Techniciens", "FAILED", f"Status: {status_code}, Response: {response_data}")
            return
        
        # POST /api/affectations (affecter outil au technicien)
        if 'created_outil' in self.test_data and self.test_data['techniciens']:
            outil_id = self.test_data['created_outil'].get('uuid') or self.test_data['created_outil'].get('id')
            technicien = self.test_data['techniciens'][0]
            technicien_id = technicien.get('uuid') or technicien.get('id')
            
            affectation_data = {
                "outil_id": outil_id,
                "technicien_id": technicien_id,
                "quantite_affectee": 2,
                "notes_affectation": "Affectation test migration"
            }
            
            success, response_data, status_code = self.run_test(
                "Create Affectation",
                "POST",
                "/api/affectations",
                201,
                data=affectation_data
            )
            
            if success:
                self.test_data['created_affectation'] = response_data
                affectation_id = response_data.get('uuid') or response_data.get('id')
                self.log_test("Phase 4", "Create Affectation", "PASSED", f"Created affectation with ID: {affectation_id}")
                
                # GET /api/affectations (vérifier affectation créée)
                success, response_data, status_code = self.run_test(
                    "Verify Affectation Created",
                    "GET",
                    "/api/affectations",
                    200
                )
                
                if success:
                    new_affectations_count = len(response_data) if isinstance(response_data, list) else 0
                    self.log_test("Phase 4", "Verify Affectation Created", "PASSED", f"Now have {new_affectations_count} affectations")
                    
                    # POST /api/affectations/{id}/retourner (retour d'outil)
                    retour_data = {
                        "quantite_retournee": 1,
                        "etat_retour": "bon",
                        "notes_retour": "Retour test migration"
                    }
                    
                    success, response_data, status_code = self.run_test(
                        "Return Outil",
                        "POST",
                        f"/api/affectations/{affectation_id}/retourner",
                        200,
                        data=retour_data
                    )
                    
                    if success:
                        self.log_test("Phase 4", "Return Outil", "PASSED", f"Returned outil from affectation {affectation_id}")
                    else:
                        self.log_test("Phase 4", "Return Outil", "FAILED", f"Status: {status_code}, Response: {response_data}")
                else:
                    self.log_test("Phase 4", "Verify Affectation Created", "FAILED", f"Status: {status_code}, Response: {response_data}")
            else:
                self.log_test("Phase 4", "Create Affectation", "FAILED", f"Status: {status_code}, Response: {response_data}")

    def test_phase_5_rapports_analytics(self):
        """Phase 5: Rapports & Analytics"""
        print("\n" + "="*80)
        print("📊 PHASE 5: RAPPORTS & ANALYTICS")
        print("="*80)
        
        # Ensure we're authenticated as admin
        if not self.token:
            if not self.authenticate("admin@facturapp.com", "password123"):
                self.log_test("Phase 5", "Admin Authentication", "FAILED", "Cannot proceed without admin access")
                return
        
        # GET /api/rapports/mouvements (historique complet)
        success, response_data, status_code = self.run_test(
            "Rapports Mouvements",
            "GET",
            "/api/rapports/mouvements",
            200
        )
        
        if success:
            self.log_test("Phase 5", "Rapports Mouvements", "PASSED", "Retrieved movements report")
        else:
            self.log_test("Phase 5", "Rapports Mouvements", "FAILED", f"Status: {status_code}, Response: {response_data}")
        
        # GET /api/rapports/stock-par-entrepot (répartition)
        success, response_data, status_code = self.run_test(
            "Rapports Stock par Entrepot",
            "GET",
            "/api/rapports/stock-par-entrepot",
            200
        )
        
        if success:
            self.log_test("Phase 5", "Rapports Stock par Entrepot", "PASSED", "Retrieved stock by warehouse report")
        else:
            self.log_test("Phase 5", "Rapports Stock par Entrepot", "FAILED", f"Status: {status_code}, Response: {response_data}")
        
        # GET /api/rapports/dashboard (métriques générales)
        success, response_data, status_code = self.run_test(
            "Rapports Dashboard",
            "GET",
            "/api/rapports/dashboard",
            200
        )
        
        if success:
            self.log_test("Phase 5", "Rapports Dashboard", "PASSED", "Retrieved dashboard metrics")
        else:
            self.log_test("Phase 5", "Rapports Dashboard", "FAILED", f"Status: {status_code}, Response: {response_data}")
        
        # POST /api/rapports/export (test export JSON)
        export_data = {
            "format": "json",
            "type": "mouvements"
        }
        
        success, response_data, status_code = self.run_test(
            "Export Report",
            "POST",
            "/api/rapports/export",
            200,
            data=export_data
        )
        
        if success:
            self.log_test("Phase 5", "Export Report", "PASSED", "Successfully exported report")
        else:
            self.log_test("Phase 5", "Export Report", "FAILED", f"Status: {status_code}, Response: {response_data}")

    def test_phase_6_permissions_avancees(self):
        """Phase 6: Tests de Permissions Avancés"""
        print("\n" + "="*80)
        print("🔒 PHASE 6: TESTS DE PERMISSIONS AVANCÉS")
        print("="*80)
        
        # Test Technicien permissions
        if self.authenticate("technicien@facturapp.com", "password123"):
            self.log_test("Phase 6", "Technicien Authentication", "PASSED", "Technicien authenticated successfully")
            
            # Technicien should see only their affectations
            success, response_data, status_code = self.run_test(
                "Technicien View Affectations",
                "GET",
                "/api/affectations",
                200
            )
            
            if success:
                self.log_test("Phase 6", "Technicien View Affectations", "PASSED", "Technicien can view affectations")
            else:
                self.log_test("Phase 6", "Technicien View Affectations", "FAILED", f"Status: {status_code}")
            
            # Technicien should NOT be able to create entrepots
            test_entrepot = {
                "nom": "Test Unauthorized",
                "description": "Should fail",
                "adresse": "Test",
                "responsable": "Test",
                "capacite_max": 100,
                "statut": "actif"
            }
            
            success, response_data, status_code = self.run_test(
                "Technicien Create Entrepot (Should Fail)",
                "POST",
                "/api/entrepots",
                403,  # Expecting forbidden
                data=test_entrepot
            )
            
            if success:  # Success means we got the expected 403
                self.log_test("Phase 6", "Technicien Restricted Access", "PASSED", "Technicien correctly blocked from creating entrepots")
            else:
                self.log_test("Phase 6", "Technicien Restricted Access", "FAILED", f"Technicien was not properly restricted (Status: {status_code})")
        
        # Test Manager permissions
        if self.authenticate("manager@facturapp.com", "password123"):
            self.log_test("Phase 6", "Manager Authentication", "PASSED", "Manager authenticated successfully")
            
            # Manager should have full access
            success, response_data, status_code = self.run_test(
                "Manager View Entrepots",
                "GET",
                "/api/entrepots",
                200
            )
            
            if success:
                self.log_test("Phase 6", "Manager Full Access", "PASSED", "Manager has full access to entrepots")
            else:
                self.log_test("Phase 6", "Manager Full Access", "FAILED", f"Status: {status_code}")

    def run_all_tests(self):
        """Run all test phases"""
        print("🚀 STARTING LARAVEL BACKEND COMPREHENSIVE TESTS")
        print("="*80)
        print("Backend URL:", self.base_url)
        print("Test Users: admin@facturapp.com, manager@facturapp.com, technicien@facturapp.com")
        print("Password: password123")
        print("="*80)
        
        # Run all test phases
        self.test_phase_1_authentication_permissions()
        self.test_phase_2_entrepots_management()
        self.test_phase_3_outils_management()
        self.test_phase_4_affectations_outils()
        self.test_phase_5_rapports_analytics()
        self.test_phase_6_permissions_avancees()
        
        # Print final summary
        self.print_final_summary()

    def print_final_summary(self):
        """Print comprehensive test summary"""
        print("\n" + "="*80)
        print("📊 COMPREHENSIVE TEST SUMMARY")
        print("="*80)
        
        total_tests = len(self.test_results)
        passed_tests = len([r for r in self.test_results if r['status'] == 'PASSED'])
        failed_tests = len([r for r in self.test_results if r['status'] == 'FAILED'])
        
        success_rate = (passed_tests / total_tests * 100) if total_tests > 0 else 0
        
        print(f"Total Tests: {total_tests}")
        print(f"Passed: {passed_tests}")
        print(f"Failed: {failed_tests}")
        print(f"Success Rate: {success_rate:.1f}%")
        
        # Group results by phase
        phases = {}
        for result in self.test_results:
            phase = result['phase']
            if phase not in phases:
                phases[phase] = {'passed': 0, 'failed': 0, 'total': 0}
            phases[phase]['total'] += 1
            if result['status'] == 'PASSED':
                phases[phase]['passed'] += 1
            else:
                phases[phase]['failed'] += 1
        
        print("\n📋 RESULTS BY PHASE:")
        for phase, stats in phases.items():
            phase_success_rate = (stats['passed'] / stats['total'] * 100) if stats['total'] > 0 else 0
            status_icon = "✅" if phase_success_rate == 100 else "⚠️" if phase_success_rate >= 50 else "❌"
            print(f"{status_icon} {phase}: {stats['passed']}/{stats['total']} ({phase_success_rate:.1f}%)")
        
        # Show failed tests
        failed_results = [r for r in self.test_results if r['status'] == 'FAILED']
        if failed_results:
            print("\n❌ FAILED TESTS:")
            for result in failed_results:
                print(f"   • {result['phase']} - {result['test']}: {result['details']}")
        
        # Overall assessment
        print("\n🎯 OVERALL ASSESSMENT:")
        if success_rate >= 90:
            print("✅ EXCELLENT: Laravel backend is fully operational and ready for production!")
        elif success_rate >= 75:
            print("⚠️ GOOD: Laravel backend is mostly functional with minor issues to address.")
        elif success_rate >= 50:
            print("⚠️ MODERATE: Laravel backend has significant issues that need attention.")
        else:
            print("❌ CRITICAL: Laravel backend has major problems and is not ready for production.")
        
        print("\n🔗 MIGRATION STATUS:")
        if success_rate >= 80:
            print("✅ FastAPI/MongoDB → Laravel/PHP/MySQL migration is SUCCESSFUL!")
            print("✅ Frontend React can safely be adapted to consume Laravel endpoints.")
        else:
            print("❌ Migration needs additional work before frontend integration.")

if __name__ == "__main__":
    tester = FacturAppLaravelTester()
    tester.run_all_tests()