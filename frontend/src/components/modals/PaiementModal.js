import React from 'react';
import ModalWrapper from './ModalWrapper';

const PaiementModal = ({
  isOpen,
  onClose,
  paiementForm,
  setPaiementForm,
  factures,
  t,
  onSubmit
}) => {
  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      title="Nouveau paiement"
      subtitle="Enregistrer un paiement"
      icon="💰"
      iconBg="bg-gradient-to-r from-green-500 to-emerald-500"
    >
      <form onSubmit={onSubmit} className="space-y-4">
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
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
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
              value={paiementForm.montant_usd}
              onChange={(e) => setPaiementForm({...paiementForm, montant_usd: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Montant FC</label>
            <input
              type="number"
              value={paiementForm.montant_fc}
              onChange={(e) => setPaiementForm({...paiementForm, montant_fc: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Mode de paiement</label>
            <select
              value={paiementForm.mode_paiement}
              onChange={(e) => setPaiementForm({...paiementForm, mode_paiement: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
            >
              <option value="especes">Espèces</option>
              <option value="carte">Carte bancaire</option>
              <option value="virement">Virement</option>
              <option value="mobile_money">Mobile Money</option>
              <option value="cheque">Chèque</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Date</label>
            <input
              type="date"
              value={paiementForm.date_paiement}
              onChange={(e) => setPaiementForm({...paiementForm, date_paiement: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Référence</label>
          <input
            type="text"
            value={paiementForm.reference}
            onChange={(e) => setPaiementForm({...paiementForm, reference: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
            placeholder="N° de transaction, chèque..."
          />
        </div>

        <div className="flex justify-end space-x-3 pt-4">
          <button type="button" onClick={onClose} className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">Annuler</button>
          <button type="submit" className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600">💾 Enregistrer</button>
        </div>
      </form>
    </ModalWrapper>
  );
};

export default PaiementModal;
