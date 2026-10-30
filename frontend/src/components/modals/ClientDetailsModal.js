import React from 'react';
import { Car, CarFront, ClipboardList, X } from 'lucide-react';
import AbonnementsClient from './AbonnementsClient';

const ClientDetailsModal = ({
 isOpen,
 client,
 onClose,
 onPrint
}) => {
 if (!isOpen || !client) return null;

 const clientName = `${client.prenom || ''} ${client.nom} ${client.postnom || ''}`.trim();

 const handlePrint = () => {
 if (onPrint) {
 onPrint(client);
 }
 };

 // Sur téléphone, la fenêtre prend toute la hauteur de la zone visible (hauteur définie) :
 // Safari ignore sinon la limite de hauteur d'une colonne flex et la fenêtre déborde de l'écran
 return (
 <div 
 className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-2 sm:p-4"
 onClick={onClose}
 >
 <div 
 className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl h-full sm:h-auto sm:max-h-[90vh] flex flex-col overflow-hidden"
 onClick={(e) => e.stopPropagation()}
 >
 <div className="p-3 sm:p-6 border-b border-gray-200 flex justify-between items-center sm:items-start gap-3 shrink-0">
 <div className="min-w-0">
 <h2 className="text-lg sm:text-2xl font-bold text-gray-900 ">
 Détails du client
 </h2>
 <p className="hidden sm:block text-sm text-gray-500 mt-1">
 Informations complètes du client #{client.id}
 </p>
 </div>
 
 <div className="flex items-center gap-1 sm:gap-3 shrink-0">
 <button
 onClick={handlePrint}
 className="px-3 sm:px-4 py-2 text-sm sm:text-base whitespace-nowrap bg-slate-700 hover:bg-slate-900 text-white rounded-lg transition flex items-center gap-2"
 >
 Imprimer
 </button>
 <button aria-label="Fermer" title="Fermer"
 onClick={onClose}
 className="p-2 text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
 ><X size={20} aria-hidden="true" /></button>
 </div>
 </div>
 
 <div className="p-3 sm:p-6 overflow-y-auto overscroll-contain flex-1 min-h-0 text-sm sm:text-base">
 <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-6">
 {/* Informations personnelles */}
 <div className="bg-gray-50 rounded-lg p-3 sm:p-4">
 <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-3 sm:mb-4 flex items-center">
 <ClipboardList size={18} className="mr-2" aria-hidden="true" /> Informations personnelles
 </h3>
 <div className="space-y-2 sm:space-y-3">
 <div className="flex justify-between gap-3">
 <span className="text-gray-500 shrink-0">Nom complet:</span>
 <span className="text-gray-900 font-medium text-right break-all">
 {clientName || 'Non renseigné'}
 </span>
 </div>
 <div className="flex justify-between gap-3">
 <span className="text-gray-500 shrink-0">Email:</span>
 <span className="text-gray-900 font-medium text-right break-all">
 {client.email || 'Non renseigné'}
 </span>
 </div>
 <div className="flex justify-between gap-3">
 <span className="text-gray-500 shrink-0">Téléphone:</span>
 <span className="text-gray-900 font-medium text-right break-all">
 {client.telephone || 'Non renseigné'}
 </span>
 </div>
 <div className="flex justify-between gap-3">
 <span className="text-gray-500 shrink-0">Adresse:</span>
 <span className="text-gray-900 font-medium text-right">
 {client.adresse || 'Non renseignée'}
 </span>
 </div>
 <div className="flex justify-between gap-3">
 <span className="text-gray-500 shrink-0">Date d'inscription:</span>
 <span className="text-gray-900 font-medium text-right">
 {client.date_creation ? 
 new Date(client.date_creation).toLocaleDateString('fr-FR') : 
 'Non définie'
 }
 </span>
 </div>
 </div>
 </div>

 {/* Parc automobile */}
 <div className="bg-gray-50 rounded-lg p-3 sm:p-4">
 <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-3 sm:mb-4 flex items-center">
 <Car size={18} className="mr-2" aria-hidden="true" /> Parc automobile
 </h3>
 <div className="space-y-2 sm:space-y-4">
 <div className="flex justify-between gap-3">
 <span className="text-gray-500 shrink-0">Nombre de véhicules:</span>
 <span className="text-slate-700 font-bold sm:text-lg">
 {client.vehicules ? client.vehicules.length : 0}
 </span>
 </div>
 <div className="flex justify-between gap-3">
 <span className="text-gray-500 shrink-0">Forfaits actifs:</span>
 <span className="text-slate-900 font-bold sm:text-lg">
 {client.vehicules ? client.vehicules.filter(v => v.formule).length : 0}
 </span>
 </div>
 <div className="flex justify-between gap-3">
 <span className="text-gray-500 shrink-0">Statut client:</span>
 <span className="bg-slate-100 text-slate-900 px-2 py-1 rounded-full text-xs font-medium">
 Actif
 </span>
 </div>
 </div>
 </div>
 </div>

 {/* Liste des véhicules */}
 {client.vehicules && client.vehicules.length > 0 && (
 <div className="mt-3 sm:mt-6 bg-gray-50 rounded-lg p-3 sm:p-4">
 <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-3 sm:mb-4 flex items-center">
 <CarFront size={18} className="mr-2" aria-hidden="true" /> Détail des véhicules
 </h3>
 <div className="space-y-2 sm:space-y-3">
 {Array.isArray(client.vehicules) && client.vehicules.map((vehicule, index) => (
 <div key={index} className="bg-white rounded-lg p-3 border border-gray-200 ">
 <div className="flex items-center justify-between gap-2">
 <div className="flex-1 min-w-0">
 <span className="font-medium text-gray-900 ">
 {[vehicule.marque, vehicule.modele].filter(Boolean).join(' ') || `Véhicule ${index + 1}`}
 </span>
 {vehicule.plaque && (
 <span className="ml-2 text-sm text-gray-500 ">
 • {vehicule.plaque}
 </span>
 )}
 </div>
 {vehicule.formule && (
 <span className={`px-2 py-1 rounded-full text-xs font-medium ${
 vehicule.formule === 'Premium' ? 'bg-slate-100 text-slate-900 ' :
 vehicule.formule === 'Standard' ? 'bg-slate-100 text-slate-900 ' :
 'bg-gray-100 text-gray-800 '
 }`}>
 {vehicule.formule}
 </span>
 )}
 </div>
 </div>
 ))}
 </div>
 </div>
 )}

 <AbonnementsClient client={client} />
 </div>
 </div>
 </div>
 );
};

export default ClientDetailsModal;
