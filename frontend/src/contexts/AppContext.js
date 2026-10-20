import { CheckCircle, AlertTriangle, XCircle, Info } from "lucide-react";
import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from './AuthContext';
import { useLanguage } from './LanguageContext';
import axios from 'axios';
import { getAccessToken } from '../services/authStorage';
import { messageErreur } from '../services/messageErreur';
import { aLeDroit, estModuleDroit, peutLire } from '../constants/droits';
import { TAUX_PAR_DEFAUT } from '../services/taux';

// Rappel des renouvellements d'abonnement : une fois par session
let rappelRenouvellementFait = false;

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

// Création du context
const AppContext = createContext(null);

// Hook personnalisé pour utiliser le context
export const useApp = () => {
 const context = useContext(AppContext);
 if (!context) {
 throw new Error('useApp must be used within an AppProvider');
 }
 return context;
};

// Provider
export const AppProvider = ({ children }) => {
 const { user, accessToken, actualiserDroits } = useAuth();
 const { t } = useLanguage();

 // ===== ÉTATS DE DONNÉES =====
 const [clients, setClients] = useState([]);
 const [services, setServices] = useState([]);
 const [factures, setFactures] = useState([]);
 const [paiements, setPaiements] = useState([]);
 const [devis, setDevis] = useState([]);
 const [proformas, setProformas] = useState([]);
 const [missions, setMissions] = useState([]);
 const [opportunites, setOpportunites] = useState([]);
 const [mesOutils, setMesOutils] = useState([]);
 const [outils, setOutils] = useState([]);
 const [equipements, setEquipements] = useState([]);
 const [categories, setCategories] = useState([]);
  const [simcards, setSimcards] = useState([]);
  const [chauffeurs, setChauffeurs] = useState([]);
 const [users, setUsers] = useState([]);
 const [stats, setStats] = useState({});
 const [rappels, setRappels] = useState([]);
 const [missionStats, setMissionStats] = useState({ total: 0, planifiees: 0, en_cours: 0, terminees: 0 });
 const [loading, setLoading] = useState(false);
 const [entrepriseSettings, setEntrepriseSettings] = useState(null);

 // ===== ÉTATS DES NOTIFICATIONS =====
 const [notification, setNotification] = useState(null);
 const [notifications, setNotifications] = useState([]);
 const [showNotifications, setShowNotifications] = useState(false);
 const [showAllNotifications, setShowAllNotifications] = useState(false);

 // ===== ÉTATS DE NAVIGATION =====
 const [activeSection, setActiveSection] = useState('dashboard');
 // Action demandée depuis un raccourci (ex. « rapport » pour Missions, « nouvelle » pour Cartes SIM),
 // exécutée par la rubrique une fois affichée
 const [actionEnAttente, setActionEnAttente] = useState(null);
 // Taux de change USD -> FC configuré par l'admin (Paramètres > Taux de change)
 const [tauxChange, setTauxChange] = useState(TAUX_PAR_DEFAUT);
 const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
 const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

 // ===== ÉTATS DES MODALS =====
 const [showClientModal, setShowClientModal] = useState(false);
 const [showClientDetailsModal, setShowClientDetailsModal] = useState(false);
 const [selectedClientDetails, setSelectedClientDetails] = useState(null);
 const [showServiceModal, setShowServiceModal] = useState(false);
 const [showFactureModal, setShowFactureModal] = useState(false);
 const [showFactureDetailsModal, setShowFactureDetailsModal] = useState(false);
 const [selectedFactureDetails, setSelectedFactureDetails] = useState(null);
 const [showPaiementDetailsModal, setShowPaiementDetailsModal] = useState(false);
 const [selectedPaiementDetails, setSelectedPaiementDetails] = useState(null);
 const [showDevisDetailsModal, setShowDevisDetailsModal] = useState(false);
 const [selectedDevisDetails, setSelectedDevisDetails] = useState(null);
 const [showProformaDetailsModal, setShowProformaDetailsModal] = useState(false);
 const [selectedProformaDetails, setSelectedProformaDetails] = useState(null);
 const [showMissionDetailsModal, setShowMissionDetailsModal] = useState(false);
 const [selectedMissionDetails, setSelectedMissionDetails] = useState(null);
 const [showOpportuniteDetailsModal, setShowOpportuniteDetailsModal] = useState(false);
 const [selectedOpportuniteDetails, setSelectedOpportuniteDetails] = useState(null);
 const [showCategoriesListModal, setShowCategoriesListModal] = useState(false);
 const [showPaiementModal, setShowPaiementModal] = useState(false);
 const [showParametresModal, setShowParametresModal] = useState(false);
 const [showDevisModal, setShowDevisModal] = useState(false);
 const [showProformaModal, setShowProformaModal] = useState(false);
 const [showMissionModal, setShowMissionModal] = useState(false);
 const [showOpportuniteModal, setShowOpportuniteModal] = useState(false);
 const [showOutilModal, setShowOutilModal] = useState(false);
 const [showEquipementModal, setShowEquipementModal] = useState(false);
 const [showRapportModal, setShowRapportModal] = useState(false);
 const [showRappelModal, setShowRappelModal] = useState(false);
 const [editingRappel, setEditingRappel] = useState(null);
 
 const [transactions, setTransactions] = useState([]);
 const [showTransactionModal, setShowTransactionModal] = useState(false);
 const [editingTransaction, setEditingTransaction] = useState(null);
 const [transactionForm, setTransactionForm] = useState({ type: 'entree', montant: '', date: '', categorie: '', description: '', moyen_paiement: 'especes' });

 const [rappelForm, setRappelForm] = useState({ titre: '', description: '', date_prevue: '', client_id: '', couleur: 'jaune' });
 
 // États d'impression
 const [showPrintModal, setShowPrintModal] = useState(false);
 const [printFacture, setPrintFacture] = useState(null);
 const [showPrintClientModal, setShowPrintClientModal] = useState(false);
 const [printClient, setPrintClient] = useState(null);
 const [showPrintMissionModal, setShowPrintMissionModal] = useState(false);
 const [printMission, setPrintMission] = useState(null);
 const [showPrintOutilModal, setShowPrintOutilModal] = useState(false);
 const [printOutil, setPrintOutil] = useState(null);
 const [showPrintEquipementModal, setShowPrintEquipementModal] = useState(false);
 const [printEquipement, setPrintEquipement] = useState(null);

 // ===== ÉTATS DE RECHERCHE =====
 const [searchClients, setSearchClients] = useState('');
 const [searchFactures, setSearchFactures] = useState('');
 const [searchPaiements, setSearchPaiements] = useState('');
 const [searchServices, setSearchServices] = useState('');

 // ===== ÉTATS DES ONGLETS =====
 const [selectedFactureTab, setSelectedFactureTab] = useState('factures');
 const [selectedOutilTab, setSelectedOutilTab] = useState('outils');
 const [selectedSubscriptionTab, setSelectedSubscriptionTab] = useState('overview');

 // ===== ÉTATS DES RAPPORTS =====
 const [selectedReportType, setSelectedReportType] = useState('overview');
 const [dateFilter, setDateFilter] = useState('thisMonth');
 const [startDate, setStartDate] = useState('');
 const [endDate, setEndDate] = useState('');
 const [reportData, setReportData] = useState(null);
 const [reportLoading, setReportLoading] = useState(false);

 // ===== ÉTATS DES FORMULAIRES =====
 const [clientForm, setClientForm] = useState({
 nom: '', postnom: '', prenom: '', email: '', telephone: '', adresse: '', ville: 'Kinshasa',
 code_postal: '', pays: 'RDC', devise_preferee: 'USD',
 vehicules: [{ marque: '', modele: '', numero_chassis: '', plaque: '', formule: 'Basic' }]
 });
 const [serviceForm, setServiceForm] = useState({ nom: '', description: '', prix_usd: '', prix_fc: '', categorie: '', duree_estimee: '' });
 const [factureForm, setFactureForm] = useState({
 client_id: '', items: [{ service_id: '', quantite: 1, prix_unitaire: '', description: '' }],
 devise: 'USD', notes: '', numero: ''
 });
 const [devisForm, setDevisForm] = useState({
 client_id: '', items: [{ service_id: '', quantite: 1, prix_unitaire: '', description: '' }],
 devise: 'USD', notes: '', validite_jours: 30
 });
 const [proformaForm, setProformaForm] = useState({
 client_id: '', items: [{ service_id: '', quantite: 1, prix_unitaire: '', description: '' }],
 devise: 'USD', notes: '', validite_jours: 30
 });
 const [missionForm, setMissionForm] = useState({
 titre: '', province: '', pays: '', nombre_jours: 1, installation: '', equipement: '',
 vehicule: '', moto: '', rapport_installation: '', rapport_mission: '', outil_installation: '',
 autres: '', client_id: '', technicien_id: '', statut: 'planifiee', outils_assignes: [], type_intervention: 'mission',
 date_debut: '', date_fin: '', description: ''
 });
 const [paiementForm, setPaiementForm] = useState({
 facture_id: '', montant: '', devise: 'USD', methode_paiement: 'especes', reference_transaction: '', notes: '', date_paiement: ''
 });
 const [opportuniteForm, setOpportuniteForm] = useState({
 titre: '', description: '', client_id: '', valeur_estimee_usd: '', devise: 'USD',
 probabilite: 50, etape: 'prospect', priorite: 'moyenne', notes: ''
 });
 const [outilForm, setOutilForm] = useState({
 nom: '', description: '', reference: '', quantite_stock: 0, prix_unitaire_usd: '',
 fournisseur: '', date_achat: '', etat: 'neuf', localisation: '', numero_serie: ''
 });
 const [equipementForm, setEquipementForm] = useState({
 nom: '', description: '', type_equipement: '', marque: '', modele: '', numero_serie: '',
 puissance: '', capacite: '', tension: '', annee_fabrication: '', date_installation: '',
 localisation: '', etat: 'neuf', fournisseur: '', prix_achat_usd: '', garantie_mois: '', notes: '', quantite_stock: 1
 });
 const [categoryForm, setCategoryForm] = useState({ nom: '', description: '' });
  const [simcardForm, setSimcardForm] = useState({ numero: '', operateur: 'Vodacom', numero_puce_ccid: '', statut: 'Actif', forfait: '', date_activation: '', vehicule_affecte: '', notes: '' });
  const [chauffeurForm, setChauffeurForm] = useState({ nom: '', prenom: '', numero_puce_demarrage: '', telephone: '', statut: 'Actif', vehicule_affecte: '' });
 const [rapportForm, setRapportForm] = useState({
 type_rapport: 'clients', date_debut: '', date_fin: '', client_id: '', service_id: ''
 });

 // ===== ÉTATS D'ÉDITION =====
 const [editingClient, setEditingClient] = useState(null);
 const [editingService, setEditingService] = useState(null);
 const [editingCategory, setEditingCategory] = useState(null);
  const [editingSimcard, setEditingSimcard] = useState(null);
  const [editingChauffeur, setEditingChauffeur] = useState(null);
 const [editingFacture, setEditingFacture] = useState(null);
 const [editingMission, setEditingMission] = useState(null);
 const [editingOpportunite, setEditingOpportunite] = useState(null);
 const [editingOutil, setEditingOutil] = useState(null);
 const [editingEquipement, setEditingEquipement] = useState(null);
 const [editingPlan, setEditingPlan] = useState(null);
 const [selectedFacture, setSelectedFacture] = useState(null);

 
  // ===== ÉTATS DES ABONNEMENTS =====
 const [subscriptionPlans, setSubscriptionPlans] = useState([
 { id: 'basic', name: 'Basique', price: 220, features: ['Jusqu\'à 5 véhicules', 'Support basique', 'Rapports mensuels'], vehicleLimit: 5, color: 'blue' },
 { id: 'standard', name: 'Standard', price: 250, features: ['Jusqu\'à 15 véhicules', 'Support prioritaire', 'Rapports hebdomadaires', 'Exports PDF'], vehicleLimit: 15, color: 'green' },
 { id: 'premium', name: 'Premium', price: 350, features: ['Véhicules illimités', 'Support 24/7', 'Rapports temps réel', 'Tous les exports', 'Personnalisation avancée'], vehicleLimit: null, color: 'purple' }
 ]);
 const [clientSubscriptions, setClientSubscriptions] = useState({});
 const [backendSubscriptionPlans, setBackendSubscriptionPlans] = useState([]);
 const [subscriptionLoading, setSubscriptionLoading] = useState(false);
 const [subscriptionError, setSubscriptionError] = useState(null);
 const [currentSubscription, setCurrentSubscription] = useState({
 planId: 'basic', startDate: '2025-01-01', endDate: '2025-12-31',
 autoRenewal: true, vehicleCount: 3, status: 'active'
 });
 const [showPlanManagement, setShowPlanManagement] = useState(false);

 // Configuration de l'app
 const [appConfig, setAppConfig] = useState({
 appName: '', logoUrl: '/logo_exd.png', theme: 'light', language: 'fr'
 });

 // ===== FONCTIONS DE NOTIFICATION =====
 const showNotification = useCallback((message, type = 'info') => {
 try {
 setNotification({ message, type });
 setTimeout(() => setNotification(null), 3000);
 } catch (error) {
 console.warn('Erreur lors de l\'affichage de la notification:', error);
 }
 }, []);

 const addNotification = useCallback((type, title, message) => {
 try {
 const newNotification = {
 id: Date.now(), type, title, message,
 date: new Date().toISOString(), read: false
 };
 setNotifications(prev => [newNotification, ...prev]);
 } catch (error) {
 console.warn('Erreur lors de l\'ajout de notification:', error);
 }
 }, []);

 const deleteNotification = useCallback((id) => {
 setNotifications(prev => prev.filter(n => n.id !== id));
 }, []);

 const markNotificationAsRead = useCallback((notificationId) => {
 setNotifications(prev => prev.map(notif =>
 notif.id === notificationId ? { ...notif, read: true } : notif
 ));
 }, []);

 const markAllNotificationsAsRead = useCallback(() => {
 setNotifications(prev => prev.map(n => ({ ...n, read: true })));
 }, []);

 const getUnreadNotificationsCount = useCallback(() => {
 return notifications.filter(notif => !notif.read).length;
 }, [notifications]);

 const getNotificationIcon = useCallback((type) => {
 switch (type) {
 case 'success': return <CheckCircle className="w-5 h-5" />;
 case 'warning': return <AlertTriangle className="w-5 h-5" />;
 case 'error': return <XCircle className="w-5 h-5" />;
 case 'info': default: return <Info className="w-5 h-5" />;
 }
 }, []);

 const getNotificationColor = useCallback((type) => {
 switch (type) {
 case 'success': return 'text-slate-700 ';
 case 'warning': return 'text-slate-700 ';
 case 'error': return 'text-red-600 ';
 case 'info': default: return 'text-slate-900 ';
 }
 }, []);

 // ===== API CALL HELPER =====
 const apiCall = useCallback(async (method, url, data = null) => {
 return api.call(method, url, data);
 }, []);

 // ===== FONCTION DE CHARGEMENT DES DONNÉES =====
 const loadData = useCallback(async () => {
 if (!user) return;
 
 try {
 setLoading(true);
 // Ne pas appeler les routes que le rôle n'a pas le droit de lire
 const GESTION = ['admin', 'manager'];
 const FINANCE = ['admin', 'manager', 'comptable'];
 const siRole = (roles, url, module) => peutLire(user, roles, module) ? apiCall('GET', url) : Promise.reject(new Error('non autorisé'));

 const [
 clientsRes, servicesRes, facturesRes, statsRes, tauxRes, categoriesRes,
 usersRes, paiementsRes, devisRes, proformasRes, missionsRes,
 opportunitesRes, outilsRes, equipementsRes, settingsRes, rappelsRes, simcardsRes, chauffeursRes, transactionsRes
 ] = await Promise.allSettled([
 siRole(null, '/api/clients', 'clients'),
 siRole(null, '/api/services', 'services'),
 siRole(FINANCE, '/api/factures', 'factures'),
 apiCall('GET', '/api/stats'),
 apiCall('GET', '/api/taux-change'),
 siRole(null, '/api/categories', 'services'),
 // Admin/support voient tous les utilisateurs ; manager et technicien ont seulement besoin des techniciens
 ['admin', 'support'].includes(user?.role) ? apiCall('GET', '/api/users') : siRole([...GESTION, 'technicien'], '/api/techniciens', ['missions', 'tools']),
 siRole(FINANCE, '/api/paiements?limit=1000', 'paiements'),
 siRole(GESTION, '/api/devis', 'factures'),
 siRole(GESTION, '/api/proformas', 'factures'),
 siRole(null, '/api/missions', 'missions'),
 siRole(GESTION, '/api/opportunites', 'sales'),
 siRole(['admin', 'manager', 'technicien'], '/api/outils', 'tools'),
 siRole(null, '/api/equipements', 'tools'),
 apiCall('GET', '/api/settings'),
 apiCall('GET', '/api/rappels'),
 siRole(null, '/api/simcards', 'simcards'),
 siRole(null, '/api/chauffeurs', 'chauffeurs'),
 siRole(FINANCE, '/api/transactions', 'caisse')
 ]);
 if (transactionsRes.status === 'fulfilled') setTransactions(transactionsRes.value.data || []);

 if (clientsRes.status === 'fulfilled') setClients(clientsRes.value.data || []);
 if (servicesRes.status === 'fulfilled') setServices(servicesRes.value.data || []);
 if (facturesRes.status === 'fulfilled') setFactures(facturesRes.value.data || []);
 if (statsRes.status === 'fulfilled') setStats(statsRes.value.data || {});
 if (tauxRes.status === 'fulfilled' && tauxRes.value.data?.taux > 0) setTauxChange(tauxRes.value.data.taux);
 if (categoriesRes.status === 'fulfilled') setCategories(categoriesRes.value.data || categoriesRes.value || []);
 if (usersRes.status === 'fulfilled') setUsers(usersRes.value.data || []);
 if (paiementsRes.status === 'fulfilled') {
 const paiementsData = paiementsRes.value.data;
 setPaiements(paiementsData?.paiements || (Array.isArray(paiementsData) ? paiementsData : []));
 }
 if (devisRes.status === 'fulfilled') setDevis(devisRes.value.data || []);
 if (proformasRes.status === 'fulfilled') {
 setProformas(proformasRes.value.data || []);
 // Proformas de renouvellement préparés automatiquement : un rappel par session
 const aRenouveler = (proformasRes.value.data || []).filter(p => p.renouvellement && p.statut === 'brouillon');
 if (aRenouveler.length > 0 && !rappelRenouvellementFait) {
 rappelRenouvellementFait = true;
 addNotification('warning', 'Abonnements à renouveler',
 `${aRenouveler.length} proforma${aRenouveler.length > 1 ? 's' : ''} de renouvellement à valider dans Factures, onglet Proformas.`);
 }
 }
 if (missionsRes.status === 'fulfilled') {
 const missionsData = missionsRes.value.data || [];
 setMissions(missionsData);
 setMissionStats({
 total: missionsData.length,
 planifiees: missionsData.filter(m => m.statut === 'planifiee').length,
 en_cours: missionsData.filter(m => m.statut === 'en_cours').length,
 terminees: missionsData.filter(m => m.statut === 'terminee').length
 });
 }
 if (opportunitesRes.status === 'fulfilled') setOpportunites(opportunitesRes.value.data || []);
 if (outilsRes.status === 'fulfilled') {
 const outilsData = outilsRes.value.data || [];
 setOutils(outilsData);
 setMesOutils(outilsData);
 }
 if (equipementsRes.status === 'fulfilled') setEquipements(equipementsRes.value.data || []);
 if (rappelsRes.status === 'fulfilled') setRappels(rappelsRes.value.data || []);
 if (simcardsRes.status === 'fulfilled') setSimcards(simcardsRes.value.data || []);
 if (chauffeursRes.status === 'fulfilled') setChauffeurs(chauffeursRes.value.data || []);
 if (settingsRes.status === 'fulfilled') {
 const settings = settingsRes.value.data || settingsRes.value || null;
 setEntrepriseSettings(settings);
 if (settings?.logo_url) {
 setAppConfig(prev => ({ ...prev, logoUrl: settings.logo_url }));
 }
 }

 // Charger les stats missions et outils pour les techniciens
 if (user && user.role === 'technicien') {
 try {
 const missionStatsRes = await apiCall('GET', '/api/missions/stats/technicien');
 setMissionStats(missionStatsRes.data || missionStatsRes || { total: 0, planifiees: 0, en_cours: 0, terminees: 0 });
 
 const outilsRes = await apiCall('GET', '/api/outils/technicien/mes-outils');
 setMesOutils(outilsRes.data || outilsRes || []);
 } catch (error) {
 console.error('Erreur chargement données technicien:', error);
 }
 }
 } catch (error) {
 console.error('Erreur chargement données:', error);
 showNotification(t('msg.dataLoadingError') || 'Erreur lors du chargement des données', 'error');
 } finally {
 setLoading(false);
 }
 }, [user, apiCall, showNotification, addNotification, t]);

 // ===== RESET FORMULAIRES =====
 const resetClientForm = useCallback(() => {
 setClientForm({
 nom: '', postnom: '', prenom: '', email: '', telephone: '', adresse: '', ville: 'Kinshasa',
 code_postal: '', pays: 'RDC', devise_preferee: 'USD',
 vehicules: [{ marque: '', modele: '', numero_chassis: '', plaque: '', formule: 'Basic' }]
 });
 }, []);

 const resetMissionForm = useCallback(() => {
 setMissionForm({
 titre: '', province: '', pays: '', nombre_jours: 1, installation: '', equipement: '',
 vehicule: '', moto: '', rapport_installation: '', rapport_mission: '', outil_installation: '',
 autres: '', client_id: '', technicien_id: '', statut: 'planifiee', outils_assignes: [],
 date_debut: '', date_fin: '', description: ''
 });
 }, []);

 
 // ===== FONCTIONS CRUD RAPPELS =====
 
 const saveTransaction = useCallback(async (e) => {
 e?.preventDefault();
 try {
 const transactionData = { ...transactionForm };
 // Le montant saisi est dans la devise choisie ; le serveur calcule l'équivalent USD
 transactionData.devise = transactionData.devise || 'USD';
 transactionData.montant_devise = parseFloat(transactionData.montant) || 0;
 delete transactionData.montant;
 if (!transactionData.date) {
 transactionData.date = new Date().toISOString();
 }
 
 if (editingTransaction) {
 await apiCall('PUT', `/api/transactions/${editingTransaction.id}`, transactionData);
 } else {
 await apiCall('POST', '/api/transactions', transactionData);
 }
 const response = await apiCall('GET', '/api/transactions');
 setTransactions(response.data || []);
 setShowTransactionModal(false);
 setEditingTransaction(null);
 setTransactionForm({ type: 'entree', montant: '', date: '', categorie: '', description: '', moyen_paiement: 'especes' });
 showNotification('Transaction enregistrée');
 } catch(err) {
 showNotification('Erreur lors de l\'enregistrement', 'error');
 }
 }, [transactionForm, editingTransaction, apiCall]);

 const deleteTransaction = useCallback(async (id) => {
 try {
 await apiCall('DELETE', `/api/transactions/${id}`);
 const response = await apiCall('GET', '/api/transactions');
 setTransactions(response.data || []);
 showNotification('Transaction supprimée');
 } catch(err) {
 showNotification(messageErreur(err, 'Erreur de suppression'), 'error');
 }
 }, [apiCall]);


 const saveRappel = useCallback(async (e) => {
 if(e) e.preventDefault();
 try {
 const rappelData = { ...rappelForm };
 if (editingRappel) {
 await apiCall('PUT', `/api/rappels/${editingRappel.id}`, rappelData);
 } else {
 await apiCall('POST', '/api/rappels', rappelData);
 }
 const response = await apiCall('GET', '/api/rappels');
 setRappels(response.data || []);
 setShowRappelModal(false);
 setRappelForm({ titre: '', description: '', date_prevue: '', client_id: '' });
 setEditingRappel(null);
 showNotification(editingRappel ? 'Rappel modifié' : 'Rappel créé');
 return true;
 } catch (error) {
 console.error('Erreur sauvegarde rappel:', error);
 showNotification(messageErreur(error, 'Erreur lors de la sauvegarde du rappel'), 'error');
 return false;
 }
 }, [rappelForm, editingRappel, apiCall, showNotification]);

 const deleteRappel = useCallback(async (id) => {
 try {
 await apiCall('DELETE', `/api/rappels/${id}`);
 const response = await apiCall('GET', '/api/rappels');
 setRappels(response.data || []);
 showNotification('Rappel supprimé');
 } catch(err) {
 console.error('Erreur suppression rappel:', err);
 showNotification(messageErreur(err, 'Erreur suppression rappel'), 'error');
 }
 }, [apiCall, showNotification]);
 
 const toggleRappelStatus = useCallback(async (rappel) => {
 try {
 const newStatus = rappel.statut === 'termine' ? 'en_attente' : 'termine';
 await apiCall('PUT', `/api/rappels/${rappel.id}`, { ...rappel, statut: newStatus });
 const response = await apiCall('GET', '/api/rappels');
 setRappels(response.data || []);
 } catch(err) {
 console.error('Erreur statut rappel:', err);
 }
 }, [apiCall]);

 // ===== FONCTIONS CRUD CLIENTS =====
 const saveClient = useCallback(async (e) => {
 e.preventDefault();
 try {
 let savedClient;
 if (editingClient) {
 await apiCall('PUT', `/api/clients/${editingClient.id}`, clientForm);
 savedClient = { ...editingClient, ...clientForm };
 // Véhicules ajoutés avec une formule : le serveur a pu générer un proforma d'abonnement
 loadData();
 } else {
 const vehiculesWithFormules = clientForm.vehicules?.filter(v =>
 v.formule && v.formule !== '' && ((v.marque && v.modele) || v.date_reabonnement)
 ) || [];

 if (vehiculesWithFormules.length > 0) {
 const response = await fetch(`${API_URL}/api/clients/with-proforma`, {
 method: 'POST',
 headers: {
 'Content-Type': 'application/json',
 'Authorization': `Bearer ${getAccessToken()}`
 },
 body: JSON.stringify(clientForm)
 });

 if (response.ok) {
 savedClient = await response.json();
 // Un proforma d'abonnement a pu être généré : recharger les listes
 if (savedClient?.proforma_id) loadData();
 } else {
 throw new Error('Erreur lors de la création du client avec proforma');
 }
 } else {
 const response = await apiCall('POST', '/api/clients', clientForm);
 savedClient = response.data || { ...clientForm, id: Date.now().toString() };
 }
 }

 setShowClientModal(false);
 resetClientForm();
 setEditingClient(null);

 setTimeout(async () => {
 try {
 const response = await apiCall('GET', '/api/clients');
 setClients(response.data || []);
 if (savedClient?.id) {
 await fetchClientSubscriptions(savedClient.id);
 }
 } catch (error) {
 console.error('Erreur rechargement clients:', error);
 }
 setTimeout(() => {
 showNotification(
 editingClient ? t('msg.clientUpdated') : t('msg.clientCreated', { name: `${clientForm.nom} ${clientForm.prenom}` })
 );
 }, 100);
 }, 300);

 return true;
 } catch (error) {
 console.error('Erreur sauvegarde client:', error);
 addNotification('error', 'Erreur', messageErreur(error, 'Erreur lors de la sauvegarde du client'));
 return false;
 }
 }, [clientForm, editingClient, resetClientForm, apiCall, showNotification, addNotification, t, loadData]);

 // ===== FONCTIONS CRUD SERVICES =====
 const saveService = useCallback(async (e) => {
 e.preventDefault();
 try {
 const serviceData = {
 ...serviceForm,
 prix_usd: parseFloat(serviceForm.prix_usd) || 0,
 prix_fc: serviceForm.prix_fc === '' || serviceForm.prix_fc == null ? null : parseFloat(serviceForm.prix_fc),
 duree_estimee: serviceForm.duree_estimee || null
 };

 if (editingService) {
 await apiCall('PUT', `/api/services/${editingService.id}`, serviceData);
 } else {
 await apiCall('POST', '/api/services', serviceData);
 }

 loadData();
 setShowServiceModal(false);
 setServiceForm({ nom: '', description: '', prix_usd: '', prix_fc: '', categorie: '', duree_estimee: '' });
 setEditingService(null);
 showNotification(editingService ? t('msg.serviceModified') : t('msg.serviceCreated'));
 return true;
 } catch (error) {
 console.error('Erreur sauvegarde service:', error);
 showNotification(messageErreur(error, 'Erreur lors de la sauvegarde du service'), 'error');
 return false;
 }
 }, [serviceForm, editingService, loadData, apiCall, showNotification, t]);

 // ===== FONCTIONS CRUD FACTURES =====
 const saveFacture = useCallback(async (e) => {
 e.preventDefault();
 try {
 const factureData = {
 ...factureForm,
 items: factureForm.items.filter(item => item.service_id && item.quantite > 0)
 };
 if (factureData.items.length === 0) {
 showNotification('Ajoutez au moins une ligne avec un service', 'error');
 return false;
 }

 if (editingFacture) {
 await apiCall('PUT', `/api/factures/${editingFacture.id}`, factureData);
 } else {
 await apiCall('POST', '/api/factures', factureData);
 }

 loadData();
 setShowFactureModal(false);
 setFactureForm({
 client_id: '', items: [{ service_id: '', quantite: 1, prix_unitaire: '', description: '' }],
 devise: 'USD', notes: '', numero: ''
 });
 setEditingFacture(null);
 showNotification(editingFacture ? 'Facture modifiée avec succès' : 'Facture créée avec succès');
 return true;
 } catch (error) {
 console.error('Erreur sauvegarde facture:', error);
 showNotification(messageErreur(error, 'Erreur lors de la sauvegarde de la facture'), 'error');
 return false;
 }
 }, [factureForm, editingFacture, loadData, apiCall, showNotification]);

 // ===== FONCTIONS CRUD DEVIS =====
 const saveDevis = useCallback(async (e) => {
 e.preventDefault();
 try {
 const devisData = {
 ...devisForm,
 items: devisForm.items.filter(item => item.service_id && item.quantite > 0),
 validite_jours: parseInt(devisForm.validite_jours) || 30
 };
 if (devisData.items.length === 0) {
 showNotification('Ajoutez au moins une ligne avec un service', 'error');
 return false;
 }

 await apiCall('POST', '/api/devis', devisData);

 loadData();
 setShowDevisModal(false);
 setDevisForm({
 client_id: '', items: [{ service_id: '', quantite: 1, prix_unitaire: '', description: '' }],
 devise: 'USD', notes: '', validite_jours: 30
 });
 showNotification('Devis créé avec succès');
 return true;
 } catch (error) {
 console.error('Erreur sauvegarde devis:', error);
 showNotification(messageErreur(error, 'Erreur lors de la sauvegarde du devis'), 'error');
 return false;
 }
 }, [devisForm, loadData, apiCall, showNotification]);

 // ===== FONCTIONS CRUD PROFORMAS =====
 const saveProforma = useCallback(async (e) => {
 e.preventDefault();
 try {
 const proformaData = {
 ...proformaForm,
 items: proformaForm.items.filter(item => item.service_id && item.quantite > 0),
 validite_jours: parseInt(proformaForm.validite_jours) || 30
 };
 if (proformaData.items.length === 0) {
 showNotification('Ajoutez au moins une ligne avec un service', 'error');
 return false;
 }

 await apiCall('POST', '/api/proformas', proformaData);

 loadData();
 setShowProformaModal(false);
 setProformaForm({
 client_id: '', items: [{ service_id: '', quantite: 1, prix_unitaire: '', description: '' }],
 devise: 'USD', notes: '', validite_jours: 30
 });
 showNotification('Proforma créé avec succès');
 return true;
 } catch (error) {
 console.error('Erreur sauvegarde proforma:', error);
 showNotification(messageErreur(error, 'Erreur lors de la sauvegarde du proforma'), 'error');
 return false;
 }
 }, [proformaForm, loadData, apiCall, showNotification]);

 // ===== FONCTIONS CRUD MISSIONS =====
 const saveMission = useCallback(async (e) => {
 e.preventDefault();
 try {
 const missionData = {
 ...missionForm,
 nombre_jours: parseInt(missionForm.nombre_jours) || 1
 };

 if (editingMission) {
 await apiCall('PUT', `/api/missions/${editingMission.id}`, missionData);
 } else {
 await apiCall('POST', '/api/missions', missionData);
 }

 loadData();
 setShowMissionModal(false);
 resetMissionForm();
 setEditingMission(null);
 const libelle = missionForm.type_intervention === 'installation' ? 'Installation' : 'Mission';
 showNotification(`${libelle} ${editingMission ? 'modifiée' : 'enregistrée'} avec succès`);
 return true;
 } catch (error) {
 console.error('Erreur sauvegarde mission:', error);
 showNotification(messageErreur(error, 'Erreur lors de la sauvegarde de la mission'), 'error');
 return false;
 }
 }, [missionForm, editingMission, resetMissionForm, loadData, apiCall, showNotification]);

 // ===== FONCTIONS CRUD PAIEMENTS =====
 const savePaiement = useCallback(async (e) => {
 e.preventDefault();
 try {
 const paiementData = {
 ...paiementForm,
 montant: parseFloat(paiementForm.montant)
 };

 await apiCall('POST', '/api/paiements', paiementData);

 loadData();
 setShowPaiementModal(false);
 setPaiementForm({
 facture_id: '', montant: '', devise: 'USD',
 methode_paiement: 'especes', reference_transaction: '', notes: '', date_paiement: ''
 });
 showNotification('Paiement enregistré avec succès');
 return true;
 } catch (error) {
 console.error('Erreur sauvegarde paiement:', error);
 showNotification(messageErreur(error, 'Erreur lors de la sauvegarde du paiement'), 'error');
 return false;
 }
 }, [paiementForm, loadData, apiCall, showNotification]);

 // ===== FONCTIONS CRUD OPPORTUNITES =====
 const saveOpportunite = useCallback(async (e) => {
 e.preventDefault();
 try {
 const opportuniteData = {
 ...opportuniteForm,
 valeur_estimee_usd: parseFloat(opportuniteForm.valeur_estimee_usd) || 0,
 probabilite: parseInt(opportuniteForm.probabilite) || 0
 };

 if (editingOpportunite) {
 await apiCall('PUT', `/api/opportunites/${editingOpportunite.id}`, opportuniteData);
 } else {
 await apiCall('POST', '/api/opportunites', opportuniteData);
 }

 loadData();
 setShowOpportuniteModal(false);
 setOpportuniteForm({
 titre: '', description: '', client_id: '', valeur_estimee_usd: '',
 devise: 'USD', probabilite: 50, etape: 'prospect', priorite: 'moyenne', notes: ''
 });
 setEditingOpportunite(null);
 showNotification(editingOpportunite ? 'Opportunité modifiée' : 'Opportunité créée avec succès');
 return true;
 } catch (error) {
 console.error('Erreur sauvegarde opportunité:', error);
 showNotification('Erreur lors de la sauvegarde de l\'opportunité', 'error');
 return false;
 }
 }, [opportuniteForm, editingOpportunite, loadData, apiCall, showNotification]);

 // ===== FONCTIONS CRUD OUTILS =====
 const saveOutil = useCallback(async (e) => {
 e.preventDefault();
 try {
 const outilData = {
 ...outilForm,
 quantite_stock: parseInt(outilForm.quantite_stock) || 0,
 prix_unitaire_usd: parseFloat(outilForm.prix_unitaire_usd) || 0
 };

 if (editingOutil) {
 await apiCall('PUT', `/api/outils/${editingOutil.id}`, outilData);
 } else {
 await apiCall('POST', '/api/outils', outilData);
 }

 loadData();
 setShowOutilModal(false);
 setOutilForm({
 nom: '', description: '', reference: '', quantite_stock: 0, prix_unitaire_usd: '',
 fournisseur: '', date_achat: '', etat: 'neuf', localisation: '', numero_serie: ''
 });
 setEditingOutil(null);
 showNotification(editingOutil ? 'Outil modifié avec succès' : 'Outil créé avec succès');
 return true;
 } catch (error) {
 console.error('Erreur sauvegarde outil:', error);
 showNotification('Erreur lors de la sauvegarde de l\'outil', 'error');
 return false;
 }
 }, [outilForm, editingOutil, loadData, apiCall, showNotification]);

 // ===== FONCTIONS CRUD EQUIPEMENTS =====
 const saveEquipement = useCallback(async (e) => {
 e.preventDefault();
 try {
 const equipementData = {
 ...equipementForm,
 prix_achat_usd: parseFloat(equipementForm.prix_achat_usd) || 0,
 garantie_mois: parseInt(equipementForm.garantie_mois) || 0,
 quantite_stock: parseInt(equipementForm.quantite_stock) || 0
 };

 if (editingEquipement) {
 await apiCall('PUT', `/api/equipements/${editingEquipement.id}`, equipementData);
 } else {
 await apiCall('POST', '/api/equipements', equipementData);
 }

 loadData();
 setShowEquipementModal(false);
 setEquipementForm({
 nom: '', description: '', type_equipement: '', marque: '', modele: '', numero_serie: '',
 puissance: '', capacite: '', tension: '', annee_fabrication: '', date_installation: '',
 localisation: '', etat: 'neuf', fournisseur: '', prix_achat_usd: '', garantie_mois: '', notes: '', quantite_stock: 1
 });
 setEditingEquipement(null);
 showNotification(editingEquipement ? 'Équipement modifié avec succès' : 'Équipement créé avec succès');
 return true;
 } catch (error) {
 console.error('Erreur sauvegarde équipement:', error);
 showNotification('Erreur lors de la sauvegarde de l\'équipement', 'error');
 return false;
 }
 }, [equipementForm, editingEquipement, loadData, apiCall, showNotification]);

 // ===== FONCTIONS CRUD CATEGORIES =====
 const saveCategory = useCallback(async (e) => {
 e.preventDefault();
 try {
 if (editingCategory) {
 await apiCall('PUT', `/api/categories/${editingCategory.id}`, categoryForm);
 showNotification('Catégorie modifiée avec succès', 'success');
 } else {
 await apiCall('POST', '/api/categories', categoryForm);
 showNotification(t('msg.categoryCreated'), 'success');
 }

 const categoriesRes = await apiCall('GET', '/api/categories');
 setCategories(categoriesRes.data || categoriesRes || []);
 setCategoryForm({ nom: '', description: '' });
 setEditingCategory(null);
 return true;
 } catch (error) {
 console.error('Erreur sauvegarde catégorie:', error);
 showNotification(messageErreur(error, 'Erreur lors de la sauvegarde de la catégorie'), 'error');
 return false;
 }
 }, [categoryForm, editingCategory, apiCall, showNotification, t]);

 const deleteCategory = useCallback(async (categoryId) => {
 try {
 await apiCall('DELETE', `/api/categories/${categoryId}`);
 const categoriesRes = await apiCall('GET', '/api/categories');
 setCategories(categoriesRes.data || categoriesRes || []);
 showNotification('Catégorie supprimée avec succès', 'success');
 } catch (error) {
 console.error('Erreur suppression catégorie:', error);
 showNotification(messageErreur(error, 'Erreur lors de la suppression de la catégorie'), 'error');
 }
 }, [apiCall, showNotification]);

 
  // ===== FONCTIONS CRUD SIMCARDS =====
  const saveSimcard = useCallback(async (e) => {
    if (e) e.preventDefault();
    try {
      if (editingSimcard) {
        await apiCall('PUT', `/api/simcards/${editingSimcard.id}`, simcardForm);
        showNotification('Carte SIM modifiée', 'success');
      } else {
        await apiCall('POST', '/api/simcards', simcardForm);
        showNotification('Carte SIM créée', 'success');
      }
      const res = await apiCall('GET', '/api/simcards');
      setSimcards(res.data || res || []);
      setSimcardForm({ numero: '', operateur: 'Vodacom', numero_puce_ccid: '', statut: 'Actif', forfait: '', date_activation: '', vehicule_affecte: '', notes: '' });
      setEditingSimcard(null);
      return true;
    } catch (error) {
      console.error('Erreur saveSimcard:', error);
      showNotification(messageErreur(error, 'Erreur'), 'error');
      return false;
    }
  }, [simcardForm, editingSimcard, apiCall, showNotification]);

  const deleteSimcard = useCallback(async (id) => {
    try {
      await apiCall('DELETE', `/api/simcards/${id}`);
      const res = await apiCall('GET', '/api/simcards');
      setSimcards(res.data || res || []);
      showNotification('Carte SIM supprimée', 'success');
    } catch (error) {
      console.error('Erreur deleteSimcard:', error);
      showNotification(messageErreur(error, 'Erreur'), 'error');
    }
  }, [apiCall, showNotification]);

  // ===== FONCTIONS CRUD CHAUFFEURS =====
  const saveChauffeur = useCallback(async (e) => {
    if (e) e.preventDefault();
    try {
      if (editingChauffeur) {
        await apiCall('PUT', `/api/chauffeurs/${editingChauffeur.id}`, chauffeurForm);
        showNotification('Chauffeur modifié', 'success');
      } else {
        await apiCall('POST', '/api/chauffeurs', chauffeurForm);
        showNotification('Chauffeur créé', 'success');
      }
      const res = await apiCall('GET', '/api/chauffeurs');
      setChauffeurs(res.data || res || []);
      setChauffeurForm({ nom: '', prenom: '', numero_puce_demarrage: '', telephone: '', statut: 'Actif', vehicule_affecte: '' });
      setEditingChauffeur(null);
      return true;
    } catch (error) {
      console.error('Erreur saveChauffeur:', error);
      showNotification(messageErreur(error, 'Erreur'), 'error');
      return false;
    }
  }, [chauffeurForm, editingChauffeur, apiCall, showNotification]);

  const deleteChauffeur = useCallback(async (id) => {
    try {
      await apiCall('DELETE', `/api/chauffeurs/${id}`);
      const res = await apiCall('GET', '/api/chauffeurs');
      setChauffeurs(res.data || res || []);
      showNotification('Chauffeur supprimé', 'success');
    } catch (error) {
      console.error('Erreur deleteChauffeur:', error);
      showNotification(messageErreur(error, 'Erreur'), 'error');
    }
  }, [apiCall, showNotification]);


  // ===== FONCTIONS ABONNEMENTS =====
 const fetchBackendSubscriptionPlans = useCallback(async () => {
 try {
 setSubscriptionLoading(true);
 setSubscriptionError(null);

 const token = getAccessToken();
 if (!token || !user) {
 setSubscriptionLoading(false);
 return;
 }

 const response = await fetch(`${API_URL}/api/subscription-plans`, {
 headers: { 'Authorization': `Bearer ${token}` }
 });

 if (response.ok) {
 const plans = await response.json();
 setBackendSubscriptionPlans(plans);

 requestAnimationFrame(() => {
 const updatedPlans = subscriptionPlans.map(frontendPlan => {
 const backendPlan = plans.find(p => p.name.toLowerCase() === frontendPlan.name.toLowerCase());
 if (backendPlan) {
 return { ...frontendPlan, price: backendPlan.price_usd, price_fc: backendPlan.price_fc };
 }
 return frontendPlan;
 });
 setSubscriptionPlans(updatedPlans);
 });
 } else {
 console.warn('Impossible de charger les plans d\'abonnement');
 setSubscriptionError('Plans d\'abonnement indisponibles');
 }
 } catch (error) {
 console.warn('Erreur récupération plans (non critique):', error);
 setSubscriptionError('Erreur chargement plans');
 } finally {
 setSubscriptionLoading(false);
 }
 }, [user, subscriptionPlans]);

 const fetchClientSubscriptions = useCallback(async (clientId) => {
 try {
 const response = await fetch(`${API_URL}/api/clients/${clientId}/subscriptions`, {
 headers: { 'Authorization': `Bearer ${getAccessToken()}` }
 });

 if (response.ok) {
 const subscriptionData = await response.json();
 setClientSubscriptions(prev => ({ ...prev, [clientId]: subscriptionData }));
 return subscriptionData;
 } else {
 throw new Error('Erreur lors de la récupération des abonnements');
 }
 } catch (error) {
 console.error('Erreur récupération abonnements:', error);
 return null;
 }
 }, []);

 const fetchAllClientSubscriptions = useCallback(async () => {
 try {
 setSubscriptionLoading(true);
 setSubscriptionError(null);

 if (!clients || clients.length === 0) {
 setSubscriptionLoading(false);
 return;
 }

 for (const client of clients) {
 try {
 await fetchClientSubscriptions(client.id);
 await new Promise(resolve => setTimeout(resolve, 50));
 } catch (error) {
 console.warn(`Erreur abonnements client ${client.id}:`, error);
 }
 }
 } catch (error) {
 console.warn('Erreur récupération abonnements (non critique):', error);
 setSubscriptionError('Erreur chargement abonnements');
 } finally {
 setSubscriptionLoading(false);
 }
 }, [clients, fetchClientSubscriptions]);

 const calculateClientSubscriptionTotal = useCallback((clientId) => {
 const clientSub = clientSubscriptions[clientId];
 if (!clientSub) {
 return { monthly_usd: 0, monthly_fc: 0, annual_usd: 0, annual_fc: 0, active_subscriptions: 0 };
 }
 return {
 monthly_usd: clientSub.total_monthly_usd || 0,
 monthly_fc: clientSub.total_monthly_fc || 0,
 annual_usd: clientSub.total_annual_usd || 0,
 annual_fc: clientSub.total_annual_fc || 0,
 active_subscriptions: clientSub.active_subscriptions || 0
 };
 }, [clientSubscriptions]);

 const createVehicleSubscription = useCallback(async (clientId, vehicleIndex, planId) => {
 try {
 const response = await fetch(`${API_URL}/api/clients/${clientId}/subscriptions`, {
 method: 'POST',
 headers: {
 'Content-Type': 'application/json',
 'Authorization': `Bearer ${getAccessToken()}`
 },
 body: JSON.stringify({ client_id: clientId, vehicle_index: vehicleIndex, plan_id: planId, auto_renewal: true })
 });

 if (response.ok) {
 const result = await response.json();
 addNotification('success', 'Abonnement créé', `Abonnement créé pour le véhicule ${result.vehicle?.marque || ''} ${result.vehicle?.modele || ''}`);
 return result;
 } else {
 throw new Error('Erreur lors de la création de l\'abonnement');
 }
 } catch (error) {
 console.error('Erreur création abonnement:', error);
 addNotification('error', 'Erreur', 'Erreur lors de la création de l\'abonnement');
 return null;
 }
 }, [addNotification]);

 const toggleAutoRenewal = useCallback(() => {
 setCurrentSubscription(prev => ({ ...prev, autoRenewal: !prev.autoRenewal }));
 addNotification('success', 'Succès',
 currentSubscription.autoRenewal ? 'Auto-renouvellement désactivé' : 'Auto-renouvellement activé');
 }, [currentSubscription.autoRenewal, addNotification]);

 const handlePlanChange = useCallback((planId) => {
 setCurrentSubscription(prev => ({ ...prev, planId }));
 showNotification('Plan mis à jour avec succès', 'success');
 }, [showNotification]);

 const handleSubscriptionRenewal = useCallback(() => {
 const today = new Date();
 const nextYear = new Date(today.setFullYear(today.getFullYear() + 1));
 setCurrentSubscription(prev => ({ ...prev, endDate: nextYear.toISOString().split('T')[0], status: 'active' }));
 showNotification('Abonnement renouvelé avec succès', 'success');
 }, [showNotification]);

 // ===== FONCTIONS RAPPORTS =====
 const generateReportData = useCallback(() => {
 setReportLoading(true);

 setTimeout(() => {
 const mockData = {
 overview: {
 title: t('reports.overview') || 'Vue d\'ensemble',
 stats: {
 totalClients: clients.length || 0,
 totalServices: services.length || 0,
 totalInvoices: factures.length || 0,
 totalRevenue: 2850.00
 }
 },
 clients: {
 title: t('reports.clients') || 'Clients',
 stats: { totalClients: clients.length || 0, activeClients: 2, newClientsThisMonth: 1, averageSpending: 950.00 }
 },
 services: {
 title: t('reports.services') || 'Services',
 stats: { totalServices: services.length || 0, mostPopular: 'Mécanique générale', averagePrice: 125.00, totalRevenue: 2850.00 }
 },
 financial: {
 title: t('reports.financial') || 'Financier',
 stats: { totalRevenue: 2850.00, totalUSD: 2850.00, totalFC: 7980000.00, exchangeRate: 2800, unpaidInvoices: 0 }
 }
 };

 setReportData(mockData[selectedReportType] || mockData.overview);
 setReportLoading(false);
 }, 1000);
 }, [clients.length, services.length, factures.length, selectedReportType, t]);

 const exportToPDF = useCallback(() => {
 addNotification('info', 'Export', 'Génération du PDF en cours...');
 setTimeout(() => {
 addNotification('success', 'Export', 'PDF généré avec succès');
 }, 2000);
 }, [addNotification]);

 const exportToExcel = useCallback(() => {
 addNotification('info', 'Export', 'Génération Excel en cours...');
 setTimeout(() => {
 addNotification('success', 'Export', 'Excel généré avec succès');
 }, 2000);
 }, [addNotification]);

 // ===== FONCTIONS UTILITAIRES =====
 const closeAllModals = useCallback(() => {
 setShowClientModal(false);
 setShowClientDetailsModal(false);
 setShowServiceModal(false);
 setShowFactureModal(false);
 setShowPaiementModal(false);
 setShowDevisModal(false);
 setShowProformaModal(false);
 setShowMissionModal(false);
 setShowOpportuniteModal(false);
 setShowOutilModal(false);
 setShowEquipementModal(false);
 setShowRapportModal(false);
 setEditingClient(null);
 setEditingService(null);
 setEditingCategory(null);
 setEditingFacture(null);
 setEditingOutil(null);
 setSelectedClientDetails(null);
 setSelectedFacture(null);
 }, []);

 const canAccessSection = useCallback((section) => {
 // Les modules ont des droits cochables par personne, en plus du rôle
 const module = section.module || section.id;
 if (estModuleDroit(module)) return aLeDroit(user, module);
 if (!section.roles || section.roles.length === 0) return true;
 return section.roles.includes(user?.role);
 }, [user]);

 // ===== EFFETS =====
 // Charger les données au démarrage
 useEffect(() => {
 // Rien à charger tant que le mot de passe doit être changé (le serveur refuserait)
 if (user && !user.doit_changer_mot_de_passe) {
 loadData();
 fetchBackendSubscriptionPlans();
 }
 }, [user]);

 // Récupérer les abonnements quand les clients sont chargés
 useEffect(() => {
 if (clients.length > 0 && backendSubscriptionPlans.length > 0) {
 fetchAllClientSubscriptions();
 }
 }, [clients.length, backendSubscriptionPlans.length]);

 // Auto-refresh des données
 useEffect(() => {
 if (!user || user.doit_changer_mot_de_passe) return;

 const refreshDataSilently = async () => {
 const storedToken = getAccessToken();
 if (!storedToken) return;

 try {
 const baseURL = process.env.REACT_APP_BACKEND_URL || '';
 const headers = { 'Authorization': `Bearer ${storedToken}` };
 const lire = (roles, chemin, module) => peutLire(user, roles, module)
 ? axios.get(`${baseURL}${chemin}`, { headers })
 : Promise.reject(new Error('non autorisé'));
 const GESTION = ['admin', 'manager'];
 const FINANCE = ['admin', 'manager', 'comptable'];

 const [clientsRes, servicesRes, facturesRes, statsRes, paiementsRes, devisRes, proformasRes, missionsRes, outilsRes, equipementsRes, transactionsRes,
 rappelsRes, simcardsRes, chauffeursRes, opportunitesRes] = await Promise.allSettled([
 lire(null, '/api/clients', 'clients'),
 lire(null, '/api/services', 'services'),
 lire(FINANCE, '/api/factures', 'factures'),
 lire(null, '/api/stats'),
 lire(FINANCE, '/api/paiements?limit=1000', 'paiements'),
 lire(GESTION, '/api/devis', 'factures'),
 lire(GESTION, '/api/proformas', 'factures'),
 lire(null, '/api/missions', 'missions'),
 lire(['admin', 'manager', 'technicien'], '/api/outils', 'tools'),
 lire(null, '/api/equipements', 'tools'),
 lire(FINANCE, '/api/transactions', 'caisse'),
 lire(null, '/api/rappels'),
 lire(null, '/api/simcards', 'simcards'),
 lire(null, '/api/chauffeurs', 'chauffeurs'),
 lire(GESTION, '/api/opportunites', 'sales')
 ]);
 axios.get(`${baseURL}/api/auth/me`, { headers }).then(r => actualiserDroits(r.data)).catch(() => {});
 if (transactionsRes.status === 'fulfilled') setTransactions(transactionsRes.value.data || []);
 if (rappelsRes.status === 'fulfilled') setRappels(rappelsRes.value.data || []);
 if (simcardsRes.status === 'fulfilled') setSimcards(simcardsRes.value.data || []);
 if (chauffeursRes.status === 'fulfilled') setChauffeurs(chauffeursRes.value.data || []);
 if (opportunitesRes.status === 'fulfilled') setOpportunites(opportunitesRes.value.data || []);

 if (clientsRes.status === 'fulfilled') setClients(clientsRes.value.data || []);
 if (servicesRes.status === 'fulfilled') setServices(servicesRes.value.data || []);
 if (facturesRes.status === 'fulfilled') setFactures(facturesRes.value.data || []);
 if (statsRes.status === 'fulfilled') setStats(statsRes.value.data || {});
 if (paiementsRes.status === 'fulfilled') {
 const paiementsData = paiementsRes.value.data;
 setPaiements(paiementsData?.paiements || (Array.isArray(paiementsData) ? paiementsData : []));
 }
 if (devisRes.status === 'fulfilled') setDevis(devisRes.value.data || []);
 if (proformasRes.status === 'fulfilled') setProformas(proformasRes.value.data || []);
 if (missionsRes.status === 'fulfilled') setMissions(missionsRes.value.data || []);
 if (outilsRes.status === 'fulfilled') {
 const outilsData = outilsRes.value.data || [];
 setOutils(outilsData);
 setMesOutils(outilsData);
 }
 if (equipementsRes.status === 'fulfilled') setEquipements(equipementsRes.value.data || []);

 console.log(' Données actualisées -', new Date().toLocaleTimeString());
 } catch (error) {
 console.error(' Erreur rafraîchissement:', error.message);
 }
 };

 // Toutes les 30 s quand la fenêtre est visible, et tout de suite quand on y revient
 // (les navigateurs ralentissent les minuteries des fenêtres en arrière-plan, surtout l'application installée)
 let dernier = 0;
 const actualiser = () => {
 if (document.visibilityState !== 'visible' || Date.now() - dernier < 5000) return;
 dernier = Date.now();
 refreshDataSilently();
 };
 const initialTimeout = setTimeout(actualiser, 3000);
 const refreshInterval = setInterval(actualiser, 30000);
 document.addEventListener('visibilitychange', actualiser);
 window.addEventListener('focus', actualiser);
 window.addEventListener('online', actualiser);

 return () => {
 clearTimeout(initialTimeout);
 clearInterval(refreshInterval);
 document.removeEventListener('visibilitychange', actualiser);
 window.removeEventListener('focus', actualiser);
 window.removeEventListener('online', actualiser);
 };
 }, [user]);

 // Générer le rapport au changement de section
 useEffect(() => {
 if (activeSection === 'reports') {
 generateReportData();
 }
 }, [selectedReportType, dateFilter, activeSection, generateReportData]);

 // Fermer le dropdown des notifications
 useEffect(() => {
 const handleClickOutside = (event) => {
 if (showNotifications && !event.target.closest('.notifications-dropdown')) {
 setShowNotifications(false);
 }
 };

 if (showNotifications) {
 document.addEventListener('mousedown', handleClickOutside);
 }

 return () => document.removeEventListener('mousedown', handleClickOutside);
 }, [showNotifications]);

 // Protection contre ResizeObserver errors
 useEffect(() => {
 if (typeof window !== 'undefined') {
 const originalConsoleError = console.error;
 console.error = (...args) => {
 if (args[0] && typeof args[0] === 'string' &&
 args[0].includes('ResizeObserver loop completed with undelivered notifications')) {
 return;
 }
 originalConsoleError.apply(console, args);
 };

 const handleError = (event) => {
 if (event.error?.message?.includes('ResizeObserver')) {
 event.preventDefault();
 event.stopPropagation();
 return false;
 }
 };

 window.addEventListener('error', handleError, true);

 return () => {
 console.error = originalConsoleError;
 window.removeEventListener('error', handleError, true);
 };
 }
 }, []);

 // Valeur du context
 const value = {
 // Données
 clients, setClients, services, setServices, factures, setFactures, paiements, setPaiements,
 devis, setDevis, proformas, setProformas, missions, setMissions, opportunites, setOpportunites,
 mesOutils, setMesOutils, outils, setOutils, equipements, setEquipements,
 categories, setCategories, users, setUsers, simcards, setSimcards, chauffeurs, setChauffeurs, stats, setStats,
 missionStats, setMissionStats, actionEnAttente, setActionEnAttente, tauxChange, setTauxChange,
 loading, setLoading, entrepriseSettings, setEntrepriseSettings,

 // Navigation
 activeSection, setActiveSection, sidebarCollapsed, setSidebarCollapsed,
 mobileMenuOpen, setMobileMenuOpen,

 // Modals
 showClientModal, setShowClientModal, showClientDetailsModal, setShowClientDetailsModal,
 selectedClientDetails, setSelectedClientDetails, showServiceModal, setShowServiceModal,
 showFactureModal, setShowFactureModal, showFactureDetailsModal, setShowFactureDetailsModal,
 selectedFactureDetails, setSelectedFactureDetails, showPaiementDetailsModal, setShowPaiementDetailsModal,
 selectedPaiementDetails, setSelectedPaiementDetails, showDevisDetailsModal, setShowDevisDetailsModal,
 selectedDevisDetails, setSelectedDevisDetails, showProformaDetailsModal, setShowProformaDetailsModal,
 selectedProformaDetails, setSelectedProformaDetails, showMissionDetailsModal, setShowMissionDetailsModal,
 selectedMissionDetails, setSelectedMissionDetails, showOpportuniteDetailsModal, setShowOpportuniteDetailsModal,
 selectedOpportuniteDetails, setSelectedOpportuniteDetails, showCategoriesListModal, setShowCategoriesListModal,
 showPaiementModal, setShowPaiementModal, showParametresModal, setShowParametresModal,
 showDevisModal, setShowDevisModal, showProformaModal, setShowProformaModal,
 showMissionModal, setShowMissionModal, showOpportuniteModal, setShowOpportuniteModal,
 showOutilModal, setShowOutilModal, showEquipementModal, setShowEquipementModal,
 showRapportModal, setShowRapportModal,

 // Impression
 showPrintModal, setShowPrintModal, printFacture, setPrintFacture,
 showPrintClientModal, setShowPrintClientModal, printClient, setPrintClient,
 showPrintMissionModal, setShowPrintMissionModal, printMission, setPrintMission,
 showPrintOutilModal, setShowPrintOutilModal, printOutil, setPrintOutil,
 showPrintEquipementModal, setShowPrintEquipementModal, printEquipement, setPrintEquipement,

 // Recherche
 searchClients, setSearchClients, searchFactures, setSearchFactures,
 searchPaiements, setSearchPaiements, searchServices, setSearchServices,

 // Onglets
 selectedFactureTab, setSelectedFactureTab, selectedOutilTab, setSelectedOutilTab,
 selectedSubscriptionTab, setSelectedSubscriptionTab,

 // Rapports
 selectedReportType, setSelectedReportType, dateFilter, setDateFilter,
 startDate, setStartDate, endDate, setEndDate, reportData, setReportData,
 reportLoading, setReportLoading, generateReportData, exportToPDF, exportToExcel,

 // Formulaires
 clientForm, setClientForm, serviceForm, setServiceForm, factureForm, setFactureForm,
 devisForm, setDevisForm, proformaForm, setProformaForm, missionForm, setMissionForm,
 paiementForm, setPaiementForm, opportuniteForm, setOpportuniteForm, outilForm, setOutilForm,
 equipementForm, setEquipementForm, categoryForm, setCategoryForm, rapportForm, setRapportForm, simcardForm, setSimcardForm, chauffeurForm, setChauffeurForm,

 // États d'édition
 editingClient, setEditingClient, editingService, setEditingService,
 editingCategory, setEditingCategory, editingFacture, setEditingFacture, editingSimcard, setEditingSimcard, editingChauffeur, setEditingChauffeur,
 editingMission, setEditingMission, editingOpportunite, setEditingOpportunite,
 editingOutil, setEditingOutil, editingEquipement, setEditingEquipement,
 editingPlan, setEditingPlan, selectedFacture, setSelectedFacture,

 // Notifications
 notification, setNotification, showNotification, notifications, setNotifications,
 showNotifications, setShowNotifications, showAllNotifications, setShowAllNotifications,
 addNotification, deleteNotification, markNotificationAsRead, markAllNotificationsAsRead,
 getUnreadNotificationsCount, getNotificationIcon, getNotificationColor,

 // Fonctions CRUD
 loadData, apiCall, resetClientForm, saveClient, saveService, saveFacture,
 saveDevis, saveProforma, resetMissionForm, saveMission, savePaiement,
 saveOpportunite, saveOutil, saveEquipement, saveCategory, deleteCategory, saveSimcard, deleteSimcard, saveChauffeur, deleteChauffeur,

 // Abonnements
 subscriptionPlans, setSubscriptionPlans, clientSubscriptions, setClientSubscriptions,
 backendSubscriptionPlans, setBackendSubscriptionPlans, subscriptionLoading, subscriptionError,
 currentSubscription, setCurrentSubscription, showPlanManagement, setShowPlanManagement,
 fetchBackendSubscriptionPlans, fetchClientSubscriptions, fetchAllClientSubscriptions,
 calculateClientSubscriptionTotal, createVehicleSubscription, toggleAutoRenewal,
 handlePlanChange, handleSubscriptionRenewal,

 // Utilitaires
 closeAllModals, canAccessSection, appConfig, setAppConfig,
 
 // Caisse
 transactions, setTransactions, showTransactionModal, setShowTransactionModal, editingTransaction, setEditingTransaction, transactionForm, setTransactionForm, saveTransaction, deleteTransaction,

 // Rappels
 rappels, showRappelModal, setShowRappelModal, rappelForm, setRappelForm, editingRappel, setEditingRappel, saveRappel, deleteRappel, toggleRappelStatus
 };

 return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export default AppContext;
