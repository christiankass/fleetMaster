import React from 'react';
import ModalWrapper from './ModalWrapper';
import { useApp } from '../../contexts/AppContext';
import { Wrench } from 'lucide-react';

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
 icon={<Wrench size={20} aria-hidden="true" />}
 iconBg=" bg-slate-500 "
 >
 <form onSubmit={saveOutil} className="space-y-4">
 <div className="grid grid-cols-2 gap-4">
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Nom *</label>
 <input
 type="text"
 value={outilForm.nom}
 onChange={(e) => setOutilForm({...outilForm, nom: e.target.value})}
 className="w-full px-3 py-2 border border-gray-300 rounded-lg "
 required
 />
 </div>
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Référence</label>
 <input
 type="text"
 value={outilForm.reference}
 onChange={(e) => setOutilForm({...outilForm, reference: e.target.value})}
 className="w-full px-3 py-2 border border-gray-300 rounded-lg "
 />
 </div>
 </div>

 <div className="grid grid-cols-2 gap-4">
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">{editingOutil ? 'Quantité en stock' : 'Stock initial'}</label>
 <input
 type="number"
 min="0"
 value={outilForm.quantite_stock}
 disabled={!!editingOutil}
 onChange={(e) => setOutilForm({...outilForm, quantite_stock: parseInt(e.target.value) || 0})}
 className="w-full px-3 py-2 border border-gray-300 rounded-lg disabled:bg-gray-100 disabled:text-gray-500"
 />
 {editingOutil && <p className="text-xs text-gray-500">Pour ajouter du stock, utilisez le bouton « Approvisionner ».</p>}
 </div>
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Prix unitaire (USD)</label>
 <input
 type="number"
 step="0.01"
 value={outilForm.prix_unitaire_usd}
 onChange={(e) => setOutilForm({...outilForm, prix_unitaire_usd: parseFloat(e.target.value) || 0})}
 className="w-full px-3 py-2 border border-gray-300 rounded-lg "
 />
 </div>
 </div>

 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">État</label>
 <select
 value={outilForm.etat}
 onChange={(e) => setOutilForm({...outilForm, etat: e.target.value})}
 className="w-full px-3 py-2 border border-gray-300 rounded-lg "
 >
 <option value="neuf">Neuf</option>
 <option value="bon">Bon</option>
 <option value="use">Usé</option>
 <option value="defectueux">Défectueux</option>
 </select>
 </div>

 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Description</label>
 <textarea
 value={outilForm.description}
 onChange={(e) => setOutilForm({...outilForm, description: e.target.value})}
 rows={3}
 className="w-full px-3 py-2 border border-gray-300 rounded-lg "
 />
 </div>

 <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 ">
 <button type="button" onClick={handleClose} className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 ">Annuler</button>
 <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"> {editingOutil ? 'Mettre à jour' : 'Enregistrer'}</button>
 </div>
 </form>
 </ModalWrapper>
 );
};

export default OutilModal;
