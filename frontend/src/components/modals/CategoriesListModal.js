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
 if (!isOpen) return null;
 return (
 <ModalWrapper
 isOpen={isOpen}
 onClose={onClose}
 title="Gérer les catégories"
 subtitle="Ajouter ou supprimer des catégories"
 icon=""
 iconBg=" bg-slate-500 "
 >
 <div className="space-y-4">
 {/* Formulaire d'ajout */}
 <div className="flex space-x-2">
 <input
 type="text"
 value={newCategory}
 onChange={(e) => setNewCategory(e.target.value)}
 placeholder="Nouvelle catégorie..."
 className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-slate-900 focus:border-slate-900 "
 />
 <button
 onClick={onAddCategory}
 disabled={!(newCategory || "").trim()}
 className="px-4 py-2 bg-slate-500 text-white rounded-lg hover:bg-slate-900 disabled:opacity-50 disabled:cursor-not-allowed"
 >
 + Ajouter
 </button>
 </div>

 {/* Liste des catégories */}
 <div className="max-h-64 overflow-y-auto space-y-2">
 {Array.isArray(categories) && categories.length > 0 ? (
 categories.map((cat) => (
 <div key={cat.id || cat.nom} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
 <span className="text-gray-900 ">{cat.nom}</span>
 <button
 onClick={() => onDeleteCategory(cat.id || cat.nom)}
 className="text-red-500 hover:text-red-700 "
 >
 ️
 </button>
 </div>
 ))
 ) : (
 <p className="text-center text-gray-500 py-4">Aucune catégorie</p>
 )}
 </div>

 <div className="flex justify-end pt-4">
 <button onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 ">Fermer</button>
 </div>
 </div>
 </ModalWrapper>
 );
};

export default CategoriesListModal;
