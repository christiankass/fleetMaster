import React from 'react';
import ModalWrapper from './ModalWrapper';

const CategoriesListModal = ({
  isOpen,
  onClose,
  categories,
  newCategory,
  setNewCategory,
  onAddCategory,
  onDeleteCategory
}) => {
  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      title="Gérer les catégories"
      subtitle="Ajouter ou supprimer des catégories"
      icon="📋"
      iconBg="bg-gradient-to-r from-purple-500 to-pink-500"
    >
      <div className="space-y-4">
        {/* Formulaire d'ajout */}
        <div className="flex space-x-2">
          <input
            type="text"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder="Nouvelle catégorie..."
            className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-700 dark:text-white"
          />
          <button
            onClick={onAddCategory}
            disabled={!newCategory.trim()}
            className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            + Ajouter
          </button>
        </div>

        {/* Liste des catégories */}
        <div className="max-h-64 overflow-y-auto space-y-2">
          {Array.isArray(categories) && categories.length > 0 ? (
            categories.map((cat) => (
              <div key={cat.id || cat.nom} className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <span className="text-gray-900 dark:text-white">{cat.nom}</span>
                <button
                  onClick={() => onDeleteCategory(cat.id || cat.nom)}
                  className="text-red-500 hover:text-red-700 dark:hover:text-red-400"
                >
                  🗑️
                </button>
              </div>
            ))
          ) : (
            <p className="text-center text-gray-500 dark:text-gray-400 py-4">Aucune catégorie</p>
          )}
        </div>

        <div className="flex justify-end pt-4">
          <button onClick={onClose} className="px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-500">Fermer</button>
        </div>
      </div>
    </ModalWrapper>
  );
};

export default CategoriesListModal;
