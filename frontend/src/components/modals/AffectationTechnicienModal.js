import React, { useEffect, useState } from 'react';
import ModalWrapper from './ModalWrapper';
import { UserPlus, Undo2, PackagePlus } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';

export const nomTechnicien = (t) => `${t?.prenom || ''} ${t?.nom || ''}`.trim() || t?.email || '';

const champ = 'w-full px-3 py-2 border border-gray-300 rounded-lg';

const Boutons = ({ onClose, envoi, desactive, icone: Icone, libelle }) => (
  <div className="flex justify-end gap-3 pt-2">
    <button type="button" onClick={onClose} className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50">Annuler</button>
    <button type="submit" disabled={envoi || desactive} className="inline-flex items-center px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50">
      <Icone size={16} className="mr-2" aria-hidden="true" />{libelle}
    </button>
  </div>
);

// Gère l'état d'envoi et ferme la fenêtre si l'action a réussi
const useEnvoi = (onValider, onClose) => {
  const [envoi, setEnvoi] = useState(false);
  const soumettre = (form) => async (e) => {
    e.preventDefault();
    setEnvoi(true);
    const ok = await onValider(form);
    setEnvoi(false);
    if (ok) onClose();
  };
  return [envoi, soumettre];
};

// Affecter une quantité d'un outil ou d'un équipement à un technicien
export const AffectationTechnicienModal = ({ cible, onClose, onValider }) => {
  const { users } = useApp();
  const techniciens = (Array.isArray(users) ? users : []).filter(u => u.role === 'technicien' && u.is_active !== false);
  const [form, setForm] = useState({ technicien_id: '', quantite: 1, date_retour_prevue: '', notes: '' });
  const [envoi, soumettre] = useEnvoi(onValider, onClose);

  useEffect(() => { setForm({ technicien_id: '', quantite: 1, date_retour_prevue: '', notes: '' }); }, [cible]);

  if (!cible) return null;
  const disponible = cible.disponible ?? 0;

  return (
    <ModalWrapper isOpen onClose={onClose} title="Affecter à un technicien" subtitle={cible.nom} icon={<UserPlus size={20} aria-hidden="true" />} maxWidth="max-w-lg">
      {techniciens.length === 0 ? (
        <p className="text-sm text-gray-600">
          Aucun technicien n'est enregistré. Créez d'abord un utilisateur avec le rôle « Technicien » dans Paramètres, onglet « Utilisateurs &amp; Sessions ».
        </p>
      ) : disponible < 1 ? (
        <p className="text-sm text-gray-600">Aucune unité disponible en stock : approvisionnez d'abord le stock ou enregistrez un retour.</p>
      ) : (
        <form onSubmit={soumettre(form)} className="space-y-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Technicien *</label>
            <select required value={form.technicien_id} onChange={(e) => setForm({ ...form, technicien_id: e.target.value })} className={champ}>
              <option value="">Sélectionner un technicien</option>
              {techniciens.map(t => <option key={t.id} value={t.id}>{nomTechnicien(t)} ({t.email})</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Quantité * <span className="text-gray-500 font-normal">({disponible} disponible{disponible > 1 ? 's' : ''})</span></label>
            <input type="number" required min="1" max={disponible} value={form.quantite}
              onChange={(e) => setForm({ ...form, quantite: e.target.value })} className={champ} />
          </div>
          {cible.type === 'outil' && (
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">Date de retour prévue</label>
              <input type="date" value={form.date_retour_prevue} onChange={(e) => setForm({ ...form, date_retour_prevue: e.target.value })} className={champ} />
            </div>
          )}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Notes</label>
            <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={champ} />
          </div>
          <Boutons onClose={onClose} envoi={envoi} icone={UserPlus} libelle="Affecter" />
        </form>
      )}
    </ModalWrapper>
  );
};

// Ajouter des unités au stock d'un outil ou d'un équipement
export const ApprovisionnementModal = ({ cible, onClose, onValider }) => {
  const [form, setForm] = useState({ quantite: 1, prix_unitaire_usd: '', fournisseur: '', notes: '' });
  const [envoi, soumettre] = useEnvoi(onValider, onClose);

  useEffect(() => {
    setForm({ quantite: 1, prix_unitaire_usd: cible?.prix ?? '', fournisseur: cible?.fournisseur || '', notes: '' });
  }, [cible]);

  if (!cible) return null;
  const quantite = parseInt(form.quantite, 10) || 0;
  const cout = quantite * (parseFloat(form.prix_unitaire_usd) || 0);

  return (
    <ModalWrapper isOpen onClose={onClose} title="Approvisionner le stock" subtitle={`${cible.nom} — stock actuel : ${cible.stock}`}
      icon={<PackagePlus size={20} aria-hidden="true" />} maxWidth="max-w-lg">
      <form onSubmit={soumettre(form)} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Quantité ajoutée *</label>
            <input type="number" required min="1" value={form.quantite} onChange={(e) => setForm({ ...form, quantite: e.target.value })} className={champ} />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Prix unitaire (USD)</label>
            <input type="number" min="0" step="0.01" value={form.prix_unitaire_usd} onChange={(e) => setForm({ ...form, prix_unitaire_usd: e.target.value })} className={champ} />
          </div>
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">Fournisseur</label>
          <input type="text" value={form.fournisseur} onChange={(e) => setForm({ ...form, fournisseur: e.target.value })} className={champ} />
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">Notes</label>
          <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={champ} />
        </div>
        <p className="text-sm text-gray-600">
          Nouveau stock : <strong>{cible.stock + quantite}</strong>{cout > 0 && <> — coût de l'achat : <strong>${cout.toFixed(2)}</strong></>}
        </p>
        <Boutons onClose={onClose} envoi={envoi} desactive={quantite < 1} icone={PackagePlus} libelle="Approvisionner" />
      </form>
    </ModalWrapper>
  );
};

// Enregistrer le retour d'un outil ou d'un équipement affecté
export const RetourModal = ({ retour, onClose, onValider }) => {
  const [form, setForm] = useState({ etat_retour: 'bon', notes_retour: '' });
  const [envoi, soumettre] = useEnvoi(onValider, onClose);

  useEffect(() => { setForm({ etat_retour: 'bon', notes_retour: '' }); }, [retour]);
  if (!retour) return null;
  const { type, affectation } = retour;
  const quantite = type === 'outil' ? affectation.quantite_affectee : (affectation.quantite ?? 1);
  const nom = type === 'outil' ? affectation.outil_nom : affectation.equipement_nom;

  return (
    <ModalWrapper isOpen onClose={onClose} title="Enregistrer un retour" subtitle={`${quantite} × ${nom} — ${affectation.technicien_nom}`}
      icon={<Undo2 size={20} aria-hidden="true" />} maxWidth="max-w-lg">
      <form onSubmit={soumettre(form)} className="space-y-4">
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">État au retour *</label>
          <select value={form.etat_retour} onChange={(e) => setForm({ ...form, etat_retour: e.target.value })} className={champ}>
            <option value="bon">Bon état (remis dans le stock disponible)</option>
            <option value="endommage">Endommagé</option>
            <option value="perdu">Perdu</option>
          </select>
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">Notes</label>
          <textarea rows={2} value={form.notes_retour} onChange={(e) => setForm({ ...form, notes_retour: e.target.value })} className={champ} />
        </div>
        <Boutons onClose={onClose} envoi={envoi} icone={Undo2} libelle="Enregistrer le retour" />
      </form>
    </ModalWrapper>
  );
};
