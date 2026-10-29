import React, { useEffect, useState } from 'react';
import { useApp } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { useConfirm } from '../../contexts/ConfirmContext';
import { peutAgir } from '../../constants/droits';
import { Cpu } from 'lucide-react';

const SimCardsSection = () => {
 const confirmer = useConfirm();
 const { user: utilisateurConnecte } = useAuth();
 const estAdmin = ['admin'].includes(utilisateurConnecte?.role);
 const peutGerer = peutAgir(utilisateurConnecte, ['admin', 'manager'], 'simcards');
 // Le technicien enregistre les cartes SIM reçues sur le terrain (la modification reste à la gestion)
 const estTechnicien = utilisateurConnecte?.role === 'technicien';
 const peutEnregistrer = peutGerer || estTechnicien;
  const { simcards, simcardForm, setSimcardForm, saveSimcard, deleteSimcard, editingSimcard, setEditingSimcard, actionEnAttente, setActionEnAttente } = useApp();
  const [showForm, setShowForm] = useState(false);
  // Champs réservés à la gestion : le statut, et le véhicule (rempli par le rapport d'installation)
  const formulaireComplet = peutGerer || !!editingSimcard;

  const handleEdit = (sim) => {
    setEditingSimcard(sim);
    setSimcardForm(sim);
    setShowForm(true);
  };

  const handleAddNew = () => {
    setEditingSimcard(null);
    setSimcardForm({ numero: '', operateur: 'Vodacom', numero_puce_ccid: '', statut: 'Actif', forfait: '', date_activation: '', vehicule_affecte: '', notes: '' });
    setShowForm(true);
  };

  // Raccourci « SIM » de l'accueil : ouvrir le formulaire une fois la rubrique affichée
  useEffect(() => {
    if (actionEnAttente !== 'nouvelle-sim') return;
    setActionEnAttente(null);
    if (peutEnregistrer) handleAddNew();
  }, [actionEnAttente]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = async (e) => {
    e.preventDefault();
    const success = await saveSimcard(e);
    if (success) setShowForm(false);
  };

  return (
    <div className="p-0 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-6">
        <h2 className="titre-page">Gestion des Cartes SIM</h2>
        {peutEnregistrer && (<button onClick={handleAddNew} className="btn-action btn-violet"><Cpu size={16} aria-hidden="true" /> {estTechnicien ? 'Enregistrer une SIM' : 'Nouvelle SIM'}</button>)}
      </div>

      {showForm && (
        <div className="bg-white p-6 rounded-lg shadow-md mb-6">
          <h3 className="text-lg font-semibold mb-4">{editingSimcard ? 'Modifier la carte SIM' : estTechnicien ? 'Enregistrer une carte SIM' : 'Ajouter une carte SIM'}</h3>
          {!formulaireComplet && (
            <p className="text-sm text-gray-500 mb-4">La carte sera disponible dans vos rapports d'installation : le véhicule y sera rattaché à l'installation.</p>
          )}
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Numéro de téléphone</label>
              <input required type="text" value={simcardForm.numero} onChange={e => setSimcardForm({...simcardForm, numero: e.target.value})} className="w-full p-2 border rounded" placeholder="Ex: +243..." />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Opérateur</label>
              <select value={simcardForm.operateur} onChange={e => setSimcardForm({...simcardForm, operateur: e.target.value})} className="w-full p-2 border rounded">
                <option value="Vodacom">Vodacom</option>
                <option value="Airtel">Airtel</option>
                <option value="Orange">Orange</option>
                <option value="Africell">Africell</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Numéro de Puce / CCID</label>
              <input type="text" value={simcardForm.numero_puce_ccid} onChange={e => setSimcardForm({...simcardForm, numero_puce_ccid: e.target.value})} className="w-full p-2 border rounded" />
            </div>
            {formulaireComplet && (<div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Statut</label>
              <select value={simcardForm.statut} onChange={e => setSimcardForm({...simcardForm, statut: e.target.value})} className="w-full p-2 border rounded">
                <option value="Actif">Actif</option>
                <option value="Inactif">Inactif</option>
                <option value="Suspendu">Suspendu</option>
              </select>
            </div>)}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Forfait (Data)</label>
              <input type="text" value={simcardForm.forfait} onChange={e => setSimcardForm({...simcardForm, forfait: e.target.value})} className="w-full p-2 border rounded" placeholder="Ex: 5Go / mois" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date d'activation</label>
              <input type="date" value={simcardForm.date_activation} onChange={e => setSimcardForm({...simcardForm, date_activation: e.target.value})} className="w-full p-2 border rounded" />
            </div>
            {formulaireComplet && (<div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Véhicule Affecté (Plaque)</label>
              <input type="text" value={simcardForm.vehicule_affecte || ''} onChange={e => setSimcardForm({...simcardForm, vehicule_affecte: e.target.value})} className="w-full p-2 border rounded" />
            </div>)}
            <div className="md:col-span-2 lg:col-span-3">
              <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
              <textarea value={simcardForm.notes} onChange={e => setSimcardForm({...simcardForm, notes: e.target.value})} className="w-full p-2 border rounded" rows="2"></textarea>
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
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Numéro</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Opérateur</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Puce / CCID</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Véhicule</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {simcards.length === 0 ? (
              <tr><td colSpan="6" className="px-6 py-4 text-center text-gray-500">Aucune carte SIM trouvée.</td></tr>
            ) : simcards.map((sim) => (
              <tr key={sim.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  {sim.numero}
                  {sim.enregistre_par && <div className="text-xs text-gray-500">Enregistrée par {sim.enregistre_par}</div>}
                </td>
                <td className="px-6 py-4 whitespace-nowrap"><span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">{sim.operateur}</span></td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{sim.numero_puce_ccid || '-'}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${sim.statut === 'Actif' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {sim.statut}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{sim.vehicule_affecte || '-'}</td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  {peutGerer && (<button onClick={() => handleEdit(sim)} className="text-indigo-600 hover:text-indigo-900 mr-3">Modifier</button>)}
                  {estAdmin && (<button onClick={async () => { if (await confirmer({ titre: 'Supprimer cette carte SIM ?', message: 'Cette action est définitive.' })) deleteSimcard(sim.id); }} className="text-red-600 hover:text-red-900">Supprimer</button>)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default SimCardsSection;
