import React from 'react';
import { useApp } from '../../contexts/AppContext';
import { getNavigationItems } from '../../constants';
import { useLanguage } from '../../contexts/LanguageContext';

const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

const Sidebar = () => {
  const { t } = useLanguage();
  const {
    appConfig,
    activeSection,
    setActiveSection,
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileMenuOpen,
    setMobileMenuOpen,
    canAccessSection
  } = useApp();

  const navigationItems = getNavigationItems(t);

  return (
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
          <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center shadow-sm overflow-hidden">
            <img 
              src={appConfig.logoUrl?.startsWith('/api/') ? `${API_URL}${appConfig.logoUrl}` : (appConfig.logoUrl || '/logo.png')} 
              alt="FleetMaster Logo" 
              className="w-8 h-8 object-contain"
              onError={(e) => {
                e.target.src = '/logo.png';
              }}
            />
          </div>
          {!sidebarCollapsed && (
            <div className="flex-1">
              <h1 className="text-lg font-bold text-gray-900 dark:text-white">{appConfig.appName || 'FleetMaster'}</h1>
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
                  setMobileMenuOpen(false);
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
  );
};

export default Sidebar;
