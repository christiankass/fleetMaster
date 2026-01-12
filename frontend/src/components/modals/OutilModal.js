import React from 'react';
import ModalWrapper from './ModalWrapper';
import { useApp } from '../../contexts/AppContext';

const OutilModal = () => {
  const {
    showOutilModal,
    setShowOutilModal,
    outilForm,
    setOutilForm,
    editingOutil,
    setEditingOutil,
    saveOutil
  } = useApp();

  const handleClose = () => {
    setShowOutilModal(false);
    setEditingOutil(null);
    setOutilForm({
      nom: '', description: '', reference: '', quantite_stock: 0, prix_unitaire_usd: '',
      fournisseur: '', date_achat: '', etat: 'neuf', localisation: '', numero_serie: ''
    });
  };

  if (!showOutilModal) return null;

  return (
    <ModalWrapper
      isOpen={showOutilModal}
      onClose={handleClose}
      title={editingOutil ? 'Modifier l\'outil' : 'Nouvel outil'}
      subtitle="Informations de l'outil"
      icon="🔧"
      iconBg="bg-gradient-to-r from-orange-500 to-red-500"
    >
      <form onSubmit={saveOutil} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Nom *</label>
            <input
              type="text"
              value={outilForm.nom}
              onChange={(e) => setOutilForm({...outilForm, nom: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Référence</label>
            <input
              type="text"
              value={outilForm.reference}
              onChange={(e) => setOutilForm({...outilForm, reference: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Quantité en stock</label>
            <input
              type="number"
              value={outilForm.quantite_stock}
              onChange={(e) => setOutilForm({...outilForm, quantite_stock: parseInt(e.target.value) || 0})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Prix unitaire (USD)</label>
            <input
              type="number"
              step="0.01"
              value={outilForm.prix_unitaire_usd}
              onChange={(e) => setOutilForm({...outilForm, prix_unitaire_usd: parseFloat(e.target.value) || 0})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">État</label>
          <select
            value={outilForm.etat}
            onChange={(e) => setOutilForm({...outilForm, etat: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
          >
            <option value="neuf">Neuf</option>
            <option value="bon">Bon</option>
            <option value="use">Usé</option>
            <option value="defectueux">Défectueux</option>
          </select>
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Description</label>
          <textarea
            value={outilForm.description}
            onChange={(e) => setOutilForm({...outilForm, description: e.target.value})}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
          />
        </div>

        <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-gray-700">
          <button type="button" onClick={handleClose} className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">Annuler</button>
          <button type="submit" className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600">💾 {editingOutil ? 'Mettre à jour' : 'Enregistrer'}</button>
        </div>
      </form>
    </ModalWrapper>
  );
};

export default OutilModal;
