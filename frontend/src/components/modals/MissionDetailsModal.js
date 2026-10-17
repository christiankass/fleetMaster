import React from 'react';
import { Map, Car, FileText, NotebookPen } from 'lucide-react';

const MissionDetailsModal = ({
 isOpen,
 mission,
 onClose
}) => {
 if (!isOpen || !mission) return null;

 const getStatusBadge = (statut) => {
 const styles = {
 terminee: 'bg-slate-100 text-slate-900',
 en_cours: 'bg-slate-100 text-slate-900',
 annulee: 'bg-red-100 text-red-800',
 planifiee: 'bg-slate-100 text-slate-900'
 };
 const labels = {
 terminee: ' Terminée',
 en_cours: ' En cours',
 annulee: ' Annulée',
 planifiee: ' Planifiée'
 };
 return (
 <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[statut] || styles.planifiee}`}>
 {labels[statut] || ' Planifiée'}
 </span>
 );
 };

 return (
 <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
 <div className="bg-white rounded-lg p-4 sm:p-6 max-w-3xl w-full mx-3 sm:mx-4 max-h-[90vh] overflow-y-auto">
 <div className="flex justify-between items-center mb-6">
 <div className="flex items-center space-x-3">
 <div className="h-10 w-10 bg-slate-500 rounded-lg flex items-center justify-center">
 <Map className="w-5 h-5 text-white" />
 </div>
 <div>
 <h2 className="text-lg sm:text-2xl font-bold text-gray-900 ">
 Détails de la Mission
 </h2>
 <p className="text-sm text-gray-500 ">
 {mission.numero || mission.titre}
 </p>
 </div>
 </div>
 <button
 onClick={onClose}
 className="text-gray-400 hover:text-gray-600 text-2xl"
 >
 ×
 </button>
 </div>

 <div className="space-y-6">
 {/* Informations générales */}
 <div className="bg-gray-50 rounded-lg p-4">
 <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
 <NotebookPen size={18} className="mr-2" aria-hidden="true" />
 Informations générales
 </h3>
 <div className="grid grid-cols-2 gap-4">
 <div>
 <p className="text-sm text-gray-500 ">Titre</p>
 <p className="text-gray-900 font-medium">{mission.titre}</p>
 </div>
 <div>
 <p className="text-sm text-gray-500 ">Statut</p>
 {getStatusBadge(mission.statut)}
 </div>
 <div>
 <p className="text-sm text-gray-500 ">Pays</p>
 <p className="text-gray-900 font-medium">{mission.pays}</p>
 </div>
 <div>
 <p className="text-sm text-gray-500 ">Province</p>
 <p className="text-gray-900 font-medium">{mission.province}</p>
 </div>
 <div>
 <p className="text-sm text-gray-500 ">Durée</p>
 <p className="text-gray-900 font-medium">{mission.nombre_jours} jour(s)</p>
 </div>
 {mission.client_nom && (
 <div>
 <p className="text-sm text-gray-500 ">Client</p>
 <p className="text-gray-900 font-medium">{mission.client_nom}</p>
 </div>
 )}
 <div>
 <p className="text-sm text-gray-500 ">Technicien</p>
 <p className="text-gray-900 font-medium">{mission.technicien_nom || 'Non assigné'}</p>
 {mission.technicien_email && <p className="text-xs text-gray-500">{mission.technicien_email}</p>}
 </div>
 <div>
 <p className="text-sm text-gray-500 ">Période</p>
 <p className="text-gray-900 font-medium">
 {mission.date_debut ? new Date(mission.date_debut).toLocaleDateString('fr-FR') : '?'} – {mission.date_fin ? new Date(mission.date_fin).toLocaleDateString('fr-FR') : '?'}
 </p>
 </div>
 </div>
 {mission.description && (
 <div className="mt-4">
 <p className="text-sm text-gray-500 ">Description</p>
 <p className="text-gray-900 whitespace-pre-wrap">{mission.description}</p>
 </div>
 )}
 </div>

 {/* Ressources & Équipements */}
 {(mission.installation || mission.equipement || mission.vehicule || mission.moto || mission.outil_installation) && (
 <div className="bg-gray-50 rounded-lg p-4">
 <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
 <Car size={18} className="mr-2" aria-hidden="true" />
 Ressources & Équipements
 </h3>
 <div className="grid grid-cols-2 gap-4">
 {mission.installation && (
 <div>
 <p className="text-sm text-gray-500 ">Installation</p>
 <p className="text-gray-900 ">{mission.installation}</p>
 </div>
 )}
 {mission.equipement && (
 <div>
 <p className="text-sm text-gray-500 ">Équipement</p>
 <p className="text-gray-900 ">{mission.equipement}</p>
 </div>
 )}
 {mission.vehicule && (
 <div>
 <p className="text-sm text-gray-500 ">Véhicule</p>
 <p className="text-gray-900 ">{mission.vehicule}</p>
 </div>
 )}
 {mission.moto && (
 <div>
 <p className="text-sm text-gray-500 ">Moto</p>
 <p className="text-gray-900 ">{mission.moto}</p>
 </div>
 )}
 {mission.outil_installation && (
 <div className="col-span-2">
 <p className="text-sm text-gray-500 ">Outil d'installation</p>
 <p className="text-gray-900 ">{mission.outil_installation}</p>
 </div>
 )}
 </div>
 </div>
 )}

 {/* Rapports */}
 {((mission.rapports_installation || []).length > 0 || mission.rapport_installation || mission.rapport_mission || mission.autres) && (
 <div className="bg-gray-50 rounded-lg p-4">
 <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
 <FileText size={18} className="mr-2" aria-hidden="true" />
 Rapports & Notes
 </h3>
 <div className="space-y-3">
 {(mission.rapports_installation || []).length > 0 && (
 <div>
 <p className="text-sm text-gray-500 font-medium mb-1">Rapports d'installation journaliers</p>
 <div className="space-y-2">
 {[...mission.rapports_installation].sort((a, b) => String(a.date).localeCompare(String(b.date))).map(r => (
 <div key={r.id} className="border-l-2 border-slate-300 pl-3">
 <p className="text-sm font-semibold text-gray-900">{new Date(`${r.date}T00:00:00`).toLocaleDateString('fr-FR')}{r.vehicule ? ` — ${r.vehicule}` : ''}{r.plaque ? ` (${r.plaque})` : ''} <span className="font-normal text-gray-500">· {r.auteur}</span></p>
 {r.equipement && <p className="text-sm text-gray-700">Équipement : {r.equipement.quantite} × {r.equipement.nom}{r.equipement.numero_serie ? ` (N° ${r.equipement.numero_serie})` : ''}</p>}
 {r.simcard && <p className="text-sm text-gray-700">Carte SIM : {r.simcard.numero} — {r.simcard.operateur}</p>}
 <p className="text-gray-900 whitespace-pre-wrap">{r.travaux}</p>
 {r.observations && <p className="text-gray-600 whitespace-pre-wrap text-sm">Observations : {r.observations}</p>}
 </div>
 ))}
 </div>
 </div>
 )}
 {mission.rapport_installation && (
 <div>
 <p className="text-sm text-gray-500 font-medium mb-1">Rapport d'installation</p>
 <p className="text-gray-900 whitespace-pre-wrap">{mission.rapport_installation}</p>
 </div>
 )}
 {mission.rapport_mission && (
 <div>
 <p className="text-sm text-gray-500 font-medium mb-1">Rapport de mission</p>
 <p className="text-gray-900 whitespace-pre-wrap">{mission.rapport_mission}</p>
 </div>
 )}
 {mission.autres && (
 <div>
 <p className="text-sm text-gray-500 font-medium mb-1">Autres informations</p>
 <p className="text-gray-900 whitespace-pre-wrap">{mission.autres}</p>
 </div>
 )}
 </div>
 </div>
 )}
 </div>

 <div className="flex justify-end mt-6">
 <button
 onClick={onClose}
 className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition"
 >
 Fermer
 </button>
 </div>
 </div>
 </div>
 );
};

export default MissionDetailsModal;
