import React, { useState } from 'react';
import { useApp } from '../../contexts/AppContext';
import { Pencil, Printer, Trash2, Target, ClipboardPen, FileCheck2 } from 'lucide-react';
import { RapportInstallationModal, RapportMissionModal, finPrevueMission } from '../modals/RapportMissionModal';
import { useAuth } from '../../contexts/AuthContext';
import { messageErreur } from '../../services/messageErreur';
import { useConfirm } from '../../contexts/ConfirmContext';

const MissionsSection = () => {
 const confirmer = useConfirm();
 const { user: utilisateurConnecte } = useAuth();
 const peutGerer = ['admin', 'manager'].includes(utilisateurConnecte?.role);
 const {
 missions,
 closeAllModals,
 setShowMissionModal,
 setSelectedMissionDetails,
 setShowMissionDetailsModal,
 setPrintMission,
 setShowPrintMissionModal,
 apiCall,
 setMissions,
 showNotification,
 setMissionForm,
 setEditingMission,
 resetMissionForm
 } = useApp();

 const [missionInstallation, setMissionInstallation] = useState(null);
 const [missionFinale, setMissionFinale] = useState(null);
 // Rapports : le technicien assigné à la mission, ou un manager/admin
 const peutRediger = (mission) => peutGerer || (utilisateurConnecte?.role === 'technicien' && mission.technicien_id === utilisateurConnecte?.id);
 const aujourdhui = new Date().toISOString().slice(0, 10);
 // Le rapport de mission s'écrit à la fin (dernier jour prévu) ; un manager/admin peut clôturer plus tôt
 const rapportFinalOuvert = (mission) => peutGerer || !finPrevueMission(mission) || aujourdhui >= finPrevueMission(mission);

 const remplacerMission = (misAJour) => {
 setMissions(prev => prev.map(m => (m.id === misAJour.id ? misAJour : m)));
 setMissionInstallation(prev => (prev && prev.id === misAJour.id ? misAJour : prev));
 };

 const ajouterRapportInstallation = async (form) => {
 try {
 const reponse = await apiCall('POST', `/api/missions/${missionInstallation.id}/rapports-installation`, form);
 remplacerMission(reponse.data);
 showNotification("Rapport d'installation du jour enregistré", 'success');
 return true;
 } catch (error) {
 showNotification(messageErreur(error, "Erreur lors de l'enregistrement du rapport"), 'error');
 return false;
 }
 };

 const chargerDonneesRapport = async (mission) => {
 try {
 return (await apiCall('GET', `/api/missions/${mission.id}/donnees-rapport`)).data;
 } catch (error) {
 showNotification(messageErreur(error, 'Impossible de charger les véhicules, équipements et cartes SIM'), 'error');
 return { vehicules: [], equipements: [], simcards: [] };
 }
 };

 const supprimerRapportInstallation = async (rapport) => {
 if (!(await confirmer({ titre: 'Supprimer ce rapport ?', message: `Rapport d'installation du ${new Date(rapport.date).toLocaleDateString('fr-FR')}. L'installation est annulée : l'équipement revient chez le technicien et la carte SIM redevient disponible.` }))) return;
 try {
 const reponse = await apiCall('DELETE', `/api/missions/${missionInstallation.id}/rapports-installation/${rapport.id}`);
 remplacerMission(reponse.data);
 showNotification('Rapport supprimé', 'success');
 } catch (error) {
 showNotification(messageErreur(error, 'Erreur lors de la suppression du rapport'), 'error');
 }
 };

 const enregistrerRapportFinal = async (texte) => {
 try {
 const reponse = await apiCall('PUT', `/api/missions/${missionFinale.id}/rapport-mission`, { rapport_mission: texte });
 remplacerMission(reponse.data);
 showNotification('Rapport de mission enregistré : mission clôturée', 'success');
 return true;
 } catch (error) {
 showNotification(messageErreur(error, "Erreur lors de l'enregistrement du rapport de mission"), 'error');
 return false;
 }
 };

 const handleEditMission = (mission) => {
 closeAllModals();
 setEditingMission(mission);
 setMissionForm({
 ...mission,
 date_debut: (mission.date_debut || '').slice(0, 10),
 date_fin: (mission.date_fin || '').slice(0, 10),
 description: mission.description || '',
 outils_assignes: mission.outils_assignes || []
 });
 setShowMissionModal(true);
 };

 const handleDeleteMission = async (mission) => {
 if (await confirmer({ titre: 'Supprimer cette mission ?', message: 'Cette action est définitive.' })) {
 try {
 await apiCall('DELETE', `/api/missions/${mission.id}`);
 const response = await apiCall('GET', '/api/missions');
 setMissions(response.data || []);
 showNotification('Mission supprimée avec succès', 'success');
 } catch (error) {
 console.error('Erreur lors de la suppression de la mission:', error);
 showNotification(messageErreur(error, 'Erreur lors de la suppression de la mission'), 'error');
 }
 }
 };

 return (
 <div className="space-y-6">
 <div className="flex justify-between items-center">
 <h3 className="text-lg font-medium text-gray-900 ">Gestion des Missions</h3>
 {peutGerer && (<button 
 onClick={() => {
 closeAllModals();
 setEditingMission(null);
 resetMissionForm();
 setShowMissionModal(true);
 }}
 className="bg-white border-2 border-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:border-gray-400 hover:shadow-md transition flex items-center gap-2"
 >
 <Target size={16} aria-hidden="true" /> Nouvelle mission
 </button>)}
 </div>

 <div className="bg-white rounded-2xl shadow-sm border border-slate-100">
 <div className="p-6">
 <div className="overflow-x-auto sm:max-h-96 lg:max-h-full sm:overflow-y-auto sm:border sm:rounded-lg">
 <table className="tableau-fiches min-w-full divide-y divide-gray-200 ">
 <thead className="bg-gray-50 ">
 <tr>
 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Titre</th>
 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Pays / Province</th>
 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Technicien</th>
 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Durée</th>
 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Statut</th>
 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
 </tr>
 </thead>
 <tbody className="bg-white divide-y divide-gray-200 ">
 {Array.isArray(missions) && missions.map((mission) => (
 <tr key={mission.id} className="hover:bg-gray-50 ">
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-sm font-medium text-gray-900 ">{mission.titre}</div>
 {mission.client_nom && (
 <div className="text-xs text-gray-500 ">Client: {mission.client_nom}</div>
 )}
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-sm text-gray-900 ">{mission.pays}</div>
 <div className="text-xs text-gray-500 ">{mission.province}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-sm text-gray-900 ">{mission.technicien_nom || 'Non assigné'}</div>
 {mission.technicien_email && (
 <div className="text-xs text-gray-500 ">{mission.technicien_email}</div>
 )}
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-sm text-gray-900 ">{mission.nombre_jours} jour(s)</div>
 <div className="text-xs text-gray-500 ">{mission.date_debut ? new Date(mission.date_debut).toLocaleDateString('fr-FR') : '?'} - {mission.date_fin ? new Date(mission.date_fin).toLocaleDateString('fr-FR') : '?'}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
 mission.statut === 'terminee' ? 'bg-slate-100 text-slate-900 ' :
 mission.statut === 'en_cours' ? 'bg-slate-100 text-slate-900 ' :
 'bg-slate-100 text-slate-900 '
 }`}>
 {mission.statut === 'terminee' ? ' Terminée' :
 mission.statut === 'en_cours' ? ' En cours' : ' Planifiée'}
 </span>
 </td>
 <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
 <button
 onClick={() => {
 setSelectedMissionDetails(mission);
 setShowMissionDetailsModal(true);
 }}
 className="text-slate-900 hover:text-blue-900 "
 >Voir</button>
 <button title="Imprimer" aria-label="Imprimer"
 onClick={() => {
 setPrintMission(mission);
 setShowPrintMissionModal(true);
 }}
 className="text-slate-700 hover:text-green-900 "
 ><Printer size={16} aria-hidden="true" /></button>
 {peutRediger(mission) && (<button title="Rapports d'installation (journaliers)" aria-label="Rapports d'installation"
 onClick={() => setMissionInstallation(mission)}
 className={(mission.rapports_installation || []).length ? 'text-emerald-700 hover:text-emerald-900 ' : 'text-slate-700 hover:text-slate-900 '}
 ><ClipboardPen size={16} aria-hidden="true" /></button>)}
 {peutRediger(mission) && (rapportFinalOuvert(mission) ? (
 <button title="Rapport de mission (clôture)" aria-label="Rapport de mission"
 onClick={() => setMissionFinale(mission)}
 className={mission.rapport_mission ? 'text-emerald-700 hover:text-emerald-900 ' : 'text-slate-700 hover:text-slate-900 '}
 ><FileCheck2 size={16} aria-hidden="true" /></button>
 ) : (
 <span title={`Rapport de mission disponible à partir du ${new Date(finPrevueMission(mission)).toLocaleDateString('fr-FR')}`}
 className="inline-flex text-gray-300 cursor-not-allowed"><FileCheck2 size={16} aria-hidden="true" /></span>
 ))}
 {peutGerer && (<button title="Modifier" aria-label="Modifier"
 onClick={() => handleEditMission(mission)}
 className="text-slate-700 hover:text-indigo-900 "
 ><Pencil size={16} aria-hidden="true" /></button>)}
 {peutGerer && (<button title="Supprimer" aria-label="Supprimer"
 onClick={() => handleDeleteMission(mission)}
 className="text-red-600 hover:text-red-900 "
 ><Trash2 size={16} aria-hidden="true" /></button>)}
 </td>
 </tr>
 ))}
 {(!Array.isArray(missions) || missions.length === 0) && (
 <tr>
 <td colSpan="6" className="px-6 py-4 text-center text-gray-500 ">Aucune mission enregistrée</td>
 </tr>
 )}
 </tbody>
 </table>
 </div>
 </div>
 </div>
 <RapportInstallationModal mission={missionInstallation} utilisateur={utilisateurConnecte} peutGerer={peutGerer}
 onClose={() => setMissionInstallation(null)} onAjouter={ajouterRapportInstallation} onSupprimer={supprimerRapportInstallation}
 onChargerDonnees={chargerDonneesRapport} />
 <RapportMissionModal mission={missionFinale} onClose={() => setMissionFinale(null)} onValider={enregistrerRapportFinal} />
 </div>
 );
};

export default MissionsSection;
