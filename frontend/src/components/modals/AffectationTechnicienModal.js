import React, { useEffect, useState } from 'react';
import ModalWrapper from './ModalWrapper';
import { UserPlus, Undo2 } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';

export const nomTechnicien = (t) => `${t?.prenom || ''} ${t?.nom || ''}`.trim() || t?.email || '';

const champ = 'w-full px-3 py-2 border border-gray-300 rounded-lg';

// Affecter un outil (avec quantité) ou un équipement à un technicien
export const AffectationTechnicienModal = ({ cible, onClose, onValider }) => {
  const { users } = useApp();
  const techniciens = (Array.isArray(users) ? users : []).filter(u => u.role === 'technicien' && u.is_active !== false);
  const [form, setForm] = useState({ technicien_id: '', quantite: 1, date_retour_prevue: '', notes: '' });
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    setForm({ technicien_id: cible?.technicien_id || '', quantite: 1, date_retour_prevue: '', notes: '' });
  }, [cible]);

  if (!cible) return null;
  const estOutil = cible.type === 'outil';
  const disponible = cible.disponible ?? 0;

  const valider = async (e) => {
    e.preventDefault();
    setEnvoi(true);
    const ok = await onValider(form);
    setEnvoi(false);
    if (ok) onClose();
  };

  return (
    <ModalWrapper isOpen onClose={onClose} title="Affecter à un technicien" subtitle={cible.nom} icon={<UserPlus size={20} aria-hidden="true" />} maxWidth="max-w-lg">
      {techniciens.length === 0 ? (
        <p className="text-sm text-gray-600">
          Aucun technicien n'est enregistré. Créez d'abord un utilisateur avec le rôle « Technicien » dans Paramètres, onglet « Utilisateurs &amp; Sessions ».
        </p>
      ) : (
        <form onSubmit={valider} className="space-y-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Technicien *</label>
            <select required value={form.technicien_id} onChange={(e) => setForm({ ...form, technicien_id: e.target.value })} className={champ}>
              <option value="">Sélectionner un technicien</option>
              {techniciens.map(t => <option key={t.id} value={t.id}>{nomTechnicien(t)} ({t.email})</option>)}
            </select>
          </div>
          {estOutil && (
            <>
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">Quantité * <span className="text-gray-500 font-normal">({disponible} disponible{disponible > 1 ? 's' : ''})</span></label>
                <input type="number" required min="1" max={disponible} value={form.quantite}
                  onChange={(e) => setForm({ ...form, quantite: e.target.value })} className={champ} />
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">Date de retour prévue</label>
                <input type="date" value={form.date_retour_prevue} onChange={(e) => setForm({ ...form, date_retour_prevue: e.target.value })} className={champ} />
              </div>
            </>
          )}
          {!estOutil && cible.technicien_nom && (
            <p className="text-sm text-gray-600">Actuellement chez <strong>{cible.technicien_nom}</strong> : il lui sera retiré.</p>
          )}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Notes</label>
            <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={champ} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50">Annuler</button>
            <button type="submit" disabled={envoi || (estOutil && disponible < 1)}
              className="inline-flex items-center px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50">
              <UserPlus size={16} className="mr-2" aria-hidden="true" />Affecter
            </button>
          </div>
        </form>
      )}
    </ModalWrapper>
  );
};

// Enregistrer le retour d'un outil affecté
export const RetourOutilModal = ({ affectation, onClose, onValider }) => {
  const [form, setForm] = useState({ etat_retour: 'bon', notes_retour: '' });
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => { setForm({ etat_retour: 'bon', notes_retour: '' }); }, [affectation]);
  if (!affectation) return null;

  const valider = async (e) => {
    e.preventDefault();
    setEnvoi(true);
    const ok = await onValider(form);
    setEnvoi(false);
    if (ok) onClose();
  };

  return (
    <ModalWrapper isOpen onClose={onClose} title="Retour d'outil"
      subtitle={`${affectation.quantite_affectee} × ${affectation.outil_nom} — ${affectation.technicien_nom}`}
      icon={<Undo2 size={20} aria-hidden="true" />} maxWidth="max-w-lg">
      <form onSubmit={valider} className="space-y-4">
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">État au retour *</label>
          <select value={form.etat_retour} onChange={(e) => setForm({ ...form, etat_retour: e.target.value })} className={champ}>
            <option value="bon">Bon état (remis en stock)</option>
            <option value="endommage">Endommagé</option>
            <option value="perdu">Perdu</option>
          </select>
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">Notes</label>
          <textarea rows={2} value={form.notes_retour} onChange={(e) => setForm({ ...form, notes_retour: e.target.value })} className={champ} />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50">Annuler</button>
          <button type="submit" disabled={envoi} className="inline-flex items-center px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50">
            <Undo2 size={16} className="mr-2" aria-hidden="true" />Enregistrer le retour
          </button>
        </div>
      </form>
    </ModalWrapper>
  );
};
