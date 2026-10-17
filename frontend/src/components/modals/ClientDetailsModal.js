import React from 'react';
import { Car, CarFront, ClipboardList, X } from 'lucide-react';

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

 return (
 <div 
 className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
 onClick={onClose}
 >
 <div 
 className="bg-white rounded-2xl shadow-2xl border border-slate-100 w-full max-w-4xl max-h-[90vh] overflow-hidden"
 onClick={(e) => e.stopPropagation()}
 >
 <div className="p-4 sm:p-6 border-b border-gray-200 flex justify-between items-start gap-3">
 <div>
 <h2 className="text-lg sm:text-2xl font-bold text-gray-900 ">
 Détails du client
 </h2>
 <p className="text-sm text-gray-500 mt-1">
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
 
 <div className="p-4 sm:p-6 overflow-y-auto max-h-[75vh] sm:max-h-[70vh]">
 <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
 {/* Informations personnelles */}
 <div className="bg-gray-50 rounded-lg p-4">
 <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
 <ClipboardList size={18} className="mr-2" aria-hidden="true" /> Informations personnelles
 </h3>
 <div className="space-y-3">
 <div className="flex justify-between">
 <span className="text-gray-500 ">Nom complet:</span>
 <span className="text-gray-900 font-medium">
 {clientName || 'Non renseigné'}
 </span>
 </div>
 <div className="flex justify-between">
 <span className="text-gray-500 ">Email:</span>
 <span className="text-gray-900 font-medium">
 {client.email || 'Non renseigné'}
 </span>
 </div>
 <div className="flex justify-between">
 <span className="text-gray-500 ">Téléphone:</span>
 <span className="text-gray-900 font-medium">
 {client.telephone || 'Non renseigné'}
 </span>
 </div>
 <div className="flex justify-between">
 <span className="text-gray-500 ">Adresse:</span>
 <span className="text-gray-900 font-medium text-right">
 {client.adresse || 'Non renseignée'}
 </span>
 </div>
 <div className="flex justify-between">
 <span className="text-gray-500 ">Date d'inscription:</span>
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
 <div className="bg-gray-50 rounded-lg p-4">
 <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
 <Car size={18} className="mr-2" aria-hidden="true" /> Parc automobile
 </h3>
 <div className="space-y-4">
 <div className="flex justify-between">
 <span className="text-gray-500 ">Nombre de véhicules:</span>
 <span className="text-slate-700 font-bold text-lg">
 {client.vehicules ? client.vehicules.length : 0}
 </span>
 </div>
 <div className="flex justify-between">
 <span className="text-gray-500 ">Forfaits actifs:</span>
 <span className="text-slate-900 font-bold text-lg">
 {client.vehicules ? client.vehicules.filter(v => v.formule).length : 0}
 </span>
 </div>
 <div className="flex justify-between">
 <span className="text-gray-500 ">Statut client:</span>
 <span className="bg-slate-100 text-slate-900 px-2 py-1 rounded-full text-xs font-medium">
 Actif
 </span>
 </div>
 </div>
 </div>
 </div>

 {/* Liste des véhicules */}
 {client.vehicules && client.vehicules.length > 0 && (
 <div className="mt-6 bg-gray-50 rounded-lg p-4">
 <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
 <CarFront size={18} className="mr-2" aria-hidden="true" /> Détail des véhicules
 </h3>
 <div className="space-y-3">
 {Array.isArray(client.vehicules) && client.vehicules.map((vehicule, index) => (
 <div key={index} className="bg-white rounded-lg p-3 border border-gray-200 ">
 <div className="flex items-center justify-between">
 <div className="flex-1">
 <span className="font-medium text-gray-900 ">
 {vehicule.marque} {vehicule.modele}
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
 </div>
 </div>
 </div>
 );
};

export default ClientDetailsModal;
