import React, { useCallback, useEffect, useState } from 'react';
import { KeyRound, Copy, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import { useConfirm } from '../contexts/ConfirmContext';
import { messageErreur } from '../services/messageErreur';

// Demandes « mot de passe oublié » qui attendent un administrateur (pas d'envoi d'e-mail configuré,
// ou envoi échoué). L'admin donne un mot de passe provisoire, à changer à la prochaine connexion.
// N'affiche rien s'il n'y a aucune demande.
const DemandesMotDePasse = () => {
  const { user } = useAuth();
  const { apiCall, showNotification } = useApp();
  const confirmer = useConfirm();
  const [demandes, setDemandes] = useState([]);
  const [provisoire, setProvisoire] = useState(null);

  const charger = useCallback(async () => {
    try {
      setDemandes((await apiCall('GET', '/api/auth/demandes-reinitialisation')).data || []);
    } catch {
      setDemandes([]);
    }
  }, [apiCall]);

  useEffect(() => {
    if (user?.role === 'admin') charger();
  }, [user?.role, charger]);

  if (user?.role !== 'admin' || (demandes.length === 0 && !provisoire)) return null;

  const traiter = async (d) => {
    if (!(await confirmer({
      titre: `Réinitialiser le mot de passe de ${d.nom || d.email} ?`,
      message: "Un mot de passe provisoire va être créé : donnez-le à la personne. Elle devra en choisir un nouveau à sa prochaine connexion.",
    }))) return;
    try {
      const res = (await apiCall('POST', `/api/auth/demandes-reinitialisation/${d.id}/traiter`)).data;
      setProvisoire(res);
      charger();
    } catch (error) {
      showNotification(messageErreur(error, 'Réinitialisation impossible'), 'error');
    }
  };

  const ignorer = async (d) => {
    if (!(await confirmer({ titre: 'Ignorer cette demande ?', message: 'Le mot de passe ne change pas.' }))) return;
    try {
      await apiCall('DELETE', `/api/auth/demandes-reinitialisation/${d.id}`);
      charger();
    } catch (error) {
      showNotification(messageErreur(error, 'Erreur'), 'error');
    }
  };

  const copier = async () => {
    try {
      await navigator.clipboard.writeText(provisoire.mot_de_passe_provisoire);
      showNotification('Mot de passe copié');
    } catch {
      showNotification('Copie impossible : recopiez-le à la main', 'warning');
    }
  };

  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:p-5 space-y-3">
      <p className="flex items-center gap-2 font-semibold text-amber-900">
        <KeyRound size={18} aria-hidden="true" /> Mot de passe oublié
        {demandes.length > 0 && ` : ${demandes.length} demande${demandes.length > 1 ? 's' : ''}`}
      </p>

      {provisoire && (
        <div className="rounded-xl border-2 border-violet-400 bg-white p-4">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm text-slate-700">
              Mot de passe provisoire de <strong>{provisoire.nom || provisoire.email}</strong>. Donnez-le à la personne :
              il ne sera plus affiché.
            </p>
            <button onClick={() => setProvisoire(null)} className="text-slate-400 hover:text-slate-600" title="Fermer" aria-label="Fermer">
              <X size={16} aria-hidden="true" />
            </button>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <code className="rounded-lg bg-slate-100 px-3 py-2 text-lg font-semibold tracking-wider text-slate-900 select-all">
              {provisoire.mot_de_passe_provisoire}
            </code>
            <button onClick={copier} className="btn-action"><Copy size={16} aria-hidden="true" /> Copier</button>
          </div>
        </div>
      )}

      {demandes.map((d) => (
        <div key={d.id} className="flex flex-col gap-3 rounded-xl bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-slate-900">{d.nom || d.email}</p>
            <p className="truncate text-xs text-slate-500">
              {d.email} — demandé le {new Date(d.date_demande).toLocaleString('fr-FR')}
              {d.erreur_envoi ? " — l'e-mail n'a pas pu partir" : ''}
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <button onClick={() => ignorer(d)} className="px-3 py-2 text-sm border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50">Ignorer</button>
            <button onClick={() => traiter(d)} className="px-3 py-2 text-sm bg-slate-900 text-white rounded-lg hover:bg-slate-800">Donner un mot de passe provisoire</button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default DemandesMotDePasse;
