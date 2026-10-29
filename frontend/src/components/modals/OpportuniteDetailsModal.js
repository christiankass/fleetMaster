import React from 'react';
import { ClipboardList, Lightbulb, NotebookPen, Wallet, X } from 'lucide-react';

const OpportuniteDetailsModal = ({
 isOpen,
 opportunite,
 onClose,
 onEdit
}) => {
 if (!isOpen || !opportunite) return null;

 const getEtapeBadge = (etape) => {
 const styles = {
 prospect: 'bg-gray-100 text-gray-800 ',
 qualification: 'bg-slate-100 text-slate-900 ',
 proposition: 'bg-slate-100 text-slate-900 ',
 negociation: 'bg-slate-100 text-slate-900 ',
 gagnee: 'bg-slate-100 text-slate-900 ',
 perdue: 'bg-red-100 text-red-800 '
 };
 const labels = {
 prospect: ' Prospect',
 qualification: ' Qualification',
 proposition: ' Proposition',
 negociation: ' Négociation',
 gagnee: ' Gagnée',
 perdue: ' Perdue'
 };
 return (
 <span className={`px-3 py-1 rounded-full text-sm font-medium ${styles[etape] || styles.prospect}`}>
 {labels[etape] || ' Prospect'}
 </span>
 );
 };

 const getPrioriteBadge = (priorite) => {
 const styles = {
 haute: 'bg-red-100 text-red-800 ',
 moyenne: 'bg-slate-100 text-slate-900 ',
 basse: 'bg-slate-100 text-slate-900 '
 };
 const labels = {
 haute: ' Haute',
 moyenne: ' Moyenne',
 basse: ' Basse'
 };
 return (
 <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles[priorite] || styles.moyenne}`}>
 {labels[priorite] || ' Moyenne'}
 </span>
 );
 };

 return (
 <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-2 sm:p-4">
 <div className="bg-white rounded-2xl shadow-2xl border-2 border-violet-400 w-full max-w-3xl h-full sm:h-auto sm:max-h-[90vh] flex flex-col overflow-hidden">
 <div className="p-4 sm:p-6 border-b border-gray-200 flex justify-between items-start gap-3 shrink-0">
 <div>
 <h2 className="text-lg sm:text-2xl font-bold text-gray-900 ">
 Détails de l'opportunité
 </h2>
 <p className="text-sm text-gray-500 mt-1">
 {opportunite.titre}
 </p>
 </div>
 <div className="flex flex-wrap justify-end items-center gap-2 sm:gap-3">
 {onEdit && (
 <button
 onClick={() => onEdit(opportunite)}
 className="px-3 sm:px-4 py-2 text-sm sm:text-base whitespace-nowrap bg-slate-700 hover:bg-slate-900 text-white rounded-lg transition flex items-center gap-2"
 >
 Modifier
 </button>
 )}
 <button aria-label="Fermer" title="Fermer"
 onClick={onClose}
 className="p-2 text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
 ><X size={20} aria-hidden="true" /></button>
 </div>
 </div>
 
 <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain flex-1 min-h-0 sm:max-h-[70vh]">
 <div className="space-y-6">
 {/* Statut et priorité */}
 <div className="flex items-center justify-between">
 <div>
 <span className="text-gray-500 text-sm">Étape:</span>
 <div className="mt-1">{getEtapeBadge(opportunite.etape)}</div>
 </div>
 <div>
 <span className="text-gray-500 text-sm">Priorité:</span>
 <div className="mt-1">{getPrioriteBadge(opportunite.priorite)}</div>
 </div>
 <div>
 <span className="text-gray-500 text-sm">Probabilité:</span>
 <div className="mt-1">
 <span className="text-2xl font-bold text-slate-900 ">
 {opportunite.probabilite || 0}%
 </span>
 </div>
 </div>
 </div>

 {/* Valeur estimée */}
 <div className=" bg-slate-50 rounded-lg p-6">
 <h3 className="text-lg font-semibold text-gray-900 mb-2 flex items-center">
 <Wallet size={18} className="mr-2" aria-hidden="true" /> Valeur estimée
 </h3>
 <p className="text-4xl font-bold text-slate-700 ">
 ${opportunite.valeur_estimee_usd?.toLocaleString() || '0'}
 </p>
 </div>

 {/* Informations */}
 <div className="bg-gray-50 rounded-lg p-4">
 <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
 <ClipboardList size={18} className="mr-2" aria-hidden="true" /> Informations
 </h3>
 <div className="space-y-3">
 <div className="flex justify-between">
 <span className="text-gray-500 ">Client:</span>
 <span className="text-gray-900 font-medium">
 {opportunite.client_nom || 'Non spécifié'}
 </span>
 </div>
 <div className="flex justify-between">
 <span className="text-gray-500 ">Date de création:</span>
 <span className="text-gray-900 font-medium">
 {opportunite.date_creation ? new Date(opportunite.date_creation).toLocaleDateString('fr-FR') : 'Non spécifiée'}
 </span>
 </div>
 </div>
 </div>

 {/* Description */}
 {opportunite.description && (
 <div className="bg-gray-50 rounded-lg p-4">
 <h3 className="text-lg font-semibold text-gray-900 mb-2 flex items-center">
 <NotebookPen size={18} className="mr-2" aria-hidden="true" /> Description
 </h3>
 <p className="text-gray-700 whitespace-pre-wrap">{opportunite.description}</p>
 </div>
 )}

 {/* Notes */}
 {opportunite.notes && (
 <div className="bg-gray-50 rounded-lg p-4">
 <h3 className="text-lg font-semibold text-gray-900 mb-2 flex items-center">
 <Lightbulb size={18} className="mr-2" aria-hidden="true" /> Notes
 </h3>
 <p className="text-gray-700 whitespace-pre-wrap">{opportunite.notes}</p>
 </div>
 )}
 </div>
 </div>
 </div>
 </div>
 );
};

export default OpportuniteDetailsModal;
