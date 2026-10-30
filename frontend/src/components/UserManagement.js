import React, { useState, useEffect } from 'react';
import { User, Settings, Check, Users, CheckCircle, Wrench, Mail, XCircle, AlertTriangle, Tag, Zap, Trash2, ShieldAlert, Calendar, Edit, Briefcase, BadgeDollarSign, RefreshCw, UserPlus } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useApp } from '../contexts/AppContext';
import axios from 'axios';
import DemandesMotDePasse from './DemandesMotDePasse';
import { messageErreur } from '../services/messageErreur';
import { useConfirm } from '../contexts/ConfirmContext';
import { MODULES_DROITS, aLeDroit, aLaGestion, aUneGestion, cleGestion, accesParRole, gestionParRole, droitsDifferentsDuRole } from '../constants/droits';

const UserManagement = () => {
 const confirmer = useConfirm();
 const { user, accessToken } = useAuth();
 // Liste partagée (ex. choix du technicien dans les missions)
 const { setUsers: setAppUsers } = useApp();
 const [users, setUsers] = useState([]);
 const [loading, setLoading] = useState(false);
 const [showModal, setShowModal] = useState(false);
 const [editingUser, setEditingUser] = useState(null);
 const [notification, setNotification] = useState(null);
 const [errorModal, setErrorModal] = useState({ show: false, title: '', message: '', type: 'error' });
 
 const [userForm, setUserForm] = useState({
 email: '',
 nom: '',
 prenom: '',
 password: '',
 role: 'utilisateur',
 permissions: {}
 });

 const API_URL = process.env.REACT_APP_BACKEND_URL || '';

 // Helper pour les requêtes authentifiées (compatible axios comme App.js)
 const apiCall = (method, url, data = null) => {
 const config = {
 method,
 url: `${API_URL}${url}`,
 headers: {}
 };

 if (accessToken) {
 config.headers.Authorization = `Bearer ${accessToken}`;
 }

 if (data && (method === 'POST' || method === 'PUT')) {
 config.data = data;
 config.headers['Content-Type'] = 'application/json';
 }

 console.log(<><User className="inline w-4 h-4 mr-1" /> User API Call:</>, method, url, 'Token présent:', !!accessToken);
 return axios(config);
 };

 const showNotification = (message, type = 'success') => {
 setNotification({ message, type });
 setTimeout(() => setNotification(null), 3000);
 };

 const showErrorModal = (title, message, type = 'error') => {
 setErrorModal({ show: true, title, message, type });
 };

 const closeErrorModal = () => {
 setErrorModal({ show: false, title: '', message: '', type: 'error' });
 };

 const loadUsers = async () => {
 setLoading(true);
 try {
 const response = await apiCall('GET', '/api/users');
 setUsers(response.data || []);
 setAppUsers(response.data || []);
 } catch (error) {
 console.error('Erreur chargement utilisateurs:', error);
 showNotification(messageErreur(error, 'Erreur lors du chargement des utilisateurs'), 'error');
 } finally {
 setLoading(false);
 }
 };

 useEffect(() => {
 if (user?.role === 'admin') {
 loadUsers();
 }
 }, [user]);

 const handleSubmit = async (e) => {
 e.preventDefault();
 
 try {
 if (editingUser) {
 // Modification
 const updateData = {
 nom: userForm.nom,
 prenom: userForm.prenom,
 role: userForm.role,
 permissions: droitsDifferentsDuRole(userForm.role, userForm.permissions)
 };
 
 await apiCall('PUT', `/api/users/${editingUser.id}`, updateData);
 showNotification('Utilisateur modifié avec succès !');
 } else {
 // Création
 await apiCall('POST', '/api/users', { ...userForm, permissions: droitsDifferentsDuRole(userForm.role, userForm.permissions) });
 showNotification('Utilisateur créé avec succès !');
 }
 
 loadUsers();
 resetForm();
 } catch (error) {
 console.error('Erreur sauvegarde utilisateur:', error);
 
 // Gestion spécifique pour les erreurs d'email existant
 if (error.response?.status === 400 && 
 error.response?.data?.detail && 
 error.response.data.detail.toLowerCase().includes('email')) {
 
 // Afficher un popup professionnel pour l'erreur d'email existant
 showErrorModal(
 <><Mail className="inline w-4 h-4 mr-1" /> Email déjà utilisé</>,
 `L'adresse email "${userForm.email}" est déjà associée à un compte existant. Veuillez utiliser une adresse email différente.`,
 'warning'
 );
 return;
 }
 
 // Autres erreurs - gestion générale améliorée
 let errorTitle = 'Erreur de sauvegarde';
 let errorMessage = 'Une erreur inattendue s\'est produite lors de la sauvegarde de l\'utilisateur.';
 
 if ([400, 422].includes(error.response?.status) && typeof error.response?.data?.detail === 'string' && error.response?.data?.detail) {
 errorTitle = 'Erreur de validation';
 errorMessage = error.response.data.detail;
 } else if (error.response?.status === 403) {
 errorTitle = 'Accès refusé';
 errorMessage = 'Vous n\'avez pas les permissions nécessaires pour effectuer cette action.';
 } else if (error.response?.status === 500) {
 errorTitle = 'Erreur serveur';
 errorMessage = 'Le serveur a rencontré une erreur. Veuillez réessayer plus tard.';
 } else if (error.response?.data?.message) {
 errorMessage = error.response.data.message;
 } else if (error.message) {
 errorMessage = error.message;
 }
 
 showErrorModal(errorTitle, errorMessage, 'error');
 }
 };

 const handleEdit = (userToEdit) => {
 setEditingUser(userToEdit);
 setUserForm({
 email: userToEdit.email,
 nom: userToEdit.nom,
 prenom: userToEdit.prenom,
 password: '',
 role: userToEdit.role,
 permissions: userToEdit.permissions || {}
 });
 setShowModal(true);
 };

 const handleDelete = async (userId) => {
 if (await confirmer({ titre: 'Supprimer cet utilisateur ?', message: 'Il ne pourra plus se connecter à l’application.' })) {
 try {
 await apiCall('DELETE', `/api/users/${userId}`);
 showNotification('Utilisateur supprimé avec succès !');
 loadUsers();
 } catch (error) {
 console.error('Erreur suppression utilisateur:', error);
 showNotification(
 'Erreur lors de la suppression',
 'error'
 );
 }
 }
 };

 // Cocher ou décocher un module pour cette personne ; une case qui revient à ce que donne le rôle n'est pas gardée
 const fixer = (permissions, cle, valeur, parRole) => {
 if (valeur === parRole) delete permissions[cle];
 else permissions[cle] = valeur;
 };

 // Case « Accès » : voir le menu. Sans accès, pas de gestion non plus.
 const basculerDroit = (module) => setUserForm(prev => {
 const nouveau = !aLeDroit(prev, module);
 const permissions = { ...prev.permissions };
 fixer(permissions, module, nouveau, accesParRole(prev.role, module));
 if (!nouveau) delete permissions[cleGestion(module)];
 return { ...prev, permissions };
 });

 // Case « Gestion » : enregistrer, modifier, encaisser… Cocher la gestion donne aussi l'accès.
 const basculerGestion = (module) => setUserForm(prev => {
 const nouveau = !aLaGestion(prev, module);
 const permissions = { ...prev.permissions };
 fixer(permissions, cleGestion(module), nouveau, gestionParRole(prev.role, module));
 if (nouveau && !aLeDroit(prev, module)) fixer(permissions, module, true, accesParRole(prev.role, module));
 return { ...prev, permissions };
 });

 const resetForm = () => {
 setUserForm({
 email: '',
 nom: '',
 prenom: '',
 password: '',
 role: 'utilisateur',
 permissions: {}
 });
 setEditingUser(null);
 setShowModal(false);
 };

 const getRoleBadge = (role) => {
 const labels = {
 admin: <><ShieldAlert className="inline w-4 h-4 mr-1" /> Admin</>,
 manager: <><Briefcase className="inline w-4 h-4 mr-1" /> Manager</>,
 comptable: <><BadgeDollarSign className="inline w-4 h-4 mr-1" /> Comptable</>,
 utilisateur: <><User className="inline w-4 h-4 mr-1" /> Utilisateur</>,
 technicien: <><Wrench className="inline w-4 h-4 mr-1" /> Technicien</>,
 support: <><Wrench className="inline w-4 h-4 mr-1" /> Support</>
 };

 return (
 <span className="px-3 py-1 text-xs font-semibold rounded-full bg-white border border-gray-300 text-gray-800">
 {labels[role] || labels.utilisateur}
 </span>
 );
 };

 const getRoleEmoji = (role) => {
 const emojis = {
 admin: <ShieldAlert className="inline w-4 h-4" />,
 manager: <Briefcase className="inline w-4 h-4" />,
 comptable: <BadgeDollarSign className="inline w-4 h-4" />,
 utilisateur: <User className="inline w-4 h-4" />,
 technicien: <Wrench className="inline w-4 h-4" />,
 support: <Settings className="inline w-4 h-4" />
 };
 return emojis[role] || <User className="inline w-4 h-4" />;
 };

 const getRoleAvatarBg = (role) => {
 return 'bg-white border-2 border-gray-300';
 };

 if (user?.role !== 'admin') {
 return (
 <div className="text-center py-8">
 <p className="text-red-600">Accès refusé. Seuls les administrateurs peuvent gérer les utilisateurs.</p>
 </div>
 );
 }

 return (
 <div className="space-y-4 sm:space-y-6">
 <div className="flex items-center justify-between gap-3">
 <div className="flex items-center gap-3 sm:gap-4 min-w-0">
 <div className="hidden sm:block bg-white border-2 border-gray-300 p-3 rounded-xl">
 <Users className="w-8 h-8 text-slate-800" />
 </div>
 <h2 className="titre-page">Gestion des utilisateurs</h2>
 </div>
 <button
 onClick={() => setShowModal(true)}
 className="shrink-0 bg-white border-2 border-gray-300 text-gray-800 px-3 py-2 sm:px-6 sm:py-3 rounded-xl font-semibold hover:border-gray-400 hover:shadow-md transition-all duration-300 flex items-center gap-2 whitespace-nowrap"
 >
 <UserPlus className="w-5 h-5" aria-hidden="true" />
 <span className="sm:hidden">Ajouter</span>
 <span className="hidden sm:inline">Nouvel utilisateur</span>
 </button>
 </div>

 {/* Notifications */}
 {notification && (
 <div className={`p-4 rounded-lg ${
 notification.type === 'success' ? 'bg-slate-100 text-slate-800' : 'bg-red-100 text-red-700'
 }`}>
 {notification.message}
 </div>
 )}

 <DemandesMotDePasse />

 {/* Liste des utilisateurs */}
 <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-slate-200 hover:shadow-xl transition-all duration-300">
 {loading ? (
 <div className="p-12 text-center">
 <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-gray-400 mx-auto mb-4"></div>
 <div className="text-gray-500 text-lg">Chargement...</div>
 </div>
 ) : users.length === 0 ? (
 <div className="p-12 text-center">
 <div className="text-gray-400 text-6xl mb-4"><User className="w-5 h-5" /></div>
 <div className="text-gray-500 text-lg">Aucun utilisateur trouvé. Créez votre premier utilisateur !</div>
 </div>
 ) : (
 <>
 {/* Téléphone : une fiche compacte par utilisateur */}
 <ul className="sm:hidden divide-y divide-gray-200">
 {users.map((userItem) => (
 <li key={userItem.id} className="p-3">
 <div className="flex items-center gap-3">
 <div className={`h-10 w-10 shrink-0 rounded-full flex items-center justify-center ${getRoleAvatarBg(userItem.role)} overflow-hidden text-gray-700 font-bold`}>
 {userItem.avatar_url ? (<img src={`${userItem.avatar_url}`} alt="Avatar" className="w-full h-full object-cover" />) : (getRoleEmoji(userItem.role))}
 </div>
 <div className="min-w-0 flex-1">
 <p className="font-semibold text-gray-900 truncate">{userItem.prenom} {userItem.nom}</p>
 <p className="text-sm text-gray-600 truncate">{userItem.email}</p>
 </div>
 </div>
 <div className="mt-2 flex flex-wrap items-center gap-2">
 {getRoleBadge(userItem.role)}
 <span className="px-3 py-1 text-xs font-semibold rounded-full bg-white border border-gray-300 text-gray-800">
 {userItem.is_active ? <><CheckCircle className="inline w-4 h-4 mr-1" /> Actif</> : <><XCircle className="inline w-4 h-4 mr-1" /> Inactif</>}
 </span>
 {userItem.role !== 'admin' && Object.keys(droitsDifferentsDuRole(userItem.role, userItem.permissions)).length > 0 && (
 <span className="text-xs text-amber-700">Droits personnalisés</span>
 )}
 </div>
 <div className="mt-2 flex items-center justify-between gap-2">
 <span className="text-xs text-gray-500">
 Connexion : {userItem.derniere_connexion ? new Date(userItem.derniere_connexion).toLocaleDateString('fr-FR') : 'jamais'}
 </span>
 <div className="flex gap-2">
 <button
 onClick={() => handleEdit(userItem)}
 className="bg-white border border-gray-300 text-gray-800 px-3 py-1.5 rounded-lg font-semibold hover:border-gray-400 text-xs"
 >
 Modifier
 </button>
 {userItem.id !== user.id && (
 <button
 onClick={() => handleDelete(userItem.id)}
 className="bg-white border border-gray-300 text-gray-800 px-3 py-1.5 rounded-lg font-semibold hover:border-gray-400 text-xs"
 >
 Supprimer
 </button>
 )}
 </div>
 </div>
 </li>
 ))}
 </ul>

 <div className="hidden sm:block overflow-x-auto">
 <table className="tableau-fiches w-full">
 <thead className="bg-gray-50 ">
 <tr>
 <th className="px-6 py-4 text-left text-sm font-bold text-gray-700 uppercase tracking-wider"><User className="inline w-4 h-4 mr-1" /> Utilisateur</th>
 <th className="px-6 py-4 text-left text-sm font-bold text-gray-700 uppercase tracking-wider"><Mail className="inline w-4 h-4 mr-1" /> Email</th>
 <th className="px-6 py-4 text-left text-sm font-bold text-gray-700 uppercase tracking-wider"><Tag className="inline w-4 h-4 mr-1" /> Rôle</th>
 <th className="px-6 py-4 text-left text-sm font-bold text-gray-700 uppercase tracking-wider"><RefreshCw className="inline w-4 h-4 mr-1" /> Statut</th>
 <th className="px-6 py-4 text-left text-sm font-bold text-gray-700 uppercase tracking-wider"><Calendar className="inline w-4 h-4 mr-1" /> Dernière connexion</th>
 <th className="px-6 py-4 text-left text-sm font-bold text-gray-700 uppercase tracking-wider"><Zap className="inline w-4 h-4 mr-1" /> Actions</th>
 </tr>
 </thead>
 <tbody className="bg-white divide-y divide-gray-200 ">
 {users.map((userItem) => (
 <tr key={userItem.id} className="hover:bg-gray-50 transition-all duration-300">
 <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 ">
 <div className="flex items-center space-x-3">
 <div className={`h-10 w-10 rounded-full flex items-center justify-center ${getRoleAvatarBg(userItem.role)} overflow-hidden text-gray-700 font-bold`}>
 {userItem.avatar_url ? (<img src={`${userItem.avatar_url}`} alt="Avatar" className="w-full h-full object-cover" />) : (getRoleEmoji(userItem.role))}
 </div>
 <span>{userItem.prenom} {userItem.nom}</span>
 </div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap text-gray-600 ">
 {userItem.email}
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 {getRoleBadge(userItem.role)}
 {userItem.role !== 'admin' && Object.keys(droitsDifferentsDuRole(userItem.role, userItem.permissions)).length > 0 && (
 <span className="block mt-1 text-xs text-amber-700">Droits personnalisés</span>
 )}
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <span className="px-3 py-1 text-xs font-semibold rounded-full bg-white border border-gray-300 text-gray-800">
 {userItem.is_active ? <><CheckCircle className="inline w-4 h-4 mr-1" /> Actif</> : <><XCircle className="inline w-4 h-4 mr-1" /> Inactif</>}
 </span>
 </td>
 <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 ">
 {userItem.derniere_connexion 
 ? new Date(userItem.derniere_connexion).toLocaleDateString('fr-FR')
 : 'Jamais'
 }
 </td>
 <td className="px-6 py-4 whitespace-nowrap text-sm space-x-3">
 <button
 onClick={() => handleEdit(userItem)}
 className="bg-white border border-gray-300 text-gray-800 px-3 py-1 rounded-lg font-semibold hover:border-gray-400 hover:shadow-md transition-all duration-300 text-xs"
 >
 Modifier
 </button>
 {userItem.id !== user.id && (
 <button
 onClick={() => handleDelete(userItem.id)}
 className="bg-white border border-gray-300 text-gray-800 px-3 py-1 rounded-lg font-semibold hover:border-gray-400 hover:shadow-md transition-all duration-300 text-xs"
 >
 Supprimer
 </button>
 )}
 </td>
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 </>
 )}
 </div>

 {/* Modal de création/modification */}
 {showModal && (
 <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
 <div className="bg-white rounded-lg p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
 <h3 className="text-lg font-medium mb-4">
 {editingUser ? 'Modifier l\'utilisateur' : 'Nouvel utilisateur'}
 </h3>
 
 <form onSubmit={handleSubmit} className="space-y-4">
 <div>
 <label className="block text-sm font-medium text-gray-700 mb-1">
 Email *
 </label>
 <input
 type="email"
 required
 value={userForm.email}
 onChange={(e) => setUserForm(prev => ({...prev, email: e.target.value}))}
 disabled={editingUser} // L'email ne peut pas être modifié
 className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 disabled:bg-gray-100"
 />
 </div>

 <div className="grid grid-cols-2 gap-4">
 <div>
 <label className="block text-sm font-medium text-gray-700 mb-1">
 Prénom *
 </label>
 <input
 type="text"
 required
 value={userForm.prenom}
 onChange={(e) => setUserForm(prev => ({...prev, prenom: e.target.value}))}
 className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
 />
 </div>
 <div>
 <label className="block text-sm font-medium text-gray-700 mb-1">
 Nom *
 </label>
 <input
 type="text"
 required
 value={userForm.nom}
 onChange={(e) => setUserForm(prev => ({...prev, nom: e.target.value}))}
 className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
 />
 </div>
 </div>

 {!editingUser && (
 <div>
 <label className="block text-sm font-medium text-gray-700 mb-1">
 Mot de passe *
 </label>
 <input
 type="password"
 required
 value={userForm.password}
 onChange={(e) => setUserForm(prev => ({...prev, password: e.target.value}))}
 className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
 />
 </div>
 )}

 <div>
 <label className="block text-sm font-medium text-gray-700 mb-1">
 Rôle *
 </label>
 <select
 value={userForm.role}
 onChange={(e) => setUserForm(prev => ({...prev, role: e.target.value, permissions: droitsDifferentsDuRole(e.target.value, prev.permissions)}))}
 className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
 >
 <option value="utilisateur"><User className="inline w-4 h-4 mr-1" /> Utilisateur</option>
 <option value="comptable"><BadgeDollarSign className="inline w-4 h-4 mr-1" /> Comptable</option>
 <option value="manager"><Briefcase className="inline w-4 h-4 mr-1" /> Manager</option>
 <option value="technicien"><Wrench className="inline w-4 h-4 mr-1" /> Technicien</option>
 <option value="admin"><ShieldAlert className="inline w-4 h-4 mr-1" /> Admin</option>
 </select>
 </div>

 <div>
 <p className="block text-sm font-medium text-gray-700 mb-1">Droits d'accès</p>
 {userForm.role === 'admin' ? (
 <p className="text-sm text-gray-500">L'admin a accès à tout.</p>
 ) : (
 <>
 <p className="text-xs text-gray-500 mb-2">
 Cochés selon le rôle. « Accès » : la personne voit le menu. « Gestion » : elle peut enregistrer, modifier, encaisser.
 Cochez ou décochez pour cette personne seulement.
 </p>
 <div className="border border-gray-200 rounded-lg overflow-hidden">
 <div className="grid grid-cols-[1fr_auto_auto] items-center gap-x-4 px-3 py-2 bg-gray-50 text-xs font-medium text-gray-500 uppercase tracking-wide">
 <span>Module</span><span className="w-16 text-center">Accès</span><span className="w-16 text-center">Gestion</span>
 </div>
 {MODULES_DROITS.map(module => {
 const personnalise = Object.prototype.hasOwnProperty.call(droitsDifferentsDuRole(userForm.role, userForm.permissions), module.id)
 || Object.prototype.hasOwnProperty.call(droitsDifferentsDuRole(userForm.role, userForm.permissions), cleGestion(module.id));
 return (
 <div key={module.id} className="grid grid-cols-[1fr_auto_auto] items-center gap-x-4 px-3 py-2 border-t border-gray-100 text-sm text-gray-700">
 <span className="min-w-0">
 {module.libelle}
 {personnalise && <span className="ml-1 text-xs text-amber-700">(personnalisé)</span>}
 </span>
 <span className="w-16 flex justify-center">
 <input
 type="checkbox"
 aria-label={`Accès : ${module.libelle}`}
 checked={aLeDroit(userForm, module.id)}
 onChange={() => basculerDroit(module.id)}
 className="h-4 w-4 rounded border-gray-300 text-slate-800 focus:ring-slate-500"
 />
 </span>
 <span className="w-16 flex justify-center">
 {aUneGestion(module.id) ? (
 <input
 type="checkbox"
 aria-label={`Gestion : ${module.libelle}`}
 checked={aLaGestion(userForm, module.id)}
 onChange={() => basculerGestion(module.id)}
 className="h-4 w-4 rounded border-gray-300 text-slate-800 focus:ring-slate-500"
 />
 ) : <span className="text-xs text-gray-400">—</span>}
 </span>
 </div>
 );
 })}
 </div>
 </>
 )}
 </div>

 <div className="flex justify-end space-x-3 pt-4">
 <button
 type="button"
 onClick={resetForm}
 className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300"
 >
 Annuler
 </button>
 <button
 type="submit"
 className="px-4 py-2 bg-white border-2 border-gray-300 text-gray-800 rounded-lg hover:border-gray-400 hover:shadow-md"
 >
 {editingUser ? 'Modifier' : 'Créer'}
 </button>
 </div>
 </form>
 </div>
 </div>
 )}

 {/* Modal d'erreur professionnel */}
 {errorModal.show && (
 <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
 <div className="bg-white rounded-xl shadow-2xl max-w-md w-full mx-4 overflow-hidden">
 {/* Header du modal */}
 <div className={`px-6 py-4 ${
 errorModal.type === 'warning' 
 ? ' bg-slate-500 ' 
 : ' bg-red-500 '
 }`}>
 <div className="flex items-center space-x-3 text-white">
 <span className="text-2xl">
 {errorModal.type === 'warning' ? <AlertTriangle className="inline w-4 h-4" /> : <XCircle className="inline w-4 h-4" />}
 </span>
 <h3 className="text-lg font-bold">
 {errorModal.title}
 </h3>
 </div>
 </div>

 {/* Contenu du modal */}
 <div className="px-6 py-6">
 <p className="text-gray-700 leading-relaxed">
 {errorModal.message}
 </p>
 </div>

 {/* Actions */}
 <div className="px-6 py-4 bg-gray-50 flex justify-end">
 <button
 onClick={closeErrorModal}
 className={`px-6 py-2 rounded-lg font-semibold transition-all duration-300 transform hover:scale-105 shadow-md ${
 errorModal.type === 'warning'
 ? ' bg-slate-500 hover:bg-slate-900 text-white'
 : ' bg-red-500 hover:bg-red-600 text-white'
 }`}
 >
 Compris
 </button>
 </div>
 </div>
 </div>
 )}
 </div>
 );
};

export default UserManagement;
