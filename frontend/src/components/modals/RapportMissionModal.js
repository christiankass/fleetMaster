import React, { useEffect, useState } from 'react';
import ModalWrapper from './ModalWrapper';
import { ClipboardPen } from 'lucide-react';

const champ = 'w-full px-3 py-2 border border-gray-300 rounded-lg';

// Saisie du rapport d'installation et du rapport de mission (technicien assigné, manager, admin)
const RapportMissionModal = ({ mission, onClose, onValider }) => {
  const [form, setForm] = useState({ rapport_installation: '', rapport_mission: '', statut: 'en_cours' });
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    if (mission) {
      setForm({
        rapport_installation: mission.rapport_installation || '',
        rapport_mission: mission.rapport_mission || '',
        statut: mission.statut === 'annulee' ? 'en_cours' : (mission.statut || 'en_cours')
      });
    }
  }, [mission]);

  if (!mission) return null;

  const valider = async (e) => {
    e.preventDefault();
    setEnvoi(true);
    const ok = await onValider(form);
    setEnvoi(false);
    if (ok) onClose();
  };

  const details = [mission.client_nom, mission.vehicule, mission.installation].filter(Boolean).join(' — ');
  return (
    <ModalWrapper isOpen onClose={onClose} title="Rapport de mission" subtitle={`${mission.titre}${details ? ` — ${details}` : ''}`}
      icon={<ClipboardPen size={20} aria-hidden="true" />} maxWidth="max-w-2xl">
      <form onSubmit={valider} className="space-y-4">
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">Rapport d'installation</label>
          <p className="text-xs text-gray-500">Matériel installé, numéros de série, emplacement, branchements, tests effectués (moteur coupé, GPS, alertes…).</p>
          <textarea rows={6} value={form.rapport_installation} onChange={(e) => setForm({ ...form, rapport_installation: e.target.value })} className={champ} />
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">Rapport de mission</label>
          <p className="text-xs text-gray-500">Déroulement, difficultés rencontrées, temps passé, remarques du client, suites à donner.</p>
          <textarea rows={6} value={form.rapport_mission} onChange={(e) => setForm({ ...form, rapport_mission: e.target.value })} className={champ} />
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">Statut de la mission</label>
          <select value={form.statut} onChange={(e) => setForm({ ...form, statut: e.target.value })} className={champ}>
            <option value="planifiee">Planifiée</option>
            <option value="en_cours">En cours</option>
            <option value="terminee">Terminée</option>
          </select>
        </div>
        {mission.date_rapport && (
          <p className="text-xs text-gray-500">
            Dernier rapport : {new Date(mission.date_rapport).toLocaleString('fr-FR')}{mission.rapport_par ? ` par ${mission.rapport_par}` : ''}
          </p>
        )}
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50">Annuler</button>
          <button type="submit" disabled={envoi} className="inline-flex items-center px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50">
            <ClipboardPen size={16} className="mr-2" aria-hidden="true" />{envoi ? 'Enregistrement…' : 'Enregistrer le rapport'}
          </button>
        </div>
      </form>
    </ModalWrapper>
  );
};

export default RapportMissionModal;
