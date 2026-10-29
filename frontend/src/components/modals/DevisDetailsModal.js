import React from 'react';
import { ClipboardList, NotebookPen, Package, Wallet, X } from 'lucide-react';

const DevisDetailsModal = ({
 isOpen,
 devis,
 onClose,
 onConvertToProforma,
 onPrint
}) => {
 if (!isOpen || !devis) return null;

 const getStatusBadge = (statut) => {
 const styles = {
 accepte: 'bg-slate-100 text-slate-900 ',
 refuse: 'bg-red-100 text-red-800 ',
 en_attente: 'bg-slate-100 text-slate-900 ',
 converti: 'bg-slate-100 text-slate-900 '
 };
 const labels = {
 accepte: ' Accepté',
 refuse: ' Refusé',
 en_attente: ' En attente',
 converti: ' Converti'
 };
 return (
 <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles[statut] || styles.en_attente}`}>
 {labels[statut] || ' En attente'}
 </span>
 );
 };

 const calculateTotal = () => {
 if (!devis.lignes || !Array.isArray(devis.lignes)) return 0;
 return devis.lignes.reduce((total, ligne) => {
 return total + ((ligne.quantite || 0) * (ligne.prix_unitaire_usd ?? ligne.prix_unitaire ?? 0));
 }, 0);
 };

 return (
 <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-2 sm:p-4">
 <div className="bg-white rounded-2xl shadow-2xl border-2 border-violet-400 w-full max-w-4xl h-full sm:h-auto sm:max-h-[90vh] flex flex-col overflow-hidden">
 <div className="p-4 sm:p-6 border-b border-gray-200 flex justify-between items-start gap-3 shrink-0">
 <div>
 <h2 className="text-lg sm:text-2xl font-bold text-gray-900 ">
 Détails du devis
 </h2>
 <p className="text-sm text-gray-500 mt-1">
 Devis #{devis.numero || devis.id}
 </p>
 </div>
 <div className="flex flex-wrap justify-end items-center gap-2 sm:gap-3">
 {onConvertToProforma && devis.statut !== 'converti' && (
 <button
 onClick={() => onConvertToProforma(devis)}
 className="px-3 sm:px-4 py-2 text-sm sm:text-base whitespace-nowrap bg-slate-700 hover:bg-slate-900 text-white rounded-lg transition flex items-center gap-2"
 >
 Convertir en Proforma
 </button>
 )}
 {onPrint && (
 <button
 onClick={() => onPrint(devis)}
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
 <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
 {/* Informations du devis */}
 <div className="bg-gray-50 rounded-lg p-4">
 <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
 <ClipboardList size={18} className="mr-2" aria-hidden="true" /> Informations
 </h3>
 <div className="space-y-3">
 <div className="flex justify-between">
 <span className="text-gray-500 ">Numéro:</span>
 <span className="text-gray-900 font-medium">#{devis.numero || devis.id}</span>
 </div>
 <div className="flex justify-between">
 <span className="text-gray-500 ">Date:</span>
 <span className="text-gray-900 font-medium">
 {devis.date_creation ? new Date(devis.date_creation).toLocaleDateString('fr-FR') : 'Non spécifiée'}
 </span>
 </div>
 <div className="flex justify-between">
 <span className="text-gray-500 ">Validité:</span>
 <span className="text-gray-900 font-medium">
 {devis.validite_jours || 30} jours
 </span>
 </div>
 <div className="flex justify-between">
 <span className="text-gray-500 ">Statut:</span>
 {getStatusBadge(devis.statut)}
 </div>
 <div className="flex justify-between">
 <span className="text-gray-500 ">Client:</span>
 <span className="text-gray-900 font-medium">
 {devis.client_nom || 'Non spécifié'}
 </span>
 </div>
 </div>
 </div>

 {/* Montants */}
 <div className=" bg-slate-50 rounded-lg p-4">
 <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
 <Wallet size={18} className="mr-2" aria-hidden="true" /> Montant total
 </h3>
 <div className="text-center">
 <p className="text-4xl font-bold text-slate-900 ">
 ${(devis.total_ttc_usd ?? devis.montant_total_usd ?? calculateTotal()).toFixed(2)}
 </p>
 <p className="text-gray-500 mt-2">
 {devis.devise || 'USD'}
 </p>
 </div>
 </div>
 </div>

 {/* Lignes du devis */}
 {devis.lignes && devis.lignes.length > 0 && (
 <div className="mt-6 bg-gray-50 rounded-lg p-4">
 <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
 <Package size={18} className="mr-2" aria-hidden="true" /> Lignes du devis ({devis.lignes.length})
 </h3>
 <div className="overflow-x-auto">
 <table className="tableau-fiches min-w-full divide-y divide-gray-200 ">
 <thead className="bg-gray-100 ">
 <tr>
 <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
 <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Qté</th>
 <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Prix unitaire</th>
 <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Total</th>
 </tr>
 </thead>
 <tbody className="divide-y divide-gray-200 ">
 {devis.lignes.map((ligne, index) => (
 <tr key={index}>
 <td className="px-4 py-3 text-gray-900 ">{ligne.description || ligne.nom_service}</td>
 <td className="px-4 py-3 text-right text-gray-900 ">{ligne.quantite}</td>
 <td className="px-4 py-3 text-right text-gray-900 ">${(ligne.prix_unitaire_usd ?? ligne.prix_unitaire)?.toFixed(2)}</td>
 <td className="px-4 py-3 text-right font-medium text-gray-900 ">
 ${((ligne.quantite || 0) * (ligne.prix_unitaire_usd ?? ligne.prix_unitaire ?? 0)).toFixed(2)}
 </td>
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 </div>
 )}

 {/* Notes */}
 {devis.notes && (
 <div className="mt-6 bg-gray-50 rounded-lg p-4">
 <h3 className="text-lg font-semibold text-gray-900 mb-2 flex items-center">
 <NotebookPen size={18} className="mr-2" aria-hidden="true" /> Notes
 </h3>
 <p className="text-gray-700 whitespace-pre-wrap">{devis.notes}</p>
 </div>
 )}
 </div>
 </div>
 </div>
 );
};

export default DevisDetailsModal;
