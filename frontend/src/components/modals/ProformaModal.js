import React from 'react';
import ModalWrapper from './ModalWrapper';

const ProformaModal = ({
  isOpen,
  onClose,
  proformaForm,
  setProformaForm,
  clients,
  services,
  t,
  onSubmit
}) => {
  // Support both 'items' (App.js structure) and 'lignes' (legacy structure)
  const items = proformaForm.items || proformaForm.lignes || [];

  const addItem = () => {
    setProformaForm({
      ...proformaForm,
      items: [...items, { service_id: '', description: '', quantite: 1, prix_unitaire: 0 }]
    });
  };

  const removeItem = (index) => {
    const newItems = items.filter((_, i) => i !== index);
    setProformaForm({ ...proformaForm, items: newItems });
  };

  const updateItem = (index, field, value) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    
    if (field === 'service_id' && value) {
      const service = services.find(s => s.id === value);
      if (service) {
        newItems[index].description = service.nom;
        newItems[index].prix_unitaire = service.prix_usd || 0;
      }
    }
    setProformaForm({ ...proformaForm, items: newItems });
  };

  const calculateTotal = () => {
    return items.reduce((total, item) => total + ((item.quantite || 0) * (parseFloat(item.prix_unitaire) || 0)), 0);
  };

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      title="Nouvelle Proforma"
      subtitle="Créer une facture proforma"
      icon="📑"
      iconBg="bg-gradient-to-r from-green-500 to-teal-500"
      maxWidth="max-w-4xl"
    >
      <form onSubmit={onSubmit} className="space-y-6">
        {/* Client et Dates */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Client *</label>
            <select
              value={proformaForm.client_id}
              onChange={(e) => {
                const client = clients.find(c => c.id === e.target.value);
                setProformaForm({
                  ...proformaForm,
                  client_id: e.target.value,
                  client_nom: client ? `${client.prenom || ''} ${client.nom}`.trim() : ''
                });
              }}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
              required
            >
              <option value="">Sélectionner un client</option>
              {clients.map(client => (
                <option key={client.id} value={client.id}>{`${client.prenom || ''} ${client.nom}`.trim()}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Date d'émission</label>
            <input
              type="date"
              value={proformaForm.date_emission}
              onChange={(e) => setProformaForm({...proformaForm, date_emission: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Date de validité</label>
            <input
              type="date"
              value={proformaForm.date_validite}
              onChange={(e) => setProformaForm({...proformaForm, date_validite: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
        </div>

        {/* Lignes */}
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">Lignes de la proforma</h3>
            <button type="button" onClick={addLigne} className="px-3 py-1 bg-green-500 text-white rounded-lg hover:bg-green-600 text-sm">+ Ajouter</button>
          </div>

          {proformaForm.lignes.map((ligne, index) => (
            <div key={index} className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg space-y-3">
              <div className="flex justify-between items-center">
                <span className="font-medium text-gray-900 dark:text-white">Ligne {index + 1}</span>
                {proformaForm.lignes.length > 1 && (
                  <button type="button" onClick={() => removeLigne(index)} className="text-red-500 hover:text-red-700">🗑️</button>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <select value={ligne.service_id} onChange={(e) => updateLigne(index, 'service_id', e.target.value)} className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-600 dark:text-white">
                  <option value="">Service</option>
                  {services.map(s => <option key={s.id} value={s.id}>{s.nom} (${s.prix_usd})</option>)}
                </select>
                <input type="text" placeholder="Description" value={ligne.description} onChange={(e) => updateLigne(index, 'description', e.target.value)} className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-600 dark:text-white" />
                <input type="number" placeholder="Qté" value={ligne.quantite} onChange={(e) => updateLigne(index, 'quantite', parseInt(e.target.value) || 1)} className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-600 dark:text-white" min="1" />
                <input type="number" placeholder="Prix" value={ligne.prix_unitaire} onChange={(e) => updateLigne(index, 'prix_unitaire', parseFloat(e.target.value) || 0)} className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-600 dark:text-white" step="0.01" />
              </div>
            </div>
          ))}
        </div>

        {/* Total */}
        <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg flex justify-between items-center">
          <span className="text-lg font-medium text-gray-900 dark:text-white">Total</span>
          <span className="text-2xl font-bold text-green-600 dark:text-green-400">${calculateTotal().toFixed(2)}</span>
        </div>

        {/* Notes */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Notes</label>
          <textarea value={proformaForm.notes} onChange={(e) => setProformaForm({...proformaForm, notes: e.target.value})} rows={2} className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-green-500 focus:border-green-500 dark:bg-gray-700 dark:text-white" />
        </div>

        {/* Boutons */}
        <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-gray-700">
          <button type="button" onClick={onClose} className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">Annuler</button>
          <button type="submit" className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600">💾 Enregistrer</button>
        </div>
      </form>
    </ModalWrapper>
  );
};

export default ProformaModal;
