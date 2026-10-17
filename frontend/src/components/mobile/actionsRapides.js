import { FilePlus, UserPlus, Target, CreditCard } from 'lucide-react';
import { peutAgir } from '../../constants/droits';

// Raccourcis de création partagés par l'accueil et le bouton central du téléphone.
// Chaque raccourci n'apparaît que si la personne a accès à la rubrique correspondante.
export const getActionsRapides = (app) => {
  const {
    setActiveSection, setSelectedFactureTab, setShowFactureModal, closeAllModals,
    resetClientForm, setShowClientModal, setEditingMission, resetMissionForm,
    setShowMissionModal, setPaiementForm, setShowPaiementModal,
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
    return true;
  });
