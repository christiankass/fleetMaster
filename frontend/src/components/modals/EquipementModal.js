import React from 'react';
import ModalWrapper from './ModalWrapper';
import { useApp } from '../../contexts/AppContext';
import { Package } from 'lucide-react';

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
 localisation: '', etat: 'neuf', fournisseur: '', prix_achat_usd: '', garantie_mois: '', notes: '', quantite_stock: 1
 });
 };

 if (!showEquipementModal) return null;

 return (
 <ModalWrapper
 isOpen={showEquipementModal}
 onClose={handleClose}
 title={editingEquipement ? 'Modifier l\'équipement' : 'Nouvel équipement'}
 subtitle="Informations de l'équipement"
 icon={<Package size={20} aria-hidden="true" />}
 iconBg=" bg-slate-500 "
 maxWidth="max-w-3xl"
 >
 <form onSubmit={saveEquipement} className="space-y-4">
 <div className="grid grid-cols-2 gap-4">
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Nom *</label>
 <input type="text" value={equipementForm.nom} onChange={(e) => setEquipementForm({...equipementForm, nom: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-lg " required />
 </div>
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">N° Série</label>
 <input type="text" value={equipementForm.numero_serie} onChange={(e) => setEquipementForm({...equipementForm, numero_serie: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-lg " />
 </div>
 </div>

 <div className="grid grid-cols-2 gap-4">
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Marque</label>
 <input type="text" value={equipementForm.marque} onChange={(e) => setEquipementForm({...equipementForm, marque: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-lg " />
 </div>
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Modèle</label>
 <input type="text" value={equipementForm.modele} onChange={(e) => setEquipementForm({...equipementForm, modele: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-lg " />
 </div>
 </div>

 <div className="grid grid-cols-3 gap-4">
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Type</label>
 <input type="text" value={equipementForm.type_equipement} onChange={(e) => setEquipementForm({...equipementForm, type_equipement: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-lg " />
 </div>
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Localisation</label>
 <input type="text" value={equipementForm.localisation} onChange={(e) => setEquipementForm({...equipementForm, localisation: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-lg " />
 </div>
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">État</label>
 <select value={equipementForm.etat} onChange={(e) => setEquipementForm({...equipementForm, etat: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-lg ">
 <option value="neuf">Neuf</option>
 <option value="bon">Bon</option>
 <option value="use">Usé</option>
 <option value="defectueux">Défectueux</option>
 </select>
 </div>
 </div>

 <div className="grid grid-cols-2 gap-4">
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">{editingEquipement ? 'Quantité en stock' : 'Stock initial *'}</label>
 <input type="number" min="0" required value={equipementForm.quantite_stock ?? 0} disabled={!!editingEquipement}
 onChange={(e) => setEquipementForm({...equipementForm, quantite_stock: e.target.value})}
 className="w-full px-3 py-2 border border-gray-300 rounded-lg disabled:bg-gray-100 disabled:text-gray-500" />
 {editingEquipement && <p className="text-xs text-gray-500">Pour ajouter du stock, utilisez le bouton « Approvisionner ».</p>}
 </div>
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Fournisseur</label>
 <input type="text" value={equipementForm.fournisseur || ''} onChange={(e) => setEquipementForm({...equipementForm, fournisseur: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-lg " />
 </div>
 </div>

 <div className="grid grid-cols-2 gap-4">
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Prix achat unitaire (USD)</label>
 <input type="number" step="0.01" value={equipementForm.prix_achat_usd} onChange={(e) => setEquipementForm({...equipementForm, prix_achat_usd: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-lg " />
 </div>
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Garantie (mois)</label>
 <input type="number" value={equipementForm.garantie_mois} onChange={(e) => setEquipementForm({...equipementForm, garantie_mois: parseInt(e.target.value) || 0})} className="w-full px-3 py-2 border border-gray-300 rounded-lg " />
 </div>
 </div>

 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Notes</label>
 <textarea value={equipementForm.notes} onChange={(e) => setEquipementForm({...equipementForm, notes: e.target.value})} rows={2} className="w-full px-3 py-2 border border-gray-300 rounded-lg " />
 </div>

 <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 ">
 <button type="button" onClick={handleClose} className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 ">Annuler</button>
 <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"> {editingEquipement ? 'Mettre à jour' : 'Enregistrer'}</button>
 </div>
 </form>
 </ModalWrapper>
 );
};

export default EquipementModal;
