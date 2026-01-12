import React from 'react';
import ModalWrapper from './ModalWrapper';
import { useApp } from '../../contexts/AppContext';
import { useLanguage } from '../../contexts/LanguageContext';

const ServiceModal = () => {
  const { t } = useLanguage();
  const {
    showServiceModal,
    setShowServiceModal,
    serviceForm,
    setServiceForm,
    editingService,
    setEditingService,
    categories,
    saveService
  } = useApp();

  const handleClose = () => {
    setShowServiceModal(false);
    setEditingService(null);
    setServiceForm({ nom: '', description: '', prix_usd: '', prix_fc: '', categorie: '', duree_estimee: '' });
  };

  if (!showServiceModal) return null;

  return (
    <ModalWrapper
      isOpen={showServiceModal}
      onClose={handleClose}
      title={editingService ? t('products.form.title.edit') : t('products.form.title.new')}
      subtitle={t('products.form.subtitle')}
      icon="⚙️"
      iconBg="bg-gradient-to-r from-green-500 to-teal-500"
      maxWidth="max-w-2xl"
    >
      <form onSubmit={saveService} className="space-y-4">
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">{t('products.form.name')} *</label>
          <input
            type="text"
            value={serviceForm.nom}
            onChange={(e) => setServiceForm({...serviceForm, nom: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
            required
          />
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">{t('products.form.description')}</label>
          <textarea
            value={serviceForm.description}
            onChange={(e) => setServiceForm({...serviceForm, description: e.target.value})}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">{t('products.form.priceUSD')} *</label>
            <input
              type="number"
              step="0.01"
              value={serviceForm.prix_usd}
              onChange={(e) => setServiceForm({...serviceForm, prix_usd: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">{t('products.form.priceFC')}</label>
            <input
              type="number"
              value={serviceForm.prix_fc}
              onChange={(e) => setServiceForm({...serviceForm, prix_fc: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">{t('products.form.category')}</label>
            <select
              value={serviceForm.categorie}
              onChange={(e) => setServiceForm({...serviceForm, categorie: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
            >
              <option value="">Sélectionner une catégorie</option>
              {Array.isArray(categories) && categories.map(cat => (
                <option key={cat.id} value={cat.nom}>{cat.nom}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">{t('products.form.duration')}</label>
            <input
              type="text"
              placeholder="ex: 2h"
              value={serviceForm.duree_estimee}
              onChange={(e) => setServiceForm({...serviceForm, duree_estimee: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
        </div>

        <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-gray-700">
          <button type="button" onClick={handleClose} className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">
            {t('btn.cancel')}
          </button>
          <button type="submit" className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600">
            💾 {editingService ? t('btn.update') : t('btn.save')}
          </button>
        </div>
      </form>
    </ModalWrapper>
  );
};

export default ServiceModal;
