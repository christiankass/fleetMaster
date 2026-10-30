import React from 'react';
import ModalWrapper from './ModalWrapper';
import { useApp } from '../../contexts/AppContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { Trash2, Files, ListPlus } from 'lucide-react';

const ProformaModal = () => {
 const { t } = useLanguage();
 const {
 showProformaModal,
 setShowProformaModal,
 proformaForm,
 setProformaForm,
 clients,
 services,
 saveProforma
 } = useApp();

 const handleClose = () => {
 setShowProformaModal(false);
 setProformaForm({ 
 client_id: '', items: [{ service_id: '', quantite: 1, prix_unitaire: '', description: '' }], 
 devise: 'USD', notes: '', validite_jours: 30 
 });
 };

 const addItem = () => {
 setProformaForm({
 ...proformaForm,
 items: [...proformaForm.items, { service_id: '', quantite: 1, prix_unitaire: '', description: '' }]
 });
 };

 const removeItem = (index) => {
 const newItems = proformaForm.items.filter((_, i) => i !== index);
 setProformaForm({ ...proformaForm, items: newItems });
 };

 const updateItem = (index, field, value) => {
 const newItems = [...proformaForm.items];
 newItems[index] = { ...newItems[index], [field]: value };
 
 if (field === 'service_id' && value) {
 const service = services.find(s => s.id === value);
 if (service) {
 newItems[index].prix_unitaire = proformaForm.devise === 'USD' ? service.prix_usd : service.prix_fc;
 newItems[index].description = service.nom;
 }
 }
 
 setProformaForm({ ...proformaForm, items: newItems });
 };

 if (!showProformaModal) return null;

 return (
 <ModalWrapper
 isOpen={showProformaModal}
 onClose={handleClose}
 title="Nouveau proforma"
 subtitle="Créez un proforma pour un client"
 icon={<Files size={20} aria-hidden="true" />}
 iconBg=" bg-slate-500 "
 maxWidth="max-w-4xl"
 >
 <form onSubmit={saveProforma} className="space-y-4">
 <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Client *</label>
 <select
 value={proformaForm.client_id}
 onChange={(e) => setProformaForm({...proformaForm, client_id: e.target.value})}
 className="w-full px-3 py-2 border border-gray-300 rounded-lg "
 required
 >
 <option value="">Sélectionner</option>
 {Array.isArray(clients) && clients.filter(c => !c.archive || c.id === proformaForm.client_id).map(client => (
 <option key={client.id} value={client.id}>{client.prenom} {client.nom}</option>
 ))}
 </select>
 </div>
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Devise</label>
 <select
 value={proformaForm.devise}
 onChange={(e) => {
 const devise = e.target.value;
 // Reprendre le prix de chaque service dans la nouvelle devise
 setProformaForm({
 ...proformaForm,
 devise,
 items: proformaForm.items.map(item => {
 const service = (services || []).find(s => s.id === item.service_id);
 return service ? { ...item, prix_unitaire: devise === 'USD' ? service.prix_usd : service.prix_fc } : item;
 })
 });
 }}
 className="w-full px-3 py-2 border border-gray-300 rounded-lg "
 >
 <option value="USD">USD</option>
 <option value="FC">FC</option>
 </select>
 </div>
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Validité (jours)</label>
 <input
 type="number"
 value={proformaForm.validite_jours}
 onChange={(e) => setProformaForm({...proformaForm, validite_jours: parseInt(e.target.value) || 30})}
 className="w-full px-3 py-2 border border-gray-300 rounded-lg "
 />
 </div>
 </div>

 {/* Items */}
 <div className="space-y-4">
 <div className="flex justify-between items-center">
 <h3 className="text-lg font-medium text-gray-900 ">Services</h3>
 <button type="button" onClick={addItem} className="px-3 py-1 bg-slate-500 text-white rounded-lg hover:bg-slate-900 text-sm inline-flex items-center gap-1"><ListPlus size={14} aria-hidden="true" /> Ajouter</button>
 </div>

 {proformaForm.items.map((item, index) => (
 <div key={index} className="p-4 bg-gray-50 rounded-lg">
 <div className="flex justify-between items-center mb-3">
 <span className="font-medium text-gray-900 ">Ligne {index + 1}</span>
 {proformaForm.items.length > 1 && (
 <button title="Supprimer" aria-label="Supprimer" type="button" onClick={() => removeItem(index)} className="text-red-500 hover:text-red-700"><Trash2 size={16} aria-hidden="true" /></button>
 )}
 </div>
 <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
 <select value={item.service_id} onChange={(e) => updateItem(index, 'service_id', e.target.value)} className="px-3 py-2 border border-gray-300 rounded-lg ">
 <option value="">Service</option>
 {Array.isArray(services) && services.map(s => (<option key={s.id} value={s.id}>{s.nom}</option>))}
 </select>
 <input type="number" placeholder="Qté" value={item.quantite} onChange={(e) => updateItem(index, 'quantite', parseInt(e.target.value) || 1)} min="1" className="px-3 py-2 border border-gray-300 rounded-lg " />
 <input type="number" placeholder="Prix" value={item.prix_unitaire} onChange={(e) => updateItem(index, 'prix_unitaire', e.target.value)} step="0.01" className="px-3 py-2 border border-gray-300 rounded-lg " />
 <input type="text" placeholder="Description" value={item.description} onChange={(e) => updateItem(index, 'description', e.target.value)} className="px-3 py-2 border border-gray-300 rounded-lg " />
 </div>
 </div>
 ))}
 </div>

 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Notes</label>
 <textarea value={proformaForm.notes} onChange={(e) => setProformaForm({...proformaForm, notes: e.target.value})} rows={2} className="w-full px-3 py-2 border border-gray-300 rounded-lg " />
 </div>

 <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 ">
 <button type="button" onClick={handleClose} className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 ">{t('btn.cancel')}</button>
 <button type="submit" className="px-4 py-2 bg-slate-500 text-white rounded-lg hover:bg-slate-900"> {t('btn.save')}</button>
 </div>
 </form>
 </ModalWrapper>
 );
};

export default ProformaModal;
