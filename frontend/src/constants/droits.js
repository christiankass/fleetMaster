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

// Gestion (enregistrer, modifier, encaisser…) donnée par le rôle seul. Absent : pas de case gestion.
const GESTION_PAR_ROLE = {
  clients: ['admin', 'manager', 'comptable'],
  services: ['admin', 'manager', 'comptable'],
  factures: ['admin', 'manager'],
  paiements: ['admin', 'manager', 'comptable'],
  missions: ['admin', 'manager'],
  sales: ['admin', 'manager'],
  caisse: ['admin', 'manager', 'comptable'],
  tools: ['admin', 'manager'],
  simcards: ['admin', 'manager'],
  chauffeurs: ['admin', 'manager'],
};

export const SUFFIXE_GESTION = '_gestion';
export const aUneGestion = (module) => module in GESTION_PAR_ROLE;
export const cleGestion = (module) => module + SUFFIXE_GESTION;

export const estModuleDroit = (module) => module in ROLES_PAR_MODULE;

export const gestionParRole = (role, module) => role === 'admin' || (GESTION_PAR_ROLE[module] || []).includes(role);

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

// Case « Gestion » : la case cochée pour la personne, sinon le rôle. Sans accès, pas de gestion.
export const aLaGestion = (user, module) => {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (!aLeDroit(user, module)) return false;
  const coche = droitCoche(user, cleGestion(module));
  if (coche !== undefined) return coche;
  return gestionParRole(user.role, module);
};

// Garde seulement les cases qui diffèrent du rôle (le reste suit le rôle)
export const droitsDifferentsDuRole = (role, permissions) => Object.fromEntries(
  Object.entries(permissions || {}).filter(([cle, valeur]) => {
    if (typeof valeur !== 'boolean') return false;
    if (cle.endsWith(SUFFIXE_GESTION)) {
      const module = cle.slice(0, -SUFFIXE_GESTION.length);
      return aUneGestion(module) && valeur !== gestionParRole(role, module);
    }
    return estModuleDroit(cle) && valeur !== accesParRole(role, cle);
  })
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
  if (!aLeDroit(user, module)) return false;
  const gestion = droitCoche(user, cleGestion(module));
  if (gestion !== undefined) return gestion;
  return roles.includes(user.role);
};
