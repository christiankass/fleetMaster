import React from 'react';
import ModalWrapper from './ModalWrapper';

const FactureModal = ({
  isOpen,
  onClose,
  factureForm,
  setFactureForm,
  editingFacture,
  clients,
  services,
  t,
  onSubmit
}) => {
  // Support both 'items' (App.js structure) and 'lignes' (legacy structure)
  const items = factureForm.items || factureForm.lignes || [];

  const addItem = () => {
    setFactureForm({
      ...factureForm,
      items: [...items, { service_id: '', description: '', quantite: 1, prix_unitaire: 0 }]
    });
  };

  const removeItem = (index) => {
    const newItems = items.filter((_, i) => i !== index);
    setFactureForm({ ...factureForm, items: newItems });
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
    setFactureForm({ ...factureForm, items: newItems });
  };

  const calculateTotal = () => {
    return items.reduce((total, item) => {
      return total + ((item.quantite || 0) * (parseFloat(item.prix_unitaire) || 0));
    }, 0);
  };

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      title={editingFacture ? 'Modifier la Facture' : 'Nouvelle Facture'}
      subtitle="Créer une facture client"
      icon="📄"
      iconBg="bg-gradient-to-r from-purple-500 to-indigo-500"
      maxWidth="max-w-4xl"
    >
      <form onSubmit={onSubmit} className="space-y-6">
        {/* Client */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Client *</label>
            <select
              value={factureForm.client_id}
              onChange={(e) => {
                const client = clients.find(c => c.id === e.target.value);
                setFactureForm({
                  ...factureForm,
                  client_id: e.target.value,
                  client_nom: client ? `${client.prenom || ''} ${client.nom}`.trim() : ''
                });
              }}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-700 dark:text-white"
              required
            >
              <option value="">Sélectionner un client</option>
              {clients.map(client => (
                <option key={client.id} value={client.id}>
                  {`${client.prenom || ''} ${client.nom}`.trim()}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Date d'émission</label>
            <input
              type="date"
              value={factureForm.date_emission}
              onChange={(e) => setFactureForm({...factureForm, date_emission: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
        </div>

        {/* Lignes de facture */}
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">Lignes de facture</h3>
            <button
              type="button"
              onClick={addItem}
              className="px-3 py-1 bg-purple-500 text-white rounded-lg hover:bg-purple-600 text-sm"
            >
              + Ajouter une ligne
            </button>
          </div>

          {items.map((item, index) => (
            <div key={index} className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg space-y-3">
              <div className="flex justify-between items-center">
                <span className="font-medium text-gray-900 dark:text-white">Ligne {index + 1}</span>
                {items.length > 1 && (
                  <button type="button" onClick={() => removeItem(index)} className="text-red-500 hover:text-red-700">🗑️</button>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <select
                  value={item.service_id}
                  onChange={(e) => updateItem(index, 'service_id', e.target.value)}
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-600 dark:text-white"
                >
                  <option value="">Sélectionner un service</option>
                  {services.map(s => <option key={s.id} value={s.id}>{s.nom} (${s.prix_usd})</option>)}
                </select>
                <input
                  type="text"
                  placeholder="Description"
                  value={item.description}
                  onChange={(e) => updateItem(index, 'description', e.target.value)}
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-600 dark:text-white"
                />
                <input
                  type="number"
                  placeholder="Qté"
                  value={item.quantite}
                  onChange={(e) => updateItem(index, 'quantite', parseInt(e.target.value) || 1)}
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-600 dark:text-white"
                  min="1"
                />
                <input
                  type="number"
                  placeholder="Prix USD"
                  value={item.prix_unitaire}
                  onChange={(e) => updateItem(index, 'prix_unitaire', parseFloat(e.target.value) || 0)}
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-600 dark:text-white"
                  step="0.01"
                />
              </div>
              <div className="text-right text-sm text-gray-600 dark:text-gray-400">
                Sous-total: ${((item.quantite || 0) * (parseFloat(item.prix_unitaire) || 0)).toFixed(2)}
              </div>
            </div>
          ))}
        </div>

        {/* Total */}
        <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
          <div className="flex justify-between items-center">
            <span className="text-lg font-medium text-gray-900 dark:text-white">Total</span>
            <span className="text-2xl font-bold text-purple-600 dark:text-purple-400">${calculateTotal().toFixed(2)}</span>
          </div>
        </div>

        {/* Notes */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Notes</label>
          <textarea
            value={factureForm.notes}
            onChange={(e) => setFactureForm({...factureForm, notes: e.target.value})}
            rows={2}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-700 dark:text-white"
          />
        </div>

        {/* Boutons */}
        <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-gray-700">
          <button type="button" onClick={onClose} className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">Annuler</button>
          <button type="submit" className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600">💾 Enregistrer</button>
        </div>
      </form>
    </ModalWrapper>
  );
};

export default FactureModal;
