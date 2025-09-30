#!/usr/bin/env python3
"""
Laravel Backend Test Suite for FacturApp Tool Management
Tests the Laravel backend migration from FastAPI/MongoDB to Laravel/PHP/MySQL
Based on test_result.md requirements and review request
"""

import requests
import json
import sys
from datetime import datetime
import uuid
import time

class LaravelToolsBackendTester:
    def __init__(self):
        # Backend URL from frontend .env
        self.base_url = "https://garage-manager-12.preview.emergentagent.com"
        self.api_url = f"{self.base_url}/api"
        
        # Test users as specified in review request
        self.test_users = {
            "admin": {"email": "admin@facturapp.com", "password": "password123"},
            "manager": {"email": "manager@facturapp.com", "password": "password123"},
            "technicien": {"email": "technicien@facturapp.com", "password": "password123"}
        }
        
        # Test tracking
        self.tokens = {}
        self.test_results = []
        self.critical_issues = []
        self.major_issues = []
        self.minor_issues = []
        self.test_data = {}
        
        print(f"🚀 Laravel Tools Backend Tester Initialized")
        print(f"🌐 Backend URL: {self.base_url}")
        print(f"👥 Test Users: {list(self.test_users.keys())}")
        print("=" * 80)
    
    def log_result(self, test_name, success, message, severity="info"):
        """Log test result with severity level"""
        result = {
            "test": test_name,
            "success": success,
            "message": message,
            "severity": severity,
            "timestamp": datetime.now().isoformat()
        }
        self.test_results.append(result)
        
        # Categorize issues
        if not success:
            if severity == "critical":
                self.critical_issues.append(f"🚨 {test_name}: {message}")
            elif severity == "major":
                self.major_issues.append(f"⚠️ {test_name}: {message}")
            else:
                self.minor_issues.append(f"ℹ️ {test_name}: {message}")
        
        # Display result
        status = "✅" if success else ("🚨" if severity == "critical" else ("⚠️" if severity == "major" else "ℹ️"))
        print(f"{status} {test_name}: {message}")
        
        return success
    
    def make_request(self, method, endpoint, data=None, token=None, expected_status=200, timeout=30):
        """Make HTTP request with proper error handling"""
        url = f"{self.api_url}{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if token:
            headers['Authorization'] = f'Bearer {token}'
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=timeout)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=timeout)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=timeout)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=timeout)
            else:
                raise ValueError(f"Unsupported method: {method}")
            
            success = response.status_code == expected_status
            
            try:
                response_data = response.json()
            except:
                response_data = response.text
            
            return {
                'success': success,
                'status_code': response.status_code,
                'data': response_data,
                'response': response
            }
            
        except requests.exceptions.Timeout:
            return {'success': False, 'status_code': 0, 'data': 'Request timeout', 'response': None}
        except requests.exceptions.ConnectionError:
            return {'success': False, 'status_code': 0, 'data': 'Connection error', 'response': None}
        except Exception as e:
            return {'success': False, 'status_code': 0, 'data': str(e), 'response': None}
    
    def test_backend_health(self):
        """Test 1: Backend health and accessibility"""
        print("\n" + "="*50)
        print("🏥 TEST 1: BACKEND HEALTH CHECK")
        print("="*50)
        
        result = self.make_request('GET', '/test')
        
        if result['success']:
            data = result['data']
            framework = data.get('framework', 'Unknown')
            version = data.get('version', 'Unknown')
            database = data.get('database', 'Unknown')
            
            if 'Laravel' in framework:
                return self.log_result("Backend Health", True, 
                    f"Laravel backend operational - {framework} v{version} with {database}")
            else:
                return self.log_result("Backend Health", False, 
                    f"Non-Laravel backend detected: {framework}", "critical")
        else:
            return self.log_result("Backend Health", False, 
                f"Backend inaccessible - Status: {result['status_code']}, Error: {result['data']}", "critical")
    
    def test_authentication_complete(self):
        """Test 2: Complete JWT authentication for all roles"""
        print("\n" + "="*50)
        print("🔐 TEST 2: JWT AUTHENTICATION COMPLETE")
        print("="*50)
        
        auth_success = True
        
        for role, credentials in self.test_users.items():
            print(f"\n🔑 Testing authentication for {role.upper()}")
            
            # Test login
            login_result = self.make_request('POST', '/auth/login', credentials)
            
            if login_result['success']:
                data = login_result['data']
                token = data.get('access_token')
                user_info = data.get('user', {})
                
                if token:
                    self.tokens[role] = token
                    self.log_result(f"Auth Login {role.title()}", True, 
                        f"Login successful - Role: {user_info.get('role', 'N/A')}, Token obtained")
                    
                    # Test /api/auth/me endpoint
                    me_result = self.make_request('GET', '/auth/me', token=token)
                    if me_result['success']:
                        me_data = me_result['data']
                        self.log_result(f"Auth Me {role.title()}", True, 
                            f"Token validation successful - Email: {me_data.get('email', 'N/A')}")
                    else:
                        self.log_result(f"Auth Me {role.title()}", False, 
                            f"Token validation failed - Status: {me_result['status_code']}", "critical")
                        auth_success = False
                else:
                    self.log_result(f"Auth Login {role.title()}", False, 
                        "No access_token in response", "critical")
                    auth_success = False
            else:
                self.log_result(f"Auth Login {role.title()}", False, 
                    f"Login failed - Status: {login_result['status_code']}, Error: {login_result['data']}", "critical")
                auth_success = False
        
        # Test logout
        if 'admin' in self.tokens:
            logout_result = self.make_request('POST', '/auth/logout', token=self.tokens['admin'])
            if logout_result['success']:
                self.log_result("Auth Logout", True, "Logout successful")
            else:
                self.log_result("Auth Logout", False, 
                    f"Logout failed - Status: {logout_result['status_code']}", "minor")
        
        return auth_success
    
    def test_entrepots_crud(self):
        """Test 3: Complete CRUD operations for Entrepôts (Warehouses)"""
        print("\n" + "="*50)
        print("🏭 TEST 3: ENTREPÔTS CRUD OPERATIONS")
        print("="*50)
        
        if 'admin' not in self.tokens:
            return self.log_result("Entrepôts CRUD", False, "Admin token not available", "critical")
        
        token = self.tokens['admin']
        crud_success = True
        
        # GET /api/entrepots (list)
        list_result = self.make_request('GET', '/entrepots', token=token)
        if list_result['success']:
            entrepots = list_result['data']
            self.log_result("Entrepôts List", True, f"Retrieved {len(entrepots)} warehouses")
        else:
            self.log_result("Entrepôts List", False, 
                f"Failed to list warehouses - Status: {list_result['status_code']}", "critical")
            crud_success = False
        
        # POST /api/entrepots (create)
        timestamp = datetime.now().strftime('%H%M%S')
        entrepot_data = {
            'nom': f'Test Warehouse {timestamp}',
            'description': 'Warehouse created by automated test',
            'adresse': f'123 Test Street {timestamp}, Kinshasa',
            'responsable': 'Jean Dupont',
            'capacite_max': 1000,
            'statut': 'actif'
        }
        
        create_result = self.make_request('POST', '/entrepots', entrepot_data, token=token, expected_status=201)
        if not create_result['success']:
            # Try with 200 status code
            create_result = self.make_request('POST', '/entrepots', entrepot_data, token=token, expected_status=200)
        
        if create_result['success']:
            created_entrepot = create_result['data']
            entrepot_id = created_entrepot.get('id') or created_entrepot.get('uuid')
            self.test_data['entrepot_id'] = entrepot_id
            self.test_data['entrepot'] = created_entrepot
            
            self.log_result("Entrepôts Create", True, f"Warehouse created with ID: {entrepot_id}")
            
            # GET /api/entrepots/{id} (detail)
            detail_result = self.make_request('GET', f'/entrepots/{entrepot_id}', token=token)
            if detail_result['success']:
                self.log_result("Entrepôts Detail", True, "Warehouse detail retrieved successfully")
            else:
                self.log_result("Entrepôts Detail", False, 
                    f"Failed to get warehouse detail - Status: {detail_result['status_code']}", "major")
                crud_success = False
            
            # PUT /api/entrepots/{id} (update)
            update_data = entrepot_data.copy()
            update_data['adresse'] = '456 Updated Street, Kinshasa'
            update_data['responsable'] = 'Marie Dupont'
            
            update_result = self.make_request('PUT', f'/entrepots/{entrepot_id}', update_data, token=token)
            if update_result['success']:
                self.log_result("Entrepôts Update", True, "Warehouse updated successfully")
            else:
                self.log_result("Entrepôts Update", False, 
                    f"Failed to update warehouse - Status: {update_result['status_code']}", "major")
                crud_success = False
            
            # DELETE /api/entrepots/{id} (delete with validation)
            delete_result = self.make_request('DELETE', f'/entrepots/{entrepot_id}', token=token, expected_status=204)
            if not delete_result['success']:
                # Try with 200 status code
                delete_result = self.make_request('DELETE', f'/entrepots/{entrepot_id}', token=token, expected_status=200)
            
            if delete_result['success']:
                self.log_result("Entrepôts Delete", True, "Warehouse deleted successfully")
            else:
                self.log_result("Entrepôts Delete", False, 
                    f"Failed to delete warehouse - Status: {delete_result['status_code']}", "major")
                crud_success = False
        else:
            self.log_result("Entrepôts Create", False, 
                f"Failed to create warehouse - Status: {create_result['status_code']}, Error: {create_result['data']}", "critical")
            crud_success = False
        
        return crud_success
    
    def test_outils_crud(self):
        """Test 4: Complete CRUD operations for Outils (Tools)"""
        print("\n" + "="*50)
        print("🔧 TEST 4: OUTILS CRUD OPERATIONS")
        print("="*50)
        
        if 'admin' not in self.tokens:
            return self.log_result("Outils CRUD", False, "Admin token not available", "critical")
        
        token = self.tokens['admin']
        crud_success = True
        
        # GET /api/outils (list with filters)
        list_result = self.make_request('GET', '/outils', token=token)
        if list_result['success']:
            outils = list_result['data']
            self.log_result("Outils List", True, f"Retrieved {len(outils)} tools")
        else:
            self.log_result("Outils List", False, 
                f"Failed to list tools - Status: {list_result['status_code']}", "critical")
            crud_success = False
        
        # POST /api/outils (create)
        timestamp = datetime.now().strftime('%H%M%S')
        outil_data = {
            'nom': f'Test Tool {timestamp}',
            'description': 'Tool created by automated test',
            'reference': f'REF-{timestamp}',
            'quantite_stock': 10,
            'prix_unitaire_usd': 25.50,
            'fournisseur': 'Test Supplier',
            'etat': 'neuf',
            'localisation': 'Zone A-1',
            'numero_serie': f'SN-{timestamp}'
        }
        
        create_result = self.make_request('POST', '/outils', outil_data, token=token, expected_status=201)
        if not create_result['success']:
            # Try with 200 status code
            create_result = self.make_request('POST', '/outils', outil_data, token=token, expected_status=200)
        
        if create_result['success']:
            created_outil = create_result['data']
            outil_id = created_outil.get('id') or created_outil.get('uuid')
            self.test_data['outil_id'] = outil_id
            self.test_data['outil'] = created_outil
            
            self.log_result("Outils Create", True, f"Tool created with ID: {outil_id}")
            
            # GET /api/outils/{id} (detail)
            detail_result = self.make_request('GET', f'/outils/{outil_id}', token=token)
            if detail_result['success']:
                self.log_result("Outils Detail", True, "Tool detail retrieved successfully")
            else:
                self.log_result("Outils Detail", False, 
                    f"Failed to get tool detail - Status: {detail_result['status_code']}", "major")
                crud_success = False
            
            # PUT /api/outils/{id} (update)
            update_data = outil_data.copy()
            update_data['description'] = 'Updated tool description'
            update_data['quantite_stock'] = 15
            
            update_result = self.make_request('PUT', f'/outils/{outil_id}', update_data, token=token)
            if update_result['success']:
                self.log_result("Outils Update", True, "Tool updated successfully")
            else:
                self.log_result("Outils Update", False, 
                    f"Failed to update tool - Status: {update_result['status_code']}", "major")
                crud_success = False
            
            # POST /api/outils/{id}/approvisionner (supply)
            appro_data = {
                'quantite_ajoutee': 5,
                'prix_unitaire_usd': 25.50,
                'fournisseur': 'Test Supplier',
                'notes': 'Test supply operation'
            }
            
            appro_result = self.make_request('POST', f'/outils/{outil_id}/approvisionner', appro_data, token=token)
            if appro_result['success']:
                self.log_result("Outils Supply", True, "Tool supply operation successful")
            else:
                self.log_result("Outils Supply", False, 
                    f"Failed to supply tool - Status: {appro_result['status_code']}", "major")
                crud_success = False
            
            # GET /api/outils/{id}/mouvements (movements history)
            movements_result = self.make_request('GET', f'/outils/{outil_id}/mouvements', token=token)
            if movements_result['success']:
                movements = movements_result['data']
                self.log_result("Outils Movements", True, f"Retrieved {len(movements)} tool movements")
            else:
                self.log_result("Outils Movements", False, 
                    f"Failed to get tool movements - Status: {movements_result['status_code']}", "major")
                crud_success = False
            
            # DELETE /api/outils/{id} (delete with validation)
            delete_result = self.make_request('DELETE', f'/outils/{outil_id}', token=token, expected_status=204)
            if not delete_result['success']:
                # Try with 200 status code
                delete_result = self.make_request('DELETE', f'/outils/{outil_id}', token=token, expected_status=200)
            
            if delete_result['success']:
                self.log_result("Outils Delete", True, "Tool deleted successfully")
            else:
                self.log_result("Outils Delete", False, 
                    f"Failed to delete tool - Status: {delete_result['status_code']}", "major")
                crud_success = False
        else:
            self.log_result("Outils Create", False, 
                f"Failed to create tool - Status: {create_result['status_code']}, Error: {create_result['data']}", "critical")
            crud_success = False
        
        # GET /api/outils/stats (statistics)
        stats_result = self.make_request('GET', '/outils/stats', token=token)
        if stats_result['success']:
            stats = stats_result['data']
            self.log_result("Outils Stats", True, "Tool statistics retrieved successfully")
        else:
            self.log_result("Outils Stats", False, 
                f"Failed to get tool statistics - Status: {stats_result['status_code']}", "minor")
        
        return crud_success
    
    def test_affectations(self):
        """Test 5: Tool assignments (affectations)"""
        print("\n" + "="*50)
        print("👨‍🔧 TEST 5: TOOL ASSIGNMENTS (AFFECTATIONS)")
        print("="*50)
        
        if 'admin' not in self.tokens:
            return self.log_result("Affectations", False, "Admin token not available", "critical")
        
        token = self.tokens['admin']
        affectations_success = True
        
        # GET /api/affectations (list with role filters)
        list_result = self.make_request('GET', '/affectations', token=token)
        if list_result['success']:
            affectations = list_result['data']
            self.log_result("Affectations List", True, f"Retrieved {len(affectations)} assignments")
        else:
            self.log_result("Affectations List", False, 
                f"Failed to list assignments - Status: {list_result['status_code']}", "critical")
            affectations_success = False
        
        # GET /api/affectations/techniciens (technicians list)
        techniciens_result = self.make_request('GET', '/affectations/techniciens', token=token)
        if techniciens_result['success']:
            techniciens = techniciens_result['data']
            self.log_result("Affectations Techniciens", True, f"Retrieved {len(techniciens)} technicians")
        else:
            self.log_result("Affectations Techniciens", False, 
                f"Failed to get technicians - Status: {techniciens_result['status_code']}", "major")
            affectations_success = False
        
        # GET /api/affectations/stats (statistics)
        stats_result = self.make_request('GET', '/affectations/stats', token=token)
        if stats_result['success']:
            stats = stats_result['data']
            self.log_result("Affectations Stats", True, "Assignment statistics retrieved successfully")
        else:
            self.log_result("Affectations Stats", False, 
                f"Failed to get assignment statistics - Status: {stats_result['status_code']}", "minor")
        
        # Test assignment creation if we have tools and technicians
        if 'outil_id' in self.test_data and techniciens_result['success'] and len(techniciens_result['data']) > 0:
            technicien = techniciens_result['data'][0]
            assignment_data = {
                'outil_id': self.test_data['outil_id'],
                'technicien_id': technicien.get('id'),
                'quantite_affectee': 2,
                'notes_affectation': 'Test assignment by automated test'
            }
            
            create_result = self.make_request('POST', '/affectations', assignment_data, token=token, expected_status=201)
            if not create_result['success']:
                # Try with 200 status code
                create_result = self.make_request('POST', '/affectations', assignment_data, token=token, expected_status=200)
            
            if create_result['success']:
                assignment = create_result['data']
                assignment_id = assignment.get('id')
                self.log_result("Affectations Create", True, f"Assignment created with ID: {assignment_id}")
                
                # Test return tool
                if assignment_id:
                    return_data = {
                        'quantite_retournee': 1,
                        'etat_retour': 'bon',
                        'notes_retour': 'Test return'
                    }
                    
                    return_result = self.make_request('POST', f'/affectations/{assignment_id}/retourner', return_data, token=token)
                    if return_result['success']:
                        self.log_result("Affectations Return", True, "Tool return successful")
                    else:
                        self.log_result("Affectations Return", False, 
                            f"Failed to return tool - Status: {return_result['status_code']}", "major")
                        affectations_success = False
            else:
                self.log_result("Affectations Create", False, 
                    f"Failed to create assignment - Status: {create_result['status_code']}", "major")
                affectations_success = False
        
        return affectations_success
    
    def test_rapports(self):
        """Test 6: Reports and statistics"""
        print("\n" + "="*50)
        print("📊 TEST 6: REPORTS AND STATISTICS")
        print("="*50)
        
        if 'admin' not in self.tokens:
            return self.log_result("Rapports", False, "Admin token not available", "critical")
        
        token = self.tokens['admin']
        rapports_success = True
        
        # GET /api/rapports/mouvements (with date/warehouse/type filters)
        mouvements_result = self.make_request('GET', '/rapports/mouvements', token=token)
        if mouvements_result['success']:
            mouvements = mouvements_result['data']
            self.log_result("Rapports Mouvements", True, "Movement reports retrieved successfully")
        else:
            self.log_result("Rapports Mouvements", False, 
                f"Failed to get movement reports - Status: {mouvements_result['status_code']}", "critical")
            rapports_success = False
        
        # GET /api/rapports/stock-par-entrepot
        stock_result = self.make_request('GET', '/rapports/stock-par-entrepot', token=token)
        if stock_result['success']:
            stock_data = stock_result['data']
            self.log_result("Rapports Stock Entrepôt", True, "Stock by warehouse report retrieved successfully")
        else:
            self.log_result("Rapports Stock Entrepôt", False, 
                f"Failed to get stock by warehouse report - Status: {stock_result['status_code']}", "critical")
            rapports_success = False
        
        # GET /api/rapports/dashboard
        dashboard_result = self.make_request('GET', '/rapports/dashboard', token=token)
        if dashboard_result['success']:
            dashboard = dashboard_result['data']
            self.log_result("Rapports Dashboard", True, "Dashboard data retrieved successfully")
        else:
            self.log_result("Rapports Dashboard", False, 
                f"Failed to get dashboard data - Status: {dashboard_result['status_code']}", "critical")
            rapports_success = False
        
        # POST /api/rapports/export
        export_data = {
            'type': 'mouvements',
            'format': 'json'
        }
        
        export_result = self.make_request('POST', '/rapports/export', export_data, token=token)
        if export_result['success']:
            self.log_result("Rapports Export", True, "Report export successful")
        else:
            self.log_result("Rapports Export", False, 
                f"Failed to export report - Status: {export_result['status_code']}", "minor")
        
        # Test warehouse detail report if we have a warehouse
        if 'entrepot_id' in self.test_data:
            detail_result = self.make_request('GET', f'/rapports/entrepot/{self.test_data["entrepot_id"]}/detail', token=token)
            if detail_result['success']:
                self.log_result("Rapports Entrepôt Detail", True, "Warehouse detail report retrieved successfully")
            else:
                self.log_result("Rapports Entrepôt Detail", False, 
                    f"Failed to get warehouse detail report - Status: {detail_result['status_code']}", "minor")
        
        return rapports_success
    
    def test_role_permissions(self):
        """Test 7: Role-based permissions"""
        print("\n" + "="*50)
        print("🔐 TEST 7: ROLE-BASED PERMISSIONS")
        print("="*50)
        
        permissions_success = True
        
        # Test admin permissions (should have full access)
        if 'admin' in self.tokens:
            admin_token = self.tokens['admin']
            
            # Admin should be able to create warehouses
            test_entrepot = {'nom': 'Admin Test', 'adresse': 'Test Address'}
            admin_create_result = self.make_request('POST', '/entrepots', test_entrepot, token=admin_token, expected_status=201)
            if not admin_create_result['success']:
                admin_create_result = self.make_request('POST', '/entrepots', test_entrepot, token=admin_token, expected_status=200)
            
            if admin_create_result['success']:
                self.log_result("Permissions Admin Create", True, "Admin can create warehouses")
            else:
                self.log_result("Permissions Admin Create", False, 
                    f"Admin cannot create warehouses - Status: {admin_create_result['status_code']}", "major")
                permissions_success = False
        
        # Test manager permissions (should have most access)
        if 'manager' in self.tokens:
            manager_token = self.tokens['manager']
            
            # Manager should be able to view tools
            manager_tools_result = self.make_request('GET', '/outils', token=manager_token)
            if manager_tools_result['success']:
                self.log_result("Permissions Manager Tools", True, "Manager can view tools")
            else:
                self.log_result("Permissions Manager Tools", False, 
                    f"Manager cannot view tools - Status: {manager_tools_result['status_code']}", "major")
                permissions_success = False
        
        # Test technicien permissions (should have limited access)
        if 'technicien' in self.tokens:
            technicien_token = self.tokens['technicien']
            
            # Technicien should be able to view their assignments
            technicien_assignments_result = self.make_request('GET', '/affectations', token=technicien_token)
            if technicien_assignments_result['success']:
                self.log_result("Permissions Technicien Assignments", True, "Technicien can view assignments")
            else:
                self.log_result("Permissions Technicien Assignments", False, 
                    f"Technicien cannot view assignments - Status: {technicien_assignments_result['status_code']}", "major")
                permissions_success = False
            
            # Technicien should NOT be able to create warehouses
            test_entrepot = {'nom': 'Technicien Test', 'adresse': 'Test Address'}
            technicien_create_result = self.make_request('POST', '/entrepots', test_entrepot, token=technicien_token, expected_status=403)
            
            if technicien_create_result['success'] or technicien_create_result['status_code'] == 403:
                self.log_result("Permissions Technicien Restricted", True, "Technicien correctly restricted from creating warehouses")
            else:
                self.log_result("Permissions Technicien Restricted", False, 
                    f"Technicien can create warehouses (should be forbidden) - Status: {technicien_create_result['status_code']}", "major")
                permissions_success = False
        
        return permissions_success
    
    def run_comprehensive_tests(self):
        """Run all tests in sequence"""
        print("🚀 STARTING COMPREHENSIVE LARAVEL BACKEND TESTS")
        print("Testing FacturApp tool management system migration")
        print("=" * 80)
        
        start_time = datetime.now()
        
        # Test sequence based on priority
        tests = [
            ("Backend Health", self.test_backend_health),
            ("JWT Authentication", self.test_authentication_complete),
            ("Entrepôts CRUD", self.test_entrepots_crud),
            ("Outils CRUD", self.test_outils_crud),
            ("Tool Assignments", self.test_affectations),
            ("Reports & Statistics", self.test_rapports),
            ("Role Permissions", self.test_role_permissions)
        ]
        
        test_results = {}
        
        for test_name, test_func in tests:
            try:
                result = test_func()
                test_results[test_name] = result
                
                # Stop if critical tests fail
                if not result and test_name in ["Backend Health", "JWT Authentication"]:
                    print(f"\n🚨 CRITICAL TEST FAILED: {test_name}")
                    print("Stopping test execution due to critical failure")
                    break
                    
            except Exception as e:
                self.log_result(test_name, False, f"Test exception: {str(e)}", "critical")
                test_results[test_name] = False
        
        return self.generate_final_report(test_results, start_time)
    
    def generate_final_report(self, test_results, start_time):
        """Generate comprehensive final report"""
        end_time = datetime.now()
        duration = (end_time - start_time).total_seconds()
        
        total_tests = len(self.test_results)
        passed_tests = len([r for r in self.test_results if r['success']])
        success_rate = (passed_tests / total_tests * 100) if total_tests > 0 else 0
        
        print("\n" + "=" * 80)
        print("📋 COMPREHENSIVE LARAVEL BACKEND TEST REPORT")
        print("=" * 80)
        
        print(f"\n⏱️ EXECUTION SUMMARY:")
        print(f"   • Duration: {duration:.2f} seconds")
        print(f"   • Total tests: {total_tests}")
        print(f"   • Tests passed: {passed_tests}")
        print(f"   • Tests failed: {total_tests - passed_tests}")
        print(f"   • Success rate: {success_rate:.1f}%")
        
        print(f"\n📊 TEST CATEGORIES:")
        for test_name, result in test_results.items():
            status = "✅ PASS" if result else "❌ FAIL"
            print(f"   {status} - {test_name}")
        
        # Issues summary
        if self.critical_issues:
            print(f"\n🚨 CRITICAL ISSUES ({len(self.critical_issues)}):")
            for issue in self.critical_issues:
                print(f"   {issue}")
        
        if self.major_issues:
            print(f"\n⚠️ MAJOR ISSUES ({len(self.major_issues)}):")
            for issue in self.major_issues:
                print(f"   {issue}")
        
        if self.minor_issues:
            print(f"\nℹ️ MINOR ISSUES ({len(self.minor_issues)}):")
            for issue in self.minor_issues:
                print(f"   {issue}")
        
        # Overall assessment
        print(f"\n🎯 OVERALL ASSESSMENT:")
        if len(self.critical_issues) == 0 and success_rate >= 90:
            status = "EXCELLENT"
            print("   ✅ SYSTEM FULLY OPERATIONAL - Ready for production")
        elif len(self.critical_issues) == 0 and success_rate >= 75:
            status = "GOOD"
            print("   ✅ SYSTEM MOSTLY OPERATIONAL - Minor fixes needed")
        elif len(self.critical_issues) <= 2:
            status = "NEEDS WORK"
            print("   ⚠️ SYSTEM PARTIALLY OPERATIONAL - Critical fixes required")
        else:
            status = "CRITICAL"
            print("   ❌ SYSTEM NOT OPERATIONAL - Major issues prevent usage")
        
        # Critical tests check
        critical_tests = ["Backend Health", "JWT Authentication"]
        critical_passed = all(test_results.get(test, False) for test in critical_tests)
        
        if critical_passed:
            print(f"\n🎉 CRITICAL TESTS PASSED:")
            print("   ✅ Laravel backend is accessible")
            print("   ✅ JWT authentication is working")
            print("   ✅ Migration from FastAPI/MongoDB to Laravel/PHP/MySQL successful")
        else:
            print(f"\n🚨 CRITICAL TESTS FAILED:")
            for test in critical_tests:
                if not test_results.get(test, False):
                    print(f"   ❌ {test} failed")
        
        print("=" * 80)
        
        return {
            'status': status,
            'success_rate': success_rate,
            'total_tests': total_tests,
            'passed_tests': passed_tests,
            'critical_issues': len(self.critical_issues),
            'major_issues': len(self.major_issues),
            'minor_issues': len(self.minor_issues),
            'test_results': test_results,
            'backend_accessible': test_results.get('Backend Health', False),
            'auth_working': test_results.get('JWT Authentication', False),
            'duration': duration
        }

def main():
    """Main execution function"""
    print("🔧 FacturApp Laravel Backend Test Suite")
    print("Testing tool management system after FastAPI/MongoDB → Laravel/PHP/MySQL migration")
    print("=" * 80)
    
    tester = LaravelToolsBackendTester()
    report = tester.run_comprehensive_tests()
    
    # Exit with appropriate code
    if report['status'] == 'CRITICAL':
        sys.exit(2)
    elif report['critical_issues'] > 0:
        sys.exit(1)
    else:
        sys.exit(0)

if __name__ == "__main__":
    main()