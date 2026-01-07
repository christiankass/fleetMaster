import React from 'react';

const MissionDetailsModal = ({
  isOpen,
  mission,
  onClose
}) => {
  if (!isOpen || !mission) return null;

  const getStatusBadge = (statut) => {
    const styles = {
      terminee: 'bg-green-100 text-green-800',
      en_cours: 'bg-blue-100 text-blue-800',
      annulee: 'bg-red-100 text-red-800',
      planifiee: 'bg-yellow-100 text-yellow-800'
    };
    const labels = {
      terminee: '✅ Terminée',
      en_cours: '🔄 En cours',
      annulee: '❌ Annulée',
      planifiee: '📅 Planifiée'
    };
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[statut] || styles.planifiee}`}>
        {labels[statut] || '📅 Planifiée'}
      </span>
    );
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-3xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center space-x-3">
            <div className="h-10 w-10 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center">
              <span className="text-white text-lg">🎯</span>
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Détails de la Mission
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {mission.numero || mission.titre}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-2xl"
          >
            ×
          </button>
        </div>

        <div className="space-y-6">
          {/* Informations générales */}
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
              <span className="mr-2">📝</span>
              Informations générales
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Titre</p>
                <p className="text-gray-900 dark:text-white font-medium">{mission.titre}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Statut</p>
                {getStatusBadge(mission.statut)}
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Pays</p>
                <p className="text-gray-900 dark:text-white font-medium">{mission.pays}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Province</p>
                <p className="text-gray-900 dark:text-white font-medium">{mission.province}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Durée</p>
                <p className="text-gray-900 dark:text-white font-medium">{mission.nombre_jours} jour(s)</p>
              </div>
              {mission.client_nom && (
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Client</p>
                  <p className="text-gray-900 dark:text-white font-medium">{mission.client_nom}</p>
                </div>
              )}
            </div>
          </div>

          {/* Ressources & Équipements */}
          {(mission.installation || mission.equipement || mission.vehicule || mission.moto || mission.outil_installation) && (
            <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
                <span className="mr-2">🚗</span>
                Ressources & Équipements
              </h3>
              <div className="grid grid-cols-2 gap-4">
                {mission.installation && (
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Installation</p>
                    <p className="text-gray-900 dark:text-white">{mission.installation}</p>
                  </div>
                )}
                {mission.equipement && (
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Équipement</p>
                    <p className="text-gray-900 dark:text-white">{mission.equipement}</p>
                  </div>
                )}
                {mission.vehicule && (
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Véhicule</p>
                    <p className="text-gray-900 dark:text-white">{mission.vehicule}</p>
                  </div>
                )}
                {mission.moto && (
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Moto</p>
                    <p className="text-gray-900 dark:text-white">{mission.moto}</p>
                  </div>
                )}
                {mission.outil_installation && (
                  <div className="col-span-2">
                    <p className="text-sm text-gray-500 dark:text-gray-400">Outil d'installation</p>
                    <p className="text-gray-900 dark:text-white">{mission.outil_installation}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Rapports */}
          {(mission.rapport_installation || mission.rapport_mission || mission.autres) && (
            <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
                <span className="mr-2">📄</span>
                Rapports & Notes
              </h3>
              <div className="space-y-3">
                {mission.rapport_installation && (
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400 font-medium mb-1">Rapport d'installation</p>
                    <p className="text-gray-900 dark:text-white whitespace-pre-wrap">{mission.rapport_installation}</p>
                  </div>
                )}
                {mission.rapport_mission && (
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400 font-medium mb-1">Rapport de mission</p>
                    <p className="text-gray-900 dark:text-white whitespace-pre-wrap">{mission.rapport_mission}</p>
                  </div>
                )}
                {mission.autres && (
                  <div>
                    <p className="text-sm text-gray-500 dark:text-gray-400 font-medium mb-1">Autres informations</p>
                    <p className="text-gray-900 dark:text-white whitespace-pre-wrap">{mission.autres}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end mt-6">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-white rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};

export default MissionDetailsModal;
