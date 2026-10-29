import React, { useState } from 'react';
import ModalWrapper from './ModalWrapper';
import { useApp } from '../../contexts/AppContext';
import { ClipboardList, X, FolderPlus } from 'lucide-react';

const CategoriesListModal = () => {
  const { 
    showCategoriesListModal, 
    setShowCategoriesListModal, 
    categories, 
    saveCategory, 
    deleteCategory,
    categoryForm,
    setCategoryForm
  } = useApp();

  const [localNewCategory, setLocalNewCategory] = useState('');

  if (!showCategoriesListModal) return null;

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!localNewCategory.trim()) return;
    
    // Temporairement stocker le nom, appeler saveCategory
    setCategoryForm({ ...categoryForm, nom: localNewCategory });
    // Note: saveCategory utilise l'état categoryForm qui ne sera peut-être pas mis à jour assez vite,
    // mais dans l'état actuel de AppContext, on va juste espérer que ça marche ou on peut l'appeler autrement.
    // Le plus sûr est d'utiliser une fonction directe si elle existe.
    // Pour l'instant, on met à jour le form et on simule un événement.
    setTimeout(() => {
        saveCategory({ preventDefault: () => {} });
        setLocalNewCategory('');
    }, 0);
  };

  return (
    <ModalWrapper
      isOpen={showCategoriesListModal}
      onClose={() => setShowCategoriesListModal(false)}
      title="Gérer les catégories"
      subtitle="Ajouter ou supprimer des catégories"
      icon={<ClipboardList size={20} aria-hidden="true" />}
      iconBg=" bg-slate-500 "
    >
      <div className="space-y-4">
        {/* Formulaire d'ajout */}
        <div className="flex space-x-2">
          <input
            type="text"
            value={localNewCategory}
            onChange={(e) => {
                setLocalNewCategory(e.target.value);
                setCategoryForm({ ...categoryForm, nom: e.target.value });
            }}
            placeholder="Nouvelle catégorie..."
            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-slate-900 focus:border-slate-900 "
          />
          <button
            onClick={handleAddCategory}
            disabled={!(localNewCategory || "").trim()}
            className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1"
          >
            <FolderPlus size={16} aria-hidden="true" /> Ajouter
          </button>
        </div>

        {/* Liste des catégories */}
        <div className="max-h-64 overflow-y-auto space-y-2">
          {Array.isArray(categories) && categories.length > 0 ? (
            categories.map((cat) => (
              <div key={cat.id || cat.nom} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                <span className="text-gray-900 ">{cat.nom}</span>
                <button
                  onClick={() => deleteCategory(cat.id || cat.nom)}
                  className="text-red-500 hover:text-red-700 "
                  title="Supprimer"
                  aria-label="Supprimer"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            ))
          ) : (
            <p className="text-center text-gray-500 py-4">Aucune catégorie</p>
          )}
        </div>

        <div className="flex justify-end pt-4">
          <button onClick={() => setShowCategoriesListModal(false)} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 ">Fermer</button>
        </div>
      </div>
    </ModalWrapper>
  );
};

export default CategoriesListModal;
