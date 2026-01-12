import React from 'react';
import ModalWrapper from './ModalWrapper';
import { useApp } from '../../contexts/AppContext';

const EquipementModal = () => {
  const {
    showEquipementModal,
    setShowEquipementModal,
    equipementForm,
    setEquipementForm,
    editingEquipement,
    setEditingEquipement,
    saveEquipement
  } = useApp();

  const handleClose = () => {
    setShowEquipementModal(false);
    setEditingEquipement(null);
    setEquipementForm({
      nom: '', description: '', type_equipement: '', marque: '', modele: '', numero_serie: '',
      puissance: '', capacite: '', tension: '', annee_fabrication: '', date_installation: '',
      localisation: '', etat: 'neuf', fournisseur: '', prix_achat_usd: '', garantie_mois: '', notes: ''
    });
  };

  if (!showEquipementModal) return null;

  return (
    <ModalWrapper
      isOpen={showEquipementModal}
      onClose={handleClose}
      title={editingEquipement ? 'Modifier l\'équipement' : 'Nouvel équipement'}
      subtitle="Informations de l'équipement"
      icon="📦"
      iconBg="bg-gradient-to-r from-blue-500 to-indigo-500"
      maxWidth="max-w-3xl"
    >
      <form onSubmit={saveEquipement} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Nom *</label>
            <input type="text" value={equipementForm.nom} onChange={(e) => setEquipementForm({...equipementForm, nom: e.target.value})} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white" required />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">N° Série</label>
            <input type="text" value={equipementForm.numero_serie} onChange={(e) => setEquipementForm({...equipementForm, numero_serie: e.target.value})} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Marque</label>
            <input type="text" value={equipementForm.marque} onChange={(e) => setEquipementForm({...equipementForm, marque: e.target.value})} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white" />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Modèle</label>
            <input type="text" value={equipementForm.modele} onChange={(e) => setEquipementForm({...equipementForm, modele: e.target.value})} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Type</label>
            <input type="text" value={equipementForm.type_equipement} onChange={(e) => setEquipementForm({...equipementForm, type_equipement: e.target.value})} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white" />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Localisation</label>
            <input type="text" value={equipementForm.localisation} onChange={(e) => setEquipementForm({...equipementForm, localisation: e.target.value})} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white" />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">État</label>
            <select value={equipementForm.etat} onChange={(e) => setEquipementForm({...equipementForm, etat: e.target.value})} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white">
              <option value="neuf">Neuf</option>
              <option value="bon">Bon</option>
              <option value="use">Usé</option>
              <option value="defectueux">Défectueux</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Prix achat (USD)</label>
            <input type="number" step="0.01" value={equipementForm.prix_achat_usd} onChange={(e) => setEquipementForm({...equipementForm, prix_achat_usd: e.target.value})} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white" />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Garantie (mois)</label>
            <input type="number" value={equipementForm.garantie_mois} onChange={(e) => setEquipementForm({...equipementForm, garantie_mois: parseInt(e.target.value) || 0})} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white" />
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Notes</label>
          <textarea value={equipementForm.notes} onChange={(e) => setEquipementForm({...equipementForm, notes: e.target.value})} rows={2} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white" />
        </div>

        <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-gray-700">
          <button type="button" onClick={handleClose} className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">Annuler</button>
          <button type="submit" className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600">💾 {editingEquipement ? 'Mettre à jour' : 'Enregistrer'}</button>
        </div>
      </form>
    </ModalWrapper>
  );
};

export default EquipementModal;
