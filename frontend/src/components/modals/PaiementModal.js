import React from 'react';
import ModalWrapper from './ModalWrapper';
import { useApp } from '../../contexts/AppContext';

const PaiementModal = () => {
  const {
    showPaiementModal,
    setShowPaiementModal,
    paiementForm,
    setPaiementForm,
    factures,
    savePaiement
  } = useApp();

  const handleClose = () => {
    setShowPaiementModal(false);
    setPaiementForm({
      facture_id: '', montant: '', devise: 'USD',
      methode_paiement: 'especes', reference_transaction: '', notes: ''
    });
  };

  if (!showPaiementModal) return null;

  return (
    <ModalWrapper
      isOpen={showPaiementModal}
      onClose={handleClose}
      title="Nouveau paiement"
      subtitle="Enregistrer un paiement"
      icon="💰"
      iconBg="bg-gradient-to-r from-green-500 to-emerald-500"
    >
      <form onSubmit={savePaiement} className="space-y-4">
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Facture *</label>
          <select
            value={paiementForm.facture_id}
            onChange={(e) => {
              const selectedFacture = factures.find(f => f.id === e.target.value);
              setPaiementForm({
                ...paiementForm,
                facture_id: e.target.value,
                facture_numero: selectedFacture?.numero || '',
                client_nom: selectedFacture?.client_nom || ''
              });
            }}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
            required
          >
            <option value="">Sélectionner une facture</option>
            {Array.isArray(factures) && factures.filter(f => f.statut !== 'payee').map((facture) => (
              <option key={facture.id} value={facture.id}>
                {facture.numero} - {facture.client_nom} (${facture.montant_total_usd || facture.total_usd})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Montant USD *</label>
            <input
              type="number"
              step="0.01"
              value={paiementForm.montant}
              onChange={(e) => setPaiementForm({...paiementForm, montant: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Mode de paiement</label>
            <select
              value={paiementForm.methode_paiement}
              onChange={(e) => setPaiementForm({...paiementForm, methode_paiement: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
            >
              <option value="especes">Espèces</option>
              <option value="carte">Carte bancaire</option>
              <option value="virement">Virement</option>
              <option value="mobile_money">Mobile Money</option>
              <option value="cheque">Chèque</option>
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Référence</label>
          <input
            type="text"
            value={paiementForm.reference_transaction}
            onChange={(e) => setPaiementForm({...paiementForm, reference_transaction: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
            placeholder="N° de transaction, chèque..."
          />
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Notes</label>
          <textarea
            value={paiementForm.notes}
            onChange={(e) => setPaiementForm({...paiementForm, notes: e.target.value})}
            rows={2}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
          />
        </div>

        <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-gray-700">
          <button type="button" onClick={handleClose} className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">Annuler</button>
          <button type="submit" className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600">💾 Enregistrer</button>
        </div>
      </form>
    </ModalWrapper>
  );
};

export default PaiementModal;
