import React, { useEffect } from 'react';
import './App.css';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { LanguageProvider, useLanguage } from './contexts/LanguageContext';
import { AppProvider, useApp } from './contexts/AppContext';
import Login from './components/Login';
import BandeauNouvelleVersion from './components/BandeauNouvelleVersion';
import ChangementMotDePasseObligatoire from './components/ChangementMotDePasseObligatoire';
import UsersSection from './components/sections/UsersSection';
import Settings from './components/Settings';
import PrintModals from './components/PrintModals';
import InstallationApp from './components/InstallationApp';

// Constantes
import { getNavigationItems } from './constants';

// Composants Layout refactorisés (utilisent useApp() directement)
import { Sidebar, Header } from './components/layout';

// Sections refactorisées (utilisent useApp() directement)
import { 
 Dashboard, 
 ClientsSection, 
 ServicesSection,
 FacturesSection,
 MissionsSection,
 SalesSection,
 ToolsSection,
 SimCardsSection,
 ChauffeursSection,
 SessionsSection,
 ReportsSection,
 
 CaisseSection,
 PaiementsSection
} from './components/sections';

// Modals refactorisés (utilisent useApp() directement)
import {
 ServiceModal,
 OutilModal,
 EquipementModal,
 CategoriesListModal,
 ClientModal,
 FactureModal,
 DevisModal,
 ProformaModal,
 MissionModal,
 MissionDetailsModal,
 ClientDetailsModal,
 FactureDetailsModal,
 DevisDetailsModal,
 OpportuniteDetailsModal,
 OpportuniteModal,
 PaiementModal,
 ParametresModal,
 RappelModal,
 TransactionModal
} from './components/modals';
import { X, Bell, BellOff } from 'lucide-react';
import { messageErreur } from './services/messageErreur';
import { ConfirmProvider, useConfirm } from './contexts/ConfirmContext';

const AppContent = () => {
 const confirmer = useConfirm();
 const { user } = useAuth();
 const { t } = useLanguage();

 // Pas de routeur : une fois connecté, ne pas laisser « /login » dans l'adresse
 useEffect(() => {
 if (user && window.location.pathname === '/login') {
 window.history.replaceState(null, '', '/');
 }
 }, [user]);
 
 // Utiliser le Context - Version finale simplifiée
 const {
 activeSection,
 setActiveSection,
 sidebarCollapsed,
 mobileMenuOpen,
 setMobileMenuOpen,
 loading,
 notification,
 setNotification,
 notifications,
 showAllNotifications,
 setShowAllNotifications,
 getNotificationIcon,
 markNotificationAsRead,
 markAllNotificationsAsRead,
 deleteNotification,
 canAccessSection,
 showRappelModal,
 setShowRappelModal,
 showTransactionModal,
 setShowTransactionModal,
 // Fenêtres de détail (Voir)
 showFactureDetailsModal, setShowFactureDetailsModal, selectedFactureDetails,
 showDevisDetailsModal, setShowDevisDetailsModal, selectedDevisDetails,
 showClientDetailsModal, setShowClientDetailsModal, selectedClientDetails,
 showMissionDetailsModal, setShowMissionDetailsModal, selectedMissionDetails,
 showOpportuniteDetailsModal, setShowOpportuniteDetailsModal, selectedOpportuniteDetails,
 setPrintFacture, setShowPrintModal, setPrintClient, setShowPrintClientModal,
 setEditingOpportunite, setOpportuniteForm, setShowOpportuniteModal,
 apiCall, loadData, showNotification, paiements
 } = useApp();

 const supprimerPaiement = async (paiement) => {
 const motif = await confirmer({
 titre: 'Supprimer ce paiement ?',
 message: 'Le statut de la facture sera recalculé. Le motif est conservé dans l’historique.',
 motif: true
 });
 if (motif === null) return;
 try {
 await apiCall('DELETE', `/api/paiements/${paiement.id}?motif=${encodeURIComponent(motif)}`);
 setShowFactureDetailsModal(false);
 await loadData();
 showNotification('Paiement supprimé');
 } catch (error) {
 showNotification(messageErreur(error, 'Erreur lors de la suppression du paiement'), 'error');
 }
 };

 const imprimerDocument = (doc) => {
 setShowFactureDetailsModal(false);
 setShowDevisDetailsModal(false);
 setPrintFacture(doc);
 setShowPrintModal(true);
 };

 const convertirDevisEnProforma = async (devis) => {
 try {
 await apiCall('POST', `/api/devis/${devis.id}/convert-to-proforma`);
 setShowDevisDetailsModal(false);
 await loadData();
 showNotification('Devis converti en proforma');
 } catch (error) {
 console.error('Erreur conversion devis:', error);
 showNotification(error.response?.data?.detail || 'Erreur lors de la conversion du devis', 'error');
 }
 };

 const modifierOpportunite = (opportunite) => {
 setShowOpportuniteDetailsModal(false);
 setEditingOpportunite(opportunite);
 setOpportuniteForm({
 titre: opportunite.titre || '', description: opportunite.description || '',
 client_id: opportunite.client_id || '', valeur_estimee_usd: opportunite.valeur_estimee_usd ?? '',
 devise: opportunite.devise || 'USD', probabilite: opportunite.probabilite ?? 50,
 etape: opportunite.etape || 'prospect', priorite: opportunite.priorite || 'moyenne', notes: opportunite.notes || ''
 });
 setShowOpportuniteModal(true);
 };

 // Navigation items
 const navigationItems = getNavigationItems(t);

 // ===== RENDU DES SECTIONS (Tous les composants utilisent useApp() directement) =====
 const renderContent = () => {
 switch (activeSection) {
 case 'dashboard': return <Dashboard />;
 case 'caisse': return <CaisseSection />;
 case 'clients': return <ClientsSection />;
 case 'services': return <ServicesSection />;
 case 'factures': return <FacturesSection />;
 case 'paiements': return <PaiementsSection />;
 case 'missions': return <MissionsSection />;
 case 'sales': return <SalesSection />;
 case 'tools': return <ToolsSection />;
    case 'simcards': return <SimCardsSection />;
    case 'chauffeurs': return <ChauffeursSection />;
     case 'users': return <UsersSection />;
 case 'reports': return <ReportsSection />;
 case 'settings': return <Settings />;
 default: return <Dashboard />;
 }
 };

 // Si pas connecté, afficher Login (qui utilise useApp() directement)
 if (!user) {
 return <Login />;
 }

 // Première connexion (ou mot de passe trop simple) : choisir un nouveau mot de passe avant tout
 if (user.doit_changer_mot_de_passe) {
 return <ChangementMotDePasseObligatoire />;
 }

 return (
 <div className="h-screen bg-slate-50 flex overflow-hidden font-sans">
 {/* Overlay pour mobile quand menu ouvert */}
 {mobileMenuOpen && (
 <div 
 className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 lg:hidden"
 onClick={() => setMobileMenuOpen(false)}
 />
 )}
 
 {/* Sidebar - utilise useApp() directement */}
 <Sidebar />

 {/* Contenu principal */}
 <div className={`flex-1 min-w-0 flex flex-col h-screen transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-20' : 'lg:ml-64'}`}>
 {/* Header - utilise useApp() directement */}
 <Header />

 {/* Zone de contenu principal */}
 <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 lg:p-6 lg:pt-4 pb-20 lg:pb-6 bg-transparent scrollable-content">
 {loading ? (
 <div className="flex items-center justify-center h-64">
 <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-slate-900"></div>
 </div>
 ) : (
 renderContent()
 )}
 </main>
 </div>

 {/* ===== MODALS (tous utilisent useApp() directement) ===== */}
 <ClientModal />
 <ServiceModal />
 <FactureModal />
 <TransactionModal 
    isOpen={showTransactionModal} 
    onClose={() => setShowTransactionModal(false)} 
 />
 <DevisModal />
 <ProformaModal />
 <MissionModal />
 <MissionDetailsModal
 isOpen={showMissionDetailsModal}
 mission={selectedMissionDetails}
 onClose={() => setShowMissionDetailsModal(false)}
 />
 <OutilModal />
 <EquipementModal />
 <ClientDetailsModal
 isOpen={showClientDetailsModal}
 client={selectedClientDetails}
 onClose={() => setShowClientDetailsModal(false)}
 onPrint={(client) => { setShowClientDetailsModal(false); setPrintClient(client); setShowPrintClientModal(true); }}
 />
 <FactureDetailsModal
 isOpen={showFactureDetailsModal}
 facture={selectedFactureDetails}
 onClose={() => setShowFactureDetailsModal(false)}
 onPrint={imprimerDocument}
 paiements={(paiements || []).filter(p => selectedFactureDetails && (p.facture_numero === selectedFactureDetails.numero || p.facture_id === selectedFactureDetails.id))}
 onSupprimerPaiement={supprimerPaiement}
 />
 <DevisDetailsModal
 isOpen={showDevisDetailsModal}
 devis={selectedDevisDetails}
 onClose={() => setShowDevisDetailsModal(false)}
 onPrint={imprimerDocument}
 onConvertToProforma={convertirDevisEnProforma}
 />
 <OpportuniteDetailsModal
 isOpen={showOpportuniteDetailsModal}
 opportunite={selectedOpportuniteDetails}
 onClose={() => setShowOpportuniteDetailsModal(false)}
 onEdit={modifierOpportunite}
 />
 <OpportuniteModal />
 <PaiementModal />
 <ParametresModal />
 <CategoriesListModal />
 <RappelModal isOpen={showRappelModal} onClose={() => setShowRappelModal(false)} />

 {/* Notifications toast */}
 {notification && (
  <div className={`fixed top-4 right-4 z-50 px-6 py-3 rounded-xl shadow-lg transition-all duration-300 ${
  notification.type === 'success' ? 'bg-slate-800 text-white' :
  notification.type === 'error' ? 'bg-red-500 text-white' :
  notification.type === 'warning' ? 'bg-amber-500 text-white' :
  'bg-slate-800 text-white'
  }`}>
 <div className="flex items-center justify-between">
 <span>{notification.message}</span>
 <button onClick={() => setNotification(null)} className="ml-4 text-white hover:text-gray-200" title="Fermer" aria-label="Fermer"><X size={16} aria-hidden="true" /></button>
 </div>
 </div>
 )}

 {/* Modal toutes les notifications */}
 {showAllNotifications && (
 <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
  <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 w-full max-w-4xl max-h-[80vh] overflow-hidden">
 <div className="p-6 border-b border-gray-200 flex justify-between items-center">
 <div>
 <h2 className="text-2xl font-bold text-gray-900 flex items-center"><Bell size={22} className="mr-2" aria-hidden="true" />Toutes les notifications</h2>
 <p className="text-sm text-gray-500 mt-1">Gérez toutes vos notifications système</p>
 </div>
 <button onClick={() => setShowAllNotifications(false)} className="p-2 text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-100 transition-colors" title="Fermer" aria-label="Fermer"><X size={20} aria-hidden="true" /></button>
 </div>
 
 {notifications.length > 0 && (
 <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 ">
 <div className="flex justify-between items-center">
 <div className="text-sm text-gray-500 ">
 {notifications.filter(n => !n.read).length} non lue(s) • {notifications.length} total
 </div>
 <button onClick={markAllNotificationsAsRead} className="text-sm px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg transition-colors">
 Tout marquer comme lu
 </button>
 </div>
 </div>
 )}
 
 <div className="p-6 overflow-y-auto max-h-[60vh]">
 {notifications.length === 0 ? (
 <div className="text-center py-12">
 <BellOff size={56} className="mx-auto mb-4 text-slate-300" aria-hidden="true" />
 <h3 className="text-lg font-semibold text-gray-900 mb-2">Aucune notification</h3>
 <p className="text-gray-500 ">Vous n&apos;avez aucune notification pour le moment.</p>
 </div>
 ) : (
 <div className="space-y-4">
 {notifications.map((notif) => (
 <div key={notif.id} className={`p-4 rounded-lg border-l-4 transition-all ${notif.read ? 'bg-gray-50 border-gray-300 ' : 'bg-white shadow-sm border-slate-900 '}`}>
 <div className="flex items-start justify-between">
 <div className="flex-1">
 <div className="flex items-center space-x-2 mb-2">
 <span className="text-lg">{getNotificationIcon(notif.type)}</span>
 {!notif.read && <span className="w-2 h-2 bg-slate-500 rounded-full animate-pulse"></span>}
 </div>
 <p className="text-gray-900 font-medium mb-2">{notif.message}</p>
 <div className="text-sm text-gray-500 ">{new Date(notif.date).toLocaleString('fr-FR')}</div>
 </div>
 <div className="flex space-x-2 ml-4">
 {!notif.read && (
 <button onClick={() => markNotificationAsRead(notif.id)} className="text-xs px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-full transition-colors">
 Marquer comme lu
 </button>
 )}
 <button onClick={() => deleteNotification(notif.id)} className="text-xs px-3 py-1 bg-red-100 hover:bg-red-200 text-red-700 rounded-full transition-colors">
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
 {/* z-40 : sous les fenêtres (z-50), sinon elle cache leurs boutons Enregistrer sur téléphone */}
 <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t-2 border-slate-200 z-40 shadow-lg mobile-nav-phone-only">
 <div className="grid grid-cols-5 h-14 sm:h-16">
 {navigationItems.slice(0, 5).map((item) => {
 if (!canAccessSection(item)) return null;
 return (
 <button
 key={item.id}
 onClick={() => setActiveSection(item.id)}
 className={`flex flex-col items-center justify-center transition-all duration-200 ${
 activeSection === item.id
 ? 'text-slate-900 bg-slate-100 border-t-2 border-slate-900'
 : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50 '
 }`}
 >
 <span className="text-xl sm:text-lg">{item.icon}</span>
 <span className="hidden sm:block text-xs font-medium truncate px-1 mt-1">{item.label}</span>
 </button>
 );
 })}
 </div>
 </div>

 {/* Print Modals - utilise useApp() directement */}
 <PrintModals />
 </div>
 );
};

function App() {
 return (
 <ThemeProvider>
 <LanguageProvider>
 <AuthProvider>
 <AppProvider>
 <ConfirmProvider>
 <AppContent />
 <InstallationApp />
 <BandeauNouvelleVersion />
 </ConfirmProvider>
 </AppProvider>
 </AuthProvider>
 </LanguageProvider>
 </ThemeProvider>
 );
}

export default App;
