import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeftRight, Save } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { useConfirm } from '../contexts/ConfirmContext';
import { messageErreur } from '../services/messageErreur';

const nombre = (n) => Number(n).toLocaleString('fr-FR', { maximumFractionDigits: 4 });

// Taux de change USD -> FC utilisé pour les nouvelles factures, devis, prix des services et paiements.
// Les factures déjà émises gardent le taux du jour de leur création.
const TauxChangeParametres = () => {
  const { apiCall, showNotification, tauxChange, setTauxChange } = useApp();
  const confirmer = useConfirm();
  const [saisie, setSaisie] = useState('');
  const [historique, setHistorique] = useState([]);
  const [enCours, setEnCours] = useState(false);

  const charger = useCallback(async () => {
    try {
      const [actuel, liste] = await Promise.all([
        apiCall('GET', '/api/taux-change'),
        apiCall('GET', '/api/taux-change/historique'),
      ]);
      if (actuel.data?.taux > 0) setTauxChange(actuel.data.taux);
      setHistorique(liste.data || []);
    } catch {
      setHistorique([]);
    }
  }, [apiCall, setTauxChange]);

  useEffect(() => { charger(); }, [charger]);

  const valeur = parseFloat(String(saisie).replace(/\s/g, '').replace(',', '.'));
  const valide = valeur >= 1;

  const enregistrer = async (e) => {
    e.preventDefault();
    if (!valide) return;
    if (!(await confirmer({
      titre: `Passer à 1 USD = ${nombre(valeur)} FC ?`,
      message: "Le nouveau taux s'applique aux prochaines factures, devis et paiements. Les factures déjà émises gardent leur taux.",
    }))) return;
    setEnCours(true);
    try {
      const res = await apiCall('PUT', '/api/taux-change', { taux: valeur });
      setTauxChange(res.data.taux);
      setSaisie('');
      showNotification('Taux de change mis à jour');
      charger();
    } catch (error) {
      showNotification(messageErreur(error, "Le taux n'a pas pu être enregistré"), 'error');
    } finally {
      setEnCours(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-4 sm:p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-1 flex items-center gap-2">
          <ArrowLeftRight size={18} aria-hidden="true" /> Taux de change
        </h2>
        <p className="text-sm text-gray-500 mb-5">
          Sert à convertir les dollars en francs congolais pour les nouvelles factures, les devis, les prix des services et les paiements.
          Les factures déjà émises gardent le taux du jour de leur création.
        </p>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 mb-5">
          <p className="text-sm text-slate-500">Taux actuel</p>
          <p className="text-2xl font-semibold text-slate-900">1 USD = {nombre(tauxChange)} FC</p>
        </div>

        <form onSubmit={enregistrer} className="flex flex-col sm:flex-row sm:items-end gap-3">
          <div className="flex-1">
            <label htmlFor="nouveau-taux" className="block text-sm font-medium text-gray-700 mb-2">Nouveau taux (FC pour 1 USD)</label>
            <input
              id="nouveau-taux"
              type="text"
              inputMode="decimal"
              placeholder={`ex. ${Math.round(tauxChange)}`}
              value={saisie}
              onChange={(e) => setSaisie(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
            />
          </div>
          <button type="submit" disabled={!valide || enCours} className="btn-principal disabled:opacity-50">
            <Save size={16} aria-hidden="true" /> {enCours ? 'Enregistrement…' : 'Enregistrer le taux'}
          </button>
        </form>
        {saisie && !valide && <p className="text-sm text-red-600 mt-2">Saisissez un nombre de francs pour 1 USD, par exemple 2850.</p>}
      </div>

      {historique.length > 0 && (
        <div className="bg-white rounded-lg shadow p-4 sm:p-6">
          <h3 className="text-base font-semibold text-gray-900 mb-3">Historique</h3>
          <ul className="divide-y divide-gray-100">
            {historique.map((h, i) => (
              <li key={i} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span className="font-medium text-gray-900">
                  1 USD = {nombre(h.taux)} FC
                  {h.actif && <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700">en cours</span>}
                </span>
                <span className="text-gray-500">
                  {h.date_creation ? new Date(h.date_creation).toLocaleString('fr-FR') : ''}
                  {h.modifie_par ? ` · ${h.modifie_par}` : ''}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default TauxChangeParametres;
