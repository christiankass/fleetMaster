import React from 'react';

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
        className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              👤 Détails du client
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Informations complètes du client #{client.id}
            </p>
          </div>
          
          <div className="flex items-center space-x-3">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg transition flex items-center gap-2"
            >
              🖨️ Imprimer
            </button>
            <button
              onClick={onClose}
              className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              ✕
            </button>
          </div>
        </div>
        
        <div className="p-6 overflow-y-auto max-h-[70vh]">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Informations personnelles */}
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                <span className="mr-2">📋</span> Informations personnelles
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Nom complet:</span>
                  <span className="text-gray-900 dark:text-white font-medium">
                    {clientName || 'Non renseigné'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Email:</span>
                  <span className="text-gray-900 dark:text-white font-medium">
                    {client.email || 'Non renseigné'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Téléphone:</span>
                  <span className="text-gray-900 dark:text-white font-medium">
                    {client.telephone || 'Non renseigné'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Adresse:</span>
                  <span className="text-gray-900 dark:text-white font-medium text-right">
                    {client.adresse || 'Non renseignée'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Date d'inscription:</span>
                  <span className="text-gray-900 dark:text-white font-medium text-right">
                    {client.date_creation ? 
                      new Date(client.date_creation).toLocaleDateString('fr-FR') : 
                      'Non définie'
                    }
                  </span>
                </div>
              </div>
            </div>

            {/* Parc automobile */}
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                <span className="mr-2">🚗</span> Parc automobile
              </h3>
              <div className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Nombre de véhicules:</span>
                  <span className="text-green-600 dark:text-green-400 font-bold text-lg">
                    {client.vehicules ? client.vehicules.length : 0}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Forfaits actifs:</span>
                  <span className="text-purple-600 dark:text-purple-400 font-bold text-lg">
                    {client.vehicules ? client.vehicules.filter(v => v.formule).length : 0}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Statut client:</span>
                  <span className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300 px-2 py-1 rounded-full text-xs font-medium">
                    🌟 Actif
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Liste des véhicules */}
          {client.vehicules && client.vehicules.length > 0 && (
            <div className="mt-6 bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                <span className="mr-2">🚙</span> Détail des véhicules
              </h3>
              <div className="space-y-3">
                {Array.isArray(client.vehicules) && client.vehicules.map((vehicule, index) => (
                  <div key={index} className="bg-white dark:bg-gray-800 rounded-lg p-3 border border-gray-200 dark:border-gray-600">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <span className="font-medium text-gray-900 dark:text-white">
                          {vehicule.marque} {vehicule.modele}
                        </span>
                        {vehicule.plaque && (
                          <span className="ml-2 text-sm text-gray-500 dark:text-gray-400">
                            • {vehicule.plaque}
                          </span>
                        )}
                      </div>
                      {vehicule.formule && (
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          vehicule.formule === 'Premium' ? 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300' :
                          vehicule.formule === 'Standard' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300' :
                          'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300'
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
