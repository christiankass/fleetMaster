import React, { useMemo, useState } from 'react';
import { useApp } from '../../contexts/AppContext';
import { useConfirm } from '../../contexts/ConfirmContext';
import { messageErreur } from '../../services/messageErreur';
import { METHODES_PAIEMENT } from '../modals/PaiementModal';
import { CreditCard, Eye, Trash2, Search, Wallet, Hourglass, Receipt, DollarSign, Banknote } from 'lucide-react';

const PERIODES = {
  semaine: { libelle: 'Cette semaine', jours: 7 },
  mois: { libelle: 'Ce mois', jours: 30 },
  annee: { libelle: 'Cette année', jours: 365 },
  tout: { libelle: 'Tout', jours: null }
};

const usd = (montant) => `$${(montant || 0).toFixed(2)}`;
const montantAffiche = (p) => (p.devise_paiement === 'FC'
  ? `${Math.round(p.montant_fc || 0).toLocaleString('fr-FR')} FC`
  : usd(p.montant_usd));

const PaiementsSection = () => {
  const confirmer = useConfirm();
  const {
    paiements,
    factures,
    setPaiementForm,
    setShowPaiementModal,
    setSelectedFactureDetails,
    setShowFactureDetailsModal,
    apiCall,
    loadData,
    showNotification
  } = useApp();
  const [periode, setPeriode] = useState('mois');
  const [methode, setMethode] = useState('');
  const [recherche, setRecherche] = useState('');

  const listeFactures = Array.isArray(factures) ? factures : [];
  const factureDe = (p) => listeFactures.find(f => f.id === p.facture_id || f.numero === p.facture_numero);

  const filtres = useMemo(() => {
    const depuis = PERIODES[periode].jours ? Date.now() - PERIODES[periode].jours * 86400000 : null;
    const texte = recherche.trim().toLowerCase();
    return (Array.isArray(paiements) ? paiements : [])
      .filter(p => !['failed', 'cancelled'].includes(p.statut))
      .filter(p => !depuis || (p.date_paiement && new Date(p.date_paiement).getTime() >= depuis))
      .filter(p => !methode || p.methode_paiement === methode)
      .filter(p => !texte || [p.facture_numero, p.client_nom, p.transaction_id, p.notes]
        .some(v => (v || '').toLowerCase().includes(texte)))
      .sort((a, b) => new Date(b.date_paiement || 0) - new Date(a.date_paiement || 0));
  }, [paiements, periode, methode, recherche]);

  const totalPeriode = filtres.reduce((s, p) => s + (p.montant_usd || 0), 0);
  const encaisseUSD = filtres.filter(p => p.devise_paiement !== 'FC').reduce((s, p) => s + (p.montant_usd || 0), 0);
  const encaisseFC = filtres.filter(p => p.devise_paiement === 'FC').reduce((s, p) => s + (p.montant_fc || 0), 0);
  const parMethode = filtres.reduce((acc, p) => {
    acc[p.methode_paiement] = (acc[p.methode_paiement] || 0) + (p.montant_usd || 0);
    return acc;
  }, {});
  const aEncaisser = listeFactures
    .filter(f => !['payee', 'annulee'].includes(f.statut))
    .reduce((s, f) => s + Math.max(0, (f.total_ttc_usd || 0) - (f.montant_paye_usd || 0)), 0);
  const facturesOuvertes = listeFactures.filter(f => !['payee', 'annulee'].includes(f.statut)).length;

  const nouveauPaiement = () => {
    setPaiementForm({
      facture_id: '', montant: '', devise: 'USD', methode_paiement: 'especes',
      date_paiement: new Date().toISOString().slice(0, 10), reference_transaction: '', notes: ''
    });
    setShowPaiementModal(true);
  };

  const voirFacture = (p) => {
    const facture = factureDe(p);
    if (!facture) {
      showNotification('Facture introuvable (supprimée ?)', 'error');
      return;
    }
    setSelectedFactureDetails(facture);
    setShowFactureDetailsModal(true);
  };

  const supprimer = async (p) => {
    const motif = await confirmer({
      titre: 'Supprimer ce paiement ?',
      message: `${montantAffiche(p)} sur la facture ${p.facture_numero}. Le statut de la facture sera recalculé.`,
      motif: true
    });
    if (motif === null) return;
    try {
      await apiCall('DELETE', `/api/paiements/${p.id}?motif=${encodeURIComponent(motif)}`);
      await loadData();
      showNotification('Paiement supprimé');
    } catch (error) {
      showNotification(messageErreur(error, 'Erreur lors de la suppression du paiement'), 'error');
    }
  };

  const carte = (Icone, libelle, valeur, sous) => (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 flex items-center gap-4">
      <div className="p-3 bg-slate-100 rounded-full text-slate-700"><Icone size={22} aria-hidden="true" /></div>
      <div>
        <p className="text-sm text-gray-500">{libelle}</p>
        <p className="text-2xl font-bold text-gray-900">{valeur}</p>
        {sous && <p className="text-xs text-gray-500">{sous}</p>}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h3 className="text-lg font-medium text-gray-900">Gestion des paiements</h3>
        <button
          onClick={nouveauPaiement}
          className="bg-white border-2 border-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:border-gray-400 hover:shadow-md transition flex items-center gap-2"
        >
          <CreditCard size={16} aria-hidden="true" /> Enregistrer un paiement
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {carte(DollarSign, 'Encaissé en dollars', usd(encaisseUSD), `${filtres.filter(p => p.devise_paiement !== 'FC').length} paiement(s) en USD`)}
        {carte(Banknote, 'Encaissé en francs', `${Math.round(encaisseFC).toLocaleString('fr-FR')} FC`, `${filtres.filter(p => p.devise_paiement === 'FC').length} paiement(s) en FC`)}
        {carte(Wallet, `Total – ${PERIODES[periode].libelle.toLowerCase()}`, usd(totalPeriode), `Équivalent en USD de ${filtres.length} paiement(s)`)}
        {carte(Hourglass, 'Reste à encaisser', usd(aEncaisser), `${facturesOuvertes} facture(s) non soldée(s)`)}
        {carte(Receipt, 'Par moyen de paiement',
          Object.keys(parMethode).length ? '' : '—',
          Object.entries(parMethode).map(([m, v]) => `${METHODES_PAIEMENT[m] || m} : ${usd(v)}`).join(' · ') || null)}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-3 text-gray-400" aria-hidden="true" />
          <input
            type="text"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            placeholder="Rechercher une facture, un client, une référence…"
            className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg"
          />
        </div>
        <select value={periode} onChange={(e) => setPeriode(e.target.value)} className="px-3 py-2 border border-gray-300 rounded-lg">
          {Object.entries(PERIODES).map(([k, v]) => <option key={k} value={k}>{v.libelle}</option>)}
        </select>
        <select value={methode} onChange={(e) => setMethode(e.target.value)} className="px-3 py-2 border border-gray-300 rounded-lg">
          <option value="">Tous les moyens</option>
          {Object.entries(METHODES_PAIEMENT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-x-auto">
        <table className="tableau-fiches min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              {['Date', 'Facture', 'Client', 'Montant', 'Moyen', 'Référence', 'Actions'].map(h => (
                <th key={h} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filtres.map(p => (
              <tr key={p.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                  {p.date_paiement ? new Date(p.date_paiement).toLocaleDateString('fr-FR') : '—'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{p.facture_numero || '—'}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{p.client_nom || factureDe(p)?.client_nom || '—'}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-emerald-700">
                  {montantAffiche(p)}
                  {p.devise_paiement === 'FC' && <span className="block text-xs font-normal text-gray-500">{usd(p.montant_usd)}</span>}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{METHODES_PAIEMENT[p.methode_paiement] || p.methode_paiement}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{p.transaction_id || '—'}{p.notes ? <span className="block text-xs">{p.notes}</span> : null}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm space-x-2">
                  <button title="Voir la facture" aria-label="Voir la facture" onClick={() => voirFacture(p)} className="text-slate-900 hover:text-blue-900">
                    <Eye size={16} aria-hidden="true" />
                  </button>
                  <button title="Supprimer" aria-label="Supprimer" onClick={() => supprimer(p)} className="text-red-600 hover:text-red-900">
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </td>
              </tr>
            ))}
            {filtres.length === 0 && (
              <tr>
                <td colSpan="7" className="px-6 py-8 text-center text-gray-500">Aucun paiement pour ces critères</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PaiementsSection;
