import React from 'react';
import { useApp } from '../../contexts/AppContext';
import { useLanguage } from '../../contexts/LanguageContext';

const ServicesSection = () => {
  const { t } = useLanguage();
  const {
    services,
    searchServices,
    setSearchServices,
    closeAllModals,
    setShowServiceModal,
    setShowCategoriesListModal,
    setCategories,
    setEditingService,
    setServiceForm,
    apiCall,
    setServices,
    showNotification
  } = useApp();

  // Filtrage des services
  const filteredServices = Array.isArray(services) ? services.filter(service => {
    if (!searchServices) return true;
    const search = searchServices.toLowerCase();
    return (service.nom && service.nom.toLowerCase().includes(search)) || 
           (service.categorie && service.categorie.toLowerCase().includes(search)) ||
           (service.description && service.description.toLowerCase().includes(search));
  }) : [];

  const loadCategories = async () => {
    try {
      const categoriesRes = await apiCall('GET', '/api/categories');
      setCategories(categoriesRes.data || categoriesRes || []);
    } catch (error) {
      console.error('Erreur lors du chargement des catégories:', error);
    }
  };

  const handleDeleteService = async (service) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer ce service ?')) {
      try {
        await apiCall('DELETE', `/api/services/${service.id}`);
        const response = await apiCall('GET', '/api/services');
        setServices(response.data || []);
        showNotification('Service supprimé avec succès', 'success');
      } catch (error) {
        console.error('Erreur lors de la suppression du service:', error);
        showNotification('Erreur lors de la suppression du service', 'error');
      }
    }
  };

  const handleEditService = async (service) => {
    await loadCategories();
    setEditingService(service);
    setServiceForm({
      nom: service.nom || '',
      description: service.description || '',
      prix_usd: service.prix_usd || '',
      prix_fc: service.prix_fc || '',
      categorie: service.categorie || '',
      duree_estimee: service.duree_estimee || ''
    });
    setShowServiceModal(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white">{t('products.title')}</h3>
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          {/* Barre de recherche */}
          <div className="relative">
            <input
              type="text"
              placeholder="Rechercher un service..."
              value={searchServices}
              onChange={(e) => setSearchServices(e.target.value)}
              className="w-full sm:w-64 px-4 py-2 pl-10 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
            <svg className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={async () => {
                await loadCategories();
                setShowCategoriesListModal(true);
              }}
              className="bg-white border-2 border-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:border-gray-400 hover:shadow-md transition flex items-center gap-2"
            >
              <span>📋</span> Catégories
            </button>
            <button 
              onClick={async () => {
                closeAllModals();
                await loadCategories();
                setShowServiceModal(true);
              }}
              className="bg-white border-2 border-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:border-gray-400 hover:shadow-md transition flex items-center gap-2"
            >
              <span>⚙️</span> + Service
            </button>
          </div>
        </div>
      </div>

      {/* AFFICHAGE : Tableau des Services */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="overflow-x-auto max-h-96 lg:max-h-full overflow-y-auto border rounded-lg">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  {t('products.service')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  {t('products.category')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  {t('products.priceUSD')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  {t('products.priceFC')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  {t('products.duration')}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  {t('products.actions')}
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {filteredServices.map((service) => (
                <tr key={service.id || service.nom || Math.random()} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-3 lg:px-6 py-4">
                    <div>
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {service.nom}
                      </div>
                      <div className="text-xs lg:text-sm text-gray-500 dark:text-gray-400 leading-relaxed max-w-xs lg:max-w-sm break-words">
                        {service.description || 'Aucune description disponible'}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200">
                      {service.categorie}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    ${service.prix_usd}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {service.prix_fc?.toLocaleString()} FC
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {service.duree_estimee ? `${service.duree_estimee}h` : 'Non définie'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                    <button
                      onClick={() => handleEditService(service)}
                      className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300"
                    >
                      ✏️ Modifier
                    </button>
                    <button
                      onClick={() => handleDeleteService(service)}
                      className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                    >
                      🗑️ Supprimer
                    </button>
                  </td>
                </tr>
              ))}
              {filteredServices.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-6 py-4 text-center text-gray-500 dark:text-gray-400">
                    {searchServices ? `Aucun service trouvé pour "${searchServices}"` : 'Aucun service enregistré'}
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

export default ServicesSection;
