import React from 'react';
import { useApp } from '../../contexts/AppContext';

const MissionsSection = () => {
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
    showNotification
  } = useApp();

  const handleDeleteMission = async (mission) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cette mission ?')) {
      try {
        await apiCall('DELETE', `/api/missions/${mission.id}`);
        const response = await apiCall('GET', '/api/missions');
        setMissions(response.data || []);
        showNotification('Mission supprimée avec succès', 'success');
      } catch (error) {
        console.error('Erreur lors de la suppression de la mission:', error);
        showNotification('Erreur lors de la suppression de la mission', 'error');
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white">Gestion des Missions</h3>
        <button 
          onClick={() => {
            closeAllModals();
            setShowMissionModal(true);
          }}
          className="bg-white border-2 border-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:border-gray-400 hover:shadow-md transition flex items-center gap-2"
        >
          <span>🎯</span> + Nouvelle mission
        </button>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
        <div className="p-6">
          <div className="overflow-x-auto max-h-96 lg:max-h-full overflow-y-auto border rounded-lg">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Titre</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Pays / Province</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Technicien</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Durée</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Statut</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {Array.isArray(missions) && missions.map((mission) => (
                  <tr key={mission.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">{mission.titre}</div>
                      {mission.client_nom && (
                        <div className="text-xs text-gray-500 dark:text-gray-400">Client: {mission.client_nom}</div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">{mission.pays}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">{mission.province}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">{mission.technicien_nom || 'Non assigné'}</div>
                      {mission.technicien_email && (
                        <div className="text-xs text-gray-500 dark:text-gray-400">{mission.technicien_email}</div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">{mission.nombre_jours} jour(s)</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">{mission.date_debut} - {mission.date_fin}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        mission.statut === 'terminee' ? 'bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100' :
                        mission.statut === 'en_cours' ? 'bg-blue-100 text-blue-800 dark:bg-blue-800 dark:text-blue-100' :
                        'bg-yellow-100 text-yellow-800 dark:bg-yellow-800 dark:text-yellow-100'
                      }`}>
                        {mission.statut === 'terminee' ? '✅ Terminée' :
                         mission.statut === 'en_cours' ? '🔄 En cours' : '📅 Planifiée'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      <button
                        onClick={() => {
                          setSelectedMissionDetails(mission);
                          setShowMissionDetailsModal(true);
                        }}
                        className="text-blue-600 hover:text-blue-900 dark:text-blue-400"
                      >👁️ Voir</button>
                      <button
                        onClick={() => {
                          setPrintMission(mission);
                          setShowPrintMissionModal(true);
                        }}
                        className="text-green-600 hover:text-green-900 dark:text-green-400"
                      >🖨️</button>
                      <button
                        onClick={() => handleDeleteMission(mission)}
                        className="text-red-600 hover:text-red-900 dark:text-red-400"
                      >🗑️</button>
                    </td>
                  </tr>
                ))}
                {(!Array.isArray(missions) || missions.length === 0) && (
                  <tr>
                    <td colSpan="6" className="px-6 py-4 text-center text-gray-500 dark:text-gray-400">Aucune mission enregistrée</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MissionsSection;
