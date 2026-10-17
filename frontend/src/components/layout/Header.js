import React from 'react';
import { Eye, Trash2, Bell, Check, Download } from 'lucide-react';
import { useInstallation } from '../../services/installation';
import { EVENEMENT_INSTALLER } from '../InstallationApp';
import { useApp } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { getNavigationItems } from '../../constants';

const Header = () => {
 const { user, logout } = useAuth();
 const { theme, toggleTheme } = useTheme();
 const { t, language, changeLanguage } = useLanguage();
 const {
 activeSection,
 setActiveSection,
 setMobileMenuOpen,
 showNotifications,
 setShowNotifications,
 notifications,
 getUnreadNotificationsCount,
 markAllNotificationsAsRead,
 markNotificationAsRead,
 deleteNotification,
 getNotificationIcon,
 getNotificationColor,
 setShowAllNotifications
 } = useApp();

 const navigationItems = getNavigationItems(t);
 const { peutInstaller, ios } = useInstallation();

 return (
 <header className="bg-white/80 backdrop-blur-md shadow-sm border-b border-slate-200/50 px-4 lg:px-6 py-4 mobile-header-compact flex-shrink-0 sticky top-0 z-30">
 <div className="flex items-center justify-between gap-2">
 {/* Menu hamburger mobile */}
 <div className="flex items-center min-w-0">
 <button
 className="lg:hidden p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-all duration-200 mr-2 sm:mr-3 flex-shrink-0"
 onClick={() => setMobileMenuOpen(true)}
 >
 <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
 </svg>
 </button>
 
<div className="flex items-center min-w-0">
 {/* AFFICHAGE MOBILE : Icône + titre court */}
 <div className="sm:hidden flex items-center space-x-2 min-w-0">
 <span className="hidden min-[420px]:inline text-2xl">
 {navigationItems.find(item => item.id === activeSection)?.icon || '📊'}
 </span>
 <h2 className="text-lg font-bold text-slate-800 truncate">
 {activeSection === 'dashboard' ? 'Accueil' : 
 activeSection === 'clients' ? 'Clients' :
 activeSection === 'services' ? 'Services' :
 activeSection === 'factures' ? 'Factures' :
 activeSection === 'menu' ? 'Menu' :
 navigationItems.find(item => item.id === activeSection)?.label || 'FleetMaster'}
 </h2>
 </div>
 
 {/* AFFICHAGE TABLETTE/PC : Titre complet */}
 <div className="hidden sm:block">
 <h2 className="text-xl lg:text-2xl font-semibold text-slate-800 tracking-tight">
 {navigationItems.find(item => item.id === activeSection)?.label || 'Tableau de bord'}
 </h2>
 <p className="text-xs lg:text-sm text-slate-400 mt-1">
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
 
 <div className="flex items-center space-x-1 sm:space-x-4 flex-shrink-0">
 {/* User info et contrôles (avatar masqué sur mobile pour laisser la place aux boutons) */}
 <div className="hidden sm:flex items-center space-x-3">
 <div className="h-9 w-9 bg-slate-800 rounded-xl flex items-center justify-center overflow-hidden ring-2 ring-slate-200">
 {user?.avatar_url ? (
 <img src={`${user.avatar_url}`} alt="Avatar" className="w-full h-full object-cover" />
 ) : (
 <span className="text-white text-sm font-medium">{user?.nom?.charAt(0) || 'U'}</span>
 )}
 </div>
 <div className="flex-1 min-w-0 hidden md:block">
 <p className="text-sm font-medium text-slate-700 truncate">{user?.nom || 'Utilisateur'}</p>
 <p className="text-xs text-slate-400 truncate capitalize">{user?.role || 'Role'}</p>
 </div>
 </div>

 

 {/* Bouton changement de langue */}
 <button
 onClick={() => {
 const newLanguage = language === 'fr' ? 'en' : 'fr';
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
 className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
 title={`Changer en ${language === 'fr' ? 'English' : 'Français'}`}
 >
 {language === 'fr' ? '🇫🇷' : '🇬🇧'}
 </button>

 {/* Bouton installer l'application (écran d'accueil) */}
 {(peutInstaller || ios) && (
 <button
 onClick={() => window.dispatchEvent(new Event(EVENEMENT_INSTALLER))}
 className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
 title="Installer l'application"
 aria-label="Installer l'application"
 >
 <Download size={20} aria-hidden="true" />
 </button>
 )}

 {/* Bouton paramètres */}
 <button
 onClick={() => setActiveSection('settings')}
 className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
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
 className="relative p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-all duration-200"
 title="Notifications"
 >
 <Bell className="w-6 h-6" />
 {getUnreadNotificationsCount() > 0 && (
 <span className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
 {getUnreadNotificationsCount()}
 </span>
 )}
 </button>

 {/* Dropdown des notifications */}
 {showNotifications && (
 <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-100 z-50">
 <div className="p-4 border-b border-gray-200 ">
 <div className="flex justify-between items-center">
 <h3 className="text-lg font-medium text-gray-900 ">
 Notifications
 </h3>
 <div className="flex space-x-2">
 {getUnreadNotificationsCount() > 0 && (
 <button
 onClick={markAllNotificationsAsRead}
 className="text-xs text-slate-900 hover:text-slate-900 "
 >
 Marquer tout comme lu
 </button>
 )}
 <button
 onClick={() => setShowNotifications(false)}
 className="text-gray-400 hover:text-gray-600 "
 >
 ×
 </button>
 </div>
 </div>
 </div>
 
 <div className="max-h-96 overflow-y-auto">
 {notifications.length === 0 ? (
 <div className="p-4 text-center text-gray-500 ">
 Aucune notification
 </div>
 ) : (
 Array.isArray(notifications) && notifications.map((notif) => (
 <div
 key={notif.id}
 className={`p-4 border-b border-gray-100 hover:bg-gray-50 ${
 !notif.read ? 'bg-slate-50 ' : ''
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
 !notif.read ? 'text-gray-900 ' : 'text-gray-700 '
 }`}>
 {notif.title}
 </p>
 <p className="text-sm text-gray-600 mt-1">
 {notif.message}
 </p>
 <p className="text-xs text-gray-500 mt-2">
 {new Date(notif.date).toLocaleString('fr-FR')}
 </p>
 </div>
 <div className="flex space-x-1 ml-2">
 {!notif.read && (
 <button aria-label="Marquer comme lu"
 onClick={() => markNotificationAsRead(notif.id)}
 className="text-xs text-slate-900 hover:text-slate-900 "
 title="Marquer comme lu"
 ><Check size={14} aria-hidden="true" /></button>
 )}
 <button aria-label="Supprimer"
 onClick={() => deleteNotification(notif.id)}
 className="text-xs text-red-600 hover:text-red-800 "
 title="Supprimer"
 ><Trash2 size={14} aria-hidden="true" /></button>
 </div>
 </div>
 </div>
 </div>
 </div>
 ))
 )}
 </div>
 
 {notifications.length > 0 && (
 <div className="p-3 border-t border-gray-200 text-center">
 <button
 onClick={() => {
 setShowNotifications(false);
 setShowAllNotifications(true);
 }}
 className="text-sm text-slate-900 hover:text-slate-900 "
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
 logout();
 }}
 className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all duration-200"
 title="Déconnexion"
 >
 <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
 <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
 <polyline points="16 17 21 12 16 7"/>
 <line x1="21" y1="12" x2="9" y2="12"/>
 </svg>
 </button>
 </div>
 </div>
 </header>
 );
};

export default Header;
