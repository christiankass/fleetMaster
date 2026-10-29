import { FilePlus, UserPlus, Target, CreditCard, CalendarPlus, Cpu, ClipboardPen, BadgeInfo, Wrench, Package } from 'lucide-react';
import { peutAgir } from '../../constants/droits';

// Raccourcis de création partagés par l'accueil et le bouton central du téléphone.
// Chaque raccourci n'apparaît que si la personne a accès à la rubrique correspondante.
export const getActionsRapides = (app) => {
  const {
    setActiveSection, setSelectedFactureTab, setShowFactureModal, closeAllModals,
    resetClientForm, setShowClientModal, setEditingMission, resetMissionForm,
    setShowMissionModal, setPaiementForm, setShowPaiementModal, setActionEnAttente,
  } = app;
  return [
    {
      id: 'facture', section: 'factures', label: 'Nouvelle facture', court: 'Facture', Icone: FilePlus,
      lancer: () => {
        setActiveSection('factures');
        setSelectedFactureTab('factures');
        setTimeout(() => setShowFactureModal(true), 100);
      },
    },
    {
      id: 'client', section: 'clients', label: 'Nouveau client', court: 'Client', Icone: UserPlus,
      lancer: () => { closeAllModals(); resetClientForm(); setShowClientModal(true); },
    },
    {
      id: 'mission', section: 'missions', label: 'Nouvelle mission', court: 'Mission', Icone: Target, gestion: true,
      lancer: () => { closeAllModals(); setEditingMission(null); resetMissionForm(); setShowMissionModal(true); },
    },
    // Raccourcis du technicien (l'installation aussi pour l'admin et le manager) : planifier une installation, enregistrer une SIM, un chauffeur, un outil ou un équipement, rapport d'installation
    {
      id: 'installation', section: 'installations', label: 'Planifier une installation', court: 'Installation', Icone: CalendarPlus, technicien: true, aussiGestion: true,
      lancer: () => { closeAllModals(); setActiveSection('installations'); setActionEnAttente('nouvelle-installation'); },
    },
    {
      id: 'sim', section: 'simcards', label: 'Enregistrer une carte SIM', court: 'SIM', Icone: Cpu, technicien: true,
      lancer: () => { closeAllModals(); setActiveSection('simcards'); setActionEnAttente('nouvelle-sim'); },
    },
    {
      id: 'chauffeur', section: 'chauffeurs', label: 'Enregistrer un chauffeur', court: 'Chauffeur', Icone: BadgeInfo, technicien: true,
      lancer: () => { closeAllModals(); setActiveSection('chauffeurs'); setActionEnAttente('nouveau-chauffeur'); },
    },
    {
      id: 'outil', section: 'tools', label: 'Enregistrer un outil', court: 'Outil', Icone: Wrench, technicien: true,
      lancer: () => { closeAllModals(); setActiveSection('tools'); setActionEnAttente('nouvel-outil'); },
    },
    {
      id: 'equipement', section: 'tools', label: 'Enregistrer un équipement', court: 'Équipement', Icone: Package, technicien: true,
      lancer: () => { closeAllModals(); setActiveSection('tools'); setActionEnAttente('nouvel-equipement'); },
    },
    {
      id: 'rapport', section: 'installations', label: "Rapport d'installation", court: 'Rapport', Icone: ClipboardPen, technicien: true,
      lancer: () => { closeAllModals(); setActiveSection('installations'); setActionEnAttente('rapport-installation'); },
    },
    {
      id: 'paiement', section: 'paiements', label: 'Encaisser un paiement', court: 'Paiement', Icone: CreditCard,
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
