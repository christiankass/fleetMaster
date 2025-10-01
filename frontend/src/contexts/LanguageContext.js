import React, { createContext, useContext, useState, useEffect } from 'react';

const LanguageContext = createContext();

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

// Dictionnaire des traductions
const translations = {
  fr: {
    // Header
    'app.title': 'FacturApp',
    'app.description': 'Système de gestion de facturation professionnel',
    'user.logout': 'Déconnexion',
    'user.role.admin': 'Admin',
    'user.role.manager': 'Manager', 
    'user.role.comptable': 'Comptable',
    'user.role.support': 'Support',
    'user.role.utilisateur': 'Utilisateur',
    
    // Navigation
    'nav.dashboard': 'Tableau de bord',
    'nav.clients': 'Clients',
    'nav.products': 'Services',
    'nav.invoices': 'Factures',
    'nav.payments': 'Paiements',
    'nav.sales': 'Ventes',
    'nav.tools': 'Outils',
    'nav.stock': 'Stock',
    'nav.settings': 'Paramètres',
    'nav.users': 'Utilisateurs',
    'nav.reports': 'Rapports',
    'nav.subscriptions': 'Abonnements',
    
    // Dashboard
    'dashboard.title': 'Tableau de bord',
    'dashboard.welcome': 'Bienvenue dans',
    'dashboard.stats.totalClients': 'Clients total',
    'dashboard.stats.totalProducts': 'Services total',
    'dashboard.stats.totalInvoices': 'Factures total',
    'dashboard.stats.totalRevenue': 'Chiffre d\'affaires',
    'dashboard.exchangeRate': 'Taux de change USD/FC',
    
    // Clients Section
    'clients.title': 'Gestion des clients',
    'clients.add': 'Nouveau client',
    'clients.edit': 'Modifier le client',
    'clients.name': 'Nom du client',
    'clients.email': 'Email',
    'clients.phone': 'Téléphone',
    'clients.address': 'Adresse',
    'clients.actions': 'Actions',
    'clients.empty': 'Aucun client trouvé',
    
    // Client Form Fields
    'clients.form.title.new': 'Nouveau Client',
    'clients.form.title.edit': 'Modifier le Client',
    'clients.form.subtitle': 'Enregistrement d\'un client avec ses véhicules',
    'clients.form.firstName': 'Nom *',
    'clients.form.middleName': 'Postnom',
    'clients.form.lastName': 'Prénom',
    'clients.form.email': 'Email *',
    'clients.form.phone': 'Téléphone',
    'clients.form.address': 'Adresse',
    'clients.form.city': 'Ville',
    'clients.form.postalCode': 'Code postal',
    'clients.form.country': 'Pays',
    'clients.form.vehicles': 'Véhicules du client',
    'clients.form.addVehicle': '+ Ajouter un véhicule',
    'clients.form.vehicle': 'Véhicule',
    'clients.form.brand': 'Marque',
    'clients.form.model': 'Modèle',
    'clients.form.chassisNumber': 'Numéro de châssis',
    'clients.form.licensePlate': 'Plaque d\'immatriculation',
    'clients.form.subscriptionPlan': 'Formule d\'abonnement',
    'clients.form.selectBrand': 'Sélectionner une marque',
    'clients.form.selectModel': 'Sélectionner un modèle',
    'clients.form.choosePlan': 'Choisir une formule',
    'clients.form.requiredFields': 'Champs requis',
    'clients.form.requiredFieldsTooltip': 'Veuillez remplir les champs obligatoires (Nom et Email)',
    'clients.form.save': 'Enregistrer',
    'clients.form.update': 'Modifier',
    'clients.form.unlimited': 'illimité',
    'clients.form.maxVehicles': 'max {{count}} véhicules',
    'clients.form.perYear': '/an',
    
    // Services Section
    'products.title': 'Gestion des services',
    'products.add': 'Nouveau service',
    'products.edit': 'Modifier le service',
    'products.name': 'Nom du service',
    'products.description': 'Description',
    'products.priceUSD': 'Prix USD',
    'products.priceFC': 'Prix FC',
    'products.stock': 'Stock',
    'products.stockMin': 'Stock minimum',
    'products.stockManagement': 'Gestion stock',
    'products.actions': 'Actions',
    'products.empty': 'Aucun service trouvé',
    'products.category': 'Catégorie',
    'products.duration': 'Durée',
    'products.service': 'Service',
    'products.categories': 'Catégories',
    'products.viewAllCategories': 'Voir toutes les catégories',
    'products.newService': 'Nouveau Service',
    'products.editService': 'Modifier le Service',
    'products.addService': 'Ajouter un nouveau service automobile'
    
    // Invoices Section
    'invoices.title': 'Gestion des factures',
    'invoices.add': 'Nouvelle facture',
    'invoices.edit': 'Modifier la facture',
    'invoices.number': 'Numéro',
    'invoices.client': 'Client',
    'invoices.date': 'Date',
    'invoices.total': 'Total',
    'invoices.status': 'Statut',
    'invoices.actions': 'Actions',
    'invoices.empty': 'Aucune facture trouvée',
    'invoices.new': 'Nouvelle Facture',
    'invoices.edit': 'Modifier Facture',
    'invoices.amount': 'Montant',
    'invoices.dueDate': 'Échéance',
    'invoices.created': 'Facture créée',
    'invoices.updated': 'Facture mise à jour',
    'invoices.deleted': 'Facture supprimée',
    'invoices.status.draft': 'Brouillon',
    'invoices.status.sent': 'Envoyée',
    'invoices.status.paid': 'Payée',
    'invoices.status.payee': 'Payée',
    'invoices.status.overdue': 'En retard',
    'invoices.status.proforma': 'Proforma',
    
    // Payments Section
    'payments.title': 'Historique des paiements',
    'payments.invoice': 'Facture',
    'payments.amount': 'Montant',
    'payments.method': 'Méthode',
    'payments.date': 'Date',
    'payments.status': 'Statut',
    'payments.actions': 'Actions',
    'payments.empty': 'Aucun paiement trouvé',
    
    // Users Section
    'users.title': 'Gestion des utilisateurs',
    'users.add': 'Nouvel utilisateur',
    'users.name': 'Nom',
    'users.email': 'Email',
    'users.role': 'Rôle',
    'users.actions': 'Actions',
    
    // Sales Section
    'sales.title': 'Gestion des ventes',
    'sales.dashboard': 'Tableau de bord ventes',
    'sales.quotes': 'Devis',
    'sales.opportunities': 'Opportunités',
    'sales.orders': 'Commandes',
    'sales.activities': 'Activités',
    
    // Quotes
    'quotes.title': 'Gestion des devis',
    'quotes.add': 'Nouveau devis',
    'quotes.number': 'Numéro',
    'quotes.client': 'Client',
    'quotes.amount': 'Montant',
    'quotes.status': 'Statut',
    'quotes.validity': 'Validité',
    'quotes.actions': 'Actions',
    'quotes.convert': 'Convertir en facture',
    'quotes.status.draft': 'Brouillon',
    'quotes.status.sent': 'Envoyé',
    'quotes.status.accepted': 'Accepté',
    'quotes.status.rejected': 'Refusé',
    'quotes.status.expired': 'Expiré',
    
    // Opportunities
    'opportunities.title': 'Gestion des opportunités',
    'opportunities.add': 'Nouvelle opportunité',
    'opportunities.name': 'Nom',
    'opportunities.client': 'Client',
    'opportunities.value': 'Valeur',
    'opportunities.probability': 'Probabilité',
    'opportunities.stage': 'Étape',
    'opportunities.priority': 'Priorité',
    'opportunities.stage.prospect': 'Prospect',
    'opportunities.stage.qualification': 'Qualification',
    'opportunities.stage.proposal': 'Proposition',
    'opportunities.stage.negotiation': 'Négociation',
    'opportunities.stage.won': 'Gagné',
    'opportunities.stage.lost': 'Perdu',
    
    // Orders
    'orders.title': 'Gestion des commandes',
    'orders.add': 'Nouvelle commande',
    'orders.number': 'Numéro',
    'orders.client': 'Client',
    'orders.amount': 'Montant',
    'orders.status': 'Statut',
    'orders.delivery': 'Livraison',
    'orders.status.new': 'Nouvelle',
    'orders.status.confirmed': 'Confirmée',
    'orders.status.preparing': 'En préparation',
    'orders.status.shipped': 'Expédiée',
    'orders.status.delivered': 'Livrée',
    'orders.status.cancelled': 'Annulée',
    
    // Buttons
    'btn.add': 'Ajouter',
    'btn.edit': 'Modifier',
    'btn.delete': 'Supprimer',
    'btn.save': 'Enregistrer',
    'btn.cancel': 'Annuler',
    'btn.close': 'Fermer',
    'btn.confirm': 'Confirmer',
    'btn.view': 'Voir',
    'btn.send': 'Envoyer',
    'btn.simulate': 'Simuler paiement',
    'btn.markPaid': 'Marquer payée',
    'btn.validate': 'Valider',
    'btn.refresh': 'Actualiser',
    'btn.details': 'Détails',
    'btn.viewAll': 'Voir toutes',
    'btn.create': 'Créer',
    'btn.generate': 'Générer',
    'btn.print': 'Imprimer',
    'btn.export': 'Exporter',
    'btn.modify': 'Modifier',
    'btn.manage': 'Gérer',
    'btn.new': 'Nouveau'
    
    // Forms
    'form.name': 'Nom',
    'form.email': 'Email',
    'form.phone': 'Téléphone',
    'form.address': 'Adresse',
    'form.description': 'Description',
    'form.price': 'Prix',
    'form.quantity': 'Quantité',
    'form.currency': 'Devise',
    'form.notes': 'Notes',
    
    // Messages
    'msg.success': 'Succès',
    'msg.error': 'Erreur',
    'msg.warning': 'Attention',
    'msg.info': 'Information',
    'msg.confirm.delete': 'Êtes-vous sûr de vouloir supprimer cet élément ?',
    'msg.confirm.deleteClient': 'Êtes-vous sûr de vouloir supprimer ce client ?',
    'msg.loadingData': 'Chargement des données',
    'msg.loadingClients': 'Chargement des clients...',
    'msg.noClients': 'Aucun client enregistré',
    'msg.noVehicles': 'Aucun véhicule',
    'msg.loadingCategories': 'Erreur lors du chargement des catégories',
    'msg.clientDeleted': 'Client supprimé avec succès',
    'msg.clientDeleteError': 'Erreur lors de la suppression du client',
    'msg.serviceCreated': 'Service créé avec succès',
    'msg.serviceModified': 'Service modifié avec succès',
    'msg.categoryCreated': 'Catégorie créée avec succès',
    'msg.clientCreated': 'Le client {{name}} a été créé avec succès',
    'msg.clientModified': 'Le client {{name}} a été modifié avec succès',
    'msg.dataLoadingError': 'Erreur lors du chargement des données'
    
    // Login
    'login.title': 'Connexion',
    'login.subtitle': 'Connectez-vous à votre compte',
    'login.email': 'Adresse email',
    'login.password': 'Mot de passe',
    'login.signin': 'Se connecter',
    'login.demo': 'Comptes de démonstration',
    
    // Common
    'common.loading': 'Chargement...',
    'common.noData': 'Aucune donnée disponible',
    'common.search': 'Rechercher',
    'common.filter': 'Filtrer',
    'common.sort': 'Trier',
    'common.export': 'Exporter',
    'common.import': 'Importer',
    'common.quickActions': 'Actions rapides',

    // Reports
    'reports.title': 'Rapports et analyses',
    'reports.subtitle': 'Analyses détaillées de votre activité',
    'reports.selectType': 'Sélectionner un type de rapport',
    'reports.generating': 'Génération du rapport',
    'reports.export': 'Export',
    'reports.export.pdf.processing': 'Génération du PDF en cours...',
    'reports.export.pdf.success': 'Rapport PDF généré avec succès',
    'reports.export.excel.processing': 'Génération du fichier Excel en cours...',
    'reports.export.excel.success': 'Rapport Excel généré avec succès',
    
    'reports.overview': 'Vue d\'ensemble',
    'reports.overview.desc': 'Aperçu général de l\'activité',
    'reports.clients': 'Rapport Clients',
    'reports.clients.desc': 'Analyse détaillée des clients',
    'reports.services': 'Rapport Services',
    'reports.services.desc': 'Performance des services',
    'reports.financial': 'Rapport Financier',
    'reports.financial.desc': 'Analyse financière et revenus',
    'reports.sales': 'Rapport Ventes',
    'reports.sales.desc': 'Suivi des ventes et devis',
    'reports.tools': 'Rapport Outils',
    'reports.tools.desc': 'État des stocks et outils',
    
    'reports.filters.today': 'Aujourd\'hui',
    'reports.filters.thisWeek': 'Cette semaine',
    'reports.filters.thisMonth': 'Ce mois',
    'reports.filters.thisYear': 'Cette année',
    'reports.filters.custom': 'Personnalisé',
    
    'reports.monthlyRevenue': 'Revenus mensuels',
    'reports.serviceDistribution': 'Répartition des services',
    'reports.topClients': 'Meilleurs clients',
    'reports.popularServices': 'Services populaires',
    
    'reports.stats.totalClients': 'Total Clients',
    'reports.stats.totalServices': 'Total Services',
    'reports.stats.totalInvoices': 'Total Factures',
    'reports.stats.totalRevenue': 'Chiffre d\'affaires',
    'reports.stats.activeClients': 'Clients actifs',
    'reports.stats.newClientsThisMonth': 'Nouveaux clients ce mois',
    'reports.stats.averageSpending': 'Dépense moyenne',
    'reports.stats.mostPopular': 'Le plus populaire',
    'reports.stats.averagePrice': 'Prix moyen',
    'reports.stats.totalUSD': 'Total USD',
    'reports.stats.totalFC': 'Total FC',
    'reports.stats.exchangeRate': 'Taux de change',
    'reports.stats.unpaidInvoices': 'Factures impayées',
    'reports.stats.totalQuotes': 'Total devis',
    'reports.stats.convertedQuotes': 'Devis convertis',
    'reports.stats.conversionRate': 'Taux de conversion',
    'reports.stats.pipelineValue': 'Valeur pipeline',
    'reports.stats.totalTools': 'Total outils',
    'reports.stats.availableTools': 'Outils disponibles',
    'reports.stats.toolsInUse': 'Outils en utilisation',
    'reports.stats.lowStockAlerts': 'Alertes stock bas',

    // Subscriptions
    'subscriptions.title': 'Gestion des Abonnements',
    'subscriptions.subtitle': 'Gérez votre abonnement et formules',
    'subscriptions.tabs.overview': 'Vue d\'ensemble',
    'subscriptions.tabs.plans': 'Formules',
    'subscriptions.tabs.history': 'Historique',
    'subscriptions.tabs.management': 'Gestion Prix',
    'subscriptions.currentPlan': 'Abonnement Actuel',
    'subscriptions.plan': 'Formule',
    'subscriptions.price': 'Prix',
    'subscriptions.vehicles': 'Véhicules',
    'subscriptions.expiry': 'Expiration',
    'subscriptions.daysLeft': 'jours restants',
    'subscriptions.autoRenewal': 'Renouvellement automatique',
    'subscriptions.changePlan': 'Changer de formule',
    'subscriptions.vehicleUsage': 'Utilisation des véhicules',
    'subscriptions.vehicle': 'véhicule',
    'subscriptions.allocation': 'répartition',
    'subscriptions.current': 'Actuel',
    'subscriptions.selectPlan': 'Sélectionner',
    'subscriptions.subscriptionHistory': 'Historique des abonnements',
    'subscriptions.noHistory': 'Aucun historique d\'abonnement',
    'subscriptions.priceManagement': 'Gestion des Prix',
    'subscriptions.perYear': 'par an',
    'subscriptions.success': 'Succès',
    'subscriptions.error': 'Erreur',
    'subscriptions.priceUpdated': 'Prix mis à jour avec succès',
    'subscriptions.planChanged': 'Formule changée vers {{plan}}',
    'subscriptions.vehicleLimitExceeded': 'Limite de véhicules dépassée: {{limit}} max, vous avez {{current}}',
    'subscriptions.invoiceGenerated': 'Facture d\'abonnement générée',
    'subscriptions.autoRenewalEnabled': 'Renouvellement automatique activé',
    'subscriptions.autoRenewalDisabled': 'Renouvellement automatique désactivé',
    'subscriptions.status.active': 'Actif',
    'subscriptions.status.inactive': 'Inactif',
    'subscriptions.status.expired': 'Expiré',
    
    // Configuration Section
    'config.title': 'Configuration de l\'application',
    'config.general': 'Paramètres généraux',
    'config.logo': 'Logo de l\'application',
    'config.logo.upload': 'Téléverser un nouveau logo',
    'config.logo.current': 'Logo actuel',
    'config.logo.change': 'Changer le logo',
    'config.users': 'Gestion des utilisateurs',
    'config.users.activate': 'Activer',
    'config.users.deactivate': 'Désactiver',
    'config.users.status': 'Statut',
    'config.users.active': 'Actif',
    'config.users.inactive': 'Inactif',
    'config.users.permissions': 'Permissions',
    'config.users.role': 'Rôle',
    'config.users.lastLogin': 'Dernière connexion',
    'config.app': 'Application',
    'config.app.name': 'Nom de l\'application',
    'config.app.theme': 'Thème par défaut',
    'config.app.language': 'Langue par défaut',
    'config.exchange_rate': 'Taux de change',
    'config.new_rate': 'Nouveau taux (USD → FC)',
    'config.current_rate': 'Taux actuel',
    'config.update': 'Mettre à jour',
    'config.save': 'Sauvegarder'
  },
  en: {
    // Header
    'app.title': 'FacturApp',
    'app.description': 'Professional billing management system',
    'user.logout': 'Logout',
    'user.role.admin': 'Admin',
    'user.role.manager': 'Manager',
    'user.role.comptable': 'Accountant',
    'user.role.support': 'Support',
    'user.role.utilisateur': 'User',
    
    // Navigation
    'nav.dashboard': 'Dashboard',
    'nav.clients': 'Clients',
    'nav.products': 'Services',
    'nav.invoices': 'Invoices',
    'nav.payments': 'Payments',
    'nav.sales': 'Sales',
    'nav.tools': 'Tools',
    'nav.stock': 'Stock',
    'nav.settings': 'Settings',
    'nav.users': 'Users',
    'nav.reports': 'Reports',
    'nav.subscriptions': 'Subscriptions',
    
    // Dashboard
    'dashboard.title': 'Dashboard',
    'dashboard.welcome': 'Welcome to',
    'dashboard.stats.totalClients': 'Total Clients',
    'dashboard.stats.totalProducts': 'Total Services',
    'dashboard.stats.totalInvoices': 'Total Invoices',
    'dashboard.stats.totalRevenue': 'Total Revenue',
    'dashboard.exchangeRate': 'USD/FC Exchange Rate',
    
    // Clients Section
    'clients.title': 'Client Management',
    'clients.add': 'New Client',
    'clients.edit': 'Edit Client',
    'clients.name': 'Client Name',
    'clients.email': 'Email',
    'clients.phone': 'Phone',
    'clients.address': 'Address',
    'clients.actions': 'Actions',
    'clients.empty': 'No clients found',
    
    // Client Form Fields
    'clients.form.title.new': 'New Client',
    'clients.form.title.edit': 'Edit Client',
    'clients.form.subtitle': 'Register a client with their vehicles',
    'clients.form.firstName': 'Name *',
    'clients.form.middleName': 'Middle Name',
    'clients.form.lastName': 'Last Name',
    'clients.form.email': 'Email *',
    'clients.form.phone': 'Phone',
    'clients.form.address': 'Address',
    'clients.form.city': 'City',
    'clients.form.postalCode': 'Postal Code',
    'clients.form.country': 'Country',
    'clients.form.vehicles': 'Client Vehicles',
    'clients.form.addVehicle': '+ Add Vehicle',
    'clients.form.vehicle': 'Vehicle',
    'clients.form.brand': 'Brand',
    'clients.form.model': 'Model',
    'clients.form.chassisNumber': 'Chassis Number',
    'clients.form.licensePlate': 'License Plate',
    'clients.form.subscriptionPlan': 'Subscription Plan',
    'clients.form.selectBrand': 'Select a brand',
    'clients.form.selectModel': 'Select a model',
    'clients.form.choosePlan': 'Choose a plan',
    'clients.form.requiredFields': 'Required Fields',
    'clients.form.requiredFieldsTooltip': 'Please fill in required fields (Name and Email)',
    'clients.form.save': 'Save',
    'clients.form.update': 'Update',
    'clients.form.unlimited': 'unlimited',
    'clients.form.maxVehicles': 'max {{count}} vehicles',
    'clients.form.perYear': '/year',
    
    // Services Section
    'products.title': 'Service Management',
    'products.add': 'New Service',
    'products.edit': 'Edit Service',
    'products.name': 'Service Name',
    'products.description': 'Description',
    'products.priceUSD': 'Price USD',
    'products.priceFC': 'Price FC',
    'products.stock': 'Stock',
    'products.stockMin': 'Min Stock',
    'products.stockManagement': 'Stock Management',
    'products.actions': 'Actions',
    'products.empty': 'No services found',
    'products.category': 'Category',
    'products.duration': 'Duration',
    'products.service': 'Service',
    'products.categories': 'Categories',
    'products.viewAllCategories': 'View All Categories',
    'products.newService': 'New Service',
    'products.editService': 'Edit Service',
    'products.addService': 'Add a new automotive service'
    
    // Invoices Section
    'invoices.title': 'Invoice Management',
    'invoices.add': 'New Invoice',
    'invoices.edit': 'Edit Invoice',
    'invoices.number': 'Number',
    'invoices.client': 'Client',
    'invoices.date': 'Date',
    'invoices.total': 'Total',
    'invoices.status': 'Status',
    'invoices.actions': 'Actions',
    'invoices.empty': 'No invoices found',
    'invoices.new': 'New Invoice',
    'invoices.amount': 'Amount',
    'invoices.dueDate': 'Due Date',
    'invoices.created': 'Invoice created',
    'invoices.updated': 'Invoice updated',
    'invoices.deleted': 'Invoice deleted',
    'invoices.status.draft': 'Draft',
    'invoices.status.sent': 'Sent',
    'invoices.status.paid': 'Paid',
    'invoices.status.payee': 'Paid',
    'invoices.status.overdue': 'Overdue',
    'invoices.status.proforma': 'Proforma',
    
    // Payments Section
    'payments.title': 'Payment History',
    'payments.invoice': 'Invoice',
    'payments.amount': 'Amount',
    'payments.method': 'Method',
    'payments.date': 'Date',
    'payments.status': 'Status',
    'payments.actions': 'Actions',
    'payments.empty': 'No payments found',
    
    // Users Section
    'users.title': 'User Management',
    'users.add': 'New User',
    'users.name': 'Name',
    'users.email': 'Email',
    'users.role': 'Role',
    'users.actions': 'Actions',
    
    // Sales Section
    'sales.title': 'Sales Management',
    'sales.dashboard': 'Sales Dashboard',
    'sales.quotes': 'Quotes',
    'sales.opportunities': 'Opportunities',
    'sales.orders': 'Orders',
    'sales.activities': 'Activities',
    
    // Quotes
    'quotes.title': 'Quote Management',
    'quotes.add': 'New Quote',
    'quotes.number': 'Number',
    'quotes.client': 'Client',
    'quotes.amount': 'Amount',
    'quotes.status': 'Status',
    'quotes.validity': 'Validity',
    'quotes.actions': 'Actions',
    'quotes.convert': 'Convert to Invoice',
    'quotes.status.draft': 'Draft',
    'quotes.status.sent': 'Sent',
    'quotes.status.accepted': 'Accepted',
    'quotes.status.rejected': 'Rejected',
    'quotes.status.expired': 'Expired',
    
    // Opportunities
    'opportunities.title': 'Opportunity Management',
    'opportunities.add': 'New Opportunity',
    'opportunities.name': 'Name',
    'opportunities.client': 'Client',
    'opportunities.value': 'Value',
    'opportunities.probability': 'Probability',
    'opportunities.stage': 'Stage',
    'opportunities.priority': 'Priority',
    'opportunities.stage.prospect': 'Prospect',
    'opportunities.stage.qualification': 'Qualification',
    'opportunities.stage.proposal': 'Proposal',
    'opportunities.stage.negotiation': 'Negotiation',
    'opportunities.stage.won': 'Won',
    'opportunities.stage.lost': 'Lost',
    
    // Orders
    'orders.title': 'Order Management',
    'orders.add': 'New Order',
    'orders.number': 'Number',
    'orders.client': 'Client',
    'orders.amount': 'Amount',
    'orders.status': 'Status',
    'orders.delivery': 'Delivery',
    'orders.status.new': 'New',
    'orders.status.confirmed': 'Confirmed',
    'orders.status.preparing': 'Preparing',
    'orders.status.shipped': 'Shipped',
    'orders.status.delivered': 'Delivered',
    'orders.status.cancelled': 'Cancelled',
    
    // Buttons
    'btn.add': 'Add',
    'btn.edit': 'Edit',
    'btn.delete': 'Delete',
    'btn.save': 'Save',
    'btn.cancel': 'Cancel',
    'btn.close': 'Close',
    'btn.confirm': 'Confirm',
    'btn.view': 'View',
    'btn.send': 'Send',
    'btn.simulate': 'Simulate Payment',
    'btn.markPaid': 'Mark Paid',
    'btn.validate': 'Validate',
    'btn.refresh': 'Refresh',
    'btn.details': 'Details',
    'btn.viewAll': 'View All',
    'btn.create': 'Create',
    'btn.generate': 'Generate',
    'btn.print': 'Print',
    'btn.export': 'Export',
    'btn.modify': 'Modify',
    'btn.manage': 'Manage',
    'btn.new': 'New'
    
    // Forms
    'form.name': 'Name',
    'form.email': 'Email',
    'form.phone': 'Phone',
    'form.address': 'Address',
    'form.description': 'Description',
    'form.price': 'Price',
    'form.quantity': 'Quantity',
    'form.currency': 'Currency',
    'form.notes': 'Notes',
    
    // Messages
    'msg.success': 'Success',
    'msg.error': 'Error',
    'msg.warning': 'Warning',
    'msg.info': 'Information',
    'msg.confirm.delete': 'Are you sure you want to delete this item?',
    
    // Login
    'login.title': 'Login',
    'login.subtitle': 'Sign in to your account',
    'login.email': 'Email address',
    'login.password': 'Password',
    'login.signin': 'Sign in',
    'login.demo': 'Demo accounts',
    
    // Common
    'common.loading': 'Loading...',
    'common.noData': 'No data available',
    'common.search': 'Search',
    'common.filter': 'Filter',
    'common.sort': 'Sort',
    'common.export': 'Export',
    'common.import': 'Import',
    'common.quickActions': 'Quick Actions',

    // Reports
    'reports.title': 'Reports & Analytics',
    'reports.subtitle': 'Detailed analysis of your activity',
    'reports.selectType': 'Select report type',
    'reports.generating': 'Generating report',
    'reports.export': 'Export',
    'reports.export.pdf.processing': 'Generating PDF...',
    'reports.export.pdf.success': 'PDF report generated successfully',
    'reports.export.excel.processing': 'Generating Excel file...',
    'reports.export.excel.success': 'Excel report generated successfully',
    
    'reports.overview': 'Overview',
    'reports.overview.desc': 'General activity overview',
    'reports.clients': 'Client Report',
    'reports.clients.desc': 'Detailed client analysis',
    'reports.services': 'Service Report',
    'reports.services.desc': 'Service performance',
    'reports.financial': 'Financial Report',
    'reports.financial.desc': 'Financial analysis and revenue',
    'reports.sales': 'Sales Report',
    'reports.sales.desc': 'Sales and quotes tracking',
    'reports.tools': 'Tools Report',
    'reports.tools.desc': 'Stock status and tools',
    
    'reports.filters.today': 'Today',
    'reports.filters.thisWeek': 'This Week',
    'reports.filters.thisMonth': 'This Month',
    'reports.filters.thisYear': 'This Year',
    'reports.filters.custom': 'Custom',
    
    'reports.monthlyRevenue': 'Monthly Revenue',
    'reports.serviceDistribution': 'Service Distribution',
    'reports.topClients': 'Top Clients',
    'reports.popularServices': 'Popular Services',
    
    'reports.stats.totalClients': 'Total Clients',
    'reports.stats.totalServices': 'Total Services',
    'reports.stats.totalInvoices': 'Total Invoices',
    'reports.stats.totalRevenue': 'Total Revenue',
    'reports.stats.activeClients': 'Active Clients',
    'reports.stats.newClientsThisMonth': 'New Clients This Month',
    'reports.stats.averageSpending': 'Average Spending',
    'reports.stats.mostPopular': 'Most Popular',
    'reports.stats.averagePrice': 'Average Price',
    'reports.stats.totalUSD': 'Total USD',
    'reports.stats.totalFC': 'Total FC',
    'reports.stats.exchangeRate': 'Exchange Rate',
    'reports.stats.unpaidInvoices': 'Unpaid Invoices',
    'reports.stats.totalQuotes': 'Total Quotes',
    'reports.stats.convertedQuotes': 'Converted Quotes',
    'reports.stats.conversionRate': 'Conversion Rate',
    'reports.stats.pipelineValue': 'Pipeline Value',
    'reports.stats.totalTools': 'Total Tools',
    'reports.stats.availableTools': 'Available Tools',
    'reports.stats.toolsInUse': 'Tools In Use',
    'reports.stats.lowStockAlerts': 'Low Stock Alerts',

    // Subscriptions
    'subscriptions.title': 'Subscription Management',
    'subscriptions.subtitle': 'Manage your subscription and plans',
    'subscriptions.tabs.overview': 'Overview',
    'subscriptions.tabs.plans': 'Plans',
    'subscriptions.tabs.history': 'History',
    'subscriptions.tabs.management': 'Price Management',
    'subscriptions.currentPlan': 'Current Subscription',
    'subscriptions.plan': 'Plan',
    'subscriptions.price': 'Price',
    'subscriptions.vehicles': 'Vehicles',
    'subscriptions.expiry': 'Expiry',
    'subscriptions.daysLeft': 'days left',
    'subscriptions.autoRenewal': 'Auto Renewal',
    'subscriptions.changePlan': 'Change Plan',
    'subscriptions.vehicleUsage': 'Vehicle Usage',
    'subscriptions.vehicle': 'vehicle',
    'subscriptions.allocation': 'allocation',
    'subscriptions.current': 'Current',
    'subscriptions.selectPlan': 'Select Plan',
    'subscriptions.subscriptionHistory': 'Subscription History',
    'subscriptions.noHistory': 'No subscription history',
    'subscriptions.priceManagement': 'Price Management',
    'subscriptions.perYear': 'per year',
    'subscriptions.success': 'Success',
    'subscriptions.error': 'Error',
    'subscriptions.priceUpdated': 'Price updated successfully',
    'subscriptions.planChanged': 'Plan changed to {{plan}}',
    'subscriptions.vehicleLimitExceeded': 'Vehicle limit exceeded: {{limit}} max, you have {{current}}',
    'subscriptions.invoiceGenerated': 'Subscription invoice generated',
    'subscriptions.autoRenewalEnabled': 'Auto renewal enabled',
    'subscriptions.autoRenewalDisabled': 'Auto renewal disabled',
    'subscriptions.status.active': 'Active',
    'subscriptions.status.inactive': 'Inactive',
    'subscriptions.status.expired': 'Expired',
    
    // Configuration Section
    'config.title': 'Application Configuration',
    'config.general': 'General Settings',
    'config.logo': 'Application Logo',
    'config.logo.upload': 'Upload New Logo',
    'config.logo.current': 'Current Logo',
    'config.logo.change': 'Change Logo',
    'config.users': 'User Management',
    'config.users.activate': 'Activate',
    'config.users.deactivate': 'Deactivate',
    'config.users.status': 'Status',
    'config.users.active': 'Active',
    'config.users.inactive': 'Inactive',
    'config.users.permissions': 'Permissions',
    'config.users.role': 'Role',
    'config.users.lastLogin': 'Last Login',
    'config.app': 'Application',
    'config.app.name': 'Application Name',
    'config.app.theme': 'Default Theme',
    'config.app.language': 'Default Language',
    'config.exchange_rate': 'Exchange rate',
    'config.new_rate': 'New rate (USD → FC)',
    'config.current_rate': 'Current rate',
    'config.update': 'Update',
    'config.save': 'Save'
  }
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(() => {
    // Vérifier localStorage d'abord, sinon utiliser la langue du navigateur
    const savedLanguage = localStorage.getItem('language');
    if (savedLanguage && translations[savedLanguage]) {
      return savedLanguage;
    }
    // Détecter la langue du navigateur
    const browserLanguage = navigator.language.slice(0, 2);
    return translations[browserLanguage] ? browserLanguage : 'fr';
  });

  const changeLanguage = (newLanguage) => {
    if (translations[newLanguage] && newLanguage !== language) {
      console.log('Changement de langue:', language, '→', newLanguage);
      
      // Utiliser requestAnimationFrame pour éviter ResizeObserver errors
      requestAnimationFrame(() => {
        setLanguage(newLanguage);
        localStorage.setItem('language', newLanguage);
      });
    }
  };

  const t = (key, params = {}) => {
    let translation = translations[language][key] || key;
    
    // Remplacer les paramètres de template (ex: {{plan}} avec la valeur fournie)
    if (params && typeof translation === 'string') {
      Object.keys(params).forEach(param => {
        const regex = new RegExp(`{{${param}}}`, 'g');
        translation = translation.replace(regex, params[param]);
      });
    }
    
    return translation;
  };

  // Mémoriser la valeur du contexte pour éviter les re-rendus inutiles
  const value = React.useMemo(() => ({
    language,
    changeLanguage,
    t,
    availableLanguages: [
      { code: 'fr', name: 'Français', flag: '🇫🇷' },
      { code: 'en', name: 'English', flag: '🇺🇸' }
    ]
  }), [language]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};