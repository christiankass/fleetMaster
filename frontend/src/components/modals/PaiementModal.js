import React from 'react';
import ModalWrapper from './ModalWrapper';
import { useApp } from '../../contexts/AppContext';
import { CreditCard } from 'lucide-react';
import { tauxDeLaFacture } from '../../services/taux';

export const METHODES_PAIEMENT = {
 especes: 'Espèces',
 mobile_money: 'Mobile Money',
 virement: 'Virement bancaire',
 carte: 'Carte bancaire',
 cheque: 'Chèque'
};

const PaiementModal = () => {
 const {
 showPaiementModal,
 setShowPaiementModal,
 paiementForm,
 setPaiementForm,
 savePaiement,
 factures,
 tauxChange
 } = useApp();

 if (!showPaiementModal) return null;

 const facture = (factures || []).find(f => f.id === paiementForm.facture_id);
 const total = facture?.total_ttc_usd || 0;
 const dejaPaye = facture?.montant_paye_usd || 0;
 const reste = Math.max(0, Math.round((total - dejaPaye) * 100) / 100);
 const TAUX_USD_FC = tauxDeLaFacture(facture, tauxChange);
 const inputClass = "w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-slate-900 ";

 const handleClose = () => setShowPaiementModal(false);
 const facturesOuvertes = (factures || []).filter(f => !['payee', 'annulee'].includes(f.statut));
 const choisirFacture = (id) => {
 const f = facturesOuvertes.find(x => x.id === id);
 const resteFacture = f ? Math.max(0, (f.total_ttc_usd || 0) - (f.montant_paye_usd || 0)) : '';
 const enFC = f?.devise === 'FC';
 setPaiementForm({ ...paiementForm, facture_id: id, devise: enFC ? 'FC' : 'USD', montant: f ? (enFC ? Math.round(resteFacture * tauxDeLaFacture(f, tauxChange)) : Math.round(resteFacture * 100) / 100) : '' });
 };
 const changer = (champ, valeur) => setPaiementForm({ ...paiementForm, [champ]: valeur });

 return (
 <ModalWrapper
 isOpen={showPaiementModal}
 onClose={handleClose}
 title="Enregistrer un paiement"
 subtitle={facture ? `Facture ${facture.numero} – ${facture.client_nom}` : ''}
 icon={<CreditCard size={20} aria-hidden="true" />}
 iconBg=" bg-slate-500 "
 maxWidth="max-w-lg"
 >
 <form onSubmit={savePaiement} className="space-y-4">
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Facture *</label>
 <select
 value={paiementForm.facture_id}
 onChange={(e) => choisirFacture(e.target.value)}
 className={inputClass}
 required
 >
 <option value="">Choisir une facture à encaisser</option>
 {facturesOuvertes.map(f => (
 <option key={f.id} value={f.id}>
 {f.numero} – {f.client_nom} – reste ${Math.max(0, (f.total_ttc_usd || 0) - (f.montant_paye_usd || 0)).toFixed(2)}
 </option>
 ))}
 </select>
 {facturesOuvertes.length === 0 && <p className="text-xs text-gray-500">Aucune facture à encaisser.</p>}
 </div>

 <div className="grid grid-cols-3 gap-3 text-center">
 <div className="bg-slate-50 rounded-lg p-3">
 <p className="text-xs text-gray-500">Total</p>
 <p className="font-bold text-gray-900">${total.toFixed(2)}</p>
 </div>
 <div className="bg-slate-50 rounded-lg p-3">
 <p className="text-xs text-gray-500">Déjà payé</p>
 <p className="font-bold text-gray-900">${dejaPaye.toFixed(2)}</p>
 </div>
 <div className="bg-slate-100 rounded-lg p-3">
 <p className="text-xs text-gray-500">Reste à payer</p>
 <p className="font-bold text-slate-900">${reste.toFixed(2)}</p>
 {facture?.devise === 'FC' && <p className="text-xs text-gray-500">{Math.round(reste * TAUX_USD_FC).toLocaleString('fr-FR')} FC</p>}
 </div>
 </div>

 <div className="grid grid-cols-3 gap-3">
 <div className="col-span-2 space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Montant *</label>
 <input
 type="number"
 step="0.01"
 min="0.01"
 value={paiementForm.montant}
 onChange={(e) => changer('montant', e.target.value)}
 className={inputClass}
 required
 />
 </div>
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Devise</label>
 <select
 value={paiementForm.devise}
 onChange={(e) => {
 const devise = e.target.value;
 // Convertir le montant saisi pour garder la même valeur
 const montant = parseFloat(paiementForm.montant) || 0;
 const converti = devise === paiementForm.devise ? montant
 : devise === 'FC' ? montant * TAUX_USD_FC : montant / TAUX_USD_FC;
 setPaiementForm({ ...paiementForm, devise, montant: montant ? Math.round(converti * 100) / 100 : '' });
 }}
 className={inputClass}
 >
 <option value="USD">USD</option>
 <option value="FC">FC</option>
 </select>
 </div>
 </div>

 <div className="grid grid-cols-2 gap-3">
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Moyen de paiement</label>
 <select
 value={paiementForm.methode_paiement}
 onChange={(e) => changer('methode_paiement', e.target.value)}
 className={inputClass}
 >
 {Object.entries(METHODES_PAIEMENT).map(([valeur, libelle]) => (
 <option key={valeur} value={valeur}>{libelle}</option>
 ))}
 </select>
 </div>
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Date</label>
 <input
 type="date"
 value={paiementForm.date_paiement || ''}
 onChange={(e) => changer('date_paiement', e.target.value)}
 className={inputClass}
 />
 </div>
 </div>

 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Référence (n° de transaction, de chèque…)</label>
 <input
 type="text"
 value={paiementForm.reference_transaction || ''}
 onChange={(e) => changer('reference_transaction', e.target.value)}
 className={inputClass}
 />
 </div>

 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Notes</label>
 <textarea
 value={paiementForm.notes || ''}
 onChange={(e) => changer('notes', e.target.value)}
 rows={2}
 className={inputClass}
 />
 </div>

 <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 ">
 <button type="button" onClick={handleClose} className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 ">
 Annuler
 </button>
 <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700">
 Enregistrer le paiement
 </button>
 </div>
 </form>
 </ModalWrapper>
 );
};

export default PaiementModal;
