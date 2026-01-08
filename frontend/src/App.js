import React, { useEffect } from 'react';
import './App.css';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import { LanguageProvider, useLanguage } from './contexts/LanguageContext';
import { AppProvider, useApp } from './contexts/AppContext';
import Login from './components/Login';
import UserManagement from './components/UserManagement';
import Settings from './components/Settings';
import PrintModals from './components/PrintModals';

// Constantes
import { getNavigationItems } from './constants';

// Composants refactorisés
import { Sidebar, Header } from './components/layout';
import { 
  Dashboard, 
  ClientsSection, 
  ServicesSection,
  FacturesSection,
  MissionsSection,
  PaymentsSection,
  SalesSection,
  ToolsSection,
  ReportsSection,
  SubscriptionsSection
} from './components/sections';
import {
  ServiceModal,
  OutilModal,
  EquipementModal,
  PaiementModal,
  CategoriesListModal,
  ClientModal,
  FactureModal,
  DevisModal,
  ProformaModal,
  MissionModal,
  MissionDetailsModal,
  ClientDetailsModal,
  FactureDetailsModal,
  PaiementDetailsModal,
  DevisDetailsModal,
  OpportuniteDetailsModal,
  ParametresModal
} from './components/modals';

const AppContent = () => {
  const { user, logout } = useAuth();
  const { t, language, changeLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  
  // Utiliser le Context pour tous les états et fonctions
  const {
    // Données
    clients, services, factures, devis, proformas, missions, paiements, opportunites,
    mesOutils, outils, equipements, categories, users, stats, missionStats, tauxChange,
    loading, entrepriseSettings,

    // Navigation
    activeSection, setActiveSection, sidebarCollapsed, setSidebarCollapsed,
    mobileMenuOpen, setMobileMenuOpen,

    // Modals
    showClientModal, setShowClientModal, showClientDetailsModal, setShowClientDetailsModal,
    selectedClientDetails, setSelectedClientDetails, showServiceModal, setShowServiceModal,
    showFactureModal, setShowFactureModal, showFactureDetailsModal, setShowFactureDetailsModal,
    selectedFactureDetails, setSelectedFactureDetails, showPaiementDetailsModal, setShowPaiementDetailsModal,
    selectedPaiementDetails, setSelectedPaiementDetails, showDevisDetailsModal, setShowDevisDetailsModal,
    selectedDevisDetails, setSelectedDevisDetails, showMissionDetailsModal, setShowMissionDetailsModal,
    selectedMissionDetails, setSelectedMissionDetails, showOpportuniteDetailsModal, setShowOpportuniteDetailsModal,
    selectedOpportuniteDetails, setSelectedOpportuniteDetails, showCategoriesListModal, setShowCategoriesListModal,
    showPaiementModal, setShowPaiementModal, showParametresModal, setShowParametresModal,
    showDevisModal, setShowDevisModal, showProformaModal, setShowProformaModal,
    showMissionModal, setShowMissionModal, showOpportuniteModal, setShowOpportuniteModal,
    showOutilModal, setShowOutilModal, showEquipementModal, setShowEquipementModal,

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

    // Formulaires
    clientForm, setClientForm, serviceForm, setServiceForm, factureForm, setFactureForm,
    devisForm, setDevisForm, proformaForm, setProformaForm, missionForm, setMissionForm,
    paiementForm, setPaiementForm, opportuniteForm, setOpportuniteForm, outilForm, setOutilForm,
    equipementForm, setEquipementForm,

    // États d'édition
    editingClient, setEditingClient, editingService, setEditingService,
    editingFacture, setEditingFacture, editingMission, setEditingMission,
    editingOpportunite, setEditingOpportunite, editingOutil, setEditingOutil,
    editingEquipement, setEditingEquipement,

    // Notifications
    notification, setNotification, notifications, showNotifications, setShowNotifications,
    showAllNotifications, setShowAllNotifications, showNotification, deleteNotification,
    markNotificationAsRead, markAllNotificationsAsRead, getUnreadNotificationsCount,
    getNotificationIcon, getNotificationColor,

    // Fonctions CRUD
    loadData, apiCall, resetClientForm, saveClient, saveService, saveFacture,
    saveDevis, saveProforma, saveMission, savePaiement, saveOpportunite,
    saveOutil, saveEquipement, resetMissionForm,

    // Abonnements
    subscriptionPlans, currentSubscription, toggleAutoRenewal,
    handlePlanChange, handleSubscriptionRenewal,

    // Utilitaires
    closeAllModals, canAccessSection, appConfig, setClients, setServices, setFactures,
    setDevis, setProformas, setMissions, setPaiements, setOpportunites, setOutils, setEquipements, setCategories
  } = useApp();

  // Navigation items
  const navigationItems = getNavigationItems(t);

  // Debug user state
  useEffect(() => {
    console.log('👤 User state changed:', user ? user.email : 'null');
  }, [user]);

  // ===== RENDU DES SECTIONS =====
  const renderDashboardContent = () => (
    <Dashboard
      stats={stats}
      clients={clients}
      services={services}
      factures={factures}
      missions={missions}
      mesOutils={mesOutils}
      missionStats={missionStats}
      tauxChange={tauxChange}
      user={user}
      t={t}
      setActiveSection={setActiveSection}
      setSelectedFactureTab={setSelectedFactureTab}
      setShowFactureModal={setShowFactureModal}
      setShowDevisModal={setShowDevisModal}
      setShowOutilModal={setShowOutilModal}
      setSelectedMissionDetails={setSelectedMissionDetails}
      setShowMissionDetailsModal={setShowMissionDetailsModal}
    />
  );

  const renderClientsContent = () => (
    <ClientsSection
      clients={clients}
      searchClients={searchClients}
      setSearchClients={setSearchClients}
      t={t}
      closeAllModals={closeAllModals}
      resetClientForm={resetClientForm}
      setShowClientModal={setShowClientModal}
      setPrintClient={setPrintClient}
      setShowPrintClientModal={setShowPrintClientModal}
      apiCall={apiCall}
      setClients={setClients}
      showNotification={showNotification}
    />
  );

  const renderServicesContent = () => (
    <ServicesSection
      services={services}
      searchServices={searchServices}
      setSearchServices={setSearchServices}
      t={t}
      closeAllModals={closeAllModals}
      setShowServiceModal={setShowServiceModal}
      setShowCategoriesListModal={setShowCategoriesListModal}
      setCategories={setCategories}
      setEditingService={setEditingService}
      setServiceForm={setServiceForm}
      apiCall={apiCall}
      setServices={setServices}
      showNotification={showNotification}
    />
  );

  const renderFacturesContent = () => (
    <FacturesSection
      factures={factures}
      devis={devis}
      proformas={proformas}
      searchFactures={searchFactures}
      setSearchFactures={setSearchFactures}
      selectedFactureTab={selectedFactureTab}
      setSelectedFactureTab={setSelectedFactureTab}
      t={t}
      closeAllModals={closeAllModals}
      setShowFactureModal={setShowFactureModal}
      setShowDevisModal={setShowDevisModal}
      setShowProformaModal={setShowProformaModal}
      setPrintInvoice={setPrintFacture}
      setShowPrintModal={setShowPrintModal}
      setSelectedFactureDetails={setSelectedFactureDetails}
      setShowFactureDetailsModal={setShowFactureDetailsModal}
      setSelectedDevisDetails={setSelectedDevisDetails}
      setShowDevisDetailsModal={setShowDevisDetailsModal}
      apiCall={apiCall}
      setFactures={setFactures}
      setDevis={setDevis}
      setProformas={setProformas}
      showNotification={showNotification}
    />
  );

  const renderMissionsContent = () => (
    <MissionsSection
      missions={missions}
      users={users}
      closeAllModals={closeAllModals}
      setShowMissionModal={setShowMissionModal}
      setSelectedMissionDetails={setSelectedMissionDetails}
      setShowMissionDetailsModal={setShowMissionDetailsModal}
      setPrintMission={setPrintMission}
      setShowPrintMissionModal={setShowPrintMissionModal}
      apiCall={apiCall}
      setMissions={setMissions}
      showNotification={showNotification}
    />
  );

  const renderPaymentsContent = () => (
    <PaymentsSection
      paiements={paiements}
      searchPaiements={searchPaiements}
      setSearchPaiements={setSearchPaiements}
      t={t}
      closeAllModals={closeAllModals}
      setShowPaiementModal={setShowPaiementModal}
      setSelectedPaiementDetails={setSelectedPaiementDetails}
      setShowPaiementDetailsModal={setShowPaiementDetailsModal}
      apiCall={apiCall}
      setPaiements={setPaiements}
      showNotification={showNotification}
    />
  );

  const renderSalesContent = () => (
    <SalesSection
      opportunites={opportunites}
      clients={clients}
      t={t}
      closeAllModals={closeAllModals}
      setShowOpportuniteModal={setShowOpportuniteModal}
      setSelectedOpportuniteDetails={setSelectedOpportuniteDetails}
      setShowOpportuniteDetailsModal={setShowOpportuniteDetailsModal}
      apiCall={apiCall}
      setOpportunites={setOpportunites}
      showNotification={showNotification}
    />
  );

  const renderToolsContent = () => (
    <ToolsSection
      outils={outils}
      equipements={equipements}
      selectedOutilTab={selectedOutilTab}
      setSelectedOutilTab={setSelectedOutilTab}
      t={t}
      closeAllModals={closeAllModals}
      setShowOutilModal={setShowOutilModal}
      setShowEquipementModal={setShowEquipementModal}
      setEditingOutil={setEditingOutil}
      setOutilForm={setOutilForm}
      setEditingEquipement={setEditingEquipement}
      setEquipementForm={setEquipementForm}
      setPrintOutil={setPrintOutil}
      setShowPrintOutilModal={setShowPrintOutilModal}
      setPrintEquipement={setPrintEquipement}
      setShowPrintEquipementModal={setShowPrintEquipementModal}
      apiCall={apiCall}
      setOutils={setOutils}
      setEquipements={setEquipements}
      showNotification={showNotification}
    />
  );

  const renderReportsContent = () => (
    <ReportsSection
      stats={stats}
      factures={factures}
      paiements={paiements}
      clients={clients}
      t={t}
    />
  );

  const renderUsersContent = () => (
    <div className="space-y-6">
      <h3 className="text-lg font-medium text-gray-900 dark:text-white">{t('users.title')}</h3>
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6">
        <UserManagement />
      </div>
    </div>
  );

  const renderSubscriptionsContent = () => (
    <SubscriptionsSection
      clients={clients}
      user={user}
      t={t}
      subscriptionPlans={subscriptionPlans}
      currentSubscription={currentSubscription}
      selectedSubscriptionTab={selectedSubscriptionTab}
      setSelectedSubscriptionTab={setSelectedSubscriptionTab}
      toggleAutoRenewal={toggleAutoRenewal}
      handlePlanChange={handlePlanChange}
      handleSubscriptionRenewal={handleSubscriptionRenewal}
      showNotification={showNotification}
    />
  );

  const renderContent = () => {
    switch (activeSection) {
      case 'dashboard': return renderDashboardContent();
      case 'clients': return renderClientsContent();
      case 'services': return renderServicesContent();
      case 'factures': return renderFacturesContent();
      case 'missions': return renderMissionsContent();
      case 'payments': return renderPaymentsContent();
      case 'sales': return renderSalesContent();
      case 'tools': return renderToolsContent();
      case 'users': return renderUsersContent();
      case 'reports': return renderReportsContent();
      case 'settings': return <Settings />;
      case 'subscriptions': return renderSubscriptionsContent();
      default: return renderDashboardContent();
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
      
      {/* Sidebar */}
      <Sidebar
        appConfig={appConfig}
        navigationItems={navigationItems}
        activeSection={activeSection}
        setActiveSection={setActiveSection}
        sidebarCollapsed={sidebarCollapsed}
        setSidebarCollapsed={setSidebarCollapsed}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        canAccessSection={canAccessSection}
      />

      {/* Contenu principal */}
      <div className={`flex-1 flex flex-col h-screen lg:${sidebarCollapsed ? 'ml-20' : 'ml-64'} transition-all duration-300`}>
        {/* Header */}
        <Header
          user={user}
          theme={theme}
          toggleTheme={toggleTheme}
          language={language}
          changeLanguage={changeLanguage}
          activeSection={activeSection}
          navigationItems={navigationItems}
          setActiveSection={setActiveSection}
          setMobileMenuOpen={setMobileMenuOpen}
          showNotifications={showNotifications}
          setShowNotifications={setShowNotifications}
          notifications={notifications}
          getUnreadNotificationsCount={getUnreadNotificationsCount}
          markAllNotificationsAsRead={markAllNotificationsAsRead}
          markNotificationAsRead={markNotificationAsRead}
          deleteNotification={deleteNotification}
          getNotificationIcon={getNotificationIcon}
          getNotificationColor={getNotificationColor}
          setShowAllNotifications={setShowAllNotifications}
          logout={logout}
        />

        {/* Zone de contenu principal */}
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

      {/* ===== MODALS ===== */}
      
      {/* Client Modal */}
      <ClientModal
        isOpen={showClientModal}
        onClose={() => {
          setShowClientModal(false);
          setEditingClient(null);
          resetClientForm();
        }}
        clientForm={clientForm}
        setClientForm={setClientForm}
        editingClient={editingClient}
        t={t}
        onSubmit={saveClient}
      />

      {/* Service Modal */}
      <ServiceModal
        isOpen={showServiceModal}
        onClose={() => {
          setShowServiceModal(false);
          setEditingService(null);
          setServiceForm({ nom: '', description: '', prix_usd: '', prix_fc: '', categorie: '', duree_estimee: '' });
        }}
        serviceForm={serviceForm}
        setServiceForm={setServiceForm}
        editingService={editingService}
        categories={categories}
        t={t}
        onSubmit={saveService}
      />

      {/* Facture Modal */}
      <FactureModal
        isOpen={showFactureModal}
        onClose={() => {
          setShowFactureModal(false);
          setEditingFacture(null);
          setFactureForm({ 
            client_id: '', items: [{ service_id: '', quantite: 1, prix_unitaire: '', description: '' }], 
            devise: 'USD', notes: '', numero: '' 
          });
        }}
        factureForm={factureForm}
        setFactureForm={setFactureForm}
        editingFacture={editingFacture}
        clients={clients}
        services={services}
        t={t}
        onSubmit={saveFacture}
      />

      {/* Devis Modal */}
      <DevisModal
        isOpen={showDevisModal}
        onClose={() => {
          setShowDevisModal(false);
          setDevisForm({ 
            client_id: '', items: [{ service_id: '', quantite: 1, prix_unitaire: '', description: '' }], 
            devise: 'USD', notes: '', validite_jours: 30 
          });
        }}
        devisForm={devisForm}
        setDevisForm={setDevisForm}
        clients={clients}
        services={services}
        t={t}
        onSubmit={saveDevis}
      />

      {/* Proforma Modal */}
      <ProformaModal
        isOpen={showProformaModal}
        onClose={() => {
          setShowProformaModal(false);
          setProformaForm({ 
            client_id: '', items: [{ service_id: '', quantite: 1, prix_unitaire: '', description: '' }], 
            devise: 'USD', notes: '', validite_jours: 30 
          });
        }}
        proformaForm={proformaForm}
        setProformaForm={setProformaForm}
        clients={clients}
        services={services}
        t={t}
        onSubmit={saveProforma}
      />

      {/* Mission Modal */}
      <MissionModal
        isOpen={showMissionModal}
        onClose={() => {
          setShowMissionModal(false);
          setEditingMission(null);
          resetMissionForm();
        }}
        missionForm={missionForm}
        setMissionForm={setMissionForm}
        editingMission={editingMission}
        clients={clients}
        users={users}
        outils={mesOutils}
        t={t}
        onSubmit={saveMission}
      />

      {/* Mission Details Modal */}
      <MissionDetailsModal
        isOpen={showMissionDetailsModal}
        mission={selectedMissionDetails}
        onClose={() => {
          setShowMissionDetailsModal(false);
          setSelectedMissionDetails(null);
        }}
      />

      {/* Paiement Modal */}
      <PaiementModal
        isOpen={showPaiementModal}
        onClose={() => {
          setShowPaiementModal(false);
          setPaiementForm({
            facture_id: '', montant: '', devise: 'USD', 
            methode_paiement: 'especes', reference_transaction: '', notes: ''
          });
        }}
        paiementForm={paiementForm}
        setPaiementForm={setPaiementForm}
        factures={factures}
        t={t}
        onSubmit={savePaiement}
      />

      {/* Outil Modal */}
      <OutilModal
        isOpen={showOutilModal}
        onClose={() => {
          setShowOutilModal(false);
          setEditingOutil(null);
          setOutilForm({
            nom: '', description: '', reference: '', quantite_stock: 0, prix_unitaire_usd: '',
            fournisseur: '', date_achat: '', etat: 'neuf', localisation: '', numero_serie: ''
          });
        }}
        outilForm={outilForm}
        setOutilForm={setOutilForm}
        editingOutil={editingOutil}
        onSubmit={saveOutil}
      />

      {/* Equipement Modal */}
      <EquipementModal
        isOpen={showEquipementModal}
        onClose={() => {
          setShowEquipementModal(false);
          setEditingEquipement(null);
          setEquipementForm({
            nom: '', description: '', type_equipement: '', marque: '', modele: '', numero_serie: '',
            puissance: '', capacite: '', tension: '', annee_fabrication: '', date_installation: '',
            localisation: '', etat: 'neuf', fournisseur: '', prix_achat_usd: '', garantie_mois: '', notes: ''
          });
        }}
        equipementForm={equipementForm}
        setEquipementForm={setEquipementForm}
        editingEquipement={editingEquipement}
        onSubmit={saveEquipement}
      />

      {/* Client Details Modal */}
      <ClientDetailsModal
        isOpen={showClientDetailsModal}
        client={selectedClientDetails}
        onClose={() => setShowClientDetailsModal(false)}
        onPrint={(client) => {
          setPrintClient(client);
          setShowPrintClientModal(true);
        }}
      />

      {/* Facture Details Modal */}
      <FactureDetailsModal
        isOpen={showFactureDetailsModal}
        facture={selectedFactureDetails}
        onClose={() => setShowFactureDetailsModal(false)}
        onPrint={(facture) => {
          setPrintFacture(facture);
          setShowPrintModal(true);
        }}
      />

      {/* Paiement Details Modal */}
      <PaiementDetailsModal
        isOpen={showPaiementDetailsModal}
        paiement={selectedPaiementDetails}
        onClose={() => setShowPaiementDetailsModal(false)}
      />

      {/* Devis Details Modal */}
      <DevisDetailsModal
        isOpen={showDevisDetailsModal}
        devis={selectedDevisDetails}
        onClose={() => setShowDevisDetailsModal(false)}
        onConvertToProforma={(devis) => {
          setProformaForm({
            client_id: devis.client_id,
            items: devis.items || devis.lignes || [],
            devise: devis.devise || 'USD',
            notes: devis.notes || '',
            validite_jours: 30
          });
          setShowDevisDetailsModal(false);
          setShowProformaModal(true);
        }}
      />

      {/* Opportunite Details Modal */}
      <OpportuniteDetailsModal
        isOpen={showOpportuniteDetailsModal}
        opportunite={selectedOpportuniteDetails}
        onClose={() => setShowOpportuniteDetailsModal(false)}
        onEdit={(opp) => {
          setOpportuniteForm(opp);
          setEditingOpportunite(opp);
          setShowOpportuniteDetailsModal(false);
          setShowOpportuniteModal(true);
        }}
      />

      {/* Parametres Modal */}
      <ParametresModal
        isOpen={showParametresModal}
        onClose={() => setShowParametresModal(false)}
        theme={theme}
        toggleTheme={toggleTheme}
        language={language}
        changeLanguage={changeLanguage}
        user={user}
      />

      {/* Notifications discrètes */}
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
            
            {notifications.length > 0 && (
              <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                <div className="flex justify-between items-center">
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    {notifications.filter(n => !n.read).length} non lue(s) • {notifications.length} total
                  </div>
                  <div className="space-x-3">
                    <button
                      onClick={markAllNotificationsAsRead}
                      className="text-sm px-4 py-2 bg-blue-100 hover:bg-blue-200 dark:bg-blue-900/20 dark:hover:bg-blue-900/40 text-blue-700 dark:text-blue-400 rounded-lg transition-colors"
                    >
                      Tout marquer comme lu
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
                    Vous n&apos;avez aucune notification pour le moment.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {notifications.map((notif) => (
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
                            <span className="text-lg">{getNotificationIcon(notif.type)}</span>
                            {!notif.read && (
                              <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></span>
                            )}
                          </div>
                          <p className="text-gray-900 dark:text-white font-medium mb-2">
                            {notif.message}
                          </p>
                          <div className="text-sm text-gray-500 dark:text-gray-400">
                            {new Date(notif.date).toLocaleString('fr-FR')}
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

      {/* Navigation mobile bottom */}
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
                <span className="text-xl sm:text-lg">{item.icon}</span>
                <span className="hidden sm:block text-xs font-medium truncate px-1 mt-1">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Print Modals */}
      <PrintModals
        showPrintModal={showPrintModal}
        printFacture={printFacture}
        setShowPrintModal={setShowPrintModal}
        setPrintFacture={setPrintFacture}
        clients={clients}
        services={services}
        entrepriseSettings={entrepriseSettings}
        showPrintClientModal={showPrintClientModal}
        printClient={printClient}
        setShowPrintClientModal={setShowPrintClientModal}
        setPrintClient={setPrintClient}
        showPrintMissionModal={showPrintMissionModal}
        printMission={printMission}
        setShowPrintMissionModal={setShowPrintMissionModal}
        setPrintMission={setPrintMission}
        showPrintOutilModal={showPrintOutilModal}
        printOutil={printOutil}
        setShowPrintOutilModal={setShowPrintOutilModal}
        setPrintOutil={setPrintOutil}
        showPrintEquipementModal={showPrintEquipementModal}
        printEquipement={printEquipement}
        setShowPrintEquipementModal={setShowPrintEquipementModal}
        setPrintEquipement={setPrintEquipement}
      />
    </div>
  );
};

function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <AppProvider>
            <AppContent />
          </AppProvider>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}

export default App;
