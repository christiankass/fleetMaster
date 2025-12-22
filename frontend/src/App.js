import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import { LanguageProvider, useLanguage } from './contexts/LanguageContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './components/Login';
import UserManagement from './components/UserManagement';
import Settings from './components/Settings';
import ThemeToggle from './components/ThemeToggle';
import LanguageSelector from './components/LanguageSelector';
import PrintableInvoice from './components/PrintableInvoice';
import PrintableClient from './components/PrintableClient';
import PrintableMission from './components/PrintableMission';
import PrintableOutil from './components/PrintableOutil';
import PrintableEquipement from './components/PrintableEquipement';
import axios from 'axios';

// Constantes pour l'automobile
const MARQUES_AUTOMOBILES = [
  "Acura", "Alfa Romeo", "Aston Martin", "Audi", "Bentley", "BMW", "Bugatti", "Buick", 
  "Cadillac", "Chevrolet", "Chrysler", "Citroën", "Dacia", "Daewoo", "Daihatsu", 
  "Dodge", "Ferrari", "Fiat", "Ford", "Genesis", "GMC", "Honda", "Hyundai", "Infiniti",
  "Isuzu", "Jaguar", "Jeep", "Kia", "Lamborghini", "Land Rover", "Lexus", "Lincoln",
  "Lotus", "Maserati", "Mazda", "McLaren", "Mercedes-Benz", "Mini", "Mitsubishi", 
  "Nissan", "Opel", "Peugeot", "Porsche", "Ram", "Renault", "Rolls-Royce", "Saab",
  "Seat", "Skoda", "Subaru", "Suzuki", "Tesla", "Toyota", "Volkswagen", "Volvo"
];

const MODELES_POPULAIRES = [
  "Accord", "Altima", "Camry", "Civic", "Corolla", "Cruze", "Elantra", "Equinox", 
  "Escape", "Explorer", "F-150", "Fusion", "Impreza", "Malibu", "Maxima", "Optima",
  "Outback", "Passat", "Pilot", "Prius", "Rav4", "Sentra", "Silverado", "Sonata",
  "Tucson", "CX-5", "CR-V", "Highlander", "Jetta", "Legacy", "Murano",
  "Pathfinder", "Rogue", "Santa Fe", "Sienna", "Tacoma", "Tundra", "Versa", "X-Trail"
];

const FORMULES_SERVICE = ["Basic", "Standard", "Premium"];

const AppContent = () => {
  const { user, logout, accessToken } = useAuth();
  const { t, language, changeLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  
  // États pour le menu latéral fixe et mobile
  const [activeSection, setActiveSection] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  // États de données
  const [clients, setClients] = useState([]);
  const [services, setServices] = useState([]);
  const [factures, setFactures] = useState([]);
  const [proformas, setProformas] = useState([]);
  const [missions, setMissions] = useState([]);
  const [mesOutils, setMesOutils] = useState([]);
  const [categories, setCategories] = useState([]);
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({});
  const [missionStats, setMissionStats] = useState({ total: 0, planifiees: 0, en_cours: 0, terminees: 0 });
  const [tauxChange, setTauxChange] = useState({ taux_change_actuel: 2800 });
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState(null);

  // Modal states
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
  const [showCategoriesListModal, setShowCategoriesListModal] = useState(false); // Modal pour voir et gérer les catégories
  const [showPaiementModal, setShowPaiementModal] = useState(false);
  const [showParametresModal, setShowParametresModal] = useState(false); // Modal pour les paramètres
  const [showDevisModal, setShowDevisModal] = useState(false);
  const [showProformaModal, setShowProformaModal] = useState(false);
  const [showMissionModal, setShowMissionModal] = useState(false);
  const [showOpportuniteModal, setShowOpportuniteModal] = useState(false);
  const [showOutilModal, setShowOutilModal] = useState(false);
  const [showEquipementModal, setShowEquipementModal] = useState(false);
  const [showRapportModal, setShowRapportModal] = useState(false);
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
  
  // États pour les rapports
  const [selectedReportType, setSelectedReportType] = useState('overview');
  const [dateFilter, setDateFilter] = useState('thisMonth');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reportData, setReportData] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);

  // États pour les abonnements
  const [subscriptionPlans, setSubscriptionPlans] = useState([
    { 
      id: 'basic', 
      name: 'Basique', 
      price: 220, 
      features: ['Jusqu\'à 5 véhicules', 'Support basique', 'Rapports mensuels'],
      vehicleLimit: 5,
      color: 'blue'
    },
    { 
      id: 'standard', 
      name: 'Standard', 
      price: 250, 
      features: ['Jusqu\'à 15 véhicules', 'Support prioritaire', 'Rapports hebdomadaires', 'Exports PDF'],
      vehicleLimit: 15,
      color: 'green'
    },
    { 
      id: 'premium', 
      name: 'Premium', 
      price: 350, 
      features: ['Véhicules illimités', 'Support 24/7', 'Rapports temps réel', 'Tous les exports', 'Personnalisation avancée'],
      vehicleLimit: null,
      color: 'purple'
    }
  ]);
  
  // États pour les abonnements réels depuis le backend
  const [clientSubscriptions, setClientSubscriptions] = useState({});
  const [backendSubscriptionPlans, setBackendSubscriptionPlans] = useState([]);
  const [subscriptionLoading, setSubscriptionLoading] = useState(false);
  const [subscriptionError, setSubscriptionError] = useState(null);
  const [currentSubscription, setCurrentSubscription] = useState({
    planId: 'basic',
    startDate: '2025-01-01',
    endDate: '2025-12-31',
    autoRenewal: true,
    vehicleCount: 3,
    status: 'active'
  });
  const [selectedSubscriptionTab, setSelectedSubscriptionTab] = useState('overview');
  const [showPlanManagement, setShowPlanManagement] = useState(false);
  const [selectedFactureTab, setSelectedFactureTab] = useState('factures'); // 'factures', 'devis' ou 'proformas'
  const [editingPlan, setEditingPlan] = useState(null);

  // Form states
  const [clientForm, setClientForm] = useState({ 
    nom: '', 
    postnom: '',
    prenom: '',
    email: '', 
    telephone: '', 
    adresse: '',
    ville: 'Kinshasa',
    code_postal: '',
    pays: 'RDC',
    devise_preferee: 'USD',
    vehicules: [
      { marque: '', modele: '', numero_chassis: '', plaque: '', formule: 'Basic' }
    ]
  });
  const [serviceForm, setServiceForm] = useState({ nom: '', description: '', prix_usd: '', prix_fc: '', categorie: '', duree_estimee: '' });
  const [factureForm, setFactureForm] = useState({ 
    client_id: '', 
    items: [{ service_id: '', quantite: 1, prix_unitaire: '', description: '' }], 
    devise: 'USD', 
    notes: '', 
    numero: '' 
  });
  const [categoryForm, setCategoryForm] = useState({ nom: '', description: '' });
  const [paiementForm, setPaiementForm] = useState({
    facture_id: '',
    montant: '',
    devise: 'USD', 
    methode_paiement: 'especes',
    reference_transaction: '',
    notes: ''
  });
  const [devisForm, setDevisForm] = useState({ 
    client_id: '', 
    items: [{ service_id: '', quantite: 1, prix_unitaire: '', description: '' }], 
    devise: 'USD', 
    notes: '', 
    validite_jours: 30 
  });
  const [proformaForm, setProformaForm] = useState({ 
    client_id: '', 
    items: [{ service_id: '', quantite: 1, prix_unitaire: '', description: '' }], 
    devise: 'USD', 
    notes: '', 
    validite_jours: 30 
  });
  const [missionForm, setMissionForm] = useState({
    titre: '',
    province: '',
    pays: '',
    nombre_jours: 1,
    installation: '',
    equipement: '',
    vehicule: '',
    moto: '',
    rapport_installation: '',
    rapport_mission: '',
    outil_installation: '',
    autres: '',
    client_id: '',
    technicien_id: '',
    statut: 'planifiee'
  });
  const [opportuniteForm, setOpportuniteForm] = useState({ 
    titre: '', 
    description: '', 
    client_id: '', 
    valeur_estimee_usd: '', 
    devise: 'USD', 
    probabilite: 50, 
    etape: 'prospect', 
    priorite: 'moyenne', 
    notes: '' 
  });
  const [outilForm, setOutilForm] = useState({
    nom: '', 
    description: '', 
    reference: '', 
    quantite_stock: 0, 
    prix_unitaire_usd: '',
    fournisseur: '', 
    date_achat: '', 
    etat: 'neuf', 
    localisation: '', 
    numero_serie: ''
  });
  const [equipementForm, setEquipementForm] = useState({
    nom: '',
    description: '',
    type_equipement: '',
    marque: '',
    modele: '',
    numero_serie: '',
    puissance: '',
    capacite: '',
    tension: '',
    annee_fabrication: '',
    date_installation: '',
    localisation: '',
    etat: 'neuf',
    fournisseur: '',
    prix_achat_usd: '',
    garantie_mois: '',
    notes: ''
  });
  const [rapportForm, setRapportForm] = useState({
    type_rapport: 'clients',
    date_debut: '',
    date_fin: '',
    client_id: '',
    service_id: ''
  });
  
  // Edition states
  const [editingClient, setEditingClient] = useState(null);
  const [editingService, setEditingService] = useState(null);
  const [editingCategory, setEditingCategory] = useState(null);
  const [editingFacture, setEditingFacture] = useState(null);
  const [editingMission, setEditingMission] = useState(null);
  const [editingOutil, setEditingOutil] = useState(null);
  const [editingEquipement, setEditingEquipement] = useState(null);

  // Additional data states
  const [paiements, setPaiements] = useState([]);
  const [devis, setDevis] = useState([]);
  const [opportunites, setOpportunites] = useState([]);
  const [outils, setOutils] = useState([]);
  const [equipements, setEquipements] = useState([]);
  const [selectedFacture, setSelectedFacture] = useState(null);
  
  // États de recherche
  const [searchClients, setSearchClients] = useState('');
  const [searchFactures, setSearchFactures] = useState('');
  const [searchPaiements, setSearchPaiements] = useState('');
  const [notifications, setNotifications] = useState([
    {
      id: 1,
      type: 'info',
      title: 'Nouvelle facture créée',
      message: 'La facture #FAC-001 a été créée pour Client Test',
      date: new Date().toISOString(),
      read: false
    },
    {
      id: 2,
      type: 'success',
      title: 'Paiement reçu',
      message: 'Paiement de $150 reçu pour la facture #FAC-002',
      date: new Date(Date.now() - 3600000).toISOString(),
      read: false
    },
    {
      id: 3,
      type: 'warning',
      title: 'Stock faible',
      message: 'Le stock de Perceuse électrique est faible (2 unités)',
      date: new Date(Date.now() - 7200000).toISOString(),
      read: true
    }
  ]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showAllNotifications, setShowAllNotifications] = useState(false);

  // Configuration de l'app
  const [appConfig, setAppConfig] = useState({
    appName: 'FacturApp',
    logoUrl: '/logo.png',
    theme: 'light',
    language: 'fr'
  });

  // Navigation items
  const navigationItems = [
    { id: 'dashboard', label: t('nav.dashboard'), icon: '📊', roles: [] },
    { id: 'clients', label: t('nav.clients'), icon: '👥', roles: [] },
    { id: 'services', label: t('nav.products'), icon: '⚙️', roles: ['admin', 'manager', 'comptable'] },
    { id: 'factures', label: t('nav.invoices'), icon: '📄', roles: [] },
    { id: 'missions', label: 'Missions', icon: '🎯', roles: [] },
    { id: 'payments', label: t('nav.payments'), icon: '💳', roles: [] },
    { id: 'sales', label: t('nav.sales'), icon: '💰', roles: [] },
    { id: 'subscriptions', label: t('nav.subscriptions'), icon: '📋', roles: [] },
    { id: 'tools', label: t('nav.tools'), icon: '🔧', roles: ['admin', 'manager', 'technicien'] },
    { id: 'users', label: t('nav.users'), icon: '👤', roles: ['admin', 'manager'] },
    { id: 'reports', label: t('nav.reports'), icon: '📈', roles: ['admin', 'manager', 'comptable'] },
  ];

  const canAccessSection = (section) => {
    if (section.roles.length === 0) return true;
    return section.roles.includes(user?.role);
  };

  // Fonctions API simplifiées
  const apiCall = async (method, url, data = null) => {
    const baseURL = process.env.REACT_APP_BACKEND_URL;
    const config = {
      method,
      url: `${baseURL}${url}`,
      headers: {}
    };

    // Récupérer le token depuis le context OU localStorage comme fallback
    const token = accessToken || localStorage.getItem('accessToken');
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      console.warn('Aucun token d\'authentification trouvé pour', method, url);
    }

    if (data && (method === 'POST' || method === 'PUT')) {
      config.data = data;
      config.headers['Content-Type'] = 'application/json';
    }

    return axios(config);
  };

  // Chargement des données
  const loadData = async () => {
    try {
      setLoading(true);
      
      // Charger les données de base
      const [clientsRes, servicesRes, facturesRes, statsRes, tauxRes, categoriesRes, usersRes, paiementsRes, devisRes, proformasRes, missionsRes, opportunitesRes, outilsRes, equipementsRes] = await Promise.allSettled([
        apiCall('GET', '/api/clients'),
        apiCall('GET', '/api/services'), 
        apiCall('GET', '/api/factures'),
        apiCall('GET', '/api/stats'),
        apiCall('GET', '/api/taux-change'),
        apiCall('GET', '/api/categories'),
        apiCall('GET', '/api/users'),
        apiCall('GET', '/api/paiements'),
        apiCall('GET', '/api/devis'),
        apiCall('GET', '/api/proformas'),
        apiCall('GET', '/api/missions'),
        apiCall('GET', '/api/opportunites'),
        apiCall('GET', '/api/outils'),
        apiCall('GET', '/api/equipements')
      ]);

      if (clientsRes.status === 'fulfilled') setClients(clientsRes.value.data || []);
      if (servicesRes.status === 'fulfilled') setServices(servicesRes.value.data || []);
      if (facturesRes.status === 'fulfilled') setFactures(facturesRes.value.data || []);
      if (statsRes.status === 'fulfilled') setStats(statsRes.value.data || {});
      if (categoriesRes.status === 'fulfilled') setCategories(categoriesRes.value || []);
      if (usersRes.status === 'fulfilled') setUsers(usersRes.value.data || []);
      if (paiementsRes.status === 'fulfilled') setPaiements(paiementsRes.value.data || []);
      if (devisRes.status === 'fulfilled') setDevis(devisRes.value.data || []);
      if (proformasRes.status === 'fulfilled') setProformas(proformasRes.value.data || []);
      if (missionsRes.status === 'fulfilled') setMissions(missionsRes.value.data || []);
      if (opportunitesRes.status === 'fulfilled') setOpportunites(opportunitesRes.value.data || []);
      if (outilsRes.status === 'fulfilled') setOutils(outilsRes.value.data || []);
      if (equipementsRes.status === 'fulfilled') setEquipements(equipementsRes.value.data || []);
      if (tauxRes.status === 'fulfilled') {
        const taux = tauxRes.value.data;
        setTauxChange({ taux_change_actuel: taux.taux || taux.taux_change_actuel || 2800 });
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
      showNotification(t('msg.dataLoadingError'), 'error');
    } finally {
      setLoading(false);
    }
  };

  // Fonctions CRUD Clients
  const saveClient = async (e) => {
    e.preventDefault();
    try {
      let savedClient;
      if (editingClient) {
        await apiCall('PUT', `/api/clients/${editingClient.id}`, clientForm);
        savedClient = { ...editingClient, ...clientForm };
      } else {
        // Vérifier s'il y a des véhicules avec formules pour utiliser l'endpoint approprié
        const vehiculesWithFormules = clientForm.vehicules?.filter(v => 
          v.formule && v.formule !== '' && v.marque && v.modele
        ) || [];
        
        if (vehiculesWithFormules.length > 0) {
          // Utiliser l'endpoint with-proforma qui crée le client ET les abonnements ET la facture
          const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/clients/with-proforma`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
            },
            body: JSON.stringify(clientForm)
          });
          
          if (response.ok) {
            savedClient = await response.json();
            console.log('Client créé avec proforma via endpoint unifié');
          } else {
            throw new Error('Erreur lors de la création du client avec proforma');
          }
        } else {
          // Création client normal sans abonnements
          const response = await apiCall('POST', '/api/clients', clientForm);
          savedClient = response.data || { ...clientForm, id: Date.now().toString() };
          console.log('Client créé sans abonnements via endpoint standard');
        }
      }

      // Séquencer les actions pour éviter les conflits ResizeObserver
      
      // 1. Fermer le modal immédiatement
      setShowClientModal(false);
      
      // 2. Reset du formulaire rapidement
      resetClientForm();
      setEditingClient(null);
      
      // 3. Recharger les données après fermeture du modal
      setTimeout(async () => {
        try {
          const response = await apiCall('GET', '/api/clients');
          setClients(response.data || []);
          
          // Si un client avec abonnements a été créé, rafraîchir aussi les abonnements
          if (savedClient?.id) {
            await fetchClientSubscriptions(savedClient.id);
          }
        } catch (error) {
          console.error('Erreur rechargement clients:', error);
        }
        
        // 4. Une seule notification finale après tout le reste
        setTimeout(() => {
          showNotification(
            t('msg.clientCreated', { name: `${clientForm.nom} ${clientForm.prenom}` })
          );
        }, 100);
        
      }, 300);
      
    } catch (error) {
      console.error('Erreur sauvegarde client:', error);
      addNotification('error', 'Erreur', 'Erreur lors de la sauvegarde du client');
    }
  };

  const resetClientForm = () => {
    setClientForm({ 
      nom: '', postnom: '', prenom: '', email: '', telephone: '', adresse: '', ville: 'Kinshasa', 
      code_postal: '', pays: 'RDC', devise_preferee: 'USD', 
      vehicules: [
        { marque: '', modele: '', numero_chassis: '', plaque: '', formule: 'basic' }
      ]
    });
  };

  // Fonctions CRUD Services
  const saveService = async (e) => {
    e.preventDefault();
    try {
      const serviceData = {
        ...serviceForm,
        prix_usd: parseFloat(serviceForm.prix_usd),
        prix_fc: parseFloat(serviceForm.prix_fc),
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
    } catch (error) {
      console.error('Erreur sauvegarde service:', error);
      showNotification('Erreur lors de la sauvegarde du service', 'error');
    }
  };

  // Fonctions CRUD Factures
  const saveFacture = async (e) => {
    e.preventDefault();
    try {
      const factureData = {
        ...factureForm,
        items: factureForm.items.filter(item => item.service_id && item.quantite > 0)
      };

      if (editingFacture) {
        await apiCall('PUT', `/api/factures/${editingFacture.id}`, factureData);
      } else {
        await apiCall('POST', '/api/factures', factureData);
      }

      loadData();
      setShowFactureModal(false);
      setFactureForm({ 
        client_id: '', 
        items: [{ service_id: '', quantite: 1, prix_unitaire: '', description: '' }], 
        devise: 'USD', 
        notes: '', 
        numero: '' 
      });
      setEditingFacture(null);
      showNotification(editingFacture ? 'Facture modifiée avec succès' : 'Facture créée avec succès');
    } catch (error) {
      console.error('Erreur sauvegarde facture:', error);
      showNotification('Erreur lors de la sauvegarde de la facture', 'error');
    }
  };

  // Fonctions CRUD Paiements
  const savePaiement = async (e) => {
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
        facture_id: '',
        montant: '',
        devise: 'USD', 
        methode_paiement: 'especes',
        reference_transaction: '',
        notes: ''
      });
      showNotification('Paiement enregistré avec succès');
    } catch (error) {
      console.error('Erreur sauvegarde paiement:', error);
      showNotification('Erreur lors de la sauvegarde du paiement', 'error');
    }
  };

  // Fonctions CRUD Devis
  const saveDevis = async (e) => {
    e.preventDefault();
    try {
      const devisData = {
        ...devisForm,
        items: devisForm.items.filter(item => item.service_id && item.quantite > 0),
        validite_jours: parseInt(devisForm.validite_jours)
      };

      await apiCall('POST', '/api/devis', devisData);

      loadData();
      setShowDevisModal(false);
      setDevisForm({ 
        client_id: '', 
        items: [{ service_id: '', quantite: 1, prix_unitaire: '', description: '' }], 
        devise: 'USD', 
        notes: '', 
        validite_jours: 30 
      });
      showNotification('Devis créé avec succès');
    } catch (error) {
      console.error('Erreur sauvegarde devis:', error);
      showNotification('Erreur lors de la sauvegarde du devis', 'error');
    }
  };

  // Fonctions CRUD Opportunités
  const saveOpportunite = async (e) => {
    e.preventDefault();
    try {
      const opportuniteData = {
        ...opportuniteForm,
        valeur_estimee_usd: parseFloat(opportuniteForm.valeur_estimee_usd),
        probabilite: parseInt(opportuniteForm.probabilite)
      };

      await apiCall('POST', '/api/opportunites', opportuniteData);

      loadData();
      setShowOpportuniteModal(false);
      setOpportuniteForm({ 
        titre: '', 
        description: '', 
        client_id: '', 
        valeur_estimee_usd: '', 
        devise: 'USD', 
        probabilite: 50, 
        etape: 'prospect', 
        priorite: 'moyenne', 
        notes: '' 
      });
      showNotification('Opportunité créée avec succès');
    } catch (error) {
      console.error('Erreur sauvegarde opportunité:', error);
      showNotification('Erreur lors de la sauvegarde de l\'opportunité', 'error');
    }
  };

  // Fonctions CRUD Outils
  const saveOutil = async (e) => {
    e.preventDefault();
    try {
      const outilData = {
        ...outilForm,
        quantite_stock: parseInt(outilForm.quantite_stock),
        prix_unitaire_usd: parseFloat(outilForm.prix_unitaire_usd)
      };

      if (editingOutil) {
        await apiCall('PUT', `/api/outils/${editingOutil.id}`, outilData);
      } else {
        await apiCall('POST', '/api/outils', outilData);
      }

      loadData();
      setShowOutilModal(false);
      setOutilForm({
        nom: '', 
        description: '', 
        reference: '', 
        quantite_stock: 0, 
        prix_unitaire_usd: '',
        fournisseur: '', 
        date_achat: '', 
        etat: 'neuf', 
        localisation: '', 
        numero_serie: ''
      });
      setEditingOutil(null);
      showNotification(editingOutil ? 'Outil modifié avec succès' : 'Outil créé avec succès');
    } catch (error) {
      console.error('Erreur sauvegarde outil:', error);
      showNotification('Erreur lors de la sauvegarde de l\'outil', 'error');
    }
  };

  // Fonctions CRUD Entrepôts
  const saveCategory = async (e) => {
    e.preventDefault();
    try {
      if (editingCategory) {
        await apiCall('PUT', `/api/categories/${editingCategory.id}`, categoryForm);
        showNotification('Catégorie modifiée avec succès', 'success');
      } else {
        await apiCall('POST', '/api/categories', categoryForm);
        showNotification(t('msg.categoryCreated'), 'success');
      }

      // Recharger les catégories
      const categoriesRes = await apiCall('GET', '/api/categories');
      setCategories(categoriesRes.data || categoriesRes || []);
      
      setCategoryForm({ nom: '', description: '' });
      setEditingCategory(null);
    } catch (error) {
      console.error('Erreur sauvegarde catégorie:', error);
      showNotification('Erreur lors de la sauvegarde de la catégorie', 'error');
    }
  };

  const deleteCategory = async (categoryId) => {
    try {
      await apiCall('DELETE', `/api/categories/${categoryId}`);
      
      // Recharger les catégories après suppression
      const categoriesRes = await apiCall('GET', '/api/categories');
      setCategories(categoriesRes.data || categoriesRes || []);
      
      showNotification('Catégorie supprimée avec succès', 'success');
    } catch (error) {
      console.error('Erreur suppression catégorie:', error);
      showNotification('Erreur lors de la suppression de la catégorie', 'error');
    }
  };


  // Fonction pour fermer tous les modals
  // Générer les données du rapport
  const generateReportData = () => {
    setReportLoading(true);
    
    // Simulation de génération de rapport
    setTimeout(() => {
      const mockData = {
        overview: {
          title: t('reports.overview'),
          stats: {
            totalClients: clients.length || 3,
            totalServices: services.length || 4,
            totalInvoices: factures.length || 0,
            totalRevenue: 2850.00
          },
          charts: {
            monthlyRevenue: [
              { month: 'Jan', revenue: 1200 },
              { month: 'Fév', revenue: 1800 },
              { month: 'Mar', revenue: 2100 },
              { month: 'Avr', revenue: 1650 },
              { month: 'Mai', revenue: 2350 },
              { month: 'Jun', revenue: 2850 }
            ],
            serviceDistribution: [
              { name: 'Mécanique générale', value: 35, count: 12 },
              { name: 'Électricité auto', value: 28, count: 9 },
              { name: 'Carrosserie', value: 22, count: 7 },
              { name: 'Peinture', value: 15, count: 5 }
            ]
          }
        },
        clients: {
          title: t('reports.clients'),
          stats: {
            totalClients: clients.length || 3,
            activeClients: 2,
            newClientsThisMonth: 1,
            averageSpending: 950.00
          },
          topClients: [
            { name: 'Jean Dupont', totalSpent: 1250.00, services: 3, lastVisit: '2025-09-15' },
            { name: 'Marie Martin', totalSpent: 875.00, services: 2, lastVisit: '2025-09-10' },
            { name: 'Pierre Durand', totalSpent: 725.00, services: 2, lastVisit: '2025-09-05' }
          ]
        },
        services: {
          title: t('reports.services'),
          stats: {
            totalServices: services.length || 4,
            mostPopular: 'Mécanique générale',
            averagePrice: 125.00,
            totalRevenue: 2850.00
          },
          popularServices: [
            { name: 'Mécanique générale', count: 12, revenue: 1500.00, avgPrice: 125.00 },
            { name: 'Électricité auto', count: 9, revenue: 900.00, avgPrice: 100.00 },
            { name: 'Carrosserie', count: 7, revenue: 350.00, avgPrice: 50.00 },
            { name: 'Diagnostic', count: 5, revenue: 100.00, avgPrice: 20.00 }
          ]
        },
        financial: {
          title: t('reports.financial'),
          stats: {
            totalRevenue: 2850.00,
            totalUSD: 2850.00,
            totalFC: 7980000.00,
            exchangeRate: 2800,
            unpaidInvoices: 0
          },
          monthlyData: [
            { month: 'Jan', usd: 1200, fc: 3360000 },
            { month: 'Fév', usd: 1800, fc: 5040000 },
            { month: 'Mar', usd: 2100, fc: 5880000 },
            { month: 'Avr', usd: 1650, fc: 4620000 },
            { month: 'Mai', usd: 2350, fc: 6580000 },  
            { month: 'Jun', usd: 2850, fc: 7980000 }
          ]
        },
        sales: {
          title: t('reports.sales'),
          stats: {
            totalQuotes: 5,
            convertedQuotes: 3,
            conversionRate: 60,
            pipelineValue: 4200.00
          },
          salesFunnel: [
            { stage: 'Prospects', count: 8, value: 6400.00 },
            { stage: 'Devis', count: 5, value: 4200.00 },
            { stage: 'Négociation', count: 3, value: 2850.00 },
            { stage: 'Conclu', count: 2, value: 1900.00 }
          ]
        },
        tools: {
          title: t('reports.tools'),
          stats: {
            totalTools: 15,
            availableTools: 12,
            toolsInUse: 3,
            lowStockAlerts: 2
          },
          toolStatus: [
            { name: 'Clés dynamométriques', total: 5, available: 4, inUse: 1 },
            { name: 'Scanner diagnostic', total: 3, available: 2, inUse: 1 },
            { name: 'Multimètre', total: 4, available: 3, inUse: 1 },
            { name: 'Compresseur', total: 3, available: 3, inUse: 0 }
          ]
        }
      };

      setReportData(mockData[selectedReportType]);
      setReportLoading(false);
    }, 1000);
  };

  // Export PDF (simulation)
  const exportToPDF = () => {
    addNotification('info', t('reports.export'), t('reports.export.pdf.processing'));
    setTimeout(() => {
      addNotification('success', t('reports.export'), t('reports.export.pdf.success'));
    }, 2000);
  };

  // Export Excel (simulation)
  const exportToExcel = () => {
    addNotification('info', t('reports.export'), t('reports.export.excel.processing'));
    setTimeout(() => {
      addNotification('success', t('reports.export'), t('reports.export.excel.success'));
    }, 2000);
  };

  // Fonctions pour les abonnements
  
  // Récupérer les plans d'abonnement du backend - Version sécurisée
  const fetchBackendSubscriptionPlans = async () => {
    try {
      setSubscriptionLoading(true);
      setSubscriptionError(null);
      
      const token = localStorage.getItem('accessToken');
      
      if (!token || !user) {
        // Pas de token ou utilisateur, arrêter silencieusement
        setSubscriptionLoading(false);
        return;
      }
      
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/subscription-plans`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const plans = await response.json();
        setBackendSubscriptionPlans(plans);
        
        // Éviter les re-rendus excessifs en batch
        requestAnimationFrame(() => {
          const updatedPlans = subscriptionPlans.map(frontendPlan => {
            const backendPlan = plans.find(p => p.name.toLowerCase() === frontendPlan.name.toLowerCase());
            if (backendPlan) {
              return {
                ...frontendPlan,
                price: backendPlan.price_usd,
                price_fc: backendPlan.price_fc
              };
            }
            return frontendPlan;
          });
          setSubscriptionPlans(updatedPlans);
        });
      } else {
        // Ne pas faire échouer l'app pour une erreur d'abonnements
        console.warn('Impossible de charger les plans d\'abonnement');
        setSubscriptionError('Plans d\'abonnement indisponibles');
      }
    } catch (error) {
      console.warn('Erreur récupération plans (non critique):', error);
      setSubscriptionError('Erreur chargement plans');
    } finally {
      setSubscriptionLoading(false);
    }
  };

  // Récupérer les abonnements d'un client spécifique
  const fetchClientSubscriptions = async (clientId) => {
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/clients/${clientId}/subscriptions`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });

      if (response.ok) {
        const subscriptionData = await response.json();
        setClientSubscriptions(prev => ({
          ...prev,
          [clientId]: subscriptionData
        }));
        return subscriptionData;
      } else {
        throw new Error('Erreur lors de la récupération des abonnements');
      }
    } catch (error) {
      console.error('Erreur récupération abonnements:', error);
      return null;
    }
  };

  // Récupérer tous les abonnements de tous les clients - Version sécurisée
  const fetchAllClientSubscriptions = async () => {
    try {
      setSubscriptionLoading(true);
      setSubscriptionError(null);
      
      if (!clients || clients.length === 0) {
        setSubscriptionLoading(false);
        return;
      }
      
      // Éviter les promesses en parallèle qui créent des cascades
      const results = [];
      for (const client of clients) {
        try {
          const result = await fetchClientSubscriptions(client.id);
          results.push(result);
          // Petit délai pour éviter la surcharge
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
  };

  // Synchroniser les abonnements avec les formules des véhicules
  const synchronizeSubscriptions = async (clientId, client) => {
    try {
      const vehiclesWithFormulas = client.vehicules?.filter(v => v.formule && v.formule !== '') || [];
      
      if (vehiclesWithFormulas.length === 0) {
        return;
      }

      // Récupérer les abonnements existants
      const existingSubscriptions = await fetchClientSubscriptions(clientId);
      
      // Créer les abonnements manquants
      for (let vehicleIndex = 0; vehicleIndex < vehiclesWithFormulas.length; vehicleIndex++) {
        const vehicule = vehiclesWithFormulas[vehicleIndex];
        const hasExistingSubscription = existingSubscriptions?.subscriptions?.some(
          sub => sub.vehicle_index === vehicleIndex && sub.status === 'active'
        );

        if (!hasExistingSubscription) {
          const plan = backendSubscriptionPlans.find(p => 
            p.name.toLowerCase() === vehicule.formule.toLowerCase()
          );
          
          if (plan) {
            await createVehicleSubscription(clientId, vehicleIndex, plan.id);
          }
        }
      }

      // Refetch après synchronisation
      await fetchClientSubscriptions(clientId);
    } catch (error) {
      console.error('Erreur synchronisation abonnements:', error);
    }
  };

  // Créer un abonnement pour un véhicule
  const createVehicleSubscription = async (clientId, vehicleIndex, planId) => {
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/clients/${clientId}/subscriptions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({
          client_id: clientId,
          vehicle_index: vehicleIndex,
          plan_id: planId,
          auto_renewal: true
        })
      });

      if (response.ok) {
        const result = await response.json();
        addNotification('success', 'Abonnement créé', `Abonnement créé pour le véhicule ${result.vehicle.marque} ${result.vehicle.modele}`);
        return result;
      } else {
        throw new Error('Erreur lors de la création de l\'abonnement');
      }
    } catch (error) {
      console.error('Erreur création abonnement:', error);
      addNotification('error', 'Erreur', 'Erreur lors de la création de l\'abonnement');
      return null;
    }
  };

  // Calculer le montant total des abonnements d'un client
  const calculateClientSubscriptionTotal = (clientId) => {
    const clientSub = clientSubscriptions[clientId];
    
    // Debug: log pour voir ce qui se passe
    console.log('calculateClientSubscriptionTotal - clientId:', clientId, 'clientSub:', clientSub);
    
    if (!clientSub) {
      return { 
        monthly_usd: 0, 
        monthly_fc: 0, 
        annual_usd: 0, 
        annual_fc: 0, 
        active_subscriptions: 0 
      };
    }
    
    return {
      monthly_usd: clientSub.total_monthly_usd || 0,
      monthly_fc: clientSub.total_monthly_fc || 0,
      annual_usd: clientSub.total_annual_usd || 0,
      annual_fc: clientSub.total_annual_fc || 0,
      active_subscriptions: clientSub.active_subscriptions || 0
    };
  };

  // Changer l'abonnement d'un véhicule spécifique
  const changeVehicleSubscription = (clientId, vehicleIndex, currentSubscription) => {
    // Ouvrir un modal pour sélectionner le nouveau plan
    const newPlanId = window.prompt(
      `Plans disponibles:\n${backendSubscriptionPlans.map(p => `${p.name} - $${p.price_usd}/an`).join('\n')}\n\nEntrez le nom du nouveau plan:`
    );
    
    if (!newPlanId) return;
    
    const selectedPlan = backendSubscriptionPlans.find(p => 
      p.name.toLowerCase() === newPlanId.toLowerCase()
    );
    
    if (!selectedPlan) {
      addNotification('error', 'Erreur', 'Plan non trouvé');
      return;
    }
    
    updateVehicleSubscription(clientId, vehicleIndex, selectedPlan.id, currentSubscription.id);
  };

  // Mettre à jour l'abonnement d'un véhicule
  const updateVehicleSubscription = async (clientId, vehicleIndex, newPlanId, subscriptionId) => {
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/vehicle-subscriptions/${subscriptionId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({
          plan_id: newPlanId
        })
      });

      if (response.ok) {
        // Rafraîchir les abonnements
        await fetchClientSubscriptions(clientId);
        addNotification('success', 'Abonnement modifié', 'Le plan d\'abonnement a été mis à jour avec succès');
      } else {
        throw new Error('Erreur lors de la modification de l\'abonnement');
      }
    } catch (error) {
      console.error('Erreur modification abonnement:', error);
      addNotification('error', 'Erreur', 'Impossible de modifier l\'abonnement');
    }
  };

  // Toggle auto-renewal pour un véhicule spécifique
  const toggleVehicleAutoRenewal = async (clientId, vehicleIndex, subscription) => {
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/vehicle-subscriptions/${subscription.id}/toggle-renewal`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });

      if (response.ok) {
        // Rafraîchir les abonnements
        await fetchClientSubscriptions(clientId);
        addNotification('success', 'Auto-renouvellement', 
          `Auto-renouvellement ${subscription.auto_renewal ? 'désactivé' : 'activé'}`);
      } else {
        throw new Error('Erreur lors de la modification du renouvellement automatique');
      }
    } catch (error) {
      console.error('Erreur toggle auto-renewal:', error);
      addNotification('error', 'Erreur', 'Impossible de modifier le renouvellement automatique');
    }
  };

  // Créer un abonnement pour un véhicule spécifique
  const createVehicleSubscriptionForVehicle = async (clientId, vehicleIndex) => {
    const planName = window.prompt(
      `Plans disponibles:\n${backendSubscriptionPlans.map(p => `${p.name} - $${p.price_usd}/an`).join('\n')}\n\nEntrez le nom du plan:`
    );
    
    if (!planName) return;
    
    const selectedPlan = backendSubscriptionPlans.find(p => 
      p.name.toLowerCase() === planName.toLowerCase()
    );
    
    if (!selectedPlan) {
      addNotification('error', 'Erreur', 'Plan non trouvé');
      return;
    }
    
    await createVehicleSubscription(clientId, vehicleIndex, selectedPlan.id);
    await fetchClientSubscriptions(clientId);
  };
  // Générer une facture proforma pour un client existant (sans créer le client)
  const generateProformaForExistingClient = async (clientId) => {
    try {
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/clients/${clientId}/generate-proforma`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });

      if (response.ok) {
        const result = await response.json();
        
        // Rafraîchir les données après génération
        await loadData();
        await fetchClientSubscriptions(clientId);
        
        addNotification(
          'success', 
          'Facture proforma générée', 
          `Facture proforma créée pour ${result.subscriptions_count} abonnement(s)`
        );
        
        return result;
      } else {
        throw new Error('Erreur lors de la génération de la facture proforma');
      }
    } catch (error) {
      console.error('Erreur génération proforma:', error);
      addNotification('error', 'Erreur', 'Impossible de générer la facture proforma');
      return null;
    }
  };

  const updatePlanPrice = (planId, newPrice) => {
    setSubscriptionPlans(plans => 
      plans.map(plan => 
        plan.id === planId ? { ...plan, price: newPrice } : plan
      )
    );
    addNotification('success', t('subscriptions.success'), t('subscriptions.priceUpdated'));
  };

  const changePlan = (newPlanId) => {
    const newPlan = subscriptionPlans.find(p => p.id === newPlanId);
    const vehicleCount = clients.reduce((total, client) => total + (client.vehicules?.length || 0), 0);
    
    // Vérifier les limites de véhicules
    if (newPlan.vehicleLimit && vehicleCount > newPlan.vehicleLimit) {
      addNotification('error', t('subscriptions.error'), 
        t('subscriptions.vehicleLimitExceeded', { limit: newPlan.vehicleLimit, current: vehicleCount }));
      return;
    }

    setCurrentSubscription(prev => ({
      ...prev,
      planId: newPlanId,
      vehicleCount: vehicleCount
    }));
    
    // Générer une facture pour le changement de plan si nécessaire
    generateSubscriptionInvoice(newPlan, vehicleCount);
    addNotification('success', t('subscriptions.success'), t('subscriptions.planChanged', { plan: newPlan.name }));
  };

  const generateSubscriptionInvoice = (plan, vehicleCount) => {
    const newInvoice = {
      id: `SUB-${Date.now()}`,
      numero: `SUB-${factures.length + 1}`.padStart(8, '0'),
      client_id: 'system',
      client_nom: 'Abonnement Système',
      date_creation: new Date().toISOString().split('T')[0],
      date_echeance: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      items: [{
        nom: `Abonnement ${plan.name} - ${vehicleCount} véhicules`,
        quantite: 1,
        prix_unitaire: plan.price,
        total: plan.price
      }],
      total: plan.price,
      devise: 'USD',
      statut: 'payee',
      type: 'subscription'
    };

    setFactures(prev => [...prev, newInvoice]);
    addNotification('info', t('invoices.created'), t('subscriptions.invoiceGenerated'));
  };

  const toggleAutoRenewal = () => {
    setCurrentSubscription(prev => ({
      ...prev,
      autoRenewal: !prev.autoRenewal
    }));
    addNotification('success', t('subscriptions.success'), 
      currentSubscription.autoRenewal ? t('subscriptions.autoRenewalDisabled') : t('subscriptions.autoRenewalEnabled'));
  };

  // Générer le rapport au chargement et changement de type
  useEffect(() => {
    if (activeSection === 'reports') {
      generateReportData();
    }
  }, [selectedReportType, dateFilter, activeSection]);

  const closeAllModals = () => {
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
  };

  // Notification system avec gestion propre des timeouts
  const showNotification = (message, type = 'info') => {
    try {
      // Système de notifications discrètes - affichage en haut à droite
      setNotification({ message, type });
      
      // Auto-masquer après 3 secondes
      setTimeout(() => {
        setNotification(null);
      }, 3000);
      
    } catch (error) {
      console.warn('Erreur lors de l\'affichage de la notification:', error);
    }
  };

  // Fonctions de gestion des notifications
  const markNotificationAsRead = (notificationId) => {
    setNotifications(prevNotifications => prevNotifications.map(notif => 
      notif.id === notificationId ? { ...notif, read: true } : notif
    ));
  };

  const markAllNotificationsAsRead = () => {
    setNotifications(prevNotifications => prevNotifications.map(notif => ({ ...notif, read: true })));
  };

  const deleteNotification = (notificationId) => {
    setNotifications(prevNotifications => prevNotifications.filter(notif => notif.id !== notificationId));
  };

  const addNotification = (type, title, message) => {
    try {
      const newNotification = {
        id: Date.now(),
        type,
        title,
        message,
        date: new Date().toISOString(),
        read: false
      };
      setNotifications(prevNotifications => [newNotification, ...prevNotifications]);
    } catch (error) {
      console.warn('Erreur lors de l\'ajout de notification:', error);
    }
  };

  const getUnreadNotificationsCount = () => {
    return notifications.filter(notif => !notif.read).length;
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'success': return '✅';
      case 'warning': return '⚠️';
      case 'error': return '❌';
      case 'info':
      default: return 'ℹ️';
    }
  };

  const getNotificationColor = (type) => {
    switch (type) {
      case 'success': return 'text-green-600 dark:text-green-400';
      case 'warning': return 'text-yellow-600 dark:text-yellow-400';
      case 'error': return 'text-red-600 dark:text-red-400';
      case 'info':
      default: return 'text-blue-600 dark:text-blue-400';
    }
  };

  // Charger les données au démarrage de l'application
  useEffect(() => {
    // Chargement initial des données
    loadData();
  }, []);

  // Protection globale contre ResizeObserver errors - Version améliorée
  useEffect(() => {
    // Polyfill plus robuste pour ResizeObserver
    if (typeof window !== 'undefined') {
      const originalConsoleError = console.error;
      console.error = (...args) => {
        if (args[0] && typeof args[0] === 'string' && 
            args[0].includes('ResizeObserver loop completed with undelivered notifications')) {
          // Ignorer silencieusement cette erreur ResizeObserver
          return;
        }
        originalConsoleError.apply(console, args);
      };

      const handleError = (event) => {
        if (event.error && event.error.message) {
          if (event.error.message.includes('ResizeObserver loop') ||
              event.error.message.includes('ResizeObserver')) {
            console.warn('ResizeObserver error supprimé:', event.error.message);
            event.preventDefault();
            event.stopPropagation();
            return false;
          }
        }
      };

      const handleUnhandledRejection = (event) => {
        if (event.reason && event.reason.message && 
            event.reason.message.includes('ResizeObserver')) {
          console.warn('ResizeObserver promise rejection supprimée:', event.reason.message);
          event.preventDefault();
          return false;
        }
      };

      window.addEventListener('error', handleError, true);
      window.addEventListener('unhandledrejection', handleUnhandledRejection, true);

      return () => {
        console.error = originalConsoleError;
        window.removeEventListener('error', handleError, true);
        window.removeEventListener('unhandledrejection', handleUnhandledRejection, true);
      };
    }
  }, []);

  // Charger les données au montage
  useEffect(() => {
    if (user) {
      loadData();
      // Charger les plans d'abonnement de manière plus directe
      fetchBackendSubscriptionPlans();
    }
  }, [user]);

  // Récupérer les abonnements quand les clients sont chargés - sans setTimeout
  useEffect(() => {
    if (clients.length > 0 && backendSubscriptionPlans.length > 0) {
      fetchAllClientSubscriptions();
    }
  }, [clients.length, backendSubscriptionPlans.length]);

  // Fermer le dropdown des notifications quand on clique ailleurs
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showNotifications && !event.target.closest('.notifications-dropdown')) {
        setShowNotifications(false);
      }
    };

    if (showNotifications) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showNotifications]);

  // Configuration React pour éviter les avertissements de développement
  useEffect(() => {
    // Simple configuration pour le développement
    if (process.env.NODE_ENV === 'development') {
      console.log('FacturApp - Mode développement activé');
    }
  }, []);

  // Nettoyage spécifique lors du démontage des modals
  useEffect(() => {
    // Cleanup spécifique pour éviter les fuites mémoire sans interférer avec React
    return () => {
      // Nettoyer seulement les éléments DOM spécifiques si nécessaire
      const modalsOpen = showClientDetailsModal || showFactureDetailsModal || showPaiementDetailsModal || showDevisDetailsModal || showOpportuniteDetailsModal;
      if (!modalsOpen) {
        // Cleanup léger uniquement quand tous les modals sont fermés
        document.body.style.overflow = 'unset';
      }
    };
  }, [showClientDetailsModal, showFactureDetailsModal, showPaiementDetailsModal, showDevisDetailsModal, showOpportuniteDetailsModal]);

  // Fonctions de rendu des sections
  const renderDashboardContent = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        {/* Stats cards */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 lg:p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 lg:w-12 lg:h-12 bg-blue-500 rounded-md flex items-center justify-center">
                <span className="text-white text-lg lg:text-xl font-bold">👥</span>
              </div>
            </div>
            <div className="ml-3 lg:ml-5 w-0 flex-1">
              <dl>
                <dt className="text-xs lg:text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
                  {t('dashboard.stats.totalClients')}
                </dt>
                <dd className="text-lg lg:text-xl font-bold text-gray-900 dark:text-white">
                  {stats.totalClients || clients.length || 0}
                </dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 lg:p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 lg:w-12 lg:h-12 bg-green-500 rounded-md flex items-center justify-center">
                <span className="text-white text-lg lg:text-xl font-bold">⚙️</span>
              </div>
            </div>
            <div className="ml-3 lg:ml-5 w-0 flex-1">
              <dl>
                <dt className="text-xs lg:text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
                  {t('dashboard.stats.totalProducts')}
                </dt>
                <dd className="text-lg lg:text-xl font-bold text-gray-900 dark:text-white">
                  {stats.totalServices || services.length || 0}
                </dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 lg:p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 lg:w-12 lg:h-12 bg-purple-500 rounded-md flex items-center justify-center">
                <span className="text-white text-lg lg:text-xl font-bold">📄</span>
              </div>
            </div>
            <div className="ml-3 lg:ml-5 w-0 flex-1">
              <dl>
                <dt className="text-xs lg:text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
                  {t('dashboard.stats.totalInvoices')}
                </dt>
                <dd className="text-lg lg:text-xl font-bold text-gray-900 dark:text-white">
                  {stats.totalFactures || factures.length || 0}
                </dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 lg:p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 lg:w-12 lg:h-12 bg-yellow-500 rounded-md flex items-center justify-center">
                <span className="text-white text-lg lg:text-xl font-bold">💰</span>
              </div>
            </div>
            <div className="ml-3 lg:ml-5 w-0 flex-1">
              <dl>
                <dt className="text-xs lg:text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
                  {t('dashboard.stats.totalRevenue')}
                </dt>
                <dd className="text-lg lg:text-xl font-bold text-gray-900 dark:text-white">
                  ${(stats.totalRevenue || 0).toFixed(2)}
                </dd>
              </dl>
            </div>
          </div>
        </div>
      </div>

      {/* Raccourcis Actions Rapides */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center">
          <span className="mr-2">⚡</span>
          Actions Rapides
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Raccourci Nouvelle Facture */}
          <button
            onClick={() => {
              setActiveSection('factures');
              setSelectedFactureTab('factures');
              setTimeout(() => setShowFactureModal(true), 100);
            }}
            className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-lg p-4 shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-between group"
          >
            <div className="flex items-center space-x-3">
              <div className="bg-white bg-opacity-20 rounded-lg p-3">
                <span className="text-2xl">📄</span>
              </div>
              <div className="text-left">
                <h4 className="font-bold text-base">Nouvelle Facture</h4>
                <p className="text-xs text-blue-100">Créer une facture</p>
              </div>
            </div>
            <span className="text-2xl opacity-0 group-hover:opacity-100 transition-opacity">→</span>
          </button>

          {/* Raccourci Nouveau Devis */}
          <button
            onClick={() => {
              setActiveSection('factures');
              setSelectedFactureTab('devis');
              setTimeout(() => setShowDevisModal(true), 100);
            }}
            className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white rounded-lg p-4 shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-between group"
          >
            <div className="flex items-center space-x-3">
              <div className="bg-white bg-opacity-20 rounded-lg p-3">
                <span className="text-2xl">📋</span>
              </div>
              <div className="text-left">
                <h4 className="font-bold text-base">Nouveau Devis</h4>
                <p className="text-xs text-green-100">Créer un devis</p>
              </div>
            </div>
            <span className="text-2xl opacity-0 group-hover:opacity-100 transition-opacity">→</span>
          </button>

          {/* Raccourci Outils */}
          <button
            onClick={() => {
              setActiveSection('outils');
              setTimeout(() => setShowOutilModal(true), 100);
            }}
            className="bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-lg p-4 shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-between group"
          >
            <div className="flex items-center space-x-3">
              <div className="bg-white bg-opacity-20 rounded-lg p-3">
                <span className="text-2xl">🔧</span>
              </div>
              <div className="text-left">
                <h4 className="font-bold text-base">Nouvel Outil</h4>
                <p className="text-xs text-orange-100">Ajouter un outil</p>
              </div>
            </div>
            <span className="text-2xl opacity-0 group-hover:opacity-100 transition-opacity">→</span>
          </button>

          {/* Raccourci Rapports */}
          <button
            onClick={() => setActiveSection('reports')}
            className="bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white rounded-lg p-4 shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-between group"
          >
            <div className="flex items-center space-x-3">
              <div className="bg-white bg-opacity-20 rounded-lg p-3">
                <span className="text-2xl">📊</span>
              </div>
              <div className="text-left">
                <h4 className="font-bold text-base">Rapports</h4>
                <p className="text-xs text-purple-100">Voir les statistiques</p>
              </div>
            </div>
            <span className="text-2xl opacity-0 group-hover:opacity-100 transition-opacity">→</span>
          </button>
        </div>
      </div>

      {/* Graphique Circulaire des Revenus */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center">
            <span className="mr-2">📊</span>
            Répartition des Revenus
          </h3>
          <select 
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm dark:bg-gray-700 dark:text-white"
            defaultValue="month"
          >
            <option value="week">Cette semaine</option>
            <option value="month">Ce mois</option>
            <option value="year">Cette année</option>
          </select>
        </div>

        <div className="flex flex-col lg:flex-row items-center justify-center gap-8">
          {/* Graphique Circulaire SVG */}
          <div className="relative w-64 h-64">
            <svg viewBox="0 0 200 200" className="transform -rotate-90">
              {/* Factures payées - 70% (Vert) */}
              <circle
                cx="100"
                cy="100"
                r="80"
                fill="transparent"
                stroke="#10B981"
                strokeWidth="40"
                strokeDasharray={`${70 * 5.027} ${100 * 5.027}`}
                strokeDashoffset="0"
                className="transition-all duration-1000"
              />
              {/* Devis en attente - 20% (Jaune) */}
              <circle
                cx="100"
                cy="100"
                r="80"
                fill="transparent"
                stroke="#F59E0B"
                strokeWidth="40"
                strokeDasharray={`${20 * 5.027} ${100 * 5.027}`}
                strokeDashoffset={`-${70 * 5.027}`}
                className="transition-all duration-1000"
              />
              {/* Proformas - 10% (Bleu) */}
              <circle
                cx="100"
                cy="100"
                r="80"
                fill="transparent"
                stroke="#3B82F6"
                strokeWidth="40"
                strokeDasharray={`${10 * 5.027} ${100 * 5.027}`}
                strokeDashoffset={`-${90 * 5.027}`}
                className="transition-all duration-1000"
              />
              {/* Centre du cercle avec total */}
              <circle
                cx="100"
                cy="100"
                r="60"
                fill="white"
                className="dark:fill-gray-700"
              />
              <text
                x="100"
                y="95"
                textAnchor="middle"
                className="text-xs fill-gray-500 dark:fill-gray-400 transform rotate-90"
                style={{ transformOrigin: 'center' }}
              >
                Total
              </text>
              <text
                x="100"
                y="110"
                textAnchor="middle"
                className="text-lg font-bold fill-gray-900 dark:fill-white transform rotate-90"
                style={{ transformOrigin: 'center' }}
              >
                ${(stats.totalRevenue || 0).toFixed(0)}
              </text>
            </svg>
          </div>

          {/* Légende */}
          <div className="space-y-4 w-full lg:w-auto">
            {/* Factures payées */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 rounded-full bg-green-500"></div>
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">Factures payées</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">70% du total</p>
                </div>
              </div>
              <span className="text-sm font-bold text-gray-900 dark:text-white">
                ${((stats.totalRevenue || 0) * 0.7).toFixed(2)}
              </span>
            </div>

            {/* Devis en attente */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 rounded-full bg-yellow-500"></div>
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">Devis en attente</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">20% du total</p>
                </div>
              </div>
              <span className="text-sm font-bold text-gray-900 dark:text-white">
                ${((stats.totalRevenue || 0) * 0.2).toFixed(2)}
              </span>
            </div>

            {/* Proformas */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 rounded-full bg-blue-500"></div>
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">Proformas</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">10% du total</p>
                </div>
              </div>
              <span className="text-sm font-bold text-gray-900 dark:text-white">
                ${((stats.totalRevenue || 0) * 0.1).toFixed(2)}
              </span>
            </div>

            {/* Total */}
            <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
              <div className="flex justify-between items-center">
                <span className="text-base font-bold text-gray-900 dark:text-white">💰 Total Revenus</span>
                <span className="text-xl font-bold text-green-600 dark:text-green-400">
                  ${(stats.totalRevenue || 0).toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Missions pour les Techniciens */}
      {user && user.role === 'technicien' && (
        <div className="bg-white border-2 border-gray-300 rounded-lg shadow p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
            <span className="mr-2">🎯</span>
            Mes Missions
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-gray-300 rounded-lg p-4">
              <div className="text-gray-700 text-sm font-medium opacity-90">Total</div>
              <div className="text-gray-800 text-3xl font-bold mt-1">{missionStats.total}</div>
            </div>
            <div className="bg-white border border-gray-300 rounded-lg p-4">
              <div className="text-gray-700 text-sm font-medium opacity-90">📅 Planifiées</div>
              <div className="text-gray-800 text-3xl font-bold mt-1">{missionStats.planifiees}</div>
            </div>
            <div className="bg-white border border-gray-300 rounded-lg p-4">
              <div className="text-gray-700 text-sm font-medium opacity-90">🔄 En cours</div>
              <div className="text-gray-800 text-3xl font-bold mt-1">{missionStats.en_cours}</div>
            </div>
            <div className="bg-white border border-gray-300 rounded-lg p-4">
              <div className="text-gray-700 text-sm font-medium opacity-90">✅ Terminées</div>
              <div className="text-gray-800 text-3xl font-bold mt-1">{missionStats.terminees}</div>
            </div>
          </div>

          {/* Liste des missions du technicien */}
          <div className="mt-6">
            <h4 className="text-lg font-semibold text-gray-800 mb-3">📋 Missions assignées</h4>
            <div className="space-y-3">
              {Array.isArray(missions) && missions.slice(0, 3).map((mission) => (
                <div key={mission.id} className="bg-white border border-gray-300 rounded-lg p-4 hover:border-gray-400 hover:shadow-md transition cursor-pointer"
                  onClick={() => {
                    setSelectedMissionDetails(mission);
                    setShowMissionDetailsModal(true);
                  }}>
                  <div className="flex justify-between items-start">
                    <div>
                      <h5 className="text-gray-800 font-semibold">{mission.titre}</h5>
                      <p className="text-gray-700 text-sm mt-1">
                        📍 {mission.pays}, {mission.province}
                      </p>
                      <p className="text-gray-600 text-xs mt-1">
                        ⏱️ {mission.nombre_jours} jour(s)
                      </p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      mission.statut === 'terminee' ? 'bg-green-500 text-white' :
                      mission.statut === 'en_cours' ? 'bg-blue-500 text-white' :
                      'bg-yellow-500 text-white'
                    }`}>
                      {mission.statut === 'terminee' ? '✅' :
                       mission.statut === 'en_cours' ? '🔄' :
                       '📅'}
                    </span>
                  </div>
                </div>
              ))}
              {(!Array.isArray(missions) || missions.length === 0) && (
                <div className="text-gray-600 text-center py-4">
                  Aucune mission assignée
                </div>
              )}
              {Array.isArray(missions) && missions.length > 3 && (
                <button
                  onClick={() => setActiveMenu('missions')}
                  className="w-full bg-white border border-gray-300 rounded-lg p-3 text-gray-800 font-medium hover:border-gray-400 hover:shadow-md transition"
                >
                  Voir toutes les missions ({missions.length})
                </button>
              )}
            </div>
          </div>

          {/* Liste des outils du technicien */}
          <div className="mt-6">
            <h4 className="text-lg font-semibold text-gray-800 mb-3">🔧 Mes outils assignés</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {Array.isArray(mesOutils) && mesOutils.map((outil) => (
                <div key={outil.id} className="bg-white border border-gray-300 rounded-lg p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h5 className="text-gray-800 font-semibold text-sm">{outil.nom}</h5>
                      {outil.reference && (
                        <p className="text-gray-600 text-xs mt-1">
                          Réf: {outil.reference}
                        </p>
                      )}
                      <p className="text-gray-600 text-xs mt-1">
                        Qté: {outil.quantite_disponible || outil.quantite_stock}
                      </p>
                    </div>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      outil.etat === 'neuf' ? 'bg-green-500 text-white' :
                      outil.etat === 'bon' ? 'bg-blue-500 text-white' :
                      outil.etat === 'use' ? 'bg-yellow-500 text-white' :
                      'bg-red-500 text-white'
                    }`}>
                      {outil.etat}
                    </span>
                  </div>
                </div>
              ))}
              {(!Array.isArray(mesOutils) || mesOutils.length === 0) && (
                <div className="text-white text-center py-4 opacity-70 col-span-2">
                  Aucun outil assigné
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Taux de change */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 lg:p-6">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">
              💱 {t('dashboard.exchangeRate')}
            </h3>
            <p className="text-3xl font-bold text-green-600 mt-2">
              1 USD = {tauxChange.taux_change_actuel.toLocaleString()} FC
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  const renderClientsContent = () => {
    // Filtrage des clients
    const filteredClients = Array.isArray(clients) ? clients.filter(client => {
      if (!searchClients) return true;
      const search = searchClients.toLowerCase();
      const fullName = `${client.prenom || ''} ${client.nom || ''} ${client.postnom || ''}`.toLowerCase();
      return fullName.includes(search) || 
             (client.email && client.email.toLowerCase().includes(search)) ||
             (client.telephone && client.telephone.includes(search));
    }) : [];

    return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white">Gestion des clients</h3>
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          {/* Barre de recherche */}
          <div className="relative">
            <input
              type="text"
              placeholder="Rechercher un client..."
              value={searchClients}
              onChange={(e) => setSearchClients(e.target.value)}
              className="w-full sm:w-64 px-4 py-2 pl-10 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
            <svg className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <button 
            onClick={() => {
              closeAllModals();
              resetClientForm();
              setShowClientModal(true);
            }}
            className="bg-white border-2 border-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:border-gray-400 hover:shadow-md transition flex items-center gap-2"
          >
            <span>👥</span> {t('clients.add')}
          </button>
        </div>
      </div>

      {/* AFFICHAGE MOBILE : Cards empilées */}
      <div className="lg:hidden">
        <div className="space-y-4">
          {filteredClients.map((client) => (
            <div key={client.id || client.email || Math.random()} 
                 className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
              {/* Header de la card avec nom et avatar */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-3">
                  <div className="h-12 w-12 rounded-full bg-purple-500 flex items-center justify-center flex-shrink-0">
                    <span className="text-white font-bold text-lg">
                      {client.nom.charAt(0)}{client.prenom ? client.prenom.charAt(0) : ''}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                      {`${client.prenom || ''} ${client.nom} ${client.postnom || ''}`.trim()}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Client depuis {client.date_creation ? new Date(client.date_creation).toLocaleDateString('fr-FR') : 'Date inconnue'}
                    </p>
                  </div>
                </div>
                
                {/* Badge véhicules */}
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100">
                  {client.vehicules?.length || 0} véhicule(s)
                </span>
              </div>

              {/* Informations de contact */}
              <div className="space-y-2 mb-4">
                <div className="flex items-center space-x-2">
                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                  </svg>
                  <span className="text-sm text-gray-900 dark:text-white font-medium break-all">
                    {client.email}
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                  <span className="text-sm text-gray-600 dark:text-gray-300">
                    {client.telephone}
                  </span>
                </div>
              </div>

              {/* Boutons d'action */}
              <div className="flex space-x-3">
                <button
                  onClick={() => {
                    setPrintClient(client);
                    setShowPrintClientModal(true);
                  }}
                  className="flex-1 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 px-4 py-2 rounded-lg font-medium flex items-center justify-center space-x-2 hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                  <span>Voir</span>
                </button>
                <button
                  onClick={() => {
                    setPrintClient(client);
                    setShowPrintClientModal(true);
                  }}
                  className="bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 px-4 py-2 rounded-lg font-medium flex items-center justify-center hover:bg-green-100 dark:hover:bg-green-900/30 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                  </svg>
                </button>
                <button
                  onClick={async () => {
                    if (window.confirm(t('clients.deleteConfirm'))) {
                      try {
                        // Appeler l'API de suppression
                        await apiCall('DELETE', `/api/clients/${client.id}`);
                        
                        // Recharger la liste des clients
                        const response = await apiCall('GET', '/api/clients');
                        setClients(response.data || []);
                        
                        showNotification(t('msg.clientDeleted'), 'success');
                      } catch (error) {
                        console.error('Erreur lors de la suppression du client:', error);
                        showNotification(t('msg.error'), 'error');
                      }
                    }
                  }}
                  className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 px-4 py-2 rounded-lg font-medium flex items-center justify-center hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
          {filteredClients.length === 0 && searchClients && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-8 text-center">
              <p className="text-gray-500 dark:text-gray-400">Aucun client trouvé pour &quot;{searchClients}&quot;</p>
            </div>
          )}
          {filteredClients.length === 0 && !searchClients && Array.isArray(clients) && clients.length === 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-8 text-center">
              <p className="text-gray-500 dark:text-gray-400">Aucun client enregistré</p>
            </div>
          )}
          {!Array.isArray(clients) && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-8 text-center">
              <p className="text-gray-500 dark:text-gray-400">Chargement des clients...</p>
            </div>
          )}
        </div>
      </div>

      {/* AFFICHAGE DESKTOP : Tableau classique */}
      <div className="hidden lg:block bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="overflow-x-auto max-h-96 lg:max-h-full overflow-y-auto border rounded-lg">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  {t('sales.client')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Contact
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Véhicules / Formules
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  {t('products.actions')}
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {filteredClients.map((client) => (
                <tr key={client.id || client.email || Math.random()} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="h-10 w-10 flex-shrink-0">
                        <div className="h-10 w-10 rounded-full bg-purple-500 flex items-center justify-center">
                          <span className="text-sm font-medium text-white">
                            {client.nom.charAt(0)}{client.prenom ? client.prenom.charAt(0) : ''}
                          </span>
                        </div>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {`${client.prenom || ''} ${client.nom} ${client.postnom || ''}`.trim()}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          Client depuis {client.date_creation ? new Date(client.date_creation).toLocaleDateString('fr-FR') : 'Date inconnue'}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900 dark:text-white">{client.email}</div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">{client.telephone || 'Non renseigné'}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-900 dark:text-white">
                      {client.vehicules && client.vehicules.length > 0 ? (
                        <div className="space-y-2">
                          {/* Affichage véhicules : Premier véhicule + nombre total */}
                          <div className="flex items-center space-x-2">
                            <span className="text-gray-600 dark:text-gray-400">
                              🚗 {client.vehicules[0].marque} {client.vehicules[0].modele}
                              {client.vehicules.length > 1 && (
                                <span className="ml-2 px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded-full text-xs font-medium">
                                  +{client.vehicules.length - 1}
                                </span>
                              )}
                            </span>
                          </div>
                          
                          {/* Affichage forfaits : Premier forfait + nombre total */}
                          {(() => {
                            const forfaits = Array.isArray(client.vehicules) ? 
                              client.vehicules.filter(v => v.formule).map(v => v.formule) : [];
                            const uniqueForfaits = [...new Set(forfaits)];
                            
                            if (uniqueForfaits.length > 0) {
                              return (
                                <div className="flex items-center space-x-2">
                                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                    uniqueForfaits[0] === 'Premium' ? 'bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200' :
                                    uniqueForfaits[0] === 'Standard' ? 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200' :
                                    'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
                                  }`}>
                                    📋 {uniqueForfaits[0]}
                                    {forfaits.length > 1 && (
                                      <span className="ml-1 px-1.5 py-0.5 bg-white dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-full text-xs">
                                        +{forfaits.length - 1}
                                      </span>
                                    )}
                                  </span>
                                </div>
                              );
                            }
                            return null;
                          })()}
                        </div>
                      ) : (
                        <span className="text-gray-500 dark:text-gray-400 italic">{t('msg.noVehicles')}</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                    <button
                      onClick={() => {
                        setPrintClient(client);
                        setShowPrintClientModal(true);
                      }}
                      className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
                      title="Voir la fiche client"
                    >
                      👁️ {t('btn.details')}
                    </button>
                    <button
                      onClick={() => {
                        setPrintClient(client);
                        setShowPrintClientModal(true);
                      }}
                      className="text-green-600 hover:text-green-900 dark:text-green-400 dark:hover:text-green-300"
                      title="Imprimer la fiche client"
                    >
                      🖨️ Imprimer
                    </button>
                    <button
                      onClick={async () => {
                        if (window.confirm(t('msg.confirm.deleteClient'))) {
                          try {
                            // Appeler l'API de suppression
                            await apiCall('DELETE', `/api/clients/${client.id}`);
                            
                            // Recharger la liste des clients
                            const response = await apiCall('GET', '/api/clients');
                            setClients(response.data || []);
                            
                            showNotification(t('msg.clientDeleted'), 'success');
                          } catch (error) {
                            console.error('Erreur lors de la suppression du client:', error);
                            showNotification(t('msg.clientDeleteError'), 'error');
                          }
                        }
                      }}
                      className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                    >
                      🗑️ {t('btn.delete')}
                    </button>
                  </td>
                </tr>
              ))}
              {filteredClients.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-6 py-4 text-center text-gray-500 dark:text-gray-400">
                    {searchClients ? `Aucun client trouvé pour "${searchClients}"` : t('msg.noClients')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );};

  const renderServicesContent = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white">{t('products.title')}</h3>
        <div className="flex space-x-3">
          <button
            onClick={async () => {
              // Recharger les catégories avant d'ouvrir le modal
              try {
                const categoriesRes = await apiCall('GET', '/api/categories');
                setCategories(categoriesRes.data || categoriesRes || []);
              } catch (error) {
                console.error('Erreur lors du chargement des catégories:', error);
              }
              setShowCategoriesListModal(true);
            }}
            className="bg-white border-2 border-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:border-gray-400 hover:shadow-md transition flex items-center gap-2"
          >
            <span>📋</span> {t('products.viewAllCategories')}
          </button>
          <button 
            onClick={async () => {
              closeAllModals();
              // Recharger les catégories avant d'ouvrir le modal
              try {
                const categoriesRes = await apiCall('GET', '/api/categories');
                setCategories(categoriesRes.data || categoriesRes || []);
              } catch (error) {
                console.error('Erreur lors du chargement des catégories:', error);
              }
              setShowServiceModal(true);
            }}
            className="bg-white border-2 border-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:border-gray-400 hover:shadow-md transition flex items-center gap-2"
          >
            <span>⚙️</span> {t('products.newService')}
          </button>
        </div>
      </div>

      {/* AFFICHAGE MOBILE : Cards empilées pour Services */}
      <div className="lg:hidden" style={{display: 'block', width: '100%'}}>
        <div className="space-y-4">
          {Array.isArray(services) && services.map((service) => (
            <div key={service.id || service.nom || Math.random()} 
                 className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4"
                 style={{display: 'block !important', width: '100% !important', maxWidth: 'none !important', minWidth: 'unset !important'}}>
              {/* Header de la card service */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <div className="h-12 w-12 rounded-lg bg-blue-500 flex items-center justify-center flex-shrink-0">
                      <span className="text-white font-bold text-xl">⚙️</span>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {service.nom}
                      </h3>
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200">
                        {service.categorie}
                      </span>
                    </div>
                  </div>
                  
                  {/* Description */}
                  <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed mb-3 break-words">
                    {service.description || 'Aucune description disponible'}
                  </p>
                </div>
              </div>

              {/* PRIX FORCÉ VERTICAL AVEC STYLES INLINE */}
              <div style={{display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px', width: '100%'}}>
                <div style={{backgroundColor: '#dcfce7', borderRadius: '8px', padding: '12px', width: '100%', display: 'block'}}>
                  <div style={{display: 'flex', alignItems: 'center', gap: '8px'}}>
                    <span style={{fontSize: '20px'}}>💰</span>
                    <div>
                      <p style={{fontSize: '12px', color: '#6b7280', margin: '0'}}>Prix USD</p>
                      <p style={{fontSize: '18px', fontWeight: 'bold', color: '#059669', margin: '0'}}>
                        ${service.prix_usd || 0}
                      </p>
                    </div>
                  </div>
                </div>
                
                <div style={{backgroundColor: '#dbeafe', borderRadius: '8px', padding: '12px', width: '100%', display: 'block'}}>
                  <div style={{display: 'flex', alignItems: 'center', gap: '8px'}}>
                    <span style={{fontSize: '20px'}}>🪙</span>
                    <div>
                      <p style={{fontSize: '12px', color: '#6b7280', margin: '0'}}>Prix FC</p>
                      <p style={{fontSize: '18px', fontWeight: 'bold', color: '#2563eb', margin: '0'}}>
                        {service.prix_fc?.toLocaleString() || 0} FC
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Durée estimée */}
              <div className="flex items-center space-x-2 mb-4">
                <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-sm text-gray-600 dark:text-gray-300">
                  Durée: {service.duree_estimee ? `${service.duree_estimee}h` : 'Non définie'}
                </span>
              </div>

              {/* Boutons d'action */}
              <div className="flex space-x-3">
                <button
                  onClick={async () => {
                    try {
                      const categoriesRes = await apiCall('GET', '/api/categories');
                      setCategories(categoriesRes.data || categoriesRes || []);
                    } catch (error) {
                      console.error('Erreur lors du chargement des catégories:', error);
                    }
                    
                    setEditingService(service);
                    setServiceForm({
                      nom: service.nom || '',
                      description: service.description || '',
                      prix_usd: service.prix_usd || '',
                      prix_fc: service.prix_fc || '',
                      categorie: service.categorie || '',
                      duree_estimee: service.duree_estimee || ''
                    });
                    setShowServiceModal(true);
                  }}
                  className="flex-1 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 px-4 py-2 rounded-lg font-medium flex items-center justify-center space-x-2 hover:bg-indigo-100 dark:hover:bg-indigo-900/30 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  <span>Modifier</span>
                </button>
                <button
                  onClick={async () => {
                    if (window.confirm('Êtes-vous sûr de vouloir supprimer ce service ?')) {
                      try {
                        await apiCall('DELETE', `/api/services/${service.id}`);
                        const response = await apiCall('GET', '/api/services');
                        setServices(response.data || []);
                        showNotification('Service supprimé avec succès', 'success');
                      } catch (error) {
                        console.error('Erreur lors de la suppression du service:', error);
                        showNotification('Erreur lors de la suppression du service', 'error');
                      }
                    }
                  }}
                  className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 px-4 py-2 rounded-lg font-medium flex items-center justify-center hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
          
          {Array.isArray(services) && services.length === 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-8 text-center">
              <p className="text-gray-500 dark:text-gray-400">Aucun service enregistré</p>
            </div>
          )}
          {!Array.isArray(services) && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-8 text-center">
              <p className="text-gray-500 dark:text-gray-400">Chargement des services...</p>
            </div>
          )}
        </div>
      </div>

      {/* AFFICHAGE DESKTOP : Tableau classique Services */}
      <div className="hidden lg:block bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="overflow-x-auto max-h-96 lg:max-h-full overflow-y-auto border rounded-lg">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  {t('products.service')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  {t('products.category')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  {t('products.priceUSD')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  {t('products.priceFC')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  {t('products.duration')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  {t('products.actions')}
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {Array.isArray(services) && services.map((service) => (
                <tr key={service.id || service.nom || Math.random()} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-3 lg:px-6 py-4">
                    <div>
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {service.nom}
                      </div>
                      <div className="text-xs lg:text-sm text-gray-500 dark:text-gray-400 leading-relaxed max-w-xs lg:max-w-sm break-words">
                        {service.description || 'Aucune description disponible'}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200">
                      {service.categorie}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    ${service.prix_usd}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {service.prix_fc?.toLocaleString()} FC
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {service.duree_estimee ? `${service.duree_estimee}h` : 'Non définie'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                    <button
                      onClick={async () => {
                        try {
                          const categoriesRes = await apiCall('GET', '/api/categories');
                          setCategories(categoriesRes.data || categoriesRes || []);
                        } catch (error) {
                          console.error('Erreur lors du chargement des catégories:', error);
                        }
                        
                        setEditingService(service);
                        setServiceForm({
                          nom: service.nom || '',
                          description: service.description || '',
                          prix_usd: service.prix_usd || '',
                          prix_fc: service.prix_fc || '',
                          categorie: service.categorie || '',
                          duree_estimee: service.duree_estimee || ''
                        });
                        setShowServiceModal(true);
                      }}
                      className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300"
                    >
                      ✏️ Modifier
                    </button>
                    <button
                      onClick={async () => {
                        if (window.confirm('Êtes-vous sûr de vouloir supprimer ce service ?')) {
                          try {
                            await apiCall('DELETE', `/api/services/${service.id}`);
                            const response = await apiCall('GET', '/api/services');
                            setServices(response.data || []);
                            showNotification('Service supprimé avec succès', 'success');
                          } catch (error) {
                            console.error('Erreur lors de la suppression du service:', error);
                            showNotification('Erreur lors de la suppression du service', 'error');
                          }
                        }
                      }}
                      className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                    >
                      🗑️ {t('btn.delete')}
                    </button>
                  </td>
                </tr>
              ))}
              {Array.isArray(services) && services.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-6 py-4 text-center text-gray-500 dark:text-gray-400">
                    Aucun service enregistré
                  </td>
                </tr>
              )}
              {!Array.isArray(services) && (
                <tr>
                  <td colSpan="6" className="px-6 py-4 text-center text-gray-500 dark:text-gray-400">
                    Chargement des services...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderFacturesContent = () => {
    // Filtrage des factures
    const filteredFactures = Array.isArray(factures) ? factures.filter(facture => {
      if (!searchFactures) return true;
      const search = searchFactures.toLowerCase();
      return (facture.numero && facture.numero.toLowerCase().includes(search)) || 
             (facture.client_nom && facture.client_nom.toLowerCase().includes(search));
    }) : [];

    return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white">Gestion des factures, devis et proformas</h3>
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          {/* Barre de recherche */}
          <div className="relative">
            <input
              type="text"
              placeholder="Rechercher une facture..."
              value={searchFactures}
              onChange={(e) => setSearchFactures(e.target.value)}
              className="w-full sm:w-64 px-4 py-2 pl-10 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
            <svg className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <div className="flex space-x-3">
            <button 
              onClick={() => {
                closeAllModals();
                setShowFactureModal(true);
              }}
              className="bg-white border-2 border-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:border-gray-400 hover:shadow-md transition flex items-center gap-2"
            >
              <span>📄</span> + Facture
            </button>
            <button 
              onClick={() => {
                closeAllModals();
                setShowDevisModal(true);
              }}
              className="bg-white border-2 border-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:border-gray-400 hover:shadow-md transition flex items-center gap-2"
            >
              <span>📋</span> + Devis
            </button>
            <button 
              onClick={() => {
                closeAllModals();
                setShowProformaModal(true);
              }}
              className="bg-white border-2 border-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:border-gray-400 hover:shadow-md transition flex items-center gap-2"
            >
              <span>📑</span> + Proforma
            </button>
          </div>
        </div>
      </div>

      {/* Onglets Factures / Devis / Proforma */}
      <div className="flex space-x-4 border-b border-gray-200 dark:border-gray-700">
        <button
          onClick={() => setSelectedFactureTab('factures')}
          className={`pb-4 px-2 font-medium text-sm transition-colors ${
            selectedFactureTab === 'factures'
              ? 'border-b-2 border-purple-500 text-purple-600 dark:text-purple-400'
              : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
          }`}
        >
          📄 Factures
        </button>
        <button
          onClick={() => setSelectedFactureTab('devis')}
          className={`pb-4 px-2 font-medium text-sm transition-colors ${
            selectedFactureTab === 'devis'
              ? 'border-b-2 border-blue-500 text-blue-600 dark:text-blue-400'
              : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
          }`}
        >
          📋 Devis
        </button>
        <button
          onClick={() => setSelectedFactureTab('proformas')}
          className={`pb-4 px-2 font-medium text-sm transition-colors ${
            selectedFactureTab === 'proformas'
              ? 'border-b-2 border-green-500 text-green-600 dark:text-green-400'
              : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
          }`}
        >
          📑 Proformas
        </button>
      </div>

      {/* Contenu selon l'onglet sélectionné */}
      {selectedFactureTab === 'factures' && (
        <>

      {/* AFFICHAGE : Tableau des Factures */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="overflow-x-auto max-h-96 lg:max-h-full overflow-y-auto border rounded-lg">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-100 dark:bg-gray-600 border-b-2 border-gray-200 dark:border-gray-500">
              <tr>
                <th className="px-3 lg:px-6 py-3 lg:py-4 text-left text-xs lg:text-sm font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wide border-r border-gray-200 dark:border-gray-500">
                  Numéro
                </th>
                <th className="px-3 lg:px-6 py-3 lg:py-4 text-left text-xs lg:text-sm font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wide border-r border-gray-200 dark:border-gray-500">
                  Client
                </th>
                <th className="px-3 lg:px-6 py-3 lg:py-4 text-left text-xs lg:text-sm font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wide border-r border-gray-200 dark:border-gray-500">
                  Montant
                </th>
                <th className="px-3 lg:px-6 py-3 lg:py-4 text-left text-xs lg:text-sm font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wide border-r border-gray-200 dark:border-gray-500">
                  Statut
                </th>
                <th className="px-3 lg:px-6 py-3 lg:py-4 text-left text-xs lg:text-sm font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wide">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  {t('products.actions')}
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {filteredFactures.map((facture) => (
                <tr key={facture.id || facture.numero || Math.random()} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900 dark:text-white">
                      {facture.numero}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900 dark:text-white">
                      {facture.client_nom || 'Client inconnu'}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900 dark:text-white">
                      {facture.devise === 'USD' ? 
                        `$${facture.total || facture.montant_total || facture.total_usd || 0}` : 
                        `${(facture.total || facture.montant_total || facture.total_fc || 0).toLocaleString()} FC`}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      facture.statut === 'payee' ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200' :
                      facture.statut === 'proforma' ? 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200' :
                      facture.statut === 'partiellement_payee' ? 'bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200' :
                      facture.statut === 'annulee' ? 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200' :
                      'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
                    }`}>
                      {facture.statut === 'payee' ? '✅ Payée' :
                       facture.statut === 'proforma' ? '📋 Proforma' :
                       facture.statut === 'partiellement_payee' ? '🟡 Partielle' :
                       facture.statut === 'annulee' ? '❌ Annulée' :
                       '⏳ En attente'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {facture.date_creation ? new Date(facture.date_creation).toLocaleDateString('fr-FR') : 'N/A'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                    <button
                      onClick={() => {
                        setPrintFacture(facture);
                        setShowPrintModal(true);
                      }}
                      className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
                    >
                      👁️ Voir
                    </button>
                    <button
                      onClick={() => {
                        setPrintFacture(facture);
                        setShowPrintModal(true);
                      }}
                      className="text-green-600 hover:text-green-900 dark:text-green-400 dark:hover:text-green-300"
                    >
                      🖨️ Imprimer
                    </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Boutons d'action */}
              <div className="flex space-x-2">
                <button
                  onClick={() => {
                    setPrintFacture(facture);
                    setShowPrintModal(true);
                  }}
                  className="flex-1 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 px-3 py-2 rounded-lg font-medium flex items-center justify-center space-x-2 hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                  <span>Voir</span>
                </button>
                <button
                  onClick={() => {
                    const client = clients.find(c => c.id === facture.client_id);
                    setPrintFacture(facture);
                    setShowPrintModal(true);
                  }}
                  className="flex-1 bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 px-3 py-2 rounded-lg font-medium flex items-center justify-center space-x-2 hover:bg-green-100 dark:hover:bg-green-900/30 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                  </svg>
                  <span>Print</span>
                </button>
                <button
                  onClick={async () => {
                    if (window.confirm('Êtes-vous sûr de vouloir supprimer cette facture ?')) {
                      try {
                        await apiCall('DELETE', `/api/factures/${facture.id}`);
                        const response = await apiCall('GET', '/api/factures');
                        setFactures(response.data || []);
                        showNotification('Facture supprimée avec succès', 'success');
                      } catch (error) {
                        console.error('Erreur lors de la suppression de la facture:', error);
                        showNotification('Erreur lors de la suppression de la facture', 'error');
                      }
                    }
                  }}
                  className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 px-3 py-2 rounded-lg font-medium flex items-center justify-center hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
          
          {filteredFactures.length === 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-8 text-center">
              <p className="text-gray-500 dark:text-gray-400">
                {searchFactures ? `Aucune facture trouvée pour "${searchFactures}"` : 'Aucune facture enregistrée'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* AFFICHAGE DESKTOP : Tableau classique Factures */}
      <div className="hidden lg:block bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="overflow-x-auto max-h-96 lg:max-h-full overflow-y-auto border rounded-lg">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-100 dark:bg-gray-600 border-b-2 border-gray-200 dark:border-gray-500">
              <tr>
                <th className="px-3 lg:px-6 py-3 lg:py-4 text-left text-xs lg:text-sm font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wide border-r border-gray-200 dark:border-gray-500">
                  Numéro
                </th>
                <th className="px-3 lg:px-6 py-3 lg:py-4 text-left text-xs lg:text-sm font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wide border-r border-gray-200 dark:border-gray-500">
                  Client
                </th>
                <th className="px-3 lg:px-6 py-3 lg:py-4 text-left text-xs lg:text-sm font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wide border-r border-gray-200 dark:border-gray-500">
                  Montant
                </th>
                <th className="px-3 lg:px-6 py-3 lg:py-4 text-left text-xs lg:text-sm font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wide border-r border-gray-200 dark:border-gray-500">
                  Statut
                </th>
                <th className="px-3 lg:px-6 py-3 lg:py-4 text-left text-xs lg:text-sm font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wide">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  {t('products.actions')}
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {filteredFactures.map((facture) => (
                <tr key={facture.id || facture.numero || Math.random()} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900 dark:text-white">
                      {facture.numero}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900 dark:text-white">
                      {facture.client_nom || 'Client inconnu'}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900 dark:text-white">
                      {facture.devise === 'USD' ? 
                        `$${facture.total || facture.montant_total || facture.total_usd || 0}` : 
                        `${(facture.total || facture.montant_total || facture.total_fc || 0).toLocaleString()} FC`}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      facture.statut === 'payee' ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200' :
                      facture.statut === 'proforma' ? 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200' :
                      facture.statut === 'partiellement_payee' ? 'bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200' :
                      facture.statut === 'annulee' ? 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200' :
                      'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
                    }`}>
                      {facture.statut === 'payee' ? '✅ Payée' :
                       facture.statut === 'proforma' ? '📋 Proforma' :
                       facture.statut === 'partiellement_payee' ? '🟡 Partielle' :
                       facture.statut === 'annulee' ? '❌ Annulée' :
                       '⏳ En attente'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {facture.date_creation ? new Date(facture.date_creation).toLocaleDateString('fr-FR') : 'N/A'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                    <button
                      onClick={() => {
                        setPrintFacture(facture);
                        setShowPrintModal(true);
                      }}
                      className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
                    >
                      👁️ Voir
                    </button>
                    <button
                      onClick={() => {
                        setPrintFacture(facture);
                        setShowPrintModal(true);
                      }}
                      className="text-green-600 hover:text-green-900 dark:text-green-400 dark:hover:text-green-300"
                    >
                      🖨️ Imprimer
                    </button>
                    <button
                      onClick={async () => {
                        if (window.confirm('Êtes-vous sûr de vouloir supprimer cette facture ?')) {
                          try {
                            await apiCall('DELETE', `/api/factures/${facture.id}`);
                            const response = await apiCall('GET', '/api/factures');
                            setFactures(response.data || []);
                            showNotification('Facture supprimée avec succès', 'success');
                          } catch (error) {
                            console.error('Erreur lors de la suppression de la facture:', error);
                            showNotification('Erreur lors de la suppression de la facture', 'error');
                          }
                        }
                      }}
                      className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                    >
                      🗑️ {t('btn.delete')}
                    </button>
                  </td>
                </tr>
              ))}
              {filteredFactures.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-6 py-4 text-center text-gray-500 dark:text-gray-400">
                    {searchFactures ? `Aucune facture trouvée pour "${searchFactures}"` : 'Aucune facture enregistrée'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      </>
      )}

      {/* Contenu de l'onglet Devis */}
      {selectedFactureTab === 'devis' && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
          <div className="p-6">
            <div className="overflow-x-auto max-h-96 lg:max-h-full overflow-y-auto border rounded-lg">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Numéro
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Client
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Montant
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Statut
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {Array.isArray(devis) && devis.map((devisItem) => (
                    <tr key={devisItem.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {devisItem.numero}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 dark:text-white">
                          {devisItem.client_nom || 'Client inconnu'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {devisItem.devise === 'USD' ? `$${devisItem.total}` : `${devisItem.total?.toLocaleString()} FC`}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          devisItem.statut === 'accepte' ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200' :
                          devisItem.statut === 'refuse' ? 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200' :
                          devisItem.statut === 'expire' ? 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200' :
                          'bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200'
                        }`}>
                          {devisItem.statut === 'accepte' ? '✅ Accepté' :
                           devisItem.statut === 'refuse' ? '❌ Refusé' :
                           devisItem.statut === 'expire' ? '⏰ Expiré' :
                           '⏳ En attente'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                        <button
                          onClick={() => {
                            setPrintFacture(devisItem);
                            setShowPrintModal(true);
                          }}
                          className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
                        >
                          👁️ Voir
                        </button>
                      </td>
                    </tr>
                  ))}
                  {Array.isArray(devis) && devis.length === 0 && (
                    <tr>
                      <td colSpan="5" className="px-6 py-4 text-center text-gray-500 dark:text-gray-400">
                        Aucun devis enregistré
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Contenu de l'onglet Proforma */}
      {selectedFactureTab === 'proformas' && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
          <div className="p-6">
            <div className="overflow-x-auto max-h-96 lg:max-h-full overflow-y-auto border rounded-lg">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Numéro
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Client
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Montant
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Statut
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {Array.isArray(proformas) && proformas.map((proforma) => (
                    <tr key={proforma.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {proforma.numero}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 dark:text-white">
                          {proforma.client_nom || 'Client inconnu'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {proforma.devise === 'USD' ? `$${proforma.total_ttc_usd || proforma.total}` : `${proforma.total_ttc_fc?.toLocaleString()} FC`}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          proforma.statut === 'convertie' ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200' :
                          proforma.statut === 'envoye' ? 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200' :
                          'bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200'
                        }`}>
                          {proforma.statut === 'convertie' ? '✅ Convertie' :
                           proforma.statut === 'envoye' ? '📤 Envoyé' :
                           '📝 Brouillon'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                        <button
                          onClick={() => {
                            setPrintFacture(proforma);
                            setShowPrintModal(true);
                          }}
                          className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
                        >
                          👁️ Voir
                        </button>
                        {proforma.statut !== 'convertie' && (
                          <button
                            onClick={async () => {
                              if (window.confirm('Convertir ce proforma en facture ?')) {
                                try {
                                  await apiCall('POST', `/api/proformas/${proforma.id}/convert-to-facture`);
                                  showNotification('Proforma converti en facture avec succès', 'success');
                                  // Recharger les données
                                  const proformasRes = await apiCall('GET', '/api/proformas');
                                  setProformas(proformasRes.data || proformasRes || []);
                                  const facturesRes = await apiCall('GET', '/api/factures');
                                  setFactures(facturesRes.data || facturesRes || []);
                                } catch (error) {
                                  console.error('Erreur lors de la conversion:', error);
                                  showNotification('Erreur lors de la conversion', 'error');
                                }
                              }
                            }}
                            className="text-green-600 hover:text-green-900 dark:text-green-400 dark:hover:text-green-300"
                          >
                            ✅ Convertir en facture
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {Array.isArray(proformas) && proformas.length === 0 && (
                    <tr>
                      <td colSpan="5" className="px-6 py-4 text-center text-gray-500 dark:text-gray-400">
                        Aucun proforma enregistré
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );};


  const renderMissionsContent = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white">Gestion des Missions</h3>
        <button 
          onClick={() => {
            closeAllModals();
            setShowMissionModal(true);
          }}
          className="bg-white border-2 border-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:border-gray-400 hover:shadow-md transition flex items-center gap-2"
        >
          <span>🎯</span> + Nouvelle mission
        </button>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
        <div className="p-6">
          <div className="overflow-x-auto max-h-96 lg:max-h-full overflow-y-auto border rounded-lg">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Titre
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Pays / Province
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Technicien
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Durée
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Statut
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {Array.isArray(missions) && missions.map((mission) => (
                  <tr key={mission.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {mission.titre}
                      </div>
                      {mission.client_nom && (
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          Client: {mission.client_nom}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {mission.pays}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {mission.province}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {mission.technicien_nom || 'Non assigné'}
                      </div>
                      {mission.technicien_email && (
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {mission.technicien_email}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {mission.nombre_jours} jour(s)
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        mission.statut === 'terminee' ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200' :
                        mission.statut === 'en_cours' ? 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200' :
                        mission.statut === 'annulee' ? 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200' :
                        'bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200'
                      }`}>
                        {mission.statut === 'terminee' ? '✅ Terminée' :
                         mission.statut === 'en_cours' ? '🔄 En cours' :
                         mission.statut === 'annulee' ? '❌ Annulée' :
                         '📅 Planifiée'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      <button
                        onClick={() => {
                          setMissionForm({
                            titre: mission.titre,
                            province: mission.province,
                            pays: mission.pays,
                            nombre_jours: mission.nombre_jours,
                            installation: mission.installation || '',
                            equipement: mission.equipement || '',
                            vehicule: mission.vehicule || '',
                            moto: mission.moto || '',
                            rapport_installation: mission.rapport_installation || '',
                            rapport_mission: mission.rapport_mission || '',
                            outil_installation: mission.outil_installation || '',
                            autres: mission.autres || '',
                            client_id: mission.client_id || '',
                            technicien_id: mission.technicien_id || '',
                            statut: mission.statut
                          });
                          setEditingMission(mission);
                          setShowMissionModal(true);
                        }}
                        className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
                      >
                        ✏️ Modifier
                      </button>
                      <button
                        onClick={async () => {
                          if (window.confirm('Supprimer cette mission ?')) {
                            try {
                              await apiCall('DELETE', `/api/missions/${mission.id}`);
                              showNotification('Mission supprimée avec succès', 'success');
                              const missionsRes = await apiCall('GET', '/api/missions');
                              setMissions(missionsRes.data || missionsRes || []);
                            } catch (error) {
                              console.error('Erreur lors de la suppression:', error);
                              showNotification('Erreur lors de la suppression', 'error');
                            }
                          }
                        }}
                        className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                      >
                        🗑️ Supprimer
                      </button>
                    </td>
                  </tr>
                ))}
                {Array.isArray(missions) && missions.length === 0 && (
                  <tr>
                    <td colSpan="6" className="px-6 py-4 text-center text-gray-500 dark:text-gray-400">
                      Aucune mission enregistrée
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );


  const renderPaymentsContent = () => {
    // Filtrage des paiements
    const filteredPaiements = Array.isArray(paiements) ? paiements.filter(paiement => {
      if (!searchPaiements) return true;
      const search = searchPaiements.toLowerCase();
      return (paiement.facture_numero && paiement.facture_numero.toLowerCase().includes(search)) || 
             (paiement.client_nom && paiement.client_nom.toLowerCase().includes(search)) ||
             (paiement.methode_paiement && paiement.methode_paiement.toLowerCase().includes(search));
    }) : [];

    return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white">{t('payments.title2')}</h3>
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          {/* Barre de recherche */}
          <div className="relative">
            <input
              type="text"
              placeholder="Rechercher un paiement..."
              value={searchPaiements}
              onChange={(e) => setSearchPaiements(e.target.value)}
              className="w-full sm:w-64 px-4 py-2 pl-10 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
            <svg className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <button 
            onClick={() => {
              closeAllModals();
              setShowPaiementModal(true);
            }}
            className="bg-white border-2 border-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:border-gray-400 hover:shadow-md transition flex items-center gap-2"
          >
            <span>💳</span> {t('payments.newPayment')}
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="overflow-x-auto max-h-96 lg:max-h-full overflow-y-auto border rounded-lg">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Facture
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Client
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Montant
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Méthode
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  {t('products.actions')}
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {filteredPaiements.map((paiement) => (
                <tr key={paiement.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900 dark:text-white">
                      {paiement.facture_numero || `#${paiement.facture_id}`}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900 dark:text-white">
                      {paiement.client_nom || 'Client inconnu'}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900 dark:text-white">
                      {paiement.devise === 'USD' ? `$${paiement.montant}` : `${paiement.montant?.toLocaleString()} FC`}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      paiement.methode_paiement === 'especes' ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200' :
                      paiement.methode_paiement === 'carte_bancaire' ? 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200' :
                      paiement.methode_paiement === 'virement' ? 'bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200' :
                      'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
                    }`}>
                      {paiement.methode_paiement === 'especes' ? '💵 Espèces' :
                       paiement.methode_paiement === 'carte_bancaire' ? '💳 Carte' :
                       paiement.methode_paiement === 'virement' ? '🏦 Virement' :
                       paiement.methode_paiement === 'mobile_money' ? '📱 Mobile Money' :
                       paiement.methode_paiement}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {paiement.date_paiement ? new Date(paiement.date_paiement).toLocaleDateString('fr-FR') : 'N/A'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                    <button
                      onClick={() => {
                        setSelectedPaiementDetails(paiement);
                        setShowPaiementDetailsModal(true);
                      }}
                      className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
                    >
                      👁️ Voir
                    </button>
                    <button
                      onClick={async () => {
                        if (window.confirm('Êtes-vous sûr de vouloir supprimer ce paiement ?')) {
                          try {
                            // Appeler l'API de suppression
                            await apiCall('DELETE', `/api/paiements/${paiement.id}`);
                            
                            // Recharger la liste des paiements
                            const response = await apiCall('GET', '/api/paiements');
                            setPaiements(response.data || []);
                            
                            showNotification('Paiement supprimé avec succès', 'success');
                          } catch (error) {
                            console.error('Erreur lors de la suppression du paiement:', error);
                            showNotification('Erreur lors de la suppression du paiement', 'error');
                          }
                        }
                      }}
                      className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                    >
                      🗑️ {t('btn.delete')}
                    </button>
                  </td>
                </tr>
              ))}
              {filteredPaiements.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-6 py-4 text-center text-gray-500 dark:text-gray-400">
                    {searchPaiements ? `Aucun paiement trouvé pour "${searchPaiements}"` : 'Aucun paiement enregistré'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );};

  const renderSalesContent = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white">{t('sales.title')}</h3>
        <button 
          onClick={() => {
            closeAllModals();
            setShowOpportuniteModal(true);
          }}
          className="bg-white border-2 border-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:border-gray-400 hover:shadow-md transition flex items-center gap-2"
        >
          <span>🎯</span> {t('sales.newOpportunity')}
        </button>
      </div>

      {/* Section Opportunités */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h4 className="text-lg font-medium text-gray-900 dark:text-white">{t('sales.opportunities')}</h4>
        </div>
        <div className="p-6">
          <div className="overflow-x-auto max-h-96 lg:max-h-full overflow-y-auto border rounded-lg">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Titre
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Client
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Valeur
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Probabilité
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Étape
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {Array.isArray(opportunites) && opportunites.map((opportunite) => (
                  <tr key={opportunite.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {opportunite.titre}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {opportunite.client_nom || 'Client inconnu'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        ${opportunite.valeur_estimee_usd}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="text-sm font-medium text-gray-900 dark:text-white mr-2">
                          {opportunite.probabilite}%
                        </div>
                        <div className="w-16 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                          <div 
                            className="bg-green-500 h-2 rounded-full" 
                            style={{ width: `${opportunite.probabilite}%` }}
                          ></div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        opportunite.etape === 'prospect' ? 'bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200' :
                        opportunite.etape === 'qualification' ? 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200' :
                        opportunite.etape === 'negociation' ? 'bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200' :
                        opportunite.etape === 'gagne' ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200' :
                        'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200'
                      }`}>
                        {opportunite.etape === 'prospect' ? '🔍 Prospect' :
                         opportunite.etape === 'qualification' ? '📋 Qualification' :
                         opportunite.etape === 'negociation' ? '💬 Négociation' :
                         opportunite.etape === 'gagne' ? '✅ Gagné' :
                         '❌ Perdu'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      <button
                        onClick={() => {
                          setSelectedOpportuniteDetails(opportunite);
                          setShowOpportuniteDetailsModal(true);
                        }}
                        className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
                      >
                        👁️ Voir
                      </button>
                    </td>
                  </tr>
                ))}
                {Array.isArray(opportunites) && opportunites.length === 0 && (
                  <tr>
                    <td colSpan="6" className="px-6 py-4 text-center text-gray-500 dark:text-gray-400">
                      Aucune opportunité enregistrée
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );

  const renderToolsContent = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white">{t('tools.title')}</h3>
        <div className="flex space-x-3">
          <button 
            onClick={() => {
              closeAllModals();
              setShowOutilModal(true);
            }}
            className="bg-white border-2 border-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:border-gray-400 hover:shadow-md transition flex items-center gap-2"
          >
            <span>🔧</span> {t('tools.newTool')}
          </button>
        </div>
      </div>

      {/* Section Outils */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h4 className="text-lg font-medium text-gray-900 dark:text-white">{t('tools.toolList')}</h4>
        </div>
        <div className="p-6">
          <div className="overflow-x-auto max-h-96 lg:max-h-full overflow-y-auto border rounded-lg">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Outil
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Stock
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Prix USD
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {Array.isArray(outils) && outils.map((outil) => (
                  <tr key={outil.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {outil.nom}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          Réf: {outil.reference}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {outil.quantite_stock}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      ${outil.prix_unitaire_usd}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      <button
                        onClick={() => {
                          setEditingOutil(outil);
                          setOutilForm({
                            nom: outil.nom || '',
                            description: outil.description || '',
                            reference: outil.reference || '',
                            quantite_stock: outil.quantite_stock || 0,
                            prix_unitaire_usd: outil.prix_unitaire_usd || '',
                            fournisseur: outil.fournisseur || '',
                            date_achat: outil.date_achat || '',
                            etat: outil.etat || 'neuf',
                            localisation: outil.localisation || '',
                            numero_serie: outil.numero_serie || ''
                          });
                          setShowOutilModal(true);
                        }}
                        className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300"
                      >
                        ✏️ Modifier
                      </button>
                      <button
                        onClick={async () => {
                          if (window.confirm('Êtes-vous sûr de vouloir supprimer cet outil ?')) {
                            try {
                              // Appeler l'API de suppression
                              await apiCall('DELETE', `/api/outils/${outil.id}`);
                              
                              // Recharger la liste des outils
                              const response = await apiCall('GET', '/api/outils');
                              setOutils(response.data || []);
                              
                              showNotification('Outil supprimé avec succès', 'success');
                            } catch (error) {
                              console.error('Erreur lors de la suppression de l\'outil:', error);
                              showNotification('Erreur lors de la suppression de l\'outil', 'error');
                            }
                          }
                        }}
                        className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                      >
                        🗑️ {t('btn.delete')}
                      </button>
                    </td>
                  </tr>
                ))}
                {Array.isArray(outils) && outils.length === 0 && (
                  <tr>
                    <td colSpan="5" className="px-6 py-4 text-center text-gray-500 dark:text-gray-400">
                      Aucun outil enregistré
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      {/* Section Équipements */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow mt-6">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <h4 className="text-lg font-medium text-gray-900 dark:text-white">📦 Équipements d'installation</h4>
          <button 
            onClick={() => {
              closeAllModals();
              setShowEquipementModal(true);
            }}
            className="bg-white border-2 border-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:border-gray-400 hover:shadow-md transition flex items-center gap-2"
          >
            <span>📦</span> Nouvel équipement
          </button>
        </div>
        <div className="p-6">
          <div className="overflow-x-auto max-h-96 lg:max-h-full overflow-y-auto border rounded-lg">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Équipement
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Marque/Modèle
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    État
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Localisation
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-y-200 dark:divide-gray-700">
                {Array.isArray(equipements) && equipements.map((equipement) => (
                  <tr key={equipement.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {equipement.nom}
                      </div>
                      {equipement.numero_serie && (
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          S/N: {equipement.numero_serie}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {equipement.type_equipement || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {equipement.marque || '-'}
                      </div>
                      {equipement.modele && (
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          {equipement.modele}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        equipement.etat === 'neuf' ? 'bg-green-100 text-green-800' :
                        equipement.etat === 'bon' ? 'bg-blue-100 text-blue-800' :
                        equipement.etat === 'use' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {equipement.etat}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {equipement.localisation || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      <button
                        onClick={() => {
                          setEditingEquipement(equipement);
                          setEquipementForm({
                            nom: equipement.nom || '',
                            description: equipement.description || '',
                            type_equipement: equipement.type_equipement || '',
                            marque: equipement.marque || '',
                            modele: equipement.modele || '',
                            numero_serie: equipement.numero_serie || '',
                            puissance: equipement.puissance || '',
                            capacite: equipement.capacite || '',
                            tension: equipement.tension || '',
                            annee_fabrication: equipement.annee_fabrication || '',
                            date_installation: equipement.date_installation || '',
                            localisation: equipement.localisation || '',
                            etat: equipement.etat || 'neuf',
                            fournisseur: equipement.fournisseur || '',
                            prix_achat_usd: equipement.prix_achat_usd || '',
                            garantie_mois: equipement.garantie_mois || '',
                            notes: equipement.notes || ''
                          });
                          setShowEquipementModal(true);
                        }}
                        className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300"
                      >
                        ✏️ Modifier
                      </button>
                      <button
                        onClick={async () => {
                          if (window.confirm('Supprimer cet équipement ?')) {
                            try {
                              await apiCall('DELETE', `/api/equipements/${equipement.id}`);
                              const response = await apiCall('GET', '/api/equipements');
                              setEquipements(response.data || []);
                              showNotification('Équipement supprimé avec succès', 'success');
                            } catch (error) {
                              console.error('Erreur suppression équipement:', error);
                              showNotification('Erreur lors de la suppression', 'error');
                            }
                          }
                        }}
                        className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                      >
                        🗑️ Supprimer
                      </button>
                    </td>
                  </tr>
                ))}
                {Array.isArray(equipements) && equipements.length === 0 && (
                  <tr>
                    <td colSpan="6" className="px-6 py-4 text-center text-gray-500 dark:text-gray-400">
                      Aucun équipement enregistré
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );

  const renderUsersContent = () => (
    <div className="space-y-6">
      <h3 className="text-lg font-medium text-gray-900 dark:text-white">{t('users.title')}</h3>
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6">
        <UserManagement />
      </div>
    </div>
  );

  const renderReportsContent = () => {
    // Types de rapports disponibles
    const reportTypes = [
      { id: 'overview', name: t('reports.overview'), icon: '📊', description: t('reports.overview.desc') },
      { id: 'clients', name: t('reports.clients'), icon: '👥', description: t('reports.clients.desc') },
      { id: 'services', name: t('reports.services'), icon: '⚙️', description: t('reports.services.desc') },
      { id: 'financial', name: t('reports.financial'), icon: '💰', description: t('reports.financial.desc') },
      { id: 'sales', name: t('reports.sales'), icon: '🎯', description: t('reports.sales.desc') },
      { id: 'tools', name: t('reports.tools'), icon: '🔧', description: t('reports.tools.desc') }
    ];

    // Filtres de dates
    const dateFilters = [
      { id: 'today', name: t('reports.filters.today') },
      { id: 'thisWeek', name: t('reports.filters.thisWeek') },
      { id: 'thisMonth', name: t('reports.filters.thisMonth') },
      { id: 'thisYear', name: t('reports.filters.thisYear') },
      { id: 'custom', name: t('reports.filters.custom') }
    ];

    return (
      <div className="space-y-6">
        {/* Header avec contrôles */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
              {t('reports.title')}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {t('reports.subtitle')}
            </p>
          </div>
          
          <div className="flex flex-wrap items-center gap-3">
            {/* Filtre de dates */}
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
            >
              {dateFilters.map(filter => (
                <option key={filter.id} value={filter.id}>{filter.name}</option>
              ))}
            </select>

            {/* Boutons d'export */}
            <button
              onClick={exportToPDF}
              className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition text-sm flex items-center gap-2"
            >
              📄 PDF
            </button>
            <button
              onClick={exportToExcel}
              className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition text-sm flex items-center gap-2"
            >
              📊 Excel
            </button>
            <button
              onClick={generateReportData}
              className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition text-sm flex items-center gap-2"
            >
              🔄 {t('btn.refresh')}
            </button>
          </div>
        </div>

        {/* Types de rapports */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            {t('reports.selectType')}
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {reportTypes.map(type => (
              <div
                key={type.id}
                onClick={() => setSelectedReportType(type.id)}
                className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${
                  selectedReportType === type.id
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{type.icon}</span>
                  <div>
                    <h5 className="font-medium text-gray-900 dark:text-white">
                      {type.name}
                    </h5>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                      {type.description}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Contenu du rapport */}
        {reportLoading ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-12">
            <div className="flex items-center justify-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
              <span className="ml-4 text-gray-600 dark:text-gray-400">
                {t('reports.generating')}...
              </span>
            </div>
          </div>
        ) : reportData && (
          <RenderReportData data={reportData} type={selectedReportType} />
        )}
      </div>
    );
  };

  const renderSubscriptionsContent = () => {
    const currentPlan = subscriptionPlans.find(p => p.id === currentSubscription.planId);
    const vehicleCount = clients.reduce((total, client) => total + (client.vehicules?.length || 0), 0);
    const daysUntilExpiry = Math.ceil((new Date(currentSubscription.endDate) - new Date()) / (1000 * 60 * 60 * 24));

    const tabs = [
      { id: 'overview', name: t('subscriptions.tabs.overview'), icon: '📊' },
      { id: 'plans', name: t('subscriptions.tabs.plans'), icon: '📋' },
      { id: 'history', name: t('subscriptions.tabs.history'), icon: '📄' }
    ];

    if (user?.role === 'admin') {
      tabs.push({ id: 'management', name: t('subscriptions.tabs.management'), icon: '⚙️' });
    }

    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
              {t('subscriptions.title')}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {t('subscriptions.subtitle')}
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${
              currentSubscription.status === 'active' 
                ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                : 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
            }`}>
              {t(`subscriptions.status.${currentSubscription.status}`)}
            </span>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 dark:border-gray-700">
          <nav className="-mb-px flex space-x-8">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setSelectedSubscriptionTab(tab.id)}
                className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${
                  selectedSubscriptionTab === tab.id
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                }`}
              >
                <span>{tab.icon}</span>
                {tab.name}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        {selectedSubscriptionTab === 'overview' && (
          <div className="space-y-6">
            {/* Current Subscription Overview */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                {t('subscriptions.currentPlan')}
              </h4>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
                <div className="flex items-center">
                  <div className={`w-12 h-12 bg-${currentPlan?.color}-500 rounded-lg flex items-center justify-center mr-4`}>
                    <span className="text-white text-xl font-bold">
                      {currentPlan?.name?.charAt(0)}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{t('subscriptions.plan')}</p>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">
                      {currentPlan?.name}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{t('subscriptions.price')}</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-white">
                    ${currentPlan?.price}/an
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{t('subscriptions.vehicles')}</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-white">
                    {vehicleCount}/{currentPlan?.vehicleLimit || '∞'}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{t('subscriptions.expiry')}</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-white">
                    {daysUntilExpiry} {t('subscriptions.daysLeft')}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-4">
                <button
                  onClick={toggleAutoRenewal}
                  className={`px-4 py-2 rounded-lg transition flex items-center gap-2 ${
                    currentSubscription.autoRenewal
                      ? 'bg-green-500 text-white hover:bg-green-600'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300'
                  }`}
                >
                  {currentSubscription.autoRenewal ? '✅' : '❌'}
                  {t('subscriptions.autoRenewal')}
                </button>

                <button
                  onClick={() => setSelectedSubscriptionTab('plans')}
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition"
                >
                  {t('subscriptions.changePlan')}
                </button>
              </div>
            </div>

            {/* Abonnements Individuels par Véhicule */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Abonnements par Véhicule
              </h4>
              
              <div className="space-y-6">
                {clients.map(client => {
                  const clientSub = clientSubscriptions[client.id];
                  const vehicleSubscriptions = clientSub?.subscriptions || [];
                  
                  if (!client.vehicules || client.vehicules.length === 0) return null;
                  
                  return (
                    <div key={client.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                      {/* Header Client */}
                      <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-200 dark:border-gray-700">
                        <div>
                          <h5 className="font-semibold text-gray-900 dark:text-white">
                            {client.nom} {client.postnom} {client.prenom}
                          </h5>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            {client.vehicules.length} véhicule(s) • {vehicleSubscriptions.length} abonnement(s)
                          </p>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <p className="text-sm font-medium text-gray-900 dark:text-white">
                              Total: ${clientSub?.total_monthly_usd?.toFixed(2) || '0.00'}/mois
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              ${clientSub?.total_annual_usd?.toFixed(2) || '0.00'}/an
                            </p>
                          </div>
                          {vehicleSubscriptions.length > 0 && (
                            <button
                              onClick={() => generateProformaForExistingClient(client.id)}
                              className="px-3 py-2 bg-green-500 text-white rounded text-sm hover:bg-green-600 transition flex items-center gap-2"
                              title="Générer une facture proforma pour les abonnements actifs"
                            >
                              📄 Proforma
                            </button>
                          )}
                        </div>
                      </div>
                      
                      {/* Liste des véhicules avec abonnements individuels */}
                      <div className="space-y-3">
                        {client.vehicules.map((vehicule, vehicleIndex) => {
                          const subscription = vehicleSubscriptions.find(sub => sub.vehicle_index === vehicleIndex);
                          const plan = backendSubscriptionPlans.find(p => p.id === subscription?.plan_id);
                          
                          return (
                            <div key={vehicleIndex} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                              <div className="flex-1">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg flex items-center justify-center text-white font-bold">
                                    🚗
                                  </div>
                                  <div>
                                    <p className="font-medium text-gray-900 dark:text-white">
                                      {vehicule.marque} {vehicule.modele}
                                    </p>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                      Plaque: {vehicule.plaque} • Châssis: {vehicule.numero_chassis}
                                    </p>
                                  </div>
                                </div>
                              </div>
                              
                              <div className="flex items-center gap-4">
                                {subscription ? (
                                  <>
                                    {/* Plan actuel */}
                                    <div className="text-center">
                                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                                        plan?.name === 'Basic' ? 'bg-blue-100 text-blue-800' :
                                        plan?.name === 'Standard' ? 'bg-green-100 text-green-800' :
                                        plan?.name === 'Premium' ? 'bg-purple-100 text-purple-800' :
                                        'bg-gray-100 text-gray-800'
                                      }`}>
                                        {plan?.name || subscription.plan_name}
                                      </span>
                                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                                        ${subscription.price_usd}/an
                                      </p>
                                    </div>
                                    
                                    {/* Date d'expiration */}
                                    <div className="text-center">
                                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                                        Expire le
                                      </p>
                                      <p className="text-xs text-gray-500 dark:text-gray-400">
                                        {subscription.end_date ? new Date(subscription.end_date).toLocaleDateString('fr-FR') : 'N/A'}
                                      </p>
                                    </div>
                                    
                                    {/* Status */}
                                    <div className="text-center">
                                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                        subscription.status === 'active' ? 'bg-green-100 text-green-800' :
                                        subscription.status === 'expired' ? 'bg-red-100 text-red-800' :
                                        'bg-yellow-100 text-yellow-800'
                                      }`}>
                                        {subscription.status === 'active' ? 'Actif' :
                                         subscription.status === 'expired' ? 'Expiré' :
                                         subscription.status}
                                      </span>
                                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                        {subscription.auto_renewal ? '🔄 Auto-renouv.' : '❌ Manuel'}
                                      </p>
                                    </div>
                                    
                                    {/* Actions */}
                                    <div className="flex gap-2">
                                      <button
                                        onClick={() => changeVehicleSubscription(client.id, vehicleIndex, subscription)}
                                        className="px-3 py-1 bg-blue-500 text-white rounded text-xs hover:bg-blue-600 transition"
                                      >
                                        Modifier
                                      </button>
                                      <button
                                        onClick={() => toggleVehicleAutoRenewal(client.id, vehicleIndex, subscription)}
                                        className={`px-3 py-1 rounded text-xs transition ${
                                          subscription.auto_renewal 
                                            ? 'bg-green-500 text-white hover:bg-green-600' 
                                            : 'bg-gray-300 text-gray-700 hover:bg-gray-400'
                                        }`}
                                      >
                                        {subscription.auto_renewal ? 'ON' : 'OFF'}
                                      </button>
                                    </div>
                                  </>
                                ) : (
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm text-gray-500">Aucun abonnement</span>
                                    <button
                                      onClick={() => createVehicleSubscriptionForVehicle(client.id, vehicleIndex)}
                                      className="px-3 py-1 bg-green-500 text-white rounded text-xs hover:bg-green-600 transition"
                                    >
                                      Créer
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
                
                {subscriptionLoading && (
                  <div className="flex items-center justify-center p-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                    <span className="ml-3 text-gray-500">Chargement des abonnements individuels...</span>
                  </div>
                )}
                
                {subscriptionError && (
                  <div className="p-4 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-lg">
                    <p className="font-medium">Erreur de chargement</p>
                    <p className="text-sm mt-1">{subscriptionError}</p>
                  </div>
                )}
                
                {clients.length === 0 && (
                  <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                    <div className="text-4xl mb-2">🚗</div>
                    <p>Aucun client avec véhicules trouvé</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {selectedSubscriptionTab === 'plans' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {subscriptionPlans.map(plan => (
              <div
                key={plan.id}
                className={`relative bg-white dark:bg-gray-800 rounded-lg shadow p-6 border-2 ${
                  currentSubscription.planId === plan.id
                    ? `border-${plan.color}-500`
                    : 'border-gray-200 dark:border-gray-700'
                }`}
              >
                {currentSubscription.planId === plan.id && (
                  <div className={`absolute -top-3 left-1/2 transform -translate-x-1/2 bg-${plan.color}-500 text-white px-3 py-1 rounded-full text-sm font-medium`}>
                    {t('subscriptions.current')}
                  </div>
                )}

                <div className="text-center">
                  <div className={`w-16 h-16 bg-${plan.color}-500 rounded-full flex items-center justify-center mx-auto mb-4`}>
                    <span className="text-white text-2xl font-bold">
                      {plan.name.charAt(0)}
                    </span>
                  </div>
                  
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                    {plan.name}
                  </h3>
                  
                  <div className="mb-6">
                    <span className="text-3xl font-bold text-gray-900 dark:text-white">
                      ${plan.price}
                    </span>
                    <span className="text-gray-500 dark:text-gray-400">/an</span>
                  </div>

                  <ul className="space-y-2 mb-6 text-sm text-gray-600 dark:text-gray-400">
                    {plan.features.map((feature, index) => (
                      <li key={index} className="flex items-center">
                        <span className="text-green-500 mr-2">✓</span>
                        {feature}
                      </li>
                    ))}
                  </ul>

                  {currentSubscription.planId !== plan.id ? (
                    <button
                      onClick={() => changePlan(plan.id)}
                      className={`w-full bg-${plan.color}-500 text-white py-2 px-4 rounded-lg hover:bg-${plan.color}-600 transition`}
                    >
                      {t('subscriptions.selectPlan')}
                    </button>
                  ) : (
                    <button
                      disabled
                      className="w-full bg-gray-300 text-gray-500 py-2 px-4 rounded-lg cursor-not-allowed"
                    >
                      {t('subscriptions.currentPlan')}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {selectedSubscriptionTab === 'history' && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
                {t('subscriptions.subscriptionHistory')}
              </h4>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                {factures.filter(f => f.type === 'subscription').length > 0 ? (
                  factures.filter(f => f.type === 'subscription').map(invoice => (
                    <div key={invoice.id} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {invoice.items[0]?.nom}
                        </p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {invoice.date_creation} - {invoice.date_echeance}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-900 dark:text-white">
                          ${invoice.total}
                        </p>
                        <span className="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400">
                          {t(`invoices.status.${invoice.statut}`)}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500 dark:text-gray-400 text-center py-8">
                    {t('subscriptions.noHistory')}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {selectedSubscriptionTab === 'management' && user?.role === 'admin' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                {t('subscriptions.priceManagement')}
              </h4>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {subscriptionPlans.map(plan => (
                  <div key={plan.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-4">
                      <h5 className="font-medium text-gray-900 dark:text-white">
                        {plan.name}
                      </h5>
                      <button
                        onClick={() => setEditingPlan(plan.id)}
                        className="text-blue-500 hover:text-blue-600 text-sm"
                      >
                        {t('btn.edit')}
                      </button>
                    </div>
                    
                    {editingPlan === plan.id ? (
                      <div className="space-y-3">
                        <input
                          type="number"
                          value={plan.price}
                          onChange={(e) => updatePlanPrice(plan.id, parseFloat(e.target.value) || 0)}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={() => setEditingPlan(null)}
                            className="flex-1 bg-green-500 text-white py-1 px-3 rounded text-sm hover:bg-green-600"
                          >
                            {t('btn.save')}
                          </button>
                          <button
                            onClick={() => setEditingPlan(null)}
                            className="flex-1 bg-gray-500 text-white py-1 px-3 rounded text-sm hover:bg-gray-600"
                          >
                            {t('btn.cancel')}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <p className="text-2xl font-bold text-gray-900 dark:text-white">
                          ${plan.price}
                        </p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {t('subscriptions.perYear')}
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // Composant pour afficher les données du rapport
  const RenderReportData = ({ data, type }) => {
    return (
      <div className="space-y-6">
        {/* Statistiques principales */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
          {Object.entries(data.stats).map(([key, value]) => (
            <div key={key} className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-md flex items-center justify-center">
                    <span className="text-white text-sm font-bold">
                      {type === 'clients' && key.includes('Client') ? '👥' :
                       type === 'services' && key.includes('Service') ? '⚙️' :
                       type === 'financial' && (key.includes('Revenue') || key.includes('USD') || key.includes('FC')) ? '💰' :
                       type === 'sales' && (key.includes('Quote') || key.includes('Rate')) ? '🎯' :
                       type === 'tools' && key.includes('Tool') ? '🔧' : '📊'}
                    </span>
                  </div>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
                      {t(`reports.stats.${key}`) || key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                    </dt>
                    <dd className="text-lg font-medium text-gray-900 dark:text-white">
                      {typeof value === 'number' && (key.includes('Revenue') || key.includes('USD') || key.includes('Spent') || key.includes('Price') || key.includes('Value')) 
                        ? `$${value.toFixed(2)}` 
                        : typeof value === 'number' && key.includes('FC')
                        ? `${value.toLocaleString()} FC`
                        : typeof value === 'number' && key.includes('Rate')
                        ? `${value}%`
                        : value}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Graphiques et données détaillées */}
        {type === 'overview' && data.charts && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Graphique des revenus mensuels */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <h5 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                {t('reports.monthlyRevenue')}
              </h5>
              <div className="space-y-3">
                {data.charts.monthlyRevenue.map((item, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <span className="text-sm text-gray-600 dark:text-gray-400">{item.month}</span>
                    <div className="flex items-center gap-3">
                      <div className="w-32 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                        <div 
                          className="bg-gradient-to-r from-blue-500 to-purple-600 h-2 rounded-full"
                          style={{ width: `${(item.revenue / 3000) * 100}%` }}
                        ></div>
                      </div>
                      <span className="text-sm font-medium text-gray-900 dark:text-white min-w-[60px]">
                        ${item.revenue}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Distribution des services */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <h5 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                {t('reports.serviceDistribution')}
              </h5>
              <div className="space-y-3">
                {data.charts.serviceDistribution.map((item, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <span className="text-sm text-gray-600 dark:text-gray-400">{item.name}</span>
                    <div className="flex items-center gap-3">
                      <div className="w-32 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                        <div 
                          className="bg-gradient-to-r from-green-500 to-teal-600 h-2 rounded-full"
                          style={{ width: `${item.value}%` }}
                        ></div>
                      </div>
                      <span className="text-sm font-medium text-gray-900 dark:text-white min-w-[40px]">
                        {item.count}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tables spécifiques selon le type */}
        {(type === 'clients' && data.topClients) && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h5 className="text-lg font-semibold text-gray-900 dark:text-white">
                {t('reports.topClients')}
              </h5>
            </div>
            <div className="overflow-x-auto max-h-96 lg:max-h-full overflow-y-auto border rounded-lg">
              <table className="w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Client</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Total Dépensé</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Services</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Dernière Visite</th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {data.topClients.map((client, index) => (
                    <tr key={index}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                        {client.name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        ${client.totalSpent.toFixed(2)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {client.services}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {client.lastVisit}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {(type === 'services' && data.popularServices) && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h5 className="text-lg font-semibold text-gray-900 dark:text-white">
                {t('reports.popularServices')}
              </h5>
            </div>
            <div className="overflow-x-auto max-h-96 lg:max-h-full overflow-y-auto border rounded-lg">
              <table className="w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Service</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Nombre</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Revenus</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Prix Moyen</th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {data.popularServices.map((service, index) => (
                    <tr key={index}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                        {service.name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {service.count}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        ${service.revenue.toFixed(2)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        ${service.avgPrice.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Autres tables pour financial, sales, tools peuvent être ajoutées de manière similaire */}
      </div>
    );
  };

  // Fonction pour rendre le contenu selon la section active
  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard':
        return renderDashboardContent();
      case 'clients':
        return renderClientsContent();
      case 'services':
        return renderServicesContent();
      case 'factures':
        return renderFacturesContent();
      case 'missions':
        return renderMissionsContent();
      case 'payments':
        return renderPaymentsContent();
      case 'sales':
        return renderSalesContent();
      case 'tools':
        return renderToolsContent();
      case 'users':
        return renderUsersContent();
      case 'reports':
        return renderReportsContent();
      case 'settings':
        return <Settings />;
      case 'subscriptions':
        return renderSubscriptionsContent();
      default:
        return renderDashboardContent();
    }
  };

  if (!user) {
    return <Login logoUrl={appConfig.logoUrl} appName={appConfig.appName} />;
  }

  return (
    <div className="h-screen bg-gray-100 dark:bg-gray-900 flex overflow-hidden">
      {/* Overlay pour mobile quand menu ouvert */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
      
      {/* Sidebar - FIXE */}
      <div className={`
        ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} 
        lg:translate-x-0 lg:static lg:inset-0
        ${sidebarCollapsed && !mobileMenuOpen ? 'lg:w-20' : 'w-64'} 
        bg-white dark:bg-gray-800 shadow-lg border-r border-gray-200 dark:border-gray-700 
        transition-all duration-300 flex flex-col fixed h-screen z-50 lg:z-30 lg:flex
      `}>
        {/* Header du sidebar */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-3">
            <div className="h-10 w-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center shadow-sm">
              <img 
                src={appConfig.logoUrl || '/logo.png'} 
                alt="FacturApp Logo" 
                className="h-8 w-8 object-cover rounded"
                onError={(e) => {
                  e.target.src = '/logo.png';
                }}
              />
            </div>
            {!sidebarCollapsed && (
              <div className="flex-1">
                <h1 className="text-lg font-bold text-gray-900 dark:text-white">{appConfig.appName || 'FacturApp'}</h1>
                <p className="text-xs text-gray-500 dark:text-gray-400">Garage Management</p>
              </div>
            )}
          </div>
        </div>

        {/* Navigation - SCROLLABLE */}
        <div className="flex-1 py-4 overflow-y-auto">
          <nav className="space-y-1 px-3">
            {navigationItems.map((item) => {
              if (!canAccessSection(item)) return null;
              
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveSection(item.id);
                    setMobileMenuOpen(false); // Fermer le menu mobile après navigation
                  }}
                  className={`w-full flex items-center px-3 py-3 text-sm font-medium rounded-lg transition-all duration-200 ${
                    activeSection === item.id
                      ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-md'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  <span className="text-lg mr-3">{item.icon}</span>
                  {!sidebarCollapsed && <span>{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Contrôle sidebar */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <div className="flex justify-center">
            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              title={sidebarCollapsed ? 'Élargir le menu' : 'Réduire le menu'}
            >
              {sidebarCollapsed ? '▶️' : '◀️'}
            </button>
          </div>
        </div>
      </div>

      {/* Contenu principal avec layout fixe */}
      <div className={`flex-1 flex flex-col h-screen lg:${sidebarCollapsed ? 'ml-20' : 'ml-64'} transition-all duration-300`}>
        {/* Header du contenu - FIXE */}
        <header className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700 px-4 lg:px-6 py-4 mobile-header-compact flex-shrink-0 sticky top-0 z-30">
          <div className="flex items-center justify-between">
            {/* Menu hamburger mobile */}
            <div className="flex items-center">
              <button
                className="lg:hidden p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors mr-3"
                onClick={() => setMobileMenuOpen(true)}
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
              
              <div className="flex items-center">
                {/* AFFICHAGE MOBILE : Icône + titre court */}
                <div className="sm:hidden flex items-center space-x-2">
                  <span className="text-2xl">
                    {navigationItems.find(item => item.id === activeSection)?.icon || '📊'}
                  </span>
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                    {activeSection === 'dashboard' ? 'Dashboard' : 
                     activeSection === 'clients' ? 'Clients' :
                     activeSection === 'services' ? 'Services' :
                     activeSection === 'factures' ? 'Factures' :
                     activeSection === 'payments' ? 'Paiements' :
                     navigationItems.find(item => item.id === activeSection)?.label || 'FacturApp'}
                  </h2>
                </div>
                
                {/* AFFICHAGE TABLETTE/PC : Titre complet */}
                <div className="hidden sm:block">
                  <h2 className="text-xl lg:text-2xl font-bold text-gray-900 dark:text-white">
                    {navigationItems.find(item => item.id === activeSection)?.label || 'Tableau de bord'}
                  </h2>
                  <p className="text-xs lg:text-sm text-gray-500 dark:text-gray-400 mt-1">
                    {new Date().toLocaleDateString('fr-FR', { 
                      weekday: 'long', 
                      year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                  })}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              {/* User info et contrôles */}
              <div className="flex items-center space-x-3">
                <div className="h-8 w-8 bg-gradient-to-r from-green-400 to-blue-500 rounded-full flex items-center justify-center">
                  <span className="text-white text-sm font-medium">{user?.nom?.charAt(0) || 'U'}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{user?.nom || 'Utilisateur'}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user?.role || 'Role'}</p>
                </div>
              </div>

              <button
                onClick={() => toggleTheme()}
                className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                title={theme === 'dark' ? 'Mode clair' : 'Mode sombre'}
              >
                {theme === 'dark' ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="5"/>
                    <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>
                  </svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
                  </svg>
                )}
              </button>

              {/* Bouton changement de langue */}
              <button
                onClick={() => {
                  const newLanguage = language === 'fr' ? 'en' : 'fr';
                  
                  // Protection contre ResizeObserver lors du changement de langue
                  // Désactiver temporairement les transitions
                  document.body.style.transition = 'none';
                  document.documentElement.style.transition = 'none';
                  
                  // Effectuer le changement de langue avec requestAnimationFrame
                  requestAnimationFrame(() => {
                    changeLanguage(newLanguage);
                    
                    // Rétablir les transitions après le changement
                    setTimeout(() => {
                      document.body.style.transition = '';
                      document.documentElement.style.transition = '';
                    }, 100);
                  });
                }}
                className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                title={`Changer en ${language === 'fr' ? 'English' : 'Français'}`}
              >
                {language === 'fr' ? '🇫🇷' : '🇬🇧'}
              </button>

              {/* Bouton paramètres */}
              <button
                onClick={() => setActiveSection('settings')}
                className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                title="Paramètres"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/>
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
                </svg>
              </button>
              
              <div className="relative notifications-dropdown">
                <button
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="relative p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                  title="Notifications"
                >
                  🔔
                  {getUnreadNotificationsCount() > 0 && (
                    <span className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                      {getUnreadNotificationsCount()}
                    </span>
                  )}
                </button>

                {/* Dropdown des notifications */}
                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-50">
                    <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                      <div className="flex justify-between items-center">
                        <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                          Notifications
                        </h3>
                        <div className="flex space-x-2">
                          {getUnreadNotificationsCount() > 0 && (
                            <button
                              onClick={markAllNotificationsAsRead}
                              className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
                            >
                              Marquer tout comme lu
                            </button>
                          )}
                          <button
                            onClick={() => setShowNotifications(false)}
                            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    </div>
                    
                    <div className="max-h-96 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="p-4 text-center text-gray-500 dark:text-gray-400">
                          Aucune notification
                        </div>
                      ) : (
                        Array.isArray(notifications) && notifications.map((notif) => (
                          <div
                            key={notif.id}
                            className={`p-4 border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 ${
                              !notif.read ? 'bg-blue-50 dark:bg-blue-900/20' : ''
                            }`}
                          >
                            <div className="flex items-start space-x-3">
                              <div className={`flex-shrink-0 ${getNotificationColor(notif.type)}`}>
                                {getNotificationIcon(notif.type)}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex justify-between items-start">
                                  <div className="flex-1">
                                    <p className={`text-sm font-medium ${
                                      !notif.read ? 'text-gray-900 dark:text-white' : 'text-gray-700 dark:text-gray-300'
                                    }`}>
                                      {notif.title}
                                    </p>
                                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                                      {notif.message}
                                    </p>
                                    <p className="text-xs text-gray-500 dark:text-gray-500 mt-2">
                                      {new Date(notif.date).toLocaleString('fr-FR')}
                                    </p>
                                  </div>
                                  <div className="flex space-x-1 ml-2">
                                    {!notif.read && (
                                      <button
                                        onClick={() => markNotificationAsRead(notif.id)}
                                        className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
                                        title="Marquer comme lu"
                                      >
                                        👁️
                                      </button>
                                    )}
                                    <button
                                      onClick={() => deleteNotification(notif.id)}
                                      className="text-xs text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300"
                                      title="Supprimer"
                                    >
                                      🗑️
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                    
                    {notifications.length > 0 && (
                      <div className="p-3 border-t border-gray-200 dark:border-gray-700 text-center">
                        <button
                          onClick={() => {
                            setShowNotifications(false);
                            setShowAllNotifications(true);
                          }}
                          className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
                        >
                          Voir toutes les notifications
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <button
                onClick={() => {
                  localStorage.removeItem('token');
                  localStorage.removeItem('user');
                  window.location.reload();
                }}
                className="p-2 text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                title="Se déconnecter"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                  <polyline points="16,17 21,12 16,7"/>
                  <line x1="21" y1="12" x2="9" y2="12"/>
                </svg>
              </button>
            </div>
          </div>
        </header>

        {/* Zone de contenu principal - SCROLLABLE */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 lg:p-6 pb-20 lg:pb-6 bg-gray-50 dark:bg-gray-900 scrollable-content">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-purple-500"></div>
            </div>
          ) : (
            renderContent()
          )}
        </main>
      </div>

      {/* Client Modal */}
      {showClientModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center space-x-3">
                <div className="h-10 w-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                  <span className="text-white text-lg">👥</span>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                    {editingClient ? t('clients.form.title.edit') : t('clients.form.title.new')}
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {t('clients.form.subtitle')}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowClientModal(false);
                  setEditingClient(null);
                  resetClientForm();
                }}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-2xl"
              >
                ×
              </button>
            </div>

            <form onSubmit={saveClient} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    {t('clients.form.firstName')}
                  </label>
                  <input
                    type="text"
                    value={clientForm.nom}
                    onChange={(e) => setClientForm({...clientForm, nom: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-700 dark:text-white"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    {t('clients.form.middleName')}
                  </label>
                  <input
                    type="text"
                    value={clientForm.postnom}
                    onChange={(e) => setClientForm({...clientForm, postnom: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    {t('clients.form.lastName')}
                  </label>
                  <input
                    type="text"
                    value={clientForm.prenom}
                    onChange={(e) => setClientForm({...clientForm, prenom: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    {t('clients.form.email')}
                  </label>
                  <input
                    type="email"
                    value={clientForm.email}
                    onChange={(e) => setClientForm({...clientForm, email: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-700 dark:text-white"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    {t('clients.form.phone')}
                  </label>
                  <input
                    type="tel"
                    value={clientForm.telephone}
                    onChange={(e) => setClientForm({...clientForm, telephone: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  {t('clients.form.address')}
                </label>
                <input
                  type="text"
                  value={clientForm.adresse}
                  onChange={(e) => setClientForm({...clientForm, adresse: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    {t('clients.form.city')}
                  </label>
                  <input
                    type="text"
                    value={clientForm.ville}
                    onChange={(e) => setClientForm({...clientForm, ville: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    {t('clients.form.postalCode')}
                  </label>
                  <input
                    type="text"
                    value={clientForm.code_postal}
                    onChange={(e) => setClientForm({...clientForm, code_postal: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    {t('clients.form.country')}
                  </label>
                  <input
                    type="text"
                    value={clientForm.pays}
                    onChange={(e) => setClientForm({...clientForm, pays: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>

              {/* Section Véhicules */}
              <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white flex items-center">
                    <span className="mr-2">🚗</span>
                    {t('clients.form.vehicles')}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setClientForm({
                      ...clientForm, 
                      vehicules: [...clientForm.vehicules, { marque: '', modele: '', numero_chassis: '', plaque: '', formule: 'basic' }]
                    })}
                    className="text-purple-600 hover:text-purple-800 dark:text-purple-400 dark:hover:text-purple-300 text-sm font-medium"
                  >
                    {t('clients.form.addVehicle')}
                  </button>
                </div>

                <div className="space-y-4">
                  {Array.isArray(clientForm.vehicules) && clientForm.vehicules.map((vehicule, index) => (
                    <div key={index} className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                      <div className="flex justify-between items-center mb-3">
                        <h4 className="font-medium text-gray-900 dark:text-white">
                          {t('clients.form.vehicle')} {index + 1}
                        </h4>
                        {clientForm.vehicules.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const newVehicules = clientForm.vehicules.filter((_, i) => i !== index);
                              setClientForm({...clientForm, vehicules: newVehicules});
                            }}
                            className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 text-sm font-medium"
                          >
                            {t('btn.delete')}
                          </button>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                            {t('clients.form.brand')}
                          </label>
                          <select
                            value={vehicule.marque}
                            onChange={(e) => {
                              const newVehicules = [...clientForm.vehicules];
                              newVehicules[index].marque = e.target.value;
                              setClientForm({...clientForm, vehicules: newVehicules});
                            }}
                            className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-600 dark:text-white"
                          >
                            <option value="">{t('clients.form.selectBrand')}</option>
                            {MARQUES_AUTOMOBILES.map(marque => (
                              <option key={marque} value={marque}>{marque}</option>
                            ))}
                          </select>
                        </div>
                        
                        <div className="space-y-1">
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                            {t('clients.form.model')}
                          </label>
                          <select
                            value={vehicule.modele}
                            onChange={(e) => {
                              const newVehicules = [...clientForm.vehicules];
                              newVehicules[index].modele = e.target.value;
                              setClientForm({...clientForm, vehicules: newVehicules});
                            }}
                            className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-600 dark:text-white"
                          >
                            <option value="">{t('clients.form.selectModel')}</option>
                            {MODELES_POPULAIRES.map(modele => (
                              <option key={modele} value={modele}>{modele}</option>
                            ))}
                          </select>
                        </div>
                        
                        <div className="space-y-1">
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                            {t('clients.form.chassisNumber')}
                          </label>
                          <input
                            type="text"
                            value={vehicule.numero_chassis}
                            onChange={(e) => {
                              const newVehicules = [...clientForm.vehicules];
                              newVehicules[index].numero_chassis = e.target.value;
                              setClientForm({...clientForm, vehicules: newVehicules});
                            }}
                            className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-600 dark:text-white"
                          />
                        </div>
                        
                        <div className="space-y-1">
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                            {t('clients.form.licensePlate')}
                          </label>
                          <input
                            type="text"
                            value={vehicule.plaque}
                            onChange={(e) => {
                              const newVehicules = [...clientForm.vehicules];
                              newVehicules[index].plaque = e.target.value;
                              setClientForm({...clientForm, vehicules: newVehicules});
                            }}
                            className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-600 dark:text-white"
                          />
                        </div>
                        
                        <div className="md:col-span-2 space-y-1">
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                            📋 {t('clients.form.subscriptionPlan')}
                          </label>
                          <div className="flex flex-col space-y-2">
                            <select
                              value={vehicule.formule}
                              onChange={(e) => {
                                const newVehicules = [...clientForm.vehicules];
                                newVehicules[index].formule = e.target.value;
                                setClientForm({...clientForm, vehicules: newVehicules});
                              }}
                              className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-600 dark:text-white"
                            >
                              <option value="">{t('clients.form.choosePlan')}</option>
                              {subscriptionPlans.map(plan => (
                                <option key={plan.id} value={plan.id}>
                                  {plan.name} - ${plan.price}{t('clients.form.perYear')} ({plan.vehicleLimit ? t('clients.form.maxVehicles', { count: plan.vehicleLimit }) : t('clients.form.unlimited')} {t('clients.form.vehicles').toLowerCase()})
                                </option>
                              ))}
                            </select>
                            {vehicule.formule && (
                              <div className="text-xs text-gray-600 dark:text-gray-400 bg-blue-50 dark:bg-blue-900/20 p-2 rounded">
                                {(() => {
                                  const selectedPlan = subscriptionPlans.find(p => p.id === vehicule.formule);
                                  return selectedPlan ? (
                                    <div>
                                      <strong>${selectedPlan.price}/an</strong> - {selectedPlan.features.join(', ')}
                                    </div>
                                  ) : null;
                                })()}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>



              <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => {
                    setShowClientModal(false);
                    setEditingClient(null);
                    resetClientForm();
                  }}
                  className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-700"
                >
                  {t('btn.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={!clientForm.nom || !clientForm.email}
                  className={`px-6 py-2 rounded-lg font-medium transition ${
                    !clientForm.nom || !clientForm.email
                      ? 'bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400 cursor-not-allowed'
                      : 'bg-purple-500 hover:bg-purple-600 text-white'
                  }`}
                  title={!clientForm.nom || !clientForm.email ? t('clients.form.requiredFieldsTooltip') : ''}
                >
                  {!clientForm.nom || !clientForm.email ? `⚠️ ${t('clients.form.requiredFields')}` : (editingClient ? `💾 ${t('clients.form.update')}` : `💾 ${t('clients.form.save')}`)}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Service Modal */}
      {showServiceModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-2xl w-full mx-4">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center space-x-3">
                <div className="h-10 w-10 bg-gradient-to-r from-green-500 to-blue-500 rounded-lg flex items-center justify-center">
                  <span className="text-white text-lg">⚙️</span>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                    {editingService ? 'Modifier le Service' : 'Nouveau Service'}
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Ajouter un nouveau service automobile
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowServiceModal(false);
                  setEditingService(null);
                  setServiceForm({ nom: '', description: '', prix_usd: '', prix_fc: '', categorie: '', duree_estimee: '' });
                }}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-2xl"
              >
                ×
              </button>
            </div>

            <form onSubmit={saveService} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Nom du service *
                  </label>
                  <input
                    type="text"
                    value={serviceForm.nom}
                    onChange={(e) => setServiceForm({...serviceForm, nom: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Catégorie *
                  </label>
                  <div className="flex space-x-2">
                    <select
                      value={serviceForm.categorie}
                      onChange={(e) => setServiceForm({...serviceForm, categorie: e.target.value})}
                      className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
                      required
                    >
                      <option value="">Sélectionner une catégorie</option>
                      {Array.isArray(categories) ? categories.map(cat => (
                        <option key={cat.id} value={cat.nom}>{cat.nom}</option>
                      )) : null}
                    </select>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Description
                </label>
                <textarea
                  value={serviceForm.description}
                  onChange={(e) => setServiceForm({...serviceForm, description: e.target.value})}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Prix USD *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={serviceForm.prix_usd}
                    onChange={(e) => setServiceForm({...serviceForm, prix_usd: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Prix FC *
                  </label>
                  <input
                    type="number"
                    step="1"
                    value={serviceForm.prix_fc}
                    onChange={(e) => setServiceForm({...serviceForm, prix_fc: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Durée estimée (heures)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={serviceForm.duree_estimee}
                    onChange={(e) => setServiceForm({...serviceForm, duree_estimee: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
                    placeholder="Ex: 2.5"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => {
                    setShowServiceModal(false);
                    setEditingService(null);
                    setServiceForm({ nom: '', description: '', prix_usd: '', prix_fc: '', categorie: '', duree_estimee: '' });
                  }}
                  className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-700"
                >
                  {t('btn.cancel')}
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg font-medium transition"
                >
                  💾 {editingService ? 'Modifier' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Facture Modal */}
      {showFactureModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center space-x-3">
                <div className="h-10 w-10 bg-gradient-to-r from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
                  <span className="text-white text-lg">📄</span>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                    {editingFacture ? 'Modifier la Facture' : 'Nouvelle Facture'}
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Créer une facture pour un client
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowFactureModal(false);
                  setEditingFacture(null);
                  setFactureForm({ 
                    client_id: '', 
                    items: [{ service_id: '', quantite: 1, prix_unitaire: '', description: '' }], 
                    devise: 'USD', 
                    notes: '', 
                    numero: '' 
                  });
                }}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-2xl"
              >
                ×
              </button>
            </div>

            <form onSubmit={saveFacture} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Client *
                  </label>
                  <select
                    value={factureForm.client_id}
                    onChange={(e) => setFactureForm({...factureForm, client_id: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-700 dark:text-white"
                    required
                  >
                    <option value="">Sélectionner un client</option>
                    {clients.map(client => (
                      <option key={client.id} value={client.id}>
                        {client.nom} {client.prenom} - {client.email}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Devise
                  </label>
                  <select
                    value={factureForm.devise}
                    onChange={(e) => setFactureForm({...factureForm, devise: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="FC">FC (Franc Congolais)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Numéro de facture
                </label>
                <input
                  type="text"
                  value={factureForm.numero}
                  onChange={(e) => setFactureForm({...factureForm, numero: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-700 dark:text-white"
                  placeholder="Laissez vide pour génération automatique"
                />
              </div>

              {/* Section Items */}
              <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white flex items-center">
                    <span className="mr-2">🛒</span>
                    Services facturés
                  </h3>
                  <button
                    type="button"
                    onClick={() => setFactureForm({
                      ...factureForm, 
                      items: [...factureForm.items, { service_id: '', quantite: 1, prix_unitaire: '', description: '' }]
                    })}
                    className="text-purple-600 hover:text-purple-800 dark:text-purple-400 dark:hover:text-purple-300 text-sm font-medium"
                  >
                    + Ajouter un service
                  </button>
                </div>

                <div className="space-y-4">
                  {Array.isArray(factureForm.items) && factureForm.items.map((item, index) => (
                    <div key={index} className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                      <div className="flex justify-between items-center mb-3">
                        <h4 className="font-medium text-gray-900 dark:text-white">
                          Service {index + 1}
                        </h4>
                        {factureForm.items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const newItems = factureForm.items.filter((_, i) => i !== index);
                              setFactureForm({...factureForm, items: newItems});
                            }}
                            className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 text-sm font-medium"
                          >
                            {t('btn.delete')}
                          </button>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                        <div className="space-y-1">
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                            Service
                          </label>
                          <select
                            value={item.service_id}
                            onChange={(e) => {
                              const newItems = [...factureForm.items];
                              const selectedService = services.find(s => s.id === e.target.value);
                              newItems[index] = {
                                ...newItems[index],
                                service_id: e.target.value,
                                prix_unitaire: selectedService ? (factureForm.devise === 'USD' ? selectedService.prix_usd : selectedService.prix_fc) : '',
                                description: selectedService ? selectedService.nom : ''
                              };
                              setFactureForm({...factureForm, items: newItems});
                            }}
                            className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-600 dark:text-white"
                          >
                            <option value="">Sélectionner un service</option>
                            {services.map(service => (
                              <option key={service.id} value={service.id}>
                                {service.nom} - {factureForm.devise === 'USD' ? `$${service.prix_usd}` : `${service.prix_fc} FC`}
                              </option>
                            ))}
                          </select>
                        </div>
                        
                        <div className="space-y-1">
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                            Quantité
                          </label>
                          <input
                            type="number"
                            min="1"
                            value={item.quantite}
                            onChange={(e) => {
                              const newItems = [...factureForm.items];
                              newItems[index].quantite = parseInt(e.target.value);
                              setFactureForm({...factureForm, items: newItems});
                            }}
                            className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-600 dark:text-white"
                          />
                        </div>
                        
                        <div className="space-y-1">
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                            Prix unitaire
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            value={item.prix_unitaire}
                            onChange={(e) => {
                              const newItems = [...factureForm.items];
                              newItems[index].prix_unitaire = e.target.value;
                              setFactureForm({...factureForm, items: newItems});
                            }}
                            className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-600 dark:text-white"
                          />
                        </div>
                        
                        <div className="space-y-1">
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                            Total
                          </label>
                          <div className="px-2 py-1 text-sm bg-gray-100 dark:bg-gray-600 border border-gray-300 dark:border-gray-600 rounded text-gray-700 dark:text-gray-300">
                            {factureForm.devise === 'USD' ? '$' : ''}{((parseFloat(item.prix_unitaire) || 0) * (parseInt(item.quantite) || 0)).toFixed(2)}{factureForm.devise === 'FC' ? ' FC' : ''}
                          </div>
                        </div>
                      </div>
                      
                      <div className="mt-3 space-y-1">
                        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                          Description personnalisée
                        </label>
                        <input
                          type="text"
                          value={item.description}
                          onChange={(e) => {
                            const newItems = [...factureForm.items];
                            newItems[index].description = e.target.value;
                            setFactureForm({...factureForm, items: newItems});
                          }}
                          className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-600 dark:text-white"
                          placeholder="Description optionnelle"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Total Facture */}
                <div className="mt-6 bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                  <div className="text-right">
                    <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                      Total: {factureForm.devise === 'USD' ? '$' : ''}{factureForm.items.reduce((total, item) => {
                        return total + ((parseFloat(item.prix_unitaire) || 0) * (parseInt(item.quantite) || 0));
                      }, 0).toFixed(2)}{factureForm.devise === 'FC' ? ' FC' : ''}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      Taux: 1 USD = {tauxChange.taux_change_actuel} FC
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Notes
                </label>
                <textarea
                  value={factureForm.notes}
                  onChange={(e) => setFactureForm({...factureForm, notes: e.target.value})}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-700 dark:text-white"
                  placeholder="Notes optionnelles..."
                />
              </div>

              <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => {
                    setShowFactureModal(false);
                    setEditingFacture(null);
                    setFactureForm({ 
                      client_id: '', 
                      items: [{ service_id: '', quantite: 1, prix_unitaire: '', description: '' }], 
                      devise: 'USD', 
                      notes: '', 
                      numero: '' 
                    });
                  }}
                  className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-700"
                >
                  {t('btn.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={!factureForm.client_id || factureForm.items.filter(item => item.service_id && item.quantite > 0).length === 0}
                  className={`px-6 py-2 rounded-lg font-medium transition ${
                    !factureForm.client_id || factureForm.items.filter(item => item.service_id && item.quantite > 0).length === 0
                      ? 'bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400 cursor-not-allowed'
                      : 'bg-purple-500 hover:bg-purple-600 text-white'
                  }`}
                >
                  💾 {editingFacture ? 'Modifier' : 'Créer la Facture'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Devis Modal */}
      {showDevisModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center space-x-3">
                <div className="h-10 w-10 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-lg flex items-center justify-center">
                  <span className="text-white text-lg">📋</span>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                    Nouveau Devis
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Créer un devis pour un client
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowDevisModal(false);
                  setDevisForm({ 
                    client_id: '', 
                    items: [{ service_id: '', quantite: 1, prix_unitaire: '', description: '' }], 
                    devise: 'USD', 
                    notes: '', 
                    validite_jours: 30 
                  });
                }}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-2xl"
              >
                ×
              </button>
            </div>

            <form onSubmit={async (e) => {
              e.preventDefault();
              try {
                const client = clients.find(c => c.id === devisForm.client_id);
                if (!client) {
                  showNotification('Veuillez sélectionner un client', 'error');
                  return;
                }

                const devisData = {
                  client_id: devisForm.client_id,
                  client_nom: client.nom + ' ' + (client.prenom || ''),
                  client_email: client.email,
                  client_adresse: client.adresse || '',
                  devise: devisForm.devise,
                  notes: devisForm.notes,
                  validite_jours: devisForm.validite_jours,
                  lignes: devisForm.items.map(item => {
                    const service = services.find(s => s.id === item.service_id);
                    const prix = item.prix_unitaire || (devisForm.devise === 'USD' ? service?.prix_usd : service?.prix_fc) || 0;
                    const tva = 0.16;
                    const total_ht = prix * item.quantite;
                    const total_tva = total_ht * tva;
                    const total_ttc = total_ht + total_tva;
                    
                    return {
                      service_id: item.service_id,
                      nom_service: service?.nom || item.description,
                      quantite: item.quantite,
                      prix_unitaire_usd: devisForm.devise === 'USD' ? prix : prix / 2800,
                      prix_unitaire_fc: devisForm.devise === 'FC' ? prix : prix * 2800,
                      devise: devisForm.devise,
                      tva: tva,
                      total_ht_usd: devisForm.devise === 'USD' ? total_ht : total_ht / 2800,
                      total_ht_fc: devisForm.devise === 'FC' ? total_ht : total_ht * 2800,
                      total_ttc_usd: devisForm.devise === 'USD' ? total_ttc : total_ttc / 2800,
                      total_ttc_fc: devisForm.devise === 'FC' ? total_ttc : total_ttc * 2800
                    };
                  })
                };

                // Calculer les totaux
                devisData.total_ht_usd = devisData.lignes.reduce((sum, l) => sum + l.total_ht_usd, 0);
                devisData.total_ht_fc = devisData.lignes.reduce((sum, l) => sum + l.total_ht_fc, 0);
                devisData.total_tva_usd = devisData.total_ht_usd * 0.16;
                devisData.total_tva_fc = devisData.total_ht_fc * 0.16;
                devisData.total_ttc_usd = devisData.total_ht_usd + devisData.total_tva_usd;
                devisData.total_ttc_fc = devisData.total_ht_fc + devisData.total_tva_fc;

                await apiCall('POST', '/api/devis', devisData);
                showNotification('Devis créé avec succès', 'success');
                
                const devisRes = await apiCall('GET', '/api/devis');
                setDevis(devisRes.data || devisRes || []);
                
                setShowDevisModal(false);
                setDevisForm({ 
                  client_id: '', 
                  items: [{ service_id: '', quantite: 1, prix_unitaire: '', description: '' }], 
                  devise: 'USD', 
                  notes: '', 
                  validite_jours: 30 
                });
              } catch (error) {
                console.error('Erreur création devis:', error);
                showNotification('Erreur lors de la création du devis', 'error');
              }
            }} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Client *
                  </label>
                  <select
                    value={devisForm.client_id}
                    onChange={(e) => setDevisForm({...devisForm, client_id: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                    required
                  >
                    <option value="">Sélectionner un client</option>
                    {clients.map(client => (
                      <option key={client.id} value={client.id}>
                        {client.nom} {client.prenom} - {client.email}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Devise
                  </label>
                  <select
                    value={devisForm.devise}
                    onChange={(e) => setDevisForm({...devisForm, devise: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="FC">FC (Franc Congolais)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Validité (jours)
                </label>
                <input
                  type="number"
                  min="1"
                  value={devisForm.validite_jours}
                  onChange={(e) => setDevisForm({...devisForm, validite_jours: parseInt(e.target.value)})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>

              {/* Section Items */}
              <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white flex items-center">
                    <span className="mr-2">🛒</span>
                    Services
                  </h3>
                  <button
                    type="button"
                    onClick={() => setDevisForm({
                      ...devisForm, 
                      items: [...devisForm.items, { service_id: '', quantite: 1, prix_unitaire: '', description: '' }]
                    })}
                    className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 text-sm font-medium"
                  >
                    + Ajouter un service
                  </button>
                </div>

                <div className="space-y-4">
                  {Array.isArray(devisForm.items) && devisForm.items.map((item, index) => (
                    <div key={index} className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                      <div className="flex justify-between items-center mb-3">
                        <h4 className="font-medium text-gray-900 dark:text-white">
                          Service {index + 1}
                        </h4>
                        {devisForm.items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const newItems = devisForm.items.filter((_, i) => i !== index);
                              setDevisForm({...devisForm, items: newItems});
                            }}
                            className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 text-sm font-medium"
                          >
                            Supprimer
                          </button>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                            Service
                          </label>
                          <select
                            value={item.service_id}
                            onChange={(e) => {
                              const newItems = [...devisForm.items];
                              const selectedService = services.find(s => s.id === e.target.value);
                              newItems[index] = {
                                ...newItems[index],
                                service_id: e.target.value,
                                prix_unitaire: selectedService ? (devisForm.devise === 'USD' ? selectedService.prix_usd : selectedService.prix_fc) : '',
                                description: selectedService ? selectedService.nom : ''
                              };
                              setDevisForm({...devisForm, items: newItems});
                            }}
                            className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-600 dark:text-white"
                          >
                            <option value="">Sélectionner</option>
                            {services.map(service => (
                              <option key={service.id} value={service.id}>
                                {service.nom} - {devisForm.devise === 'USD' ? `$${service.prix_usd}` : `${service.prix_fc} FC`}
                              </option>
                            ))}
                          </select>
                        </div>
                        
                        <div className="space-y-1">
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                            Quantité
                          </label>
                          <input
                            type="number"
                            min="1"
                            value={item.quantite}
                            onChange={(e) => {
                              const newItems = [...devisForm.items];
                              newItems[index].quantite = parseInt(e.target.value);
                              setDevisForm({...devisForm, items: newItems});
                            }}
                            className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-600 dark:text-white"
                          />
                        </div>
                        
                        <div className="space-y-1">
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                            Prix unitaire
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            value={item.prix_unitaire}
                            onChange={(e) => {
                              const newItems = [...devisForm.items];
                              newItems[index].prix_unitaire = parseFloat(e.target.value);
                              setDevisForm({...devisForm, items: newItems});
                            }}
                            className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-600 dark:text-white"
                            placeholder={devisForm.devise === 'USD' ? '$0.00' : '0 FC'}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Notes
                </label>
                <textarea
                  value={devisForm.notes}
                  onChange={(e) => setDevisForm({...devisForm, notes: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                  rows="3"
                  placeholder="Notes additionnelles..."
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowDevisModal(false);
                    setDevisForm({ 
                      client_id: '', 
                      items: [{ service_id: '', quantite: 1, prix_unitaire: '', description: '' }], 
                      devise: 'USD', 
                      notes: '', 
                      validite_jours: 30 
                    });
                  }}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 bg-gray-100 dark:bg-gray-700 rounded-lg transition"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium"
                >
                  Créer le devis
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Proforma Modal */}
      {showProformaModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center space-x-3">
                <div className="h-10 w-10 bg-gradient-to-r from-green-500 to-emerald-500 rounded-lg flex items-center justify-center">
                  <span className="text-white text-lg">📑</span>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                    Nouveau Proforma
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Créer un proforma pour un client
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowProformaModal(false);
                  setProformaForm({ 
                    client_id: '', 
                    items: [{ service_id: '', quantite: 1, prix_unitaire: '', description: '' }], 
                    devise: 'USD', 
                    notes: '', 
                    validite_jours: 30 
                  });
                }}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-2xl"
              >
                ×
              </button>
            </div>

            <form onSubmit={async (e) => {
              e.preventDefault();
              try {
                const client = clients.find(c => c.id === proformaForm.client_id);
                if (!client) {
                  showNotification('Veuillez sélectionner un client', 'error');
                  return;
                }

                const proformaData = {
                  client_id: proformaForm.client_id,
                  client_nom: client.nom + ' ' + (client.prenom || ''),
                  client_email: client.email,
                  client_adresse: client.adresse || '',
                  devise: proformaForm.devise,
                  notes: proformaForm.notes,
                  validite_jours: proformaForm.validite_jours,
                  lignes: proformaForm.items.map(item => {
                    const service = services.find(s => s.id === item.service_id);
                    const prix = item.prix_unitaire || (proformaForm.devise === 'USD' ? service?.prix_usd : service?.prix_fc) || 0;
                    const tva = 0.16;
                    const total_ht = prix * item.quantite;
                    const total_tva = total_ht * tva;
                    const total_ttc = total_ht + total_tva;
                    
                    return {
                      service_id: item.service_id,
                      nom_service: service?.nom || item.description,
                      quantite: item.quantite,
                      prix_unitaire_usd: proformaForm.devise === 'USD' ? prix : prix / 2800,
                      prix_unitaire_fc: proformaForm.devise === 'FC' ? prix : prix * 2800,
                      devise: proformaForm.devise,
                      tva: tva,
                      total_ht_usd: proformaForm.devise === 'USD' ? total_ht : total_ht / 2800,
                      total_ht_fc: proformaForm.devise === 'FC' ? total_ht : total_ht * 2800,
                      total_ttc_usd: proformaForm.devise === 'USD' ? total_ttc : total_ttc / 2800,
                      total_ttc_fc: proformaForm.devise === 'FC' ? total_ttc : total_ttc * 2800
                    };
                  })
                };

                // Calculer les totaux
                proformaData.total_ht_usd = proformaData.lignes.reduce((sum, l) => sum + l.total_ht_usd, 0);
                proformaData.total_ht_fc = proformaData.lignes.reduce((sum, l) => sum + l.total_ht_fc, 0);
                proformaData.total_tva_usd = proformaData.total_ht_usd * 0.16;
                proformaData.total_tva_fc = proformaData.total_ht_fc * 0.16;
                proformaData.total_ttc_usd = proformaData.total_ht_usd + proformaData.total_tva_usd;
                proformaData.total_ttc_fc = proformaData.total_ht_fc + proformaData.total_tva_fc;

                await apiCall('POST', '/api/proformas', proformaData);
                showNotification('Proforma créé avec succès', 'success');
                
                const proformasRes = await apiCall('GET', '/api/proformas');
                setProformas(proformasRes.data || proformasRes || []);
                
                setShowProformaModal(false);
                setProformaForm({ 
                  client_id: '', 
                  items: [{ service_id: '', quantite: 1, prix_unitaire: '', description: '' }], 
                  devise: 'USD', 
                  notes: '', 
                  validite_jours: 30 
                });
              } catch (error) {
                console.error('Erreur création proforma:', error);
                showNotification('Erreur lors de la création du proforma', 'error');
              }
            }} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Client *
                  </label>
                  <select
                    value={proformaForm.client_id}
                    onChange={(e) => setProformaForm({...proformaForm, client_id: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
                    required
                  >
                    <option value="">Sélectionner un client</option>
                    {clients.map(client => (
                      <option key={client.id} value={client.id}>
                        {client.nom} {client.prenom} - {client.email}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Devise
                  </label>
                  <select
                    value={proformaForm.devise}
                    onChange={(e) => setProformaForm({...proformaForm, devise: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="FC">FC (Franc Congolais)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Validité (jours)
                </label>
                <input
                  type="number"
                  min="1"
                  value={proformaForm.validite_jours}
                  onChange={(e) => setProformaForm({...proformaForm, validite_jours: parseInt(e.target.value)})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
                />
              </div>

              {/* Section Items */}
              <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white flex items-center">
                    <span className="mr-2">🛒</span>
                    Services
                  </h3>
                  <button
                    type="button"
                    onClick={() => setProformaForm({
                      ...proformaForm, 
                      items: [...proformaForm.items, { service_id: '', quantite: 1, prix_unitaire: '', description: '' }]
                    })}
                    className="text-green-600 hover:text-green-800 dark:text-green-400 dark:hover:text-green-300 text-sm font-medium"
                  >
                    + Ajouter un service
                  </button>
                </div>

                <div className="space-y-4">
                  {Array.isArray(proformaForm.items) && proformaForm.items.map((item, index) => (
                    <div key={index} className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                      <div className="flex justify-between items-center mb-3">
                        <h4 className="font-medium text-gray-900 dark:text-white">
                          Service {index + 1}
                        </h4>
                        {proformaForm.items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const newItems = proformaForm.items.filter((_, i) => i !== index);
                              setProformaForm({...proformaForm, items: newItems});
                            }}
                            className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 text-sm font-medium"
                          >
                            Supprimer
                          </button>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                            Service
                          </label>
                          <select
                            value={item.service_id}
                            onChange={(e) => {
                              const newItems = [...proformaForm.items];
                              const selectedService = services.find(s => s.id === e.target.value);
                              newItems[index] = {
                                ...newItems[index],
                                service_id: e.target.value,
                                prix_unitaire: selectedService ? (proformaForm.devise === 'USD' ? selectedService.prix_usd : selectedService.prix_fc) : '',
                                description: selectedService ? selectedService.nom : ''
                              };
                              setProformaForm({...proformaForm, items: newItems});
                            }}
                            className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded focus:ring-green-500 focus:border-green-500 dark:bg-gray-600 dark:text-white"
                          >
                            <option value="">Sélectionner</option>
                            {services.map(service => (
                              <option key={service.id} value={service.id}>
                                {service.nom} - {proformaForm.devise === 'USD' ? `$${service.prix_usd}` : `${service.prix_fc} FC`}
                              </option>
                            ))}
                          </select>
                        </div>
                        
                        <div className="space-y-1">
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                            Quantité
                          </label>
                          <input
                            type="number"
                            min="1"
                            value={item.quantite}
                            onChange={(e) => {
                              const newItems = [...proformaForm.items];
                              newItems[index].quantite = parseInt(e.target.value);
                              setProformaForm({...proformaForm, items: newItems});
                            }}
                            className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded focus:ring-green-500 focus:border-green-500 dark:bg-gray-600 dark:text-white"
                          />
                        </div>
                        
                        <div className="space-y-1">
                          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                            Prix unitaire
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            value={item.prix_unitaire}
                            onChange={(e) => {
                              const newItems = [...proformaForm.items];
                              newItems[index].prix_unitaire = parseFloat(e.target.value);
                              setProformaForm({...proformaForm, items: newItems});
                            }}
                            className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded focus:ring-green-500 focus:border-green-500 dark:bg-gray-600 dark:text-white"
                            placeholder={proformaForm.devise === 'USD' ? '$0.00' : '0 FC'}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Notes
                </label>
                <textarea
                  value={proformaForm.notes}
                  onChange={(e) => setProformaForm({...proformaForm, notes: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
                  rows="3"
                  placeholder="Notes additionnelles..."
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowProformaModal(false);
                    setProformaForm({ 
                      client_id: '', 
                      items: [{ service_id: '', quantite: 1, prix_unitaire: '', description: '' }], 
                      devise: 'USD', 
                      notes: '', 
                      validite_jours: 30 
                    });
                  }}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 bg-gray-100 dark:bg-gray-700 rounded-lg transition"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-medium"
                >
                  Créer le proforma
                </button>
              </div>
            </form>
          </div>
        </div>
      )}



      {/* Mission Modal */}
      {showMissionModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center space-x-3">
                <div className="h-10 w-10 bg-white border-2 border-gray-300 rounded-lg flex items-center justify-center">
                  <span className="text-white text-lg">🎯</span>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                    {editingMission ? 'Modifier la Mission' : 'Nouvelle Mission'}
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Gérer les informations de la mission
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowMissionModal(false);
                  setEditingMission(null);
                  setMissionForm({
                    titre: '',
                    province: '',
                    pays: '',
                    nombre_jours: 1,
                    installation: '',
                    equipement: '',
                    vehicule: '',
                    moto: '',
                    rapport_installation: '',
                    rapport_mission: '',
                    outil_installation: '',
                    autres: '',
                    client_id: '',
                    technicien_id: '',
                    statut: 'planifiee'
                  });
                }}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-2xl"
              >
                ×
              </button>
            </div>

            <form onSubmit={async (e) => {
              e.preventDefault();
              try {
                const missionData = { ...missionForm };
                
                if (missionForm.client_id) {
                  const client = clients.find(c => c.id === missionForm.client_id);
                  if (client) {
                    missionData.client_nom = client.nom + ' ' + (client.prenom || '');
                  }
                }

                if (missionForm.technicien_id) {
                  const technicien = users.find(u => u.id === missionForm.technicien_id);
                  if (technicien) {
                    missionData.technicien_nom = technicien.nom + ' ' + (technicien.prenom || '');
                    missionData.technicien_email = technicien.email;
                  }
                }

                if (editingMission) {
                  await apiCall('PUT', `/api/missions/${editingMission.id}`, missionData);
                  showNotification('Mission modifiée avec succès', 'success');
                } else {
                  await apiCall('POST', '/api/missions', missionData);
                  showNotification('Mission créée avec succès', 'success');
                }
                
                const missionsRes = await apiCall('GET', '/api/missions');
                setMissions(missionsRes.data || missionsRes || []);
                
                setShowMissionModal(false);
                setEditingMission(null);
                setMissionForm({
                  titre: '',
                  province: '',
                  pays: '',
                  nombre_jours: 1,
                  installation: '',
                  equipement: '',
                  vehicule: '',
                  moto: '',
                  rapport_installation: '',
                  rapport_mission: '',
                  outil_installation: '',
                  autres: '',
                  client_id: '',
                  statut: 'planifiee'
                });
              } catch (error) {
                console.error('Erreur mission:', error);
                showNotification('Erreur lors de l\'enregistrement', 'error');
              }
            }} className="space-y-6">
              
              {/* Section Informations générales */}
              <div className="border-b border-gray-200 dark:border-gray-700 pb-6">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4 flex items-center">
                  <span className="mr-2">📝</span>
                  Informations générales
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2 space-y-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Titre de la mission *
                    </label>
                    <input
                      type="text"
                      value={missionForm.titre}
                      onChange={(e) => setMissionForm({...missionForm, titre: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
                      required
                      placeholder="Ex: Installation système électrique"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Pays *
                    </label>
                    <input
                      type="text"
                      value={missionForm.pays}
                      onChange={(e) => setMissionForm({...missionForm, pays: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
                      required
                      placeholder="Ex: RDC"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Province *
                    </label>
                    <input
                      type="text"
                      value={missionForm.province}
                      onChange={(e) => setMissionForm({...missionForm, province: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
                      required
                      placeholder="Ex: Kinshasa"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Nombre de jours *
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={missionForm.nombre_jours}
                      onChange={(e) => setMissionForm({...missionForm, nombre_jours: parseInt(e.target.value)})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Statut
                    </label>
                    <select
                      value={missionForm.statut}
                      onChange={(e) => setMissionForm({...missionForm, statut: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
                    >
                      <option value="planifiee">📅 Planifiée</option>
                      <option value="en_cours">🔄 En cours</option>
                      <option value="terminee">✅ Terminée</option>
                      <option value="annulee">❌ Annulée</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Client (optionnel)
                    </label>
                    <select
                      value={missionForm.client_id}
                      onChange={(e) => setMissionForm({...missionForm, client_id: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
                    >
                      <option value="">Aucun client</option>
                      {clients.map(client => (
                        <option key={client.id} value={client.id}>
                          {client.nom} {client.prenom}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Technicien assigné *
                    </label>
                    <select
                      value={missionForm.technicien_id}
                      onChange={(e) => setMissionForm({...missionForm, technicien_id: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
                      required
                    >
                      <option value="">Sélectionner un technicien</option>
                      {users.filter(u => u.role === 'technicien').map(technicien => (
                        <option key={technicien.id} value={technicien.id}>
                          {technicien.nom} {technicien.prenom} - {technicien.email}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Section Ressources */}
              <div className="border-b border-gray-200 dark:border-gray-700 pb-6">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4 flex items-center">
                  <span className="mr-2">🚗</span>
                  Ressources & Équipements
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Installation
                    </label>
                    <input
                      type="text"
                      value={missionForm.installation}
                      onChange={(e) => setMissionForm({...missionForm, installation: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
                      placeholder="Type d'installation"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Équipement
                    </label>
                    <input
                      type="text"
                      value={missionForm.equipement}
                      onChange={(e) => setMissionForm({...missionForm, equipement: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
                      placeholder="Équipements utilisés"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Véhicule
                    </label>
                    <input
                      type="text"
                      value={missionForm.vehicule}
                      onChange={(e) => setMissionForm({...missionForm, vehicule: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
                      placeholder="Véhicule assigné"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Moto
                    </label>
                    <input
                      type="text"
                      value={missionForm.moto}
                      onChange={(e) => setMissionForm({...missionForm, moto: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
                      placeholder="Moto assignée"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Outil d'installation
                    </label>
                    <input
                      type="text"
                      value={missionForm.outil_installation}
                      onChange={(e) => setMissionForm({...missionForm, outil_installation: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
                      placeholder="Outils nécessaires"
                    />
                  </div>
                </div>
              </div>

              {/* Section Rapports */}
              <div className="pb-6">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4 flex items-center">
                  <span className="mr-2">📄</span>
                  Rapports & Notes
                </h3>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Rapport d'installation
                    </label>
                    <textarea
                      value={missionForm.rapport_installation}
                      onChange={(e) => setMissionForm({...missionForm, rapport_installation: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
                      rows="3"
                      placeholder="Détails de l'installation..."
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Rapport de mission
                    </label>
                    <textarea
                      value={missionForm.rapport_mission}
                      onChange={(e) => setMissionForm({...missionForm, rapport_mission: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
                      rows="3"
                      placeholder="Compte-rendu de la mission..."
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Autres informations
                    </label>
                    <textarea
                      value={missionForm.autres}
                      onChange={(e) => setMissionForm({...missionForm, autres: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
                      rows="2"
                      placeholder="Informations complémentaires..."
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowMissionModal(false);
                    setEditingMission(null);
                    setMissionForm({
                      titre: '',
                      province: '',
                      pays: '',
                      nombre_jours: 1,
                      installation: '',
                      equipement: '',
                      vehicule: '',
                      moto: '',
                      rapport_installation: '',
                      rapport_mission: '',
                      outil_installation: '',
                      autres: '',
                      client_id: '',
                      statut: 'planifiee'
                    });
                  }}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 bg-gray-100 dark:bg-gray-700 rounded-lg transition"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-medium"
                >
                  {editingMission ? '💾 Modifier' : '✨ Créer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}



      {/* Mission Details Modal */}
      {showMissionDetailsModal && selectedMissionDetails && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-3xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center space-x-3">
                <div className="h-10 w-10 bg-white border-2 border-gray-300 rounded-lg flex items-center justify-center">
                  <span className="text-white text-lg">🎯</span>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                    Détails de la Mission
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {selectedMissionDetails.numero || selectedMissionDetails.titre}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowMissionDetailsModal(false);
                  setSelectedMissionDetails(null);
                }}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-2xl"
              >
                ×
              </button>
            </div>

            <div className="space-y-6">
              {/* Informations générales */}
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
                  <span className="mr-2">📝</span>
                  Informations générales
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Titre</p>
                    <p className="text-gray-900 dark:text-white font-medium">{selectedMissionDetails.titre}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Statut</p>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      selectedMissionDetails.statut === 'terminee' ? 'bg-green-100 text-green-800' :
                      selectedMissionDetails.statut === 'en_cours' ? 'bg-blue-100 text-blue-800' :
                      selectedMissionDetails.statut === 'annulee' ? 'bg-red-100 text-red-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {selectedMissionDetails.statut === 'terminee' ? '✅ Terminée' :
                       selectedMissionDetails.statut === 'en_cours' ? '🔄 En cours' :
                       selectedMissionDetails.statut === 'annulee' ? '❌ Annulée' :
                       '📅 Planifiée'}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Pays</p>
                    <p className="text-gray-900 dark:text-white font-medium">{selectedMissionDetails.pays}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Province</p>
                    <p className="text-gray-900 dark:text-white font-medium">{selectedMissionDetails.province}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Durée</p>
                    <p className="text-gray-900 dark:text-white font-medium">{selectedMissionDetails.nombre_jours} jour(s)</p>
                  </div>
                  {selectedMissionDetails.client_nom && (
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">Client</p>
                      <p className="text-gray-900 dark:text-white font-medium">{selectedMissionDetails.client_nom}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Ressources & Équipements */}
              {(selectedMissionDetails.installation || selectedMissionDetails.equipement || selectedMissionDetails.vehicule || selectedMissionDetails.moto || selectedMissionDetails.outil_installation) && (
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
                    <span className="mr-2">🚗</span>
                    Ressources & Équipements
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    {selectedMissionDetails.installation && (
                      <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400">Installation</p>
                        <p className="text-gray-900 dark:text-white">{selectedMissionDetails.installation}</p>
                      </div>
                    )}
                    {selectedMissionDetails.equipement && (
                      <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400">Équipement</p>
                        <p className="text-gray-900 dark:text-white">{selectedMissionDetails.equipement}</p>
                      </div>
                    )}
                    {selectedMissionDetails.vehicule && (
                      <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400">Véhicule</p>
                        <p className="text-gray-900 dark:text-white">{selectedMissionDetails.vehicule}</p>
                      </div>
                    )}
                    {selectedMissionDetails.moto && (
                      <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400">Moto</p>
                        <p className="text-gray-900 dark:text-white">{selectedMissionDetails.moto}</p>
                      </div>
                    )}
                    {selectedMissionDetails.outil_installation && (
                      <div className="col-span-2">
                        <p className="text-sm text-gray-500 dark:text-gray-400">Outil d'installation</p>
                        <p className="text-gray-900 dark:text-white">{selectedMissionDetails.outil_installation}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Rapports */}
              {(selectedMissionDetails.rapport_installation || selectedMissionDetails.rapport_mission || selectedMissionDetails.autres) && (
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
                    <span className="mr-2">📄</span>
                    Rapports & Notes
                  </h3>
                  <div className="space-y-3">
                    {selectedMissionDetails.rapport_installation && (
                      <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400 font-medium mb-1">Rapport d'installation</p>
                        <p className="text-gray-900 dark:text-white whitespace-pre-wrap">{selectedMissionDetails.rapport_installation}</p>
                      </div>
                    )}
                    {selectedMissionDetails.rapport_mission && (
                      <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400 font-medium mb-1">Rapport de mission</p>
                        <p className="text-gray-900 dark:text-white whitespace-pre-wrap">{selectedMissionDetails.rapport_mission}</p>
                      </div>
                    )}
                    {selectedMissionDetails.autres && (
                      <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400 font-medium mb-1">Autres informations</p>
                        <p className="text-gray-900 dark:text-white whitespace-pre-wrap">{selectedMissionDetails.autres}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end mt-6">
              <button
                onClick={() => {
                  setShowMissionDetailsModal(false);
                  setSelectedMissionDetails(null);
                }}
                className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-white rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}


      {/* Paiement Modal */}
      {showPaiementModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-2xl w-full mx-4">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center space-x-3">
                <div className="h-10 w-10 bg-gradient-to-r from-green-500 to-blue-500 rounded-lg flex items-center justify-center">
                  <span className="text-white text-lg">💳</span>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                    Nouveau Paiement
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Enregistrer un paiement pour une facture
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowPaiementModal(false);
                  setPaiementForm({
                    facture_id: '',
                    montant: '',
                    devise: 'USD', 
                    methode_paiement: 'especes',
                    reference_transaction: '',
                    notes: ''
                  });
                }}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-2xl"
              >
                ×
              </button>
            </div>

            <form onSubmit={savePaiement} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Facture *
                  </label>
                  <select
                    value={paiementForm.facture_id}
                    onChange={(e) => setPaiementForm({...paiementForm, facture_id: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
                    required
                  >
                    <option value="">Sélectionner une facture</option>
                    {factures.filter(f => f.statut !== 'payee').map(facture => (
                      <option key={facture.id} value={facture.id}>
                        {facture.numero} - {facture.client_nom} ({facture.devise === 'USD' ? `$${facture.total}` : `${facture.total} FC`})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Méthode de paiement *
                  </label>
                  <select
                    value={paiementForm.methode_paiement}
                    onChange={(e) => setPaiementForm({...paiementForm, methode_paiement: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
                    required
                  >
                    <option value="especes">💵 Espèces</option>
                    <option value="carte_bancaire">💳 Carte bancaire</option>
                    <option value="virement">🏦 Virement</option>
                    <option value="mobile_money">📱 Mobile Money</option>
                    <option value="cheque">📝 Chèque</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Montant *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={paiementForm.montant}
                    onChange={(e) => setPaiementForm({...paiementForm, montant: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Devise
                  </label>
                  <select
                    value={paiementForm.devise}
                    onChange={(e) => setPaiementForm({...paiementForm, devise: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="FC">FC (Franc Congolais)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Référence de transaction
                </label>
                <input
                  type="text"
                  value={paiementForm.reference_transaction}
                  onChange={(e) => setPaiementForm({...paiementForm, reference_transaction: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
                  placeholder="Numéro de transaction, chèque, etc."
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Notes
                </label>
                <textarea
                  value={paiementForm.notes}
                  onChange={(e) => setPaiementForm({...paiementForm, notes: e.target.value})}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
                  placeholder="Notes optionnelles..."
                />
              </div>

              <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => {
                    setShowPaiementModal(false);
                    setPaiementForm({
                      facture_id: '',
                      montant: '',
                      devise: 'USD', 
                      methode_paiement: 'especes',
                      reference_transaction: '',
                      notes: ''
                    });
                  }}
                  className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-700"
                >
                  {t('btn.cancel')}
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg font-medium transition"
                >
                  💾 Enregistrer le Paiement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Notifications discrètes - non-bloquantes */}
      {notification && (
        <div className={`fixed top-4 right-4 z-50 px-6 py-3 rounded-lg shadow-lg transition-all duration-300 ${
          notification.type === 'success' ? 'bg-green-500 text-white' :
          notification.type === 'error' ? 'bg-red-500 text-white' :
          notification.type === 'warning' ? 'bg-yellow-500 text-white' :
          'bg-blue-500 text-white'
        }`}>
          <div className="flex items-center justify-between">
            <span>{notification.message}</span>
            <button
              onClick={() => setNotification(null)}
              className="ml-4 text-white hover:text-gray-200"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Modal pour voir toutes les notifications */}
      {showAllNotifications && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-4xl max-h-[80vh] overflow-hidden">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  📢 Toutes les notifications
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  Gérez toutes vos notifications système
                </p>
              </div>
              <button
                onClick={() => setShowAllNotifications(false)}
                className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                ✕
              </button>
            </div>
            
            {/* Boutons d'actions globales - déplacés au-dessus des notifications */}
            {notifications.length > 0 && (
              <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                <div className="flex justify-between items-center">
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    {notifications.filter(n => !n.read).length} non lue(s) • {notifications.length} total
                  </div>
                  <div className="space-x-3">
                    <button
                      onClick={() => {
                        markAllNotificationsAsRead();
                        // Pas de message de confirmation pour éviter d'ajouter des notifications
                      }}
                      className="text-sm px-4 py-2 bg-blue-100 hover:bg-blue-200 dark:bg-blue-900/20 dark:hover:bg-blue-900/40 text-blue-700 dark:text-blue-400 rounded-lg transition-colors"
                    >
                      Tout marquer comme lu
                    </button>
                    <button
                      onClick={() => {
                        setNotifications([]);
                        setShowAllNotifications(false);
                        // Pas de message de confirmation pour éviter d'ajouter des notifications
                      }}
                      className="text-sm px-4 py-2 bg-red-100 hover:bg-red-200 dark:bg-red-900/20 dark:hover:bg-red-900/40 text-red-700 dark:text-red-400 rounded-lg transition-colors"
                    >
                      Tout supprimer
                    </button>
                  </div>
                </div>
              </div>
            )}
            
            <div className="p-6 overflow-y-auto max-h-[60vh]">
              {notifications.length === 0 ? (
                <div className="text-center py-12">
                  <div className="text-6xl mb-4">📭</div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                    Aucune notification
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400">
                    Vous n'avez aucune notification pour le moment.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {Array.isArray(notifications) && notifications.map((notif) => (
                    <div
                      key={notif.id}
                      className={`p-4 rounded-lg border-l-4 transition-all ${
                        notif.read 
                          ? 'bg-gray-50 dark:bg-gray-700/50 border-gray-300 dark:border-gray-600' 
                          : 'bg-white dark:bg-gray-700 shadow-sm border-blue-500 dark:border-blue-400'
                      } ${
                        notif.type === 'success' ? 'border-l-green-500' :
                        notif.type === 'error' ? 'border-l-red-500' :
                        notif.type === 'warning' ? 'border-l-yellow-500' :
                        'border-l-blue-500'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <span className="text-lg">
                              {notif.type === 'success' ? '✅' :
                               notif.type === 'error' ? '❌' :
                               notif.type === 'warning' ? '⚠️' :
                               'ℹ️'}
                            </span>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              notif.type === 'success' ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400' :
                              notif.type === 'error' ? 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400' :
                              notif.type === 'warning' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400' :
                              'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
                            }`}>
                              {notif.type === 'success' ? 'Succès' :
                               notif.type === 'error' ? 'Erreur' :
                               notif.type === 'warning' ? 'Attention' :
                               'Information'}
                            </span>
                            {!notif.read && (
                              <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></span>
                            )}
                          </div>
                          
                          <p className="text-gray-900 dark:text-white font-medium mb-2">
                            {notif.message}
                          </p>
                          
                          <div className="text-sm text-gray-500 dark:text-gray-400 mb-3">
                            {new Date(notif.date).toLocaleString('fr-FR', {
                              day: '2-digit',
                              month: '2-digit', 
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </div>
                        </div>
                        
                        <div className="flex space-x-2 ml-4">
                          {!notif.read && (
                            <button
                              onClick={() => markNotificationAsRead(notif.id)}
                              className="text-xs px-3 py-1 bg-blue-100 hover:bg-blue-200 dark:bg-blue-900/20 dark:hover:bg-blue-900/40 text-blue-700 dark:text-blue-400 rounded-full transition-colors"
                            >
                              Marquer comme lu
                            </button>
                          )}
                          <button
                            onClick={() => deleteNotification(notif.id)}
                            className="text-xs px-3 py-1 bg-red-100 hover:bg-red-200 dark:bg-red-900/20 dark:hover:bg-red-900/40 text-red-700 dark:text-red-400 rounded-full transition-colors"
                          >
                            Supprimer
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      
      {/* Modal détails du client */}
      {showClientDetailsModal && selectedClientDetails && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
          onClick={() => setShowClientDetailsModal(false)}
        >
          <div 
            className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  👤 Détails du client
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  Informations complètes du client #{selectedClientDetails.id}
                </p>
              </div>
              
              <div className="flex items-center space-x-3">
                {/* Bouton Imprimer */}
                <button
                  onClick={() => {
                    // Fonction d'impression de la fiche client améliorée
                    const printWindow = window.open('', '_blank');
                    const clientName = `${selectedClientDetails.prenom || ''} ${selectedClientDetails.nom} ${selectedClientDetails.postnom || ''}`.trim();
                    
                    const printContent = `
                      <!DOCTYPE html>
                      <html>
                        <head>
                          <title>Fiche Client - ${clientName}</title>
                          <meta charset="UTF-8">
                          <style>
                            * {
                              margin: 0;
                              padding: 0;
                              box-sizing: border-box;
                            }
                            
                            body { 
                              font-family: 'Arial', sans-serif; 
                              line-height: 1.6;
                              color: #333;
                              background: white;
                              padding: 20px;
                              font-size: 14px;
                            }
                            
                            .header { 
                              text-align: center; 
                              margin-bottom: 30px;
                              border-bottom: 2px solid #333;
                              padding-bottom: 20px;
                            }
                            
                            .section {
                              margin-block-end: 25px;
                              break-inside: avoid;
                            }
                            
                            .section h3 {
                              color: #333;
                              margin-bottom: 10px;
                              font-weight: bold;
                              font-size: 16px;
                              border-bottom: 1px solid #ccc;
                              padding-bottom: 5px;
                            }
                            
                            .info-row {
                              display: flex;
                              justify-content: space-between;
                              margin-bottom: 8px;
                              padding: 2px 0;
                            }
                            
                            .info-label {
                              font-weight: bold;
                              color: #555;
                            }
                            
                            .info-value {
                              color: #333;
                            }
                            
                            .vehicule-card {
                              border: 1px solid #ddd;
                              border-radius: 5px;
                              padding: 10px;
                              margin-bottom: 10px;
                              background: #f9f9f9;
                            }
                            
                            .vehicule-header {
                              font-weight: bold;
                              margin-bottom: 5px;
                              color: #333;
                            }
                            
                            @page {
                              margin: 20mm;
                              size: A4;
                            }
                          </style>
                        </head>
                        <body>
                          <div class="header">
                            <h1>🏢 FacturApp - Garage Management</h1>
                            <h2>📋 Fiche Client Détaillée</h2>
                            <p>Généré le ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR')}</p>
                          </div>
                          
                          <div class="section">
                            <h3>👤 Informations Client</h3>
                            <div class="info-row">
                              <span class="info-label">Nom complet:</span>
                              <span class="info-value">${clientName}</span>
                            </div>
                            <div class="info-row">
                              <span class="info-label">Email:</span>
                              <span class="info-value">${selectedClientDetails.email}</span>
                            </div>
                            <div class="info-row">
                              <span class="info-label">Téléphone:</span>
                              <span class="info-value">${selectedClientDetails.telephone || 'Non renseigné'}</span>
                            </div>
                            <div class="info-row">
                              <span class="info-label">Adresse:</span>
                              <span class="info-value">${selectedClientDetails.adresse || 'Non renseignée'}</span>
                            </div>
                            <div class="info-row">
                              <span class="info-label">Date d'inscription:</span>
                              <span class="info-value">${selectedClientDetails.date_creation ? new Date(selectedClientDetails.date_creation).toLocaleDateString('fr-FR') : 'Non définie'}</span>
                            </div>
                          </div>
                          
                          ${selectedClientDetails.vehicules && selectedClientDetails.vehicules.length > 0 ? `
                          <div class="section">
                            <h3>🚗 Parc Automobile (${selectedClientDetails.vehicules?.length || 0} véhicule${selectedClientDetails.vehicules?.length > 1 ? 's' : ''})</h3>
                            ${selectedClientDetails.vehicules?.map((vehicule, index) => `
                              <div class="vehicule-card">
                                <div class="vehicule-header">Véhicule #${index + 1} ${vehicule.formule ? `[${vehicule.formule}]` : ''}</div>
                                <div class="info-row">
                                  <span class="info-label">Marque:</span>
                                  <span class="info-value">${vehicule.marque}</span>
                                </div>
                                <div class="info-row">
                                  <span class="info-label">Modèle:</span>
                                  <span class="info-value">${vehicule.modele}</span>
                                </div>
                                ${vehicule.plaque ? `
                                <div class="info-row">
                                  <span class="info-label">Plaque:</span>
                                  <span class="info-value">${vehicule.plaque}</span>
                                </div>
                                ` : ''}
                                ${vehicule.numero_chassis ? `
                                <div class="info-row">
                                  <span class="info-label">Châssis:</span>
                                  <span class="info-value">${vehicule.numero_chassis}</span>
                                </div>
                                ` : ''}
                                ${vehicule.annee ? `
                                <div class="info-row">
                                  <span class="info-label">Année:</span>
                                  <span class="info-value">${vehicule.annee}</span>
                                </div>
                                ` : ''}
                              </div>
                            `).join('')}
                          </div>
                          ` : ''}
                          
                          <div class="section">
                            <h3>📊 Statistiques</h3>
                            <div class="info-row">
                              <span class="info-label">Nombre de véhicules:</span>
                              <span class="info-value">${selectedClientDetails.vehicules ? selectedClientDetails.vehicules.length : 0}</span>
                            </div>
                            <div class="info-row">
                              <span class="info-label">Forfaits actifs:</span>
                              <span class="info-value">${selectedClientDetails.vehicules ? selectedClientDetails.vehicules.filter(v => v.formule).length : 0}</span>
                            </div>
                          </div>
                        </body>
                      </html>
                    `;
                    
                    if (printWindow) {
                      printWindow.document.write(printContent);
                      printWindow.document.close();
                      
                      printWindow.onload = function() {
                        printWindow.focus();
                        printWindow.print();
                        printWindow.close();
                      };
                    } else {
                      console.warn('Erreur: Impossible d\'ouvrir la fenêtre d\'impression');
                    }
                  }}
                  className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium"
                >
                  <span className="mr-2">🖨️</span>
                  Imprimer
                </button>
                
                {/* Bouton Modifier */}
                <button
                  onClick={() => {
                    setShowClientDetailsModal(false);
                    setShowClientModal(true);
                  }}
                  className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                >
                  <span className="mr-2">✏️</span>
                  Modifier
                </button>
                
                {/* Bouton Fermer */}
                <button
                  onClick={() => setShowClientDetailsModal(false)}
                  className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  ✕
                </button>
              </div>
            </div>
            
            <div className="p-6 overflow-y-auto max-h-[70vh]">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* Informations client */}
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                    <span className="mr-2">👤</span> Informations client
                  </h3>
                  
                  <div className="space-y-4">
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Nom complet:</span>
                      <span className="text-gray-900 dark:text-white font-medium text-right">
                        {`${selectedClientDetails.prenom || ''} ${selectedClientDetails.nom} ${selectedClientDetails.postnom || ''}`.trim()}
                      </span>
                    </div>
                    
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Email:</span>
                      <span className="text-gray-900 dark:text-white font-medium text-right">
                        {selectedClientDetails.email}
                      </span>
                    </div>
                    
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Téléphone:</span>
                      <span className="text-gray-900 dark:text-white font-medium text-right">
                        {selectedClientDetails.telephone || 'Non renseigné'}
                      </span>
                    </div>
                    
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Adresse:</span>
                      <span className="text-gray-900 dark:text-white font-medium text-right">
                        {selectedClientDetails.adresse || 'Non renseignée'}
                      </span>
                    </div>
                    
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Date d'inscription:</span>
                      <span className="text-gray-900 dark:text-white font-medium text-right">
                        {selectedClientDetails.date_creation ? 
                          new Date(selectedClientDetails.date_creation).toLocaleDateString('fr-FR') : 
                          'Non définie'
                        }
                      </span>
                    </div>
                  </div>
                </div>

                {/* Parc automobile */}
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                    <span className="mr-2">🚗</span> Parc automobile
                  </h3>
                  
                  <div className="space-y-4">
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Nombre de véhicules:</span>
                      <span className="text-green-600 dark:text-green-400 font-bold text-lg">
                        {selectedClientDetails.vehicules ? selectedClientDetails.vehicules.length : 0}
                      </span>
                    </div>
                    
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Forfaits actifs:</span>
                      <span className="text-purple-600 dark:text-purple-400 font-bold text-lg">
                        {(() => {
                          const forfaits = selectedClientDetails.vehicules ? 
                            selectedClientDetails.vehicules.filter(v => v.formule).length : 0;
                          return forfaits;
                        })()}
                      </span>
                    </div>
                    
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Statut client:</span>
                      <span className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300 px-2 py-1 rounded-full text-xs font-medium">
                        🌟 Actif
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Liste des véhicules */}
              {selectedClientDetails.vehicules && selectedClientDetails.vehicules.length > 0 && (
                <div className="mt-6 bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                    <span className="mr-2">🚙</span> Détail des véhicules
                  </h3>
                  
                  <div className="space-y-3">
                    {Array.isArray(selectedClientDetails.vehicules) && selectedClientDetails.vehicules.map((vehicule, index) => (
                      <div key={index} className="bg-white dark:bg-gray-800 rounded-lg p-3 border border-gray-200 dark:border-gray-600">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <span className="font-medium text-gray-900 dark:text-white">
                              {vehicule.marque} {vehicule.modele}
                            </span>
                            {vehicule.plaque && (
                              <span className="ml-2 text-sm text-gray-500 dark:text-gray-400">
                                • {vehicule.plaque}
                              </span>
                            )}
                          </div>
                          {vehicule.formule && (
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              vehicule.formule === 'Premium' ? 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300' :
                              vehicule.formule === 'Standard' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300' :
                              'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300'
                            }`}>
                              {vehicule.formule}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* GRAND ESPACEMENT COMME DANS LE MODAL OPPORTUNITÉ */}  
              <div className="py-16"></div>

            </div>
            
          </div>
        </div>
      )}
      
      {/* Modal détails de la facture */}
      {showFactureDetailsModal && selectedFactureDetails && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  🧾 Détails de la facture
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  Informations complètes de la facture #{selectedFactureDetails.numero || selectedFactureDetails.id}
                </p>
              </div>
              <button
                onClick={() => setShowFactureDetailsModal(false)}
                className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                ✕
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto max-h-[70vh]">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Informations de la facture */}
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                    <span className="mr-2">📋</span> Informations facture
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Numéro:</span>
                      <span className="text-gray-900 dark:text-white font-medium">#{selectedFactureDetails.numero || selectedFactureDetails.id}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Date:</span>
                      <span className="text-gray-900 dark:text-white font-medium">
                        {selectedFactureDetails.date ? new Date(selectedFactureDetails.date).toLocaleDateString('fr-FR') : 'Non spécifiée'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Statut:</span>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        selectedFactureDetails.statut === 'payee' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                        selectedFactureDetails.statut === 'envoyee' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' :
                        'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                      }`}>
                        {selectedFactureDetails.statut === 'payee' ? '✅ Payée' :
                         selectedFactureDetails.statut === 'envoyee' ? '📤 Envoyée' :
                         '📝 Brouillon'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Client:</span>
                      <span className="text-gray-900 dark:text-white font-medium">
                        {selectedFactureDetails.client_nom || 'Client non spécifié'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Montants */}
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                    <span className="mr-2">💰</span> Montants
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Montant USD:</span>
                      <span className="text-green-600 dark:text-green-400 font-bold">
                        ${selectedFactureDetails.montant_usd || '0.00'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Montant FC:</span>
                      <span className="text-blue-600 dark:text-blue-400 font-bold">
                        {selectedFactureDetails.montant_fc || '0'} FC
                      </span>
                    </div>
                    <div className="border-t pt-2 mt-3">
                      <div className="flex justify-between text-lg font-bold">
                        <span className="text-gray-900 dark:text-white">Total:</span>
                        <span className="text-purple-600 dark:text-purple-400">
                          ${selectedFactureDetails.montant_usd || '0.00'} / {selectedFactureDetails.montant_fc || '0'} FC
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Services/Articles */}
              {selectedFactureDetails.articles && selectedFactureDetails.articles.length > 0 && (
                <div className="mt-6 bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                    <span className="mr-2">📦</span> Articles/Services ({selectedFactureDetails.articles.length})
                  </h3>
                  <div className="overflow-x-auto max-h-96 lg:max-h-full overflow-y-auto border rounded-lg">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-600">
                      <thead>
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Article</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Quantité</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Prix unitaire</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
                        {selectedFactureDetails.articles.map((article, index) => (
                          <tr key={index}>
                            <td className="px-4 py-2 text-sm text-gray-900 dark:text-white">{article.nom}</td>
                            <td className="px-4 py-2 text-sm text-gray-900 dark:text-white">{article.quantite}</td>
                            <td className="px-4 py-2 text-sm text-gray-900 dark:text-white">${article.prix_unitaire}</td>
                            <td className="px-4 py-2 text-sm font-medium text-gray-900 dark:text-white">${(article.quantite * article.prix_unitaire).toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Notes */}
              {selectedFactureDetails.notes && (
                <div className="mt-6 bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                    <span className="mr-2">📝</span> Notes
                  </h3>
                  <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                    {selectedFactureDetails.notes}
                  </p>
                </div>
              )}
            </div>
            
            <div className="p-6 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
              <div className="flex justify-between items-center">
                <button
                  onClick={() => {
                    // Fonction d'impression de la facture
                    const printWindow = window.open('', '_blank');
                    const factureNumber = selectedFactureDetails.numero || selectedFactureDetails.id;
                    
                    const printContent = `
                      <!DOCTYPE html>
                      <html>
                        <head>
                          <title>Facture #${factureNumber}</title>
                          <meta charset="UTF-8">
                          <style>
                            * { margin: 0; padding: 0; box-sizing: border-box; }
                            body { font-family: 'Arial', sans-serif; line-height: 1.6; color: #333; background: white; padding: 20px; font-size: 14px; }
                            .header { text-align: center; border-bottom: 3px solid #8B5CF6; padding-bottom: 20px; margin-bottom: 30px; background: linear-gradient(135deg, #8B5CF6 0%, #3B82F6 100%); color: white; padding: 20px; border-radius: 10px; }
                            .header h1 { font-size: 28px; margin-bottom: 5px; font-weight: bold; }
                            .section { margin-bottom: 25px; break-inside: avoid; }
                            .section h3 { color: #8B5CF6; border-bottom: 2px solid #E5E7EB; padding-bottom: 8px; margin-bottom: 15px; font-size: 18px; font-weight: bold; }
                            .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; }
                            .info-item { padding: 8px; background: #F9FAFB; border-radius: 5px; border-left: 3px solid #8B5CF6; }
                            .label { font-weight: bold; color: #4B5563; display: inline-block; margin-right: 8px; }
                            table { width: 100%; border-collapse: collapse; margin-top: 10px; }
                            th, td { padding: 10px; text-align: left; border-bottom: 1px solid #ddd; }
                            th { background-color: #8B5CF6; color: white; }
                            .total { font-size: 18px; font-weight: bold; color: #8B5CF6; text-align: right; margin-top: 20px; }
                            .footer { margin-top: 40px; text-align: center; font-size: 12px; color: #6B7280; border-top: 1px solid #E5E7EB; padding-top: 15px; }
                          </style>
                        </head>
                        <body>
                          <div class="header">
                            <h1>🏢 FacturApp - Garage Management</h1>
                            <h2>Facture #${factureNumber}</h2>
                            <p>Date d'impression: ${new Date().toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                          </div>
                          
                          <div class="section">
                            <h3>📋 Informations Facture</h3>
                            <div class="info-grid">
                              <div class="info-item"><span class="label">Numéro:</span> #${factureNumber}</div>
                              <div class="info-item"><span class="label">Date:</span> ${selectedFactureDetails.date ? new Date(selectedFactureDetails.date).toLocaleDateString('fr-FR') : 'Non spécifiée'}</div>
                              <div class="info-item"><span class="label">Statut:</span> ${selectedFactureDetails.statut === 'payee' ? '✅ Payée' : selectedFactureDetails.statut === 'envoyee' ? '📤 Envoyée' : '📝 Brouillon'}</div>
                              <div class="info-item"><span class="label">Client:</span> ${selectedFactureDetails.client_nom || 'Client non spécifié'}</div>
                            </div>
                          </div>
                          
                          ${selectedFactureDetails.articles && selectedFactureDetails.articles.length > 0 ? `
                          <div class="section">
                            <h3>📦 Articles/Services</h3>
                            <table>
                              <thead>
                                <tr><th>Article</th><th>Quantité</th><th>Prix unitaire</th><th>Total</th></tr>
                              </thead>
                              <tbody>
                                ${selectedFactureDetails.articles.map((article) => `
                                  <tr>
                                    <td>${article.nom}</td>
                                    <td>${article.quantite}</td>
                                    <td>$${article.prix_unitaire}</td>
                                    <td>$${(article.quantite * article.prix_unitaire).toFixed(2)}</td>
                                  </tr>
                                `).join('')}
                              </tbody>
                            </table>
                          </div>
                          ` : ''}
                          
                          <div class="total">
                            <p>Total USD: $${selectedFactureDetails.montant_usd || '0.00'}</p>
                            <p>Total FC: ${selectedFactureDetails.montant_fc || '0'} FC</p>
                          </div>
                          
                          ${selectedFactureDetails.notes ? `
                          <div class="section">
                            <h3>📝 Notes</h3>
                            <p>${selectedFactureDetails.notes}</p>
                          </div>
                          ` : ''}
                          
                          <div class="footer">
                            <p><strong>FacturApp - Système de Gestion Garage Automobile</strong></p>
                            <p>Document généré automatiquement le ${new Date().toLocaleString('fr-FR')}</p>
                          </div>
                        </body>
                      </html>
                    `;
                    
                    printWindow.document.write(printContent);
                    printWindow.document.close();
                    printWindow.onload = function() {
                      setTimeout(() => {
                        printWindow.print();
                      }, 500);
                    };
                  }}
                  className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition flex items-center space-x-2"
                >
                  <span>🖨️</span>
                  <span>Imprimer la facture</span>
                </button>
                
                <div className="flex space-x-3">
                  <button
                    onClick={() => setShowFactureDetailsModal(false)}
                    className="px-4 py-2 text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 bg-gray-100 dark:bg-gray-700 rounded-lg transition"
                  >
                    Fermer
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal détails du paiement */}
      {showPaiementDetailsModal && selectedPaiementDetails && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  💳 Détails du paiement
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  Informations complètes du paiement #{selectedPaiementDetails.id}
                </p>
              </div>
              <button
                onClick={() => setShowPaiementDetailsModal(false)}
                className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                ✕
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto max-h-[70vh]">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Informations du paiement */}
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                    <span className="mr-2">📋</span> Informations paiement
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">ID Paiement:</span>
                      <span className="text-gray-900 dark:text-white font-medium">#{selectedPaiementDetails.id}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Date:</span>
                      <span className="text-gray-900 dark:text-white font-medium">
                        {selectedPaiementDetails.date_paiement ? new Date(selectedPaiementDetails.date_paiement).toLocaleDateString('fr-FR') : 'Non spécifiée'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Statut:</span>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        selectedPaiementDetails.statut === 'valide' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                        selectedPaiementDetails.statut === 'en_attente' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
                        'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                      }`}>
                        {selectedPaiementDetails.statut === 'valide' ? '✅ Validé' :
                         selectedPaiementDetails.statut === 'en_attente' ? '⏳ En attente' :
                         '❌ Rejeté'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Méthode:</span>
                      <span className="text-gray-900 dark:text-white font-medium">
                        {selectedPaiementDetails.methode_paiement === 'especes' ? '💵 Espèces' :
                         selectedPaiementDetails.methode_paiement === 'carte' ? '💳 Carte' :
                         selectedPaiementDetails.methode_paiement === 'virement' ? '🏦 Virement' :
                         selectedPaiementDetails.methode_paiement || 'Non spécifiée'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Montants */}
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                    <span className="mr-2">💰</span> Montants
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Montant:</span>
                      <span className="text-green-600 dark:text-green-400 font-bold text-xl">
                        ${selectedPaiementDetails.montant || '0.00'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Devise:</span>
                      <span className="text-gray-900 dark:text-white font-medium">
                        {selectedPaiementDetails.devise || 'USD'}
                      </span>
                    </div>
                    {selectedPaiementDetails.reference_transaction && (
                      <div className="flex justify-between">
                        <span className="text-gray-500 dark:text-gray-400">Référence:</span>
                        <span className="text-gray-900 dark:text-white font-mono text-sm">
                          {selectedPaiementDetails.reference_transaction}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Facture associée */}
              {selectedPaiementDetails.facture_id && (
                <div className="mt-6 bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                    <span className="mr-2">🧾</span> Facture associée
                  </h3>
                  <div className="flex items-center space-x-3">
                    <span className="text-gray-500 dark:text-gray-400">Facture #:</span>
                    <span className="text-blue-600 dark:text-blue-400 font-medium">
                      {selectedPaiementDetails.facture_id}
                    </span>
                  </div>
                </div>
              )}

              {/* Notes */}
              {selectedPaiementDetails.notes && (
                <div className="mt-6 bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                    <span className="mr-2">📝</span> Notes
                  </h3>
                  <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                    {selectedPaiementDetails.notes}
                  </p>
                </div>
              )}
            </div>
            
            <div className="p-6 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
              <div className="flex justify-between items-center">
                <button
                  onClick={() => {
                    // Fonction d'impression du reçu de paiement
                    const printWindow = window.open('', '_blank');
                    
                    const printContent = `
                      <!DOCTYPE html>
                      <html>
                        <head>
                          <title>Reçu de Paiement #${selectedPaiementDetails.id}</title>
                          <meta charset="UTF-8">
                          <style>
                            * { margin: 0; padding: 0; box-sizing: border-box; }
                            body { font-family: 'Arial', sans-serif; line-height: 1.6; color: #333; background: white; padding: 20px; font-size: 14px; }
                            .header { text-align: center; border-bottom: 3px solid #10B981; padding-bottom: 20px; margin-bottom: 30px; background: linear-gradient(135deg, #10B981 0%, #059669 100%); color: white; padding: 20px; border-radius: 10px; }
                            .header h1 { font-size: 28px; margin-bottom: 5px; font-weight: bold; }
                            .section { margin-bottom: 25px; break-inside: avoid; }
                            .section h3 { color: #10B981; border-bottom: 2px solid #E5E7EB; padding-bottom: 8px; margin-bottom: 15px; font-size: 18px; font-weight: bold; }
                            .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; }
                            .info-item { padding: 8px; background: #F9FAFB; border-radius: 5px; border-left: 3px solid #10B981; }
                            .label { font-weight: bold; color: #4B5563; display: inline-block; margin-right: 8px; }
                            .amount { font-size: 24px; font-weight: bold; color: #10B981; text-align: center; margin: 20px 0; padding: 20px; background: #F0FDF4; border-radius: 10px; border: 2px solid #10B981; }
                            .footer { margin-top: 40px; text-align: center; font-size: 12px; color: #6B7280; border-top: 1px solid #E5E7EB; padding-top: 15px; }
                          </style>
                        </head>
                        <body>
                          <div class="header">
                            <h1>🏢 FacturApp - Garage Management</h1>
                            <h2>Reçu de Paiement</h2>
                            <h3>#${selectedPaiementDetails.id}</h3>
                            <p>Date d'impression: ${new Date().toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                          </div>
                          
                          <div class="section">
                            <h3>📋 Informations Paiement</h3>
                            <div class="info-grid">
                              <div class="info-item"><span class="label">ID Paiement:</span> #${selectedPaiementDetails.id}</div>
                              <div class="info-item"><span class="label">Date:</span> ${selectedPaiementDetails.date_paiement ? new Date(selectedPaiementDetails.date_paiement).toLocaleDateString('fr-FR') : 'Non spécifiée'}</div>
                              <div class="info-item"><span class="label">Statut:</span> ${selectedPaiementDetails.statut === 'valide' ? '✅ Validé' : selectedPaiementDetails.statut === 'en_attente' ? '⏳ En attente' : '❌ Rejeté'}</div>
                              <div class="info-item"><span class="label">Méthode:</span> ${selectedPaiementDetails.methode_paiement === 'especes' ? '💵 Espèces' : selectedPaiementDetails.methode_paiement === 'carte' ? '💳 Carte' : selectedPaiementDetails.methode_paiement === 'virement' ? '🏦 Virement' : selectedPaiementDetails.methode_paiement || 'Non spécifiée'}</div>
                            </div>
                          </div>
                          
                          <div class="amount">
                            Montant Payé: $${selectedPaiementDetails.montant || '0.00'} ${selectedPaiementDetails.devise || 'USD'}
                          </div>
                          
                          ${selectedPaiementDetails.facture_id ? `
                          <div class="section">
                            <h3>🧾 Facture Associée</h3>
                            <div class="info-item">
                              <span class="label">Facture #:</span> ${selectedPaiementDetails.facture_id}
                            </div>
                          </div>
                          ` : ''}
                          
                          ${selectedPaiementDetails.reference_transaction ? `
                          <div class="section">
                            <h3>🔗 Référence Transaction</h3>
                            <div class="info-item">
                              <span class="label">Référence:</span> ${selectedPaiementDetails.reference_transaction}
                            </div>
                          </div>
                          ` : ''}
                          
                          ${selectedPaiementDetails.notes ? `
                          <div class="section">
                            <h3>📝 Notes</h3>
                            <p>${selectedPaiementDetails.notes}</p>
                          </div>
                          ` : ''}
                          
                          <div class="footer">
                            <p><strong>FacturApp - Système de Gestion Garage Automobile</strong></p>
                            <p>Reçu généré automatiquement le ${new Date().toLocaleString('fr-FR')}</p>
                            <p>© ${new Date().getFullYear()} FacturApp - Tous droits réservés</p>
                          </div>
                        </body>
                      </html>
                    `;
                    
                    printWindow.document.write(printContent);
                    printWindow.document.close();
                    printWindow.onload = function() {
                      setTimeout(() => {
                        printWindow.print();
                      }, 500);
                    };
                  }}
                  className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg font-medium transition flex items-center space-x-2"
                >
                  <span>🖨️</span>
                  <span>Imprimer le reçu</span>
                </button>
                
                <div className="flex space-x-3">
                  <button
                    onClick={() => setShowPaiementDetailsModal(false)}
                    className="px-4 py-2 text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 bg-gray-100 dark:bg-gray-700 rounded-lg transition"
                  >
                    Fermer
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal détails du devis */}
      {showDevisDetailsModal && selectedDevisDetails && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  📋 Détails du devis
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  Informations complètes du devis #{selectedDevisDetails.numero || selectedDevisDetails.id}
                </p>
              </div>
              <button
                onClick={() => setShowDevisDetailsModal(false)}
                className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                ✕
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto max-h-[70vh]">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Informations du devis */}
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                    <span className="mr-2">📄</span> Informations devis
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Numéro:</span>
                      <span className="text-gray-900 dark:text-white font-medium">#{selectedDevisDetails.numero || selectedDevisDetails.id}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Date création:</span>
                      <span className="text-gray-900 dark:text-white font-medium">
                        {selectedDevisDetails.date_creation ? new Date(selectedDevisDetails.date_creation).toLocaleDateString('fr-FR') : 'Non spécifiée'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Date expiration:</span>
                      <span className="text-gray-900 dark:text-white font-medium">
                        {selectedDevisDetails.date_expiration ? new Date(selectedDevisDetails.date_expiration).toLocaleDateString('fr-FR') : 'Non spécifiée'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Statut:</span>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        selectedDevisDetails.statut === 'accepte' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                        selectedDevisDetails.statut === 'envoye' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' :
                        selectedDevisDetails.statut === 'refuse' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                        'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                      }`}>
                        {selectedDevisDetails.statut === 'accepte' ? '✅ Accepté' :
                         selectedDevisDetails.statut === 'envoye' ? '📤 Envoyé' :
                         selectedDevisDetails.statut === 'refuse' ? '❌ Refusé' :
                         '📝 Brouillon'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Client:</span>
                      <span className="text-gray-900 dark:text-white font-medium">
                        {selectedDevisDetails.client_nom || 'Client non spécifié'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Montants */}
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                    <span className="mr-2">💰</span> Estimation
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Montant USD:</span>
                      <span className="text-green-600 dark:text-green-400 font-bold">
                        ${selectedDevisDetails.montant_usd || '0.00'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Montant FC:</span>
                      <span className="text-blue-600 dark:text-blue-400 font-bold">
                        {selectedDevisDetails.montant_fc || '0'} FC
                      </span>
                    </div>
                    <div className="border-t pt-2 mt-3">
                      <div className="flex justify-between text-lg font-bold">
                        <span className="text-gray-900 dark:text-white">Estimation totale:</span>
                        <span className="text-purple-600 dark:text-purple-400">
                          ${selectedDevisDetails.montant_usd || '0.00'} / {selectedDevisDetails.montant_fc || '0'} FC
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Services/Articles du devis */}
              {selectedDevisDetails.services && selectedDevisDetails.services.length > 0 && (
                <div className="mt-6 bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                    <span className="mr-2">🔧</span> Services demandés ({selectedDevisDetails.services.length})
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {selectedDevisDetails.services.map((service, index) => (
                      <div key={index} className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-600">
                        <h4 className="font-semibold text-gray-900 dark:text-white mb-2">{service.nom}</h4>
                        <div className="space-y-1 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-500 dark:text-gray-400">Prix:</span>
                            <span className="text-gray-900 dark:text-white font-medium">${service.prix}</span>
                          </div>
                          {service.description && (
                            <p className="text-gray-600 dark:text-gray-400 text-xs mt-2">{service.description}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Description/Notes */}
              {selectedDevisDetails.description && (
                <div className="mt-6 bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                    <span className="mr-2">📝</span> Description
                  </h3>
                  <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                    {selectedDevisDetails.description}
                  </p>
                </div>
              )}
            </div>
            
            <div className="p-6 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
              <div className="flex justify-between items-center">
                <button
                  onClick={() => {
                    // Fonction d'impression du devis
                    const printWindow = window.open('', '_blank');
                    const devisNumber = selectedDevisDetails.numero || selectedDevisDetails.id;
                    
                    const printContent = `
                      <!DOCTYPE html>
                      <html>
                        <head>
                          <title>Devis #${devisNumber}</title>
                          <meta charset="UTF-8">
                          <style>
                            * { margin: 0; padding: 0; box-sizing: border-box; }
                            body { font-family: 'Arial', sans-serif; line-height: 1.6; color: #333; background: white; padding: 20px; font-size: 14px; }
                            .header { text-align: center; border-bottom: 3px solid #F59E0B; padding-bottom: 20px; margin-bottom: 30px; background: linear-gradient(135deg, #F59E0B 0%, #D97706 100%); color: white; padding: 20px; border-radius: 10px; }
                            .header h1 { font-size: 28px; margin-bottom: 5px; font-weight: bold; }
                            .section { margin-bottom: 25px; break-inside: avoid; }
                            .section h3 { color: #F59E0B; border-bottom: 2px solid #E5E7EB; padding-bottom: 8px; margin-bottom: 15px; font-size: 18px; font-weight: bold; }
                            .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; }
                            .info-item { padding: 8px; background: #F9FAFB; border-radius: 5px; border-left: 3px solid #F59E0B; }
                            .label { font-weight: bold; color: #4B5563; display: inline-block; margin-right: 8px; }
                            .service { border: 2px solid #E5E7EB; padding: 15px; margin: 10px 0; border-radius: 8px; background: #F9FAFB; }
                            .total { font-size: 18px; font-weight: bold; color: #F59E0B; text-align: right; margin-top: 20px; padding: 15px; background: #FEF3C7; border-radius: 10px; }
                            .footer { margin-top: 40px; text-align: center; font-size: 12px; color: #6B7280; border-top: 1px solid #E5E7EB; padding-top: 15px; }
                            .validity { text-align: center; margin-top: 20px; padding: 10px; background: #FEF3C7; border-radius: 8px; font-weight: bold; color: #92400E; }
                          </style>
                        </head>
                        <body>
                          <div class="header">
                            <h1>🏢 FacturApp - Garage Management</h1>
                            <h2>Devis #${devisNumber}</h2>
                            <p>Date d'impression: ${new Date().toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                          </div>
                          
                          <div class="section">
                            <h3>📄 Informations Devis</h3>
                            <div class="info-grid">
                              <div class="info-item"><span class="label">Numéro:</span> #${devisNumber}</div>
                              <div class="info-item"><span class="label">Date création:</span> ${selectedDevisDetails.date_creation ? new Date(selectedDevisDetails.date_creation).toLocaleDateString('fr-FR') : 'Non spécifiée'}</div>
                              <div class="info-item"><span class="label">Date expiration:</span> ${selectedDevisDetails.date_expiration ? new Date(selectedDevisDetails.date_expiration).toLocaleDateString('fr-FR') : 'Non spécifiée'}</div>
                              <div class="info-item"><span class="label">Client:</span> ${selectedDevisDetails.client_nom || 'Client non spécifié'}</div>
                            </div>
                          </div>
                          
                          ${selectedDevisDetails.services && selectedDevisDetails.services.length > 0 ? `
                          <div class="section">
                            <h3>🔧 Services Demandés</h3>
                            ${selectedDevisDetails.services.map((service) => `
                              <div class="service">
                                <h4 style="color: #F59E0B; margin-bottom: 10px;">${service.nom}</h4>
                                <div style="display: flex; justify-content: space-between;">
                                  <span>Prix estimé:</span>
                                  <strong>$${service.prix}</strong>
                                </div>
                                ${service.description ? `<p style="margin-top: 8px; color: #6B7280; font-size: 13px;">${service.description}</p>` : ''}
                              </div>
                            `).join('')}
                          </div>
                          ` : ''}
                          
                          <div class="total">
                            <p>Estimation Total USD: $${selectedDevisDetails.montant_usd || '0.00'}</p>
                            <p>Estimation Total FC: ${selectedDevisDetails.montant_fc || '0'} FC</p>
                          </div>
                          
                          ${selectedDevisDetails.date_expiration ? `
                          <div class="validity">
                            ⚠️ Ce devis est valable jusqu'au ${new Date(selectedDevisDetails.date_expiration).toLocaleDateString('fr-FR')}
                          </div>
                          ` : ''}
                          
                          ${selectedDevisDetails.description ? `
                          <div class="section">
                            <h3>📝 Description</h3>
                            <p>${selectedDevisDetails.description}</p>
                          </div>
                          ` : ''}
                          
                          <div class="footer">
                            <p><strong>FacturApp - Système de Gestion Garage Automobile</strong></p>
                            <p>Devis généré automatiquement le ${new Date().toLocaleString('fr-FR')}</p>
                            <p>© ${new Date().getFullYear()} FacturApp - Tous droits réservés</p>
                          </div>
                        </body>
                      </html>
                    `;
                    
                    printWindow.document.write(printContent);
                    printWindow.document.close();
                    printWindow.onload = function() {
                      setTimeout(() => {
                        printWindow.print();
                      }, 500);
                    };
                  }}
                  className="px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-white rounded-lg font-medium transition flex items-center space-x-2"
                >
                  <span>🖨️</span>
                  <span>Imprimer le devis</span>
                </button>
                
                <div className="flex space-x-3">
                  <button
                    onClick={() => setShowDevisDetailsModal(false)}
                    className="px-4 py-2 text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 bg-gray-100 dark:bg-gray-700 rounded-lg transition"
                  >
                    Fermer
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal détails de l'opportunité */}
      {showOpportuniteDetailsModal && selectedOpportuniteDetails && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  🚀 Détails de l'opportunité
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  Informations complètes de l'opportunité #{selectedOpportuniteDetails.id}
                </p>
              </div>
              <button
                onClick={() => setShowOpportuniteDetailsModal(false)}
                className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                ✕
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto max-h-[70vh]">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Informations de l'opportunité */}
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                    <span className="mr-2">📊</span> Informations opportunité
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Titre:</span>
                      <span className="text-gray-900 dark:text-white font-medium">
                        {selectedOpportuniteDetails.titre || 'Sans titre'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Date création:</span>
                      <span className="text-gray-900 dark:text-white font-medium">
                        {selectedOpportuniteDetails.date_creation ? new Date(selectedOpportuniteDetails.date_creation).toLocaleDateString('fr-FR') : 'Non spécifiée'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Statut:</span>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        selectedOpportuniteDetails.statut === 'gagnee' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                        selectedOpportuniteDetails.statut === 'en_cours' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' :
                        selectedOpportuniteDetails.statut === 'perdue' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                        'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                      }`}>
                        {selectedOpportuniteDetails.statut === 'gagnee' ? '🎉 Gagnée' :
                         selectedOpportuniteDetails.statut === 'en_cours' ? '🔄 En cours' :
                         selectedOpportuniteDetails.statut === 'perdue' ? '❌ Perdue' :
                         '📝 Nouvelle'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Probabilité:</span>
                      <span className="text-gray-900 dark:text-white font-medium">
                        {selectedOpportuniteDetails.probabilite || '0'}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Client:</span>
                      <span className="text-gray-900 dark:text-white font-medium">
                        {selectedOpportuniteDetails.client_nom || 'Prospect non spécifié'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Valeur estimée */}
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                    <span className="mr-2">💎</span> Valeur estimée
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Valeur USD:</span>
                      <span className="text-green-600 dark:text-green-400 font-bold text-xl">
                        ${selectedOpportuniteDetails.valeur_estimee || '0.00'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">Date de clôture prévue:</span>
                      <span className="text-gray-900 dark:text-white font-medium">
                        {selectedOpportuniteDetails.date_cloture_prevue ? new Date(selectedOpportuniteDetails.date_cloture_prevue).toLocaleDateString('fr-FR') : 'Non définie'}
                      </span>
                    </div>
                    <div className="border-t pt-2 mt-3">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500 dark:text-gray-400">Valeur pondérée:</span>
                        <span className="text-purple-600 dark:text-purple-400 font-bold">
                          ${((selectedOpportuniteDetails.valeur_estimee || 0) * (selectedOpportuniteDetails.probabilite || 0) / 100).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Description */}
              {selectedOpportuniteDetails.description && (
                <div className="mt-6 bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                    <span className="mr-2">📝</span> Description
                  </h3>
                  <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                    {selectedOpportuniteDetails.description}
                  </p>
                </div>
              )}

              {/* Prochaines étapes */}
              {selectedOpportuniteDetails.prochaines_etapes && (
                <div className="mt-6 bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                    <span className="mr-2">⏭️</span> Prochaines étapes
                  </h3>
                  <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                    {selectedOpportuniteDetails.prochaines_etapes}
                  </p>
                </div>
              )}
            </div>
            
            <div className="p-6 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
              <div className="flex justify-between items-center">
                <button
                  onClick={() => {
                    // Fonction d'impression du rapport d'opportunité
                    const printWindow = window.open('', '_blank');
                    
                    const printContent = `
                      <!DOCTYPE html>
                      <html>
                        <head>
                          <title>Opportunité #${selectedOpportuniteDetails.id}</title>
                          <meta charset="UTF-8">
                          <style>
                            * { margin: 0; padding: 0; box-sizing: border-box; }
                            body { font-family: 'Arial', sans-serif; line-height: 1.6; color: #333; background: white; padding: 20px; font-size: 14px; }
                            .header { text-align: center; border-bottom: 3px solid #EC4899; padding-bottom: 20px; margin-bottom: 30px; background: linear-gradient(135deg, #EC4899 0%, #BE185D 100%); color: white; padding: 20px; border-radius: 10px; }
                            .header h1 { font-size: 28px; margin-bottom: 5px; font-weight: bold; }
                            .section { margin-bottom: 25px; break-inside: avoid; }
                            .section h3 { color: #EC4899; border-bottom: 2px solid #E5E7EB; padding-bottom: 8px; margin-bottom: 15px; font-size: 18px; font-weight: bold; }
                            .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; }
                            .info-item { padding: 8px; background: #F9FAFB; border-radius: 5px; border-left: 3px solid #EC4899; }
                            .label { font-weight: bold; color: #4B5563; display: inline-block; margin-right: 8px; }
                            .value-box { font-size: 20px; font-weight: bold; color: #EC4899; text-align: center; margin: 20px 0; padding: 20px; background: #FCE7F3; border-radius: 10px; border: 2px solid #EC4899; }
                            .footer { margin-top: 40px; text-align: center; font-size: 12px; color: #6B7280; border-top: 1px solid #E5E7EB; padding-top: 15px; }
                            .probability-bar { width: 100%; height: 20px; background: #E5E7EB; border-radius: 10px; overflow: hidden; margin-top: 5px; }
                            .probability-fill { height: 100%; background: linear-gradient(90deg, #EC4899 0%, #BE185D 100%); }
                          </style>
                        </head>
                        <body>
                          <div class="header">
                            <h1>🏢 FacturApp - Garage Management</h1>
                            <h2>Rapport d'Opportunité</h2>
                            <h3>${selectedOpportuniteDetails.titre || 'Opportunité #' + selectedOpportuniteDetails.id}</h3>
                            <p>Date d'impression: ${new Date().toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                          </div>
                          
                          <div class="section">
                            <h3>📊 Informations Opportunité</h3>
                            <div class="info-grid">
                              <div class="info-item"><span class="label">ID:</span> #${selectedOpportuniteDetails.id}</div>
                              <div class="info-item"><span class="label">Titre:</span> ${selectedOpportuniteDetails.titre || 'Sans titre'}</div>
                              <div class="info-item"><span class="label">Date création:</span> ${selectedOpportuniteDetails.date_creation ? new Date(selectedOpportuniteDetails.date_creation).toLocaleDateString('fr-FR') : 'Non spécifiée'}</div>
                              <div class="info-item"><span class="label">Client/Prospect:</span> ${selectedOpportuniteDetails.client_nom || 'Non spécifié'}</div>
                            </div>
                          </div>
                          
                          <div class="section">
                            <h3>💎 Valeur et Probabilité</h3>
                            <div class="value-box">
                              <div>Valeur Estimée: $${selectedOpportuniteDetails.valeur_estimee || '0.00'}</div>
                              <div style="margin-top: 10px;">Probabilité: ${selectedOpportuniteDetails.probabilite || 0}%</div>
                              <div class="probability-bar">
                                <div class="probability-fill" style="width: ${selectedOpportuniteDetails.probabilite || 0}%;"></div>
                              </div>
                              <div style="margin-top: 15px; font-size: 16px;">Valeur Pondérée: $${((selectedOpportuniteDetails.valeur_estimee || 0) * (selectedOpportuniteDetails.probabilite || 0) / 100).toFixed(2)}</div>
                            </div>
                          </div>
                          
                          <div class="section">
                            <h3>📅 Planning</h3>
                            <div class="info-grid">
                              <div class="info-item"><span class="label">Date de clôture prévue:</span> ${selectedOpportuniteDetails.date_cloture_prevue ? new Date(selectedOpportuniteDetails.date_cloture_prevue).toLocaleDateString('fr-FR') : 'Non définie'}</div>
                              <div class="info-item"><span class="label">Statut:</span> ${selectedOpportuniteDetails.statut === 'gagnee' ? '🎉 Gagnée' : selectedOpportuniteDetails.statut === 'en_cours' ? '🔄 En cours' : selectedOpportuniteDetails.statut === 'perdue' ? '❌ Perdue' : '📝 Nouvelle'}</div>
                            </div>
                          </div>
                          
                          ${selectedOpportuniteDetails.description ? `
                          <div class="section">
                            <h3>📝 Description</h3>
                            <p>${selectedOpportuniteDetails.description}</p>
                          </div>
                          ` : ''}
                          
                          ${selectedOpportuniteDetails.prochaines_etapes ? `
                          <div class="section">
                            <h3>⏭️ Prochaines Étapes</h3>
                            <p>${selectedOpportuniteDetails.prochaines_etapes}</p>
                          </div>
                          ` : ''}
                          
                          <div class="footer">
                            <p><strong>FacturApp - Système de Gestion Garage Automobile</strong></p>
                            <p>Rapport généré automatiquement le ${new Date().toLocaleString('fr-FR')}</p>
                            <p>© ${new Date().getFullYear()} FacturApp - Tous droits réservés</p>
                          </div>
                        </body>
                      </html>
                    `;
                    
                    printWindow.document.write(printContent);
                    printWindow.document.close();
                    printWindow.onload = function() {
                      setTimeout(() => {
                        printWindow.print();
                      }, 500);
                    };
                  }}
                  className="px-4 py-2 bg-pink-500 hover:bg-pink-600 text-white rounded-lg font-medium transition flex items-center space-x-2"
                >
                  <span>🖨️</span>
                  <span>Imprimer le rapport</span>
                </button>
                
                <div className="flex space-x-3">
                  <button
                    onClick={() => setShowOpportuniteDetailsModal(false)}
                    className="px-4 py-2 text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 bg-gray-100 dark:bg-gray-700 rounded-lg transition"
                  >
                    Fermer
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Liste complète des catégories */}
      {showCategoriesListModal && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
          onClick={() => setShowCategoriesListModal(false)}
        >
          <div 
            className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-4xl max-h-[80vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  📋 Liste de toutes les catégories
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  Toutes les catégories de services disponibles
                </p>
              </div>
              <div className="flex items-center space-x-3">
                <button
                  onClick={() => setShowCategoriesListModal(false)}
                  className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
                >
                  Fermer
                </button>
              </div>
            </div>

            {/* Contenu */}
            <div className="p-6 overflow-y-auto max-h-[60vh]">
              {/* Formulaire de création de catégorie */}
              <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800 mb-6">
                <h3 className="text-lg font-medium text-blue-900 dark:text-blue-100 mb-4 flex items-center">
                  <span className="mr-2">➕</span>
                  {editingCategory ? 'Modifier la catégorie' : 'Créer une nouvelle catégorie'}
                </h3>
                <form onSubmit={saveCategory} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-blue-900 dark:text-blue-100 mb-2">
                        Nom de la catégorie *
                      </label>
                      <input
                        type="text"
                        value={categoryForm.nom}
                        onChange={(e) => setCategoryForm({...categoryForm, nom: e.target.value})}
                        className="w-full px-3 py-2 border border-blue-300 dark:border-blue-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                        placeholder="Ex: Mécanique générale"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-blue-900 dark:text-blue-100 mb-2">
                        Description
                      </label>
                      <input
                        type="text"
                        value={categoryForm.description}
                        onChange={(e) => setCategoryForm({...categoryForm, description: e.target.value})}
                        className="w-full px-3 py-2 border border-blue-300 dark:border-blue-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                        placeholder="Description de la catégorie"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end space-x-3">
                    {editingCategory && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCategory(null);
                          setCategoryForm({ nom: '', description: '' });
                        }}
                        className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                      >
                        {t('btn.cancel')}
                      </button>
                    )}
                    <button
                      type="submit"
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                    >
                      {editingCategory ? 'Modifier' : 'Créer'}
                    </button>
                  </div>
                </form>
              </div>

              {/* Liste des catégories */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.isArray(categories) && categories.length > 0 ? categories.map((category, index) => (
                  <div key={category.id || index} className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 border border-gray-200 dark:border-gray-600">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                          {category.nom}
                        </h3>
                        <p className="text-sm text-gray-600 dark:text-gray-300">
                          {category.description || 'Aucune description disponible'}
                        </p>
                      </div>
                      <div className="ml-2 text-blue-500 text-lg">
                        🔧
                      </div>
                    </div>
                    <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-600">
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          ID: {category.id}
                        </span>
                        <div className="flex space-x-2">
                          <button
                            onClick={() => {
                              setEditingCategory(category);
                              setCategoryForm({
                                nom: category.nom,
                                description: category.description
                              });
                              // Faire défiler vers le formulaire
                              document.querySelector('.bg-blue-50, .dark\\:bg-blue-900\\/20')?.scrollIntoView({ behavior: 'smooth' });
                            }}
                            className="text-xs text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 font-medium"
                          >
                            ✏️ Modifier
                          </button>
                          <button
                            onClick={() => {
                              if (window.confirm('Êtes-vous sûr de vouloir supprimer cette catégorie ?')) {
                                deleteCategory(category.id);
                              }
                            }}
                            className="text-xs text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 font-medium"
                          >
                            🗑️ {t('btn.delete')}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )) : (
                  <div className="col-span-full text-center py-8">
                    <div className="text-gray-400 text-4xl mb-4">📋</div>
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                      Aucune catégorie trouvée
                    </h3>
                    <p className="text-gray-500 dark:text-gray-400 mb-4">
                      Aucune catégorie n'est disponible pour le moment.
                    </p>
                    <button
                      onClick={() => {
                        setShowCategoriesListModal(false);
                      }}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      📁 Créer une catégorie
                    </button>
                  </div>
                )}
              </div>

              {/* Message informatif */}
              <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                <div className="flex items-start">
                  <div className="text-blue-500 mr-3 text-lg">💡</div>
                  <div>
                    <h4 className="font-semibold text-blue-900 dark:text-blue-100 mb-1">
                      Comment utiliser les catégories
                    </h4>
                    <p className="text-sm text-blue-800 dark:text-blue-200">
                      Ces catégories vous aident à organiser vos services par type d'intervention. 
                      Utilisez "Gérer les catégories" pour ajouter, modifier ou supprimer des catégories.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Paramètres */}
      {showParametresModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center space-x-3">
                <div className="h-10 w-10 bg-gradient-to-r from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
                  <span className="text-white text-lg">🔧</span>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                    Paramètres
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Configuration de l'application
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowParametresModal(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-2xl"
              >
                ✕
              </button>
            </div>

            <div className="space-y-6">
              {/* Section Thème */}
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3 flex items-center">
                  <span className="mr-2">💡</span>
                  Apparence
                </h3>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700 dark:text-gray-300">Mode {theme === 'dark' ? 'sombre' : 'clair'}</span>
                  <button
                    onClick={() => toggleTheme()}
                    className="px-3 py-1 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition text-sm"
                  >
                    {theme === 'dark' ? '💡 Clair' : '🌛 Sombre'}
                  </button>
                </div>
              </div>

              {/* Section Langue */}
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3 flex items-center">
                  <span className="mr-2">🌐</span>
                  Langue
                </h3>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    {language === 'fr' ? 'Français 🇫🇷' : 'English 🇬🇧'}
                  </span>
                  <button
                    onClick={() => {
                      const newLanguage = language === 'fr' ? 'en' : 'fr';
                      
                      // Protection contre ResizeObserver lors du changement de langue
                      document.body.style.transition = 'none';
                      document.documentElement.style.transition = 'none';
                      
                      requestAnimationFrame(() => {
                        changeLanguage(newLanguage);
                        
                        setTimeout(() => {
                          document.body.style.transition = '';
                          document.documentElement.style.transition = '';
                        }, 100);
                      });
                    }}
                    className="px-3 py-1 bg-green-500 text-white rounded-lg hover:bg-green-600 transition text-sm"
                  >
                    {language === 'fr' ? '🇬🇧 English' : '🇫🇷 Français'}
                  </button>
                </div>
              </div>

              {/* Section Application */}
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3 flex items-center">
                  <span className="mr-2">🏢</span>
                  Application
                </h3>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">Utilisateur</span>
                    <span className="text-gray-900 dark:text-white">{user?.nom || 'Utilisateur'}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">Rôle</span>
                    <span className="text-gray-900 dark:text-white">{user?.role || 'N/A'}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end mt-6">
              <button
                onClick={() => setShowParametresModal(false)}
                className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Navigation mobile bottom - FIXE EN BAS */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-800 border-t-2 border-blue-200 dark:border-blue-700 z-50 shadow-lg mobile-nav-phone-only">
        <div className="grid grid-cols-5 h-14 sm:h-16">
          {navigationItems.slice(0, 5).map((item) => {
            if (!canAccessSection(item)) return null;
            
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveSection(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex flex-col items-center justify-center transition-all duration-200 ${
                  activeSection === item.id
                    ? 'text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/30 border-t-2 border-blue-500'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50'
                }`}
              >
                {/* ICÔNE PLUS GROSSE SUR TÉLÉPHONE */}
                <span className="text-xl sm:text-lg">{item.icon}</span>
                
                {/* TEXTE VISIBLE SEULEMENT SUR TABLETTE+ */}
                <span className="hidden sm:block text-xs font-medium truncate px-1 mt-1">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Spacing pour éviter que le contenu soit caché par la navigation bottom */}
      <div className="lg:hidden h-16"></div>

      {/* Modal Équipement */}
      {showEquipementModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-3xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                {editingEquipement ? '✏️ Modifier l\'équipement' : '📦 Nouvel équipement'}
              </h2>
              <button
                onClick={() => {
                  setShowEquipementModal(false);
                  setEditingEquipement(null);
                  setEquipementForm({
                    nom: '',
                    description: '',
                    type_equipement: '',
                    marque: '',
                    modele: '',
                    numero_serie: '',
                    puissance: '',
                    capacite: '',
                    tension: '',
                    annee_fabrication: '',
                    date_installation: '',
                    localisation: '',
                    etat: 'neuf',
                    fournisseur: '',
                    prix_achat_usd: '',
                    garantie_mois: '',
                    notes: ''
                  });
                }}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-2xl"
              >
                ×
              </button>
            </div>

            <form onSubmit={async (e) => {
              e.preventDefault();
              try {
                if (editingEquipement) {
                  await apiCall('PUT', `/api/equipements/${editingEquipement.id}`, equipementForm);
                  showNotification('Équipement modifié avec succès', 'success');
                } else {
                  await apiCall('POST', '/api/equipements', equipementForm);
                  showNotification('Équipement créé avec succès', 'success');
                }
                
                const response = await apiCall('GET', '/api/equipements');
                setEquipements(response.data || []);
                
                setShowEquipementModal(false);
                setEditingEquipement(null);
                setEquipementForm({
                  nom: '',
                  description: '',
                  type_equipement: '',
                  marque: '',
                  modele: '',
                  numero_serie: '',
                  puissance: '',
                  capacite: '',
                  tension: '',
                  annee_fabrication: '',
                  date_installation: '',
                  localisation: '',
                  etat: 'neuf',
                  fournisseur: '',
                  prix_achat_usd: '',
                  garantie_mois: '',
                  notes: ''
                });
              } catch (error) {
                console.error('Erreur équipement:', error);
                showNotification('Erreur lors de la sauvegarde', 'error');
              }
            }} className="space-y-4">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Nom de l'équipement *
                  </label>
                  <input
                    type="text"
                    value={equipementForm.nom}
                    onChange={(e) => setEquipementForm({...equipementForm, nom: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Type d'équipement
                  </label>
                  <input
                    type="text"
                    value={equipementForm.type_equipement}
                    onChange={(e) => setEquipementForm({...equipementForm, type_equipement: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                    placeholder="Ex: Pompe, Moteur, Panneau"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Marque
                  </label>
                  <input
                    type="text"
                    value={equipementForm.marque}
                    onChange={(e) => setEquipementForm({...equipementForm, marque: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Modèle
                  </label>
                  <input
                    type="text"
                    value={equipementForm.modele}
                    onChange={(e) => setEquipementForm({...equipementForm, modele: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Numéro de série
                  </label>
                  <input
                    type="text"
                    value={equipementForm.numero_serie}
                    onChange={(e) => setEquipementForm({...equipementForm, numero_serie: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    État
                  </label>
                  <select
                    value={equipementForm.etat}
                    onChange={(e) => setEquipementForm({...equipementForm, etat: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="neuf">Neuf</option>
                    <option value="bon">Bon</option>
                    <option value="use">Usé</option>
                    <option value="defaillant">Défaillant</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Puissance
                  </label>
                  <input
                    type="text"
                    value={equipementForm.puissance}
                    onChange={(e) => setEquipementForm({...equipementForm, puissance: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                    placeholder="Ex: 5kW"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Capacité
                  </label>
                  <input
                    type="text"
                    value={equipementForm.capacite}
                    onChange={(e) => setEquipementForm({...equipementForm, capacite: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                    placeholder="Ex: 100L"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Tension
                  </label>
                  <input
                    type="text"
                    value={equipementForm.tension}
                    onChange={(e) => setEquipementForm({...equipementForm, tension: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                    placeholder="Ex: 220V"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Localisation
                  </label>
                  <input
                    type="text"
                    value={equipementForm.localisation}
                    onChange={(e) => setEquipementForm({...equipementForm, localisation: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Prix d'achat (USD)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={equipementForm.prix_achat_usd}
                    onChange={(e) => setEquipementForm({...equipementForm, prix_achat_usd: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Fournisseur
                  </label>
                  <input
                    type="text"
                    value={equipementForm.fournisseur}
                    onChange={(e) => setEquipementForm({...equipementForm, fournisseur: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Description
                </label>
                <textarea
                  value={equipementForm.description}
                  onChange={(e) => setEquipementForm({...equipementForm, description: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                  rows="2"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Notes
                </label>
                <textarea
                  value={equipementForm.notes}
                  onChange={(e) => setEquipementForm({...equipementForm, notes: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                  rows="2"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowEquipementModal(false);
                    setEditingEquipement(null);
                    setEquipementForm({
                      nom: '',
                      description: '',
                      type_equipement: '',
                      marque: '',
                      modele: '',
                      numero_serie: '',
                      puissance: '',
                      capacite: '',
                      tension: '',
                      annee_fabrication: '',
                      date_installation: '',
                      localisation: '',
                      etat: 'neuf',
                      fournisseur: '',
                      prix_achat_usd: '',
                      garantie_mois: '',
                      notes: ''
                    });
                  }}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 bg-gray-100 dark:bg-gray-700 rounded-lg transition"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-white border-2 border-gray-300 text-gray-800 rounded-lg hover:border-gray-400 hover:shadow-md transition font-medium"
                >
                  {editingEquipement ? '💾 Modifier' : '✨ Créer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal d'impression de facture */}
      {showPrintModal && printFacture && (
        <PrintableInvoice
          facture={printFacture}
          client={clients.find(c => c.id === printFacture.client_id)}
          services={services}
          onClose={() => {
            setShowPrintModal(false);
            setPrintFacture(null);
          }}
        />
      )}

      {/* Modal d'impression de fiche client */}
      {showPrintClientModal && printClient && (
        <PrintableClient
          client={printClient}
          onClose={() => {
            setShowPrintClientModal(false);
            setPrintClient(null);
          }}
        />
      )}

      {/* Modal d'impression de mission */}
      {showPrintMissionModal && printMission && (
        <PrintableMission
          mission={printMission}
          client={clients.find(c => c.id === printMission.client_id)}
          onClose={() => {
            setShowPrintMissionModal(false);
            setPrintMission(null);
          }}
        />
      )}

      {/* Modal d'impression d'outil */}
      {showPrintOutilModal && printOutil && (
        <PrintableOutil
          outil={printOutil}
          onClose={() => {
            setShowPrintOutilModal(false);
            setPrintOutil(null);
          }}
        />
      )}

      {/* Modal d'impression d'équipement */}
      {showPrintEquipementModal && printEquipement && (
        <PrintableEquipement
          equipement={printEquipement}
          onClose={() => {
            setShowPrintEquipementModal(false);
            setPrintEquipement(null);
          }}
        />
      )}
    </div>
  );
};

function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}

export default App;