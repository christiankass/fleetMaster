import React, { useState } from 'react';
import { Home, Users, FileText, Target, LayoutGrid, Plus, X } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { getNavigationItems } from '../../constants';
import { getActionsRapides, filtrerActions } from './actionsRapides';

// Barre du bas sur téléphone : quatre rubriques et, au centre, le bouton de création rapide
const BarreNavigationMobile = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const app = useApp();
  const { activeSection, setActiveSection, canAccessSection } = app;
  const [creationOuverte, setCreationOuverte] = useState(false);

  const navigation = getNavigationItems(t);
  const accessible = (id) => {
    const n = navigation.find((x) => x.id === id);
    return n && canAccessSection(n);
  };
  const actions = filtrerActions(getActionsRapides(app), navigation, canAccessSection, user);

  const gauche = [
    { id: 'dashboard', label: 'Accueil', Icone: Home },
    accessible('clients') ? { id: 'clients', label: 'Clients', Icone: Users } : { id: 'missions', label: 'Missions', Icone: Target },
  ];
  const droite = [
    accessible('factures') ? { id: 'factures', label: 'Factures', Icone: FileText } : { id: 'missions', label: 'Missions', Icone: Target },
    { id: 'menu', label: 'Menu', Icone: LayoutGrid },
  ];

  const onglet = ({ id, label, Icone }) => {
    const actif = activeSection === id;
    return (
      <button
        key={id}
        onClick={() => { setCreationOuverte(false); setActiveSection(id); }}
        className={`flex flex-1 flex-col items-center justify-center gap-1 ${actif ? 'text-[#1f3591]' : 'text-slate-500'}`}
        aria-current={actif ? 'page' : undefined}
      >
        <Icone size={22} strokeWidth={actif ? 2.25 : 1.75} aria-hidden="true" />
        <span className={`text-[11px] ${actif ? 'font-semibold' : 'font-medium'}`}>{label}</span>
      </button>
    );
  };

  return (
    <>
      {creationOuverte && (
        <div className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden" onClick={() => setCreationOuverte(false)}>
          <div
            className="absolute inset-x-0 bottom-0 rounded-t-3xl bg-white px-4 pb-28 pt-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="mb-5 text-center text-base font-semibold text-slate-900">Créer</h3>
            <div className={`grid ${actions.length === 6 ? 'grid-cols-3' : actions.length === 5 ? 'grid-cols-5' : 'grid-cols-4'} gap-2`}>
              {actions.map(({ id, court, Icone, lancer, couleur }) => (
                <button key={id} onClick={() => { setCreationOuverte(false); lancer(); }} className="flex flex-col items-center gap-2">
                  <span className={`icone-ronde ${couleur}`}><Icone size={22} aria-hidden="true" /></span>
                  <span className="text-xs font-medium text-slate-700">{court}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* z-40 : sous les fenêtres (z-50), sinon elle cache leurs boutons Enregistrer sur téléphone */}
      <nav className="barre-navigation fixed inset-x-0 bottom-0 z-40 lg:hidden">
        <div className="relative flex h-16 items-stretch bg-white/95 backdrop-blur border-t border-slate-200 shadow-[0_-4px_16px_rgba(15,23,42,0.06)]">
          {gauche.map(onglet)}
          <div className="w-20 shrink-0" aria-hidden="true" />
          {droite.map(onglet)}
          {actions.length > 0 && (
            <button
              onClick={() => setCreationOuverte((v) => !v)}
              className="bouton-central absolute left-1/2 -top-6 flex h-16 w-16 -translate-x-1/2 items-center justify-center rounded-full text-white"
              aria-label={creationOuverte ? 'Fermer' : 'Créer'}
            >
              {creationOuverte ? <X size={28} aria-hidden="true" /> : <Plus size={30} aria-hidden="true" />}
            </button>
          )}
        </div>
      </nav>
    </>
  );
};

export default BarreNavigationMobile;
