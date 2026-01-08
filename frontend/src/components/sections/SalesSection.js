import React from 'react';
import { useApp } from '../../contexts/AppContext';

const SalesSection = () => {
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
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cette opportunité ?')) {
      try {
        await apiCall('DELETE', `/api/opportunites/${opportunite.id}`);
        const response = await apiCall('GET', '/api/opportunites');
        setOpportunites(response.data || []);
        showNotification('Opportunité supprimée avec succès', 'success');
      } catch (error) {
        console.error('Erreur lors de la suppression:', error);
        showNotification('Erreur lors de la suppression', 'error');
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
        <h3 className="text-lg font-medium text-gray-900 dark:text-white">Gestion des Offres</h3>
        <button
          onClick={() => {
            closeAllModals();
            setShowOpportuniteModal(true);
          }}
          className="bg-white border-2 border-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:border-gray-400 hover:shadow-md transition flex items-center gap-2"
        >
          <span>🤝</span> + Nouvelle offre
        </button>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="overflow-x-auto max-h-96 lg:max-h-full overflow-y-auto border rounded-lg">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Titre</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Client</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Valeur</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Statut</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {Array.isArray(opportunites) && opportunites.map((opp) => (
                <tr key={opp.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900 dark:text-white">{opp.titre}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">{opp.description?.substring(0, 50)}...</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900 dark:text-white">{getClientName(opp.client_id)}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-green-600 dark:text-green-400">${opp.valeur_estimee || 0}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      opp.statut === 'gagnee' ? 'bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100' :
                      opp.statut === 'perdue' ? 'bg-red-100 text-red-800 dark:bg-red-800 dark:text-red-100' :
                      opp.statut === 'en_negociation' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-800 dark:text-yellow-100' :
                      'bg-blue-100 text-blue-800 dark:bg-blue-800 dark:text-blue-100'
                    }`}>
                      {opp.statut === 'gagnee' ? '✅ Gagnée' :
                       opp.statut === 'perdue' ? '❌ Perdue' :
                       opp.statut === 'en_negociation' ? '🤝 En négociation' : '📝 Nouveau'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                    <button
                      onClick={() => {
                        setSelectedOpportuniteDetails(opp);
                        setShowOpportuniteDetailsModal(true);
                      }}
                      className="text-blue-600 hover:text-blue-900 dark:text-blue-400"
                    >👁️ Voir</button>
                    <button
                      onClick={() => handleDeleteOpportunite(opp)}
                      className="text-red-600 hover:text-red-900 dark:text-red-400"
                    >🗑️ Supprimer</button>
                  </td>
                </tr>
              ))}
              {(!Array.isArray(opportunites) || opportunites.length === 0) && (
                <tr>
                  <td colSpan="5" className="px-6 py-4 text-center text-gray-500 dark:text-gray-400">Aucune offre enregistrée</td>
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
