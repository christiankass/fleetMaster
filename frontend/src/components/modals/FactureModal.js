import React from 'react';
import ModalWrapper from './ModalWrapper';
import { useApp } from '../../contexts/AppContext';
import { useLanguage } from '../../contexts/LanguageContext';

const FactureModal = () => {
  const { t } = useLanguage();
  const {
    showFactureModal,
    setShowFactureModal,
    factureForm,
    setFactureForm,
    editingFacture,
    setEditingFacture,
    clients,
    services,
    saveFacture
  } = useApp();

  const handleClose = () => {
    setShowFactureModal(false);
    setEditingFacture(null);
    setFactureForm({ 
      client_id: '', items: [{ service_id: '', quantite: 1, prix_unitaire: '', description: '' }], 
      devise: 'USD', notes: '', numero: '' 
    });
  };

  const addItem = () => {
    setFactureForm({
      ...factureForm,
      items: [...factureForm.items, { service_id: '', quantite: 1, prix_unitaire: '', description: '' }]
    });
  };

  const removeItem = (index) => {
    const newItems = factureForm.items.filter((_, i) => i !== index);
    setFactureForm({ ...factureForm, items: newItems });
  };

  const updateItem = (index, field, value) => {
    const newItems = [...factureForm.items];
    newItems[index] = { ...newItems[index], [field]: value };
    
    if (field === 'service_id' && value) {
      const service = services.find(s => s.id === value);
      if (service) {
        newItems[index].prix_unitaire = factureForm.devise === 'USD' ? service.prix_usd : service.prix_fc;
        newItems[index].description = service.nom;
      }
    }
    
    setFactureForm({ ...factureForm, items: newItems });
  };

  if (!showFactureModal) return null;

  return (
    <ModalWrapper
      isOpen={showFactureModal}
      onClose={handleClose}
      title={editingFacture ? 'Modifier la facture' : 'Nouvelle facture'}
      subtitle="Créez ou modifiez une facture"
      icon="📄"
      iconBg="bg-gradient-to-r from-blue-500 to-indigo-500"
      maxWidth="max-w-4xl"
    >
      <form onSubmit={saveFacture} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Client *</label>
            <select
              value={factureForm.client_id}
              onChange={(e) => setFactureForm({...factureForm, client_id: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
              required
            >
              <option value="">Sélectionner un client</option>
              {Array.isArray(clients) && clients.map(client => (
                <option key={client.id} value={client.id}>
                  {client.prenom} {client.nom}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Devise</label>
            <select
              value={factureForm.devise}
              onChange={(e) => setFactureForm({...factureForm, devise: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
            >
              <option value="USD">USD</option>
              <option value="FC">FC</option>
            </select>
          </div>
        </div>

        {/* Items */}
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">Services</h3>
            <button type="button" onClick={addItem} className="px-3 py-1 bg-blue-500 text-white rounded-lg hover:bg-blue-600 text-sm">
              + Ajouter
            </button>
          </div>

          {factureForm.items.map((item, index) => (
            <div key={index} className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <div className="flex justify-between items-center mb-3">
                <span className="font-medium text-gray-900 dark:text-white">Ligne {index + 1}</span>
                {factureForm.items.length > 1 && (
                  <button type="button" onClick={() => removeItem(index)} className="text-red-500 hover:text-red-700">🗑️</button>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <select
                  value={item.service_id}
                  onChange={(e) => updateItem(index, 'service_id', e.target.value)}
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-600 dark:text-white"
                >
                  <option value="">Service</option>
                  {Array.isArray(services) && services.map(s => (
                    <option key={s.id} value={s.id}>{s.nom}</option>
                  ))}
                </select>
                <input
                  type="number"
                  placeholder="Quantité"
                  value={item.quantite}
                  onChange={(e) => updateItem(index, 'quantite', parseInt(e.target.value) || 1)}
                  min="1"
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-600 dark:text-white"
                />
                <input
                  type="number"
                  placeholder="Prix unitaire"
                  value={item.prix_unitaire}
                  onChange={(e) => updateItem(index, 'prix_unitaire', e.target.value)}
                  step="0.01"
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-600 dark:text-white"
                />
                <input
                  type="text"
                  placeholder="Description"
                  value={item.description}
                  onChange={(e) => updateItem(index, 'description', e.target.value)}
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-600 dark:text-white"
                />
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Notes</label>
          <textarea
            value={factureForm.notes}
            onChange={(e) => setFactureForm({...factureForm, notes: e.target.value})}
            rows={2}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white"
          />
        </div>

        <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-gray-700">
          <button type="button" onClick={handleClose} className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">
            {t('btn.cancel')}
          </button>
          <button type="submit" className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600">
            💾 {editingFacture ? t('btn.update') : t('btn.save')}
          </button>
        </div>
      </form>
    </ModalWrapper>
  );
};

export default FactureModal;
