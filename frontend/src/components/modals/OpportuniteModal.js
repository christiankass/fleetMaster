import React from 'react';
import ModalWrapper from './ModalWrapper';
import { useApp } from '../../contexts/AppContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { CircleDollarSign } from 'lucide-react';

const FORMULAIRE_VIDE = {
 titre: '', description: '', client_id: '', valeur_estimee_usd: '', devise: 'USD',
 probabilite: 50, etape: 'prospect', priorite: 'moyenne', notes: ''
};

const OpportuniteModal = () => {
 const { t } = useLanguage();
 const {
 showOpportuniteModal,
 setShowOpportuniteModal,
 opportuniteForm,
 setOpportuniteForm,
 editingOpportunite,
 setEditingOpportunite,
 clients,
 saveOpportunite
 } = useApp();

 const handleClose = () => {
 setShowOpportuniteModal(false);
 setEditingOpportunite(null);
 setOpportuniteForm(FORMULAIRE_VIDE);
 };

 if (!showOpportuniteModal) return null;

 const inputClass = "w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-slate-900 ";

 return (
 <ModalWrapper
 isOpen={showOpportuniteModal}
 onClose={handleClose}
 title={editingOpportunite ? 'Modifier l\'offre' : t('opportunities.add')}
 subtitle="Créez ou modifiez une offre commerciale"
 icon={<CircleDollarSign size={20} aria-hidden="true" />}
 iconBg=" bg-slate-500 "
 maxWidth="max-w-2xl"
 >
 <form onSubmit={saveOpportunite} className="space-y-4">
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">{t('opportunities.name')} *</label>
 <input
 type="text"
 value={opportuniteForm.titre}
 onChange={(e) => setOpportuniteForm({...opportuniteForm, titre: e.target.value})}
 className={inputClass}
 required
 />
 </div>

 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">{t('opportunities.client')} *</label>
 <select
 value={opportuniteForm.client_id}
 onChange={(e) => setOpportuniteForm({...opportuniteForm, client_id: e.target.value})}
 className={inputClass}
 required
 >
 <option value="">Sélectionner un client</option>
 {Array.isArray(clients) && clients.filter(c => !c.archive || c.id === opportuniteForm.client_id).map(client => (
 <option key={client.id} value={client.id}>{client.prenom} {client.nom}</option>
 ))}
 </select>
 </div>

 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">{t('opportunities.value')} (USD)</label>
 <input
 type="number"
 step="0.01"
 min="0"
 value={opportuniteForm.valeur_estimee_usd}
 onChange={(e) => setOpportuniteForm({...opportuniteForm, valeur_estimee_usd: e.target.value})}
 className={inputClass}
 placeholder="0.00"
 />
 </div>

 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">{t('opportunities.stage')}</label>
 <select
 value={opportuniteForm.etape}
 onChange={(e) => setOpportuniteForm({...opportuniteForm, etape: e.target.value})}
 className={inputClass}
 >
 <option value="prospect">Prospect</option>
 <option value="qualification">Qualification</option>
 <option value="proposition">Proposition</option>
 <option value="negociation">Négociation</option>
 <option value="ferme_gagne">Fermé - Gagné</option>
 <option value="ferme_perdu">Fermé - Perdu</option>
 </select>
 </div>
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">{t('opportunities.priority')}</label>
 <select
 value={opportuniteForm.priorite}
 onChange={(e) => setOpportuniteForm({...opportuniteForm, priorite: e.target.value})}
 className={inputClass}
 >
 <option value="basse">Basse</option>
 <option value="moyenne">Moyenne</option>
 <option value="haute">Haute</option>
 </select>
 </div>
 </div>

 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">{t('form.description')}</label>
 <textarea
 value={opportuniteForm.description}
 onChange={(e) => setOpportuniteForm({...opportuniteForm, description: e.target.value})}
 rows={3}
 className={inputClass}
 />
 </div>

 <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 ">
 <button type="button" onClick={handleClose} className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 ">
 {t('btn.cancel')}
 </button>
 <button type="submit" className="px-4 py-2 bg-slate-500 text-white rounded-lg hover:bg-slate-900">
 {editingOpportunite ? t('btn.update') : t('btn.save')}
 </button>
 </div>
 </form>
 </ModalWrapper>
 );
};

export default OpportuniteModal;
