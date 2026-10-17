// Droits cochables par personne, en plus ou en moins de son rôle.
// Mêmes modules que MODULES_DROITS dans backend/server.py (l'id est celui de la section du menu).
export const MODULES_DROITS = [
  { id: 'clients', libelle: 'Clients' },
  { id: 'services', libelle: 'Services' },
  { id: 'factures', libelle: 'Factures, devis et proformas' },
  { id: 'paiements', libelle: 'Paiements' },
  { id: 'missions', libelle: 'Missions' },
  { id: 'sales', libelle: 'Gestion des offres' },
  { id: 'caisse', libelle: 'Caisse' },
  { id: 'tools', libelle: 'Outils et équipements' },
  { id: 'reports', libelle: 'Rapports' },
  { id: 'simcards', libelle: 'Cartes SIM' },
  { id: 'chauffeurs', libelle: 'Chauffeurs' },
];

// Accès donné par le rôle seul (les mêmes règles que le menu)
const ROLES_PAR_MODULE = {
  clients: [],
  services: ['admin', 'manager', 'comptable'],
  factures: ['admin', 'manager', 'comptable'],
  paiements: ['admin', 'manager', 'comptable'],
  missions: [],
  sales: ['admin', 'manager'],
  caisse: ['admin', 'manager', 'comptable'],
  tools: ['admin', 'manager', 'technicien'],
  reports: ['admin', 'manager', 'comptable'],
  simcards: [],
  chauffeurs: [],
};

export const estModuleDroit = (module) => module in ROLES_PAR_MODULE;

export const accesParRole = (role, module) => {
  if (role === 'admin') return true;
  const roles = ROLES_PAR_MODULE[module] || [];
  return roles.length === 0 || roles.includes(role);
};

// Case cochée (true) ou décochée (false) pour cette personne, sinon undefined
export const droitCoche = (user, module) => {
  const valeur = user?.permissions?.[module];
  return typeof valeur === 'boolean' ? valeur : undefined;
};

export const aLeDroit = (user, module) => {
  if (!user) return false;
  if (user.role === 'admin') return true;
  const coche = droitCoche(user, module);
  return coche !== undefined ? coche : accesParRole(user.role, module);
};

// Garde seulement les cases qui diffèrent du rôle (le reste suit le rôle)
export const droitsDifferentsDuRole = (role, permissions) => Object.fromEntries(
  Object.entries(permissions || {}).filter(([module, valeur]) =>
    estModuleDroit(module) && typeof valeur === 'boolean' && valeur !== accesParRole(role, module))
);

// Faut-il charger cette liste ? Une case cochée ou décochée l'emporte sur le rôle,
// comme côté serveur (une route partagée ne se ferme que si tous ses modules sont décochés).
export const peutLire = (user, roles, modules) => {
  if (user?.role !== 'admin') {
    const coches = [].concat(modules || []).map(module => droitCoche(user, module));
    if (coches.includes(true)) return true;
    if (coches.length && coches.every(coche => coche === false)) return false;
  }
  return !roles || roles.includes(user?.role);
};

// Boutons de gestion d'un module : le rôle les donne, ou la case cochée pour la personne
// (le serveur ouvre alors les mêmes routes ; les suppressions réservées à l'admin restent à l'admin).
export const peutAgir = (user, roles, module) => {
  if (!user) return false;
  if (user.role === 'admin') return true;
  const coche = droitCoche(user, module);
  if (coche !== undefined) return coche;
  return roles.includes(user.role);
};
