import React, { useEffect, useState } from 'react';
import { Download, EllipsisVertical, Menu, Share, SquarePlus, X } from 'lucide-react';
import { useInstallation, lancerInstallation } from '../services/installation';

const CLE_MASQUEE = 'installation_masquee';
export const EVENEMENT_INSTALLER = 'fleetmaster:installer';

const lireMasquee = () => {
  try { return localStorage.getItem(CLE_MASQUEE) === '1'; } catch { return false; }
};

const icone = (Icone, label) => <Icone size={14} className="inline -mt-0.5" aria-label={label} />;

// Étapes à suivre quand le navigateur ne propose pas lui-même l'installation
const ETAPES = {
  'ios-safari': <>Dans Safari, touchez {icone(Share, 'Partager')} <strong>Partager</strong>, puis {icone(SquarePlus)} <strong>Sur l'écran d'accueil</strong>.</>,
  'ios-chrome': <>Dans Chrome, touchez {icone(Share, 'Partager')} <strong>Partager</strong> en haut à droite de la barre d'adresse, puis {icone(SquarePlus)} <strong>Ajouter à l'écran d'accueil</strong>. Si vous ne le voyez pas, ouvrez ce site dans Safari.</>,
  'ios-autre': <>Touchez {icone(Share, 'Partager')} <strong>Partager</strong>, puis {icone(SquarePlus)} <strong>Sur l'écran d'accueil</strong>. Si vous ne le voyez pas, ouvrez ce site dans Safari.</>,
  android: <>Dans Chrome, touchez le menu {icone(EllipsisVertical, 'Menu')} en haut à droite, puis <strong>Installer l'application</strong> ou <strong>Ajouter à l'écran d'accueil</strong>.</>,
  samsung: <>Touchez le menu {icone(Menu, 'Menu')} en bas, puis <strong>Ajouter la page à</strong> et <strong>Écran d'accueil</strong>.</>,
};

// Bandeau proposant d'ajouter l'application à l'écran d'accueil
const InstallationApp = () => {
  const { peutInstaller, aide, installee } = useInstallation();
  const [masquee, setMasquee] = useState(lireMasquee);
  const [ouverte, setOuverte] = useState(false);

  useEffect(() => {
    const ouvrir = () => setOuverte(true);
    window.addEventListener(EVENEMENT_INSTALLER, ouvrir);
    return () => window.removeEventListener(EVENEMENT_INSTALLER, ouvrir);
  }, []);

  if (installee || !(peutInstaller || aide) || (masquee && !ouverte)) return null;

  const fermer = () => {
    setOuverte(false);
    setMasquee(true);
    try { localStorage.setItem(CLE_MASQUEE, '1'); } catch { /* stockage indisponible */ }
  };

  const installer = async () => {
    if (await lancerInstallation()) setOuverte(false);
  };

  return (
    <div className="fixed inset-x-3 bottom-20 lg:bottom-6 lg:left-auto lg:right-6 lg:w-96 z-[60] bg-white border-2 border-violet-400 rounded-2xl shadow-xl p-4" role="dialog" aria-label="Installer l'application">
      <div className="flex items-start gap-3">
        <img src="/icons/icon-192.png" alt="" className="w-12 h-12 rounded-xl border border-slate-100 flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-slate-900">Installer FleetMaster</p>
          {peutInstaller ? (
            <p className="text-sm text-slate-600 mt-1">Ajoutez l'application à votre écran d'accueil pour l'ouvrir comme une vraie application.</p>
          ) : (
            <p className="text-sm text-slate-600 mt-1">{ETAPES[aide]}</p>
          )}
        </div>
        <button onClick={fermer} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg" title="Fermer" aria-label="Fermer">
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      {peutInstaller && (
        <div className="flex justify-end gap-2 mt-3">
          <button onClick={fermer} className="px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">Plus tard</button>
          <button onClick={installer} className="px-4 py-2 text-sm bg-slate-800 hover:bg-slate-900 text-white rounded-lg flex items-center gap-2">
            <Download size={16} aria-hidden="true" />Installer
          </button>
        </div>
      )}
    </div>
  );
};

export default InstallationApp;
