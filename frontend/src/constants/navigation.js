import React from 'react';
import { 
 LayoutDashboard, 
 Users, 
 Settings, 
 FileText, 
 Target, 
 CreditCard, 
 CircleDollarSign, 
 ClipboardList, 
 Wrench, 
 UserCog, 
 LineChart,
 Wallet 
} from 'lucide-react';

/**
 * Configuration de la navigation
 * Note: Les labels utilisent la fonction t() de i18n, donc cette config
 * est générée dynamiquement dans le composant
 */

export const getNavigationItems = (t) => [
 { id: 'dashboard', label: t('nav.dashboard'), icon: <LayoutDashboard size={20} />, roles: [] },
 { id: 'clients', label: t('nav.clients'), icon: <Users size={20} />, roles: [] },
 { id: 'services', label: t('nav.products'), icon: <Settings size={20} />, roles: ['admin', 'manager', 'comptable'] },
 { id: 'factures', label: t('nav.invoices'), icon: <FileText size={20} />, roles: [] },
 { id: 'missions', label: 'Missions', icon: <Target size={20} />, roles: [] },
 { id: 'sales', label: t('nav.sales'), icon: <CircleDollarSign size={20} />, roles: [] },
 { id: 'caisse', label: 'Caisse', icon: <Wallet size={20} />, roles: [] },
 { id: 'subscriptions', label: t('nav.subscriptions'), icon: <ClipboardList size={20} />, roles: [] },
 { id: 'tools', label: t('nav.tools'), icon: <Wrench size={20} />, roles: ['admin', 'manager', 'technicien'] },
 { id: 'users', label: t('nav.users'), icon: <UserCog size={20} />, roles: ['admin', 'manager'] },
 { id: 'reports', label: t('nav.reports'), icon: <LineChart size={20} />, roles: ['admin', 'manager', 'comptable'] },
];

export const canAccessSection = (section, userRole) => {
 if (section.roles.length === 0) return true;
 return section.roles.includes(userRole);
};
