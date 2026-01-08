import React from 'react';
import { useApp } from '../../contexts/AppContext';

const FacturesSection = () => {
  const {
    factures,
    devis,
    proformas,
    searchFactures,
    setSearchFactures,
    selectedFactureTab,
    setSelectedFactureTab,
    closeAllModals,
    setShowFactureModal,
    setShowDevisModal,
    setShowProformaModal,
    setPrintFacture,
    setShowPrintModal,
    setSelectedFactureDetails,
    setShowFactureDetailsModal,
    setSelectedDevisDetails,
    setShowDevisDetailsModal,
    apiCall,
    setFactures,
    setDevis,
    setProformas,
    showNotification
  } = useApp();

  // Filtrage des factures
  const filteredFactures = Array.isArray(factures) ? factures.filter(facture => {
    if (!searchFactures) return true;
    const search = searchFactures.toLowerCase();
    return (facture.numero && facture.numero.toLowerCase().includes(search)) || 
           (facture.client_nom && facture.client_nom.toLowerCase().includes(search));
  }) : [];

  // Filtrage des devis
  const filteredDevis = Array.isArray(devis) ? devis.filter(d => {
    if (!searchFactures) return true;
    const search = searchFactures.toLowerCase();
    return (d.numero && d.numero.toLowerCase().includes(search)) || 
           (d.client_nom && d.client_nom.toLowerCase().includes(search));
  }) : [];

  // Filtrage des proformas
  const filteredProformas = Array.isArray(proformas) ? proformas.filter(p => {
    if (!searchFactures) return true;
    const search = searchFactures.toLowerCase();
    return (p.numero && p.numero.toLowerCase().includes(search)) || 
           (p.client_nom && p.client_nom.toLowerCase().includes(search));
  }) : [];

  const handleDeleteFacture = async (facture) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cette facture ?')) {
      try {
        await apiCall('DELETE', `/api/factures/${facture.id}`);
        const response = await apiCall('GET', '/api/factures');
        setFactures(response.data || []);
        showNotification('Facture supprimée avec succès', 'success');
      } catch (error) {
        console.error('Erreur:', error);
        showNotification('Erreur lors de la suppression', 'error');
      }
    }
  };

  const handleDeleteDevis = async (devisItem) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer ce devis ?')) {
      try {
        await apiCall('DELETE', `/api/devis/${devisItem.id}`);
        const response = await apiCall('GET', '/api/devis');
        setDevis(response.data || []);
        showNotification('Devis supprimé avec succès', 'success');
      } catch (error) {
        console.error('Erreur:', error);
        showNotification('Erreur lors de la suppression', 'error');
      }
    }
  };

  const handleDeleteProforma = async (proforma) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer ce proforma ?')) {
      try {
        await apiCall('DELETE', `/api/proformas/${proforma.id}`);
        const response = await apiCall('GET', '/api/proformas');
        setProformas(response.data || []);
        showNotification('Proforma supprimé avec succès', 'success');
      } catch (error) {
        console.error('Erreur:', error);
        showNotification('Erreur lors de la suppression', 'error');
      }
    }
  };

  const getStatusBadge = (statut) => {
    const statusConfig = {
      'payee': { bg: 'bg-green-100 dark:bg-green-800', text: 'text-green-800 dark:text-green-100', label: '✅ Payée' },
      'en_attente': { bg: 'bg-yellow-100 dark:bg-yellow-800', text: 'text-yellow-800 dark:text-yellow-100', label: '⏳ En attente' },
      'annulee': { bg: 'bg-red-100 dark:bg-red-800', text: 'text-red-800 dark:text-red-100', label: '❌ Annulée' },
      'accepte': { bg: 'bg-green-100 dark:bg-green-800', text: 'text-green-800 dark:text-green-100', label: '✅ Accepté' },
      'refuse': { bg: 'bg-red-100 dark:bg-red-800', text: 'text-red-800 dark:text-red-100', label: '❌ Refusé' },
      'converti': { bg: 'bg-blue-100 dark:bg-blue-800', text: 'text-blue-800 dark:text-blue-100', label: '🔄 Converti' },
    };
    const config = statusConfig[statut] || { bg: 'bg-gray-100 dark:bg-gray-700', text: 'text-gray-800 dark:text-gray-200', label: statut };
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
        {config.label}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white">Gestion des factures, devis et proformas</h3>
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          {/* Barre de recherche */}
          <div className="relative">
            <input
              type="text"
              placeholder="Rechercher..."
              value={searchFactures}
              onChange={(e) => setSearchFactures(e.target.value)}
              className="w-full sm:w-64 px-4 py-2 pl-10 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
            <svg className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <div className="flex space-x-3">
            <button 
              onClick={() => { closeAllModals(); setShowFactureModal(true); }}
              className="bg-white border-2 border-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:border-gray-400 hover:shadow-md transition flex items-center gap-2"
            >
              <span>📄</span> + Facture
            </button>
            <button 
              onClick={() => { closeAllModals(); setShowDevisModal(true); }}
              className="bg-white border-2 border-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:border-gray-400 hover:shadow-md transition flex items-center gap-2"
            >
              <span>📋</span> + Devis
            </button>
            <button 
              onClick={() => { closeAllModals(); setShowProformaModal(true); }}
              className="bg-white border-2 border-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:border-gray-400 hover:shadow-md transition flex items-center gap-2"
            >
              <span>📑</span> + Proforma
            </button>
          </div>
        </div>
      </div>

      {/* Onglets Factures / Devis / Proforma */}
      <div className="flex space-x-4 border-b border-gray-200 dark:border-gray-700">
        <button
          onClick={() => setSelectedFactureTab('factures')}
          className={`pb-4 px-2 font-medium text-sm transition-colors ${
            selectedFactureTab === 'factures'
              ? 'border-b-2 border-purple-500 text-purple-600 dark:text-purple-400'
              : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
          }`}
        >
          📄 Factures ({filteredFactures.length})
        </button>
        <button
          onClick={() => setSelectedFactureTab('devis')}
          className={`pb-4 px-2 font-medium text-sm transition-colors ${
            selectedFactureTab === 'devis'
              ? 'border-b-2 border-blue-500 text-blue-600 dark:text-blue-400'
              : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
          }`}
        >
          📋 Devis ({filteredDevis.length})
        </button>
        <button
          onClick={() => setSelectedFactureTab('proformas')}
          className={`pb-4 px-2 font-medium text-sm transition-colors ${
            selectedFactureTab === 'proformas'
              ? 'border-b-2 border-green-500 text-green-600 dark:text-green-400'
              : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
          }`}
        >
          📑 Proformas ({filteredProformas.length})
        </button>
      </div>

      {/* Tableau des Factures */}
      {selectedFactureTab === 'factures' && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="overflow-x-auto max-h-96 lg:max-h-full overflow-y-auto border rounded-lg">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-100 dark:bg-gray-600">
                <tr>
                  <th className="px-3 lg:px-6 py-3 text-left text-xs font-bold text-gray-700 dark:text-gray-200 uppercase">Numéro</th>
                  <th className="px-3 lg:px-6 py-3 text-left text-xs font-bold text-gray-700 dark:text-gray-200 uppercase">Client</th>
                  <th className="px-3 lg:px-6 py-3 text-left text-xs font-bold text-gray-700 dark:text-gray-200 uppercase">Montant</th>
                  <th className="px-3 lg:px-6 py-3 text-left text-xs font-bold text-gray-700 dark:text-gray-200 uppercase">Statut</th>
                  <th className="px-3 lg:px-6 py-3 text-left text-xs font-bold text-gray-700 dark:text-gray-200 uppercase">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {filteredFactures.map((facture) => (
                  <tr key={facture.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">{facture.numero}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">{facture.client_nom}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-green-600 dark:text-green-400">
                        ${facture.montant_total_usd || facture.total_usd || 0}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">{getStatusBadge(facture.statut)}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {facture.date_emission ? new Date(facture.date_emission).toLocaleDateString('fr-FR') : 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      <button onClick={() => { setSelectedFactureDetails(facture); setShowFactureDetailsModal(true); }} className="text-blue-600 hover:text-blue-900 dark:text-blue-400">👁️</button>
                      <button onClick={() => { setPrintFacture(facture); setShowPrintModal(true); }} className="text-green-600 hover:text-green-900 dark:text-green-400">🖨️</button>
                      <button onClick={() => handleDeleteFacture(facture)} className="text-red-600 hover:text-red-900 dark:text-red-400">🗑️</button>
                    </td>
                  </tr>
                ))}
                {filteredFactures.length === 0 && (
                  <tr><td colSpan="6" className="px-6 py-4 text-center text-gray-500 dark:text-gray-400">Aucune facture trouvée</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tableau des Devis */}
      {selectedFactureTab === 'devis' && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="overflow-x-auto max-h-96 lg:max-h-full overflow-y-auto border rounded-lg">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-100 dark:bg-gray-600">
                <tr>
                  <th className="px-3 lg:px-6 py-3 text-left text-xs font-bold text-gray-700 dark:text-gray-200 uppercase">Numéro</th>
                  <th className="px-3 lg:px-6 py-3 text-left text-xs font-bold text-gray-700 dark:text-gray-200 uppercase">Client</th>
                  <th className="px-3 lg:px-6 py-3 text-left text-xs font-bold text-gray-700 dark:text-gray-200 uppercase">Montant</th>
                  <th className="px-3 lg:px-6 py-3 text-left text-xs font-bold text-gray-700 dark:text-gray-200 uppercase">Statut</th>
                  <th className="px-3 lg:px-6 py-3 text-left text-xs font-bold text-gray-700 dark:text-gray-200 uppercase">Validité</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {filteredDevis.map((devisItem) => (
                  <tr key={devisItem.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">{devisItem.numero}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">{devisItem.client_nom}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-blue-600 dark:text-blue-400">
                        ${devisItem.montant_total_usd || devisItem.total_usd || 0}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">{getStatusBadge(devisItem.statut)}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {devisItem.date_validite ? new Date(devisItem.date_validite).toLocaleDateString('fr-FR') : 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      <button onClick={() => { setSelectedDevisDetails(devisItem); setShowDevisDetailsModal(true); }} className="text-blue-600 hover:text-blue-900 dark:text-blue-400">👁️</button>
                      <button onClick={() => { setPrintFacture(devisItem); setShowPrintModal(true); }} className="text-green-600 hover:text-green-900 dark:text-green-400">🖨️</button>
                      <button onClick={() => handleDeleteDevis(devisItem)} className="text-red-600 hover:text-red-900 dark:text-red-400">🗑️</button>
                    </td>
                  </tr>
                ))}
                {filteredDevis.length === 0 && (
                  <tr><td colSpan="6" className="px-6 py-4 text-center text-gray-500 dark:text-gray-400">Aucun devis trouvé</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tableau des Proformas */}
      {selectedFactureTab === 'proformas' && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="overflow-x-auto max-h-96 lg:max-h-full overflow-y-auto border rounded-lg">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-100 dark:bg-gray-600">
                <tr>
                  <th className="px-3 lg:px-6 py-3 text-left text-xs font-bold text-gray-700 dark:text-gray-200 uppercase">Numéro</th>
                  <th className="px-3 lg:px-6 py-3 text-left text-xs font-bold text-gray-700 dark:text-gray-200 uppercase">Client</th>
                  <th className="px-3 lg:px-6 py-3 text-left text-xs font-bold text-gray-700 dark:text-gray-200 uppercase">Montant</th>
                  <th className="px-3 lg:px-6 py-3 text-left text-xs font-bold text-gray-700 dark:text-gray-200 uppercase">Statut</th>
                  <th className="px-3 lg:px-6 py-3 text-left text-xs font-bold text-gray-700 dark:text-gray-200 uppercase">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {filteredProformas.map((proforma) => (
                  <tr key={proforma.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">{proforma.numero}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">{proforma.client_nom}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-green-600 dark:text-green-400">
                        ${proforma.montant_total_usd || proforma.total_usd || 0}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">{getStatusBadge(proforma.statut)}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {proforma.date_emission ? new Date(proforma.date_emission).toLocaleDateString('fr-FR') : 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      <button onClick={() => { setPrintFacture(proforma); setShowPrintModal(true); }} className="text-green-600 hover:text-green-900 dark:text-green-400">🖨️</button>
                      <button onClick={() => handleDeleteProforma(proforma)} className="text-red-600 hover:text-red-900 dark:text-red-400">🗑️</button>
                    </td>
                  </tr>
                ))}
                {filteredProformas.length === 0 && (
                  <tr><td colSpan="6" className="px-6 py-4 text-center text-gray-500 dark:text-gray-400">Aucun proforma trouvé</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default FacturesSection;
