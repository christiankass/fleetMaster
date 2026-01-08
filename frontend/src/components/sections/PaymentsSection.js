import React from 'react';
import { useApp } from '../../contexts/AppContext';

const PaymentsSection = () => {
  const {
    paiements,
    searchPaiements,
    setSearchPaiements,
    closeAllModals,
    setShowPaiementModal,
    setSelectedPaiementDetails,
    setShowPaiementDetailsModal,
    apiCall,
    setPaiements,
    showNotification
  } = useApp();

  const filteredPaiements = Array.isArray(paiements) ? paiements.filter(paiement => {
    if (!searchPaiements) return true;
    const search = searchPaiements.toLowerCase();
    return (paiement.facture_numero && paiement.facture_numero.toLowerCase().includes(search)) ||
           (paiement.client_nom && paiement.client_nom.toLowerCase().includes(search));
  }) : [];

  const handleDeletePaiement = async (paiement) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer ce paiement ?')) {
      try {
        await apiCall('DELETE', `/api/paiements/${paiement.id}`);
        const response = await apiCall('GET', '/api/paiements');
        setPaiements(response.data || []);
        showNotification('Paiement supprimé avec succès', 'success');
      } catch (error) {
        console.error('Erreur lors de la suppression du paiement:', error);
        showNotification('Erreur lors de la suppression', 'error');
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white">Gestion des Paiements</h3>
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <div className="relative">
            <input
              type="text"
              placeholder="Rechercher un paiement..."
              value={searchPaiements}
              onChange={(e) => setSearchPaiements(e.target.value)}
              className="w-full sm:w-64 px-4 py-2 pl-10 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
            <svg className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <button
            onClick={() => {
              closeAllModals();
              setShowPaiementModal(true);
            }}
            className="bg-white border-2 border-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:border-gray-400 hover:shadow-md transition flex items-center gap-2"
          >
            <span>💰</span> + Nouveau paiement
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="overflow-x-auto max-h-96 lg:max-h-full overflow-y-auto border rounded-lg">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Facture</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Client</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Montant</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Mode</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {filteredPaiements.map((paiement) => (
                <tr key={paiement.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900 dark:text-white">{paiement.facture_numero}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900 dark:text-white">{paiement.client_nom || 'Non défini'}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-green-600 dark:text-green-400">
                      ${paiement.montant_usd} / {paiement.montant_fc?.toLocaleString()} FC
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200">
                      {paiement.mode_paiement}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                    {paiement.date_paiement ? new Date(paiement.date_paiement).toLocaleDateString('fr-FR') : 'Non défini'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                    <button
                      onClick={() => {
                        setSelectedPaiementDetails(paiement);
                        setShowPaiementDetailsModal(true);
                      }}
                      className="text-blue-600 hover:text-blue-900 dark:text-blue-400"
                    >👁️ Voir</button>
                    <button
                      onClick={() => handleDeletePaiement(paiement)}
                      className="text-red-600 hover:text-red-900 dark:text-red-400"
                    >🗑️ Supprimer</button>
                  </td>
                </tr>
              ))}
              {filteredPaiements.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-6 py-4 text-center text-gray-500 dark:text-gray-400">
                    {searchPaiements ? `Aucun paiement trouvé pour "${searchPaiements}"` : 'Aucun paiement enregistré'}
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

export default PaymentsSection;
