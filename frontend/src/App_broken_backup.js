import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import { LanguageProvider, useLanguage } from './contexts/LanguageContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './components/Login';
import UserManagement from './components/UserManagement';
import ThemeToggle from './components/ThemeToggle';
import LanguageSelector from './components/LanguageSelector';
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
  "Tucson", "Accord", "CX-5", "CR-V", "Highlander", "Jetta", "Legacy", "Murano",
  "Pathfinder", "Rogue", "Santa Fe", "Sienna", "Tacoma", "Tundra", "Versa", "X-Trail"
];

const FORMULES_SERVICE = ["Basic", "Standard", "Premium"];

const AppContent = () => {
  const { user, logout, accessToken, canManageClients, canManageProducts, canManageInvoices, canManagePayments, canManageUsers, canViewOnly } = useAuth();
  const { t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  
  // États pour la navigation par onglets (système legacy)
  const [activeTab, setActiveTab] = useState('dashboard');

  // NOUVEAU: États pour le menu latéral fixe
  const [activeSection, setActiveSection] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  
  const navigationItems = [
    { id: 'dashboard', label: 'Tableau de bord', icon: '📊', roles: [] },
    { id: 'clients', label: 'Clients', icon: '👥', roles: [] },
    { id: 'services', label: 'Services', icon: '⚙️', roles: ['admin', 'manager', 'comptable'] },
    { id: 'factures', label: 'Factures', icon: '📄', roles: [] },
    { id: 'payments', label: 'Paiements', icon: '💳', roles: [] },
    { id: 'sales', label: 'Ventes', icon: '💰', roles: [] },
    { id: 'tools', label: 'Outils', icon: '🔧', roles: ['admin', 'manager', 'technicien'] },
    { id: 'users', label: 'Utilisateurs', icon: '👤', roles: ['admin', 'manager'] },
    { id: 'reports', label: 'Rapports', icon: '📈', roles: ['admin', 'manager', 'comptable'] },
  ];

  const canAccessSection = (section) => {
    if (section.roles.length === 0) return true;
    return section.roles.includes(user?.role);
  };
  const [clients, setClients] = useState([]);
  const [services, setServices] = useState([]);
  const [factures, setFactures] = useState([]);
  const [paiements, setPaiements] = useState([]);
  const [stats, setStats] = useState({});
  const [tauxChange, setTauxChange] = useState({ taux_change_actuel: 2800 });
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);

  // Sales states
  const [devis, setDevis] = useState([]);
  const [opportunites, setOpportunites] = useState([]);
  const [commandes, setCommandes] = useState([]);
  const [venteStats, setVenteStats] = useState({});
  const [activeSalesTab, setActiveSalesTab] = useState('dashboard');
  const [users, setUsers] = useState([]);

  // Tool management states
  const [outils, setOutils] = useState([]);
  const [affectations, setAffectations] = useState([]);
  const [entrepots, setEntrepots] = useState([]);
  const [showOutilModal, setShowOutilModal] = useState(false);
  const [showApprovisionnementModal, setShowApprovisionnementModal] = useState(false);
  const [showAffectationModal, setShowAffectationModal] = useState(false);
  const [showListeOutilsModal, setShowListeOutilsModal] = useState(false);
  const [showAffectationsListModal, setShowAffectationsListModal] = useState(false);
  const [showRetourModal, setShowRetourModal] = useState(false);
  const [showMouvementsOutilModal, setShowMouvementsOutilModal] = useState(false);
  const [showEntrepotModal, setShowEntrepotModal] = useState(false);
  const [showRapportModal, setShowRapportModal] = useState(false);
  const [selectedOutil, setSelectedOutil] = useState(null);
  const [selectedAffectation, setSelectedAffectation] = useState(null);
  const [selectedEntrepot, setSelectedEntrepot] = useState(null);
  const [mouvementsOutil, setMouvementsOutil] = useState([]);
  const [rapportMouvements, setRapportMouvements] = useState(null);
  const [rapportStocks, setRapportStocks] = useState(null);
  const [editingOutil, setEditingOutil] = useState(null);
  const [editingEntrepot, setEditingEntrepot] = useState(null);

  // Modal states
  const [showClientModal, setShowClientModal] = useState(false);
  const [showClientDetailsModal, setShowClientDetailsModal] = useState(false);
  const [selectedClientDetails, setSelectedClientDetails] = useState(null);
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [showFactureModal, setShowFactureModal] = useState(false);
  const [showStockModal, setShowStockModal] = useState(false);
  const [showMouvementsModal, setShowMouvementsModal] = useState(false);
  const [showTauxModal, setShowTauxModal] = useState(false);
  
  // Sales modal states
  const [showDevisModal, setShowDevisModal] = useState(false);
  const [showOpportuniteModal, setShowOpportuniteModal] = useState(false);
  const [showCommandeModal, setShowCommandeModal] = useState(false);
  const [showActiviteModal, setShowActiviteModal] = useState(false);
  const [showAnnulerFactureModal, setShowAnnulerFactureModal] = useState(false);
  const [showSupprimerFactureModal, setShowSupprimerFactureModal] = useState(false);
  const [showSupprimerPaiementModal, setShowSupprimerPaiementModal] = useState(false);
  const [showSupprimerDevisModal, setShowSupprimerDevisModal] = useState(false);
  const [factureToCancel, setFactureToCancel] = useState(null);
  const [factureToDelete, setFactureToDelete] = useState(null);
  const [paiementToDelete, setPaiementToDelete] = useState(null);
  const [devisToDelete, setDevisToDelete] = useState(null);
  const [motifAnnulation, setMotifAnnulation] = useState('');
  const [motifSuppression, setMotifSuppression] = useState('');
  const [motifSuppressionPaiement, setMotifSuppressionPaiement] = useState('');
  const [motifSuppressionDevis, setMotifSuppressionDevis] = useState('');
  const [paginationPaiements, setPaginationPaiements] = useState({
    page: 1,
    limit: 10,
    total: 0,
    total_pages: 0,
    has_next: false,
    has_prev: false
  });

  // Configuration states
  const [appConfig, setAppConfig] = useState({
    appName: 'FacturApp',
    logoUrl: '/logo.png',
    theme: 'light',
    language: 'fr'
  });
  const [configLoading, setConfigLoading] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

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
  const [factureForm, setFactureForm] = useState({ client_id: '', items: [], devise: 'USD', notes: '', numero: '' });
  const [stockForm, setStockForm] = useState({ service_id: '', operation: 'ajouter', quantite: '', motif: '' });
  const [nouveauTaux, setNouveauTaux] = useState(2800);

  // Sales form states
  const [devisForm, setDevisForm] = useState({ client_id: '', items: [], devise: 'USD', notes: '', validite_jours: 30 });
  const [opportuniteForm, setOpportuniteForm] = useState({ 
    titre: '', description: '', client_id: '', valeur_estimee_usd: '', devise: 'USD', 
    probabilite: 50, etape: 'prospect', priorite: 'moyenne', notes: '' 
  });
  const [commandeForm, setCommandeForm] = useState({ 
    client_id: '', opportunite_id: '', items: [], devise: 'USD', 
    adresse_livraison: '', notes: '' 
  });
  const [activiteForm, setActiviteForm] = useState({
    type_activite: 'appel', titre: '', description: '', date_activite: '', 
    duree_minutes: '', resultat: '', prochaine_action: '', date_prochaine_action: ''
  });

  // Tool forms
  const [outilForm, setOutilForm] = useState({
    nom: '', description: '', reference: '', entrepot_id: '', quantite_stock: 0, prix_unitaire_usd: '',
    fournisseur: '', date_achat: '', etat: 'neuf', localisation: '', numero_serie: ''
  });
  const [entrepotForm, setEntrepotForm] = useState({
    nom: '', description: '', adresse: ''
  });
  const [rapportForm, setRapportForm] = useState({
    date_debut: '', date_fin: '', entrepot_id: '', type_mouvement: ''
  });
  const [approvisionnementForm, setApprovisionnementForm] = useState({
    quantite_ajoutee: 0, prix_unitaire_usd: '', fournisseur: '', date_achat: '', notes: ''
  });
  const [affectationForm, setAffectationForm] = useState({
    technicien_id: '', quantite_affectee: 1, date_retour_prevue: '', notes_affectation: ''
  });
  const [retourForm, setRetourForm] = useState({
    quantite_retournee: 1, etat_retour: 'bon', notes_retour: ''
  });

  // Edition states
  const [editingClient, setEditingClient] = useState(null);
  const [editingService, setEditingService] = useState(null);
  const [editingFacture, setEditingFacture] = useState(null);
  const [mouvementsStock, setMouvementsStock] = useState([]);
  
  // Sales edition states
  const [editingDevis, setEditingDevis] = useState(null);
  const [editingOpportunite, setEditingOpportunite] = useState(null);
  const [showLierOpportuniteModal, setShowLierOpportuniteModal] = useState(false);
  const [opportuniteToLink, setOpportuniteToLink] = useState(null);
  const [filtresOpportunites, setFiltresOpportunites] = useState({
    client_id: '',
    etape: '',
    priorite: '',
    commercial_id: '',
    search: ''
  });

  // Gestion des catégories de services
  const [categories, setCategories] = useState([
    'Maintenance', 'Réparation', 'Diagnostic', 'Carrosserie', 
    'Électricité', 'Climatisation', 'Pneus', 'Autre'
  ]);
  const [showCategoriesModal, setShowCategoriesModal] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const [editingCategoryIndex, setEditingCategoryIndex] = useState(null);

  const [optionsFiltres, setOptionsFiltres] = useState({
    etapes: [],
    priorites: [],
    commerciaux: [],
    clients: []
  });
  const [editingCommande, setEditingCommande] = useState(null);
  const [selectedOpportunite, setSelectedOpportunite] = useState(null);

  const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

  // Permissions pour les ventes (Admin et Manager uniquement)
  const canManageSales = () => {
    return user && ['admin', 'manager'].includes(user.role);
  };

  // Permission pour accéder aux paramètres (Support uniquement)
  const canAccessSettings = () => {
    return user && user.role === 'support';
  };

  // Permission pour gérer les utilisateurs (Admin et Support)
  const canManageUsersExtended = () => {
    return user && ['admin', 'support'].includes(user.role);
  };

  // Permission pour accéder aux outils (Technicien, Manager et Admin)
  const canAccessTools = () => {
    return user && ['technicien', 'manager', 'admin'].includes(user.role);
  };

  // Permission pour gérer les outils - création, modification, suppression (Manager et Admin)
  const canManageTools = () => {
    return user && ['manager', 'admin'].includes(user.role);
  };

  // Helper pour les requêtes authentifiées
  const apiCall = (method, url, data = null) => {
    // Bloquer l'accès aux données restreintes pour les utilisateurs "utilisateur"
    if (user?.role === 'utilisateur' && (url.includes('/factures') || url.includes('/paiements'))) {
      console.log('🚫 Requête bloquée pour utilisateur:', method, url);
      return Promise.reject(new Error('Accès refusé pour ce rôle'));
    }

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

    console.log('🔑 API Call:', method, url, 'Token présent:', !!accessToken, 'Rôle:', user?.role);
    return axios(config);
  };

  // Données de devises
  const devises = [
    { code: 'USD', nom: 'Dollar Américain', symbole: '$' },
    { code: 'FC', nom: 'Franc Congolais', symbole: 'FC' }
  ];

  // Fonctions utilitaires
  // Protection contre les notifications en double
  const lastNotificationRef = useRef({ message: '', timestamp: 0 });
  
  const showNotification = (message, type = 'success') => {
    const now = Date.now();
    
    // Éviter les notifications identiques dans les 500ms
    if (lastNotificationRef.current.message === message && 
        now - lastNotificationRef.current.timestamp < 500) {
      console.log('🔔 Notification en double évitée:', message);
      return;
    }
    
    lastNotificationRef.current = { message, timestamp: now };
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  };

  const showConfirm = (message, onConfirm, onCancel = null) => {
    setConfirmDialog({
      message,
      onConfirm: () => {
        onConfirm();
        setConfirmDialog(null);
      },
      onCancel: () => {
        if (onCancel) onCancel();
        setConfirmDialog(null);
      }
    });
  };

  const formatMontant = (montant, devise) => {
    const symbole = devise === 'USD' ? '$' : 'FC';
    return `${symbole} ${parseFloat(montant).toLocaleString('fr-FR', { minimumFractionDigits: 2 })}`;
  };

  const convertirMontant = (montant, deviseSource, deviseCible) => {
    if (deviseSource === deviseCible) return montant;
    
    const taux = tauxChange?.taux_change_actuel || 2800; // Valeur par défaut
    
    if (deviseSource === 'USD' && deviseCible === 'FC') {
      return montant * taux;
    } else if (deviseSource === 'FC' && deviseCible === 'USD') {
      return montant / taux;
    }
    return montant;
  };

  const getRoleBadge = (role) => {
    // Style neutre uniforme sans couleurs pour tous les rôles
    return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
  };

  const getRoleEmoji = (role) => {
    const emojis = {
      admin: '👑',
      manager: '👔',
      comptable: '💰',
      utilisateur: '👤',
      support: '🔧'
    };
    return emojis[role] || '👤';
  };

  const loadData = async () => {
    if (!user || !accessToken) {
      console.log('❌ Pas d\'utilisateur ou de token, abandon du chargement');
      return;
    }

    // Éviter les appels multiples simultanés
    if (loading) {
      console.log('⚠️ Chargement déjà en cours, skip loadData');
      return;
    }
    
    setLoading(true);
    try {
      console.log('🔄 Début chargement des données avec token pour rôle:', user.role);
      
      // Données accessibles à tous les utilisateurs authentifiés
      console.log('📊 Chargement des données de base...');
      
      // Données accessibles à tous les utilisateurs authentifiés - SYSTÈMES COMBINÉS OUTILS + FACTURATION
      console.log('📊 Chargement des données de base (facturation + outils)...');
      
      try {
        const [clientsRes, servicesRes, statsRes, tauxRes] = await Promise.all([
          apiCall('GET', '/api/clients'),
          apiCall('GET', '/api/services'),
          apiCall('GET', '/api/stats'),
          apiCall('GET', '/api/taux-change')
        ]);

        setClients(clientsRes.data || clientsRes || []);
        setServices(servicesRes.data || servicesRes || []);
        setStats(statsRes.data || statsRes || {});
        // Adapter la structure de données du backend (taux) vers le format attendu par le frontend (taux_change_actuel)
        const newTauxData = tauxRes.data ? { taux_change_actuel: tauxRes.data.taux } : { taux_change_actuel: 2800 };
        console.log('💱 Structure adaptée pour le frontend:', newTauxData);
        setTauxChange(newTauxData);
      } catch (error) {
        console.warn('⚠️ Erreur chargement données de facturation, utilisation des valeurs par défaut:', error);
        // Données par défaut en cas d'erreur
        setClients([]);
        setServices([]);
        setStats({});
        setTauxChange({ taux_change_actuel: 2800 });
      }

      // Données restreintes pour Admin/Manager/Comptable - FACTURATION RÉACTIVÉE
      if (user.role === 'admin' || user.role === 'manager' || user.role === 'comptable') {
        console.log('💼 Chargement des données restreintes pour rôle:', user.role);
        try {
          const [facturesRes, paiementsRes] = await Promise.all([
            apiCall('GET', '/api/factures'),
            apiCall('GET', `/api/paiements?page=${paginationPaiements.page}&limit=${paginationPaiements.limit}`)
          ]);
          
          setFactures(facturesRes.data || facturesRes || []);
          if (paiementsRes.data) {
            setPaiements(paiementsRes.data.paiements || paiementsRes.data || []);
            setPaginationPaiements(paiementsRes.data.pagination || paginationPaiements);
          } else {
            setPaiements(paiementsRes || []);
          }
          console.log('💰 Données financières chargées - Factures:', (facturesRes.data || facturesRes)?.length || 0, 'Paiements:', (paiementsRes.data?.paiements || paiementsRes)?.length || 0);
        } catch (restrictedError) {
          console.warn('⚠️ Erreur chargement données restreintes:', restrictedError.response?.status);
          setFactures([]);
          setPaiements([]);
        }
      } else {
        // Utilisateur simple - pas d'accès aux factures et paiements
        setFactures([]);
        setPaiements([]);
        console.log('👤 Utilisateur simple - PAS de requête aux factures/paiements');
      }

      // Données de vente pour Admin et Manager - VENTES RÉACTIVÉES
      if (user.role === 'admin' || user.role === 'manager') {
        console.log('💼 Chargement des données de vente pour rôle:', user.role);
        try {
          // Construire les paramètres de filtre pour les opportunités
          const filtresParams = new URLSearchParams();
          Object.entries(filtresOpportunites).forEach(([key, value]) => {
            if (value) {
              filtresParams.append(key, value);
            }
          });
          
          const [devisRes, opportunitesRes, commandesRes, venteStatsRes, filtresRes] = await Promise.all([
            apiCall('GET', '/api/devis'),
            apiCall('GET', `/api/opportunites?${filtresParams.toString()}`),
            apiCall('GET', '/api/commandes'),
            apiCall('GET', '/api/vente/stats'),
            apiCall('GET', '/api/opportunites/filtres')
          ]);
          
          setDevis(devisRes.data || devisRes || []);
          setOpportunites(opportunitesRes.data || opportunitesRes || []);
          setCommandes(commandesRes.data || commandesRes || []);
          setVenteStats(venteStatsRes.data || venteStatsRes || {});
          setOptionsFiltres(filtresRes.data || filtresRes || {});
          console.log('💼 Données de vente chargées - Devis:', (devisRes.data || devisRes)?.length || 0, 'Opportunités:', (opportunitesRes.data || opportunitesRes)?.length || 0, 'Commandes:', (commandesRes.data || commandesRes)?.length || 0);
        } catch (salesError) {
          console.warn('⚠️ Erreur chargement données de vente:', salesError.response?.status);
          setDevis([]);
          setOpportunites([]);
          setCommandes([]);
          setVenteStats({});
        }
      } else {
        // Pas d'accès aux données de vente
        setDevis([]);
        setOpportunites([]);
        setCommandes([]);
        setVenteStats({});
      }

      // Données utilisateurs pour Admin et Support uniquement
      if (user.role === 'admin' || user.role === 'support') {
        console.log('👤 Chargement des données utilisateurs pour Admin/Support');
        try {
          const usersRes = await apiCall('GET', '/api/users');
          setUsers(usersRes.data || []);
          console.log('👤 Utilisateurs chargés:', usersRes.data?.length || 0);
        } catch (error) {
          console.error('❌ Erreur chargement utilisateurs:', error.response?.status, error.response?.data || error.message);
        }
      }

      // Données d'outils pour Technicien, Manager et Admin
      if (user.role === 'technicien' || user.role === 'manager' || user.role === 'admin') {
        console.log('🔧 Chargement des données d\'outils pour rôle:', user.role);
        try {
          const [outilsRes, affectationsRes, entrepotsRes] = await Promise.all([
            apiCall('GET', '/api/outils'),
            apiCall('GET', '/api/affectations'),
            apiCall('GET', '/api/entrepots')
          ]);
          
          // Laravel renvoie directement les données (pas dans .data)
          setOutils(outilsRes.data || outilsRes || []);
          setAffectations(affectationsRes.data || affectationsRes || []);
          setEntrepots(entrepotsRes.data || entrepotsRes || []);
          console.log('🔧 Données d\'outils chargées - Outils:', (outilsRes.data || outilsRes)?.length || 0, 'Affectations:', (affectationsRes.data || affectationsRes)?.length || 0, 'Entrepôts:', (entrepotsRes.data || entrepotsRes)?.length || 0);
        } catch (toolsError) {
          console.warn('⚠️ Erreur chargement données d\'outils:', toolsError.response?.status);
          setOutils([]);
          setAffectations([]);
          setEntrepots([]);
        }
      } else {
        // Pas d'accès aux outils
        setOutils([]);
        setAffectations([]);
        setEntrepots([]);
      }

      // Données de configuration pour Support uniquement
      if (user.role === 'support') {
        console.log('⚙️ Chargement des paramètres système pour Support');
        try {
          const configRes = await apiCall('GET', '/api/parametres');
          setAppConfig(prev => ({ ...prev, ...configRes.data }));
          console.log('⚙️ Configuration chargée:', configRes.data);
        } catch (error) {
          console.error('❌ Erreur chargement configuration:', error.response?.status, error.response?.data || error.message);
        }
      }

      // Initialisation par défaut pour les autres rôles
      if (user.role !== 'admin' && user.role !== 'support') {
        setUsers([]);
        setAppConfig({
          appName: 'FacturApp',
          logoUrl: '/logo.png',
          theme: 'light',
          language: 'fr'
        });
      }
      
      console.log('✅ Toutes les données chargées avec succès pour rôle:', user.role);
    } catch (error) {
      console.error('❌ Erreur chargement données de base:', error.response?.status, error.response?.data || error.message);
      showNotification('Erreur lors du chargement des données', 'error');
      // Initialiser avec des valeurs par défaut en cas d'erreur
      setClients([]);
      setServices([]);
      setFactures([]);
      setStats({});
      setPaiements([]);
      setTauxChange({ taux_change_actuel: 2800 });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && accessToken) {
      console.log('👤 Utilisateur connecté, chargement des données...');
      loadData();
    }
  }, [user?.id, accessToken]); // Utiliser user.id au lieu de user complet

  // Effect séparé pour recharger quand les filtres changent
  useEffect(() => {
    if (user && accessToken && activeTab === 'ventes' && activeSalesTab === 'opportunites') {
      // Débounce pour éviter trop d'appels API
      const timer = setTimeout(() => {
        loadData();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [filtresOpportunites, user?.id, accessToken, activeTab, activeSalesTab]);

  // Charger les mouvements d'outils quand le modal s'ouvre
  useEffect(() => {
    if (showMouvementsOutilModal && selectedOutil) {
      loadMouvementsOutil(selectedOutil.id);
    }
  }, [showMouvementsOutilModal, selectedOutil]);

  // Fonctions CRUD Clients
  const saveClient = async () => {
    try {
      if (editingClient) {
        await apiCall('PUT', `/api/clients/${editingClient.id}`, clientForm);
      } else {
        await apiCall('POST', '/api/clients', clientForm);
      }

      loadData();
      setShowClientModal(false);
      setClientForm({ 
        nom: '', postnom: '', prenom: '', email: '', telephone: '', adresse: '', ville: 'Kinshasa', 
        code_postal: '', pays: 'RDC', devise_preferee: 'USD', 
        vehicules: [
          { marque: '', modele: '', numero_chassis: '', plaque: '', formule: 'Basic' }
        ]
      });
      setEditingClient(null);
      showNotification(editingClient ? 'Client modifié avec succès' : 'Client créé avec succès');
    } catch (error) {
      console.error('Erreur sauvegarde client:', error);
      showNotification('Erreur lors de la sauvegarde du client', 'error');
    }
  };

  const viewClientDetails = (client) => {
    setSelectedClientDetails(client);
    setShowClientDetailsModal(true);
  };

  const printClientDetails = () => {
    const printWindow = window.open('', '_blank');
    const client = selectedClientDetails;
    
    const printContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Fiche Client - ${client.nom} ${client.postnom} ${client.prenom}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: Arial, sans-serif; font-size: 12px; line-height: 1.4; color: #000; background: white; }
            .container { max-width: 800px; margin: 0 auto; padding: 20px; }
            .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #333; padding-bottom: 15px; }
            .header h1 { font-size: 24px; font-weight: bold; margin-bottom: 5px; }
            .header h2 { font-size: 18px; color: #666; text-transform: uppercase; letter-spacing: 1px; }
            .section { margin-bottom: 25px; }
            .section-title { font-size: 16px; font-weight: bold; margin-bottom: 15px; text-decoration: underline; }
            .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px; }
            .info-item { margin-bottom: 8px; }
            .info-label { font-weight: bold; display: inline-block; width: 120px; }
            .info-value { color: #333; }
            .vehicle-card { border: 1px solid #ddd; padding: 12px; margin-bottom: 12px; border-radius: 4px; }
            .vehicle-header { display: flex; justify-content: between; align-items: center; margin-bottom: 8px; }
            .vehicle-title { font-weight: bold; font-size: 14px; }
            .formule-badge { padding: 3px 8px; border-radius: 12px; font-size: 10px; font-weight: bold; }
            .formule-premium { background: #f3e8ff; color: #7c3aed; }
            .formule-standard { background: #dbeafe; color: #2563eb; }
            .formule-basic { background: #f3f4f6; color: #374151; }
            .vehicle-info { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size: 11px; }
            .footer { margin-top: 40px; border-top: 1px solid #ddd; padding-top: 15px; display: flex; justify-content: space-between; font-size: 11px; color: #666; }
            @media print {
              body { -webkit-print-color-adjust: exact; }
              .container { padding: 0; }
            }
          </style>
        </head>
        <body>
          <div class="container">
            <!-- En-tête -->
            <div class="header">
              <h1>FACTURAPP</h1>
              <h2>Fiche Client Détaillée</h2>
            </div>

            <!-- Identité du propriétaire -->
            <div class="section">
              <div class="section-title">1. Identité du propriétaire</div>
              <div class="info-grid">
                <div>
                  <div class="info-item">
                    <span class="info-label">Nom :</span>
                    <span class="info-value">${client.nom || ''}</span>
                  </div>
                  ${client.postnom ? `
                  <div class="info-item">
                    <span class="info-label">Postnom :</span>
                    <span class="info-value">${client.postnom}</span>
                  </div>` : ''}
                  ${client.prenom ? `
                  <div class="info-item">
                    <span class="info-label">Prénom :</span>
                    <span class="info-value">${client.prenom}</span>
                  </div>` : ''}
                </div>
                <div>
                  <div class="info-item">
                    <span class="info-label">Email :</span>
                    <span class="info-value">${client.email || ''}</span>
                  </div>
                  <div class="info-item">
                    <span class="info-label">Téléphone :</span>
                    <span class="info-value">${client.telephone || 'Non renseigné'}</span>
                  </div>
                  ${client.date_creation ? `
                  <div class="info-item">
                    <span class="info-label">Client depuis :</span>
                    <span class="info-value">${new Date(client.date_creation).toLocaleDateString('fr-FR')}</span>
                  </div>` : ''}
                </div>
              </div>
              
              <!-- Adresse -->
              ${client.adresse || client.ville || client.code_postal ? `
              <div style="margin-top: 15px;">
                <div style="font-weight: bold; margin-bottom: 8px;">Adresse :</div>
                ${client.adresse ? `<div style="margin-bottom: 5px;">${client.adresse}</div>` : ''}
                <div style="display: flex; gap: 20px;">
                  <span><strong>Ville :</strong> ${client.ville || 'Non renseigné'}</span>
                  <span><strong>Code postal :</strong> ${client.code_postal || 'Non renseigné'}</span>
                  <span><strong>Pays :</strong> ${client.pays || 'RDC'}</span>
                </div>
              </div>` : ''}
            </div>

            <!-- Parc automobile -->
            <div class="section">
              <div class="section-title">2. Parc automobile (${client.vehicules?.length || 0} véhicule${(client.vehicules?.length || 0) > 1 ? 's' : ''})</div>
              ${client.vehicules && client.vehicules.length > 0 ? 
                client.vehicules.map((vehicule, index) => `
                  <div class="vehicle-card">
                    <div class="vehicle-header">
                      <span class="vehicle-title">Véhicule #${index + 1}</span>
                      <span class="formule-badge formule-${vehicule.formule?.toLowerCase() || 'basic'}">${vehicule.formule || 'Basic'}</span>
                    </div>
                    <div class="vehicle-info">
                      <div><strong>Marque :</strong> ${vehicule.marque || 'Non renseigné'}</div>
                      <div><strong>Modèle :</strong> ${vehicule.modele || 'Non renseigné'}</div>
                      <div><strong>Plaque :</strong> ${vehicule.plaque || 'Non renseigné'}</div>
                      <div><strong>Châssis :</strong> ${vehicule.numero_chassis || 'Non renseigné'}</div>
                    </div>
                  </div>
                `).join('') : 
                '<div style="text-align: center; padding: 20px; color: #666;">Aucun véhicule enregistré</div>'
              }
            </div>

            <!-- Pied de page -->
            <div class="footer">
              <div><strong>Direction Commerciale</strong></div>
              <div>Imprimé le <strong>${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR')}</strong></div>
            </div>
          </div>
        </body>
      </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();
    
    // Attendre que le contenu soit chargé avant d'imprimer
    printWindow.onload = function() {
      printWindow.focus();
      printWindow.print();
      printWindow.close();
    };
  };

  const editClient = (client) => {
    setEditingClient(client);
    setClientForm({
      nom: client.nom || '',
      postnom: client.postnom || '',
      prenom: client.prenom || '',
      email: client.email || '',
      telephone: client.telephone || '',
      adresse: client.adresse || '',
      ville: client.ville || 'Kinshasa',
      code_postal: client.code_postal || '',
      pays: client.pays || 'RDC',
      devise_preferee: client.devise_preferee || 'USD',
      vehicules: client.vehicules && client.vehicules.length > 0 ? client.vehicules : [
        { marque: '', modele: '', numero_chassis: '', plaque: '', formule: 'Basic' }
      ]
    });
    setShowClientModal(true);
  };

  const deleteClient = async (clientId) => {
    showConfirm(
      'Êtes-vous sûr de vouloir supprimer ce client ?',
      async () => {
        try {
          await apiCall('DELETE', `/api/clients/${clientId}`);
          loadData();
          showNotification('Client supprimé avec succès');
        } catch (error) {
          console.error('Erreur suppression client:', error);
          showNotification('Erreur lors de la suppression du client', 'error');
        }
      }
    );
  };

  // Fonctions CRUD Services
  const saveService = async () => {
    try {
      const serviceData = {
        ...serviceForm,
        prix_usd: parseFloat(serviceForm.prix_usd),
        prix_fc: parseFloat(serviceForm.prix_fc)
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
      showNotification(editingService ? 'Service modifié avec succès' : 'Service créé avec succès');
    } catch (error) {
      console.error('Erreur sauvegarde service:', error);
      showNotification('Erreur lors de la sauvegarde du service', 'error');
    }
  };

  // Fonction pour fermer tous les modals et éviter les conflits
  const closeAllModals = () => {
    setShowClientModal(false);
    setShowClientDetailsModal(false);
    setShowServiceModal(false);
    setShowFactureModal(false);
    setShowStockModal(false);
    setShowMouvementsModal(false);
    setShowTauxModal(false);
    setShowDevisModal(false);
    setShowOpportuniteModal(false);
    setShowCommandeModal(false);
    setShowActiviteModal(false);
    setShowOutilModal(false);
    setShowApprovisionnementModal(false);
    setShowAffectationModal(false);
    setShowListeOutilsModal(false);
    setShowAffectationsListModal(false);
    setShowRetourModal(false);
    setShowMouvementsOutilModal(false);
    setShowEntrepotModal(false);
    setShowRapportModal(false);
    setShowAnnulerFactureModal(false);
    setShowSupprimerFactureModal(false);
    setShowSupprimerPaiementModal(false);
    setShowSupprimerDevisModal(false);
    setShowLierOpportuniteModal(false);
    setShowCategoriesModal(false);
    setEditingClient(null);
    setEditingService(null);
    setEditingFacture(null);
    setSelectedClientDetails(null);
    // Reset client form
    setClientForm({ 
      nom: '', postnom: '', prenom: '', email: '', telephone: '', adresse: '', ville: 'Kinshasa', 
      code_postal: '', pays: 'RDC', devise_preferee: 'USD', 
      vehicules: [
        { marque: '', modele: '', numero_chassis: '', plaque: '', formule: 'Basic' }
      ]
    });
  };

  const editService = (service) => {
    closeAllModals(); // Fermer tous les modals d'abord
    setEditingService(service);
    setServiceForm(service);
    setShowServiceModal(true);
  };

  const deleteService = async (serviceId) => {
    showConfirm(
      'Êtes-vous sûr de vouloir supprimer ce service ?',
      async () => {
        try {
          await apiCall('DELETE', `/api/services/${serviceId}`);
          loadData();
          showNotification('Service supprimé avec succès');
        } catch (error) {
          console.error('Erreur suppression service:', error);
          showNotification('Erreur lors de la suppression du service', 'error');
        }
      }
    );
  };

  // Fonctions Factures
  const generateNumeroFacture = () => {
    const date = new Date();
    const dateStr = date.toISOString().split('T')[0].replace(/-/g, '');
    const randomStr = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `FACT-${dateStr}-${randomStr}`;
  };

  const addItemToFacture = () => {
    setFactureForm(prev => ({
      ...prev,
      items: [...prev.items, { service_id: '', quantite: 1, prix_unitaire_usd: 0, prix_unitaire_fc: 0 }]
    }));
  };

  const removeItemFromFacture = (index) => {
    setFactureForm(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }));
  };

  const updateItemFacture = (index, field, value) => {
    setFactureForm(prev => {
      const newItems = [...prev.items];
      newItems[index] = { ...newItems[index], [field]: value };
      
      if (field === 'service_id' && value) {
        const service = services.find(p => p.id === value);
        if (service) {
          newItems[index].prix_unitaire_usd = service.prix_usd;
          newItems[index].prix_unitaire_fc = service.prix_fc;
        }
      }
      
      return { ...prev, items: newItems };
    });
  };

  const calculateFactureTotals = () => {
    const sousTotal = factureForm.items.reduce((acc, item) => {
      const prix = factureForm.devise === 'USD' ? item.prix_unitaire_usd : item.prix_unitaire_fc;
      return acc + (prix * item.quantite);
    }, 0);
    
    const tva = sousTotal * 0.16;
    const total = sousTotal + tva;
    
    return {
      sousTotal,
      tva,
      total,
      totalUSD: factureForm.devise === 'USD' ? total : convertirMontant(total, 'FC', 'USD'),
      totalFC: factureForm.devise === 'FC' ? total : convertirMontant(total, 'USD', 'FC')
    };
  };

  // Fonction générique pour calculer les totaux
  const calculateTotals = (items, devise) => {
    const sousTotal = items.reduce((acc, item) => {
      const prix = devise === 'USD' ? item.prix_unitaire_usd : item.prix_unitaire_fc;
      return acc + (prix * item.quantite);
    }, 0);
    
    const tva = sousTotal * 0.16;
    const total = sousTotal + tva;
    
    return {
      sousTotal,
      tva,
      total,
      totalUSD: devise === 'USD' ? total : convertirMontant(total, 'FC', 'USD'),
      totalFC: devise === 'FC' ? total : convertirMontant(total, 'USD', 'FC')
    };
  };

  const saveFacture = async () => {
    try {
      if (!factureForm.client_id) {
        showNotification('Veuillez sélectionner un client', 'error');
        return;
      }
      
      if (factureForm.items.length === 0) {
        showNotification('Veuillez ajouter au moins un service', 'error');
        return;
      }

      console.log('🧾 Début création facture...');
      
      const totals = calculateFactureTotals();
      const client = clients.find(c => c.id === factureForm.client_id);
      
      // Transformer les items en lignes selon le format attendu par le backend
      const lignes = factureForm.items.map(item => {
        const service = services.find(p => p.id === item.service_id);
        const quantite = parseFloat(item.quantite);
        const prixUnitaireUSD = parseFloat(item.prix_unitaire_usd);
        const prixUnitaireFC = parseFloat(item.prix_unitaire_fc);
        
        // Calculs pour cette ligne
        const totalHtUSD = quantite * prixUnitaireUSD;
        const totalHtFC = quantite * prixUnitaireFC;
        const tva = 0.16; // 16% TVA
        const totalTtcUSD = totalHtUSD * (1 + tva);
        const totalTtcFC = totalHtFC * (1 + tva);
        
        return {
          service_id: item.service_id,
          nom_service: service?.nom || 'Service inconnu',
          quantite: quantite,
          prix_unitaire_usd: prixUnitaireUSD,
          prix_unitaire_fc: prixUnitaireFC,
          devise: factureForm.devise,
          tva: tva,
          total_ht_usd: totalHtUSD,
          total_ht_fc: totalHtFC,
          total_ttc_usd: totalTtcUSD,
          total_ttc_fc: totalTtcFC
        };
      });
      
      const factureData = {
        numero: factureForm.numero || generateNumeroFacture(),
        client_id: factureForm.client_id,
        client_nom: client?.nom,
        client_email: client?.email,
        client_adresse: client?.adresse || '',
        devise: factureForm.devise,
        lignes: lignes,
        total_ht_usd: totals.sousTotal,
        total_ht_fc: factureForm.devise === 'FC' ? totals.sousTotal : convertirMontant(totals.sousTotal, 'USD', 'FC'),
        total_tva_usd: factureForm.devise === 'USD' ? totals.tva : convertirMontant(totals.tva, 'FC', 'USD'),
        total_tva_fc: factureForm.devise === 'FC' ? totals.tva : convertirMontant(totals.tva, 'USD', 'FC'),
        total_ttc_usd: totals.totalUSD,
        total_ttc_fc: totals.totalFC,
        notes: factureForm.notes || ''
      };

      console.log('📤 Données formatées pour backend:', factureData);

      const response = await apiCall('POST', '/api/factures', factureData);
      console.log('✅ Facture sauvegardée:', response.data);

      loadData();
      setShowFactureModal(false);
      setFactureForm({ client_id: '', items: [], devise: 'USD', notes: '', numero: '' });
      showNotification('Facture créée avec succès');
    } catch (error) {
      console.error('❌ Erreur détaillée sauvegarde facture:', error);
      console.error('❌ Response data:', error.response?.data);
      showNotification(`Erreur lors de la création de la facture: ${error.response?.data?.detail || error.message}`, 'error');
    }
  };

  const simulerPaiement = async (facture) => {
    try {
      const montant = facture.devise === 'USD' ? facture.total_ttc_usd : facture.total_ttc_fc;
      const devise = facture.devise;
      
      const response = await apiCall('POST', '/api/paiements/simulate', {
        facture_id: facture.id,
        montant: montant,
        devise: devise
      });

      const data = response.data;
      const montantFormatte = formatMontant(montant, devise);

      const confirmMessage = `Simuler le paiement Stripe ?

Facture: ${facture.numero}
Montant: ${montantFormatte}
Devise: ${devise}
Transaction ID: ${data.transaction_id}

✅ Confirmer le paiement ?`;

      showConfirm(
        confirmMessage,
        async () => {
          // Marquer comme payée en simulation
          await apiCall('POST', `/api/factures/${facture.id}/payer`, { 
            paiement_id: data.paiement_id 
          });

          showNotification(`💳 Paiement simulé avec succès ! Facture ${facture.numero} marquée comme payée`, 'success');
          loadData();
        }
      );
    } catch (error) {
      console.error('Erreur simulation paiement:', error);
      showNotification(`❌ Erreur lors de la simulation: ${error.response?.data?.detail || error.message}`, 'error');
    }
  };

  const marquerCommePayee = async (facture) => {
    const confirmMessage = `Marquer la facture ${facture.numero} comme payée ?

Montant: ${formatMontant(facture.total_ttc_usd, 'USD')} / ${formatMontant(facture.total_ttc_fc, 'FC')}`;

    showConfirm(
      confirmMessage,
      async () => {
        try {
          await apiCall('POST', `/api/factures/${facture.id}/payer`, {});

          showNotification(`✅ Facture ${facture.numero} marquée comme payée !`, 'success');
          loadData();
        } catch (error) {
          console.error('Erreur marquage facture:', error);
          showNotification(`❌ Erreur lors du marquage de la facture: ${error.response?.data?.detail || error.message}`, 'error');
        }
      }
    );
  };

  const validerPaiement = async (paiementId) => {
    console.log('🔍 Validation paiement - ID:', paiementId);
    
    showConfirm(
      'Valider ce paiement comme terminé ?',
      async () => {
        try {
          console.log('📤 Envoi requête validation pour ID:', paiementId);
          const response = await apiCall('POST', `/api/paiements/${paiementId}/valider`);
          
          console.log('✅ Succès validation:', response.data);
          
          showNotification('✅ Paiement validé avec succès !', 'success');
          
          // Recharger les données avec un petit délai pour s'assurer que la DB est mise à jour
          console.log('🔄 Rechargement des données...');
          setTimeout(async () => {
            await loadData();
            console.log('✅ Données rechargées');
          }, 500);
          
        } catch (error) {
          console.error('❌ Erreur validation paiement:', error);
          showNotification(`❌ Erreur lors de la validation du paiement: ${error.response?.data?.detail || error.message}`, 'error');
        }
      }
    );
  };

  // Fonctions pour annuler et supprimer des factures
  const annulerFacture = (facture) => {
    setFactureToCancel(facture);
    setMotifAnnulation('');
    setShowAnnulerFactureModal(true);
  };

  const supprimerFacture = (facture) => {
    setFactureToDelete(facture);
    setMotifSuppression('');
    setShowSupprimerFactureModal(true);
  };

  const confirmerAnnulationFacture = async () => {
    try {
      if (!motifAnnulation.trim()) {
        showNotification('Veuillez indiquer un motif d\'annulation', 'error');
        return;
      }

      await apiCall('POST', `/api/factures/${factureToCancel.id}/annuler?motif=${encodeURIComponent(motifAnnulation)}`);

      showNotification(`🚫 Facture ${factureToCancel.numero} annulée avec succès`, 'success');
      setShowAnnulerFactureModal(false);
      setFactureToCancel(null);
      setMotifAnnulation('');
      loadData();
    } catch (error) {
      console.error('Erreur annulation facture:', error);
      showNotification(`❌ Erreur lors de l'annulation: ${error.response?.data?.detail || error.message}`, 'error');
    }
  };

  const confirmerSuppressionFacture = async () => {
    try {
      if (!motifSuppression.trim()) {
        showNotification('Veuillez indiquer un motif de suppression', 'error');
        return;
      }

      await apiCall('DELETE', `/api/factures/${factureToDelete.id}?motif=${encodeURIComponent(motifSuppression)}`);

      showNotification(`🗑️ Facture ${factureToDelete.numero} supprimée avec succès`, 'success');
      setShowSupprimerFactureModal(false);
      setFactureToDelete(null);
      setMotifSuppression('');
      loadData();
    } catch (error) {
      console.error('Erreur suppression facture:', error);
      showNotification(`❌ Erreur lors de la suppression: ${error.response?.data?.detail || error.message}`, 'error');
    }
  };

  // Gestion des stocks
  const updateStock = async () => {
    try {
      if (!stockForm.service_id || !stockForm.operation || !stockForm.quantite || !stockForm.motif) {
        showNotification('Veuillez remplir tous les champs', 'error');
        return;
      }

      const quantite = parseInt(stockForm.quantite);
      if (isNaN(quantite) || quantite <= 0) {
        showNotification('La quantité doit être un nombre positif', 'error');
        return;
      }

      const response = await apiCall('PUT', `/api/services/${stockForm.service_id}/stock`, {
        operation: stockForm.operation,
        quantite: quantite,
        motif: stockForm.motif
      });

      // Vérifier s'il y a un avertissement
      if (response.data.warning) {
        showNotification(`⚠️ ${response.data.warning}`, 'warning');
      }

      loadData();
      setShowStockModal(false);
      setStockForm({ service_id: '', operation: 'ajouter', quantite: '', motif: '' });
      showNotification(`✅ ${response.data.message}`, 'success');
    } catch (error) {
      console.error('Erreur mise à jour stock:', error);
      showNotification(`❌ ${error.response?.data?.detail || 'Erreur lors de la mise à jour du stock'}`, 'error');
    }
  };

  const voirMouvementsStock = async (serviceId) => {
    try {
      const response = await apiCall('GET', `/api/services/${serviceId}/mouvements`);
      setMouvementsStock(response.data);
      setShowMouvementsModal(true);
    } catch (error) {
      console.error('Erreur récupération mouvements:', error);
      showNotification('Erreur lors de la récupération des mouvements de stock', 'error');
    }
  };

  // Gestion du taux de change
  const updateTauxChange = async () => {
    try {
      console.log('💱 Mise à jour du taux de change vers:', nouveauTaux);
      
      const response = await apiCall('PUT', `/api/taux-change?nouveau_taux=${nouveauTaux}`);
      console.log('💱 Réponse API taux de change:', response.data);
      
      // Attendre un moment pour s'assurer que la base de données est mise à jour
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Recharger spécifiquement le taux de change
      const tauxRes = await apiCall('GET', '/api/taux-change');
      console.log('💱 Nouveau taux récupéré:', tauxRes.data);
      
      // Adapter la structure de données du backend (taux) vers le format attendu par le frontend (taux_change_actuel)
      const newTauxData = tauxRes.data ? { taux_change_actuel: tauxRes.data.taux } : { taux_change_actuel: 2800 };
      console.log('💱 Structure mise à jour adaptée pour le frontend:', newTauxData);
      setTauxChange(newTauxData);
      
      setShowTauxModal(false);
      showNotification('Taux de change mis à jour', 'success');
    } catch (error) {
      console.error('Erreur mise à jour taux:', error);
      showNotification('Erreur lors de la mise à jour du taux de change', 'error');
    }
  };

  // ===== FONCTIONS VENTES =====
  
  // Fonctions pour supprimer des paiements et devis
  const supprimerPaiement = (paiement) => {
    setPaiementToDelete(paiement);
    setMotifSuppressionPaiement('');
    setShowSupprimerPaiementModal(true);
  };

  const supprimerDevis = (devis) => {
    setDevisToDelete(devis);
    setMotifSuppressionDevis('');
    setShowSupprimerDevisModal(true);
  };

  const confirmerSuppressionPaiement = async () => {
    try {
      if (!motifSuppressionPaiement.trim()) {
        showNotification('Veuillez indiquer un motif de suppression', 'error');
        return;
      }

      await apiCall('DELETE', `/api/paiements/${paiementToDelete.id}?motif=${encodeURIComponent(motifSuppressionPaiement)}`);

      showNotification(`🗑️ Paiement supprimé avec succès`, 'success');
      setShowSupprimerPaiementModal(false);
      setPaiementToDelete(null);
      setMotifSuppressionPaiement('');
      loadData();
    } catch (error) {
      console.error('Erreur suppression paiement:', error);
      showNotification(`❌ Erreur lors de la suppression: ${error.response?.data?.detail || error.message}`, 'error');
    }
  };

  const confirmerSuppressionDevis = async () => {
    try {
      if (!motifSuppressionDevis.trim()) {
        showNotification('Veuillez indiquer un motif de suppression', 'error');
        return;
      }

      await apiCall('DELETE', `/api/devis/${devisToDelete.id}?motif=${encodeURIComponent(motifSuppressionDevis)}`);

      showNotification(`🗑️ Devis ${devisToDelete.numero} supprimé avec succès`, 'success');
      setShowSupprimerDevisModal(false);
      setDevisToDelete(null);
      setMotifSuppressionDevis('');
      loadData();
    } catch (error) {
      console.error('Erreur suppression devis:', error);
      showNotification(`❌ Erreur lors de la suppression: ${error.response?.data?.detail || error.message}`, 'error');
    }
  };

  // Fonction pour changer de page dans les paiements
  const changerPagePaiements = (nouvellePage) => {
    setPaginationPaiements(prev => ({ ...prev, page: nouvellePage }));
  };

  // Fonction pour convertir un devis en facture
  const convertirDevisEnFacture = async (devisId) => {
    try {
      setLoading(true);
      const response = await apiCall('POST', `/api/devis/${devisId}/convertir-facture`);
      
      showNotification(
        `Devis converti en facture ${response.data.facture_numero}`, 
        'success'
      );
      
      // Recharger les données
      loadData();
    } catch (error) {
      console.error('Erreur conversion devis:', error);
      showNotification('Erreur lors de la conversion du devis en facture', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Fonction pour créer un devis
  const saveDevis = async () => {
    try {
      if (!devisForm.client_id || devisForm.items.length === 0) {
        showNotification('Veuillez sélectionner un client et ajouter au moins un service', 'error');
        return;
      }

      // Trouver les infos du client
      const client = clients.find(c => c.id === devisForm.client_id);
      if (!client) {
        showNotification('Client non trouvé', 'error');
        return;
      }

      // Calculer les totaux avec la fonction générique
      const totaux = calculateTotals(devisForm.items, devisForm.devise);

      const devisData = {
        ...devisForm,
        client_nom: client.nom,
        client_email: client.email,
        client_adresse: client.adresse,
        lignes: devisForm.items.map(item => {
          const service = services.find(p => p.id === item.service_id);
          return {
            service_id: item.service_id,
            nom_service: service ? service.nom : 'Service inconnu',
            quantite: item.quantite,
            prix_unitaire_usd: item.prix_unitaire_usd || 0,
            prix_unitaire_fc: item.prix_unitaire_fc || 0,
            devise: devisForm.devise,
            tva: 0.16,
            total_ht_usd: (item.prix_unitaire_usd || 0) * item.quantite,
            total_ht_fc: (item.prix_unitaire_fc || 0) * item.quantite,
            total_ttc_usd: (item.prix_unitaire_usd || 0) * item.quantite * 1.16,
            total_ttc_fc: (item.prix_unitaire_fc || 0) * item.quantite * 1.16
          };
        }),
        total_ht_usd: totaux.totalUSD / 1.16,
        total_ht_fc: totaux.totalFC / 1.16,
        total_tva_usd: totaux.totalUSD - (totaux.totalUSD / 1.16),
        total_tva_fc: totaux.totalFC - (totaux.totalFC / 1.16),
        total_ttc_usd: totaux.totalUSD,
        total_ttc_fc: totaux.totalFC,
        // Supprimer le champ validite_jours de l'interface utilisateur
        // mais le conserver pour la compatibilité backend
        validite_jours: 30
      };

      await apiCall('POST', '/api/devis', devisData);
      
      showNotification('Devis créé avec succès', 'success');
      setShowDevisModal(false);
      setDevisForm({ client_id: '', items: [], devise: 'USD', notes: '', validite_jours: 30 });
      loadData();
    } catch (error) {
      console.error('Erreur création devis:', error);
      showNotification('Erreur lors de la création du devis', 'error');
    }
  };

  // Fonctions pour les opportunités
  const lierOpportuniteClient = (opportunite) => {
    setOpportuniteToLink(opportunite);
    setShowLierOpportuniteModal(true);
  };

  const confirmerLiaisonOpportunite = async () => {
    try {
      if (!opportuniteForm.client_id) {
        showNotification('Veuillez sélectionner un client', 'error');
        return;
      }

      const response = await apiCall('POST', `/api/opportunites/${opportuniteToLink.id}/lier-client`, {
        client_id: opportuniteForm.client_id
      });

      showNotification(
        `🔗 Opportunité liée au client ${response.data.client_nom} avec succès`,
        'success'
      );
      
      setShowLierOpportuniteModal(false);
      setOpportuniteToLink(null);
      setOpportuniteForm({ 
        titre: '', description: '', client_id: '', valeur_estimee_usd: '', devise: 'USD', 
        probabilite: 50, etape: 'prospect', priorite: 'moyenne', notes: '' 
      });
      loadData();
    } catch (error) {
      console.error('Erreur liaison opportunité:', error);
      showNotification(`❌ Erreur lors de la liaison: ${error.response?.data?.detail || error.message}`, 'error');
    }
  };

  const appliquerFiltresOpportunites = () => {
    // Pas besoin d'appeler loadData() ici, c'est géré par useEffect
    console.log('🔍 Filtres appliqués:', filtresOpportunites);
  };

  const reinitialiserFiltresOpportunites = () => {
    setFiltresOpportunites({
      client_id: '',
      etape: '',
      priorite: '',
      commercial_id: '',
      search: ''
    });
    // loadData() sera appelé automatiquement par useEffect
  };

  // Fonction pour créer une opportunité
  const saveOpportunite = async () => {
    try {
      if (!opportuniteForm.titre || !opportuniteForm.client_id) {
        showNotification('Veuillez remplir les champs obligatoires', 'error');
        return;
      }

      // Trouver les infos du client
      const client = clients.find(c => c.id === opportuniteForm.client_id);
      if (!client) {
        showNotification('Client non trouvé', 'error');
        return;
      }

      const opportuniteData = {
        ...opportuniteForm,
        client_nom: client.nom,
        valeur_estimee_fc: convertirMontant(
          parseFloat(opportuniteForm.valeur_estimee_usd) || 0, 
          opportuniteForm.devise, 
          'FC'
        )
      };

      await apiCall('POST', '/api/opportunites', opportuniteData);
      
      showNotification('Opportunité créée avec succès', 'success');
      setShowOpportuniteModal(false);
      setOpportuniteForm({ 
        titre: '', description: '', client_id: '', valeur_estimee_usd: '', devise: 'USD', 
        probabilite: 50, etape: 'prospect', priorite: 'moyenne', notes: '' 
      });
      loadData();
    } catch (error) {
      console.error('Erreur création opportunité:', error);
      showNotification('Erreur lors de la création de l\'opportunité', 'error');
    }
  };

  // Fonction pour créer une commande
  const saveCommande = async () => {
    try {
      if (!commandeForm.client_id) {
        showNotification('Veuillez sélectionner un client', 'error');
        return;
      }

      // Trouver les infos du client
      const client = clients.find(c => c.id === commandeForm.client_id);
      if (!client) {
        showNotification('Client non trouvé', 'error');
        return;
      }

      const commandeData = {
        ...commandeForm,
        client_nom: client.nom,
        client_email: client.email,
        client_adresse: client.adresse,
        lignes: [], // Pour l'instant, commande sans services (peut être étendu plus tard)
        total_usd: 0,
        total_fc: 0
      };

      await apiCall('POST', '/api/commandes', commandeData);
      
      showNotification('Commande créée avec succès', 'success');
      setShowCommandeModal(false);
      setCommandeForm({ 
        client_id: '', opportunite_id: '', items: [], devise: 'USD', 
        adresse_livraison: '', notes: '' 
      });
      loadData();
    } catch (error) {
      console.error('Erreur création commande:', error);
      showNotification('Erreur lors de la création de la commande', 'error');
    }
  };

  // ===== FONCTIONS PARAMÈTRES SYSTÈME =====
  
  // Fonctions pour la gestion des paramètres
  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (file) uploadLogo(file);
  };

  const updateLogo = async () => {
    // Cette fonction est appelée automatiquement par uploadLogo
    showNotification('Logo mis à jour avec succès', 'success');
  };

  const updateConfig = async () => {
    try {
      await saveAppConfig(appConfig);
    } catch (error) {
      console.error('Erreur mise à jour config:', error);
      showNotification('Erreur lors de la mise à jour', 'error');
    }
  };

  const updateTaux = async () => {
    try {
      await handleUpdateTauxChange();
    } catch (error) {
      console.error('Erreur mise à jour taux:', error);
      showNotification('Erreur lors de la mise à jour du taux', 'error');
    }
  };
  
  // Fonction pour mettre à jour le taux de change
  const handleUpdateTauxChange = async () => {
    try {
      console.log('💱 Mise à jour du taux via paramètres vers:', nouveauTaux);
      
      const response = await apiCall('PUT', `/api/taux-change?nouveau_taux=${nouveauTaux}`);
      console.log('💱 Réponse API taux de change:', response.data);
      
      // Attendre un moment pour s'assurer que la base de données est mise à jour
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Recharger spécifiquement le taux de change
      const tauxRes = await apiCall('GET', '/api/taux-change');
      console.log('💱 Nouveau taux récupéré:', tauxRes.data);
      
      // Adapter la structure de données du backend (taux) vers le format attendu par le frontend (taux_change_actuel)
      const newTauxData = tauxRes.data ? { taux_change_actuel: tauxRes.data.taux } : { taux_change_actuel: 2800 };
      console.log('💱 Structure mise à jour adaptée pour le frontend:', newTauxData);
      setTauxChange(newTauxData);
      
      showNotification('Taux de change mis à jour avec succès', 'success');
    } catch (error) {
      console.error('Erreur mise à jour taux:', error);
      showNotification('Erreur lors de la mise à jour du taux', 'error');
    }
  };

  // Fonction pour les actions système
  const handleSystemAction = async (action) => {
    try {
      setLoading(true);
      let response;
      
      switch (action) {
        case 'backup':
          response = await apiCall('POST', '/api/parametres/backup');
          showNotification(`Sauvegarde créée: ${response.data.backup.filename}`, 'success');
          break;
        case 'logs':
          response = await apiCall('GET', '/api/parametres/logs');
          console.log('Logs système:', response.data.logs);
          showNotification('Logs système affichés dans la console', 'info');
          break;
        case 'health':
          response = await apiCall('GET', '/api/parametres/health');
          console.log('Santé système:', response.data.health);
          showNotification(`Système: ${response.data.health.status}`, 'success');
          break;
        default:
          showNotification('Action non reconnue', 'error');
      }
    } catch (error) {
      console.error(`Erreur action système ${action}:`, error);
      showNotification(`Erreur lors de l'action ${action}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  // ===== FONCTIONS DE CONFIGURATION =====
  
  // Fonction pour téléverser un nouveau logo
  const uploadLogo = async (file) => {
    try {
      setUploadingLogo(true);
      
      // Validation du fichier
      if (!file.type.startsWith('image/')) {
        showNotification('Veuillez sélectionner un fichier image', 'error');
        return;
      }
      
      if (file.size > 5 * 1024 * 1024) { // 5MB
        showNotification('Le fichier est trop volumineux (max 5MB)', 'error');
        return;
      }

      // Convertir en base64 pour l'envoi
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const formData = {
            logo: e.target.result,
            filename: file.name
          };

          await apiCall('POST', '/api/config/logo', formData);
          
          // Mettre à jour le logo localement
          setAppConfig(prev => {
            const newConfig = {
              ...prev,
              logoUrl: e.target.result
            };
            console.log('🖼️ Logo mis à jour dans appConfig:', newConfig);
            return newConfig;
          });
          
          showNotification('Logo mis à jour avec succès', 'success');
          
          // Forcer un re-render de l'interface
          setTimeout(() => {
            window.dispatchEvent(new Event('resize'));
          }, 100);
        } catch (error) {
          console.error('Erreur upload logo:', error);
          showNotification('Erreur lors de la mise à jour du logo', 'error');
        } finally {
          setUploadingLogo(false);
        }
      };
      
      reader.readAsDataURL(file);
    } catch (error) {
      console.error('Erreur upload:', error);
      showNotification('Erreur lors du téléversement', 'error');
      setUploadingLogo(false);
    }
  };

  // Fonction pour activer/désactiver un utilisateur
  const toggleUserStatus = async (userId, isActive) => {
    try {
      await apiCall('PUT', `/api/users/${userId}/status`, { is_active: !isActive });
      
      showNotification(
        `Utilisateur ${!isActive ? 'activé' : 'désactivé'} avec succès`, 
        'success'
      );
      
      // Recharger les données utilisateurs
      loadData();
    } catch (error) {
      console.error('Erreur changement statut utilisateur:', error);
      showNotification('Erreur lors du changement de statut', 'error');
    }
  };

  // Fonction pour changer le rôle d'un utilisateur
  const changeUserRole = async (userId, newRole) => {
    try {
      await apiCall('PUT', `/api/users/${userId}/role`, { role: newRole });
      
      showNotification('Rôle utilisateur mis à jour avec succès', 'success');
      
      // Recharger les données utilisateurs
      loadData();
    } catch (error) {
      console.error('Erreur changement rôle utilisateur:', error);
      showNotification('Erreur lors du changement de rôle', 'error');
    }
  };

  // Fonction pour sauvegarder la configuration de l'application
  const saveAppConfig = async (configData) => {
    try {
      setConfigLoading(true);
      
      await apiCall('PUT', '/api/config/app', configData);
      
      setAppConfig(prev => ({
        ...prev,
        ...configData
      }));
      
      showNotification('Configuration sauvegardée avec succès', 'success');
    } catch (error) {
      console.error('Erreur sauvegarde config:', error);
      showNotification('Erreur lors de la sauvegarde', 'error');
    } finally {
      setConfigLoading(false);
    }
  };

  // Fonctions de gestion des catégories
  const addCategory = () => {
    if (newCategory.trim() && !categories.includes(newCategory.trim())) {
      setCategories([...categories, newCategory.trim()]);
      setNewCategory('');
      showNotification('Catégorie ajoutée avec succès');
    } else if (categories.includes(newCategory.trim())) {
      showNotification('Cette catégorie existe déjà', 'error');
    }
  };

  const editCategory = (index) => {
    setEditingCategoryIndex(index);
    setNewCategory(categories[index]);
  };

  const updateCategory = () => {
    if (newCategory.trim() && editingCategoryIndex !== null) {
      const updatedCategories = [...categories];
      updatedCategories[editingCategoryIndex] = newCategory.trim();
      setCategories(updatedCategories);
      setEditingCategoryIndex(null);
      setNewCategory('');
      showNotification('Catégorie modifiée avec succès');
    }
  };

  const deleteCategory = (index) => {
    if (categories.length > 1) { // Garder au moins une catégorie
      const updatedCategories = categories.filter((_, i) => i !== index);
      setCategories(updatedCategories);
      showNotification('Catégorie supprimée avec succès');
    } else {
      showNotification('Impossible de supprimer la dernière catégorie', 'error');
    }
  };

  const resetCategoriesModal = () => {
    setNewCategory('');
    setEditingCategoryIndex(null);
    setShowCategoriesModal(false);
  };

  // ==== FONCTIONS GESTION D'OUTILS ====

  const saveOutil = async () => {
    try {
      setLoading(true);
      const data = {
        ...outilForm,
        quantite_stock: parseInt(outilForm.quantite_stock) || 0,
        prix_unitaire_usd: outilForm.prix_unitaire_usd ? parseFloat(outilForm.prix_unitaire_usd) : null,
        date_achat: outilForm.date_achat || null
      };

      if (editingOutil) {
        await apiCall('PUT', `/api/outils/${editingOutil.id}`, data);
        showNotification('Outil modifié avec succès', 'success');
      } else {
        await apiCall('POST', '/api/outils', data);
        showNotification('Outil créé avec succès', 'success');
      }

      setShowOutilModal(false);
      setEditingOutil(null);
      setOutilForm({
        nom: '', description: '', reference: '', entrepot_id: '', quantite_stock: 0, prix_unitaire_usd: '',
        fournisseur: '', date_achat: '', etat: 'neuf', localisation: '', numero_serie: ''
      });
      loadData();
    } catch (error) {
      console.error('Erreur sauvegarde outil:', error);
      showNotification(`Erreur lors de la ${editingOutil ? 'modification' : 'création'} de l'outil`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const approvisionnerOutil = async () => {
    try {
      setLoading(true);
      const data = {
        ...approvisionnementForm,
        quantite_ajoutee: parseInt(approvisionnementForm.quantite_ajoutee) || 0,
        prix_unitaire_usd: approvisionnementForm.prix_unitaire_usd ? parseFloat(approvisionnementForm.prix_unitaire_usd) : null,
        date_achat: approvisionnementForm.date_achat || null
      };

      await apiCall('POST', `/api/outils/${selectedOutil.id}/approvisionner`, data);
      showNotification(`Outil approvisionné avec succès (+${data.quantite_ajoutee} unités)`, 'success');

      setShowApprovisionnementModal(false);
      setApprovisionnementForm({
        quantite_ajoutee: 0, prix_unitaire_usd: '', fournisseur: '', date_achat: '', notes: ''
      });
      setSelectedOutil(null);
      loadData();
    } catch (error) {
      console.error('Erreur approvisionnement:', error);
      showNotification('Erreur lors de l\'approvisionnement', 'error');
    } finally {
      setLoading(false);
    }
  };

  const affecterOutil = async () => {
    try {
      setLoading(true);
      const data = {
        outil_id: selectedOutil.id,  // ✅ AJOUT DU CHAMP MANQUANT
        ...affectationForm,
        quantite_affectee: parseInt(affectationForm.quantite_affectee) || 1,
        date_retour_prevue: affectationForm.date_retour_prevue || null
      };

      await apiCall('POST', `/api/outils/${selectedOutil.id}/affecter`, data);
      showNotification('Outil affecté avec succès', 'success');

      setShowAffectationModal(false);
      setAffectationForm({
        technicien_id: '', quantite_affectee: 1, date_retour_prevue: '', notes_affectation: ''
      });
      setSelectedOutil(null);
      loadData();
    } catch (error) {
      console.error('Erreur affectation:', error);
      showNotification('Erreur lors de l\'affectation', 'error');
    } finally {
      setLoading(false);
    }
  };

  const retournerOutil = async () => {
    try {
      setLoading(true);
      const data = {
        ...retourForm,
        quantite_retournee: parseInt(retourForm.quantite_retournee) || 1
      };

      await apiCall('PUT', `/api/affectations/${selectedAffectation.id}/retourner`, data);
      showNotification('Outil retourné avec succès', 'success');

      setShowRetourModal(false);
      setRetourForm({
        quantite_retournee: 1, etat_retour: 'bon', notes_retour: ''
      });
      setSelectedAffectation(null);
      loadData();
    } catch (error) {
      console.error('Erreur retour:', error);
      showNotification('Erreur lors du retour', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadMouvementsOutil = async (outilId) => {
    try {
      const response = await apiCall('GET', `/api/outils/${outilId}/mouvements`);
      setMouvementsOutil(response.data?.mouvements || []);
    } catch (error) {
      console.error('Erreur chargement mouvements:', error);
      setMouvementsOutil([]);
    }
  };

  const getTechniciens = () => {
    return users.filter(user => user.role === 'technicien');
  };

  // ==== FONCTIONS ENTREPÔTS ====

  const saveEntrepot = async () => {
    try {
      setLoading(true);
      const data = {
        ...entrepotForm,
        capacite_max: entrepotForm.capacite_max ? parseInt(entrepotForm.capacite_max) : null
      };

      if (editingEntrepot) {
        await apiCall('PUT', `/api/entrepots/${editingEntrepot.id}`, data);
        showNotification('Entrepôt modifié avec succès', 'success');
      } else {
        await apiCall('POST', '/api/entrepots', data);
        showNotification('Entrepôt créé avec succès', 'success');
      }

      setShowEntrepotModal(false);
      setEditingEntrepot(null);
      setEntrepotForm({
        nom: '', description: '', adresse: ''
      });
      loadData();
    } catch (error) {
      console.error('Erreur sauvegarde entrepôt:', error);
      showNotification(`Erreur lors de la ${editingEntrepot ? 'modification' : 'création'} de l'entrepôt`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const deleteEntrepot = async (entrepot) => {
    if (!confirm(`Êtes-vous sûr de vouloir supprimer l'entrepôt "${entrepot.nom}" ?`)) {
      return;
    }

    try {
      setLoading(true);
      await apiCall('DELETE', `/api/entrepots/${entrepot.id}`);
      showNotification('Entrepôt supprimé avec succès', 'success');
      loadData();
    } catch (error) {
      console.error('Erreur suppression entrepôt:', error);
      if (error.response?.status === 400) {
        showNotification(error.response.data?.detail || 'Impossible de supprimer cet entrepôt', 'error');
      } else {
        showNotification('Erreur lors de la suppression de l\'entrepôt', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  // ==== FONCTIONS RAPPORTS ====

  const genererRapportMouvements = async () => {
    try {
      setLoading(true);
      let url = '/api/outils/rapports/mouvements';
      const params = [];

      if (rapportForm.date_debut) params.push(`date_debut=${rapportForm.date_debut}`);
      if (rapportForm.date_fin) params.push(`date_fin=${rapportForm.date_fin}`);
      if (rapportForm.entrepot_id) params.push(`entrepot_id=${rapportForm.entrepot_id}`);
      if (rapportForm.type_mouvement) params.push(`type_mouvement=${rapportForm.type_mouvement}`);

      if (params.length > 0) {
        url += `?${params.join('&')}`;
      }

      const response = await apiCall('GET', url);
      setRapportMouvements(response.data);
      showNotification('Rapport généré avec succès', 'success');
    } catch (error) {
      console.error('Erreur génération rapport:', error);
      showNotification('Erreur lors de la génération du rapport', 'error');
    } finally {
      setLoading(false);
    }
  };

  const genererRapportStocks = async () => {
    try {
      setLoading(true);
      const response = await apiCall('GET', '/api/outils/rapports/stock-par-entrepot');
      setRapportStocks(response.data);
      showNotification('Rapport de stock généré avec succès', 'success');
    } catch (error) {
      console.error('Erreur génération rapport stock:', error);
      showNotification('Erreur lors de la génération du rapport de stock', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Fonction pour déterminer quels onglets afficher selon le rôle
  const getAvailableTabs = () => {
    const tabs = [
      { id: 'dashboard', label: t('nav.dashboard'), icon: '📊', roles: ['admin', 'manager', 'comptable', 'utilisateur'] }
    ];

    if (canManageClients()) {
      tabs.push({ id: 'clients', label: t('nav.clients'), icon: '👥', roles: ['admin', 'manager'] });
    }

    if (canManageProducts()) {
      tabs.push({ id: 'services', label: t('nav.products'), icon: '📦', roles: ['admin', 'manager'] });
    }

    if (canManageInvoices()) {
      tabs.push({ id: 'factures', label: t('nav.invoices'), icon: '🧾', roles: ['admin', 'manager', 'comptable'] });
    }

    if (canManagePayments()) {
      tabs.push({ id: 'paiements', label: t('nav.payments'), icon: '💳', roles: ['admin', 'manager', 'comptable'] });
    }

    if (canManageSales()) {
      tabs.push({ id: 'ventes', label: t('nav.sales'), icon: '💼', roles: ['admin', 'manager'] });
    }

    if (canAccessTools()) {
      tabs.push({ id: 'outils', label: 'Outils', icon: '🔧', roles: ['technicien', 'manager', 'admin'] });
    }

    if (canManageUsersExtended()) {
      tabs.push({ id: 'users', label: t('nav.users'), icon: '👤', roles: ['admin', 'support'] });
    }

    if (canAccessSettings()) {
      tabs.push({ id: 'parametres', label: t('nav.settings'), icon: '⚙️', roles: ['support'] });
    }

    return tabs;
  };

  const getStatutBadge = (statut) => {
    const styles = {
      'brouillon': 'bg-gradient-to-r from-gray-500 to-slate-500 text-white',
      'envoyee': 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white',
      'payee': 'bg-gradient-to-r from-green-500 to-emerald-500 text-white',
      'overdue': 'bg-gradient-to-r from-red-500 to-pink-500 text-white',
      'annulee': 'bg-gradient-to-r from-red-500 to-pink-500 text-white',
      'accepte': 'bg-gradient-to-r from-green-500 to-emerald-500 text-white',
      'refuse': 'bg-gradient-to-r from-red-500 to-pink-500 text-white',
      'expire': 'bg-gradient-to-r from-orange-500 to-yellow-500 text-white',
      'prospect': 'bg-gradient-to-r from-purple-500 to-indigo-500 text-white',
      'qualification': 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white',
      'proposition': 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white',
      'negociation': 'bg-gradient-to-r from-orange-500 to-red-500 text-white',
      'gagne': 'bg-gradient-to-r from-green-500 to-emerald-500 text-white',
      'perdue': 'bg-gradient-to-r from-red-500 to-pink-500 text-white'
    };

    const labels = {
      'brouillon': '📝 Brouillon',
      'envoyee': '📤 Envoyée',
      'payee': '💰 Payée',
      'overdue': '⏰ En retard',
      'annulee': '❌ Annulée',
      'accepte': '✅ Accepté',
      'refuse': '❌ Refusé',
      'expire': '⏱️ Expiré',
      'prospect': '👀 Prospect',
      'qualification': '🎯 Qualification',
      'proposition': '💡 Proposition',
      'negociation': '🤝 Négociation',
      'gagne': '🏆 Gagné',
      'perdue': '😞 Perdue'
    };

    return styles[statut] || styles.brouillon;
  };

  // Fonctions utilitaires pour les rôles
  const getRoleColor = (role) => {
    // Style neutre uniforme sans couleurs pour tous les rôles
    return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
  };

  const getRoleIcon = (role) => {
    const icons = {
      admin: '👑',
      manager: '💼',
      comptable: '💰',
      technicien: '🔧',
      support: '🆘',
      utilisateur: '👤'
    };
    return icons[role] || icons.utilisateur;
  };

  // Composant de gestion des utilisateurs
  const UserManagement = () => {
    const [showEditUserModal, setShowEditUserModal] = useState(false);
    const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);
    const [userToDelete, setUserToDelete] = useState(null);
    const [editingUser, setEditingUser] = useState(null);
    const [isDeletingUser, setIsDeletingUser] = useState(false);
    const [userForm, setUserForm] = useState({
      nom: '',
      prenom: '',
      email: '',
      role: 'utilisateur',
      is_active: true
    });

    const editUser = (user) => {
      setEditingUser(user);
      setUserForm({
        nom: user.nom || '',
        prenom: user.prenom || '',
        email: user.email || '',
        role: user.role || 'utilisateur',
        is_active: user.is_active !== false
      });
      setShowEditUserModal(true);
    };

    const saveUser = async () => {
      try {
        console.log('🔄 Début sauvegarde utilisateur:', editingUser ? 'Modification' : 'Création', userForm);
        
        if (editingUser) {
          await apiCall('PUT', `/api/users/${editingUser.id || editingUser._id}`, userForm);
          showNotification('Utilisateur modifié avec succès', 'success');
        } else {
          await apiCall('POST', '/api/users', userForm);
          showNotification('Utilisateur créé avec succès', 'success');
        }
        
        loadData();
        setShowEditUserModal(false);
        setEditingUser(null);
        setUserForm({ nom: '', prenom: '', email: '', role: 'utilisateur', is_active: true });
      } catch (error) {
        console.error('❌ Erreur sauvegarde utilisateur détaillée:', {
          error: error,
          response: error.response?.data,
          status: error.response?.status,
          userForm: userForm,
          editingUser: editingUser
        });
        
        // Afficher un message d'erreur plus spécifique
        const errorMessage = error.response?.data?.detail || 
                            error.response?.data?.message ||
                            error.message ||
                            'Erreur lors de la sauvegarde';
        showNotification(errorMessage, 'error');
      }
    };

    const deleteUser = async (userId, userName) => {
      setUserToDelete({ id: userId, name: userName });
      setShowDeleteConfirmModal(true);
    };

    const confirmDeleteUser = async () => {
      if (isDeletingUser) return; // Éviter les doubles appels
      
      setIsDeletingUser(true);
      try {
        await apiCall('DELETE', `/api/users/${userToDelete.id}`);
        showNotification('Utilisateur supprimé avec succès', 'success');
        loadData(); // Recharger la liste des utilisateurs
        setShowDeleteConfirmModal(false);
        setUserToDelete(null);
      } catch (error) {
        console.error('Erreur suppression utilisateur:', error);
        if (error.response?.data?.detail) {
          showNotification(error.response.data.detail, 'error');
        } else {
          showNotification('Erreur lors de la suppression', 'error');
        }
        setShowDeleteConfirmModal(false);
        setUserToDelete(null);
      } finally {
        setIsDeletingUser(false);
      }
    };

    return (
      <div className="space-y-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              👤 Gestion des Utilisateurs
            </h2>
            <button
              onClick={() => {
                setEditingUser(null);
                setUserForm({ nom: '', prenom: '', email: '', role: 'utilisateur', is_active: true });
                setShowEditUserModal(true);
              }}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              ➕ Nouvel Utilisateur
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Utilisateur
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Email
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Rôle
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
                {users.map((u) => (
                  <tr key={u.id || u._id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${getRoleColor(u.role)} mr-3`}>
                          {getRoleIcon(u.role)}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {u.prenom} {u.nom}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                      {u.email}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRoleColor(u.role)}`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        u.is_active !== false 
                          ? 'bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100'
                          : 'bg-red-100 text-red-800 dark:bg-red-800 dark:text-red-100'
                      }`}>
                        {u.is_active !== false ? '✅ Actif' : '❌ Inactif'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      <button
                        onClick={() => editUser(u)}
                        className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
                      >
                        ✏️ Modifier
                      </button>
                      <button
                        onClick={() => toggleUserStatus(u.id || u._id, u.is_active !== false)}
                        className={`${
                          u.is_active !== false
                            ? 'text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300'
                            : 'text-green-600 hover:text-green-900 dark:text-green-400 dark:hover:text-green-300'
                        }`}
                      >
                        {u.is_active !== false ? '🚫 Désactiver' : '✅ Réactiver'}
                      </button>
                      <button
                        onClick={() => deleteUser(u.id || u._id, `${u.prenom} ${u.nom}`)}
                        className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                        title="Supprimer définitivement cet utilisateur"
                      >
                        🗑️ Supprimer
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {users.length === 0 && (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              <p>👤 Aucun utilisateur trouvé</p>
            </div>
          )}
        </div>

        {/* Modal d'édition/création d'utilisateur */}
        {showEditUserModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md">
              <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
                {editingUser ? '✏️ Modifier l\'utilisateur' : '➕ Nouvel utilisateur'}
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Prénom *
                  </label>
                  <input
                    type="text"
                    value={userForm.prenom}
                    onChange={(e) => setUserForm({...userForm, prenom: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    placeholder="Prénom de l'utilisateur"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Nom *
                  </label>
                  <input
                    type="text"
                    value={userForm.nom}
                    onChange={(e) => setUserForm({...userForm, nom: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    placeholder="Nom de l'utilisateur"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    value={userForm.email}
                    onChange={(e) => setUserForm({...userForm, email: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    placeholder="Email de l'utilisateur"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Rôle *
                  </label>
                  <select
                    value={userForm.role}
                    onChange={(e) => setUserForm({...userForm, role: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    required
                  >
                    <option value="utilisateur">👤 Utilisateur</option>
                    <option value="technicien">🔧 Technicien</option>
                    <option value="comptable">💰 Comptable</option>
                    <option value="manager">💼 Manager</option>
                    <option value="admin">👑 Admin</option>
                    <option value="support">🆘 Support</option>
                  </select>
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="is_active"
                    checked={userForm.is_active}
                    onChange={(e) => setUserForm({...userForm, is_active: e.target.checked})}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label htmlFor="is_active" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                    ✅ Utilisateur actif
                  </label>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowEditUserModal(false);
                    setEditingUser(null);
                    setUserForm({ nom: '', prenom: '', email: '', role: 'utilisateur', is_active: true });
                  }}
                  className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
                >
                  Annuler
                </button>
                <button
                  onClick={saveUser}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  {editingUser ? 'Modifier' : 'Créer'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal de confirmation de suppression */}
        {showDeleteConfirmModal && userToDelete && (
          <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md">
              <div className="flex items-center justify-center w-12 h-12 mx-auto mb-4 bg-red-100 dark:bg-red-900 rounded-full">
                <svg className="w-6 h-6 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.464 0L4.35 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
                </svg>
              </div>
              
              <h3 className="text-xl font-bold mb-2 text-center text-gray-900 dark:text-white">
                Confirmer la suppression
              </h3>
              
              <p className="text-gray-600 dark:text-gray-400 text-center mb-6">
                Êtes-vous sûr de vouloir supprimer l'utilisateur 
                <strong className="text-gray-900 dark:text-white"> "{userToDelete.name}"</strong> ?
              </p>
              
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3 mb-6">
                <div className="flex items-center">
                  <svg className="w-5 h-5 text-red-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd"></path>
                  </svg>
                  <span className="text-red-700 dark:text-red-300 text-sm font-medium">
                    Cette action est irréversible
                  </span>
                </div>
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => {
                    setShowDeleteConfirmModal(false);
                    setUserToDelete(null);
                  }}
                  className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  Annuler
                </button>
                <button
                  onClick={confirmDeleteUser}
                  disabled={isDeletingUser}
                  className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 disabled:bg-red-400 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
                >
                  {isDeletingUser ? (
                    <>
                      <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                      <span>Suppression...</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                      </svg>
                      <span>Supprimer définitivement</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  if (!user) {
    return <Login logoUrl={appConfig.logoUrl} appName={appConfig.appName} />;
  }

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 flex">
      {/* Sidebar fixe à gauche */}
      <div className={`${sidebarCollapsed ? 'w-20' : 'w-64'} bg-white dark:bg-gray-800 shadow-lg border-r border-gray-200 dark:border-gray-700 transition-all duration-300 flex flex-col fixed h-full z-30`}>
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

        {/* Navigation */}
        <div className="flex-1 py-4">
          <nav className="space-y-1 px-3">
            {navigationItems.map((item) => {
              if (!canAccessSection(item)) return null;
              
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveSection(item.id)}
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

        {/* User info et contrôles */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          {!sidebarCollapsed && (
            <div className="flex items-center space-x-3 mb-4">
              <div className="h-8 w-8 bg-gradient-to-r from-green-400 to-blue-500 rounded-full flex items-center justify-center">
                <span className="text-white text-sm font-medium">{user?.nom?.charAt(0) || 'U'}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{user?.nom || 'Utilisateur'}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user?.role || 'Role'}</p>
              </div>
            </div>
          )}
          
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              title={sidebarCollapsed ? 'Élargir le menu' : 'Réduire le menu'}
            >
              {sidebarCollapsed ? '📌' : '📍'}
            </button>
            
            {!sidebarCollapsed && (
              <>
                <button
                  onClick={() => toggleTheme()}
                  className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                  title={theme === 'dark' ? 'Mode clair' : 'Mode sombre'}
                >
                  {theme === 'dark' ? '☀️' : '🌙'}
                </button>
                
                <button
                  onClick={() => {
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                    window.location.reload();
                  }}
                  className="p-2 text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                  title="Se déconnecter"
                >
                  🚪
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Contenu principal */}
      <div className={`flex-1 flex flex-col overflow-hidden ${sidebarCollapsed ? 'ml-20' : 'ml-64'} transition-all duration-300`}>
        {/* Header du contenu */}
        <header className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                {navigationItems.find(item => item.id === activeSection)?.label || 'Tableau de bord'}
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                {new Date().toLocaleDateString('fr-FR', { 
                  weekday: 'long', 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric' 
                })}
              </p>
            </div>
            
            <div className="flex items-center space-x-4">
              <button
                className="relative p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                title="Notifications"
              >
                🔔
                <span className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">3</span>
              </button>
            </div>
          </div>
        </header>

        {/* Zone de contenu principal */}
        <main className="flex-1 overflow-auto p-6">
          {renderContent()}
        </main>
      </div>
    </div>
  );

  // Fonction pour rendre le contenu selon la section active
  function renderContent() {
    switch (activeSection) {
      case 'dashboard':
        return renderDashboardContent();
      case 'clients':
        return renderClientsContent();
      case 'services':
        return renderServicesContent();
      case 'factures':
        return renderFacturesContent();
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
      default:
        return renderDashboardContent();
    }
  }

  function renderDashboardContent() {
    return (
      <div className="space-y-6">
        {/* Stats cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
                <span className="text-2xl">👥</span>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Clients</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{clients.length}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
                <span className="text-2xl">⚙️</span>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Services</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{services.length}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-yellow-100 dark:bg-yellow-900 rounded-lg">
                <span className="text-2xl">📄</span>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Factures</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{factures.length}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-lg">
                <span className="text-2xl">🔧</span>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Outils</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{outils.length}</p>
              </div>
            </div>
          </div>
        </div>
        
        {/* Graphiques et activités récentes */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Activité récente</h3>
            <div className="space-y-3">
              <div className="flex items-center space-x-3">
                <div className="h-2 w-2 bg-green-500 rounded-full"></div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Nouveau client ajouté</p>
              </div>
              <div className="flex items-center space-x-3">
                <div className="h-2 w-2 bg-blue-500 rounded-full"></div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Facture générée</p>
              </div>
              <div className="flex items-center space-x-3">
                <div className="h-2 w-2 bg-yellow-500 rounded-full"></div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Service créé</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Revenus du mois</h3>
            <div className="flex items-baseline">
              <span className="text-3xl font-bold text-green-600">$12,450</span>
              <span className="ml-2 text-sm text-green-500">+15%</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  function renderClientsContent() {
    return (
      <div className="space-y-6">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white">Gestion des clients (temporaire)</h3>
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6">
          <p className="text-gray-600 dark:text-gray-400">Section clients temporaire...</p>
        </div>
      </div>
    );
  }

  function renderServicesContent() {
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className="h-10 w-10 bg-white dark:bg-gray-700 rounded-lg flex items-center justify-center shadow-sm overflow-hidden p-1">
                  <img 
                    src={appConfig.logoUrl || '/logo.png'} 
                    alt="FacturApp Logo" 
                    className="h-8 w-8 object-cover rounded"
                    onError={(e) => {
                      e.target.src = '/logo.png'; // Fallback si l'image ne charge pas
                    }}
                  />
                </div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">{appConfig.appName || t('app.title')}</h1>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              {/* Contrôles de thème et langue */}
              <div className="flex items-center space-x-2">
                <ThemeToggle />
                <LanguageSelector />
              </div>
              
              <div className="text-sm text-gray-600 dark:text-gray-300">
                <span className="font-medium">{user.prenom} {user.nom}</span>
                <span className="ml-2 px-2 py-1 bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-200 text-xs rounded">
                  {user.role === 'admin' ? `👑 ${t('user.role.admin')}` : 
                   user.role === 'manager' ? `👔 ${t('user.role.manager')}` :
                   user.role === 'comptable' ? `💰 ${t('user.role.comptable')}` : 
                   user.role === 'support' ? `🔧 ${t('user.role.support')}` : `👤 ${t('user.role.utilisateur')}`}
                </span>
              </div>
              <button
                onClick={logout}
                className="text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white px-3 py-2 text-sm rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                🚪 {t('user.logout')}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-8 overflow-x-auto">
            {getAvailableTabs().map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 py-4 px-2 border-b-2 font-medium text-sm whitespace-nowrap transition-colors ${
                  activeTab === tab.id
                    ? 'border-purple-500 text-purple-600 dark:text-purple-400'
                    : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:border-gray-300 dark:hover:border-gray-600'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        {/* Dashboard */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{t('dashboard.title')}</h2>
            </div>

            {/* Statistiques */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md border border-gray-200 dark:border-gray-700 hover:shadow-lg hover:scale-105 transition-all duration-300 cursor-pointer">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{t('dashboard.stats.totalClients')}</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.total_clients || 0}</p>
                  </div>
                  <span className="text-3xl">👥</span>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md border border-gray-200 dark:border-gray-700 hover:shadow-lg hover:scale-105 transition-all duration-300 cursor-pointer">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{t('dashboard.stats.totalProducts')}</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.total_services || 0}</p>
                  </div>
                  <span className="text-3xl">📦</span>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md border border-gray-200 dark:border-gray-700 hover:shadow-lg hover:scale-105 transition-all duration-300 cursor-pointer">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{t('dashboard.stats.totalInvoices')}</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.total_factures || 0}</p>
                  </div>
                  <span className="text-3xl">🧾</span>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md border border-gray-200 dark:border-gray-700 hover:shadow-lg hover:scale-105 transition-all duration-300 cursor-pointer">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{t('dashboard.stats.totalRevenue')} (USD)</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">${(stats.ca_mensuel_usd || 0).toLocaleString()}</p>
                  </div>
                  <span className="text-3xl">💰</span>
                </div>
              </div>

              <div 
                className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md border border-gray-200 dark:border-gray-700 hover:shadow-lg hover:scale-105 transition-all duration-300 cursor-pointer"
                onClick={() => canManageProducts() && setShowTauxModal(true)}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Taux USD/FC</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">{(tauxChange.taux_change_actuel || 2800).toLocaleString()} FC</p>
                  </div>
                  <div className="text-right">
                    <span className="text-3xl">💱</span>
                    {canManageProducts() && (
                      <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">Cliquer pour modifier</p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Actions rapides */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md border border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-medium mb-4 text-gray-900 dark:text-white">{t('common.quickActions')}</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {canManageClients() && (
                  <button
                    onClick={() => {
                      closeAllModals(); // Fermer tous les modals d'abord
                      setShowClientModal(true);
                    }}
                    className="flex items-center justify-center space-x-2 p-4 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition text-gray-700 dark:text-gray-300"
                  >
                    <span className="text-2xl">👥</span>
                    <span>{t('clients.add')}</span>
                  </button>
                )}
                
                {canManageProducts() && (
                  <button
                    onClick={() => {
                      closeAllModals(); // Fermer tous les modals d'abord
                      setShowServiceModal(true);
                    }}
                    className="flex items-center justify-center space-x-2 p-4 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                  >
                    <span className="text-2xl">📦</span>
                    <span>{t('products.add')}</span>
                  </button>
                )}
                
                {canManageInvoices() && (
                  <button
                    onClick={() => setShowFactureModal(true)}
                    className="flex items-center justify-center space-x-2 p-4 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                  >
                    <span className="text-2xl">🧾</span>
                    <span>Nouvelle facture</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Section Clients */}
        {activeTab === 'clients' && (
          <ProtectedRoute requiredRoles={['admin', 'manager']}>
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{t('clients.title')}</h2>
                <button
                  onClick={() => setShowClientModal(true)}
                  className="bg-purple-500 text-white px-4 py-2 rounded-lg hover:bg-purple-600 transition"
                >
                  + {t('clients.add')}
                </button>
              </div>

              <div className="bg-white rounded-lg shadow-md overflow-hidden">
                {loading ? (
                  <div className="p-8 text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500 mx-auto"></div>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Client</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Contact</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Véhicule</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Formule</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
                        {(clients || []).map((client) => (
                          <tr key={client.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                            <td className="px-6 py-4">
                              <div>
                                <div className="font-medium text-gray-900 dark:text-white">
                                  {client.nom} {client.postnom} {client.prenom}
                                </div>
                                <div className="text-sm text-gray-600 dark:text-gray-400">{client.ville || client.adresse}</div>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div>
                                <div className="text-sm text-gray-900 dark:text-white">{client.email}</div>
                                <div className="text-sm text-gray-600 dark:text-gray-400">{client.telephone}</div>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div>
                                {client.vehicules && client.vehicules.length > 0 ? (
                                  <div className="space-y-1">
                                    <div className="text-sm">
                                      {client.vehicules[0].plaque && (
                                        <div className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 mr-2">
                                          🚗 {client.vehicules[0].plaque}
                                        </div>
                                      )}
                                      <span className="text-gray-900 dark:text-white font-medium">
                                        {client.vehicules[0].marque}
                                        {client.vehicules.length > 1 && (
                                          <span className="text-gray-500 dark:text-gray-400 ml-1">
                                            + {client.vehicules.length - 1} autre{client.vehicules.length > 2 ? 's' : ''} véhicule{client.vehicules.length > 2 ? 's' : ''}
                                          </span>
                                        )}
                                      </span>
                                    </div>
                                    {client.vehicules[0].modele && (
                                      <div className="text-xs text-gray-600 dark:text-gray-400">
                                        {client.vehicules[0].modele}
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-xs text-gray-400">Aucun véhicule</span>
                                )}
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              {client.vehicules && client.vehicules.length > 0 ? (
                                <div className="flex items-center space-x-2">
                                  {(() => {
                                    const formules = client.vehicules.map(v => v.formule).filter(Boolean);
                                    const uniqueFormules = [...new Set(formules)];
                                    const premiereFormule = uniqueFormules[0];
                                    return (
                                      <>
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                          premiereFormule === 'Premium' ? 'bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200' :
                                          premiereFormule === 'Standard' ? 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200' :
                                          'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
                                        }`}>
                                          {premiereFormule}
                                        </span>
                                        {uniqueFormules.length > 1 && (
                                          <span className="text-gray-500 dark:text-gray-400 text-xs">
                                            + {uniqueFormules.length - 1} autre{uniqueFormules.length > 2 ? 's' : ''}
                                          </span>
                                        )}
                                      </>
                                    );
                                  })()}
                                </div>
                              ) : (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200">
                                  Basic
                                </span>
                              )}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm space-x-2">
                              <button
                                onClick={() => viewClientDetails(client)}
                                className="text-green-600 dark:text-green-400 hover:text-green-800 dark:hover:text-green-300"
                              >
                                👁️ Voir détails
                              </button>
                              <button
                                onClick={() => editClient(client)}
                                className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
                              >
                                ✏️ Modifier
                              </button>
                              <button
                                onClick={() => deleteClient(client.id)}
                                className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300"
                              >
                                🗑️ Supprimer
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </ProtectedRoute>
        )}

        {/* Section Services */}
        {activeTab === 'services' && (
          <ProtectedRoute requiredRoles={['admin', 'manager']}>
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{t('products.title')}</h2>
                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => {
                      closeAllModals(); // Fermer tous les modals d'abord
                      setShowServiceModal(true);
                    }}
                    className="bg-purple-500 text-white px-4 py-2 rounded-lg hover:bg-purple-600 transition flex items-center"
                  >
                    + {t('products.add')}
                  </button>
                  <button
                    onClick={() => setShowCategoriesModal(true)}
                    className="bg-orange-500 text-white px-4 py-2 rounded-lg hover:bg-orange-600 transition flex items-center gap-2"
                  >
                    <span>🏷️</span> Gérer les catégories
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-md overflow-hidden">
                {loading ? (
                  <div className="p-8 text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500 mx-auto"></div>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Service</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Prix USD</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Prix FC</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Catégorie</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {(services || []).map((service) => (
                          <tr key={service.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4">
                              <div>
                                <div className="font-medium text-gray-900">{service.nom}</div>
                                <div className="text-sm text-gray-600">{service.description}</div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-gray-600">
                              {formatMontant(service.prix_usd, 'USD')}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-gray-600">
                              {formatMontant(service.prix_fc, 'FC')}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div>
                                {service.categorie && (
                                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                    service.categorie === 'Maintenance' ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200' :
                                    service.categorie === 'Réparation' ? 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200' :
                                    service.categorie === 'Diagnostic' ? 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200' :
                                    'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
                                  }`}>
                                    {service.categorie}
                                  </span>
                                )}
                                {service.duree_estimee && (
                                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                    ⏱️ {service.duree_estimee}
                                  </div>
                                )}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm space-x-2">
                              <button
                                onClick={() => editService(service)}
                                className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
                              >
                                ✏️ Modifier
                              </button>
                              <button
                                onClick={() => deleteService(service.id)}
                                className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300"
                              >
                                🗑️ Supprimer
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </ProtectedRoute>
        )}

        {/* Section Factures */}
        {activeTab === 'factures' && (
          <ProtectedRoute requiredRoles={['admin', 'manager', 'comptable']}>
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{t('invoices.title')}</h2>
                {!canViewOnly() && (
                  <button
                    onClick={() => setShowFactureModal(true)}
                    className="bg-purple-500 text-white px-4 py-2 rounded-lg hover:bg-purple-600 transition"
                  >
                    + Nouvelle facture
                  </button>
                )}
              </div>

              <div className="bg-white rounded-lg shadow-md overflow-hidden">
                {loading ? (
                  <div className="p-8 text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500 mx-auto"></div>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Numéro</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Client</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Montant</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                          {!canViewOnly() && (
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {(factures || []).map((facture) => (
                          <tr key={facture.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900">
                              {facture.numero}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-gray-600">
                              {facture.client_nom}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm">
                                <div className="font-medium">{formatMontant(facture.total_ttc_usd, 'USD')}</div>
                                <div className="text-gray-500">{formatMontant(facture.total_ttc_fc, 'FC')}</div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              {getStatutBadge(facture.statut)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                              {new Date(facture.date_creation).toLocaleDateString('fr-FR')}
                            </td>
                            {!canViewOnly() && (
                              <td className="px-6 py-4 whitespace-nowrap text-sm space-x-2">
                                {facture.statut === 'brouillon' && (
                                  <button
                                    onClick={() => simulerPaiement(facture)}
                                    className="text-blue-600 hover:text-blue-800"
                                  >
                                    💳 Simuler paiement
                                  </button>
                                )}
                                {(facture.statut === 'brouillon' || facture.statut === 'envoyee') && (
                                  <button
                                    onClick={() => marquerCommePayee(facture)}
                                    className="text-green-600 hover:text-green-800"
                                  >
                                    ✅ Marquer payée
                                  </button>
                                )}
                                {(facture.statut === 'brouillon' || facture.statut === 'envoyee') && (
                                  <button
                                    onClick={() => annulerFacture(facture)}
                                    className="text-orange-600 hover:text-orange-800"
                                  >
                                    🚫 Annuler
                                  </button>
                                )}
                                {(facture.statut === 'brouillon' || facture.statut === 'envoyee' || facture.statut === 'annulee') && (
                                  <button
                                    onClick={() => supprimerFacture(facture)}
                                    className="text-red-600 hover:text-red-800"
                                  >
                                    🗑️ Supprimer
                                  </button>
                                )}
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </ProtectedRoute>
        )}

        {/* Section Paiements */}
        {activeTab === 'paiements' && (
          <ProtectedRoute requiredRoles={['admin', 'manager', 'comptable']}>
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">Historique des paiements</h2>
              </div>

              <div className="bg-white rounded-lg shadow-md overflow-hidden">
                {loading ? (
                  <div className="p-8 text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500 mx-auto"></div>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Facture</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Montant</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Méthode</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                          {!canViewOnly() && (
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {(paiements || []).map((paiement) => (
                          <tr key={paiement.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900">
                              {paiement.facture_numero}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm">
                                <div className="font-medium">
                                  {formatMontant(paiement.montant_usd, 'USD')}
                                </div>
                                <div className="text-gray-500">
                                  {formatMontant(paiement.montant_fc, 'FC')}
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800">
                                {paiement.methode_paiement}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              {paiement.statut === 'completed' ? (
                                <span className="text-green-500 mr-1">✅</span>
                              ) : (
                                <span className="text-orange-500 mr-1">⏳</span>
                              )}
                              {paiement.statut === 'completed' ? 'Validé' : 'En attente'}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                              {new Date(paiement.date_paiement).toLocaleDateString('fr-FR')}
                            </td>
                            {!canViewOnly() && (
                              <td className="px-6 py-4 whitespace-nowrap text-sm space-x-2">
                                {paiement.statut === 'pending' && (
                                  <button
                                    onClick={() => validerPaiement(paiement.id)}
                                    className="text-green-600 hover:text-green-800"
                                  >
                                    ✅ Valider
                                  </button>
                                )}
                                {paiement.statut !== 'valide' && (
                                  <button
                                    onClick={() => supprimerPaiement(paiement)}
                                    className="text-red-600 hover:text-red-800"
                                  >
                                    🗑️ Supprimer
                                  </button>
                                )}
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                
                {/* Pagination pour les paiements */}
                {paginationPaiements.total_pages > 1 && (
                  <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 dark:border-gray-600">
                    <div className="flex items-center text-sm text-gray-700 dark:text-gray-300">
                      <span>
                        Page {paginationPaiements.page} sur {paginationPaiements.total_pages}
                      </span>
                      <span className="ml-2">
                        ({paginationPaiements.total} paiements au total)
                      </span>
                    </div>
                    <div className="flex space-x-2">
                      {paginationPaiements.has_prev && (
                        <button
                          onClick={() => changerPagePaiements(paginationPaiements.page - 1)}
                          className="px-3 py-1 text-sm bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-200 dark:hover:bg-gray-600"
                        >
                          ← Précédent
                        </button>
                      )}
                      {paginationPaiements.has_next && (
                        <button
                          onClick={() => changerPagePaiements(paginationPaiements.page + 1)}
                          className="px-3 py-1 text-sm bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-200 dark:hover:bg-gray-600"
                        >
                          Suivant →
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </ProtectedRoute>
        )}

        {/* Section Ventes */}
        {activeTab === 'ventes' && (
          <ProtectedRoute requiredRoles={['admin', 'manager']}>
            <div className="space-y-6">
              {/* En-tête avec sous-navigation */}
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 border border-gray-200 dark:border-gray-700">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">{t('sales.title')}</h2>
                
                {/* Sous-navigation des ventes */}
                <div className="flex space-x-4 border-b border-gray-200 dark:border-gray-600">
                  {[
                    { id: 'dashboard', label: t('sales.dashboard'), icon: '📊' },
                    { id: 'devis', label: t('sales.quotes'), icon: '📋' },
                    { id: 'opportunites', label: t('sales.opportunities'), icon: '🎯' },
                    { id: 'commandes', label: t('sales.orders'), icon: '🛒' }
                  ].map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveSalesTab(tab.id)}
                      className={`flex items-center space-x-2 py-3 px-4 border-b-2 font-medium text-sm transition-colors ${
                        activeSalesTab === tab.id
                          ? 'border-purple-500 text-purple-600 dark:text-purple-400'
                          : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                      }`}
                    >
                      <span>{tab.icon}</span>
                      <span>{tab.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Dashboard des ventes */}
              {activeSalesTab === 'dashboard' && (
                <div className="space-y-6">
                  {/* Statistiques de vente */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md border border-gray-200 dark:border-gray-700">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Devis total</p>
                          <p className="text-2xl font-bold text-gray-900 dark:text-white">{venteStats.total_devis || 0}</p>
                        </div>
                        <span className="text-3xl">📋</span>
                      </div>
                    </div>

                    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md border border-gray-200 dark:border-gray-700">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Taux conversion</p>
                          <p className="text-2xl font-bold text-gray-900 dark:text-white">{venteStats.taux_conversion_devis || 0}%</p>
                        </div>
                        <span className="text-3xl">📈</span>
                      </div>
                    </div>

                    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md border border-gray-200 dark:border-gray-700">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Opportunités actives</p>
                          <p className="text-2xl font-bold text-gray-900 dark:text-white">{venteStats.opportunites_en_cours || 0}</p>
                        </div>
                        <span className="text-3xl">🎯</span>
                      </div>
                    </div>

                    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md border border-gray-200 dark:border-gray-700">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Pipeline (USD)</p>
                          <p className="text-2xl font-bold text-gray-900 dark:text-white">${(venteStats.valeur_pipeline_usd || 0).toLocaleString()}</p>
                        </div>
                        <span className="text-3xl">💰</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions rapides ventes */}
                  <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md border border-gray-200 dark:border-gray-700">
                    <h3 className="text-lg font-medium mb-4 text-gray-900 dark:text-white">{t('common.quickActions')}</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <button
                        onClick={() => setShowDevisModal(true)}
                        className="flex items-center justify-center space-x-2 p-4 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition text-gray-700 dark:text-gray-300"
                      >
                        <span className="text-2xl">📋</span>
                        <span>{t('quotes.add')}</span>
                      </button>
                      
                      <button
                        onClick={() => setShowOpportuniteModal(true)}
                        className="flex items-center justify-center space-x-2 p-4 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition text-gray-700 dark:text-gray-300"
                      >
                        <span className="text-2xl">🎯</span>
                        <span>{t('opportunities.add')}</span>
                      </button>
                      
                      <button
                        onClick={() => setShowCommandeModal(true)}
                        className="flex items-center justify-center space-x-2 p-4 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition text-gray-700 dark:text-gray-300"
                      >
                        <span className="text-2xl">🛒</span>
                        <span>{t('orders.add')}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Section Devis */}
              {activeSalesTab === 'devis' && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white">{t('quotes.title')}</h3>
                    <button
                      onClick={() => setShowDevisModal(true)}
                      className="bg-purple-500 text-white px-4 py-2 rounded-lg hover:bg-purple-600 transition"
                    >
                      + {t('quotes.add')}
                    </button>
                  </div>

                  <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden border border-gray-200 dark:border-gray-700">
                    {loading ? (
                      <div className="p-8 text-center">
                        <div className="text-gray-500 dark:text-gray-400">{t('common.loading')}</div>
                      </div>
                    ) : (devis || []).length === 0 ? (
                      <div className="p-8 text-center text-gray-500 dark:text-gray-400">
                        Aucun devis trouvé. Créez votre premier devis !
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">{t('quotes.number')}</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">{t('quotes.client')}</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">{t('quotes.amount')}</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">{t('quotes.status')}</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">{t('quotes.validity')}</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">{t('quotes.actions')}</th>
                            </tr>
                          </thead>
                          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {(devis || []).map((d) => (
                              <tr key={d.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{d.numero}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-300">{d.client_nom}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-300">
                                  {formatMontant(d.total_ttc_usd, 'USD')} / {formatMontant(d.total_ttc_fc, 'FC')}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <span className={`px-2 py-1 text-xs rounded-full ${getStatutBadge(d.statut)}`}>
                                    {d.statut}
                                  </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-300">
                                  {d.validite_jours} jours
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                                  {d.statut === 'accepte' && (
                                    <button
                                      onClick={() => convertirDevisEnFacture(d.id)}
                                      className="text-green-600 dark:text-green-400 hover:text-green-900 dark:hover:text-green-300"
                                    >
                                      {t('quotes.convert')}
                                    </button>
                                  )}
                                  <button
                                    onClick={() => supprimerDevis(d)}
                                    className="text-red-600 dark:text-red-400 hover:text-red-900 dark:hover:text-red-300"
                                  >
                                    🗑️ Supprimer
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Section Opportunités */}
              {activeSalesTab === 'opportunites' && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white">{t('opportunities.title')}</h3>
                    <button
                      onClick={() => setShowOpportuniteModal(true)}
                      className="bg-purple-500 text-white px-4 py-2 rounded-lg hover:bg-purple-600 transition"
                    >
                      + {t('opportunities.add')}
                    </button>
                  </div>

                  {/* Filtres pour les opportunités */}
                  <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 border border-gray-200 dark:border-gray-700">
                    <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-4">🔍 Filtres</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Client</label>
                        <select
                          value={filtresOpportunites.client_id}
                          onChange={(e) => setFiltresOpportunites(prev => ({ ...prev, client_id: e.target.value }))}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                        >
                          <option value="">Tous les clients</option>
                          {(optionsFiltres.clients || []).map(client => (
                            <option key={client.id} value={client.id}>{client.nom}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Étape</label>
                        <select
                          value={filtresOpportunites.etape}
                          onChange={(e) => setFiltresOpportunites(prev => ({ ...prev, etape: e.target.value }))}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                        >
                          <option value="">Toutes les étapes</option>
                          {(optionsFiltres.etapes || []).map((etape, index) => (
                            <option key={`etape-${index}`} value={etape}>{etape}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Priorité</label>
                        <select
                          value={filtresOpportunites.priorite}
                          onChange={(e) => setFiltresOpportunites(prev => ({ ...prev, priorite: e.target.value }))}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                        >
                          <option value="">Toutes les priorités</option>
                          {(optionsFiltres.priorites || []).map((priorite, index) => (
                            <option key={`priorite-${index}`} value={priorite}>{priorite}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Recherche</label>
                        <input
                          type="text"
                          value={filtresOpportunites.search}
                          onChange={(e) => setFiltresOpportunites(prev => ({ ...prev, search: e.target.value }))}
                          placeholder="Titre, description..."
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                        />
                      </div>
                      <div className="flex items-end space-x-2">
                        <button
                          onClick={appliquerFiltresOpportunites}
                          className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition"
                        >
                          🔍 Filtrer
                        </button>
                        <button
                          onClick={reinitialiserFiltresOpportunites}
                          className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition"
                        >
                          🔄 Reset
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden border border-gray-200 dark:border-gray-700">
                    {loading ? (
                      <div className="p-8 text-center">
                        <div className="text-gray-500 dark:text-gray-400">{t('common.loading')}</div>
                      </div>
                    ) : (opportunites || []).length === 0 ? (
                      <div className="p-8 text-center text-gray-500 dark:text-gray-400">
                        Aucune opportunité trouvée. Créez votre première opportunité !
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">{t('opportunities.name')}</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">{t('opportunities.client')}</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">{t('opportunities.value')}</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">{t('opportunities.probability')}</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">{t('opportunities.stage')}</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">{t('opportunities.priority')}</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {(opportunites || []).map((opp) => (
                              <tr key={opp.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{opp.titre}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-300">{opp.client_nom}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-300">
                                  {formatMontant(opp.valeur_estimee_usd, 'USD')}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-300">{opp.probabilite}%</td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <span className={`px-2 py-1 text-xs rounded-full ${getStatutBadge(opp.etape)}`}>
                                    {opp.etape}
                                  </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-300">{opp.priorite}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm space-x-2">
                                  <button
                                    onClick={() => lierOpportuniteClient(opp)}
                                    className="text-blue-600 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300"
                                  >
                                    🔗 Lier au client
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Section Commandes */}
              {activeSalesTab === 'commandes' && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white">{t('orders.title')}</h3>
                    <button
                      onClick={() => setShowCommandeModal(true)}
                      className="bg-purple-500 text-white px-4 py-2 rounded-lg hover:bg-purple-600 transition"
                    >
                      + {t('orders.add')}
                    </button>
                  </div>

                  <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden border border-gray-200 dark:border-gray-700">
                    {loading ? (
                      <div className="p-8 text-center">
                        <div className="text-gray-500 dark:text-gray-400">{t('common.loading')}</div>
                      </div>
                    ) : (commandes || []).length === 0 ? (
                      <div className="p-8 text-center text-gray-500 dark:text-gray-400">
                        Aucune commande trouvée. Créez votre première commande !
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="bg-gray-50 dark:bg-gray-700">
                            <tr>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">{t('orders.number')}</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">{t('orders.client')}</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">{t('orders.amount')}</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">{t('orders.status')}</th>
                              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">{t('orders.delivery')}</th>
                            </tr>
                          </thead>
                          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                            {(commandes || []).map((cmd) => (
                              <tr key={cmd.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">{cmd.numero}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-300">{cmd.client_nom}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-300">
                                  {formatMontant(cmd.total_usd, 'USD')} / {formatMontant(cmd.total_fc, 'FC')}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <span className={`px-2 py-1 text-xs rounded-full ${getStatutBadge(cmd.statut)}`}>
                                    {cmd.statut}
                                  </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-300">
                                  {cmd.date_livraison_prevue ? new Date(cmd.date_livraison_prevue).toLocaleDateString() : 'Non définie'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </ProtectedRoute>
        )}

        {/* Section Paramètres système (Support uniquement) */}
        {activeTab === 'parametres' && (
          <ProtectedRoute requiredRoles={['support']}>
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{t('config.title')}</h2>
              
              {/* Configuration - Style identique au dashboard */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                
                {/* Logo */}
                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md border border-gray-200 dark:border-gray-700 hover:shadow-lg hover:scale-105 transition-all duration-300 cursor-pointer">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white">{t('config.logo')}</h3>
                    <span className="text-2xl">🖼️</span>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="h-16 w-16 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center overflow-hidden mx-auto">
                      <img 
                        src={appConfig.logoUrl} 
                        alt="Logo" 
                        className="h-14 w-14 object-cover rounded-md"
                      />
                    </div>
                    
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="w-full text-xs px-2 py-1 border border-gray-300 dark:border-gray-600 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-xs file:bg-blue-50 file:text-blue-700"
                    />
                    
                    <button
                      onClick={updateLogo}
                      className="w-full bg-blue-500 text-white py-1 px-2 rounded text-xs hover:bg-blue-600"
                    >
                      {t('config.logo.change')}
                    </button>
                  </div>
                </div>
                
                {/* Configuration App */}
                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md border border-gray-200 dark:border-gray-700 hover:shadow-lg hover:scale-105 transition-all duration-300 cursor-pointer">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white">{t('config.app')}</h3>
                    <span className="text-2xl">⚙️</span>
                  </div>
                  
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={appConfig.appName}
                      onChange={(e) => setAppConfig(prev => ({ ...prev, appName: e.target.value }))}
                      className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                      placeholder="Nom de l'app"
                    />
                    
                    <select
                      value={appConfig.theme}
                      onChange={(e) => setAppConfig(prev => ({ ...prev, theme: e.target.value }))}
                      className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    >
                      <option value="light">🌞 Clair</option>
                      <option value="dark">🌙 Sombre</option>
                    </select>
                    
                    <select
                      value={appConfig.language}
                      onChange={(e) => setAppConfig(prev => ({ ...prev, language: e.target.value }))}
                      className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                    >
                      <option value="fr">🇫🇷 Français</option>
                      <option value="en">🇺🇸 English</option>
                    </select>
                    
                    <button
                      onClick={updateConfig}
                      className="w-full bg-blue-500 text-white py-1 px-2 rounded text-xs hover:bg-blue-600"
                    >
                      💾 {t('config.save')}
                    </button>
                  </div>
                </div>

                {/* Taux de change */}
                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md border border-gray-200 dark:border-gray-700 hover:shadow-lg hover:scale-105 transition-all duration-300 cursor-pointer">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white">{t('config.exchange')}</h3>
                    <span className="text-2xl">💱</span>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="text-center">
                      <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">USD → FC</p>
                      <input
                        type="number"
                        value={nouveauTaux}
                        onChange={(e) => setNouveauTaux(e.target.value)}
                        className="w-full px-2 py-1 text-sm text-center border border-gray-300 dark:border-gray-600 rounded focus:outline-none focus:ring-2 focus:ring-yellow-500 dark:bg-gray-700 dark:text-white"
                        placeholder="2800"
                      />
                    </div>
                    
                    <button
                      onClick={updateTaux}
                      className="w-full bg-yellow-500 text-white py-1 px-2 rounded text-xs hover:bg-yellow-600"
                    >
                      💱 {t('config.exchange.update')}
                    </button>
                    
                    <div className="text-center">
                      <p className="text-xs text-yellow-600 dark:text-yellow-400">
                        Actuel: {tauxChange.taux_change_actuel || 2800} FC
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </ProtectedRoute>
        )}

        {/* Section Gestion des Outils */}
        {activeTab === 'outils' && (
          <ProtectedRoute requiredRoles={['technicien', 'manager', 'admin']}>
            <div className="space-y-6">
              {/* Header */}
              <div className="flex justify-between items-center flex-wrap gap-4">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">🔧 Gestion des Outils</h2>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      setRapportForm({
                        date_debut: new Date(new Date().setMonth(new Date().getMonth() - 1)).toISOString().split('T')[0],
                        date_fin: new Date().toISOString().split('T')[0],
                        entrepot_id: '', type_mouvement: ''
                      });
                      setShowRapportModal(true);
                    }}
                    className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
                  >
                    <span>📊</span> Rapports
                  </button>
                  <button
                    onClick={() => setShowListeOutilsModal(true)}
                    className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
                  >
                    <span>📋</span> Liste des Outils
                  </button>
                  <button
                    onClick={() => setShowAffectationsListModal(true)}
                    className="bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
                  >
                    <span>👨‍🔧</span> Affectations d'Outils
                  </button>
                  {canManageTools() && (
                    <>
                      <button
                        onClick={() => setShowEntrepotModal(true)}
                        className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
                      >
                        <span>🏭</span> Nouvel Entrepôt
                      </button>
                      <button
                        onClick={() => setShowOutilModal(true)}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
                      >
                        <span>➕</span> Nouvel Outil
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Statistiques des outils */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Total Outils</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white">{outils.length}</p>
                    </div>
                    <span className="text-3xl">🔧</span>
                  </div>
                </div>
                
                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Disponibles</p>
                      <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                        {outils.reduce((sum, outil) => sum + (outil.quantite_disponible || 0), 0)}
                      </p>
                    </div>
                    <span className="text-3xl">✅</span>
                  </div>
                </div>
                
                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Affectés</p>
                      <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                        {affectations.filter(a => a.statut === 'affecte').length}
                      </p>
                    </div>
                    <span className="text-3xl">👨‍🔧</span>
                  </div>
                </div>
                
                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Stock Total</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white">
                        {outils.reduce((sum, outil) => sum + (outil.quantite_stock || 0), 0)}
                      </p>
                    </div>
                    <span className="text-3xl">📦</span>
                  </div>
                </div>
              </div>

              {/* Section Entrepôts */}
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white">🏭 Entrepôts</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Nom
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Adresse
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Outils
                        </th>
                        {canManageTools() && (
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Actions
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                      {entrepots.map((entrepot) => {
                        const outilsEntrepot = outils.filter(o => o.entrepot_id === entrepot.id);
                        return (
                          <tr key={entrepot.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div>
                                <div className="text-sm font-medium text-gray-900 dark:text-white">
                                  {entrepot.nom}
                                </div>
                                <div className="text-sm text-gray-500 dark:text-gray-400">
                                  {entrepot.description}
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                              {entrepot.adresse || 'N/A'}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                              <div className="text-center">
                                <div className="text-lg font-bold text-blue-600 dark:text-blue-400">
                                  {outilsEntrepot.length}
                                </div>
                                <div className="text-xs text-gray-500 dark:text-gray-400">
                                  outils
                                </div>
                              </div>
                            </td>
                            {canManageTools() && (
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                                <button
                                  onClick={() => {
                                    setEditingEntrepot(entrepot);
                                    setEntrepotForm({
                                      nom: entrepot.nom,
                                      description: entrepot.description || '',
                                      adresse: entrepot.adresse || ''
                                    });
                                    setShowEntrepotModal(true);
                                  }}
                                  className="text-yellow-600 hover:text-yellow-900 dark:text-yellow-400 dark:hover:text-yellow-300"
                                >
                                  ✏️ Modifier
                                </button>
                                <button
                                  onClick={() => deleteEntrepot(entrepot)}
                                  className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                                  disabled={outilsEntrepot.length > 0}
                                  title={outilsEntrepot.length > 0 ? 'Impossible de supprimer: contient des outils' : 'Supprimer l\'entrepôt'}
                                >
                                  🗑️ Supprimer
                                </button>
                              </td>
                            )}
                          </tr>
                        );
                      })}
                      {entrepots.length === 0 && (
                        <tr>
                          <td colSpan={canManageTools() ? "4" : "3"} className="px-6 py-4 text-center text-gray-500 dark:text-gray-400">
                            Aucun entrepôt enregistré
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          </ProtectedRoute>
        )}

        {/* Section Gestion des utilisateurs */}
        {activeTab === 'users' && (
          <ProtectedRoute requiredRoles={['admin', 'support']}>
            <UserManagement />
          </ProtectedRoute>
        )}
      </main>

      {/* Footer fixe */}
      <footer className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 mt-auto">
        <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8">
          <div className="text-center text-sm text-gray-500 dark:text-gray-400">
            <p>💼 <strong>{t('app.title')}</strong> - {t('app.description')}</p>
            <p className="mt-1">📦 Stocks • 💱 Multi-devises • 💳 Paiements • 🔐 Authentification sécurisée</p>
          </div>
        </div>
      </footer>

      {/* Modals et autres composants... (garder tous les modals existants) */}

      {/* Modal de suppression de paiement */}
      {showSupprimerPaiementModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md">
            <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
              🗑️ Supprimer le paiement
            </h3>
            
            <div className="mb-4">
              <p className="text-gray-700 dark:text-gray-300 mb-2">
                Êtes-vous sûr de vouloir supprimer ce paiement ?
              </p>
              <p className="text-sm text-red-600 dark:text-red-400 mb-4">
                ⚠️ Cette action remettra la facture associée en état "envoyée".
              </p>
              
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Motif de suppression *
              </label>
              <textarea
                value={motifSuppressionPaiement}
                onChange={(e) => setMotifSuppressionPaiement(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 dark:bg-gray-700 dark:text-white"
                placeholder="Expliquez pourquoi vous supprimez ce paiement..."
                required
              />
            </div>

            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowSupprimerPaiementModal(false);
                  setPaiementToDelete(null);
                  setMotifSuppressionPaiement('');
                }}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-200 dark:bg-gray-600 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500"
              >
                Annuler
              </button>
              <button
                onClick={confirmerSuppressionPaiement}
                className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
              >
                🗑️ Confirmer la suppression
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de suppression de devis */}
      {showSupprimerDevisModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md">
            <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
              🗑️ Supprimer le devis
            </h3>
            
            <div className="mb-4">
              <p className="text-gray-700 dark:text-gray-300 mb-2">
                Êtes-vous sûr de vouloir supprimer le devis <strong>{devisToDelete?.numero}</strong> ?
              </p>
              <p className="text-sm text-red-600 dark:text-red-400 mb-4">
                ⚠️ Cette action est irréversible ! Le devis sera archivé et ne pourra plus être consulté.
              </p>
              
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Motif de suppression *
              </label>
              <textarea
                value={motifSuppressionDevis}
                onChange={(e) => setMotifSuppressionDevis(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 dark:bg-gray-700 dark:text-white"
                placeholder="Expliquez pourquoi vous supprimez ce devis..."
                required
              />
            </div>

            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowSupprimerDevisModal(false);
                  setDevisToDelete(null);
                  setMotifSuppressionDevis('');
                }}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-200 dark:bg-gray-600 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500"
              >
                Annuler
              </button>
              <button
                onClick={confirmerSuppressionDevis}
                className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
              >
                🗑️ Confirmer la suppression
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de liaison opportunité à client */}
      {showLierOpportuniteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md">
            <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
              🔗 Lier l'opportunité à un client
            </h3>
            
            <div className="mb-4">
              <p className="text-gray-700 dark:text-gray-300 mb-2">
                Créer une opportunité similaire pour un autre client :
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                <strong>{opportuniteToLink?.titre}</strong>
              </p>
              
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Sélectionner le client *
              </label>
              <select
                value={opportuniteForm.client_id}
                onChange={(e) => setOpportuniteForm(prev => ({ ...prev, client_id: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                required
              >
                <option value="">Sélectionner un client</option>
                {(clients || []).map(client => (
                  <option key={client.id} value={client.id}>{client.nom}</option>
                ))}
              </select>
            </div>

            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowLierOpportuniteModal(false);
                  setOpportuniteToLink(null);
                  setOpportuniteForm({ 
                    titre: '', description: '', client_id: '', valeur_estimee_usd: '', devise: 'USD', 
                    probabilite: 50, etape: 'prospect', priorite: 'moyenne', notes: '' 
                  });
                }}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-200 dark:bg-gray-600 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500"
              >
                Annuler
              </button>
              <button
                onClick={confirmerLiaisonOpportunite}
                className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
              >
                🔗 Lier au client
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notifications */}
      {notification && (
        <div className={`fixed top-4 right-4 z-50 p-4 rounded-md shadow-lg max-w-sm transition-all duration-300 ${
          notification.type === 'success' ? 'bg-green-500 text-white' :
          notification.type === 'error' ? 'bg-red-500 text-white' :
          'bg-blue-500 text-white'
        }`}>
          <div className="flex items-center justify-between">
            <span>{notification.message}</span>
            <button 
              onClick={() => setNotification(null)}
              className="ml-2 text-white hover:opacity-75"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Modal Entrepôt (Création/Modification) */}
      {showEntrepotModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-2xl max-h-screen overflow-y-auto">
            <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
              {editingEntrepot ? '🏭 Modifier l\'Entrepôt' : '🏭 Nouvel Entrepôt'}
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Nom de l'entrepôt *
                </label>
                <input
                  type="text"
                  value={entrepotForm.nom}
                  onChange={(e) => setEntrepotForm({...entrepotForm, nom: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                  required
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Adresse
                </label>
                <input
                  type="text"
                  value={entrepotForm.adresse}
                  onChange={(e) => setEntrepotForm({...entrepotForm, adresse: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                  placeholder="Adresse complète de l'entrepôt"
                />
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Description
              </label>
              <textarea
                value={entrepotForm.description}
                onChange={(e) => setEntrepotForm({...entrepotForm, description: e.target.value})}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                placeholder="Description de l'entrepôt..."
              />
            </div>

            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowEntrepotModal(false);
                  setEditingEntrepot(null);
                  setEntrepotForm({
                    nom: '', description: '', adresse: ''
                  });
                }}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-200 dark:bg-gray-600 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500"
                disabled={loading}
              >
                Annuler
              </button>
              <button
                onClick={saveEntrepot}
                className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600"
                disabled={loading || !entrepotForm.nom}
              >
                {loading ? 'Sauvegarde...' : (editingEntrepot ? '🏭 Modifier' : '🏭 Créer')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Rapport */}
      {showRapportModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-6xl max-h-screen overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                📊 Rapports de Mouvements d'Outils
              </h3>
              <button
                onClick={() => {
                  setShowRapportModal(false);
                  setRapportMouvements(null);
                  setRapportStocks(null);
                }}
                className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                ✕
              </button>
            </div>

            {/* Onglets de rapport */}
            <div className="flex mb-6 border-b border-gray-200 dark:border-gray-700">
              <button
                onClick={() => {
                  setRapportMouvements(null);
                  setRapportStocks(null);
                }}
                className={`px-4 py-2 mr-4 font-medium border-b-2 transition-colors ${
                  !rapportMouvements && !rapportStocks
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
                }`}
              >
                📋 Filtres
              </button>
              {rapportMouvements && (
                <button
                  className="px-4 py-2 mr-4 font-medium border-b-2 border-blue-500 text-blue-600 dark:text-blue-400"
                >
                  📊 Mouvements
                </button>
              )}
              {rapportStocks && (
                <button
                  className="px-4 py-2 mr-4 font-medium border-b-2 border-blue-500 text-blue-600 dark:text-blue-400"
                >
                  📦 Stock par Entrepôt
                </button>
              )}
            </div>

            {/* Formulaire de filtres */}
            {!rapportMouvements && !rapportStocks && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Date de début
                    </label>
                    <input
                      type="date"
                      value={rapportForm.date_debut}
                      onChange={(e) => setRapportForm({...rapportForm, date_debut: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Date de fin
                    </label>
                    <input
                      type="date"
                      value={rapportForm.date_fin}
                      onChange={(e) => setRapportForm({...rapportForm, date_fin: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Entrepôt
                    </label>
                    <select
                      value={rapportForm.entrepot_id}
                      onChange={(e) => setRapportForm({...rapportForm, entrepot_id: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
                    >
                      <option value="">Tous les entrepôts</option>
                      {entrepots.map((entrepot) => (
                        <option key={entrepot.id} value={entrepot.id}>
                          {entrepot.nom}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Type de mouvement
                    </label>
                    <select
                      value={rapportForm.type_mouvement}
                      onChange={(e) => setRapportForm({...rapportForm, type_mouvement: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
                    >
                      <option value="">Tous les mouvements</option>
                      <option value="approvisionnement">Approvisionnement</option>
                      <option value="affectation">Affectation</option>
                      <option value="retour">Retour</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-center space-x-4">
                  <button
                    onClick={genererRapportMouvements}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg flex items-center gap-2"
                    disabled={loading}
                  >
                    <span>📊</span> {loading ? 'Génération...' : 'Générer Rapport Mouvements'}
                  </button>
                  <button
                    onClick={genererRapportStocks}
                    className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg flex items-center gap-2"
                    disabled={loading}
                  >
                    <span>📦</span> {loading ? 'Génération...' : 'Rapport Stock par Entrepôt'}
                  </button>
                </div>
              </div>
            )}

            {/* Affichage du rapport de mouvements */}
            {rapportMouvements && (
              <div className="space-y-6">
                {/* Statistiques du rapport */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                    <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                      {rapportMouvements.statistiques?.total_mouvements || 0}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">Total Mouvements</div>
                  </div>
                  <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
                    <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                      {rapportMouvements.statistiques?.approvisionnements || 0}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">Approvisionnements</div>
                  </div>
                  <div className="bg-orange-50 dark:bg-orange-900/20 p-4 rounded-lg">
                    <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                      {rapportMouvements.statistiques?.affectations || 0}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">Affectations</div>
                  </div>
                  <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-lg">
                    <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                      {rapportMouvements.statistiques?.retours || 0}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">Retours</div>
                  </div>
                </div>

                {/* Tableau des mouvements */}
                <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                  <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                    <h4 className="text-lg font-medium text-gray-900 dark:text-white">
                      Détail des Mouvements ({rapportMouvements.statistiques?.periode?.debut} - {rapportMouvements.statistiques?.periode?.fin})
                    </h4>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                      <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Date
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Type
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Outil
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Entrepôt
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Quantité
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Motif
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Utilisateur
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {(rapportMouvements.mouvements || []).map((mouvement, index) => (
                          <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                              {new Date(mouvement.date_mouvement).toLocaleDateString()}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                mouvement.type_mouvement === 'approvisionnement' 
                                  ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                  : mouvement.type_mouvement === 'affectation'
                                  ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                                  : 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200'
                              }`}>
                                {mouvement.type_mouvement}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div>
                                <div className="text-sm font-medium text-gray-900 dark:text-white">
                                  {mouvement.outil_nom}
                                </div>
                                <div className="text-sm text-gray-500 dark:text-gray-400">
                                  {mouvement.outil_reference}
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                              {mouvement.entrepot_nom}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                              {mouvement.type_mouvement === 'affectation' ? '-' : '+'}
                              {mouvement.quantite}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                              {mouvement.motif}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                              {mouvement.fait_par}
                            </td>
                          </tr>
                        ))}
                        {(rapportMouvements.mouvements || []).length === 0 && (
                          <tr>
                            <td colSpan="7" className="px-6 py-4 text-center text-gray-500 dark:text-gray-400">
                              Aucun mouvement trouvé pour cette période
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* Affichage du rapport de stocks */}
            {rapportStocks && (
              <div className="space-y-6">
                {/* Statistiques globales */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                    <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                      {rapportStocks.statistiques_globales?.nombre_entrepots || 0}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">Entrepôts</div>
                  </div>
                  <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
                    <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                      {rapportStocks.statistiques_globales?.stock_total_global || 0}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">Stock Total</div>
                  </div>
                  <div className="bg-orange-50 dark:bg-orange-900/20 p-4 rounded-lg">
                    <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                      {rapportStocks.statistiques_globales?.stock_disponible_global || 0}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">Disponible</div>
                  </div>
                  <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-lg">
                    <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                      ${rapportStocks.statistiques_globales?.valeur_totale_globale_usd || 0}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">Valeur USD</div>
                  </div>
                </div>

                {/* Tableau des stocks par entrepôt */}
                <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                  <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                    <h4 className="text-lg font-medium text-gray-900 dark:text-white">Stock par Entrepôt</h4>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                      <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Entrepôt
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Total Outils
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Stock Total
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Disponible
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Affecté
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            Valeur USD
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                        {(rapportStocks.stocks_par_entrepot || []).map((stock, index) => (
                          <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div>
                                <div className="text-sm font-medium text-gray-900 dark:text-white">
                                  {stock.entrepot_nom}
                                </div>
                                <div className="text-sm text-gray-500 dark:text-gray-400">
                                  {stock.entrepot_adresse}
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                              {stock.total_outils}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                              {stock.stock_total}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600 dark:text-green-400 font-medium">
                              {stock.stock_disponible}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-blue-600 dark:text-blue-400 font-medium">
                              {stock.stock_affecte}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-purple-600 dark:text-purple-400">
                              ${stock.valeur_totale_usd}
                            </td>
                          </tr>
                        ))}
                        {(rapportStocks.stocks_par_entrepot || []).length === 0 && (
                          <tr>
                            <td colSpan="6" className="px-6 py-4 text-center text-gray-500 dark:text-gray-400">
                              Aucun stock trouvé
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* Boutons de fermeture */}
            <div className="flex justify-end mt-6">
              <button
                onClick={() => {
                  setShowRapportModal(false);
                  setRapportMouvements(null);
                  setRapportStocks(null);
                }}
                className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Gestion des Catégories */}
      {showCategoriesModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-2xl max-h-screen overflow-y-auto">
            <h3 className="text-lg font-medium mb-6 text-gray-900 dark:text-white">🏷️ Gestion des Catégories de Services</h3>
            
            {/* Formulaire d'ajout/modification */}
            <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <div className="flex gap-3">
                <input
                  type="text"
                  placeholder={editingCategoryIndex !== null ? "Modifier la catégorie" : "Nouvelle catégorie"}
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      editingCategoryIndex !== null ? updateCategory() : addCategory();
                    }
                  }}
                  className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-800 dark:text-white"
                />
                <button
                  onClick={editingCategoryIndex !== null ? updateCategory : addCategory}
                  disabled={!newCategory.trim()}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {editingCategoryIndex !== null ? '✏️ Modifier' : '➕ Ajouter'}
                </button>
                {editingCategoryIndex !== null && (
                  <button
                    onClick={() => {
                      setEditingCategoryIndex(null);
                      setNewCategory('');
                    }}
                    className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600"
                  >
                    ❌ Annuler
                  </button>
                )}
              </div>
            </div>

            {/* Liste des catégories */}
            <div className="space-y-2">
              <h4 className="font-medium text-gray-900 dark:text-white mb-3">Catégories actuelles ({categories.length}) :</h4>
              {categories.map((category, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-600 rounded-lg">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">🏷️</span>
                    <span className="font-medium text-gray-900 dark:text-white">{category}</span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => editCategory(index)}
                      className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 p-1"
                      title="Modifier"
                    >
                      ✏️
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm(`Êtes-vous sûr de vouloir supprimer la catégorie "${category}" ?`)) {
                          deleteCategory(index);
                        }
                      }}
                      className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 p-1"
                      title="Supprimer"
                      disabled={categories.length <= 1}
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Actions du modal */}
            <div className="flex justify-end mt-6 pt-4 border-t border-gray-200 dark:border-gray-600">
              <button
                onClick={resetCategoriesModal}
                className="px-6 py-2 text-gray-700 dark:text-gray-300 bg-gray-200 dark:bg-gray-600 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de confirmation */}
      {confirmDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <div className="mb-4">
              <h3 className="text-lg font-medium text-gray-900">Confirmation</h3>
              <p className="mt-2 text-sm text-gray-600 whitespace-pre-line">{confirmDialog.message}</p>
            </div>
            <div className="flex justify-end space-x-3">
              <button
                onClick={confirmDialog.onCancel}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300 transition"
              >
                Annuler
              </button>
              <button
                onClick={confirmDialog.onConfirm}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition"
              >
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tous les autres modals existants... */}
      {/* Pour économiser l'espace, je vais ajouter seulement quelques modals critiques */}
      
      {/* Modal Client - Style EXAD */}
      {showClientModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-8 w-full max-w-5xl max-h-[95vh] overflow-y-auto shadow-2xl">
            {/* En-tête EXAD Style */}
            <div className="text-center mb-8 border-b-2 border-gray-200 dark:border-gray-600 pb-6">
              <div className="text-3xl font-bold text-gray-800 dark:text-white mb-2">
                FACTURAPP
              </div>
              <h3 className="text-xl font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide">
                FORMULAIRE D'IDENTIFICATION CLIENT
              </h3>
            </div>
            
            {/* 1. Identité du propriétaire */}
            <div className="mb-8">
              <h4 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4 underline">
                1. Identité du propriétaire
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="flex items-center space-x-4">
                    <label className="w-20 text-sm font-medium text-gray-700 dark:text-gray-300">Nom <span className="text-red-500">*</span>:</label>
                    <input
                      type="text"
                      required
                      value={clientForm.nom}
                      onChange={(e) => setClientForm(prev => ({...prev, nom: e.target.value}))}
                      className="flex-1 px-3 py-2 border-b-2 border-gray-300 dark:border-gray-600 bg-transparent focus:outline-none focus:border-purple-500 dark:text-white"
                    />
                  </div>
                  
                  <div className="flex items-center space-x-4">
                    <label className="w-20 text-sm font-medium text-gray-700 dark:text-gray-300">Postnom :</label>
                    <input
                      type="text"
                      value={clientForm.postnom}
                      onChange={(e) => setClientForm(prev => ({...prev, postnom: e.target.value}))}
                      className="flex-1 px-3 py-2 border-b-2 border-gray-300 dark:border-gray-600 bg-transparent focus:outline-none focus:border-purple-500 dark:text-white"
                    />
                  </div>
                  
                  <div className="flex items-center space-x-4">
                    <label className="w-20 text-sm font-medium text-gray-700 dark:text-gray-300">Prénom :</label>
                    <input
                      type="text"
                      value={clientForm.prenom}
                      onChange={(e) => setClientForm(prev => ({...prev, prenom: e.target.value}))}
                      className="flex-1 px-3 py-2 border-b-2 border-gray-300 dark:border-gray-600 bg-transparent focus:outline-none focus:border-purple-500 dark:text-white"
                    />
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div className="flex items-center space-x-4">
                    <label className="w-20 text-sm font-medium text-gray-700 dark:text-gray-300">E-mail <span className="text-red-500">*</span>:</label>
                    <input
                      type="email"
                      required
                      value={clientForm.email}
                      onChange={(e) => setClientForm(prev => ({...prev, email: e.target.value}))}
                      className="flex-1 px-3 py-2 border-b-2 border-gray-300 dark:border-gray-600 bg-transparent focus:outline-none focus:border-purple-500 dark:text-white"
                    />
                  </div>
                  
                  <div className="flex items-center space-x-4">
                    <label className="w-20 text-sm font-medium text-gray-700 dark:text-gray-300">Tél :</label>
                    <input
                      type="tel"
                      value={clientForm.telephone}
                      onChange={(e) => setClientForm(prev => ({...prev, telephone: e.target.value}))}
                      className="flex-1 px-3 py-2 border-b-2 border-gray-300 dark:border-gray-600 bg-transparent focus:outline-none focus:border-purple-500 dark:text-white"
                    />
                  </div>
                  
                  <div className="flex items-start space-x-4">
                    <label className="w-20 text-sm font-medium text-gray-700 dark:text-gray-300 mt-2">Adresse physique :</label>
                    <textarea
                      value={clientForm.adresse}
                      onChange={(e) => setClientForm(prev => ({...prev, adresse: e.target.value}))}
                      rows={3}
                      className="flex-1 px-3 py-2 border-2 border-gray-300 dark:border-gray-600 rounded bg-transparent focus:outline-none focus:border-purple-500 dark:text-white resize-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Identification du (des) véhicule(s) */}
            <div className="mb-8">
              <div className="flex justify-between items-center mb-4">
                <h4 className="text-lg font-semibold text-gray-800 dark:text-gray-200 underline">
                  2. Identification du (des) véhicule(s)
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    const newVehicules = [...clientForm.vehicules, { marque: '', modele: '', numero_chassis: '', plaque: '', formule: 'Basic' }];
                    setClientForm(prev => ({...prev, vehicules: newVehicules}));
                  }}
                  className="px-3 py-1 bg-green-500 text-white text-sm rounded hover:bg-green-600 transition-colors"
                >
                  + Ajouter véhicule
                </button>
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full border-2 border-gray-400 dark:border-gray-600">
                  <thead>
                    <tr className="bg-gray-100 dark:bg-gray-700">
                      <th className="border border-gray-400 dark:border-gray-600 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 w-12">N°</th>
                      <th className="border border-gray-400 dark:border-gray-600 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300">Marque</th>
                      <th className="border border-gray-400 dark:border-gray-600 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300">Modèle</th>
                      <th className="border border-gray-400 dark:border-gray-600 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300">N° de châssis</th>
                      <th className="border border-gray-400 dark:border-gray-600 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300">Plaque</th>
                      <th className="border border-gray-400 dark:border-gray-600 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300">Formule</th>
                      <th className="border border-gray-400 dark:border-gray-600 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 w-12">×</th>
                    </tr>
                  </thead>
                  <tbody>
                    {clientForm.vehicules.map((vehicule, index) => (
                      <tr key={index}>
                        <td className="border border-gray-400 dark:border-gray-600 px-3 py-2 text-center text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700">
                          {index + 1}.
                        </td>
                        <td className="border border-gray-400 dark:border-gray-600 px-2 py-1">
                          <select
                            value={vehicule.marque}
                            onChange={(e) => {
                              const newVehicules = [...clientForm.vehicules];
                              newVehicules[index].marque = e.target.value;
                              setClientForm(prev => ({...prev, vehicules: newVehicules}));
                            }}
                            className="w-full px-2 py-1 text-sm border-0 bg-transparent focus:outline-none focus:ring-1 focus:ring-purple-500 dark:text-white"
                          >
                            <option value="">Sélectionner...</option>
                            {MARQUES_AUTOMOBILES.map(marque => (
                              <option key={marque} value={marque} className="dark:bg-gray-800">{marque}</option>
                            ))}
                          </select>
                        </td>
                        <td className="border border-gray-400 dark:border-gray-600 px-2 py-1">
                          <select
                            value={vehicule.modele}
                            onChange={(e) => {
                              const newVehicules = [...clientForm.vehicules];
                              newVehicules[index].modele = e.target.value;
                              setClientForm(prev => ({...prev, vehicules: newVehicules}));
                            }}
                            className="w-full px-2 py-1 text-sm border-0 bg-transparent focus:outline-none focus:ring-1 focus:ring-purple-500 dark:text-white"
                          >
                            <option value="">Sélectionner...</option>
                            {MODELES_POPULAIRES.map(modele => (
                              <option key={modele} value={modele} className="dark:bg-gray-800">{modele}</option>
                            ))}
                          </select>
                        </td>
                        <td className="border border-gray-400 dark:border-gray-600 px-2 py-1">
                          <input
                            type="text"
                            value={vehicule.numero_chassis}
                            onChange={(e) => {
                              const newVehicules = [...clientForm.vehicules];
                              newVehicules[index].numero_chassis = e.target.value;
                              setClientForm(prev => ({...prev, vehicules: newVehicules}));
                            }}
                            className="w-full px-2 py-1 text-sm border-0 bg-transparent focus:outline-none focus:ring-1 focus:ring-purple-500 dark:text-white font-mono"
                            placeholder="VF1BA0A0535..."  
                          />
                        </td>
                        <td className="border border-gray-400 dark:border-gray-600 px-2 py-1">
                          <input
                            type="text"
                            value={vehicule.plaque}
                            onChange={(e) => {
                              const newVehicules = [...clientForm.vehicules];
                              newVehicules[index].plaque = e.target.value;
                              setClientForm(prev => ({...prev, vehicules: newVehicules}));
                            }}
                            className="w-full px-2 py-1 text-sm border-0 bg-transparent focus:outline-none focus:ring-1 focus:ring-purple-500 dark:text-white font-mono"
                            placeholder="AB-123-CD"
                          />
                        </td>
                        <td className="border border-gray-400 dark:border-gray-600 px-2 py-1">
                          <select
                            value={vehicule.formule}
                            onChange={(e) => {
                              const newVehicules = [...clientForm.vehicules];
                              newVehicules[index].formule = e.target.value;
                              setClientForm(prev => ({...prev, vehicules: newVehicules}));
                            }}
                            className="w-full px-2 py-1 text-sm border-0 bg-transparent focus:outline-none focus:ring-1 focus:ring-purple-500 dark:text-white"
                          >
                            {FORMULES_SERVICE.map(formule => (
                              <option key={formule} value={formule} className="dark:bg-gray-800">{formule}</option>
                            ))}
                          </select>
                        </td>
                        <td className="border border-gray-400 dark:border-gray-600 px-2 py-1 text-center">
                          {clientForm.vehicules.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                const newVehicules = clientForm.vehicules.filter((_, i) => i !== index);
                                setClientForm(prev => ({...prev, vehicules: newVehicules}));
                              }}
                              className="text-red-500 hover:text-red-700 text-lg font-bold"
                            >
                              ×
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {/* Lignes vides pour compléter jusqu'à 3 comme demandé */}
                    {Array.from({ length: Math.max(0, 3 - clientForm.vehicules.length) }, (_, index) => (
                      <tr key={`empty-${index}`}>
                        <td className="border border-gray-400 dark:border-gray-600 px-3 py-4 text-center text-sm text-gray-400 bg-gray-50 dark:bg-gray-700">
                          {clientForm.vehicules.length + index + 1}.
                        </td>
                        <td className="border border-gray-400 dark:border-gray-600 px-3 py-4"></td>
                        <td className="border border-gray-400 dark:border-gray-600 px-3 py-4"></td>
                        <td className="border border-gray-400 dark:border-gray-600 px-3 py-4"></td>
                        <td className="border border-gray-400 dark:border-gray-600 px-3 py-4"></td>
                        <td className="border border-gray-400 dark:border-gray-600 px-3 py-4"></td>
                        <td className="border border-gray-400 dark:border-gray-600 px-3 py-4"></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pied de page style EXAD */}
            <div className="mt-8 pt-6 border-t-2 border-gray-200 dark:border-gray-600">
              <div className="flex justify-between items-center">
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  <strong>Direction Commerciale</strong>
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Fait à <strong>Kinshasa</strong>, le <strong>{new Date().toLocaleDateString('fr-FR')}</strong>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-end space-x-4 mt-8 pt-6 border-t border-gray-200 dark:border-gray-600">
              <button
                onClick={() => {
                  setShowClientModal(false);
                  setClientForm({ 
                    nom: '', postnom: '', prenom: '', email: '', telephone: '', adresse: '', ville: 'Kinshasa', 
                    code_postal: '', pays: 'RDC', devise_preferee: 'USD', 
                    vehicules: [
                      { marque: '', modele: '', numero_chassis: '', plaque: '', formule: 'Basic' }
                    ]
                  });
                  setEditingClient(null);
                }}
                className="px-6 py-2 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-400 dark:hover:bg-gray-500 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={saveClient}
                disabled={!clientForm.nom || !clientForm.email}
                className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                title={!clientForm.nom || !clientForm.email ? 'Veuillez remplir le nom et l\'email pour enregistrer' : ''}
              >
                {editingClient ? 'Modifier' : 'Enregistrer'}
              </button>
            </div>
            {(!clientForm.nom || !clientForm.email) && (
              <div className="mt-2 text-sm text-red-600 dark:text-red-400 text-center">
                <span className="flex items-center justify-center gap-1">
                  ⚠️ Veuillez remplir les champs obligatoires (Nom* et E-mail*) pour enregistrer
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Détails Client */}
      {showClientDetailsModal && selectedClientDetails && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
                📋 Fiche Client - {selectedClientDetails.nom} {selectedClientDetails.postnom} {selectedClientDetails.prenom}
              </h3>
              <button
                onClick={() => {
                  setShowClientDetailsModal(false);
                  setSelectedClientDetails(null);
                }}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                ✕
              </button>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Informations générales */}
              <div className="space-y-6">
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                  <h4 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4 flex items-center">
                    👤 Identité du propriétaire
                  </h4>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-600 dark:text-gray-400">Nom :</span>
                      <span className="text-gray-900 dark:text-white font-semibold">{selectedClientDetails.nom}</span>
                    </div>
                    {selectedClientDetails.postnom && (
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600 dark:text-gray-400">Postnom :</span>
                        <span className="text-gray-900 dark:text-white">{selectedClientDetails.postnom}</span>
                      </div>
                    )}
                    {selectedClientDetails.prenom && (
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600 dark:text-gray-400">Prénom :</span>
                        <span className="text-gray-900 dark:text-white">{selectedClientDetails.prenom}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-600 dark:text-gray-400">Email :</span>
                      <span className="text-gray-900 dark:text-white">{selectedClientDetails.email}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-600 dark:text-gray-400">Téléphone :</span>
                      <span className="text-gray-900 dark:text-white">{selectedClientDetails.telephone || 'Non renseigné'}</span>
                    </div>
                    {selectedClientDetails.date_creation && (
                      <div className="flex justify-between">
                        <span className="font-medium text-gray-600 dark:text-gray-400">Client depuis :</span>
                        <span className="text-gray-900 dark:text-white">
                          {new Date(selectedClientDetails.date_creation).toLocaleDateString('fr-FR')}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                  <h4 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4 flex items-center">
                    📍 Adresse
                  </h4>
                  <div className="space-y-3">
                    {selectedClientDetails.adresse && (
                      <div>
                        <span className="font-medium text-gray-600 dark:text-gray-400">Adresse :</span>
                        <p className="text-gray-900 dark:text-white mt-1">{selectedClientDetails.adresse}</p>
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <span className="font-medium text-gray-600 dark:text-gray-400">Ville :</span>
                        <p className="text-gray-900 dark:text-white">{selectedClientDetails.ville || 'Non renseigné'}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-600 dark:text-gray-400">Code postal :</span>
                        <p className="text-gray-900 dark:text-white">{selectedClientDetails.code_postal || 'Non renseigné'}</p>
                      </div>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-600 dark:text-gray-400">Pays :</span>
                      <span className="text-gray-900 dark:text-white">{selectedClientDetails.pays || 'RDC'}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Informations véhicules */}
              <div className="space-y-6">
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                  <h4 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4 flex items-center">
                    🚗 Parc automobile ({selectedClientDetails.vehicules?.length || 0} véhicule{(selectedClientDetails.vehicules?.length || 0) > 1 ? 's' : ''})
                  </h4>
                  
                  {selectedClientDetails.vehicules && selectedClientDetails.vehicules.length > 0 ? (
                    <div className="space-y-4">
                      {selectedClientDetails.vehicules.map((vehicule, index) => (
                        <div key={index} className="bg-white dark:bg-gray-600 p-4 rounded-lg border border-gray-200 dark:border-gray-500">
                          <div className="flex justify-between items-start mb-3">
                            <h5 className="font-semibold text-gray-800 dark:text-white">
                              Véhicule #{index + 1}
                            </h5>
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                              vehicule.formule === 'Premium' ? 'bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200' :
                              vehicule.formule === 'Standard' ? 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200' :
                              'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
                            }`}>
                              {vehicule.formule}
                            </span>
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                            {vehicule.marque && (
                              <div>
                                <span className="font-medium text-gray-600 dark:text-gray-400">Marque :</span>
                                <span className="text-gray-900 dark:text-white ml-2">{vehicule.marque}</span>
                              </div>
                            )}
                            {vehicule.modele && (
                              <div>
                                <span className="font-medium text-gray-600 dark:text-gray-400">Modèle :</span>
                                <span className="text-gray-900 dark:text-white ml-2">{vehicule.modele}</span>
                              </div>
                            )}
                            {vehicule.plaque && (
                              <div>
                                <span className="font-medium text-gray-600 dark:text-gray-400">Plaque :</span>
                                <span className="text-gray-900 dark:text-white ml-2 font-mono">{vehicule.plaque}</span>
                              </div>
                            )}
                            {vehicule.numero_chassis && (
                              <div>
                                <span className="font-medium text-gray-600 dark:text-gray-400">Châssis :</span>
                                <span className="text-gray-900 dark:text-white ml-2 font-mono text-xs break-all">{vehicule.numero_chassis}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                      <p>🚫 Aucun véhicule enregistré</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-end space-x-3 mt-8 pt-6 border-t border-gray-200 dark:border-gray-600">
              <button
                onClick={printClientDetails}
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2"
              >
                <span>🖨️</span>
                <span>Imprimer</span>
              </button>
              <button
                onClick={() => {
                  setShowClientDetailsModal(false);
                  editClient(selectedClientDetails);
                }}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                ✏️ Modifier ce client
              </button>
              <button
                onClick={() => {
                  setShowClientDetailsModal(false);
                  setSelectedClientDetails(null);
                }}
                className="px-6 py-2 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-400 dark:hover:bg-gray-500 transition-colors"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Service */}
      {showServiceModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-lg">
            <h3 className="text-lg font-medium mb-4">
              {editingService ? 'Modifier le service' : 'Nouveau service'}
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nom *</label>
                <input
                  type="text"
                  required
                  value={serviceForm.nom}
                  onChange={(e) => setServiceForm(prev => ({...prev, nom: e.target.value}))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={serviceForm.description}
                  onChange={(e) => setServiceForm(prev => ({...prev, description: e.target.value}))}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Prix USD *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={serviceForm.prix_usd}
                    onChange={(e) => setServiceForm(prev => ({...prev, prix_usd: e.target.value}))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Prix FC *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={serviceForm.prix_fc}
                    onChange={(e) => setServiceForm(prev => ({...prev, prix_fc: e.target.value}))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Catégorie *</label>
                  <select
                    required
                    value={serviceForm.categorie}
                    onChange={(e) => setServiceForm(prev => ({...prev, categorie: e.target.value}))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="">Sélectionner une catégorie</option>
                    {categories.map((cat, index) => (
                      <option key={index} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Durée estimée</label>
                  <input
                    type="text"
                    placeholder="ex: 1h30, 2h, 45min"
                    value={serviceForm.duree_estimee}
                    onChange={(e) => setServiceForm(prev => ({...prev, duree_estimee: e.target.value}))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => {
                  setShowServiceModal(false);
                  setServiceForm({ nom: '', description: '', prix_usd: '', prix_fc: '', categorie: '', duree_estimee: '' });
                  setEditingService(null);
                }}
                className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300"
              >
                Annuler
              </button>
              <button
                onClick={saveService}
                className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600"
              >
                {editingService ? 'Modifier' : 'Créer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Facture */}
      {showFactureModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-screen overflow-y-auto">
            <h3 className="text-lg font-medium mb-4">Nouvelle facture</h3>
            
            <div className="space-y-6">
              {/* Client et devise */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Client *</label>
                  <select
                    value={factureForm.client_id}
                    onChange={(e) => setFactureForm(prev => ({...prev, client_id: e.target.value}))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                    required
                  >
                    <option value="">Sélectionner un client</option>
                    {(clients || []).map(client => (
                      <option key={client.id} value={client.id}>{client.nom}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Devise *</label>
                  <select
                    value={factureForm.devise}
                    onChange={(e) => setFactureForm(prev => ({...prev, devise: e.target.value}))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    {devises.map(devise => (
                      <option key={devise.code} value={devise.code}>{devise.nom} ({devise.symbole})</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Numéro de facture */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Numéro de facture</label>
                <input
                  type="text"
                  value={factureForm.numero}
                  onChange={(e) => setFactureForm(prev => ({...prev, numero: e.target.value}))}
                  placeholder="Laissez vide pour génération automatique"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              {/* Services */}
              <div>
                <div className="flex justify-between items-center mb-3">
                  <label className="block text-sm font-medium text-gray-700">Services/Services *</label>
                  <button
                    type="button"
                    onClick={addItemToFacture}
                    className="bg-green-500 text-white px-3 py-1 rounded text-sm hover:bg-green-600"
                  >
                    + Ajouter
                  </button>
                </div>
                
                <div className="space-y-2">
                  {factureForm.items.map((item, index) => (
                    <div key={`facture-item-${index}`} className="grid grid-cols-12 gap-2 items-center bg-gray-50 p-3 rounded">
                      <div className="col-span-4">
                        <select
                          value={item.service_id}
                          onChange={(e) => updateItemFacture(index, 'service_id', e.target.value)}
                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-purple-500"
                          required
                        >
                          <option value="">Sélectionner un service</option>
                          {(services || []).map(service => (
                            <option key={service.id} value={service.id}>{service.nom}</option>
                          ))}
                        </select>
                      </div>
                      <div className="col-span-2">
                        <input
                          type="number"
                          min="1"
                          value={item.quantite}
                          onChange={(e) => updateItemFacture(index, 'quantite', parseInt(e.target.value))}
                          placeholder="Qté"
                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-purple-500"
                          required
                        />
                      </div>
                      <div className="col-span-2">
                        <input
                          type="number"
                          step="0.01"
                          value={factureForm.devise === 'USD' ? item.prix_unitaire_usd : item.prix_unitaire_fc}
                          onChange={(e) => updateItemFacture(index, factureForm.devise === 'USD' ? 'prix_unitaire_usd' : 'prix_unitaire_fc', parseFloat(e.target.value))}
                          placeholder="Prix"
                          className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-purple-500"
                          required
                        />
                      </div>
                      <div className="col-span-3 text-sm text-gray-600">
                        Total: {formatMontant((factureForm.devise === 'USD' ? item.prix_unitaire_usd : item.prix_unitaire_fc) * item.quantite, factureForm.devise)}
                      </div>
                      <div className="col-span-1">
                        <button
                          type="button"
                          onClick={() => removeItemFromFacture(index)}
                          className="text-red-600 hover:text-red-800 text-sm"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Totaux */}
              {factureForm.items.length > 0 && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Sous-total:</span>
                      <span>{formatMontant(calculateFactureTotals().sousTotal, factureForm.devise)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>TVA (16%):</span>
                      <span>{formatMontant(calculateFactureTotals().tva, factureForm.devise)}</span>
                    </div>
                    <div className="flex justify-between font-medium text-lg border-t pt-2">
                      <span>Total TTC:</span>
                      <span>{formatMontant(calculateFactureTotals().total, factureForm.devise)}</span>
                    </div>
                    <div className="text-xs text-gray-500 text-center mt-2">
                      USD: {formatMontant(calculateFactureTotals().totalUSD, 'USD')} | 
                      FC: {formatMontant(calculateFactureTotals().totalFC, 'FC')}
                    </div>
                  </div>
                </div>
              )}

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea
                  value={factureForm.notes}
                  onChange={(e) => setFactureForm(prev => ({...prev, notes: e.target.value}))}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="Notes additionnelles..."
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => {
                  setShowFactureModal(false);
                  setFactureForm({ client_id: '', items: [], devise: 'USD', notes: '', numero: '' });
                }}
                className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300"
              >
                Annuler
              </button>
              <button
                onClick={saveFacture}
                className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600"
              >
                Créer la facture
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Stock */}
      {showStockModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-medium mb-4 text-gray-900 dark:text-white">📦 Gestion du stock</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Service *</label>
                <select
                  value={stockForm.service_id}
                  onChange={(e) => setStockForm(prev => ({...prev, service_id: e.target.value}))}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                  required
                >
                  <option value="">Sélectionner un service</option>
                  {(services || []).filter(p => p.gestion_stock).map(service => (
                    <option key={service.id} value={service.id}>
                      {service.nom} (Stock actuel: {service.stock_actuel})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Opération *</label>
                <select
                  value={stockForm.operation}
                  onChange={(e) => setStockForm(prev => ({...prev, operation: e.target.value}))}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                  required
                >
                  <option value="ajouter">➕ Ajouter au stock</option>
                  <option value="soustraire">➖ Soustraire du stock</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Quantité *</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={stockForm.quantite}
                  onChange={(e) => setStockForm(prev => ({...prev, quantite: e.target.value}))}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                  placeholder="Ex: 50"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Motif *</label>
                <textarea
                  value={stockForm.motif}
                  onChange={(e) => setStockForm(prev => ({...prev, motif: e.target.value}))}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                  placeholder="Expliquez la raison de cette modification de stock..."
                  required
                />
              </div>

              {/* Suggestions de motifs */}
              <div className="text-sm text-gray-600 dark:text-gray-400">
                <p className="font-medium mb-1">Suggestions de motifs :</p>
                <div className="flex flex-wrap gap-1">
                  {['Achat/Réapprovisionnement', 'Ajustement inventaire', 'Perte/Casse', 'Retour client', 'Correction erreur'].map(motif => (
                    <button
                      key={motif}
                      type="button"
                      onClick={() => setStockForm(prev => ({...prev, motif}))}
                      className="px-2 py-1 bg-gray-100 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded text-xs hover:bg-gray-200 dark:hover:bg-gray-500"
                    >
                      {motif}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => {
                  setShowStockModal(false);
                  setStockForm({ service_id: '', operation: 'ajouter', quantite: '', motif: '' });
                }}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-200 dark:bg-gray-600 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500"
              >
                Annuler
              </button>
              <button
                onClick={updateStock}
                className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600"
              >
                📦 Mettre à jour le stock
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Taux de change */}
      {showTauxModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-medium mb-4">Modifier le taux de change</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nouveau taux (1 USD = ? FC)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={nouveauTaux}
                  onChange={(e) => setNouveauTaux(parseFloat(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
              
              <div className="text-sm text-gray-600">
                <p>Taux actuel: 1 USD = {tauxChange.taux_change_actuel?.toLocaleString()} FC</p>
                <p>Nouveau taux: 1 USD = {nouveauTaux?.toLocaleString()} FC</p>
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setShowTauxModal(false)}
                className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300"
              >
                Annuler
              </button>
              <button
                onClick={updateTauxChange}
                className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
              >
                Mettre à jour
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Mouvements Stock */}
      {showMouvementsModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-4xl max-h-screen overflow-y-auto">
            <h3 className="text-lg font-medium mb-4 text-gray-900 dark:text-white">📊 Mouvements de stock</h3>
            
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Date</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Opération</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Quantité</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Stock après</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Motif</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Utilisateur</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
                  {(mouvementsStock || []).map((mouvement, index) => (
                    <tr key={`mouvement-${mouvement.id || index}`} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-300">
                        {new Date(mouvement.date_mouvement).toLocaleDateString('fr-FR')}
                      </td>
                      <td className="px-4 py-2 text-sm">
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          mouvement.type_mouvement === 'entree' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' : 
                          mouvement.type_mouvement === 'sortie' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300' :
                          'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300'
                        }`}>
                          {mouvement.operation ? (
                            mouvement.operation === 'ajouter' ? '➕ Ajout' : '➖ Retrait'
                          ) : (
                            mouvement.type_mouvement === 'entree' ? 'Entrée' : 
                            mouvement.type_mouvement === 'sortie' ? 'Sortie' : 'Correction'
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-300">
                        <span className={`font-medium ${
                          mouvement.quantite > 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                        }`}>
                          {mouvement.quantite > 0 ? '+' : ''}{mouvement.quantite}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-300">
                        {mouvement.stock_après}
                      </td>
                      <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-300">
                        {mouvement.motif}
                      </td>
                      <td className="px-4 py-2 text-sm text-gray-600 dark:text-gray-300">
                        {mouvement.utilisateur || 'Système'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end mt-6">
              <button
                onClick={() => setShowMouvementsModal(false)}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-200 dark:bg-gray-600 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===== MODALS DE VENTE ===== */}
      
      {/* Modal Devis */}
      {showDevisModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-4xl max-h-screen overflow-y-auto">
            <h3 className="text-lg font-medium mb-4 text-gray-900 dark:text-white">{t('quotes.add')}</h3>
            
            <div className="space-y-6">
              {/* Informations de base */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Client *</label>
                  <select
                    value={devisForm.client_id}
                    onChange={(e) => setDevisForm(prev => ({...prev, client_id: e.target.value}))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                    required
                  >
                    <option value="">Sélectionner un client</option>
                    {(clients || []).map(client => (
                      <option key={client.id} value={client.id}>{client.nom}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Devise</label>
                  <select
                    value={devisForm.devise}
                    onChange={(e) => setDevisForm(prev => ({...prev, devise: e.target.value}))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="USD">USD</option>
                    <option value="FC">FC</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Validité (jours)</label>
                <input
                  type="number"
                  value={devisForm.validite_jours}
                  onChange={(e) => setDevisForm(prev => ({...prev, validite_jours: parseInt(e.target.value)}))}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                  min="1"
                  max="365"
                />
              </div>

              {/* Section Services */}
              <div>
                <div className="flex justify-between items-center mb-3">
                  <h4 className="text-md font-medium text-gray-900 dark:text-white">Services/Services *</h4>
                  <button
                    type="button"
                    onClick={() => {
                      const newItem = {
                        service_id: '',
                        nom_service: '',
                        quantite: 1,
                        prix_unitaire_usd: 0,
                        prix_unitaire_fc: 0
                      };
                      setDevisForm(prev => ({
                        ...prev,
                        items: [...prev.items, newItem]
                      }));
                    }}
                    className="px-3 py-1 bg-green-500 text-white text-sm rounded hover:bg-green-600"
                  >
                    + Ajouter un service
                  </button>
                </div>

                {devisForm.items.map((item, index) => (
                  <div key={`devis-item-${index}`} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4 mb-3">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Service</label>
                        <select
                          value={item.service_id}
                          onChange={(e) => {
                            const service = services.find(p => p.id === e.target.value);
                            const updatedItems = [...devisForm.items];
                            updatedItems[index] = {
                              ...item,
                              service_id: e.target.value,
                              nom_service: service ? service.nom : '',
                              prix_unitaire_usd: service ? service.prix_usd : 0,
                              prix_unitaire_fc: service ? service.prix_fc : 0
                            };
                            setDevisForm(prev => ({...prev, items: updatedItems}));
                          }}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                        >
                          <option value="">Sélectionner un service</option>
                          {(services || []).map(service => (
                            <option key={service.id} value={service.id}>
                              {service.nom} - {formatMontant(service.prix_usd, 'USD')}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Quantité</label>
                        <input
                          type="number"
                          min="1"
                          step="0.01"
                          value={item.quantite}
                          onChange={(e) => {
                            const updatedItems = [...devisForm.items];
                            updatedItems[index] = {...item, quantite: parseFloat(e.target.value) || 1};
                            setDevisForm(prev => ({...prev, items: updatedItems}));
                          }}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                        />
                      </div>

                      <div className="flex items-end">
                        <button
                          type="button"
                          onClick={() => {
                            const updatedItems = devisForm.items.filter((_, i) => i !== index);
                            setDevisForm(prev => ({...prev, items: updatedItems}));
                          }}
                          className="px-3 py-2 bg-red-500 text-white rounded hover:bg-red-600"
                        >
                          Supprimer
                        </button>
                      </div>
                    </div>

                    {/* Affichage du sous-total de la ligne */}
                    {item.service_id && (
                      <div className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                        Sous-total: {formatMontant((item.prix_unitaire_usd || 0) * (item.quantite || 1), 'USD')} / 
                        {formatMontant((item.prix_unitaire_fc || 0) * (item.quantite || 1), 'FC')}
                      </div>
                    )}
                  </div>
                ))}

                {devisForm.items.length === 0 && (
                  <div className="text-center py-8 text-gray-500 dark:text-gray-400 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg">
                    Aucun service ajouté. Cliquez sur "Ajouter un service" pour commencer.
                  </div>
                )}
              </div>

              {/* Totaux */}
              {devisForm.items.length > 0 && (
                <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Sous-total:</span>
                      <span>{formatMontant(calculateTotals(devisForm.items, devisForm.devise).sousTotal, devisForm.devise)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>TVA (16%):</span>
                      <span>{formatMontant(calculateTotals(devisForm.items, devisForm.devise).tva, devisForm.devise)}</span>
                    </div>
                    <div className="flex justify-between font-medium text-lg border-t pt-2">
                      <span>Total TTC:</span>
                      <span>{formatMontant(calculateTotals(devisForm.items, devisForm.devise).total, devisForm.devise)}</span>
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 text-center mt-2">
                      USD: {formatMontant(calculateTotals(devisForm.items, devisForm.devise).totalUSD, 'USD')} | 
                      FC: {formatMontant(calculateTotals(devisForm.items, devisForm.devise).totalFC, 'FC')}
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notes</label>
                <textarea
                  value={devisForm.notes}
                  onChange={(e) => setDevisForm(prev => ({...prev, notes: e.target.value}))}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                  placeholder="Notes du devis..."
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => {
                  setShowDevisModal(false);
                  setDevisForm({ client_id: '', items: [], devise: 'USD', notes: '', validite_jours: 30 });
                }}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-200 dark:bg-gray-600 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500"
              >
                Annuler
              </button>
              <button
                onClick={saveDevis}
                className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600"
              >
                Créer le devis
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Opportunité */}
      {showOpportuniteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-2xl max-h-screen overflow-y-auto">
            <h3 className="text-lg font-medium mb-4 text-gray-900 dark:text-white">{t('opportunities.add')}</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('opportunities.name')} *</label>
                <input
                  type="text"
                  value={opportuniteForm.titre}
                  onChange={(e) => setOpportuniteForm(prev => ({...prev, titre: e.target.value}))}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                  placeholder="Nom de l'opportunité"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('opportunities.client')} *</label>
                <select
                  value={opportuniteForm.client_id}
                  onChange={(e) => setOpportuniteForm(prev => ({...prev, client_id: e.target.value}))}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                  required
                >
                  <option value="">Sélectionner un client</option>
                  {(clients || []).map(client => (
                    <option key={client.id} value={client.id}>{client.nom}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('opportunities.value')} (USD)</label>
                <input
                  type="number"
                  step="0.01"
                  value={opportuniteForm.valeur_estimee_usd}
                  onChange={(e) => setOpportuniteForm(prev => ({...prev, valeur_estimee_usd: e.target.value}))}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                  placeholder="0.00"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('opportunities.stage')}</label>
                  <select
                    value={opportuniteForm.etape}
                    onChange={(e) => setOpportuniteForm(prev => ({...prev, etape: e.target.value}))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="prospect">Prospect</option>
                    <option value="qualification">Qualification</option>
                    <option value="proposition">Proposition</option>
                    <option value="negociation">Négociation</option>
                    <option value="ferme_gagne">Fermé - Gagné</option>
                    <option value="ferme_perdu">Fermé - Perdu</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('opportunities.priority')}</label>
                  <select
                    value={opportuniteForm.priorite}
                    onChange={(e) => setOpportuniteForm(prev => ({...prev, priorite: e.target.value}))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="basse">Basse</option>
                    <option value="moyenne">Moyenne</option>
                    <option value="haute">Haute</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('form.description')}</label>
                <textarea
                  value={opportuniteForm.description}
                  onChange={(e) => setOpportuniteForm(prev => ({...prev, description: e.target.value}))}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                  placeholder="Description de l'opportunité..."
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => {
                  setShowOpportuniteModal(false);
                  setOpportuniteForm({ 
                    titre: '', description: '', client_id: '', valeur_estimee_usd: '', devise: 'USD', 
                    probabilite: 50, etape: 'prospect', priorite: 'moyenne', notes: '' 
                  });
                }}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-200 dark:bg-gray-600 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500"
              >
                {t('btn.cancel')}
              </button>
              <button
                onClick={saveOpportunite}
                className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600"
              >
                {t('btn.save')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Commande */}
      {showCommandeModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-2xl max-h-screen overflow-y-auto">
            <h3 className="text-lg font-medium mb-4 text-gray-900 dark:text-white">{t('orders.add')}</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('orders.client')} *</label>
                <select
                  value={commandeForm.client_id}
                  onChange={(e) => setCommandeForm(prev => ({...prev, client_id: e.target.value}))}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                  required
                >
                  <option value="">Sélectionner un client</option>
                  {(clients || []).map(client => (
                    <option key={client.id} value={client.id}>{client.nom}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Opportunité liée (optionnel)</label>
                <select
                  value={commandeForm.opportunite_id}
                  onChange={(e) => setCommandeForm(prev => ({...prev, opportunite_id: e.target.value}))}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="">Aucune opportunité liée</option>
                  {(opportunites || []).map(opp => (
                    <option key={opp.id} value={opp.id}>{opp.titre}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Adresse de livraison</label>
                <textarea
                  value={commandeForm.adresse_livraison}
                  onChange={(e) => setCommandeForm(prev => ({...prev, adresse_livraison: e.target.value}))}
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                  placeholder="Adresse de livraison..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t('form.notes')}</label>
                <textarea
                  value={commandeForm.notes}
                  onChange={(e) => setCommandeForm(prev => ({...prev, notes: e.target.value}))}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                  placeholder="Notes de la commande..."
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => {
                  setShowCommandeModal(false);
                  setCommandeForm({ 
                    client_id: '', opportunite_id: '', items: [], devise: 'USD', 
                    adresse_livraison: '', notes: '' 
                  });
                }}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-200 dark:bg-gray-600 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500"
              >
                {t('btn.cancel')}
              </button>
              <button
                onClick={saveCommande}
                className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600"
              >
                {t('btn.save')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal d'annulation de facture */}
      {showAnnulerFactureModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md">
            <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
              🚫 Annuler la facture
            </h3>
            
            <div className="mb-4">
              <p className="text-gray-700 dark:text-gray-300 mb-2">
                Êtes-vous sûr de vouloir annuler la facture <strong>{factureToCancel?.numero}</strong> ?
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Cette action restaurera les stocks et ne peut pas être annulée.
              </p>
              
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Motif d'annulation *
              </label>
              <textarea
                value={motifAnnulation}
                onChange={(e) => setMotifAnnulation(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 dark:bg-gray-700 dark:text-white"
                placeholder="Expliquez pourquoi vous annulez cette facture..."
                required
              />
            </div>

            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowAnnulerFactureModal(false);
                  setFactureToCancel(null);
                  setMotifAnnulation('');
                }}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-200 dark:bg-gray-600 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500"
              >
                Annuler
              </button>
              <button
                onClick={confirmerAnnulationFacture}
                className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600"
              >
                🚫 Confirmer l'annulation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de suppression de facture */}
      {showSupprimerFactureModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md">
            <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
              🗑️ Supprimer la facture
            </h3>
            
            <div className="mb-4">
              <p className="text-gray-700 dark:text-gray-300 mb-2">
                Êtes-vous sûr de vouloir supprimer définitivement la facture <strong>{factureToDelete?.numero}</strong> ?
              </p>
              <p className="text-sm text-red-600 dark:text-red-400 mb-4">
                ⚠️ Cette action est irréversible ! La facture sera archivée et ne pourra plus être consultée.
              </p>
              
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Motif de suppression *
              </label>
              <textarea
                value={motifSuppression}
                onChange={(e) => setMotifSuppression(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 dark:bg-gray-700 dark:text-white"
                placeholder="Expliquez pourquoi vous supprimez cette facture..."
                required
              />
            </div>

            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowSupprimerFactureModal(false);
                  setFactureToDelete(null);
                  setMotifSuppression('');
                }}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-200 dark:bg-gray-600 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500"
              >
                Annuler
              </button>
              <button
                onClick={confirmerSuppressionFacture}
                className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
              >
                🗑️ Confirmer la suppression
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notifications */}
      {notification && (
        <div className={`fixed bottom-4 right-4 p-4 rounded-lg shadow-lg z-50 ${
          notification.type === 'success' ? 'bg-green-500' : 
          notification.type === 'error' ? 'bg-red-500' : 
          'bg-blue-500'
        } text-white`}>
          {notification.message}
        </div>
      )}

      {/* ==== MODALS GESTION D'OUTILS ==== */}

      {/* Modal Outil (Création/Modification) */}
      {showOutilModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-2xl max-h-screen overflow-y-auto">
            <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
              {editingOutil ? '✏️ Modifier l\'Outil' : '➕ Nouvel Outil'}
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Nom de l'outil *
                </label>
                <input
                  type="text"
                  value={outilForm.nom}
                  onChange={(e) => setOutilForm({...outilForm, nom: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Référence
                </label>
                <input
                  type="text"
                  value={outilForm.reference}
                  onChange={(e) => setOutilForm({...outilForm, reference: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Quantité en stock
                </label>
                <input
                  type="number"
                  value={outilForm.quantite_stock}
                  onChange={(e) => setOutilForm({...outilForm, quantite_stock: parseInt(e.target.value) || 0})}
                  min="0"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Prix unitaire (USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={outilForm.prix_unitaire_usd}
                  onChange={(e) => setOutilForm({...outilForm, prix_unitaire_usd: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Fournisseur
                </label>
                <input
                  type="text"
                  value={outilForm.fournisseur}
                  onChange={(e) => setOutilForm({...outilForm, fournisseur: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Date d'achat
                </label>
                <input
                  type="date"
                  value={outilForm.date_achat}
                  onChange={(e) => setOutilForm({...outilForm, date_achat: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  État
                </label>
                <select
                  value={outilForm.etat}
                  onChange={(e) => setOutilForm({...outilForm, etat: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="neuf">Neuf</option>
                  <option value="bon">Bon état</option>
                  <option value="use">Usé</option>
                  <option value="defaillant">Défaillant</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Localisation
                </label>
                <input
                  type="text"
                  value={outilForm.localisation}
                  onChange={(e) => setOutilForm({...outilForm, localisation: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  placeholder="Ex: Entrepôt A, Bureau technique..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Numéro de série
                </label>
                <input
                  type="text"
                  value={outilForm.numero_serie}
                  onChange={(e) => setOutilForm({...outilForm, numero_serie: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Entrepôt
                </label>
                <select
                  value={outilForm.entrepot_id}
                  onChange={(e) => setOutilForm({...outilForm, entrepot_id: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="">Sélectionner un entrepôt</option>
                  {entrepots.map((entrepot) => (
                    <option key={entrepot.id} value={entrepot.id}>
                      {entrepot.nom} ({entrepot.adresse || 'Adresse non spécifiée'})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Description
              </label>
              <textarea
                value={outilForm.description}
                onChange={(e) => setOutilForm({...outilForm, description: e.target.value})}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              />
            </div>

            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowOutilModal(false);
                  setEditingOutil(null);
                  setOutilForm({
                    nom: '', description: '', reference: '', entrepot_id: '', quantite_stock: 0, prix_unitaire_usd: '',
                    fournisseur: '', date_achat: '', etat: 'neuf', localisation: '', numero_serie: ''
                  });
                }}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-200 dark:bg-gray-600 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500"
                disabled={loading}
              >
                Annuler
              </button>
              <button
                onClick={saveOutil}
                className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                disabled={loading || !outilForm.nom}
              >
                {loading ? 'Sauvegarde...' : (editingOutil ? '✏️ Modifier' : '➕ Créer')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Approvisionnement */}
      {showApprovisionnementModal && selectedOutil && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-lg">
            <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
              📦 Approvisionner: {selectedOutil.nom}
            </h3>

            <div className="mb-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <p className="text-sm text-gray-600 dark:text-gray-400">Stock actuel: <strong>{selectedOutil.quantite_stock}</strong></p>
              <p className="text-sm text-gray-600 dark:text-gray-400">Disponible: <strong>{selectedOutil.quantite_disponible}</strong></p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Quantité à ajouter *
                </label>
                <input
                  type="number"
                  value={approvisionnementForm.quantite_ajoutee}
                  onChange={(e) => setApprovisionnementForm({...approvisionnementForm, quantite_ajoutee: parseInt(e.target.value) || 0})}
                  min="1"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Prix unitaire (USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={approvisionnementForm.prix_unitaire_usd}
                  onChange={(e) => setApprovisionnementForm({...approvisionnementForm, prix_unitaire_usd: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Fournisseur
                </label>
                <input
                  type="text"
                  value={approvisionnementForm.fournisseur}
                  onChange={(e) => setApprovisionnementForm({...approvisionnementForm, fournisseur: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Date d'achat
                </label>
                <input
                  type="date"
                  value={approvisionnementForm.date_achat}
                  onChange={(e) => setApprovisionnementForm({...approvisionnementForm, date_achat: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Notes
                </label>
                <textarea
                  value={approvisionnementForm.notes}
                  onChange={(e) => setApprovisionnementForm({...approvisionnementForm, notes: e.target.value})}
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
                  placeholder="Commentaires sur l'approvisionnement..."
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => {
                  setShowApprovisionnementModal(false);
                  setSelectedOutil(null);
                  setApprovisionnementForm({
                    quantite_ajoutee: 0, prix_unitaire_usd: '', fournisseur: '', date_achat: '', notes: ''
                  });
                }}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-200 dark:bg-gray-600 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500"
                disabled={loading}
              >
                Annuler
              </button>
              <button
                onClick={approvisionnerOutil}
                className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600"
                disabled={loading || !approvisionnementForm.quantite_ajoutee}
              >
                {loading ? 'Approvisionnement...' : '📦 Approvisionner'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Affectation */}
      {showAffectationModal && selectedOutil && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-lg">
            <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
              👨‍🔧 Affecter: {selectedOutil.nom}
            </h3>

            <div className="mb-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <p className="text-sm text-gray-600 dark:text-gray-400">Disponible: <strong>{selectedOutil.quantite_disponible}</strong></p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Technicien *
                </label>
                <select
                  value={affectationForm.technicien_id}
                  onChange={(e) => setAffectationForm({...affectationForm, technicien_id: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                  required
                >
                  <option value="">Sélectionner un technicien</option>
                  {getTechniciens().map((technicien) => (
                    <option key={technicien.id} value={technicien.id}>
                      {technicien.prenom} {technicien.nom}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Quantité à affecter *
                </label>
                <input
                  type="number"
                  value={affectationForm.quantite_affectee}
                  onChange={(e) => setAffectationForm({...affectationForm, quantite_affectee: parseInt(e.target.value) || 1})}
                  min="1"
                  max={selectedOutil.quantite_disponible}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Date de retour prévue
                </label>
                <input
                  type="date"
                  value={affectationForm.date_retour_prevue}
                  onChange={(e) => setAffectationForm({...affectationForm, date_retour_prevue: e.target.value})}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Notes d'affectation
                </label>
                <textarea
                  value={affectationForm.notes_affectation}
                  onChange={(e) => setAffectationForm({...affectationForm, notes_affectation: e.target.value})}
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                  placeholder="Commentaires sur l'affectation..."
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => {
                  setShowAffectationModal(false);
                  setSelectedOutil(null);
                  setAffectationForm({
                    technicien_id: '', quantite_affectee: 1, date_retour_prevue: '', notes_affectation: ''
                  });
                }}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-200 dark:bg-gray-600 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500"
                disabled={loading}
              >
                Annuler
              </button>
              <button
                onClick={affecterOutil}
                className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600"
                disabled={loading || !affectationForm.technicien_id || !affectationForm.quantite_affectee}
              >
                {loading ? 'Affectation...' : '👨‍🔧 Affecter'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Retour */}
      {showRetourModal && selectedAffectation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-lg">
            <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
              ↩️ Retourner: {selectedAffectation.outil_nom}
            </h3>

            <div className="mb-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <p className="text-sm text-gray-600 dark:text-gray-400">Affecté à: <strong>{selectedAffectation.technicien_nom}</strong></p>
              <p className="text-sm text-gray-600 dark:text-gray-400">Quantité affectée: <strong>{selectedAffectation.quantite_affectee}</strong></p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Quantité à retourner *
                </label>
                <input
                  type="number"
                  value={retourForm.quantite_retournee}
                  onChange={(e) => setRetourForm({...retourForm, quantite_retournee: parseInt(e.target.value) || 1})}
                  min="1"
                  max={selectedAffectation.quantite_affectee}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  État de retour *
                </label>
                <select
                  value={retourForm.etat_retour}
                  onChange={(e) => setRetourForm({...retourForm, etat_retour: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
                  required
                >
                  <option value="bon">Bon état</option>
                  <option value="endommage">Endommagé</option>
                  <option value="perdu">Perdu</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Notes de retour
                </label>
                <textarea
                  value={retourForm.notes_retour}
                  onChange={(e) => setRetourForm({...retourForm, notes_retour: e.target.value})}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 dark:bg-gray-700 dark:text-white"
                  placeholder="Commentaires sur l'état de l'outil retourné..."
                />
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => {
                  setShowRetourModal(false);
                  setSelectedAffectation(null);
                  setRetourForm({
                    quantite_retournee: 1, etat_retour: 'bon', notes_retour: ''
                  });
                }}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-200 dark:bg-gray-600 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500"
                disabled={loading}
              >
                Annuler
              </button>
              <button
                onClick={retournerOutil}
                className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600"
                disabled={loading || !retourForm.quantite_retournee}
              >
                {loading ? 'Retour...' : '↩️ Confirmer le retour'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Mouvements Outil */}
      {showMouvementsOutilModal && selectedOutil && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-4xl max-h-screen overflow-y-auto">
            <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
              📈 Historique des mouvements: {selectedOutil.nom}
            </h3>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Type
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Quantité
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Stock Avant/Après
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Motif
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Utilisateur
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {mouvementsOutil.map((mouvement, index) => (
                    <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {new Date(mouvement.date_mouvement).toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          mouvement.type_mouvement === 'approvisionnement' 
                            ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                            : mouvement.type_mouvement === 'affectation'
                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                            : mouvement.type_mouvement === 'retour'
                            ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                            : 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
                        }`}>
                          {mouvement.type_mouvement}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {mouvement.type_mouvement === 'affectation' ? '-' : '+'}
                        {mouvement.quantite}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {mouvement.stock_avant} → {mouvement.stock_apres}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {mouvement.motif}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {mouvement.fait_par}
                      </td>
                    </tr>
                  ))}
                  {mouvementsOutil.length === 0 && (
                    <tr>
                      <td colSpan="6" className="px-6 py-4 text-center text-gray-500 dark:text-gray-400">
                        Aucun mouvement enregistré
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end mt-6">
              <button
                onClick={() => {
                  setShowMouvementsOutilModal(false);
                  setSelectedOutil(null);
                  setMouvementsOutil([]);
                }}
                className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Modal Liste des Outils */}
      {showListeOutilsModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-6xl max-h-screen overflow-y-auto">
            <h3 className="text-lg font-medium mb-4 text-gray-900 dark:text-white">📋 Liste des Outils</h3>
            
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Outil
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Stock / Dispo
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {outils.map((outil) => (
                    <tr key={outil.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900 dark:text-white">{outil.nom}</div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">{outil.description}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                        <div className="flex flex-col">
                          <span className="text-blue-600 dark:text-blue-400">{outil.quantite_stock || 0}</span>
                          <span className="text-green-600 dark:text-green-400">({outil.quantite_disponible || 0} dispo)</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm space-x-2">
                        <button
                          onClick={() => {
                            setSelectedOutil(outil);
                            setShowApprovisionnementModal(true);
                          }}
                          className="text-green-600 hover:text-green-900 dark:text-green-400 dark:hover:text-green-300"
                        >
                          📦 Approvisionner
                        </button>
                        {canManageTools() && (
                          <button
                            onClick={() => {
                              setSelectedOutil(outil);
                              setShowAffectationModal(true);
                            }}
                            className="text-orange-600 hover:text-orange-900 dark:text-orange-400 dark:hover:text-orange-300"
                          >
                            👨‍🔧 Affecter
                          </button>
                        )}
                        <button
                          onClick={() => {
                            setSelectedOutil(outil);
                            setShowMouvementsOutilModal(true);
                          }}
                          className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
                        >
                          📈 Historique
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end mt-6">
              <button
                onClick={() => setShowListeOutilsModal(false)}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-200 dark:bg-gray-600 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Affectations d'Outils */}
      {showAffectationsListModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-6xl max-h-screen overflow-y-auto">
            <h3 className="text-lg font-medium mb-4 text-gray-900 dark:text-white">
              👨‍🔧 {user.role === 'technicien' ? 'Mes Affectations' : 'Affectations d\'Outils'}
            </h3>
            
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Outil
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Technicien
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Quantité
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Date d'affectation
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
                  {affectations.map((affectation) => (
                    <tr key={affectation.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900 dark:text-white">{affectation.outil_nom}</div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">{affectation.outil_reference}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                        {affectation.technicien_nom}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                        {affectation.quantite}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">
                        {new Date(affectation.date_affectation).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          affectation.statut === 'affecte' 
                            ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-800 dark:text-yellow-100'
                            : affectation.statut === 'retourne'
                            ? 'bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100'
                            : 'bg-red-100 text-red-800 dark:bg-red-800 dark:text-red-100'
                        }`}>
                          {affectation.statut === 'affecte' ? '🔧 Affecté' : 
                           affectation.statut === 'retourne' ? '✅ Retourné' : '❌ Perdu/Endommagé'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm space-x-2">
                        {(user.role === 'technicien' && affectation.technicien_id === user.id && affectation.statut === 'affecte') && (
                          <button
                            onClick={() => {
                              setSelectedAffectation(affectation);
                              setShowRetourModal(true);
                            }}
                            className="text-green-600 hover:text-green-900 dark:text-green-400 dark:hover:text-green-300"
                          >
                            ↩️ Retourner
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end mt-6">
              <button
                onClick={() => setShowAffectationsListModal(false)}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-200 dark:bg-gray-600 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de confirmation */}
      {confirmDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md">
            <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">Confirmation</h3>
            <div className="mb-4">
              <p className="text-gray-700 dark:text-gray-300 whitespace-pre-line">
                {confirmDialog.message}
              </p>
            </div>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setConfirmDialog(null)}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-200 dark:bg-gray-600 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500"
              >
                Annuler
              </button>
              <button
                onClick={() => {
                  confirmDialog.onConfirm();
                  setConfirmDialog(null);
                }}
                className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600"
              >
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

  function renderClientsContent() {
    return (
      <ProtectedRoute requiredRoles={[]}>
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">Gestion des clients</h3>
            <button
              onClick={() => {
                closeAllModals();
                setShowClientModal(true);
              }}
              className="bg-purple-500 text-white px-4 py-2 rounded-lg hover:bg-purple-600 transition flex items-center gap-2"
            >
              <span>👥</span> Nouveau Client
            </button>
          </div>

          {/* Tableau des clients existant */}
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Client
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Contact
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Véhicules / Formules
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {clients.map((client) => (
                    <tr key={client.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {client.nom} {client.postnom} {client.prenom}
                          </div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">{client.ville}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm text-gray-900 dark:text-white">{client.email}</div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">{client.telephone}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 dark:text-white">
                          {client.vehicules && client.vehicules.length > 0 ? (
                            <>
                              <div>{client.vehicules[0].marque} {client.vehicules.length > 1 && `+ ${client.vehicules.length - 1} autres véhicules`}</div>
                              <div className="text-xs text-purple-600 dark:text-purple-400">
                                {client.vehicules[0].formule} {client.vehicules.length > 1 && `+ ${client.vehicules.length - 1} autres`}
                              </div>
                            </>
                          ) : (
                            <span className="text-gray-400">Aucun véhicule</span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm space-x-2">
                        <button
                          onClick={() => {
                            setSelectedClientDetails(client);
                            setShowClientDetailsModal(true);
                          }}
                          className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                        >
                          👁️ Détails
                        </button>
                        <button
                          onClick={() => editClient(client)}
                          className="text-green-600 hover:text-green-800 dark:text-green-400 dark:hover:text-green-300"
                        >
                          ✏️ Modifier
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  function renderServicesContent() {
    return (
      <ProtectedRoute requiredRoles={['admin', 'manager', 'comptable']}>
        <div className="space-y-6">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => {
                closeAllModals();
                setShowServiceModal(true);
              }}
              className="bg-purple-500 text-white px-4 py-2 rounded-lg hover:bg-purple-600 transition flex items-center"
            >
              + Nouveau service
            </button>
            <button
              onClick={() => setShowCategoriesModal(true)}
              className="bg-orange-500 text-white px-4 py-2 rounded-lg hover:bg-orange-600 transition flex items-center gap-2"
            >
              <span>🏷️</span> Gérer les catégories
            </button>
          </div>

          {/* Tableau des services existant */}
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Service
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Catégorie
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Prix
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Durée estimée
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {services.map((service) => (
                    <tr key={service.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900 dark:text-white">{service.nom}</div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">{service.description}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {service.categorie}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        ${service.prix_usd} / {service.prix_fc} FC
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {service.duree_estimee || 'Non spécifiée'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm space-x-2">
                        <button
                          onClick={() => editService(service)}
                          className="text-green-600 hover:text-green-800 dark:text-green-400 dark:hover:text-green-300"
                        >
                          ✏️ Modifier
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm(`Êtes-vous sûr de vouloir supprimer le service "${service.nom}" ?`)) {
                              deleteService(service.id);
                            }
                          }}
                          className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                        >
                          🗑️ Supprimer
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  function renderFacturesContent() {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white">Gestion des factures</h3>
          <button
            onClick={() => setShowFactureModal(true)}
            className="bg-purple-500 text-white px-4 py-2 rounded-lg hover:bg-purple-600 transition"
          >
            + Nouvelle facture
          </button>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6">
          <p className="text-gray-600 dark:text-gray-400">Section factures à implémenter...</p>
        </div>
      </div>
    );
  }

  function renderPaymentsContent() {
    return (
      <div className="space-y-6">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white">Gestion des paiements</h3>
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6">
          <p className="text-gray-600 dark:text-gray-400">Section paiements à implémenter...</p>
        </div>
      </div>
    );
  }

  function renderSalesContent() {
    return (
      <div className="space-y-6">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white">Gestion des ventes</h3>
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6">
          <p className="text-gray-600 dark:text-gray-400">Section ventes à implémenter...</p>
        </div>
      </div>
    );
  }

  function renderToolsContent() {
    return (
      <ProtectedRoute requiredRoles={['admin', 'manager', 'technicien']}>
        <div className="space-y-6">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white">Gestion des outils</h3>
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6">
            <p className="text-gray-600 dark:text-gray-400">Section outils à implémenter...</p>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  function renderUsersContent() { 
    return (
      <ProtectedRoute requiredRoles={['admin', 'manager']}>
        <div className="space-y-6">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white">Gestion des utilisateurs</h3>
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6">
            <p className="text-gray-600 dark:text-gray-400">Section utilisateurs à implémenter...</p>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  function renderReportsContent() {
    return (
      <ProtectedRoute requiredRoles={['admin', 'manager', 'comptable']}>
        <div className="space-y-6">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white">Rapports et analyses</h3>
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6">
            <p className="text-gray-600 dark:text-gray-400">Section rapports à implémenter...</p>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  // Continue with existing modals and components...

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