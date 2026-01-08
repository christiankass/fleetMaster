/**
 * Configuration de la navigation
 * Note: Les labels utilisent la fonction t() de i18n, donc cette config
 * est générée dynamiquement dans le composant
 */

export const getNavigationItems = (t) => [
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

export const canAccessSection = (section, userRole) => {
  if (section.roles.length === 0) return true;
  return section.roles.includes(userRole);
};
