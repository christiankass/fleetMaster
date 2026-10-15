import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';

// Détecte une nouvelle version mise en ligne (le nom du fichier main.*.js change à chaque construction).
// Une fenêtre restée ouverte, surtout l'application installée, ne se recharge jamais d'elle-même.
const scriptActuel = () => document.querySelector('script[src*="/static/js/main."]')?.getAttribute('src') || null;

const scriptEnLigne = async () => {
  const reponse = await fetch(`/?v=${Date.now()}`, { cache: 'no-store' });
  if (!reponse.ok) return null;
  const html = await reponse.text();
  return html.match(/\/static\/js\/main\.[a-f0-9]+\.js/)?.[0] || null;
};

const BandeauNouvelleVersion = () => {
  const [disponible, setDisponible] = useState(false);

  useEffect(() => {
    const actuel = scriptActuel();
    if (!actuel || process.env.NODE_ENV !== 'production') return undefined;
    let arrete = false;

    const verifier = async () => {
      if (arrete || !navigator.onLine) return;
      try {
        const enLigne = await scriptEnLigne();
        if (!enLigne || enLigne === actuel) return;
        navigator.serviceWorker?.getRegistration().then((r) => r?.update()).catch(() => {});
        // Fenêtre en arrière-plan et aucune fenêtre de saisie ouverte : on recharge sans déranger personne
        const saisieEnCours = document.querySelector('.fixed.inset-0');
        if (document.visibilityState === 'hidden' && !saisieEnCours) window.location.reload();
        else setDisponible(true);
      } catch (e) {
        /* hors connexion : on réessaiera */
      }
    };

    const intervalle = setInterval(verifier, 2 * 60 * 1000);
    const auRetour = () => { if (document.visibilityState === 'visible') verifier(); };
    document.addEventListener('visibilitychange', auRetour);
    window.addEventListener('focus', auRetour);
    return () => {
      arrete = true;
      clearInterval(intervalle);
      document.removeEventListener('visibilitychange', auRetour);
      window.removeEventListener('focus', auRetour);
    };
  }, []);

  if (!disponible) return null;
  return (
    <div role="status" className="fixed top-3 left-1/2 -translate-x-1/2 z-[100] w-[calc(100%-2rem)] max-w-md bg-slate-900 text-white rounded-2xl shadow-2xl px-4 py-3 flex items-center gap-3">
      <RefreshCw size={18} className="shrink-0" aria-hidden="true" />
      <p className="text-sm flex-1">Une nouvelle version de FleetMaster est disponible.</p>
      <button type="button" onClick={() => window.location.reload()}
        className="shrink-0 bg-white text-slate-900 text-sm font-medium rounded-lg px-3 py-1.5 hover:bg-slate-100">
        Actualiser
      </button>
    </div>
  );
};

export default BandeauNouvelleVersion;
