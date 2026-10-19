import React, { useState, useEffect } from 'react';
import { BookOpen, User, Settings as SettingsIcon, Package, Database, Rocket, Save, Check, Users, Wrench, FolderOpen, Eye, Clipboard, Image, EyeOff, AlertTriangle, Building2, ShieldAlert, Lock, ShieldCheck, Edit, Briefcase, Landmark, BarChart3, Headphones, Languages, Camera } from 'lucide-react';
import axios from 'axios';
import UsersSection from './sections/UsersSection';
import TauxChangeParametres from './TauxChangeParametres';
import { getAccessToken } from '../services/authStorage';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

// Libellé et icône de chaque rôle (les droits se cochent par personne dans Utilisateurs & Sessions)
const ROLES_CONFIG = {
 admin: {
 label: 'Administrateur',
 icon: <ShieldAlert className="inline w-4 h-4" />,
 color: 'bg-red-100 text-red-800 ',
 description: 'Accès complet à toutes les fonctionnalités'
 },
 manager: {
 label: 'Manager',
 icon: <Briefcase className="inline w-4 h-4" />,
 color: 'bg-slate-100 text-slate-900 ',
 description: 'Gestion des opérations quotidiennes'
 },
 comptable: {
 label: 'Comptable',
 icon: <BarChart3 className="inline w-4 h-4" />,
 color: 'bg-slate-100 text-slate-900 ',
 description: 'Gestion financière et comptabilité'
 },
 technicien: {
 label: 'Technicien',
 icon: <Wrench className="inline w-4 h-4" />,
 color: 'bg-slate-100 text-slate-900 ',
 description: 'Exécution des missions terrain'
 },
 support: {
 label: 'Support',
 icon: <Headphones className="inline w-4 h-4" />,
 color: 'bg-slate-100 text-slate-900 ',
 description: 'Support client et assistance'
 },
 utilisateur: {
 label: 'Utilisateur',
 icon: <User className="inline w-4 h-4" />,
 color: 'bg-gray-100 text-gray-800 ',
 description: 'Accès limité en lecture seule'
 }
};

const Settings = () => {
 const { actualiserProfil } = useAuth();
 const { language, changeLanguage, availableLanguages } = useLanguage();
 const [settings, setSettings] = useState(null);
 const [loading, setLoading] = useState(true);
 const [saving, setSaving] = useState(false);
 const [message, setMessage] = useState('');
 const [uploadingLogo, setUploadingLogo] = useState(false);
 const [uploadingAvatar, setUploadingAvatar] = useState(false);
 const [activeTab, setActiveTab] = useState('profil');

 // États pour le profil utilisateur
 const [profile, setProfile] = useState({
 nom: '',
 prenom: '',
 email: '',
 telephone: '',
 avatar_url: ''
 });
 const [savingProfile, setSavingProfile] = useState(false);
 const [currentUserRole, setCurrentUserRole] = useState('utilisateur');

 // États pour le changement de mot de passe
 const [passwordForm, setPasswordForm] = useState({
 currentPassword: '',
 newPassword: '',
 confirmPassword: ''
 });
 const [changingPassword, setChangingPassword] = useState(false);
 const [showPasswords, setShowPasswords] = useState({
 current: false,
 new: false,
 confirm: false
 });

 // États pour l'export

 useEffect(() => {
 fetchSettings();
 fetchProfile();
 }, []);

 const fetchSettings = async () => {
 try {
 const token = getAccessToken();
 const response = await axios.get(`${API_URL}/api/settings`, {
 headers: { Authorization: `Bearer ${token}` }
 });
 setSettings(response.data);
 setLoading(false);
 } catch (error) {
 console.error('Erreur lors du chargement des paramètres:', error);
 setMessage('Erreur lors du chargement des paramètres');
 setLoading(false);
 }
 };

 const fetchProfile = async () => {
 try {
 const token = getAccessToken();
 const response = await axios.get(`${API_URL}/api/auth/me`, {
 headers: { Authorization: `Bearer ${token}` }
 });
 setProfile({
 nom: response.data.nom || '',
 prenom: response.data.prenom || '',
 email: response.data.email || '',
 telephone: response.data.telephone || ''
 });
 setCurrentUserRole(response.data.role || 'utilisateur');
 } catch (error) {
 console.error('Erreur lors du chargement du profil:', error);
 }
 };

 const handleChange = (e) => {
 const { name, value } = e.target;
 setSettings({ ...settings, [name]: value });
 };

 const handleProfileChange = (e) => {
 const { name, value } = e.target;
 setProfile({ ...profile, [name]: value });
 };

 const handlePasswordChange = (e) => {
 const { name, value } = e.target;
 setPasswordForm({ ...passwordForm, [name]: value });
 };

 
 const handleAvatarUpload = async (e) => {
 const file = e.target.files[0];
 if (!file) return;

 setUploadingAvatar(true);
 const formData = new FormData();
 formData.append('file', file);

 try {
 const token = getAccessToken();
 const response = await axios.post(`${API_URL}/api/auth/upload-avatar`, formData, {
 headers: {
 Authorization: `Bearer ${token}`,
 'Content-Type': 'multipart/form-data'
 }
 });
 setProfile({ ...profile, avatar_url: response.data.avatar_url });
 setMessage('Avatar uploadé avec succès !');
 setTimeout(() => setMessage(''), 3000);
 
 // Update local storage if needed
 const userStore = localStorage.getItem('user') ? localStorage : sessionStorage;
 const userStr = userStore.getItem('user');
 if (userStr) {
 try {
 const userObj = JSON.parse(userStr);
 userObj.avatar_url = response.data.avatar_url;
 userStore.setItem('user', JSON.stringify(userObj));
 // Also dispatch a custom event to update AppContext if needed
 window.dispatchEvent(new Event('avatarUpdated'));
 } catch(e) {}
 }
 } catch (error) {
 console.error('Erreur lors de l\'upload de l\'avatar:', error);
 setMessage('Erreur lors de l\'upload de l\'avatar');
 } finally {
 setUploadingAvatar(false);
 }
 };

const handleLogoUpload = async (e) => {
 const file = e.target.files[0];
 if (!file) return;

 setUploadingLogo(true);
 const formData = new FormData();
 formData.append('file', file);

 try {
 const token = getAccessToken();
 const response = await axios.post(`${API_URL}/api/settings/upload-logo`, formData, {
 headers: {
 Authorization: `Bearer ${token}`,
 'Content-Type': 'multipart/form-data'
 }
 });
 setSettings({ ...settings, logo_url: response.data.logo_url });
 setMessage('Logo uploadé avec succès !');
 setTimeout(() => setMessage(''), 3000);
 } catch (error) {
 console.error('Erreur lors de l\'upload du logo:', error);
 setMessage('Erreur lors de l\'upload du logo');
 } finally {
 setUploadingLogo(false);
 }
 };

 const handleSave = async () => {
 setSaving(true);
 try {
 const token = getAccessToken();
 await axios.put(`${API_URL}/api/settings`, settings, {
 headers: { Authorization: `Bearer ${token}` }
 });
 setMessage('Paramètres sauvegardés avec succès !');
 setTimeout(() => setMessage(''), 3000);
 } catch (error) {
 console.error('Erreur lors de la sauvegarde:', error);
 setMessage('Erreur lors de la sauvegarde des paramètres');
 } finally {
 setSaving(false);
 }
 };

 const handleSaveProfile = async () => {
 setSavingProfile(true);
 try {
 const token = getAccessToken();
 await axios.put(`${API_URL}/api/auth/profile`, profile, {
 headers: { Authorization: `Bearer ${token}` }
 });
 actualiserProfil(profile);
 setMessage('Profil mis à jour avec succès !');
 setTimeout(() => setMessage(''), 3000);
 } catch (error) {
 console.error('Erreur lors de la mise à jour du profil:', error);
 setMessage(error.response?.data?.detail || 'Erreur lors de la mise à jour du profil');
 } finally {
 setSavingProfile(false);
 }
 };

 const handleChangePassword = async () => {
 if (passwordForm.newPassword !== passwordForm.confirmPassword) {
 setMessage('Les mots de passe ne correspondent pas');
 return;
 }
 if (passwordForm.newPassword.length < 6) {
 setMessage('Le nouveau mot de passe doit contenir au moins 6 caractères');
 return;
 }

 setChangingPassword(true);
 try {
 const token = getAccessToken();
 await axios.put(`${API_URL}/api/auth/change-password`, {
 current_password: passwordForm.currentPassword,
 new_password: passwordForm.newPassword
 }, {
 headers: { Authorization: `Bearer ${token}` }
 });
 setMessage('Mot de passe modifié avec succès !');
 setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
 setTimeout(() => setMessage(''), 3000);
 } catch (error) {
 console.error('Erreur lors du changement de mot de passe:', error);
 setMessage(error.response?.data?.detail || 'Erreur lors du changement de mot de passe');
 } finally {
 setChangingPassword(false);
 }
 };

  if (loading) {
 return (
 <div className="flex justify-center items-center h-64">
 <div className="text-lg">Chargement...</div>
 </div>
 );
 }

 return (
 <div className="max-w-6xl mx-auto p-6">
 <div className="mb-6">
 <h1 className="titre-page"><SettingsIcon className="inline w-4 h-4 mr-1" /> Paramètres</h1>
 <p className="text-gray-600 mt-2">Gérez votre profil, la sécurité et les paramètres de l'entreprise</p>
 </div>

 {message && (
 <div className={`p-4 mb-6 rounded-lg ${message.includes('Erreur') || message.includes('correspondent pas') || message.includes('au moins') ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-800'}`}>
 {message}
 </div>
 )}

 {/* Onglets */}
 <div className="flex gap-4 overflow-x-auto whitespace-nowrap border-b border-gray-200 mb-6">
 <button
 onClick={() => setActiveTab('profil')}
 className={`pb-4 px-4 font-medium text-sm transition-colors ${
 activeTab === 'profil'
 ? 'border-b-2 border-slate-900 text-slate-900 '
 : 'text-gray-500 hover:text-gray-700 '
 }`}
 >
 Mon Profil
 </button>
 <button
 onClick={() => setActiveTab('securite')}
 className={`pb-4 px-4 font-medium text-sm transition-colors ${
 activeTab === 'securite'
 ? 'border-b-2 border-slate-900 text-slate-900 '
 : 'text-gray-500 hover:text-gray-700 '
 }`}
 >
 Sécurité
 </button>
 {currentUserRole === 'admin' && (
 <>
 <button
 onClick={() => setActiveTab('entreprise')}
 className={`pb-4 px-4 font-medium text-sm transition-colors ${
 activeTab === 'entreprise'
 ? 'border-b-2 border-slate-900 text-slate-900 '
 : 'text-gray-500 hover:text-gray-700 '
 }`}
 >
 Entreprise
 </button>
 <button
 onClick={() => setActiveTab('taux')}
 className={`pb-4 px-4 font-medium text-sm transition-colors ${
 activeTab === 'taux'
 ? 'border-b-2 border-slate-900 text-slate-900 '
 : 'text-gray-500 hover:text-gray-700 '
 }`}
 >
 Taux de change
 </button>
          <button
            onClick={() => setActiveTab('utilisateurs')}
            className={`pb-4 px-4 font-medium text-sm transition-colors ${
              activeTab === 'utilisateurs'
                ? 'border-b-2 border-slate-900 text-slate-900 '
                : 'text-gray-500 hover:text-gray-700 '
            }`}
          >
            Utilisateurs & Sessions
          </button>
 </>
 )}
 </div>

 {/* Onglet Profil */}
 {activeTab === 'profil' && (
 <div className="space-y-6">
 <div className="bg-white rounded-lg shadow p-4 sm:p-6">
 <h2 className="text-lg font-semibold text-gray-900 mb-4"><User className="inline w-4 h-4 mr-1" /> Informations personnelles</h2>
 <div className="flex items-center gap-4 sm:gap-6 mb-6">
 {profile?.avatar_url ? (
 <div className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 border-2 border-gray-300 rounded-full flex items-center justify-center overflow-hidden bg-gray-100">
 <img src={`${API_URL}${profile.avatar_url}`} alt="Avatar" className="w-full h-full object-cover" />
 </div>
 ) : (
 <div className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 border-2 border-gray-300 rounded-full flex items-center justify-center overflow-hidden bg-gray-100 text-gray-500">
 <User className="w-12 h-12" />
 </div>
 )}
 <div>
 <label className="btn-action cursor-pointer">
 <Camera size={16} aria-hidden="true" /> {uploadingAvatar ? 'Envoi en cours…' : 'Changer la photo'}
 <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" disabled={uploadingAvatar} />
 </label>
 <p className="text-xs text-gray-600 mt-2">JPG, PNG (max 2MB)</p>
 </div>
 </div>
 <div className="mb-4">
 <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${ROLES_CONFIG[currentUserRole]?.color || 'bg-gray-100 text-gray-800'}`}>
 {ROLES_CONFIG[currentUserRole]?.icon} {ROLES_CONFIG[currentUserRole]?.label || currentUserRole}
 </span>
 </div>
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 <div>
 <label className="block text-sm font-medium text-gray-700 mb-2">Prénom</label>
 <input
 type="text"
 name="prenom"
 value={profile.prenom}
 onChange={handleProfileChange}
 className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-900"
 />
 </div>
 <div>
 <label className="block text-sm font-medium text-gray-700 mb-2">Nom</label>
 <input
 type="text"
 name="nom"
 value={profile.nom}
 onChange={handleProfileChange}
 className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-900"
 />
 </div>
 <div>
 <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
 <input
 type="email"
 name="email"
 value={profile.email}
 onChange={handleProfileChange}
 className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-900"
 />
 </div>
 <div>
 <label className="block text-sm font-medium text-gray-700 mb-2">Téléphone</label>
 <input
 type="text"
 name="telephone"
 value={profile.telephone}
 onChange={handleProfileChange}
 className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-900"
 />
 </div>
 </div>
 <div className="mt-6 flex sm:justify-end">
 <button
 onClick={handleSaveProfile}
 disabled={savingProfile}
 className="btn-principal"
 >
 {savingProfile ? 'Sauvegarde...' : <><Save size={16} aria-hidden="true" /> Sauvegarder le profil</>}
 </button>
 </div>
 </div>

 {/* Langue de l'application (enregistrée sur cet appareil) */}
 <div className="bg-white rounded-lg shadow p-4 sm:p-6">
 <h2 className="text-lg font-semibold text-gray-900 mb-1"><Languages className="inline w-4 h-4 mr-1" /> Langue</h2>
 <p className="text-sm text-gray-500 mb-4">Langue de l'application sur cet appareil.</p>
 <div className="grid grid-cols-2 gap-3 sm:max-w-sm">
 {availableLanguages.map((lang) => (
 <button
 key={lang.code}
 onClick={() => changeLanguage(lang.code)}
 className={`flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition ${
 language === lang.code ? 'border-slate-900 bg-slate-900 text-white' : 'border-gray-300 bg-white text-gray-800 hover:bg-gray-50'
 }`}
 aria-pressed={language === lang.code}
 >
 <span aria-hidden="true">{lang.flag}</span> {lang.name}
 </button>
 ))}
 </div>
 </div>
 </div>
 )}

 {/* Onglet Sécurité */}
 {activeTab === 'securite' && (
 <div className="space-y-6">
 <div className="bg-white rounded-lg shadow p-4 sm:p-6">
 <h2 className="text-lg font-semibold text-gray-900 mb-4"><Lock className="inline w-4 h-4 mr-1" /> Changer le mot de passe</h2>
 <div className="max-w-md space-y-4">
 <div>
 <label className="block text-sm font-medium text-gray-700 mb-2">Mot de passe actuel</label>
 <div className="relative">
 <input
 type={showPasswords.current ? 'text' : 'password'}
 name="currentPassword"
 value={passwordForm.currentPassword}
 onChange={handlePasswordChange}
 className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-900 pr-10"
 />
 <button
 type="button"
 onClick={() => setShowPasswords({...showPasswords, current: !showPasswords.current})}
 className="absolute right-3 top-2.5 text-gray-500 hover:text-gray-700"
 >
 {showPasswords.current ? <EyeOff className="inline w-4 h-4" /> : <Eye className="inline w-4 h-4" />}
 </button>
 </div>
 </div>
 <div>
 <label className="block text-sm font-medium text-gray-700 mb-2">Nouveau mot de passe</label>
 <div className="relative">
 <input
 type={showPasswords.new ? 'text' : 'password'}
 name="newPassword"
 value={passwordForm.newPassword}
 onChange={handlePasswordChange}
 className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-900 pr-10"
 />
 <button
 type="button"
 onClick={() => setShowPasswords({...showPasswords, new: !showPasswords.new})}
 className="absolute right-3 top-2.5 text-gray-500 hover:text-gray-700"
 >
 {showPasswords.new ? <EyeOff className="inline w-4 h-4" /> : <Eye className="inline w-4 h-4" />}
 </button>
 </div>
 <p className="text-xs text-gray-500 mt-1">Minimum 6 caractères</p>
 </div>
 <div>
 <label className="block text-sm font-medium text-gray-700 mb-2">Confirmer le nouveau mot de passe</label>
 <div className="relative">
 <input
 type={showPasswords.confirm ? 'text' : 'password'}
 name="confirmPassword"
 value={passwordForm.confirmPassword}
 onChange={handlePasswordChange}
 className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-900 pr-10"
 />
 <button
 type="button"
 onClick={() => setShowPasswords({...showPasswords, confirm: !showPasswords.confirm})}
 className="absolute right-3 top-2.5 text-gray-500 hover:text-gray-700"
 >
 {showPasswords.confirm ? <EyeOff className="inline w-4 h-4" /> : <Eye className="inline w-4 h-4" />}
 </button>
 </div>
 </div>
 <div className="pt-4">
 <button
 onClick={handleChangePassword}
 disabled={changingPassword || !passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword}
 className="btn-principal"
 >
 {changingPassword ? 'Modification...' : <><Lock size={16} aria-hidden="true" /> Changer le mot de passe</>}
 </button>
 </div>
 </div>
 </div>
 </div>
 )}

      {/* Onglet Utilisateurs & Sessions */}
      {activeTab === 'taux' && currentUserRole === 'admin' && <TauxChangeParametres />}

      {activeTab === 'utilisateurs' && currentUserRole === 'admin' && (
        <UsersSection />
      )}

      {/* Onglet Entreprise */}
 {activeTab === 'entreprise' && currentUserRole === 'admin' && (
 <div className="space-y-6">
 {/* Logo */}
 <div className="bg-white rounded-lg shadow p-4 sm:p-6">
 <h2 className="text-lg font-semibold text-gray-900 mb-4"><Image className="inline w-4 h-4 mr-1" /> Logo de l'entreprise</h2>
 <div className="flex items-center gap-6">
 {settings?.logo_url && (
 <div className="w-32 h-32 border-2 border-gray-300 rounded-lg flex items-center justify-center overflow-hidden">
 <img src={`${API_URL}${settings.logo_url}`} alt="Logo" className="max-w-full max-h-full object-contain" />
 </div>
 )}
 <div>
 <label className="btn-action cursor-pointer">
 {uploadingLogo ? 'Upload en cours...' : 'Choisir un logo'}
 <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" disabled={uploadingLogo} />
 </label>
 <p className="text-sm text-gray-600 mt-2">Formats acceptés : JPG, PNG, SVG (max 2MB)</p>
 </div>
 </div>
 </div>

 {/* Informations générales */}
 <div className="bg-white rounded-lg shadow p-4 sm:p-6">
 <h2 className="text-lg font-semibold text-gray-900 mb-4"><Clipboard className="inline w-4 h-4 mr-1" /> Informations générales</h2>
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 <div>
 <label className="block text-sm font-medium text-gray-700 mb-2">Nom de l'entreprise</label>
 <input type="text" name="nom_entreprise" value={settings?.nom_entreprise || ''} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg " />
 </div>
 <div>
 <label className="block text-sm font-medium text-gray-700 mb-2">Site web</label>
 <input type="text" name="website" value={settings?.website || ''} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg " />
 </div>
 <div>
 <label className="block text-sm font-medium text-gray-700 mb-2">Email principal</label>
 <input type="email" name="email" value={settings?.email || ''} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg " />
 </div>
 <div>
 <label className="block text-sm font-medium text-gray-700 mb-2">Téléphone 1</label>
 <input type="text" name="telephone1" value={settings?.telephone1 || ''} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg " />
 </div>
 <div>
 <label className="block text-sm font-medium text-gray-700 mb-2">Téléphone 2</label>
 <input type="text" name="telephone2" value={settings?.telephone2 || ''} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg " />
 </div>
 <div className="md:col-span-2">
 <label className="block text-sm font-medium text-gray-700 mb-2">Adresse complète</label>
 <textarea name="adresse" value={settings?.adresse || ''} onChange={handleChange} rows="2" className="w-full px-4 py-2 border border-gray-300 rounded-lg " />
 </div>
 </div>
 </div>

 {/* Coordonnées bancaires */}
 <div className="bg-white rounded-lg shadow p-4 sm:p-6">
 <h2 className="text-lg font-semibold text-gray-900 mb-4"><Landmark className="inline w-4 h-4 mr-1" /> Coordonnées bancaires</h2>
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 <div>
 <label className="block text-sm font-medium text-gray-700 mb-2">SWIFT/BIC</label>
 <input type="text" name="swift_bic" value={settings?.swift_bic || ''} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg " />
 </div>
 <div>
 <label className="block text-sm font-medium text-gray-700 mb-2">IBAN</label>
 <input type="text" name="iban" value={settings?.iban || ''} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg " />
 </div>
 <div>
 <label className="block text-sm font-medium text-gray-700 mb-2">Compte bancaire</label>
 <input type="text" name="compte_bancaire" value={settings?.compte_bancaire || ''} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg " />
 </div>
 <div>
 <label className="block text-sm font-medium text-gray-700 mb-2">RCCM</label>
 <input type="text" name="rccm" value={settings?.rccm || ''} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg " />
 </div>
 <div>
 <label className="block text-sm font-medium text-gray-700 mb-2">IDNAT</label>
 <input type="text" name="idnat" value={settings?.idnat || ''} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg " />
 </div>
 <div>
 <label className="block text-sm font-medium text-gray-700 mb-2">Ecobank</label>
 <input type="text" name="ecobank" value={settings?.ecobank || ''} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg " />
 </div>
 </div>
 </div>

 {/* Contact principal */}
 <div className="bg-white rounded-lg shadow p-4 sm:p-6">
 <h2 className="text-lg font-semibold text-gray-900 mb-4"><User className="inline w-4 h-4 mr-1" /> Contact principal</h2>
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 <div>
 <label className="block text-sm font-medium text-gray-700 mb-2">Nom complet</label>
 <input type="text" name="contact_nom" value={settings?.contact_nom || ''} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg " />
 </div>
 <div>
 <label className="block text-sm font-medium text-gray-700 mb-2">Titre/Poste</label>
 <input type="text" name="contact_titre" value={settings?.contact_titre || ''} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg " />
 </div>
 <div>
 <label className="block text-sm font-medium text-gray-700 mb-2">Département</label>
 <input type="text" name="contact_departement" value={settings?.contact_departement || ''} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg " />
 </div>
 <div>
 <label className="block text-sm font-medium text-gray-700 mb-2">Téléphone</label>
 <input type="text" name="contact_telephone" value={settings?.contact_telephone || ''} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg " />
 </div>
 <div className="md:col-span-2">
 <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
 <input type="email" name="contact_email" value={settings?.contact_email || ''} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg " />
 </div>
 </div>
 </div>

 {/* Bouton de sauvegarde */}
 <div className="flex sm:justify-end">
 <button onClick={handleSave} disabled={saving} className="btn-principal">
 {saving ? 'Sauvegarde en cours...' : <><Save size={16} aria-hidden="true" /> Sauvegarder les paramètres</>}
 </button>
 </div>
 </div>
 )}
 </div>
 );
};

export default Settings;
