import React from 'react';
import { ClipboardList, NotebookPen, Package, Wallet, X, CreditCard, Trash2 } from 'lucide-react';
import { METHODES_PAIEMENT } from './PaiementModal';

const FactureDetailsModal = ({
 isOpen,
 facture,
 onClose,
 onPrint,
 paiements = [],
 onSupprimerPaiement
}) => {
 if (!isOpen || !facture) return null;

 // Lignes enregistrées (lignes) ou ancien format (articles)
 const lignes = facture.lignes || facture.articles || [];

 const getStatusBadge = (statut) => {
 const styles = {
 payee: 'bg-emerald-100 text-emerald-800 ',
 partiellement_payee: 'bg-amber-100 text-amber-800 ',
 envoyee: 'bg-slate-100 text-slate-900 ',
 brouillon: 'bg-slate-100 text-slate-900 '
 };
 const labels = {
 payee: 'Payée',
 partiellement_payee: 'Partiellement payée',
 envoyee: ' Envoyée',
 brouillon: ' Brouillon'
 };
 return (
 <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles[statut] || styles.brouillon}`}>
 {labels[statut] || ' Brouillon'}
 </span>
 );
 };

 return (
 <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-2 sm:p-4">
 <div className="bg-white rounded-2xl shadow-2xl border-2 border-violet-400 w-full max-w-4xl h-full sm:h-auto sm:max-h-[90vh] flex flex-col overflow-hidden">
 <div className="p-4 sm:p-6 border-b border-gray-200 flex justify-between items-start gap-3 shrink-0">
 <div>
 <h2 className="text-lg sm:text-2xl font-bold text-gray-900 ">
 Détails de la facture
 </h2>
 <p className="text-sm text-gray-500 mt-1">
 Informations complètes de la facture #{facture.numero || facture.id}
 </p>
 </div>
 <div className="flex items-center gap-1 sm:gap-3 shrink-0">
 {onPrint && (
 <button
 onClick={() => onPrint(facture)}
 className="px-3 sm:px-4 py-2 text-sm sm:text-base whitespace-nowrap bg-slate-700 hover:bg-slate-900 text-white rounded-lg transition flex items-center gap-2"
 >
 Imprimer
 </button>
 )}
 <button aria-label="Fermer" title="Fermer"
 onClick={onClose}
 className="p-2 text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
 ><X size={20} aria-hidden="true" /></button>
 </div>
 </div>
 
 <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain flex-1 min-h-0 sm:max-h-[70vh]">
 {facture.statut === 'annulee' && (
 <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-800">
 <p className="font-semibold">Facture annulée{facture.date_annulation ? ` le ${new Date(facture.date_annulation).toLocaleString('fr-FR')}` : ''}{facture.utilisateur_annulation ? ` par ${facture.utilisateur_annulation}` : ''}</p>
 {facture.motif_annulation && <p className="mt-1">Motif : {facture.motif_annulation}</p>}
 </div>
 )}
 <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
 {/* Informations de la facture */}
 <div className="bg-gray-50 rounded-lg p-4">
 <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
 <ClipboardList size={18} className="mr-2" aria-hidden="true" /> Informations facture
 </h3>
 <div className="space-y-3">
 <div className="flex justify-between">
 <span className="text-gray-500 ">Numéro:</span>
 <span className="text-gray-900 font-medium">#{facture.numero || facture.id}</span>
 </div>
 <div className="flex justify-between">
 <span className="text-gray-500 ">Date:</span>
 <span className="text-gray-900 font-medium">
 {(facture.date || facture.date_creation) ? new Date(facture.date || facture.date_creation).toLocaleDateString('fr-FR') : 'Non spécifiée'}
 </span>
 </div>
 <div className="flex justify-between">
 <span className="text-gray-500 ">Statut:</span>
 {getStatusBadge(facture.statut)}
 </div>
 <div className="flex justify-between">
 <span className="text-gray-500 ">Client:</span>
 <span className="text-gray-900 font-medium">
 {facture.client_nom || 'Client non spécifié'}
 </span>
 </div>
 </div>
 </div>

 {/* Montants */}
 <div className="bg-gray-50 rounded-lg p-4">
 <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
 <Wallet size={18} className="mr-2" aria-hidden="true" /> Montants
 </h3>
 <div className="space-y-3">
 <div className="flex justify-between">
 <span className="text-gray-500 ">Montant USD:</span>
 <span className="text-slate-700 font-bold">
 ${facture.total_ttc_usd ?? facture.montant_usd ?? '0.00'}
 </span>
 </div>
 <div className="flex justify-between">
 <span className="text-gray-500 ">Montant FC:</span>
 <span className="text-slate-900 font-bold">
 {facture.total_ttc_fc ?? facture.montant_fc ?? '0'} FC
 </span>
 </div>
 <div className="border-t pt-2 mt-3">
 <div className="flex justify-between text-lg font-bold">
 <span className="text-gray-900 ">Total:</span>
 <span className="text-slate-900 ">
 ${facture.total_ttc_usd ?? facture.montant_usd ?? '0.00'}
 </span>
 </div>
 <div className="flex justify-between mt-2">
 <span className="text-gray-500 ">Déjà payé:</span>
 <span className="text-emerald-700 font-bold">${(facture.montant_paye_usd || 0).toFixed(2)}</span>
 </div>
 <div className="flex justify-between">
 <span className="text-gray-500 ">Reste à payer:</span>
 <span className="text-amber-700 font-bold">${Math.max(0, (facture.total_ttc_usd || 0) - (facture.montant_paye_usd || 0)).toFixed(2)}</span>
 </div>
 </div>
 </div>
 </div>
 </div>

 {/* Paiements */}
 {paiements.length > 0 && (
 <div className="mt-6 bg-gray-50 rounded-lg p-4">
 <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
 <CreditCard size={18} className="mr-2" aria-hidden="true" /> Paiements ({paiements.length})
 </h3>
 <div className="space-y-2">
 {paiements.map((p) => (
 <div key={p.id} className="flex items-center justify-between bg-white rounded-lg px-4 py-2 border border-gray-200">
 <div>
 <p className="font-medium text-gray-900">
 {p.devise_paiement === 'FC' ? `${p.montant_fc} FC` : `$${(p.montant_usd || 0).toFixed(2)}`}
 <span className="ml-2 text-sm text-gray-500">{METHODES_PAIEMENT[p.methode_paiement] || p.methode_paiement}</span>
 </p>
 <p className="text-xs text-gray-500">
 {p.date_paiement ? new Date(p.date_paiement).toLocaleDateString('fr-FR') : ''}
 {p.transaction_id ? ` · Réf. ${p.transaction_id}` : ''}
 {p.notes ? ` · ${p.notes}` : ''}
 </p>
 </div>
 {onSupprimerPaiement && (
 <button type="button" title="Supprimer ce paiement" aria-label="Supprimer ce paiement" onClick={() => onSupprimerPaiement(p)} className="text-red-500 hover:text-red-700">
 <Trash2 size={16} aria-hidden="true" />
 </button>
 )}
 </div>
 ))}
 </div>
 </div>
 )}

 {/* Articles/Services */}
 {lignes.length > 0 && (
 <div className="mt-6 bg-gray-50 rounded-lg p-4">
 <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
 <Package size={18} className="mr-2" aria-hidden="true" /> Articles/Services ({lignes.length})
 </h3>
 <div className="overflow-x-auto">
 <table className="tableau-fiches min-w-full divide-y divide-gray-200 ">
 <thead className="bg-gray-100 ">
 <tr>
 <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
 <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Qté</th>
 <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Prix</th>
 <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Total</th>
 </tr>
 </thead>
 <tbody className="divide-y divide-gray-200 ">
 {lignes.map((article, index) => (
 <tr key={index}>
 <td className="px-4 py-3 text-gray-900 ">{article.description || article.nom_service || article.nom}</td>
 <td className="px-4 py-3 text-right text-gray-900 ">{article.quantite || 1}</td>
 <td className="px-4 py-3 text-right text-gray-900 ">${article.prix_unitaire_usd ?? article.prix_unitaire ?? 0}</td>
 <td className="px-4 py-3 text-right font-medium text-gray-900 ">
 ${(article.total_ht_usd ?? (article.quantite || 1) * (article.prix_unitaire_usd ?? article.prix_unitaire ?? 0)).toFixed(2)}
 </td>
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 </div>
 )}

 {/* Notes */}
 {facture.notes && (
 <div className="mt-6 bg-gray-50 rounded-lg p-4">
 <h3 className="text-lg font-semibold text-gray-900 mb-2 flex items-center">
 <NotebookPen size={18} className="mr-2" aria-hidden="true" /> Notes
 </h3>
 <p className="text-gray-700 whitespace-pre-wrap">{facture.notes}</p>
 </div>
 )}
 </div>
 </div>
 </div>
 );
};

export default FactureDetailsModal;
