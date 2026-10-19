import React, { useEffect, useState } from 'react';
import { useApp } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { useConfirm } from '../../contexts/ConfirmContext';
import { peutAgir } from '../../constants/droits';
import { UserPlus } from 'lucide-react';

const ChauffeursSection = () => {
 const confirmer = useConfirm();
 const { user: utilisateurConnecte } = useAuth();
 const estAdmin = ['admin'].includes(utilisateurConnecte?.role);
 const peutGerer = peutAgir(utilisateurConnecte, ['admin', 'manager'], 'chauffeurs');
 // Le technicien enregistre les chauffeurs rencontrés à l'installation (la modification reste à la gestion)
 const estTechnicien = utilisateurConnecte?.role === 'technicien';
 const peutEnregistrer = peutGerer || estTechnicien;
  const { chauffeurs, chauffeurForm, setChauffeurForm, saveChauffeur, deleteChauffeur, editingChauffeur, setEditingChauffeur, actionEnAttente, setActionEnAttente } = useApp();
  const [showForm, setShowForm] = useState(false);

  const handleEdit = (chauff) => {
    setEditingChauffeur(chauff);
    setChauffeurForm(chauff);
    setShowForm(true);
  };

  const handleAddNew = () => {
    setEditingChauffeur(null);
    setChauffeurForm({ nom: '', prenom: '', numero_puce_demarrage: '', telephone: '', statut: 'Actif', vehicule_affecte: '' });
    setShowForm(true);
  };

  // Raccourci « Chauffeur » de l'accueil : ouvrir le formulaire une fois la rubrique affichée
  useEffect(() => {
    if (actionEnAttente !== 'nouveau-chauffeur') return;
    setActionEnAttente(null);
    if (peutEnregistrer) handleAddNew();
  }, [actionEnAttente]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = async (e) => {
    e.preventDefault();
    const success = await saveChauffeur(e);
    if (success) setShowForm(false);
  };

  return (
    <div className="p-0 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-6">
        <h2 className="titre-page">Gestion des Chauffeurs</h2>
        {peutEnregistrer && (<button onClick={handleAddNew} className="btn-action"><UserPlus size={16} aria-hidden="true" /> {estTechnicien ? 'Enregistrer un chauffeur' : 'Nouveau chauffeur'}</button>)}
      </div>

      {showForm && (
        <div className="bg-white p-6 rounded-lg shadow-md mb-6">
          <h3 className="text-lg font-semibold mb-4">{editingChauffeur ? 'Modifier le chauffeur' : estTechnicien ? 'Enregistrer un chauffeur' : 'Ajouter un chauffeur'}</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nom</label>
              <input required type="text" value={chauffeurForm.nom} onChange={e => setChauffeurForm({...chauffeurForm, nom: e.target.value})} className="w-full p-2 border rounded" placeholder="Nom" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Prénom</label>
              <input required type="text" value={chauffeurForm.prenom} onChange={e => setChauffeurForm({...chauffeurForm, prenom: e.target.value})} className="w-full p-2 border rounded" placeholder="Prénom" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Puce de démarrage (iButton/RFID)</label>
              <input required type="text" value={chauffeurForm.numero_puce_demarrage} onChange={e => setChauffeurForm({...chauffeurForm, numero_puce_demarrage: e.target.value})} className="w-full p-2 border rounded" placeholder="Numéro de puce" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Téléphone</label>
              <input type="text" value={chauffeurForm.telephone || ''} onChange={e => setChauffeurForm({...chauffeurForm, telephone: e.target.value})} className="w-full p-2 border rounded" placeholder="Numéro de contact" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Statut</label>
              <select value={chauffeurForm.statut} onChange={e => setChauffeurForm({...chauffeurForm, statut: e.target.value})} className="w-full p-2 border rounded">
                <option value="Actif">Actif</option>
                <option value="Inactif">Inactif</option>
                <option value="En Congé">En Congé</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Véhicule Affecté (Plaque)</label>
              <input type="text" value={chauffeurForm.vehicule_affecte || ''} onChange={e => setChauffeurForm({...chauffeurForm, vehicule_affecte: e.target.value})} className="w-full p-2 border rounded" placeholder="Plaque d'immatriculation" />
            </div>
            <div className="md:col-span-2 lg:col-span-3 flex justify-end gap-2 mt-2">
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 border rounded text-gray-600 hover:bg-gray-50">Annuler</button>
              <button type="submit" className="px-4 py-2 bg-slate-800 text-white rounded hover:bg-slate-700">Enregistrer</button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <table className="tableau-fiches min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Chauffeur</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Puce de Démarrage</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Téléphone</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Véhicule Affecté</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {chauffeurs.length === 0 ? (
              <tr><td colSpan="6" className="px-6 py-4 text-center text-gray-500">Aucun chauffeur trouvé.</td></tr>
            ) : chauffeurs.map((chauff) => (
              <tr key={chauff.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900">
                  {chauff.nom} {chauff.prenom}
                  {chauff.enregistre_par && <div className="text-xs font-normal text-gray-500">Enregistré par {chauff.enregistre_par}</div>}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 font-mono">{chauff.numero_puce_demarrage}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{chauff.telephone || '-'}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{chauff.vehicule_affecte || '-'}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${chauff.statut === 'Actif' ? 'bg-green-100 text-green-800' : chauff.statut === 'En Congé' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}`}>
                    {chauff.statut}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  {peutGerer && (<button onClick={() => handleEdit(chauff)} className="text-indigo-600 hover:text-indigo-900 mr-3">Modifier</button>)}
                  {estAdmin && (<button onClick={async () => { if (await confirmer({ titre: 'Supprimer ce chauffeur ?', message: 'Cette action est définitive.' })) deleteChauffeur(chauff.id); }} className="text-red-600 hover:text-red-900">Supprimer</button>)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ChauffeursSection;
