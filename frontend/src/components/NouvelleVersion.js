import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';

// Détecte qu'une nouvelle version du site a été mise en ligne pendant que l'application
// est ouverte (onglet ou application installée, qui reste ouverte des heures) :
// on compare le script principal de la page en ligne avec celui qui tourne ici.
const MOTIF_SCRIPT = /\/static\/js\/main\.[0-9a-f]+\.js/;
const INTERVALLE = 2 * 60 * 1000;

const scriptCourant = () =>
  (document.querySelector('script[src*="/static/js/main."]')?.getAttribute('src') || '').match(MOTIF_SCRIPT)?.[0];

const NouvelleVersion = () => {
  const [disponible, setDisponible] = useState(false);

  useEffect(() => {
    const courant = scriptCourant();
    if (!courant) return undefined; // mode développement : pas de fichier main.<empreinte>.js

    let trouve = false;
    const verifier = async () => {
      if (trouve) return;
      try {
        navigator.serviceWorker?.getRegistration().then((r) => r?.update()).catch(() => {});
        const page = await fetch('/', { cache: 'no-store' }).then((r) => r.text());
        const enLigne = page.match(MOTIF_SCRIPT)?.[0];
        if (enLigne && enLigne !== courant) {
          trouve = true;
          // Personne ne regarde l'application : on la recharge tout de suite
          if (document.visibilityState === 'hidden') window.location.reload();
          else setDisponible(true);
        }
      } catch {
        // hors connexion : on réessaiera plus tard
      }
    };

    const auRetour = () => {
      if (document.visibilityState === 'visible') verifier();
    };
    const minuterie = setInterval(verifier, INTERVALLE);
    document.addEventListener('visibilitychange', auRetour);
    window.addEventListener('focus', verifier);
    return () => {
      clearInterval(minuterie);
      document.removeEventListener('visibilitychange', auRetour);
      window.removeEventListener('focus', verifier);
    };
  }, []);

  if (!disponible) return null;

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[70] w-[calc(100%-2rem)] max-w-md">
      <div className="flex items-center gap-3 bg-slate-800 text-white rounded-2xl shadow-xl px-4 py-3">
        <p className="text-sm flex-1">Une nouvelle version de FleetMaster est disponible.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="flex items-center gap-1.5 bg-white text-slate-800 text-sm font-semibold rounded-xl px-3 py-1.5 hover:bg-slate-100 flex-shrink-0"
        >
          <RefreshCw className="w-4 h-4" /> Actualiser
        </button>
      </div>
    </div>
  );
};

export default NouvelleVersion;
