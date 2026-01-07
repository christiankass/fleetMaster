import React from 'react';
import ModalWrapper from './ModalWrapper';

const EquipementModal = ({
  isOpen,
  onClose,
  equipementForm,
  setEquipementForm,
  editingEquipement,
  onSubmit
}) => {
  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      title={editingEquipement ? 'Modifier l\'équipement' : 'Nouvel équipement'}
      subtitle="Informations de l'équipement"
      icon="📦"
      iconBg="bg-gradient-to-r from-blue-500 to-cyan-500"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Nom *</label>
            <input
              type="text"
              value={equipementForm.nom}
              onChange={(e) => setEquipementForm({...equipementForm, nom: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Numéro de série</label>
            <input
              type="text"
              value={equipementForm.numero_serie}
              onChange={(e) => setEquipementForm({...equipementForm, numero_serie: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Marque</label>
            <input
              type="text"
              value={equipementForm.marque}
              onChange={(e) => setEquipementForm({...equipementForm, marque: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Modèle</label>
            <input
              type="text"
              value={equipementForm.modele}
              onChange={(e) => setEquipementForm({...equipementForm, modele: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Date d'acquisition</label>
            <input
              type="date"
              value={equipementForm.date_acquisition}
              onChange={(e) => setEquipementForm({...equipementForm, date_acquisition: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">État</label>
            <select
              value={equipementForm.etat}
              onChange={(e) => setEquipementForm({...equipementForm, etat: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
            >
              <option value="neuf">Neuf</option>
              <option value="bon">Bon</option>
              <option value="use">Usé</option>
              <option value="defectueux">Défectueux</option>
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Localisation</label>
          <input
            type="text"
            value={equipementForm.localisation}
            onChange={(e) => setEquipementForm({...equipementForm, localisation: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
          />
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Description</label>
          <textarea
            value={equipementForm.description}
            onChange={(e) => setEquipementForm({...equipementForm, description: e.target.value})}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
          />
        </div>

        <div className="flex justify-end space-x-3 pt-4">
          <button type="button" onClick={onClose} className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">Annuler</button>
          <button type="submit" className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600">{editingEquipement ? '💾 Mettre à jour' : '💾 Enregistrer'}</button>
        </div>
      </form>
    </ModalWrapper>
  );
};

export default EquipementModal;
