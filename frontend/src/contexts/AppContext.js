import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from './AuthContext';
import { useLanguage } from './LanguageContext';

const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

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
  const { user, accessToken } = useAuth();
  const { t } = useLanguage();

  // ===== ÉTATS DE DONNÉES =====
  const [clients, setClients] = useState([]);
  const [services, setServices] = useState([]);
  const [factures, setFactures] = useState([]);
  const [devis, setDevis] = useState([]);
  const [proformas, setProformas] = useState([]);
  const [missions, setMissions] = useState([]);
  const [paiements, setPaiements] = useState([]);
  const [opportunites, setOpportunites] = useState([]);
  const [mesOutils, setMesOutils] = useState([]);
  const [equipements, setEquipements] = useState([]);
  const [categories, setCategories] = useState([]);
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({});
  const [missionStats, setMissionStats] = useState({ total: 0, planifiees: 0, en_cours: 0, terminees: 0 });
  const [tauxChange, setTauxChange] = useState({ taux_change_actuel: 2800 });
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState({});

  // ===== ÉTATS DES NOTIFICATIONS =====
  const [notification, setNotification] = useState(null);
  const [notifications, setNotifications] = useState([]);

  // ===== ÉTATS DES FORMULAIRES =====
  const [clientForm, setClientForm] = useState({
    nom: '', postnom: '', prenom: '', email: '', telephone: '', adresse: '', ville: 'Kinshasa',
    code_postal: '', pays: 'RDC', devise_preferee: 'USD',
    vehicules: [{ marque: '', modele: '', numero_chassis: '', plaque: '', formule: 'basic' }]
  });
  const [serviceForm, setServiceForm] = useState({ nom: '', description: '', prix_usd: '', prix_fc: '', categorie_id: '', duree_estimee: '' });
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
    autres: '', client_id: '', technicien_id: '', statut: 'planifiee', outils_assignes: []
  });
  const [paiementForm, setPaiementForm] = useState({
    facture_id: '', montant: '', devise: 'USD', methode_paiement: 'especes', reference_transaction: '', notes: ''
  });
  const [opportuniteForm, setOpportuniteForm] = useState({
    titre: '', description: '', client_id: '', valeur_estimee_usd: '', probabilite: 50, etape: 'prospect', notes: ''
  });
  const [outilForm, setOutilForm] = useState({
    nom: '', description: '', numero_serie: '', quantite_stock: 0, prix_unitaire_usd: '', fournisseur: '', date_achat: '', statut: 'disponible'
  });
  const [equipementForm, setEquipementForm] = useState({
    nom: '', description: '', numero_serie: '', quantite_stock: 0, prix_unitaire_usd: '', fournisseur: '', date_achat: '', statut: 'disponible'
  });
  const [categoryForm, setCategoryForm] = useState({ nom: '', description: '' });

  // ===== ÉTATS D'ÉDITION =====
  const [editingClient, setEditingClient] = useState(null);
  const [editingService, setEditingService] = useState(null);
  const [editingFacture, setEditingFacture] = useState(null);
  const [editingMission, setEditingMission] = useState(null);
  const [editingOpportunite, setEditingOpportunite] = useState(null);
  const [editingOutil, setEditingOutil] = useState(null);
  const [editingEquipement, setEditingEquipement] = useState(null);

  // ===== ÉTATS DES ABONNEMENTS =====
  const [subscriptionPlans, setSubscriptionPlans] = useState([
    { id: 'basic', name: 'Basique', price: 220, features: ['Jusqu\'à 5 véhicules', 'Support basique'], vehicleLimit: 5, color: 'blue' },
    { id: 'standard', name: 'Standard', price: 250, features: ['Jusqu\'à 15 véhicules', 'Support prioritaire'], vehicleLimit: 15, color: 'green' },
    { id: 'premium', name: 'Premium', price: 350, features: ['Véhicules illimités', 'Support 24/7'], vehicleLimit: null, color: 'purple' }
  ]);
  const [clientSubscriptions, setClientSubscriptions] = useState({});
  const [backendSubscriptionPlans, setBackendSubscriptionPlans] = useState([]);
  const [subscriptionLoading, setSubscriptionLoading] = useState(false);
  const [subscriptionError, setSubscriptionError] = useState(null);

  // ===== FONCTIONS DE NOTIFICATION =====
  const showNotification = useCallback((message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  }, []);

  const addNotification = useCallback((type, title, message) => {
    const id = Date.now();
    setNotifications(prev => [...prev, { id, type, title, message, read: false }]);
  }, []);

  const deleteNotification = useCallback((id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);

  const markAllNotificationsAsRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  }, []);

  // ===== FONCTION DE CHARGEMENT DES DONNÉES =====
  const loadData = useCallback(async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      const [
        clientsRes, servicesRes, facturesRes, statsRes, tauxRes, categoriesRes,
        usersRes, paiementsRes, devisRes, proformasRes, missionsRes,
        opportunitesRes, outilsRes, equipementsRes, settingsRes
      ] = await Promise.allSettled([
        api.get('/api/clients'),
        api.get('/api/services'),
        api.get('/api/factures'),
        api.get('/api/stats'),
        api.get('/api/taux-change'),
        api.get('/api/categories'),
        api.get('/api/users'),
        api.get('/api/paiements'),
        api.get('/api/devis'),
        api.get('/api/proformas'),
        api.get('/api/missions'),
        api.get('/api/opportunites'),
        api.get('/api/outils'),
        api.get('/api/equipements'),
        api.get('/api/settings')
      ]);

      if (clientsRes.status === 'fulfilled') setClients(clientsRes.value.data || []);
      if (servicesRes.status === 'fulfilled') setServices(servicesRes.value.data || []);
      if (facturesRes.status === 'fulfilled') setFactures(facturesRes.value.data || []);
      if (statsRes.status === 'fulfilled') setStats(statsRes.value.data || {});
      if (tauxRes.status === 'fulfilled') setTauxChange(tauxRes.value.data || { taux_change_actuel: 2800 });
      if (categoriesRes.status === 'fulfilled') setCategories(categoriesRes.value.data || []);
      if (usersRes.status === 'fulfilled') setUsers(usersRes.value.data || []);
      if (paiementsRes.status === 'fulfilled') setPaiements(paiementsRes.value.data || []);
      if (devisRes.status === 'fulfilled') setDevis(devisRes.value.data || []);
      if (proformasRes.status === 'fulfilled') setProformas(proformasRes.value.data || []);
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
      if (outilsRes.status === 'fulfilled') setMesOutils(outilsRes.value.data || []);
      if (equipementsRes.status === 'fulfilled') setEquipements(equipementsRes.value.data || []);
      if (settingsRes.status === 'fulfilled') setSettings(settingsRes.value.data || {});

    } catch (error) {
      console.error('Erreur chargement données:', error);
      showNotification('Erreur lors du chargement des données', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, showNotification]);

  // ===== FONCTIONS CRUD CLIENTS =====
  const resetClientForm = useCallback(() => {
    setClientForm({
      nom: '', postnom: '', prenom: '', email: '', telephone: '', adresse: '', ville: 'Kinshasa',
      code_postal: '', pays: 'RDC', devise_preferee: 'USD',
      vehicules: [{ marque: '', modele: '', numero_chassis: '', plaque: '', formule: 'basic' }]
    });
  }, []);

  const saveClient = useCallback(async (e) => {
    e.preventDefault();
    try {
      if (editingClient) {
        await api.put(`/api/clients/${editingClient.id}`, clientForm);
      } else {
        const vehiculesWithFormules = clientForm.vehicules?.filter(v => v.formule && v.marque && v.modele) || [];
        if (vehiculesWithFormules.length > 0) {
          await fetch(`${API_URL}/api/clients/with-proforma`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('accessToken')}` },
            body: JSON.stringify(clientForm)
          });
        } else {
          await api.post('/api/clients', clientForm);
        }
      }
      resetClientForm();
      setEditingClient(null);
      loadData();
      showNotification(editingClient ? t('msg.clientUpdated') : t('msg.clientCreated'));
      return true;
    } catch (error) {
      console.error('Erreur sauvegarde client:', error);
      addNotification('error', 'Erreur', 'Erreur lors de la sauvegarde du client');
      return false;
    }
  }, [clientForm, editingClient, resetClientForm, loadData, showNotification, addNotification, t]);

  // ===== FONCTIONS CRUD SERVICES =====
  const saveService = useCallback(async (e) => {
    e.preventDefault();
    try {
      const serviceData = {
        ...serviceForm,
        prix_usd: parseFloat(serviceForm.prix_usd) || 0,
        prix_fc: parseFloat(serviceForm.prix_fc) || 0
      };
      if (editingService) {
        await api.put(`/api/services/${editingService.id}`, serviceData);
      } else {
        await api.post('/api/services', serviceData);
      }
      setServiceForm({ nom: '', description: '', prix_usd: '', prix_fc: '', categorie_id: '', duree_estimee: '' });
      setEditingService(null);
      loadData();
      showNotification(editingService ? 'Service modifié' : 'Service créé');
      return true;
    } catch (error) {
      console.error('Erreur sauvegarde service:', error);
      showNotification('Erreur lors de la sauvegarde', 'error');
      return false;
    }
  }, [serviceForm, editingService, loadData, showNotification]);

  // ===== FONCTIONS CRUD FACTURES =====
  const saveFacture = useCallback(async (e) => {
    e.preventDefault();
    try {
      const factureData = { ...factureForm, items: factureForm.items.filter(item => item.service_id && item.quantite > 0) };
      if (editingFacture) {
        await api.put(`/api/factures/${editingFacture.id}`, factureData);
      } else {
        await api.post('/api/factures', factureData);
      }
      setFactureForm({ client_id: '', items: [{ service_id: '', quantite: 1, prix_unitaire: '', description: '' }], devise: 'USD', notes: '', numero: '' });
      setEditingFacture(null);
      loadData();
      showNotification(editingFacture ? 'Facture modifiée' : 'Facture créée');
      return true;
    } catch (error) {
      console.error('Erreur sauvegarde facture:', error);
      showNotification('Erreur lors de la sauvegarde', 'error');
      return false;
    }
  }, [factureForm, editingFacture, loadData, showNotification]);

  // ===== FONCTIONS CRUD DEVIS =====
  const saveDevis = useCallback(async (e) => {
    e.preventDefault();
    try {
      const devisData = { ...devisForm, items: devisForm.items.filter(item => item.service_id && item.quantite > 0), validite_jours: parseInt(devisForm.validite_jours) || 30 };
      await api.post('/api/devis', devisData);
      setDevisForm({ client_id: '', items: [{ service_id: '', quantite: 1, prix_unitaire: '', description: '' }], devise: 'USD', notes: '', validite_jours: 30 });
      loadData();
      showNotification('Devis créé avec succès');
      return true;
    } catch (error) {
      console.error('Erreur sauvegarde devis:', error);
      showNotification('Erreur lors de la sauvegarde', 'error');
      return false;
    }
  }, [devisForm, loadData, showNotification]);

  // ===== FONCTIONS CRUD PROFORMAS =====
  const saveProforma = useCallback(async (e) => {
    e.preventDefault();
    try {
      const proformaData = { ...proformaForm, items: proformaForm.items.filter(item => item.service_id && item.quantite > 0), validite_jours: parseInt(proformaForm.validite_jours) || 30 };
      await api.post('/api/proformas', proformaData);
      setProformaForm({ client_id: '', items: [{ service_id: '', quantite: 1, prix_unitaire: '', description: '' }], devise: 'USD', notes: '', validite_jours: 30 });
      loadData();
      showNotification('Proforma créé avec succès');
      return true;
    } catch (error) {
      console.error('Erreur sauvegarde proforma:', error);
      showNotification('Erreur lors de la sauvegarde', 'error');
      return false;
    }
  }, [proformaForm, loadData, showNotification]);

  // ===== FONCTIONS CRUD MISSIONS =====
  const resetMissionForm = useCallback(() => {
    setMissionForm({
      titre: '', province: '', pays: '', nombre_jours: 1, installation: '', equipement: '',
      vehicule: '', moto: '', rapport_installation: '', rapport_mission: '', outil_installation: '',
      autres: '', client_id: '', technicien_id: '', statut: 'planifiee', outils_assignes: []
    });
  }, []);

  const saveMission = useCallback(async (e) => {
    e.preventDefault();
    try {
      const missionData = { ...missionForm, nombre_jours: parseInt(missionForm.nombre_jours) || 1 };
      if (editingMission) {
        await api.put(`/api/missions/${editingMission.id}`, missionData);
      } else {
        await api.post('/api/missions', missionData);
      }
      resetMissionForm();
      setEditingMission(null);
      loadData();
      showNotification(editingMission ? 'Mission modifiée' : 'Mission créée');
      return true;
    } catch (error) {
      console.error('Erreur sauvegarde mission:', error);
      showNotification('Erreur lors de la sauvegarde', 'error');
      return false;
    }
  }, [missionForm, editingMission, resetMissionForm, loadData, showNotification]);

  // ===== FONCTIONS CRUD PAIEMENTS =====
  const savePaiement = useCallback(async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/paiements', paiementForm);
      setPaiementForm({ facture_id: '', montant: '', devise: 'USD', methode_paiement: 'especes', reference_transaction: '', notes: '' });
      loadData();
      showNotification('Paiement enregistré');
      return true;
    } catch (error) {
      console.error('Erreur sauvegarde paiement:', error);
      showNotification('Erreur lors de la sauvegarde', 'error');
      return false;
    }
  }, [paiementForm, loadData, showNotification]);

  // ===== FONCTIONS CRUD OPPORTUNITES =====
  const saveOpportunite = useCallback(async (e) => {
    e.preventDefault();
    try {
      const opportuniteData = { ...opportuniteForm, valeur_estimee_usd: parseFloat(opportuniteForm.valeur_estimee_usd) || 0, probabilite: parseInt(opportuniteForm.probabilite) || 0 };
      if (editingOpportunite) {
        await api.put(`/api/opportunites/${editingOpportunite.id}`, opportuniteData);
      } else {
        await api.post('/api/opportunites', opportuniteData);
      }
      setOpportuniteForm({ titre: '', description: '', client_id: '', valeur_estimee_usd: '', probabilite: 50, etape: 'prospect', notes: '' });
      setEditingOpportunite(null);
      loadData();
      showNotification(editingOpportunite ? 'Opportunité modifiée' : 'Opportunité créée');
      return true;
    } catch (error) {
      console.error('Erreur sauvegarde opportunité:', error);
      showNotification('Erreur lors de la sauvegarde', 'error');
      return false;
    }
  }, [opportuniteForm, editingOpportunite, loadData, showNotification]);

  // ===== FONCTIONS CRUD OUTILS =====
  const saveOutil = useCallback(async (e) => {
    e.preventDefault();
    try {
      const outilData = { ...outilForm, quantite_stock: parseInt(outilForm.quantite_stock) || 0, prix_unitaire_usd: parseFloat(outilForm.prix_unitaire_usd) || 0, user_id: user?.id };
      if (editingOutil) {
        await api.put(`/api/outils/${editingOutil.id}`, outilData);
      } else {
        await api.post('/api/outils', outilData);
      }
      setOutilForm({ nom: '', description: '', numero_serie: '', quantite_stock: 0, prix_unitaire_usd: '', fournisseur: '', date_achat: '', statut: 'disponible' });
      setEditingOutil(null);
      loadData();
      showNotification(editingOutil ? 'Outil modifié' : 'Outil créé');
      return true;
    } catch (error) {
      console.error('Erreur sauvegarde outil:', error);
      showNotification('Erreur lors de la sauvegarde', 'error');
      return false;
    }
  }, [outilForm, editingOutil, user, loadData, showNotification]);

  // ===== FONCTIONS CRUD EQUIPEMENTS =====
  const saveEquipement = useCallback(async (e) => {
    e.preventDefault();
    try {
      const equipementData = { ...equipementForm, quantite_stock: parseInt(equipementForm.quantite_stock) || 0, prix_unitaire_usd: parseFloat(equipementForm.prix_unitaire_usd) || 0 };
      if (editingEquipement) {
        await api.put(`/api/equipements/${editingEquipement.id}`, equipementData);
      } else {
        await api.post('/api/equipements', equipementData);
      }
      setEquipementForm({ nom: '', description: '', numero_serie: '', quantite_stock: 0, prix_unitaire_usd: '', fournisseur: '', date_achat: '', statut: 'disponible' });
      setEditingEquipement(null);
      loadData();
      showNotification(editingEquipement ? 'Équipement modifié' : 'Équipement créé');
      return true;
    } catch (error) {
      console.error('Erreur sauvegarde équipement:', error);
      showNotification('Erreur lors de la sauvegarde', 'error');
      return false;
    }
  }, [equipementForm, editingEquipement, loadData, showNotification]);

  // ===== FONCTIONS CRUD CATEGORIES =====
  const saveCategory = useCallback(async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/categories', categoryForm);
      setCategoryForm({ nom: '', description: '' });
      loadData();
      showNotification('Catégorie créée');
      return true;
    } catch (error) {
      console.error('Erreur sauvegarde catégorie:', error);
      showNotification('Erreur lors de la sauvegarde', 'error');
      return false;
    }
  }, [categoryForm, loadData, showNotification]);

  const deleteCategory = useCallback(async (categoryId) => {
    try {
      await api.delete(`/api/categories/${categoryId}`);
      loadData();
      showNotification('Catégorie supprimée');
    } catch (error) {
      console.error('Erreur suppression catégorie:', error);
      showNotification('Erreur lors de la suppression', 'error');
    }
  }, [loadData, showNotification]);

  // ===== FONCTIONS ABONNEMENTS =====
  const fetchBackendSubscriptionPlans = useCallback(async () => {
    try {
      setSubscriptionLoading(true);
      const response = await fetch(`${API_URL}/api/subscription-plans`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('accessToken')}` }
      });
      if (response.ok) {
        const plans = await response.json();
        setBackendSubscriptionPlans(plans);
      }
    } catch (error) {
      console.warn('Erreur récupération plans:', error);
    } finally {
      setSubscriptionLoading(false);
    }
  }, []);

  const fetchClientSubscriptions = useCallback(async (clientId) => {
    try {
      const response = await fetch(`${API_URL}/api/clients/${clientId}/subscriptions`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('accessToken')}` }
      });
      if (response.ok) {
        const data = await response.json();
        setClientSubscriptions(prev => ({ ...prev, [clientId]: data }));
        return data;
      }
    } catch (error) {
      console.error('Erreur récupération abonnements:', error);
    }
    return null;
  }, []);

  const calculateClientSubscriptionTotal = useCallback((clientId) => {
    const clientSub = clientSubscriptions[clientId];
    if (!clientSub) return { monthly_usd: 0, monthly_fc: 0, annual_usd: 0, annual_fc: 0, active_subscriptions: 0 };
    
    if (clientSub.total_monthly_usd !== undefined) {
      return {
        monthly_usd: clientSub.total_monthly_usd || 0,
        monthly_fc: clientSub.total_monthly_fc || 0,
        annual_usd: (clientSub.total_monthly_usd || 0) * 12,
        annual_fc: (clientSub.total_monthly_fc || 0) * 12,
        active_subscriptions: clientSub.subscriptions?.filter(s => s.status === 'active').length || 0
      };
    }
    
    const activeSubscriptions = clientSub.subscriptions?.filter(s => s.status === 'active') || [];
    let totalUSD = 0, totalFC = 0;
    activeSubscriptions.forEach(sub => {
      totalUSD += sub.plan?.price_usd || 0;
      totalFC += sub.plan?.price_fc || 0;
    });
    
    return { monthly_usd: totalUSD, monthly_fc: totalFC, annual_usd: totalUSD * 12, annual_fc: totalFC * 12, active_subscriptions: activeSubscriptions.length };
  }, [clientSubscriptions]);

  // Charger les données au démarrage
  useEffect(() => {
    if (user) {
      loadData();
      fetchBackendSubscriptionPlans();
    }
  }, [user, loadData, fetchBackendSubscriptionPlans]);

  // Valeur du context
  const value = {
    // Données
    clients, services, factures, devis, proformas, missions, paiements, opportunites,
    mesOutils, equipements, categories, users, stats, missionStats, tauxChange, settings,
    loading,
    
    // Formulaires
    clientForm, setClientForm, serviceForm, setServiceForm, factureForm, setFactureForm,
    devisForm, setDevisForm, proformaForm, setProformaForm, missionForm, setMissionForm,
    paiementForm, setPaiementForm, opportuniteForm, setOpportuniteForm, outilForm, setOutilForm,
    equipementForm, setEquipementForm, categoryForm, setCategoryForm,
    
    // États d'édition
    editingClient, setEditingClient, editingService, setEditingService, editingFacture, setEditingFacture,
    editingMission, setEditingMission, editingOpportunite, setEditingOpportunite,
    editingOutil, setEditingOutil, editingEquipement, setEditingEquipement,
    
    // Notifications
    notification, showNotification, notifications, addNotification, deleteNotification, markAllNotificationsAsRead,
    
    // Fonctions CRUD
    loadData, resetClientForm, saveClient, saveService, saveFacture, saveDevis, saveProforma,
    resetMissionForm, saveMission, savePaiement, saveOpportunite, saveOutil, saveEquipement,
    saveCategory, deleteCategory,
    
    // Abonnements
    subscriptionPlans, setSubscriptionPlans, clientSubscriptions, backendSubscriptionPlans,
    subscriptionLoading, subscriptionError, fetchBackendSubscriptionPlans, fetchClientSubscriptions,
    calculateClientSubscriptionTotal
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export default AppContext;
