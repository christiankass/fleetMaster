import React from 'react';
import ModalWrapper from './ModalWrapper';
import { useApp } from '../../contexts/AppContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { Trash2, Users, Car } from 'lucide-react';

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
 vehicules: [...clientForm.vehicules, { marque: '', modele: '', numero_chassis: '', plaque: '', formule: 'Basic' }]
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
 icon={<Users size={20} aria-hidden="true" />}
 iconBg=" bg-slate-500 "
 maxWidth="max-w-4xl"
 >
 <form onSubmit={saveClient} className="space-y-6">
 {/* Informations personnelles */}
 <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">{t('clients.form.firstName')} *</label>
 <input
 type="text"
 value={clientForm.nom}
 onChange={(e) => setClientForm({...clientForm, nom: e.target.value})}
 className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-slate-900 focus:border-slate-900 "
 required
 />
 </div>
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">{t('clients.form.middleName')}</label>
 <input
 type="text"
 value={clientForm.postnom}
 onChange={(e) => setClientForm({...clientForm, postnom: e.target.value})}
 className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-slate-900 focus:border-slate-900 "
 />
 </div>
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">{t('clients.form.lastName')}</label>
 <input
 type="text"
 value={clientForm.prenom}
 onChange={(e) => setClientForm({...clientForm, prenom: e.target.value})}
 className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-slate-900 focus:border-slate-900 "
 />
 </div>
 </div>

 {/* Contact */}
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">{t('clients.form.email')} *</label>
 <input
 type="email"
 value={clientForm.email}
 onChange={(e) => setClientForm({...clientForm, email: e.target.value})}
 className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-slate-900 focus:border-slate-900 "
 required
 />
 </div>
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">{t('clients.form.phone')}</label>
 <input
 type="tel"
 value={clientForm.telephone}
 onChange={(e) => setClientForm({...clientForm, telephone: e.target.value})}
 className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-slate-900 focus:border-slate-900 "
 />
 </div>
 </div>

 {/* Adresse */}
 <div className="space-y-2">
 <label className="block text-sm font-medium text-gray-700 ">{t('clients.form.address')}</label>
 <input
 type="text"
 value={clientForm.adresse}
 onChange={(e) => setClientForm({...clientForm, adresse: e.target.value})}
 className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-slate-900 focus:border-slate-900 "
 />
 </div>

 {/* Véhicules */}
 <div className="space-y-4">
 <div className="flex justify-between items-center">
 <h3 className="text-lg font-medium text-gray-900 flex items-center"><Car size={18} className="mr-2" aria-hidden="true" />{t('clients.form.vehicles')}</h3>
 <button
 type="button"
 onClick={addVehicule}
 className="px-3 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm inline-flex items-center gap-1"
 >
 <Car size={14} aria-hidden="true" /> Ajouter un véhicule
 </button>
 </div>

 {clientForm.vehicules && clientForm.vehicules.map((vehicule, index) => (
 <div key={index} className="p-4 bg-gray-50 rounded-lg space-y-3">
 <div className="flex justify-between items-center">
 <span className="font-medium text-gray-900 ">Véhicule {index + 1}</span>
 {clientForm.vehicules.length > 1 && (
 <button title="Supprimer" aria-label="Supprimer" type="button" onClick={() => removeVehicule(index)} className="text-red-500 hover:text-red-700"><Trash2 size={16} aria-hidden="true" /></button>
 )}
 </div>
 <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
 <select
 value={vehicule.marque}
 onChange={(e) => updateVehicule(index, 'marque', e.target.value)}
 className="px-3 py-2 border border-gray-300 rounded-lg "
 >
 <option value="">Marque</option>
 {MARQUES_AUTOMOBILES.map(m => <option key={m} value={m}>{m}</option>)}
 </select>
 <input
 type="text"
 placeholder="Modèle"
 value={vehicule.modele}
 onChange={(e) => updateVehicule(index, 'modele', e.target.value)}
 className="px-3 py-2 border border-gray-300 rounded-lg "
 />
 <input
 type="text"
 placeholder="N° de châssis"
 value={vehicule.numero_chassis || ''}
 onChange={(e) => updateVehicule(index, 'numero_chassis', e.target.value)}
 className="px-3 py-2 border border-gray-300 rounded-lg "
 />
 <input
 type="text"
 placeholder="Immatriculation"
 value={vehicule.plaque || ''}
 onChange={(e) => updateVehicule(index, 'plaque', e.target.value)}
 className="px-3 py-2 border border-gray-300 rounded-lg "
 />
 <select
 value={vehicule.formule}
 onChange={(e) => updateVehicule(index, 'formule', e.target.value)}
 className="px-3 py-2 border border-gray-300 rounded-lg "
 >
 {FORMULES_SERVICE.map(f => <option key={f} value={f}>{f}</option>)}
 </select>
 </div>
 <label className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 text-sm text-gray-600">
 <span>Déjà abonné ? Prochain réabonnement le</span>
 <input
 type="date"
 value={(vehicule.date_reabonnement || '').slice(0, 10)}
 onChange={(e) => updateVehicule(index, 'date_reabonnement', e.target.value || null)}
 className="px-3 py-2 border border-gray-300 rounded-lg bg-white"
 />
 <span className="text-xs text-gray-500">Aucune facture n'est créée pour ce véhicule.</span>
 </label>
 </div>
 ))}
 </div>

 {/* Boutons */}
 <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 ">
 <button type="button" onClick={handleClose} className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 ">
 {t('btn.cancel')}
 </button>
 <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700">
 {editingClient ? t('btn.update') : t('btn.save')}
 </button>
 </div>
 </form>
 </ModalWrapper>
 );
};

export default ClientModal;
