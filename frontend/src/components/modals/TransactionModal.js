import React from 'react';
import ModalWrapper from './ModalWrapper';
import { useApp } from '../../contexts/AppContext';
import { Wallet } from 'lucide-react';

const TransactionModal = ({ isOpen, onClose }) => {
  const { 
    transactionForm, 
    setTransactionForm, 
    saveTransaction, 
    editingTransaction 
  } = useApp();

  const handleSubmit = async (e) => {
    e.preventDefault();
    await saveTransaction(e);
  };

  const isEntree = transactionForm.type === 'entree';

  const defaultEntreeCategories = ["Vente", "Apport", "Remboursement", "Autre Entrée"];
  const defaultSortieCategories = ["Carburant", "Entretien/Réparation", "Salaires", "Loyer", "Abonnements", "Frais divers", "Autre Dépense"];
  const categories = isEntree ? defaultEntreeCategories : defaultSortieCategories;

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      title={editingTransaction ? `Modifier ${isEntree ? 'l\'entrée' : 'la dépense'}` : `Nouvelle ${isEntree ? 'Entrée' : 'Dépense'}`}
      icon={<Wallet className="w-5 h-5 text-slate-700" />}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Toggle Type (Disabled in edit mode usually, but we leave it for flexibility) */}
        {!editingTransaction && (
          <div className="flex p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setTransactionForm({ ...transactionForm, type: 'entree', categorie: 'Vente' })}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${isEntree ? 'bg-white shadow-sm text-emerald-700' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Entrée (+)
            </button>
            <button
              type="button"
              onClick={() => setTransactionForm({ ...transactionForm, type: 'sortie', categorie: 'Carburant' })}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${!isEntree ? 'bg-white shadow-sm text-red-700' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Dépense (-)
            </button>
          </div>
        )}

        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Montant ({(transactionForm.devise || 'USD') === 'FC' ? 'FC' : '$'}) *
            </label>
            <input
              type="number"
              required
              min="0"
              step="0.01"
              value={transactionForm.montant}
              onChange={(e) => setTransactionForm({ ...transactionForm, montant: e.target.value })}
              className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 ${isEntree ? 'border-emerald-200 focus:ring-emerald-500 text-emerald-700' : 'border-red-200 focus:ring-red-500 text-red-700'} font-bold text-lg`}
              placeholder={(transactionForm.devise || 'USD') === 'FC' ? 'Ex: 50000' : 'Ex: 25'}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Devise</label>
            <select
              value={transactionForm.devise || 'USD'}
              onChange={(e) => setTransactionForm({ ...transactionForm, devise: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500 font-bold text-lg"
            >
              <option value="USD">USD</option>
              <option value="FC">FC</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Date et heure *
          </label>
          <input
            type="datetime-local"
            required
            value={transactionForm.date || ''}
            onChange={(e) => setTransactionForm({ ...transactionForm, date: e.target.value })}
            className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Catégorie *
          </label>
          <select
            required
            value={transactionForm.categorie}
            onChange={(e) => setTransactionForm({ ...transactionForm, categorie: e.target.value })}
            className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
          >
            {categories.map((cat, index) => (
              <option key={index} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Moyen de paiement
          </label>
          <select
            value={transactionForm.moyen_paiement}
            onChange={(e) => setTransactionForm({ ...transactionForm, moyen_paiement: e.target.value })}
            className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
          >
            <option value="especes">Espèces</option>
            <option value="virement">Virement bancaire</option>
            <option value="carte">Carte bancaire</option>
            <option value="cheque">Chèque</option>
            <option value="mobile_money">Mobile Money</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Description / Motif
          </label>
          <textarea
            value={transactionForm.description || ''}
            onChange={(e) => setTransactionForm({ ...transactionForm, description: e.target.value })}
            rows="2"
            className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500 resize-none"
            placeholder="Ex: Achat fournitures bureau..."
          />
        </div>

        <div className="flex justify-end pt-4 space-x-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            Annuler
          </button>
          <button
            type="submit"
            className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors ${isEntree ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-red-600 hover:bg-red-700'}`}
          >
            {editingTransaction ? 'Enregistrer' : 'Valider'}
          </button>
        </div>
      </form>
    </ModalWrapper>
  );
};

export default TransactionModal;
