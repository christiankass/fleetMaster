import React from 'react';
import ModalWrapper from './ModalWrapper';

const ServiceModal = ({
  isOpen,
  onClose,
  serviceForm,
  setServiceForm,
  editingService,
  categories,
  t,
  onSubmit
}) => {
  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      title={editingService ? 'Modifier le service' : 'Nouveau service'}
      subtitle="Informations du service"
      icon="⚙️"
      iconBg="bg-gradient-to-r from-green-500 to-blue-500"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Nom du service *</label>
          <input
            type="text"
            value={serviceForm.nom}
            onChange={(e) => setServiceForm({...serviceForm, nom: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
            required
          />
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Catégorie</label>
          <select
            value={serviceForm.categorie}
            onChange={(e) => setServiceForm({...serviceForm, categorie: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
          >
            <option value="">Sélectionner une catégorie</option>
            {Array.isArray(categories) && categories.map((cat) => (
              <option key={cat.id || cat.nom} value={cat.nom}>{cat.nom}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Prix USD *</label>
            <input
              type="number"
              step="0.01"
              value={serviceForm.prix_usd}
              onChange={(e) => setServiceForm({...serviceForm, prix_usd: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Prix FC</label>
            <input
              type="number"
              value={serviceForm.prix_fc}
              onChange={(e) => setServiceForm({...serviceForm, prix_fc: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Description</label>
          <textarea
            value={serviceForm.description}
            onChange={(e) => setServiceForm({...serviceForm, description: e.target.value})}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
          />
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Durée estimée (heures)</label>
          <input
            type="number"
            value={serviceForm.duree_estimee}
            onChange={(e) => setServiceForm({...serviceForm, duree_estimee: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
          />
        </div>

        <div className="flex justify-end space-x-3 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            Annuler
          </button>
          <button
            type="submit"
            className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600"
          >
            {editingService ? '💾 Mettre à jour' : '💾 Enregistrer'}
          </button>
        </div>
      </form>
    </ModalWrapper>
  );
};

export default ServiceModal;
