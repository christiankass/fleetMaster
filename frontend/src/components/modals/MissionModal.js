import React from 'react';
import ModalWrapper from './ModalWrapper';
import { useApp } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { Target, CalendarPlus } from 'lucide-react';

const MissionModal = () => {
 const {
 showMissionModal,
 setShowMissionModal,
 missionForm,
 setMissionForm,
 editingMission,
 setEditingMission,
 resetMissionForm,
 clients,
 users,
 mesOutils,
 saveMission
 } = useApp();

 const { user } = useAuth();
 // Le technicien planifie ses propres installations : il est le technicien assigné, le statut suit les rapports
 const estTechnicien = user?.role === 'technicien';
 const techniciens = users?.filter(u => u.role === 'technicien') || [];
 const estInstallation = missionForm.type_intervention === 'installation';

 // Nombre de jours calculé à partir des dates (bornes incluses), modifiable ensuite
 const majDates = (changement) => {
 const suivant = { ...missionForm, ...changement };
 const debut = suivant.date_debut ? new Date(suivant.date_debut) : null;
 const fin = suivant.date_fin ? new Date(suivant.date_fin) : null;
 if (debut && fin && fin >= debut) {
 suivant.nombre_jours = Math.round((fin - debut) / 86400000) + 1;
 }
 setMissionForm(suivant);
 };

 const toggleOutilSelection = (outilId) => {
 const currentOutils = missionForm.outils_assignes || [];
 if (currentOutils.includes(outilId)) {
 setMissionForm({...missionForm, outils_assignes: currentOutils.filter(id => id !== outilId)});
 } else {
 setMissionForm({...missionForm, outils_assignes: [...currentOutils, outilId]});
 }
 };

 const handleClose = () => {
 setShowMissionModal(false);
 setEditingMission(null);
 resetMissionForm();
 };

 if (!showMissionModal) return null;

 return (
 <ModalWrapper
 isOpen={showMissionModal}
 onClose={handleClose}
 title={estTechnicien
 ? (estInstallation ? (editingMission ? "Reprogrammer l'installation" : 'Planifier une installation') : (editingMission ? 'Reprogrammer la mission' : 'Planifier une mission'))
 : estInstallation ? (editingMission ? "Modifier l'installation" : 'Nouvelle installation')
 : (editingMission ? 'Modifier la mission' : 'Nouvelle mission')}
 subtitle={estInstallation ? 'Client, lieu, dates et véhicule à équiper' : 'Planifier une intervention technique'}
 icon={estInstallation ? <CalendarPlus size={20} aria-hidden="true" /> : <Target size={20} aria-hidden="true" />}
 iconBg=" bg-slate-500 "
 maxWidth="max-w-4xl"
 >
 <form onSubmit={saveMission} className="space-y-6">
 {!estTechnicien && (
 <div className="space-y-2">
 <span className="block text-sm font-medium text-gray-700 ">Type</span>
 <div className="grid grid-cols-2 gap-2">
 {[['mission', 'Mission'], ['installation', 'Installation']].map(([valeur, libelle]) => (
 <label key={valeur} className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm cursor-pointer ${(missionForm.type_intervention || 'mission') === valeur ? 'border-slate-900 bg-slate-50 font-semibold text-slate-900' : 'border-gray-300 text-gray-700'}`}>
 <input type="radio" name="type_intervention" value={valeur} checked={(missionForm.type_intervention || 'mission') === valeur}
 onChange={() => setMissionForm({ ...missionForm, type_intervention: valeur })} className="sr-only" />
 {libelle}
 </label>
 ))}
 </div>
 </div>
 )}
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">{estInstallation ? "Titre de l'installation *" : 'Titre de la mission *'}</label>
 <input
 type="text"
 placeholder={estInstallation ? 'Ex. : Installation traceurs flotte Kinshasa' : undefined}
 value={missionForm.titre}
 onChange={(e) => setMissionForm({...missionForm, titre: e.target.value})}
 className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-slate-900 focus:border-slate-900 "
 required
 />
 </div>

 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Client</label>
 <select
 value={missionForm.client_id}
 onChange={(e) => {
 const client = clients.find(c => c.id === e.target.value);
 setMissionForm({...missionForm, client_id: e.target.value, client_nom: client ? `${client.prenom || ''} ${client.nom}`.trim() : ''});
 }}
 className="w-full px-3 py-2 border border-gray-300 rounded-lg "
 >
 <option value="">Sélectionner un client</option>
 {Array.isArray(clients) && clients.filter(c => !c.archive || c.id === missionForm.client_id).map(client => (
 <option key={client.id} value={client.id}>{`${client.prenom || ''} ${client.nom}`.trim()}</option>
 ))}
 </select>
 </div>
 {estTechnicien ? (
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Technicien</label>
 <p className="px-3 py-2 border border-gray-200 bg-gray-50 rounded-lg text-gray-700">{`${user?.prenom || ''} ${user?.nom || ''}`.trim() || user?.email} (moi)</p>
 </div>
 ) : (
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Technicien assigné *</label>
 <select
 value={missionForm.technicien_id}
 onChange={(e) => {
 const tech = techniciens.find(t => t.id === e.target.value);
 setMissionForm({...missionForm, technicien_id: e.target.value, technicien_nom: `${tech?.prenom || ''} ${tech?.nom || ''}`.trim(), technicien_email: tech?.email || ''});
 }}
 className="w-full px-3 py-2 border border-gray-300 rounded-lg "
 required
 >
 <option value="">Sélectionner un technicien</option>
 {techniciens.map(tech => (
 <option key={tech.id} value={tech.id}>{`${tech.prenom || ''} ${tech.nom || ''}`.trim()} ({tech.email})</option>
 ))}
 </select>
 {techniciens.length === 0 && (
 <p className="text-xs text-red-600">Aucun technicien enregistré : créez un utilisateur avec le rôle « Technicien » (Paramètres, onglet « Utilisateurs &amp; Sessions ») pour pouvoir lui soumettre la mission.</p>
 )}
 </div>
 )}
 </div>

 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Pays *</label>
 <input type="text" value={missionForm.pays} onChange={(e) => setMissionForm({...missionForm, pays: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-lg " required />
 </div>
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Province/Région *</label>
 <input type="text" value={missionForm.province} onChange={(e) => setMissionForm({...missionForm, province: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-lg " required />
 </div>
 </div>

 <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Date début *</label>
 <input type="date" value={missionForm.date_debut} onChange={(e) => majDates({ date_debut: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg " required />
 </div>
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Date fin *</label>
 <input type="date" value={missionForm.date_fin} onChange={(e) => majDates({ date_fin: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg " required />
 </div>
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Nombre de jours</label>
 <input type="number" value={missionForm.nombre_jours} onChange={(e) => setMissionForm({...missionForm, nombre_jours: parseInt(e.target.value) || 1})} className="w-full px-3 py-2 border border-gray-300 rounded-lg " min="1" />
 </div>
 </div>

 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Installation prévue</label>
 <input type="text" value={missionForm.installation || ''} onChange={(e) => setMissionForm({...missionForm, installation: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-lg " placeholder="Ex. : 5 traceurs GPS + coupe-moteur" />
 </div>
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Véhicule(s) à équiper</label>
 <input type="text" value={missionForm.vehicule || ''} onChange={(e) => setMissionForm({...missionForm, vehicule: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-lg " placeholder="Ex. : Toyota Hilux 1234AB01" />
 </div>
 </div>

 {!estTechnicien && (
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Statut</label>
 <select value={missionForm.statut} onChange={(e) => setMissionForm({...missionForm, statut: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-lg ">
 <option value="planifiee"> Planifiée</option>
 <option value="en_cours"> En cours</option>
 <option value="terminee"> Terminée</option>
 </select>
 </div>
 )}

 {mesOutils && mesOutils.length > 0 && (
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Outils à emporter</label>
 <div className="max-h-40 overflow-y-auto border border-gray-300 rounded-lg p-2">
 {mesOutils.map(outil => (
 <label key={outil.id} className="flex items-center space-x-2 p-2 hover:bg-gray-50 rounded cursor-pointer">
 <input type="checkbox" checked={(missionForm.outils_assignes || []).includes(outil.id)} onChange={() => toggleOutilSelection(outil.id)} className="rounded border-gray-300 text-slate-900 focus:ring-slate-900" />
 <span className="text-sm text-gray-700 ">{outil.nom} (Stock: {outil.quantite_stock})</span>
 </label>
 ))}
 </div>
 </div>
 )}

 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">Description</label>
 <textarea value={missionForm.description} onChange={(e) => setMissionForm({...missionForm, description: e.target.value})} rows={3} className="w-full px-3 py-2 border border-gray-300 rounded-lg " />
 </div>

 <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 ">
 <button type="button" onClick={handleClose} className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 ">Annuler</button>
 <button type="submit" className="px-4 py-2 bg-slate-500 text-white rounded-lg hover:bg-slate-900"> {editingMission ? 'Mettre à jour' : estTechnicien ? (estInstallation ? "Planifier l'installation" : 'Planifier la mission') : 'Enregistrer'}</button>
 </div>
 </form>
 </ModalWrapper>
 );
};

export default MissionModal;
