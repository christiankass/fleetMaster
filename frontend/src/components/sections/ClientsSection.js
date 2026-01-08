import React from 'react';
import { useApp } from '../../contexts/AppContext';
import { useLanguage } from '../../contexts/LanguageContext';

const ClientsSection = () => {
  const { t } = useLanguage();
  const {
    clients,
    searchClients,
    setSearchClients,
    closeAllModals,
    resetClientForm,
    setShowClientModal,
    setPrintClient,
    setShowPrintClientModal,
    apiCall,
    setClients,
    showNotification
  } = useApp();

  // Filtrage des clients
  const filteredClients = Array.isArray(clients) ? clients.filter(client => {
    if (!searchClients) return true;
    const search = searchClients.toLowerCase();
    const fullName = `${client.prenom || ''} ${client.nom || ''} ${client.postnom || ''}`.toLowerCase();
    return fullName.includes(search) || 
           (client.email && client.email.toLowerCase().includes(search)) ||
           (client.telephone && client.telephone.includes(search));
  }) : [];

  const handleDeleteClient = async (client) => {
    if (window.confirm(t('clients.deleteConfirm') || 'Êtes-vous sûr de vouloir supprimer ce client ?')) {
      try {
        await apiCall('DELETE', `/api/clients/${client.id}`);
        const response = await apiCall('GET', '/api/clients');
        setClients(response.data || []);
        showNotification(t('msg.clientDeleted') || 'Client supprimé', 'success');
      } catch (error) {
        console.error('Erreur lors de la suppression du client:', error);
        showNotification(t('msg.error') || 'Erreur', 'error');
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white">Gestion des clients</h3>
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          {/* Barre de recherche */}
          <div className="relative">
            <input
              type="text"
              placeholder="Rechercher un client..."
              value={searchClients}
              onChange={(e) => setSearchClients(e.target.value)}
              className="w-full sm:w-64 px-4 py-2 pl-10 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
            <svg className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <button 
            onClick={() => {
              closeAllModals();
              resetClientForm();
              setShowClientModal(true);
            }}
            className="bg-white border-2 border-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:border-gray-400 hover:shadow-md transition flex items-center gap-2"
          >
            <span>👥</span> {t('clients.add')}
          </button>
        </div>
      </div>

      {/* AFFICHAGE MOBILE : Cards empilées */}
      <div className="lg:hidden">
        <div className="space-y-4">
          {filteredClients.map((client) => (
            <div key={client.id || client.email || Math.random()} 
                 className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
              {/* Header de la card avec nom et avatar */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-3">
                  <div className="h-12 w-12 rounded-full bg-purple-500 flex items-center justify-center flex-shrink-0">
                    <span className="text-white font-bold text-lg">
                      {client.nom.charAt(0)}{client.prenom ? client.prenom.charAt(0) : ''}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                      {`${client.prenom || ''} ${client.nom} ${client.postnom || ''}`.trim()}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Client depuis {client.date_creation ? new Date(client.date_creation).toLocaleDateString('fr-FR') : 'Date inconnue'}
                    </p>
                  </div>
                </div>
                
                {/* Badge véhicules */}
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100">
                  {client.vehicules?.length || 0} véhicule(s)
                </span>
              </div>

              {/* Informations de contact */}
              <div className="space-y-2 mb-4">
                <div className="flex items-center space-x-2">
                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                  </svg>
                  <span className="text-sm text-gray-900 dark:text-white font-medium break-all">
                    {client.email}
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                  <span className="text-sm text-gray-600 dark:text-gray-300">
                    {client.telephone}
                  </span>
                </div>
              </div>

              {/* Boutons d'action */}
              <div className="flex space-x-3">
                <button
                  onClick={() => {
                    setPrintClient(client);
                    setShowPrintClientModal(true);
                  }}
                  className="flex-1 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 px-4 py-2 rounded-lg font-medium flex items-center justify-center space-x-2 hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
                >
                  <span>👁️ Voir</span>
                </button>
                <button
                  onClick={() => {
                    setPrintClient(client);
                    setShowPrintClientModal(true);
                  }}
                  className="bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 px-4 py-2 rounded-lg font-medium flex items-center justify-center hover:bg-green-100 dark:hover:bg-green-900/30 transition-colors"
                >
                  🖨️
                </button>
                <button
                  onClick={() => handleDeleteClient(client)}
                  className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 px-4 py-2 rounded-lg font-medium flex items-center justify-center hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
                >
                  🗑️
                </button>
              </div>
            </div>
          ))}
          {filteredClients.length === 0 && searchClients && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-8 text-center">
              <p className="text-gray-500 dark:text-gray-400">Aucun client trouvé pour "{searchClients}"</p>
            </div>
          )}
          {filteredClients.length === 0 && !searchClients && Array.isArray(clients) && clients.length === 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-8 text-center">
              <p className="text-gray-500 dark:text-gray-400">Aucun client enregistré</p>
            </div>
          )}
        </div>
      </div>

      {/* AFFICHAGE DESKTOP : Tableau classique */}
      <div className="hidden lg:block bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="overflow-x-auto max-h-96 lg:max-h-full overflow-y-auto border rounded-lg">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  {t('sales.client')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Contact
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Véhicules / Formules
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  {t('products.actions')}
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {filteredClients.map((client) => (
                <tr key={client.id || client.email || Math.random()} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="h-10 w-10 flex-shrink-0">
                        <div className="h-10 w-10 rounded-full bg-purple-500 flex items-center justify-center">
                          <span className="text-sm font-medium text-white">
                            {client.nom.charAt(0)}{client.prenom ? client.prenom.charAt(0) : ''}
                          </span>
                        </div>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {`${client.prenom || ''} ${client.nom} ${client.postnom || ''}`.trim()}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          Client depuis {client.date_creation ? new Date(client.date_creation).toLocaleDateString('fr-FR') : 'Date inconnue'}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900 dark:text-white">{client.email}</div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">{client.telephone || 'Non renseigné'}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-900 dark:text-white">
                      {client.vehicules && client.vehicules.length > 0 ? (
                        <div className="space-y-2">
                          <div className="flex items-center space-x-2">
                            <span className="text-gray-600 dark:text-gray-400">
                              🚗 {client.vehicules[0].marque} {client.vehicules[0].modele}
                              {client.vehicules.length > 1 && (
                                <span className="ml-2 px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded-full text-xs font-medium">
                                  +{client.vehicules.length - 1}
                                </span>
                              )}
                            </span>
                          </div>
                          {(() => {
                            const forfaits = Array.isArray(client.vehicules) ? 
                              client.vehicules.filter(v => v.formule).map(v => v.formule) : [];
                            const uniqueForfaits = [...new Set(forfaits)];
                            
                            if (uniqueForfaits.length > 0) {
                              return (
                                <div className="flex items-center space-x-2">
                                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                    uniqueForfaits[0] === 'Premium' ? 'bg-purple-100 dark:bg-purple-900 text-purple-800 dark:text-purple-200' :
                                    uniqueForfaits[0] === 'Standard' ? 'bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200' :
                                    'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
                                  }`}>
                                    📋 {uniqueForfaits[0]}
                                    {forfaits.length > 1 && (
                                      <span className="ml-1 px-1.5 py-0.5 bg-white dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-full text-xs">
                                        +{forfaits.length - 1}
                                      </span>
                                    )}
                                  </span>
                                </div>
                              );
                            }
                            return null;
                          })()}
                        </div>
                      ) : (
                        <span className="text-gray-500 dark:text-gray-400 italic">{t('msg.noVehicles')}</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                    <button
                      onClick={() => {
                        setPrintClient(client);
                        setShowPrintClientModal(true);
                      }}
                      className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
                      title="Voir la fiche client"
                    >
                      👁️ {t('btn.details')}
                    </button>
                    <button
                      onClick={() => {
                        setPrintClient(client);
                        setShowPrintClientModal(true);
                      }}
                      className="text-green-600 hover:text-green-900 dark:text-green-400 dark:hover:text-green-300"
                      title="Imprimer la fiche client"
                    >
                      🖨️ Imprimer
                    </button>
                    <button
                      onClick={() => handleDeleteClient(client)}
                      className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                    >
                      🗑️ {t('btn.delete')}
                    </button>
                  </td>
                </tr>
              ))}
              {filteredClients.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-6 py-4 text-center text-gray-500 dark:text-gray-400">
                    {searchClients ? `Aucun client trouvé pour "${searchClients}"` : t('msg.noClients')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ClientsSection;
