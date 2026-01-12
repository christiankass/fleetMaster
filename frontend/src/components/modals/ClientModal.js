import React from 'react';
import ModalWrapper from './ModalWrapper';
import { useApp } from '../../contexts/AppContext';
import { useLanguage } from '../../contexts/LanguageContext';

const MARQUES_AUTOMOBILES = [
  "Acura", "Alfa Romeo", "Aston Martin", "Audi", "Bentley", "BMW", "Bugatti", "Buick",
  "Cadillac", "Chevrolet", "Chrysler", "Citroën", "Dacia", "Daewoo", "Daihatsu",
  "Dodge", "Ferrari", "Fiat", "Ford", "Genesis", "GMC", "Honda", "Hyundai", "Infiniti",
  "Isuzu", "Jaguar", "Jeep", "Kia", "Lamborghini", "Land Rover", "Lexus", "Lincoln",
  "Lotus", "Maserati", "Mazda", "McLaren", "Mercedes-Benz", "Mini", "Mitsubishi",
  "Nissan", "Opel", "Peugeot", "Porsche", "Ram", "Renault", "Rolls-Royce", "Saab",
  "Seat", "Skoda", "Subaru", "Suzuki", "Tesla", "Toyota", "Volkswagen", "Volvo"
];

const FORMULES_SERVICE = ["Basic", "Standard", "Premium"];

const ClientModal = () => {
  const { t } = useLanguage();
  const {
    showClientModal,
    setShowClientModal,
    clientForm,
    setClientForm,
    editingClient,
    setEditingClient,
    resetClientForm,
    saveClient
  } = useApp();

  const addVehicule = () => {
    setClientForm({
      ...clientForm,
      vehicules: [...clientForm.vehicules, { marque: '', modele: '', immatriculation: '', annee: '', formule: 'Basic' }]
    });
  };

  const removeVehicule = (index) => {
    const newVehicules = clientForm.vehicules.filter((_, i) => i !== index);
    setClientForm({ ...clientForm, vehicules: newVehicules });
  };

  const updateVehicule = (index, field, value) => {
    const newVehicules = [...clientForm.vehicules];
    newVehicules[index] = { ...newVehicules[index], [field]: value };
    setClientForm({ ...clientForm, vehicules: newVehicules });
  };

  const handleClose = () => {
    setShowClientModal(false);
    setEditingClient(null);
    resetClientForm();
  };

  if (!showClientModal) return null;

  return (
    <ModalWrapper
      isOpen={showClientModal}
      onClose={handleClose}
      title={editingClient ? t('clients.form.title.edit') : t('clients.form.title.new')}
      subtitle={t('clients.form.subtitle')}
      icon="👥"
      iconBg="bg-gradient-to-r from-purple-500 to-pink-500"
      maxWidth="max-w-4xl"
    >
      <form onSubmit={saveClient} className="space-y-6">
        {/* Informations personnelles */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">{t('clients.form.firstName')}</label>
            <input
              type="text"
              value={clientForm.nom}
              onChange={(e) => setClientForm({...clientForm, nom: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-700 dark:text-white"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">{t('clients.form.middleName')}</label>
            <input
              type="text"
              value={clientForm.postnom}
              onChange={(e) => setClientForm({...clientForm, postnom: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">{t('clients.form.lastName')}</label>
            <input
              type="text"
              value={clientForm.prenom}
              onChange={(e) => setClientForm({...clientForm, prenom: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
        </div>

        {/* Contact */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">{t('clients.form.email')} *</label>
            <input
              type="email"
              value={clientForm.email}
              onChange={(e) => setClientForm({...clientForm, email: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-700 dark:text-white"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">{t('clients.form.phone')}</label>
            <input
              type="tel"
              value={clientForm.telephone}
              onChange={(e) => setClientForm({...clientForm, telephone: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-700 dark:text-white"
            />
          </div>
        </div>

        {/* Adresse */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">{t('clients.form.address')}</label>
          <input
            type="text"
            value={clientForm.adresse}
            onChange={(e) => setClientForm({...clientForm, adresse: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-700 dark:text-white"
          />
        </div>

        {/* Véhicules */}
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">🚗 {t('clients.form.vehicles')}</h3>
            <button
              type="button"
              onClick={addVehicule}
              className="px-3 py-1 bg-purple-500 text-white rounded-lg hover:bg-purple-600 text-sm"
            >
              + Ajouter un véhicule
            </button>
          </div>

          {clientForm.vehicules && clientForm.vehicules.map((vehicule, index) => (
            <div key={index} className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg space-y-3">
              <div className="flex justify-between items-center">
                <span className="font-medium text-gray-900 dark:text-white">Véhicule {index + 1}</span>
                {clientForm.vehicules.length > 1 && (
                  <button type="button" onClick={() => removeVehicule(index)} className="text-red-500 hover:text-red-700">🗑️</button>
                )}
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <select
                  value={vehicule.marque}
                  onChange={(e) => updateVehicule(index, 'marque', e.target.value)}
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-600 dark:text-white"
                >
                  <option value="">Marque</option>
                  {MARQUES_AUTOMOBILES.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
                <input
                  type="text"
                  placeholder="Modèle"
                  value={vehicule.modele}
                  onChange={(e) => updateVehicule(index, 'modele', e.target.value)}
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-600 dark:text-white"
                />
                <input
                  type="text"
                  placeholder="Immatriculation"
                  value={vehicule.immatriculation}
                  onChange={(e) => updateVehicule(index, 'immatriculation', e.target.value)}
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-600 dark:text-white"
                />
                <select
                  value={vehicule.formule}
                  onChange={(e) => updateVehicule(index, 'formule', e.target.value)}
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-600 dark:text-white"
                >
                  {FORMULES_SERVICE.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
            </div>
          ))}
        </div>

        {/* Boutons */}
        <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-gray-700">
          <button type="button" onClick={handleClose} className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">
            {t('btn.cancel')}
          </button>
          <button type="submit" className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600">
            💾 {editingClient ? t('btn.update') : t('btn.save')}
          </button>
        </div>
      </form>
    </ModalWrapper>
  );
};

export default ClientModal;
