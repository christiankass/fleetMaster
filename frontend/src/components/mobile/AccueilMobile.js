import React, { useMemo, useState } from 'react';
import { ChevronRight, Eye, EyeOff, Wallet, Target, Receipt } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { getNavigationItems } from '../../constants';
import { getActionsRapides, filtrerActions } from './actionsRapides';
import { peutAgir } from '../../constants/droits';

const usd = (n) => `$${(Number(n) || 0).toLocaleString('fr-FR', { maximumFractionDigits: 2 })}`;

const initiales = (u) =>
  `${(u?.prenom || u?.nom || u?.email || '?')[0] || ''}${(u?.prenom ? u?.nom?.[0] : '') || ''}`.toUpperCase();

// Accueil du téléphone : bandeau de bienvenue, encaissements du mois, raccourcis et résumés
const AccueilMobile = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const app = useApp();
  const { factures, paiements, missions, setActiveSection, canAccessSection } = app;
  const [montantVisible, setMontantVisible] = useState(false);

  const navigation = getNavigationItems(t);
  const actions = filtrerActions(getActionsRapides(app), navigation, canAccessSection, user);
  const voitFinances = canAccessSection(navigation.find((n) => n.id === 'paiements') || { id: 'paiements', roles: ['admin'] });
  const peutCreerMission = peutAgir(user, ['admin', 'manager'], 'missions');
  // Le technicien planifie ses propres installations
  const creation = peutCreerMission
    ? { libelle: 'Nouvelle mission', lancer: actions.find((a) => a.id === 'mission')?.lancer }
    : { libelle: 'Planifier une installation', lancer: actions.find((a) => a.id === 'installation')?.lancer };

  const chiffres = useMemo(() => {
    const debutMois = new Date();
    debutMois.setDate(1);
    debutMois.setHours(0, 0, 0, 0);
    const duMois = (paiements || []).filter((p) => new Date(p.date_paiement) >= debutMois);
    const encaisseUSD = duMois.filter((p) => p.devise_paiement !== 'FC').reduce((s, p) => s + (Number(p.montant_usd) || 0), 0);
    const ouvertes = (factures || []).filter((f) => !['payee', 'annulee'].includes(f.statut));
    const reste = ouvertes.reduce((s, f) => s + Math.max(0, (Number(f.total_ttc_usd) || 0) - (Number(f.montant_paye_usd) || 0)), 0);
    const enCours = (missions || []).filter((m) => !['terminee', 'annulee'].includes(m.statut)).length;
    return { encaisseUSD, nbPaiements: duMois.length, reste, nbOuvertes: ouvertes.length, enCours };
  }, [factures, paiements, missions]);

  // Le prénom saisi dans le profil ; à défaut le premier mot du nom, puis le début de l'adresse e-mail
  const prenom = (user?.prenom || '').trim()
    || (user?.nom || '').trim().split(/\s+/)[0]
    || (user?.email || '').split('@')[0];

  return (
    <div className="lg:hidden -mx-4 -mt-4 mb-6">
      {/* Bandeau de bienvenue */}
      <div className="accueil-bandeau px-4 pt-6 pb-20 text-white">
        <button onClick={() => setActiveSection('settings')} className="flex items-center gap-3 text-left">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white text-lg font-bold text-[#1f3591]">
            {initiales(user)}
          </span>
          <span className="min-w-0">
            <span className="flex items-center gap-1 text-lg font-semibold">
              Bonjour {prenom} <ChevronRight size={18} aria-hidden="true" />
            </span>
            <span className="block truncate text-sm text-white/75">{user?.email}</span>
          </span>
        </button>
      </div>

      <div className="-mt-14 space-y-4 px-4">
        {/* Encaissements du mois et raccourcis */}
        <div className="rounded-2xl bg-white shadow-md">
          {voitFinances && (
            <div className="border-b border-slate-100 px-5 py-4">
              <div className="flex items-center gap-2 text-sm text-slate-700">
                <Wallet size={18} className="text-slate-500" aria-hidden="true" />
                <span>Encaissé ce mois</span>
                <span className="font-semibold text-[#1f3591]">USD</span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-3">
                <span className={`text-2xl font-bold text-slate-900 transition ${montantVisible ? '' : 'select-none blur-md'}`}>
                  {usd(chiffres.encaisseUSD)}
                </span>
                <button
                  onClick={() => setMontantVisible((v) => !v)}
                  className="flex items-center gap-1.5 text-sm font-medium text-slate-500"
                >
                  {montantVisible ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                  {montantVisible ? 'Masquer' : 'Afficher le montant'}
                </button>
              </div>
            </div>
          )}
          {actions.length > 0 && (
            <div className={`grid ${actions.length === 6 ? 'grid-cols-3' : actions.length === 5 ? 'grid-cols-5' : 'grid-cols-4'} gap-1 px-2 py-4`}>
              {actions.map(({ id, court, Icone, lancer, couleur }) => (
                <button key={id} onClick={lancer} className="flex flex-col items-center gap-2 rounded-xl py-1">
                  <span className={`icone-ronde ${couleur}`}><Icone size={22} aria-hidden="true" /></span>
                  <span className="text-xs font-medium leading-tight text-slate-700">{court}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Missions */}
        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <Target size={18} className="text-slate-500" aria-hidden="true" /> Missions
          </div>
          <p className="mt-3 text-base text-slate-900">
            {chiffres.enCours === 0
              ? 'Aucune mission planifiée ou en cours.'
              : `${chiffres.enCours} mission${chiffres.enCours > 1 ? 's' : ''} planifiée${chiffres.enCours > 1 ? 's' : ''} ou en cours.`}
          </p>
          <div className={`mt-4 grid gap-3 ${creation.lancer ? 'grid-cols-2' : 'grid-cols-1'}`}>
            <button onClick={() => setActiveSection('missions')} className="btn-rond">Voir les missions</button>
            {creation.lancer && (
              <button onClick={creation.lancer} className="btn-rond btn-rond-plein">
                {creation.libelle}
              </button>
            )}
          </div>
        </div>

        {/* Reste à encaisser */}
        {voitFinances && (
          <button
            onClick={() => setActiveSection('factures')}
            className="relative block w-full overflow-hidden rounded-2xl bg-white p-5 text-left shadow-sm"
          >
            <span className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <Receipt size={18} className="text-slate-500" aria-hidden="true" /> Reste à encaisser
            </span>
            <span className="mt-2 block text-2xl font-bold text-slate-900">{usd(chiffres.reste)}</span>
            <span className="mt-1 block text-xs text-slate-500">
              {chiffres.nbOuvertes} facture{chiffres.nbOuvertes > 1 ? 's' : ''} non soldée{chiffres.nbOuvertes > 1 ? 's' : ''}
            </span>
            <Receipt size={88} strokeWidth={1} className="absolute -bottom-3 right-3 text-slate-100" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
};

export default AccueilMobile;
