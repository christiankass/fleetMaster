import { FilePlus, UserPlus, Target, CreditCard, CalendarPlus, Cpu, ClipboardPen, BadgeInfo, Wrench, Package } from 'lucide-react';
import { peutAgir } from '../../constants/droits';

// Raccourcis de création partagés par l'accueil et le bouton central du téléphone.
// Chaque raccourci a sa couleur (couleur, survol) et n'apparaît que si la personne a accès à la rubrique correspondante.
export const getActionsRapides = (app) => {
  const {
    setActiveSection, setSelectedFactureTab, setShowFactureModal, closeAllModals,
    resetClientForm, setShowClientModal, setEditingMission, resetMissionForm,
    setShowMissionModal, setPaiementForm, setShowPaiementModal, setActionEnAttente,
  } = app;
  return [
    {
      id: 'facture', couleur: 'bg-blue-600 border-blue-600 text-white', survol: 'hover:bg-blue-700 hover:border-blue-700', section: 'factures', label: 'Nouvelle facture', court: 'Facture', Icone: FilePlus,
      lancer: () => {
        setActiveSection('factures');
        setSelectedFactureTab('factures');
        setTimeout(() => setShowFactureModal(true), 100);
      },
    },
    {
      id: 'client', couleur: 'bg-teal-600 border-teal-600 text-white', survol: 'hover:bg-teal-700 hover:border-teal-700', section: 'clients', label: 'Nouveau client', court: 'Client', Icone: UserPlus,
      lancer: () => { closeAllModals(); resetClientForm(); setShowClientModal(true); },
    },
    {
      id: 'mission', couleur: 'bg-indigo-600 border-indigo-600 text-white', survol: 'hover:bg-indigo-700 hover:border-indigo-700', section: 'missions', label: 'Nouvelle mission', court: 'Mission', Icone: Target, gestion: true,
      lancer: () => { closeAllModals(); setEditingMission(null); resetMissionForm(); setShowMissionModal(true); },
    },
    // Raccourcis du technicien (l'installation aussi pour l'admin et le manager) : planifier une installation, enregistrer une SIM, un chauffeur, un outil ou un équipement, rapport d'installation
    {
      id: 'installation', couleur: 'bg-emerald-600 border-emerald-600 text-white', survol: 'hover:bg-emerald-700 hover:border-emerald-700', section: 'installations', label: 'Planifier une installation', court: 'Installation', Icone: CalendarPlus, technicien: true, aussiGestion: true,
      lancer: () => { closeAllModals(); setActiveSection('installations'); setActionEnAttente('nouvelle-installation'); },
    },
    {
      id: 'sim', couleur: 'bg-sky-600 border-sky-600 text-white', survol: 'hover:bg-sky-700 hover:border-sky-700', section: 'simcards', label: 'Enregistrer une carte SIM', court: 'SIM', Icone: Cpu, technicien: true,
      lancer: () => { closeAllModals(); setActiveSection('simcards'); setActionEnAttente('nouvelle-sim'); },
    },
    {
      id: 'chauffeur', couleur: 'bg-rose-600 border-rose-600 text-white', survol: 'hover:bg-rose-700 hover:border-rose-700', section: 'chauffeurs', label: 'Enregistrer un chauffeur', court: 'Chauffeur', Icone: BadgeInfo, technicien: true,
      lancer: () => { closeAllModals(); setActiveSection('chauffeurs'); setActionEnAttente('nouveau-chauffeur'); },
    },
    {
      id: 'outil', couleur: 'bg-fuchsia-600 border-orange-500 text-white', survol: 'hover:bg-fuchsia-700 hover:border-orange-600', section: 'tools', label: 'Enregistrer un outil', court: 'Outil', Icone: Wrench, technicien: true,
      lancer: () => { closeAllModals(); setActiveSection('tools'); setActionEnAttente('nouvel-outil'); },
    },
    {
      id: 'equipement', couleur: 'bg-amber-500 border-amber-500 text-white', survol: 'hover:bg-amber-600 hover:border-amber-600', section: 'tools', label: 'Enregistrer un équipement', court: 'Équipement', Icone: Package, technicien: true,
      lancer: () => { closeAllModals(); setActiveSection('tools'); setActionEnAttente('nouvel-equipement'); },
    },
    {
      id: 'rapport', couleur: 'bg-purple-600 border-purple-600 text-white', survol: 'hover:bg-purple-700 hover:border-purple-700', section: 'installations', label: "Rapport d'installation", court: 'Rapport', Icone: ClipboardPen, technicien: true,
      lancer: () => { closeAllModals(); setActiveSection('installations'); setActionEnAttente('rapport-installation'); },
    },
    {
      id: 'paiement', couleur: 'bg-orange-500 border-green-600 text-white', survol: 'hover:bg-orange-600 hover:border-green-700', section: 'paiements', label: 'Encaisser un paiement', court: 'Paiement', Icone: CreditCard,
      lancer: () => {
        setActiveSection('paiements');
        setPaiementForm({
          facture_id: '', montant: '', devise: 'USD', methode_paiement: 'especes',
          date_paiement: new Date().toISOString().slice(0, 10), reference_transaction: '', notes: '',
        });
        setShowPaiementModal(true);
      },
    },
  ];
};

export const filtrerActions = (actions, navigation, canAccessSection, user) =>
  actions.filter((a) => {
    const rubrique = navigation.find((n) => n.id === a.section);
    if (!rubrique || !canAccessSection(rubrique)) return false;
    if (a.id === 'client' && !peutAgir(user, ['admin', 'manager', 'comptable'], 'clients')) return false;
    if (a.gestion && !peutAgir(user, ['admin', 'manager'], a.section)) return false;
    if (a.technicien && user?.role !== 'technicien'
      && !(a.aussiGestion && peutAgir(user, ['admin', 'manager'], a.section))) return false;
    return true;
  });
