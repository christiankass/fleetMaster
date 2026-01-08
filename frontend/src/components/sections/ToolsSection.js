import React from 'react';
import { useApp } from '../../contexts/AppContext';
import { useLanguage } from '../../contexts/LanguageContext';

const ToolsSection = () => {
  const { t } = useLanguage();
  const {
    outils,
    equipements,
    selectedOutilTab,
    setSelectedOutilTab,
    closeAllModals,
    setShowOutilModal,
    setShowEquipementModal,
    setEditingOutil,
    setOutilForm,
    setEditingEquipement,
    setEquipementForm,
    setPrintOutil,
    setShowPrintOutilModal,
    setPrintEquipement,
    setShowPrintEquipementModal,
    apiCall,
    setOutils,
    setEquipements,
    showNotification
  } = useApp();

  const handleDeleteOutil = async (outil) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cet outil ?')) {
      try {
        await apiCall('DELETE', `/api/outils/${outil.id}`);
        const response = await apiCall('GET', '/api/outils');
        setOutils(response.data || []);
        showNotification('Outil supprimé avec succès', 'success');
      } catch (error) {
        console.error('Erreur lors de la suppression:', error);
        showNotification('Erreur lors de la suppression', 'error');
      }
    }
  };

  const handleDeleteEquipement = async (equipement) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cet équipement ?')) {
      try {
        await apiCall('DELETE', `/api/equipements/${equipement.id}`);
        const response = await apiCall('GET', '/api/equipements');
        setEquipements(response.data || []);
        showNotification('Équipement supprimé avec succès', 'success');
      } catch (error) {
        console.error('Erreur lors de la suppression:', error);
        showNotification('Erreur lors de la suppression', 'error');
      }
    }
  };

  const handleEditOutil = (outil) => {
    setEditingOutil(outil);
    setOutilForm({
      nom: outil.nom || '',
      reference: outil.reference || '',
      quantite_stock: outil.quantite_stock || 0,
      prix_unitaire_usd: outil.prix_unitaire_usd || 0,
      etat: outil.etat || 'bon',
      description: outil.description || ''
    });
    setShowOutilModal(true);
  };

  const handleEditEquipement = (equipement) => {
    setEditingEquipement(equipement);
    setEquipementForm({
      nom: equipement.nom || '',
      numero_serie: equipement.numero_serie || '',
      marque: equipement.marque || '',
      modele: equipement.modele || '',
      date_acquisition: equipement.date_acquisition || '',
      etat: equipement.etat || 'bon',
      localisation: equipement.localisation || '',
      description: equipement.description || ''
    });
    setShowEquipementModal(true);
  };

  return (
    <div className="space-y-6">
      {/* En-tête avec titre et boutons */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">{t('tools.title')}</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm">Gestion des outils et équipements</p>
        </div>
        <div className="flex space-x-3">
          <button 
            onClick={() => {
              closeAllModals();
              setShowOutilModal(true);
            }}
            className="bg-white border-2 border-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:border-gray-400 hover:shadow-md transition flex items-center gap-2"
          >
            <span>🔧</span> Nouvel Outil
          </button>
          <button 
            onClick={() => {
              closeAllModals();
              setShowEquipementModal(true);
            }}
            className="bg-white border-2 border-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:border-gray-400 hover:shadow-md transition flex items-center gap-2"
          >
            <span>📦</span> Nouvel Équipement
          </button>
        </div>
      </div>

      {/* Onglets Outils / Équipements */}
      <div className="flex space-x-4 border-b border-gray-200 dark:border-gray-700">
        <button
          onClick={() => setSelectedOutilTab('outils')}
          className={`pb-4 px-2 font-medium text-sm transition-colors ${
            selectedOutilTab === 'outils'
              ? 'border-b-2 border-orange-500 text-orange-600 dark:text-orange-400'
              : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
          }`}
        >
          🔧 Outils
        </button>
        <button
          onClick={() => setSelectedOutilTab('equipements')}
          className={`pb-4 px-2 font-medium text-sm transition-colors ${
            selectedOutilTab === 'equipements'
              ? 'border-b-2 border-blue-500 text-blue-600 dark:text-blue-400'
              : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
          }`}
        >
          📦 Équipements
        </button>
      </div>

      {/* Contenu Outils */}
      {selectedOutilTab === 'outils' && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
          <div className="p-6">
            <div className="overflow-x-auto max-h-96 lg:max-h-full overflow-y-auto border rounded-lg">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Outil</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Stock</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Prix USD</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {Array.isArray(outils) && outils.map((outil) => (
                    <tr key={outil.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">{outil.nom}</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">Réf: {outil.reference}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{outil.quantite_stock}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">${outil.prix_unitaire_usd}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                        <button onClick={() => handleEditOutil(outil)} className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400">✏️</button>
                        <button onClick={() => { setPrintOutil(outil); setShowPrintOutilModal(true); }} className="text-green-600 hover:text-green-900 dark:text-green-400">🖨️</button>
                        <button onClick={() => handleDeleteOutil(outil)} className="text-red-600 hover:text-red-900 dark:text-red-400">🗑️</button>
                      </td>
                    </tr>
                  ))}
                  {(!Array.isArray(outils) || outils.length === 0) && (
                    <tr><td colSpan="4" className="px-6 py-4 text-center text-gray-500 dark:text-gray-400">Aucun outil enregistré</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Contenu Équipements */}
      {selectedOutilTab === 'equipements' && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
          <div className="p-6">
            <div className="overflow-x-auto max-h-96 lg:max-h-full overflow-y-auto border rounded-lg">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Équipement</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Marque/Modèle</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">État</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {Array.isArray(equipements) && equipements.map((equipement) => (
                    <tr key={equipement.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">{equipement.nom}</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">N°: {equipement.numero_serie}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{equipement.marque} {equipement.modele}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          equipement.etat === 'neuf' ? 'bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100' :
                          equipement.etat === 'bon' ? 'bg-blue-100 text-blue-800 dark:bg-blue-800 dark:text-blue-100' :
                          'bg-yellow-100 text-yellow-800 dark:bg-yellow-800 dark:text-yellow-100'
                        }`}>
                          {equipement.etat}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                        <button onClick={() => handleEditEquipement(equipement)} className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400">✏️</button>
                        <button onClick={() => { setPrintEquipement(equipement); setShowPrintEquipementModal(true); }} className="text-green-600 hover:text-green-900 dark:text-green-400">🖨️</button>
                        <button onClick={() => handleDeleteEquipement(equipement)} className="text-red-600 hover:text-red-900 dark:text-red-400">🗑️</button>
                      </td>
                    </tr>
                  ))}
                  {(!Array.isArray(equipements) || equipements.length === 0) && (
                    <tr><td colSpan="4" className="px-6 py-4 text-center text-gray-500 dark:text-gray-400">Aucun équipement enregistré</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ToolsSection;
