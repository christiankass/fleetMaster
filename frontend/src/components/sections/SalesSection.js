import React from 'react';
import { useApp } from '../../contexts/AppContext';
import { CircleDollarSign } from 'lucide-react';
import { messageErreur } from '../../services/messageErreur';
import { useConfirm } from '../../contexts/ConfirmContext';

const ETAPES = {
 prospect: 'Prospect',
 qualification: 'Qualification',
 proposition: 'Proposition',
 negociation: 'Négociation',
 ferme_gagne: 'Gagnée',
 ferme_perdu: 'Perdue'
};

const SalesSection = () => {
 const confirmer = useConfirm();
 const {
 opportunites,
 clients,
 closeAllModals,
 setShowOpportuniteModal,
 setSelectedOpportuniteDetails,
 setShowOpportuniteDetailsModal,
 apiCall,
 setOpportunites,
 showNotification
 } = useApp();

 const handleDeleteOpportunite = async (opportunite) => {
 if (await confirmer({ titre: 'Supprimer cette offre ?', message: 'Cette action est définitive.' })) {
 try {
 await apiCall('DELETE', `/api/opportunites/${opportunite.id}`);
 const response = await apiCall('GET', '/api/opportunites');
 setOpportunites(response.data || []);
 showNotification('Opportunité supprimée avec succès', 'success');
 } catch (error) {
 console.error('Erreur lors de la suppression:', error);
 showNotification(messageErreur(error, 'Erreur lors de la suppression'), 'error');
 }
 }
 };

 const getClientName = (clientId) => {
 const client = clients.find(c => c.id === clientId);
 return client ? `${client.prenom || ''} ${client.nom}`.trim() : 'Client inconnu';
 };

 return (
 <div className="space-y-6">
 <div className="flex justify-between items-center">
 <h3 className="text-lg font-medium text-gray-900 ">Gestion des Offres</h3>
 <button
 onClick={() => {
 closeAllModals();
 setShowOpportuniteModal(true);
 }}
 className="bg-white border-2 border-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:border-gray-400 hover:shadow-md transition flex items-center gap-2"
 >
 <CircleDollarSign size={16} aria-hidden="true" /> Nouvelle offre
 </button>
 </div>

 <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
 <div className="overflow-x-auto sm:max-h-96 lg:max-h-full sm:overflow-y-auto sm:border sm:rounded-lg">
 <table className="tableau-fiches min-w-full divide-y divide-gray-200 ">
 <thead className="bg-gray-50 ">
 <tr>
 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Titre</th>
 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Client</th>
 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Valeur</th>
 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Statut</th>
 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
 </tr>
 </thead>
 <tbody className="bg-white divide-y divide-gray-200 ">
 {Array.isArray(opportunites) && opportunites.map((opp) => (
 <tr key={opp.id} className="hover:bg-gray-50 ">
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-sm font-medium text-gray-900 ">{opp.titre}</div>
 <div className="text-xs text-gray-500 ">{opp.description?.length > 50 ? `${opp.description.substring(0, 50)}...` : opp.description}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-sm text-gray-900 ">{getClientName(opp.client_id)}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-sm font-medium text-slate-700 ">${opp.valeur_estimee_usd ?? opp.valeur_estimee ?? 0}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
 opp.etape === 'ferme_perdu' ? 'bg-red-100 text-red-800 ' : 'bg-slate-100 text-slate-900 '
 }`}>
 {ETAPES[opp.etape] || 'Prospect'}
 </span>
 </td>
 <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
 <button
 onClick={() => {
 setSelectedOpportuniteDetails(opp);
 setShowOpportuniteDetailsModal(true);
 }}
 className="text-slate-900 hover:text-blue-900 "
 >Voir</button>
 <button
 onClick={() => handleDeleteOpportunite(opp)}
 className="text-red-600 hover:text-red-900 "
 >Supprimer</button>
 </td>
 </tr>
 ))}
 {(!Array.isArray(opportunites) || opportunites.length === 0) && (
 <tr>
 <td colSpan="5" className="px-6 py-4 text-center text-gray-500 ">Aucune offre enregistrée</td>
 </tr>
 )}
 </tbody>
 </table>
 </div>
 </div>
 </div>
 );
};

export default SalesSection;
