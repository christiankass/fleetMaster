import React, { useEffect } from 'react';
import ModalWrapper from './ModalWrapper';
import { Calendar } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';

const RappelModal = ({ isOpen, onClose }) => {
 const { 
 rappelForm, 
 setRappelForm, 
 saveRappel, 
 editingRappel, 
 clients 
 } = useApp();

 // Formater la date pour l'input type="datetime-local" (YYYY-MM-DDThh:mm)
 const formatDateForInput = (dateString) => {
 if (!dateString) return '';
 const d = new Date(dateString);
 // Ajuster pour le fuseau horaire local
 d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
 return d.toISOString().slice(0, 16);
 };

 useEffect(() => {
 if (isOpen && !editingRappel && !rappelForm.date_prevue) {
 // Par défaut, mettre la date à demain même heure
 const demain = new Date();
 demain.setDate(demain.getDate() + 1);
 setRappelForm(prev => ({
 ...prev,
 date_prevue: formatDateForInput(demain)
 }));
 }
 }, [isOpen, editingRappel, setRappelForm, rappelForm.date_prevue]);

 const handleSubmit = async (e) => {
 e.preventDefault();
 // S'assurer que la date est bien formatée pour le backend (ISO string complet)
 const dateObj = new Date(rappelForm.date_prevue);
 setRappelForm(prev => ({
 ...prev,
 date_prevue: dateObj.toISOString()
 }));
 
 await saveRappel(e);
 };

 return (
 <ModalWrapper
 isOpen={isOpen}
 onClose={onClose}
 title={editingRappel ? "Modifier le rappel" : "Ajouter un rappel"}
 icon={<Calendar className="w-5 h-5 text-slate-700" />}
 maxWidth="max-w-md"
 >
 <form onSubmit={handleSubmit} className="space-y-4">
 <div>
 <label className="block text-sm font-medium text-slate-700 mb-1">
 Titre *
 </label>
 <input
 type="text"
 required
 value={rappelForm.titre}
 onChange={(e) => setRappelForm({ ...rappelForm, titre: e.target.value })}
 className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
 placeholder="Ex: Relance devis"
 />
 </div>

 <div>
 <label className="block text-sm font-medium text-slate-700 mb-1">
 Date et heure *
 </label>
 <input
 type="datetime-local"
 required
 value={rappelForm.date_prevue || ''}
 onChange={(e) => setRappelForm({ ...rappelForm, date_prevue: e.target.value })}
 className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
 />
 </div>

 <div>
 <label className="block text-sm font-medium text-slate-700 mb-1">
 Client associé (Optionnel)
 </label>
 <select
 value={rappelForm.client_id || ''}
 onChange={(e) => setRappelForm({ 
 ...rappelForm, 
 client_id: e.target.value,
 client_nom: e.target.options[e.target.selectedIndex].text !== '-- Aucun client --' ? e.target.options[e.target.selectedIndex].text : ''
 })}
 className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
 >
 <option value="">-- Aucun client --</option>
 {clients.filter(c => !c.archive || c.id === rappelForm.client_id).map(client => (
 <option key={client.id} value={client.id}>
 {client.nom} {client.prenom}
 </option>
 ))}
 </select>
 </div>

 <div>
 <label className="block text-sm font-medium text-slate-700 mb-1">
 Niveau d'urgence (Couleur)
 </label>
 <select
 value={rappelForm.couleur || 'jaune'}
 onChange={(e) => setRappelForm({ ...rappelForm, couleur: e.target.value })}
 className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500"
 >
 <option value="rouge">Urgence (Rouge)</option>
 <option value="jaune">En attente (Jaune)</option>
 <option value="vert">Validation (Vert)</option>
 </select>
 </div>

 <div>
 <label className="block text-sm font-medium text-slate-700 mb-1">
 Description (Optionnelle)
 </label>
 <textarea
 value={rappelForm.description || ''}
 onChange={(e) => setRappelForm({ ...rappelForm, description: e.target.value })}
 rows="3"
 className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-500 resize-none"
 placeholder="Notes supplémentaires..."
 ></textarea>
 </div>

 <div className="flex justify-end gap-3 pt-4 mt-6 border-t border-slate-100">
 <button
 type="button"
 onClick={onClose}
 className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
 >
 Annuler
 </button>
 <button
 type="submit"
 className="px-4 py-2 text-sm font-medium text-white bg-slate-800 rounded-lg hover:bg-slate-700"
 >
 {editingRappel ? 'Mettre à jour' : 'Enregistrer'}
 </button>
 </div>
 </form>
 </ModalWrapper>
 );
};

export default RappelModal;
