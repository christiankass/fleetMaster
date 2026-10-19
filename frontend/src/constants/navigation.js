import React from 'react';
import { 
 LayoutDashboard,
 Package, 
 Users, 
 Settings, 
 FileText, 
 Target, 
 CalendarCheck, 
 CreditCard, 
 CircleDollarSign, 
 ClipboardList, 
 Wrench, 
 UserCog, 
 LineChart,
 Wallet,
 Cpu,
 BadgeInfo,
 ShieldCheck
} from 'lucide-react';
/**
 * Configuration de la navigation
 * Note: Les labels utilisent la fonction t() de i18n, donc cette config
 * est générée dynamiquement dans le composant
 */
export const getNavigationItems = (t) => [
 { id: 'dashboard', label: t('nav.dashboard'), icon: <LayoutDashboard size={20} />, roles: [] },
 { id: 'clients', label: t('nav.clients'), icon: <Users size={20} />, roles: [] },
 { id: 'services', label: t('nav.products'), icon: <Package size={20} />, roles: ['admin', 'manager', 'comptable'] },
 { id: 'factures', label: t('nav.invoices'), icon: <FileText size={20} />, roles: ['admin', 'manager', 'comptable'] },
 { id: 'paiements', label: 'Paiements', icon: <CreditCard size={20} />, roles: ['admin', 'manager', 'comptable'] },
 { id: 'missions', label: 'Missions', icon: <Target size={20} />, roles: [] },
 // Mêmes droits que les missions (module « missions »)
 { id: 'installations', label: 'Installations', icon: <CalendarCheck size={20} />, roles: [], module: 'missions' },
 { id: 'sales', label: t('nav.sales'), icon: <CircleDollarSign size={20} />, roles: ['admin', 'manager'] },
 { id: 'caisse', label: 'Caisse', icon: <Wallet size={20} />, roles: ['admin', 'manager', 'comptable'] },
  { id: 'tools', label: t('nav.tools'), icon: <Wrench size={20} />, roles: ['admin', 'manager', 'technicien'] },
 { id: 'reports', label: t('nav.reports'), icon: <LineChart size={20} />, roles: ['admin', 'manager', 'comptable'] },
 { id: 'simcards', label: 'Cartes SIM', icon: <Cpu size={20} />, roles: [] },
 { id: 'chauffeurs', label: 'Chauffeurs', icon: <BadgeInfo size={20} />, roles: [] },
 { 
  id: 'settings', 
  label: 'Paramètres', 
  icon: <Settings size={20} />, 
  roles: ['admin', 'manager'],
  subItems: [
      { id: 'sessions', label: 'Sécurité & Sessions', icon: <ShieldCheck size={20} />, roles: ['admin'] }
  ]
 },
];
export const canAccessSection = (section, userRole) => {
 if (section.roles.length === 0) return true;
 return section.roles.includes(userRole);
};