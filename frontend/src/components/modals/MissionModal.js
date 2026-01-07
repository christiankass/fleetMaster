import React from 'react';
import ModalWrapper from './ModalWrapper';

const MissionModal = ({
  isOpen,
  onClose,
  missionForm,
  setMissionForm,
  editingMission,
  clients,
  users,
  outils,
  t,
  onSubmit
}) => {
  const techniciens = users?.filter(u => u.role === 'technicien') || [];

  const toggleOutilSelection = (outilId) => {
    const currentOutils = missionForm.outils_assignes || [];
    if (currentOutils.includes(outilId)) {
      setMissionForm({...missionForm, outils_assignes: currentOutils.filter(id => id !== outilId)});
    } else {
      setMissionForm({...missionForm, outils_assignes: [...currentOutils, outilId]});
    }
  };

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={onClose}
      title={editingMission ? 'Modifier la mission' : 'Nouvelle mission'}
      subtitle="Planifier une intervention technique"
      icon="🎯"
      iconBg="bg-gradient-to-r from-blue-500 to-cyan-500"
      maxWidth="max-w-4xl"
    >
      <form onSubmit={onSubmit} className="space-y-6">
        {/* Titre */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Titre de la mission *</label>
          <input
            type="text"
            value={missionForm.titre}
            onChange={(e) => setMissionForm({...missionForm, titre: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
            required
          />
        </div>

        {/* Client et Technicien */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Client</label>
            <select
              value={missionForm.client_id}
              onChange={(e) => {
                const client = clients.find(c => c.id === e.target.value);
                setMissionForm({
                  ...missionForm,
                  client_id: e.target.value,
                  client_nom: client ? `${client.prenom || ''} ${client.nom}`.trim() : ''
                });
              }}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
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
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Technicien assigné *</label>
            <select
              value={missionForm.technicien_id}
              onChange={(e) => {
                const tech = techniciens.find(t => t.id === e.target.value);
                setMissionForm({
                  ...missionForm,
                  technicien_id: e.target.value,
                  technicien_nom: tech?.nom || '',
                  technicien_email: tech?.email || ''
                });
              }}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
              required
            >
              <option value="">Sélectionner un technicien</option>
              {techniciens.map(tech => (
                <option key={tech.id} value={tech.id}>{tech.nom} ({tech.email})</option>
              ))}
            </select>
          </div>
        </div>

        {/* Localisation */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Pays *</label>
            <input
              type="text"
              value={missionForm.pays}
              onChange={(e) => setMissionForm({...missionForm, pays: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Province/Région *</label>
            <input
              type="text"
              value={missionForm.province}
              onChange={(e) => setMissionForm({...missionForm, province: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
              required
            />
          </div>
        </div>

        {/* Dates et durée */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Date début *</label>
            <input
              type="date"
              value={missionForm.date_debut}
              onChange={(e) => setMissionForm({...missionForm, date_debut: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Date fin *</label>
            <input
              type="date"
              value={missionForm.date_fin}
              onChange={(e) => setMissionForm({...missionForm, date_fin: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Nombre de jours</label>
            <input
              type="number"
              value={missionForm.nombre_jours}
              onChange={(e) => setMissionForm({...missionForm, nombre_jours: parseInt(e.target.value) || 1})}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
              min="1"
            />
          </div>
        </div>

        {/* Statut */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Statut</label>
          <select
            value={missionForm.statut}
            onChange={(e) => setMissionForm({...missionForm, statut: e.target.value})}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
          >
            <option value="planifiee">📅 Planifiée</option>
            <option value="en_cours">🔄 En cours</option>
            <option value="terminee">✅ Terminée</option>
          </select>
        </div>

        {/* Outils */}
        {outils && outils.length > 0 && (
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Outils à emporter</label>
            <div className="max-h-40 overflow-y-auto border border-gray-300 dark:border-gray-600 rounded-lg p-2">
              {outils.map(outil => (
                <label key={outil.id} className="flex items-center space-x-2 p-2 hover:bg-gray-50 dark:hover:bg-gray-700 rounded cursor-pointer">
                  <input
                    type="checkbox"
                    checked={(missionForm.outils_assignes || []).includes(outil.id)}
                    onChange={() => toggleOutilSelection(outil.id)}
                    className="rounded border-gray-300 text-blue-500 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">{outil.nom} (Stock: {outil.quantite_stock})</span>
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Description */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Description</label>
          <textarea
            value={missionForm.description}
            onChange={(e) => setMissionForm({...missionForm, description: e.target.value})}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
          />
        </div>

        {/* Boutons */}
        <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-gray-700">
          <button type="button" onClick={onClose} className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">Annuler</button>
          <button type="submit" className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600">💾 {editingMission ? 'Mettre à jour' : 'Enregistrer'}</button>
        </div>
      </form>
    </ModalWrapper>
  );
};

export default MissionModal;
