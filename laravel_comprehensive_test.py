#!/usr/bin/env python3
"""
Test complet et exhaustif du backend Laravel FacturApp
Mission: Identifier TOUS les bugs, erreurs, problèmes de fonctionnalité après la migration FastAPI/MongoDB → Laravel/PHP/MySQL
"""

import requests
import json
import sys
from datetime import datetime, timedelta
import uuid

class LaravelFacturAppTester:
    def __init__(self, base_url="https://garage-manager-12.preview.emergentagent.com"):
        self.base_url = base_url
        self.tests_run = 0
        self.tests_passed = 0
        self.tests_failed = 0
        self.critical_issues = []
        self.major_issues = []
        self.minor_issues = []
        
        # Test data storage
        self.tokens = {}
        self.test_data = {}
        
        # Test users
        self.users = {
            'admin': {'email': 'admin@facturapp.com', 'password': 'password123'},
            'manager': {'email': 'manager@facturapp.com', 'password': 'password123'},
            'technicien': {'email': 'technicien@facturapp.com', 'password': 'password123'}
        }
        
        print(f"🚀 Initialisation des tests Laravel FacturApp")
        print(f"🌐 URL Backend: {self.base_url}")
        print(f"🗄️ Base de données: MariaDB factur_app")
        print(f"👥 Utilisateurs de test: {list(self.users.keys())}")
        print("="*80)

    def log_issue(self, severity, title, details, endpoint=None):
        """Log an issue with severity level"""
        issue = {
            'title': title,
            'details': details,
            'endpoint': endpoint,
            'timestamp': datetime.now().isoformat()
        }
        
        if severity == 'critical':
            self.critical_issues.append(issue)
            print(f"🚨 CRITIQUE: {title}")
        elif severity == 'major':
            self.major_issues.append(issue)
            print(f"⚠️ MAJEUR: {title}")
        elif severity == 'minor':
            self.minor_issues.append(issue)
            print(f"ℹ️ MINEUR: {title}")

    def make_request(self, method, endpoint, data=None, token=None, expected_status=200):
        """Make HTTP request with proper error handling"""
        url = f"{self.base_url}{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if token:
            headers['Authorization'] = f'Bearer {token}'
        
        self.tests_run += 1
        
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
                raise ValueError(f"Unsupported method: {method}")
            
            success = response.status_code == expected_status
            
            if success:
                self.tests_passed += 1
            else:
                self.tests_failed += 1
            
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
            self.tests_failed += 1
            self.log_issue('critical', f'Timeout sur {endpoint}', f'Requête {method} timeout après 30s')
            return {'success': False, 'status_code': 0, 'data': 'Timeout', 'response': None}
        except requests.exceptions.ConnectionError:
            self.tests_failed += 1
            self.log_issue('critical', f'Connexion échouée sur {endpoint}', f'Impossible de se connecter au serveur')
            return {'success': False, 'status_code': 0, 'data': 'Connection Error', 'response': None}
        except Exception as e:
            self.tests_failed += 1
            self.log_issue('critical', f'Erreur sur {endpoint}', f'Exception: {str(e)}')
            return {'success': False, 'status_code': 0, 'data': str(e), 'response': None}

    def test_api_health(self):
        """Test 1: Vérification de l'état de l'API Laravel"""
        print("\n" + "="*50)
        print("🏥 TEST 1: API HEALTH CHECK")
        print("="*50)
        
        result = self.make_request('GET', '/api/test')
        
        if result['success']:
            data = result['data']
            print(f"✅ API Laravel fonctionnelle")
            print(f"📋 Version: {data.get('version', 'N/A')}")
            print(f"🏗️ Framework: {data.get('framework', 'N/A')}")
            print(f"🗄️ Database: {data.get('database', 'N/A')}")
            print(f"⏰ Timestamp: {data.get('timestamp', 'N/A')}")
            
            # Vérifier les routes disponibles
            routes = data.get('routes', {})
            print(f"🛣️ Routes disponibles: {len(routes)}")
            for route_name, route_path in routes.items():
                print(f"   - {route_name}: {route_path}")
                
            return True
        else:
            self.log_issue('critical', 'API Laravel non accessible', 
                         f'Status: {result["status_code"]}, Response: {result["data"]}', '/api/test')
            return False

    def test_authentication_complete(self):
        """Test 2: Authentification complète pour tous les rôles"""
        print("\n" + "="*50)
        print("🔐 TEST 2: AUTHENTIFICATION COMPLETE")
        print("="*50)
        
        auth_success = True
        
        for role, credentials in self.users.items():
            print(f"\n🔑 Test authentification {role.upper()}")
            
            # Test login
            login_data = {
                'email': credentials['email'],
                'password': credentials['password']
            }
            
            result = self.make_request('POST', '/api/auth/login', login_data)
            
            if result['success']:
                data = result['data']
                token = data.get('access_token')
                user_info = data.get('user', {})
                
                if token:
                    self.tokens[role] = token
                    print(f"✅ Login {role} réussi")
                    print(f"👤 Utilisateur: {user_info.get('nom', 'N/A')} {user_info.get('prenom', 'N/A')}")
                    print(f"🏷️ Rôle: {user_info.get('role', 'N/A')}")
                    print(f"🎫 Token JWT: {token[:20]}...")
                    
                    # Test validation token avec /api/auth/me
                    me_result = self.make_request('GET', '/api/auth/me', token=token)
                    if me_result['success']:
                        print(f"✅ Validation token {role} réussie")
                    else:
                        self.log_issue('major', f'Validation token {role} échouée', 
                                     f'Status: {me_result["status_code"]}', '/api/auth/me')
                        auth_success = False
                else:
                    self.log_issue('critical', f'Token manquant pour {role}', 
                                 'Pas de access_token dans la réponse', '/api/auth/login')
                    auth_success = False
            else:
                self.log_issue('critical', f'Login {role} échoué', 
                             f'Status: {result["status_code"]}, Response: {result["data"]}', '/api/auth/login')
                auth_success = False
        
        # Test logout
        if 'admin' in self.tokens:
            logout_result = self.make_request('POST', '/api/auth/logout', token=self.tokens['admin'])
            if logout_result['success']:
                print(f"✅ Logout admin réussi")
            else:
                self.log_issue('minor', 'Logout échoué', 
                             f'Status: {logout_result["status_code"]}', '/api/auth/logout')
        
        return auth_success

    def test_entrepots_crud_complet(self):
        """Test 3: CRUD complet des entrepôts"""
        print("\n" + "="*50)
        print("🏭 TEST 3: CRUD COMPLET ENTREPOTS")
        print("="*50)
        
        if 'admin' not in self.tokens:
            self.log_issue('critical', 'Token admin manquant', 'Impossible de tester les entrepôts')
            return False
        
        token = self.tokens['admin']
        crud_success = True
        
        # GET /api/entrepots (liste)
        print("\n📋 Test GET /api/entrepots")
        result = self.make_request('GET', '/api/entrepots', token=token)
        if result['success']:
            entrepots = result['data']
            print(f"✅ Liste entrepôts récupérée: {len(entrepots)} entrepôts")
            for entrepot in entrepots[:3]:  # Afficher les 3 premiers
                print(f"   - {entrepot.get('nom', 'N/A')} ({entrepot.get('adresse', 'N/A')})")
        else:
            self.log_issue('critical', 'GET entrepôts échoué', 
                         f'Status: {result["status_code"]}', '/api/entrepots')
            crud_success = False
        
        # POST /api/entrepots (création)
        print("\n➕ Test POST /api/entrepots")
        timestamp = datetime.now().strftime('%H%M%S')
        entrepot_data = {
            'nom': f'Entrepôt Test {timestamp}',
            'description': 'Entrepôt créé pour les tests',
            'adresse': f'123 Rue Test {timestamp}',
            'responsable': 'Jean Dupont Test',
            'capacite_max': 1000,
            'statut': 'actif'
        }
        
        result = self.make_request('POST', '/api/entrepots', entrepot_data, token=token, expected_status=201)
        if result['success']:
            entrepot_cree = result['data']
            self.test_data['entrepot'] = entrepot_cree
            print(f"✅ Entrepôt créé avec ID: {entrepot_cree.get('id', 'N/A')}")
            print(f"📍 Nom: {entrepot_cree.get('nom', 'N/A')}")
            print(f"📍 Adresse: {entrepot_cree.get('adresse', 'N/A')}")
        else:
            self.log_issue('critical', 'POST entrepôt échoué', 
                         f'Status: {result["status_code"]}, Data: {result["data"]}', '/api/entrepots')
            crud_success = False
        
        # GET /api/entrepots/{id} (détail)
        if 'entrepot' in self.test_data:
            entrepot_id = self.test_data['entrepot'].get('id')
            print(f"\n🔍 Test GET /api/entrepots/{entrepot_id}")
            result = self.make_request('GET', f'/api/entrepots/{entrepot_id}', token=token)
            if result['success']:
                print(f"✅ Détail entrepôt récupéré")
            else:
                self.log_issue('major', 'GET entrepôt détail échoué', 
                             f'Status: {result["status_code"]}', f'/api/entrepots/{entrepot_id}')
                crud_success = False
        
        # PUT /api/entrepots/{id} (modification)
        if 'entrepot' in self.test_data:
            entrepot_id = self.test_data['entrepot'].get('id')
            print(f"\n✏️ Test PUT /api/entrepots/{entrepot_id}")
            
            update_data = self.test_data['entrepot'].copy()
            update_data['adresse'] = '456 Avenue Modifiée'
            update_data['responsable'] = 'Marie Dupont'
            
            result = self.make_request('PUT', f'/api/entrepots/{entrepot_id}', update_data, token=token)
            if result['success']:
                print(f"✅ Entrepôt modifié")
                print(f"📍 Nouvelle adresse: {result['data'].get('adresse', 'N/A')}")
            else:
                self.log_issue('major', 'PUT entrepôt échoué', 
                             f'Status: {result["status_code"]}', f'/api/entrepots/{entrepot_id}')
                crud_success = False
        
        # DELETE /api/entrepots/{id} (suppression) - Test avec validation
        if 'entrepot' in self.test_data:
            entrepot_id = self.test_data['entrepot'].get('id')
            print(f"\n🗑️ Test DELETE /api/entrepots/{entrepot_id}")
            
            result = self.make_request('DELETE', f'/api/entrepots/{entrepot_id}', token=token, expected_status=204)
            if result['success']:
                print(f"✅ Entrepôt supprimé")
            else:
                # Vérifier si c'est une erreur de validation (entrepôt avec outils)
                if result['status_code'] == 400:
                    print(f"✅ Validation suppression OK - Entrepôt protégé")
                else:
                    self.log_issue('major', 'DELETE entrepôt échoué', 
                                 f'Status: {result["status_code"]}', f'/api/entrepots/{entrepot_id}')
                    crud_success = False
        
        return crud_success

    def test_outils_crud_complet(self):
        """Test 4: CRUD complet des outils"""
        print("\n" + "="*50)
        print("🔧 TEST 4: CRUD COMPLET OUTILS")
        print("="*50)
        
        if 'admin' not in self.tokens:
            self.log_issue('critical', 'Token admin manquant', 'Impossible de tester les outils')
            return False
        
        token = self.tokens['admin']
        crud_success = True
        
        # GET /api/outils (liste avec filtres)
        print("\n📋 Test GET /api/outils")
        result = self.make_request('GET', '/api/outils', token=token)
        if result['success']:
            outils = result['data']
            print(f"✅ Liste outils récupérée: {len(outils)} outils")
            for outil in outils[:3]:  # Afficher les 3 premiers
                print(f"   - {outil.get('nom', 'N/A')} (Stock: {outil.get('quantite_stock', 0)})")
        else:
            self.log_issue('critical', 'GET outils échoué', 
                         f'Status: {result["status_code"]}', '/api/outils')
            crud_success = False
        
        # POST /api/outils (création avec entrepot)
        print("\n➕ Test POST /api/outils")
        timestamp = datetime.now().strftime('%H%M%S')
        outil_data = {
            'nom': f'Outil Test {timestamp}',
            'description': 'Outil créé pour les tests',
            'reference': f'REF-{timestamp}',
            'quantite_stock': 10,
            'prix_unitaire_usd': 50.0,
            'fournisseur': 'Fournisseur Test',
            'etat': 'neuf',
            'localisation': 'Zone A',
            'numero_serie': f'SN-{timestamp}'
        }
        
        # Ajouter entrepot_id si disponible
        if 'entrepot' in self.test_data:
            outil_data['entrepot_id'] = self.test_data['entrepot'].get('id')
        
        result = self.make_request('POST', '/api/outils', outil_data, token=token, expected_status=201)
        if result['success']:
            outil_cree = result['data']
            self.test_data['outil'] = outil_cree
            print(f"✅ Outil créé avec ID: {outil_cree.get('id', 'N/A')}")
            print(f"🔧 Nom: {outil_cree.get('nom', 'N/A')}")
            print(f"📦 Stock: {outil_cree.get('quantite_stock', 0)}")
        else:
            self.log_issue('critical', 'POST outil échoué', 
                         f'Status: {result["status_code"]}, Data: {result["data"]}', '/api/outils')
            crud_success = False
        
        # GET /api/outils/{id} (détail)
        if 'outil' in self.test_data:
            outil_id = self.test_data['outil'].get('id')
            print(f"\n🔍 Test GET /api/outils/{outil_id}")
            result = self.make_request('GET', f'/api/outils/{outil_id}', token=token)
            if result['success']:
                print(f"✅ Détail outil récupéré")
            else:
                self.log_issue('major', 'GET outil détail échoué', 
                             f'Status: {result["status_code"]}', f'/api/outils/{outil_id}')
                crud_success = False
        
        # PUT /api/outils/{id} (modification)
        if 'outil' in self.test_data:
            outil_id = self.test_data['outil'].get('id')
            print(f"\n✏️ Test PUT /api/outils/{outil_id}")
            
            update_data = self.test_data['outil'].copy()
            update_data['quantite_stock'] = 15
            update_data['localisation'] = 'Zone B'
            
            result = self.make_request('PUT', f'/api/outils/{outil_id}', update_data, token=token)
            if result['success']:
                print(f"✅ Outil modifié")
                print(f"📦 Nouveau stock: {result['data'].get('quantite_stock', 0)}")
            else:
                self.log_issue('major', 'PUT outil échoué', 
                             f'Status: {result["status_code"]}', f'/api/outils/{outil_id}')
                crud_success = False
        
        # POST /api/outils/{id}/approvisionner (approvisionnement)
        if 'outil' in self.test_data:
            outil_id = self.test_data['outil'].get('id')
            print(f"\n📦 Test POST /api/outils/{outil_id}/approvisionner")
            
            appro_data = {
                'quantite_ajoutee': 5,
                'prix_unitaire_usd': 50.0,
                'fournisseur': 'Fournisseur Test',
                'notes': 'Approvisionnement test'
            }
            
            result = self.make_request('POST', f'/api/outils/{outil_id}/approvisionner', appro_data, token=token)
            if result['success']:
                print(f"✅ Approvisionnement réussi")
                print(f"📈 Quantité ajoutée: {appro_data['quantite_ajoutee']}")
            else:
                self.log_issue('major', 'Approvisionnement échoué', 
                             f'Status: {result["status_code"]}', f'/api/outils/{outil_id}/approvisionner')
                crud_success = False
        
        # GET /api/outils/{id}/mouvements (historique)
        if 'outil' in self.test_data:
            outil_id = self.test_data['outil'].get('id')
            print(f"\n📊 Test GET /api/outils/{outil_id}/mouvements")
            result = self.make_request('GET', f'/api/outils/{outil_id}/mouvements', token=token)
            if result['success']:
                mouvements = result['data']
                print(f"✅ Historique récupéré: {len(mouvements)} mouvements")
            else:
                self.log_issue('minor', 'GET mouvements échoué', 
                             f'Status: {result["status_code"]}', f'/api/outils/{outil_id}/mouvements')
        
        # GET /api/outils/stats (statistiques)
        print(f"\n📈 Test GET /api/outils/stats")
        result = self.make_request('GET', '/api/outils/stats', token=token)
        if result['success']:
            stats = result['data']
            print(f"✅ Statistiques récupérées")
            print(f"📊 Total outils: {stats.get('total_outils', 'N/A')}")
        else:
            self.log_issue('minor', 'GET stats outils échoué', 
                         f'Status: {result["status_code"]}', '/api/outils/stats')
        
        return crud_success

    def test_affectations_outils(self):
        """Test 5: Affectations d'outils"""
        print("\n" + "="*50)
        print("👨‍🔧 TEST 5: AFFECTATIONS D'OUTILS")
        print("="*50)
        
        if 'admin' not in self.tokens or 'technicien' not in self.tokens:
            self.log_issue('critical', 'Tokens manquants', 'Impossible de tester les affectations')
            return False
        
        token_admin = self.tokens['admin']
        token_technicien = self.tokens['technicien']
        affectation_success = True
        
        # GET /api/affectations (liste)
        print("\n📋 Test GET /api/affectations")
        result = self.make_request('GET', '/api/affectations', token=token_admin)
        if result['success']:
            affectations = result['data']
            print(f"✅ Liste affectations récupérée: {len(affectations)} affectations")
        else:
            self.log_issue('major', 'GET affectations échoué', 
                         f'Status: {result["status_code"]}', '/api/affectations')
            affectation_success = False
        
        # GET /api/affectations/techniciens (liste techniciens)
        print("\n👥 Test GET /api/affectations/techniciens")
        result = self.make_request('GET', '/api/affectations/techniciens', token=token_admin)
        if result['success']:
            techniciens = result['data']
            print(f"✅ Liste techniciens récupérée: {len(techniciens)} techniciens")
            if techniciens:
                technicien_id = techniciens[0].get('id')
                self.test_data['technicien_id'] = technicien_id
        else:
            self.log_issue('major', 'GET techniciens échoué', 
                         f'Status: {result["status_code"]}', '/api/affectations/techniciens')
            affectation_success = False
        
        # POST /api/affectations (création d'affectation)
        if 'outil' in self.test_data and 'technicien_id' in self.test_data:
            print("\n➕ Test POST /api/affectations")
            affectation_data = {
                'outil_id': self.test_data['outil'].get('id'),
                'technicien_id': self.test_data['technicien_id'],
                'quantite_affectee': 2,
                'notes_affectation': 'Affectation test'
            }
            
            result = self.make_request('POST', '/api/affectations', affectation_data, token=token_admin, expected_status=201)
            if result['success']:
                affectation_creee = result['data']
                self.test_data['affectation'] = affectation_creee
                print(f"✅ Affectation créée avec ID: {affectation_creee.get('id', 'N/A')}")
            else:
                self.log_issue('major', 'POST affectation échoué', 
                             f'Status: {result["status_code"]}, Data: {result["data"]}', '/api/affectations')
                affectation_success = False
        
        # GET /api/affectations/{id} (détail)
        if 'affectation' in self.test_data:
            affectation_id = self.test_data['affectation'].get('id')
            print(f"\n🔍 Test GET /api/affectations/{affectation_id}")
            result = self.make_request('GET', f'/api/affectations/{affectation_id}', token=token_admin)
            if result['success']:
                print(f"✅ Détail affectation récupéré")
            else:
                self.log_issue('major', 'GET affectation détail échoué', 
                             f'Status: {result["status_code"]}', f'/api/affectations/{affectation_id}')
                affectation_success = False
        
        # POST /api/affectations/{id}/retourner (retour d'outil)
        if 'affectation' in self.test_data:
            affectation_id = self.test_data['affectation'].get('id')
            print(f"\n🔄 Test POST /api/affectations/{affectation_id}/retourner")
            
            retour_data = {
                'quantite_retournee': 1,
                'etat_retour': 'bon',
                'notes_retour': 'Retour test'
            }
            
            result = self.make_request('POST', f'/api/affectations/{affectation_id}/retourner', retour_data, token=token_technicien)
            if result['success']:
                print(f"✅ Retour d'outil réussi")
            else:
                self.log_issue('major', 'Retour outil échoué', 
                             f'Status: {result["status_code"]}', f'/api/affectations/{affectation_id}/retourner')
                affectation_success = False
        
        # GET /api/affectations/stats (statistiques)
        print(f"\n📈 Test GET /api/affectations/stats")
        result = self.make_request('GET', '/api/affectations/stats', token=token_admin)
        if result['success']:
            stats = result['data']
            print(f"✅ Statistiques affectations récupérées")
        else:
            self.log_issue('minor', 'GET stats affectations échoué', 
                         f'Status: {result["status_code"]}', '/api/affectations/stats')
        
        return affectation_success

    def test_rapports_statistiques(self):
        """Test 6: Rapports et statistiques"""
        print("\n" + "="*50)
        print("📊 TEST 6: RAPPORTS ET STATISTIQUES")
        print("="*50)
        
        if 'admin' not in self.tokens:
            self.log_issue('critical', 'Token admin manquant', 'Impossible de tester les rapports')
            return False
        
        token = self.tokens['admin']
        rapports_success = True
        
        # GET /api/rapports/mouvements (avec et sans filtres)
        print("\n📋 Test GET /api/rapports/mouvements")
        result = self.make_request('GET', '/api/rapports/mouvements', token=token)
        if result['success']:
            print(f"✅ Rapport mouvements récupéré")
        else:
            self.log_issue('major', 'GET rapport mouvements échoué', 
                         f'Status: {result["status_code"]}', '/api/rapports/mouvements')
            rapports_success = False
        
        # Test avec filtres de date
        print("\n📅 Test GET /api/rapports/mouvements avec filtres")
        date_debut = (datetime.now() - timedelta(days=30)).strftime('%Y-%m-%d')
        date_fin = datetime.now().strftime('%Y-%m-%d')
        result = self.make_request('GET', f'/api/rapports/mouvements?date_debut={date_debut}&date_fin={date_fin}', token=token)
        if result['success']:
            print(f"✅ Rapport mouvements avec filtres récupéré")
        else:
            self.log_issue('minor', 'GET rapport mouvements avec filtres échoué', 
                         f'Status: {result["status_code"]}', '/api/rapports/mouvements')
        
        # GET /api/rapports/stock-par-entrepot
        print("\n🏭 Test GET /api/rapports/stock-par-entrepot")
        result = self.make_request('GET', '/api/rapports/stock-par-entrepot', token=token)
        if result['success']:
            print(f"✅ Rapport stock par entrepôt récupéré")
        else:
            self.log_issue('major', 'GET rapport stock par entrepôt échoué', 
                         f'Status: {result["status_code"]}', '/api/rapports/stock-par-entrepot')
            rapports_success = False
        
        # GET /api/rapports/dashboard
        print("\n📊 Test GET /api/rapports/dashboard")
        result = self.make_request('GET', '/api/rapports/dashboard', token=token)
        if result['success']:
            dashboard = result['data']
            print(f"✅ Dashboard récupéré")
            print(f"📈 Statistiques disponibles: {len(dashboard) if isinstance(dashboard, dict) else 'N/A'}")
        else:
            self.log_issue('major', 'GET dashboard échoué', 
                         f'Status: {result["status_code"]}', '/api/rapports/dashboard')
            rapports_success = False
        
        # POST /api/rapports/export
        print("\n📤 Test POST /api/rapports/export")
        export_data = {
            'type': 'mouvements',
            'format': 'json',
            'date_debut': date_debut,
            'date_fin': date_fin
        }
        result = self.make_request('POST', '/api/rapports/export', export_data, token=token)
        if result['success']:
            print(f"✅ Export rapport réussi")
        else:
            self.log_issue('minor', 'POST export rapport échoué', 
                         f'Status: {result["status_code"]}', '/api/rapports/export')
        
        return rapports_success

    def test_permissions_securite(self):
        """Test 7: Permissions et sécurité"""
        print("\n" + "="*50)
        print("🔒 TEST 7: PERMISSIONS ET SECURITE")
        print("="*50)
        
        permissions_success = True
        
        # Test accès non autorisé (sans token)
        print("\n🚫 Test accès sans authentification")
        result = self.make_request('GET', '/api/entrepots', expected_status=401)
        if result['success']:
            print(f"✅ Accès non autorisé correctement bloqué")
        else:
            if result['status_code'] == 200:
                self.log_issue('critical', 'Sécurité compromise', 
                             'Accès autorisé sans token', '/api/entrepots')
                permissions_success = False
            else:
                print(f"✅ Accès bloqué (status: {result['status_code']})")
        
        # Test permissions par rôle
        for role, token in self.tokens.items():
            print(f"\n👤 Test permissions {role.upper()}")
            
            # Test accès entrepôts
            result = self.make_request('GET', '/api/entrepots', token=token)
            if role in ['admin', 'manager']:
                if result['success']:
                    print(f"✅ {role} peut accéder aux entrepôts")
                else:
                    self.log_issue('major', f'Permission {role} entrepôts échouée', 
                                 f'Status: {result["status_code"]}', '/api/entrepots')
                    permissions_success = False
            elif role == 'technicien':
                # Technicien devrait avoir accès en lecture
                if result['success']:
                    print(f"✅ {role} peut voir les entrepôts")
                else:
                    self.log_issue('minor', f'Technicien ne peut pas voir entrepôts', 
                                 f'Status: {result["status_code"]}', '/api/entrepots')
            
            # Test création entrepôt (admin/manager seulement)
            timestamp = datetime.now().strftime('%H%M%S')
            entrepot_data = {
                'nom': f'Test Permission {role} {timestamp}',
                'adresse': 'Test Address'
            }
            result = self.make_request('POST', '/api/entrepots', entrepot_data, token=token, expected_status=201)
            
            if role in ['admin', 'manager']:
                if result['success']:
                    print(f"✅ {role} peut créer des entrepôts")
                    # Nettoyer - supprimer l'entrepôt créé
                    if result['data'] and result['data'].get('id'):
                        self.make_request('DELETE', f"/api/entrepots/{result['data']['id']}", token=token, expected_status=204)
                else:
                    self.log_issue('major', f'Création entrepôt {role} échouée', 
                                 f'Status: {result["status_code"]}', '/api/entrepots')
                    permissions_success = False
            else:
                if not result['success'] and result['status_code'] == 403:
                    print(f"✅ {role} correctement bloqué pour création entrepôt")
                else:
                    self.log_issue('major', f'Permission {role} non respectée', 
                                 f'Status: {result["status_code"]} (attendu 403)', '/api/entrepots')
                    permissions_success = False
        
        return permissions_success

    def test_robustesse(self):
        """Test 8: Tests de robustesse"""
        print("\n" + "="*50)
        print("💪 TEST 8: TESTS DE ROBUSTESSE")
        print("="*50)
        
        if 'admin' not in self.tokens:
            self.log_issue('critical', 'Token admin manquant', 'Impossible de tester la robustesse')
            return False
        
        token = self.tokens['admin']
        robustesse_success = True
        
        # Test avec données invalides
        print("\n❌ Test données invalides")
        invalid_data = {
            'nom': '',  # Nom vide
            'adresse': None,  # Adresse null
            'capacite_max': -1  # Capacité négative
        }
        result = self.make_request('POST', '/api/entrepots', invalid_data, token=token, expected_status=422)
        if result['success'] or result['status_code'] == 422:
            print(f"✅ Validation données invalides OK")
        else:
            self.log_issue('minor', 'Validation données invalides faible', 
                         f'Status: {result["status_code"]} (attendu 422)', '/api/entrepots')
        
        # Test avec ID inexistant
        print("\n🔍 Test ID inexistant")
        fake_id = str(uuid.uuid4())
        result = self.make_request('GET', f'/api/entrepots/{fake_id}', token=token, expected_status=404)
        if result['success'] or result['status_code'] == 404:
            print(f"✅ Gestion ID inexistant OK")
        else:
            self.log_issue('minor', 'Gestion ID inexistant faible', 
                         f'Status: {result["status_code"]} (attendu 404)', f'/api/entrepots/{fake_id}')
        
        # Test avec token expiré/invalide
        print("\n🎫 Test token invalide")
        fake_token = "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJpc3MiOiJmYWtlIiwiaWF0IjoxNjAwMDAwMDAwLCJleHAiOjE2MDAwMDAwMDAsIm5iZiI6MTYwMDAwMDAwMCwianRpIjoiZmFrZSIsInN1YiI6ImZha2UifQ.fake"
        result = self.make_request('GET', '/api/entrepots', token=fake_token, expected_status=401)
        if result['success'] or result['status_code'] == 401:
            print(f"✅ Gestion token invalide OK")
        else:
            self.log_issue('major', 'Sécurité token faible', 
                         f'Status: {result["status_code"]} (attendu 401)', '/api/entrepots')
            robustesse_success = False
        
        # Test limites de quantité
        print("\n📊 Test limites quantités")
        if 'outil' in self.test_data:
            outil_id = self.test_data['outil'].get('id')
            large_quantity = {
                'quantite_ajoutee': 999999,
                'notes': 'Test limite'
            }
            result = self.make_request('POST', f'/api/outils/{outil_id}/approvisionner', large_quantity, token=token)
            # Accepter soit succès soit erreur de validation
            if result['success'] or result['status_code'] in [400, 422]:
                print(f"✅ Gestion limites quantités OK")
            else:
                self.log_issue('minor', 'Gestion limites quantités faible', 
                             f'Status: {result["status_code"]}', f'/api/outils/{outil_id}/approvisionner')
        
        return robustesse_success

    def test_verification_donnees(self):
        """Test 9: Vérification des données"""
        print("\n" + "="*50)
        print("🔍 TEST 9: VERIFICATION DES DONNEES")
        print("="*50)
        
        if 'admin' not in self.tokens:
            self.log_issue('critical', 'Token admin manquant', 'Impossible de vérifier les données')
            return False
        
        token = self.tokens['admin']
        verification_success = True
        
        # Vérifier l'intégrité des relations entrepot-outil
        print("\n🔗 Vérification relations entrepot-outil")
        result = self.make_request('GET', '/api/outils', token=token)
        if result['success']:
            outils = result['data']
            outils_avec_entrepot = [o for o in outils if o.get('entrepot_id')]
            print(f"✅ {len(outils_avec_entrepot)}/{len(outils)} outils ont un entrepôt assigné")
            
            # Vérifier que les entrepôts existent
            entrepots_result = self.make_request('GET', '/api/entrepots', token=token)
            if entrepots_result['success']:
                entrepots_ids = [e.get('id') for e in entrepots_result['data']]
                orphaned_tools = [o for o in outils_avec_entrepot if o.get('entrepot_id') not in entrepots_ids]
                if orphaned_tools:
                    self.log_issue('major', 'Outils orphelins détectés', 
                                 f'{len(orphaned_tools)} outils référencent des entrepôts inexistants')
                    verification_success = False
                else:
                    print(f"✅ Toutes les relations entrepot-outil sont valides")
        
        # Vérifier les UUIDs
        print("\n🆔 Vérification format UUIDs")
        if 'outil' in self.test_data:
            outil_id = self.test_data['outil'].get('id')
            if outil_id:
                try:
                    uuid.UUID(outil_id)
                    print(f"✅ Format UUID valide: {outil_id}")
                except ValueError:
                    self.log_issue('minor', 'Format UUID invalide', 
                                 f'ID outil: {outil_id}')
        
        # Vérifier les calculs (stocks, disponibilités)
        print("\n🧮 Vérification calculs stocks")
        if 'outil' in self.test_data:
            outil_id = self.test_data['outil'].get('id')
            result = self.make_request('GET', f'/api/outils/{outil_id}', token=token)
            if result['success']:
                outil = result['data']
                stock = outil.get('quantite_stock', 0)
                disponible = outil.get('quantite_disponible', 0)
                
                if disponible <= stock:
                    print(f"✅ Cohérence stock/disponible: {stock}/{disponible}")
                else:
                    self.log_issue('major', 'Incohérence stock/disponible', 
                                 f'Disponible ({disponible}) > Stock ({stock})')
                    verification_success = False
        
        return verification_success

    def generate_report(self):
        """Générer le rapport final"""
        print("\n" + "="*80)
        print("📋 RAPPORT FINAL DES TESTS LARAVEL FACTURAPP")
        print("="*80)
        
        total_tests = self.tests_run
        success_rate = (self.tests_passed / total_tests * 100) if total_tests > 0 else 0
        
        print(f"\n📊 STATISTIQUES GLOBALES:")
        print(f"   • Tests exécutés: {total_tests}")
        print(f"   • Tests réussis: {self.tests_passed}")
        print(f"   • Tests échoués: {self.tests_failed}")
        print(f"   • Taux de réussite: {success_rate:.1f}%")
        
        print(f"\n🚨 ISSUES CRITIQUES ({len(self.critical_issues)}):")
        for issue in self.critical_issues:
            print(f"   • {issue['title']}")
            print(f"     └─ {issue['details']}")
            if issue['endpoint']:
                print(f"     └─ Endpoint: {issue['endpoint']}")
        
        print(f"\n⚠️ ISSUES MAJEURES ({len(self.major_issues)}):")
        for issue in self.major_issues:
            print(f"   • {issue['title']}")
            print(f"     └─ {issue['details']}")
            if issue['endpoint']:
                print(f"     └─ Endpoint: {issue['endpoint']}")
        
        print(f"\nℹ️ ISSUES MINEURES ({len(self.minor_issues)}):")
        for issue in self.minor_issues:
            print(f"   • {issue['title']}")
            print(f"     └─ {issue['details']}")
        
        # Évaluation globale
        print(f"\n🎯 ÉVALUATION GLOBALE:")
        if len(self.critical_issues) == 0 and len(self.major_issues) == 0:
            print("   ✅ EXCELLENT - Aucun problème critique ou majeur détecté")
        elif len(self.critical_issues) == 0 and len(self.major_issues) <= 2:
            print("   ✅ BON - Quelques problèmes majeurs à corriger")
        elif len(self.critical_issues) <= 2:
            print("   ⚠️ MOYEN - Problèmes critiques nécessitent une attention immédiate")
        else:
            print("   ❌ CRITIQUE - Nombreux problèmes critiques, système non prêt pour production")
        
        print(f"\n📅 Rapport généré le: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print("="*80)
        
        return {
            'total_tests': total_tests,
            'tests_passed': self.tests_passed,
            'tests_failed': self.tests_failed,
            'success_rate': success_rate,
            'critical_issues': len(self.critical_issues),
            'major_issues': len(self.major_issues),
            'minor_issues': len(self.minor_issues)
        }

    def run_all_tests(self):
        """Exécuter tous les tests"""
        print("🚀 DÉBUT DES TESTS COMPLETS LARAVEL FACTURAPP")
        print("="*80)
        
        test_results = {}
        
        # Test 1: API Health
        test_results['api_health'] = self.test_api_health()
        
        # Test 2: Authentification complète
        test_results['authentication'] = self.test_authentication_complete()
        
        # Test 3: CRUD Entrepôts
        test_results['entrepots_crud'] = self.test_entrepots_crud_complet()
        
        # Test 4: CRUD Outils
        test_results['outils_crud'] = self.test_outils_crud_complet()
        
        # Test 5: Affectations d'outils
        test_results['affectations'] = self.test_affectations_outils()
        
        # Test 6: Rapports et statistiques
        test_results['rapports'] = self.test_rapports_statistiques()
        
        # Test 7: Permissions et sécurité
        test_results['permissions'] = self.test_permissions_securite()
        
        # Test 8: Tests de robustesse
        test_results['robustesse'] = self.test_robustesse()
        
        # Test 9: Vérification des données
        test_results['verification_donnees'] = self.test_verification_donnees()
        
        # Générer le rapport final
        final_stats = self.generate_report()
        
        return {
            'test_results': test_results,
            'final_stats': final_stats,
            'critical_issues': self.critical_issues,
            'major_issues': self.major_issues,
            'minor_issues': self.minor_issues
        }

def main():
    """Fonction principale"""
    print("🔧 TESTS EXHAUSTIFS BACKEND LARAVEL FACTURAPP")
    print("Mission: Identifier TOUS les bugs après migration FastAPI/MongoDB → Laravel/PHP/MySQL")
    print("="*80)
    
    tester = LaravelFacturAppTester()
    results = tester.run_all_tests()
    
    # Afficher un résumé final pour le main agent
    print("\n" + "="*80)
    print("📋 RÉSUMÉ POUR LE MAIN AGENT")
    print("="*80)
    
    print(f"\n🎯 STATUT GLOBAL:")
    if results['final_stats']['critical_issues'] == 0 and results['final_stats']['major_issues'] == 0:
        print("   ✅ SYSTÈME OPÉRATIONNEL - Prêt pour utilisation")
    elif results['final_stats']['critical_issues'] == 0:
        print("   ⚠️ SYSTÈME PARTIELLEMENT FONCTIONNEL - Quelques corrections nécessaires")
    else:
        print("   ❌ SYSTÈME NON FONCTIONNEL - Corrections critiques requises")
    
    print(f"\n📊 STATISTIQUES:")
    print(f"   • Taux de réussite: {results['final_stats']['success_rate']:.1f}%")
    print(f"   • Issues critiques: {results['final_stats']['critical_issues']}")
    print(f"   • Issues majeures: {results['final_stats']['major_issues']}")
    
    print(f"\n🔧 ACTIONS RECOMMANDÉES:")
    if results['final_stats']['critical_issues'] > 0:
        print("   1. Corriger les erreurs 500 sur les endpoints protégés")
        print("   2. Vérifier la configuration JWT et l'authentification")
        print("   3. Déboguer les contrôleurs Laravel (EntrepotController, OutilController, etc.)")
        print("   4. Vérifier la configuration de la base de données MariaDB")
    elif results['final_stats']['major_issues'] > 0:
        print("   1. Corriger les permissions par rôle")
        print("   2. Améliorer la gestion des erreurs")
        print("   3. Tester les fonctionnalités avancées")
    else:
        print("   1. Effectuer des tests de charge")
        print("   2. Optimiser les performances")
        print("   3. Déployer en production")
    
    # Retourner le code de sortie approprié
    if results['final_stats']['critical_issues'] > 0:
        sys.exit(2)  # Erreurs critiques
    elif results['final_stats']['major_issues'] > 0:
        sys.exit(1)  # Erreurs majeures
    else:
        sys.exit(0)  # Succès

if __name__ == "__main__":
    main()