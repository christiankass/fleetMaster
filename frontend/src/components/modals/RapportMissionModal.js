import React, { useEffect, useState } from 'react';
import ModalWrapper from './ModalWrapper';
import { ClipboardPen, FileCheck2, Trash2, Lock } from 'lucide-react';

const champ = 'w-full px-3 py-2 border border-gray-300 rounded-lg';
const aujourdhui = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const dateFr = (iso) => (iso ? new Date(`${String(iso).slice(0, 10)}T00:00:00`).toLocaleDateString('fr-FR') : '—');

// Dernier jour prévu de la mission : date de fin, sinon début + nombre de jours - 1 (comme le serveur)
export const finPrevueMission = (mission) => {
  if (mission?.date_fin) return String(mission.date_fin).slice(0, 10);
  if (!mission?.date_debut) return null;
  const d = new Date(`${String(mission.date_debut).slice(0, 10)}T00:00:00`);
  d.setDate(d.getDate() + Math.max(parseInt(mission.nombre_jours, 10) || 1, 1) - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const titreMission = (mission) => {
  const details = [mission.client_nom, mission.vehicule, mission.installation].filter(Boolean).join(' — ');
  return `${mission.titre}${details ? ` — ${details}` : ''}`;
};

// Rapport d'installation journalier : historique jour par jour + saisie du jour
export const RapportInstallationModal = ({ mission, utilisateur, peutGerer, onClose, onAjouter, onSupprimer }) => {
  const vide = { date: aujourdhui(), vehicule: '', travaux: '', observations: '' };
  const [form, setForm] = useState(vide);
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => { setForm({ ...vide, vehicule: mission?.vehicule || '' }); }, [mission?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!mission) return null;
  const rapports = [...(mission.rapports_installation || [])].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const cloturee = ['terminee', 'annulee'].includes(mission.statut);

  const valider = async (e) => {
    e.preventDefault();
    setEnvoi(true);
    const ok = await onAjouter(form);
    setEnvoi(false);
    if (ok) setForm({ ...vide, vehicule: form.vehicule });
  };

  return (
    <ModalWrapper isOpen onClose={onClose} title="Rapports d'installation" subtitle={titreMission(mission)}
      icon={<ClipboardPen size={20} aria-hidden="true" />} maxWidth="max-w-3xl">
      {cloturee ? (
        <p className="mb-4 text-sm text-gray-600 flex items-center"><Lock size={16} className="mr-2" aria-hidden="true" />Mission clôturée : plus de nouveau rapport d'installation.</p>
      ) : (
        <form onSubmit={valider} className="space-y-3 mb-6 border border-slate-200 rounded-xl p-4 bg-slate-50">
          <p className="text-sm font-medium text-slate-800">Rapport du jour</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-sm text-gray-700">Date *</label>
              <input type="date" required max={aujourdhui()} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={champ} />
            </div>
            <div className="space-y-1">
              <label className="block text-sm text-gray-700">Véhicule(s) / plaque(s)</label>
              <input type="text" value={form.vehicule} onChange={(e) => setForm({ ...form, vehicule: e.target.value })} className={champ} />
            </div>
          </div>
          <div className="space-y-1">
            <label className="block text-sm text-gray-700">Travaux réalisés *</label>
            <textarea required rows={4} value={form.travaux} onChange={(e) => setForm({ ...form, travaux: e.target.value })} className={champ}
              placeholder="Matériel installé, numéros de série / IMEI, carte SIM, emplacement, branchements, tests effectués…" />
          </div>
          <div className="space-y-1">
            <label className="block text-sm text-gray-700">Observations</label>
            <textarea rows={2} value={form.observations} onChange={(e) => setForm({ ...form, observations: e.target.value })} className={champ}
              placeholder="Difficultés, pièces manquantes, remarques du client…" />
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={envoi} className="inline-flex items-center px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50">
              <ClipboardPen size={16} className="mr-2" aria-hidden="true" />{envoi ? 'Enregistrement…' : 'Ajouter le rapport du jour'}
            </button>
          </div>
        </form>
      )}

      <p className="text-sm font-medium text-slate-800 mb-2">Historique ({rapports.length})</p>
      {rapports.length === 0 && !mission.rapport_installation && <p className="text-sm text-gray-500">Aucun rapport d'installation pour le moment.</p>}
      <div className="space-y-3">
        {rapports.map((r) => (
          <div key={r.id} className="border border-gray-200 rounded-lg p-3">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-semibold text-gray-900">{dateFr(r.date)}{r.vehicule ? ` — ${r.vehicule}` : ''}</p>
              {(peutGerer || r.auteur_id === utilisateur?.id) && !cloturee && (
                <button type="button" title="Supprimer ce rapport" aria-label="Supprimer ce rapport" onClick={() => onSupprimer(r)} className="text-red-600 hover:text-red-800"><Trash2 size={15} aria-hidden="true" /></button>
              )}
            </div>
            <p className="text-sm text-gray-800 whitespace-pre-wrap mt-1">{r.travaux}</p>
            {r.observations && <p className="text-sm text-gray-600 whitespace-pre-wrap mt-1"><span className="font-medium">Observations : </span>{r.observations}</p>}
            <p className="text-xs text-gray-400 mt-1">Par {r.auteur}</p>
          </div>
        ))}
        {mission.rapport_installation && (
          <div className="border border-dashed border-gray-300 rounded-lg p-3">
            <p className="text-xs text-gray-500 mb-1">Rapport saisi avant les rapports journaliers</p>
            <p className="text-sm text-gray-800 whitespace-pre-wrap">{mission.rapport_installation}</p>
          </div>
        )}
      </div>
    </ModalWrapper>
  );
};

// Rapport de mission (final) : à la fin de la mission, il la clôture
export const RapportMissionModal = ({ mission, onClose, onValider }) => {
  const [texte, setTexte] = useState('');
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => { setTexte(mission?.rapport_mission || ''); }, [mission?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!mission) return null;
  const nbJours = new Set((mission.rapports_installation || []).map((r) => r.date)).size;

  const valider = async (e) => {
    e.preventDefault();
    setEnvoi(true);
    const ok = await onValider(texte);
    setEnvoi(false);
    if (ok) onClose();
  };

  return (
    <ModalWrapper isOpen onClose={onClose} title="Rapport de mission" subtitle={titreMission(mission)}
      icon={<FileCheck2 size={20} aria-hidden="true" />} maxWidth="max-w-2xl">
      <form onSubmit={valider} className="space-y-4">
        <p className="text-sm text-gray-600">
          Bilan de toute la mission ({mission.nombre_jours || 1} jour(s) prévus, {nbJours} jour(s) avec un rapport d'installation).
          L'enregistrement <strong>clôture la mission</strong> (statut « Terminée »).
        </p>
        <div className="space-y-1">
          <label className="block text-sm font-medium text-gray-700">Rapport de mission *</label>
          <textarea required rows={10} value={texte} onChange={(e) => setTexte(e.target.value)} className={champ}
            placeholder="Objectifs atteints, nombre total de véhicules installés, difficultés rencontrées, matériel restant, remarques du client, suites à donner…" />
        </div>
        {mission.date_rapport && (
          <p className="text-xs text-gray-500">Rapport enregistré le {new Date(mission.date_rapport).toLocaleString('fr-FR')}{mission.rapport_par ? ` par ${mission.rapport_par}` : ''}</p>
        )}
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50">Annuler</button>
          <button type="submit" disabled={envoi} className="inline-flex items-center px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50">
            <FileCheck2 size={16} className="mr-2" aria-hidden="true" />{envoi ? 'Enregistrement…' : 'Enregistrer et clôturer la mission'}
          </button>
        </div>
      </form>
    </ModalWrapper>
  );
};

export default RapportMissionModal;
