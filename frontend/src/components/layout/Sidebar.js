import React from 'react';
import { useApp } from '../../contexts/AppContext';
import { getNavigationItems } from '../../constants';
import { useLanguage } from '../../contexts/LanguageContext';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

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

  const renderNavItem = (item) => {
    if (!canAccessSection(item)) return null;

    return (
      <button
        key={item.id}
        onClick={() => {
          setActiveSection(item.id);
          setMobileMenuOpen(false);
        }}
        className={`w-full flex items-center px-3 py-3 text-sm font-medium rounded-lg transition-all duration-200 ${activeSection === item.id ? 'bg-slate-800 text-white shadow-sm' : 'text-gray-300 hover:bg-white/10 hover:text-white'}`}
      >
        <span className="text-lg mr-3">{item.icon}</span>
        {!sidebarCollapsed && <span>{item.label}</span>}
      </button>
    );
  };

  return (
    <div className={`
      ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} 
      lg:translate-x-0 lg:fixed lg:top-0 lg:bottom-0 lg:left-0
      ${sidebarCollapsed && !mobileMenuOpen ? 'lg:w-20' : 'w-64'} 
      bg-black shadow-[2px_0_8px_rgba(0,0,0,0.25)] border-r border-black 
      transition-all duration-300 hidden lg:flex flex-col fixed h-screen z-50 lg:z-30
    `}>
      {/* Header du sidebar */}
      <div className="p-4 border-b border-white/10 flex items-center justify-center min-h-[6rem]">
        <img
          src={appConfig.logoUrl?.startsWith('/api/') ? `${API_URL}${appConfig.logoUrl}` : (appConfig.logoUrl || '/logo_exd.png')}
          alt="EXD Solution & Services"
          className={`${sidebarCollapsed && !mobileMenuOpen ? 'h-10 w-auto' : 'w-56 h-20'} object-contain transition-all duration-300 bg-white rounded-lg p-1`}
          onError={(e) => {
            e.target.src = '/logo_exd.png';
          }}
        />
      </div>

      {/* Navigation - FIXED TOP */}
      <div className="py-2 px-3 border-b border-white/10">
        <nav className="space-y-1">
          {navigationItems.filter(i => i.id === 'dashboard').map(renderNavItem)}
        </nav>
      </div>

      {/* Navigation - SCROLLABLE */}
      <div className="flex-1 py-2 overflow-y-auto">
        <nav className="space-y-1 px-3">
          {navigationItems.filter(i => i.id !== 'dashboard').map(renderNavItem)}
        </nav>
      </div>

      {/* Contrôle sidebar */}
      <div className="p-4 border-t border-white/10 ">
        <div className="flex justify-center">
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            title={sidebarCollapsed ? 'Élargir le menu' : 'Réduire le menu'}
            aria-label={sidebarCollapsed ? 'Élargir le menu' : 'Réduire le menu'}
          >
            {sidebarCollapsed
              ? <PanelLeftOpen size={20} aria-hidden="true" />
              : <PanelLeftClose size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
