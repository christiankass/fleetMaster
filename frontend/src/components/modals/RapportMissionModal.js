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

// Rapport d'installation journalier : historique jour par jour + saisie du jour.
// Véhicule, équipement et carte SIM viennent de la base (fiche client, affectations du technicien, cartes disponibles).
export const RapportInstallationModal = ({ mission, utilisateur, peutGerer, onClose, onAjouter, onSupprimer, onChargerDonnees }) => {
  const vide = { date: aujourdhui(), vehicule_choix: '', vehicule: '', plaque: '', affectation_equipement_id: '', quantite_installee: 1, simcard_id: '', travaux: '', observations: '' };
  const [form, setForm] = useState(vide);
  const [donnees, setDonnees] = useState(null);
  const [envoi, setEnvoi] = useState(false);

  const charger = async () => {
    if (!mission) return;
    setDonnees(await onChargerDonnees(mission));
  };

  useEffect(() => {
    setForm(vide);
    setDonnees(null);
    charger();
  }, [mission?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!mission) return null;
  const rapports = [...(mission.rapports_installation || [])].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const cloturee = ['terminee', 'annulee'].includes(mission.statut);
  const vehicules = donnees?.vehicules || [];
  const equipements = donnees?.equipements || [];
  const simcards = donnees?.simcards || [];
  const equipementChoisi = equipements.find((e) => e.affectation_id === form.affectation_equipement_id);
  const saisieLibre = form.vehicule_choix === 'autre' || (donnees && vehicules.length === 0);

  const valider = async (e) => {
    e.preventDefault();
    setEnvoi(true);
    const corps = {
      date: form.date,
      travaux: form.travaux,
      observations: form.observations,
      vehicule_index: !saisieLibre && form.vehicule_choix !== '' ? Number(form.vehicule_choix) : null,
      vehicule: saisieLibre ? form.vehicule : null,
      plaque: saisieLibre ? form.plaque : null,
      affectation_equipement_id: form.affectation_equipement_id || null,
      quantite_installee: Number(form.quantite_installee) || 1,
      simcard_id: form.simcard_id || null
    };
    const ok = await onAjouter(corps);
    setEnvoi(false);
    if (ok) {
      setForm({ ...vide, vehicule_choix: form.vehicule_choix });
      charger();
    }
  };

  const supprimer = async (r) => {
    await onSupprimer(r);
    charger();
  };

  return (
    <ModalWrapper isOpen onClose={onClose} title="Rapports d'installation" subtitle={titreMission(mission)}
      icon={<ClipboardPen size={20} aria-hidden="true" />} maxWidth="max-w-3xl">
      {cloturee ? (
        <p className="mb-4 text-sm text-gray-600 flex items-center"><Lock size={16} className="mr-2" aria-hidden="true" />Mission clôturée : plus de nouveau rapport d'installation.</p>
      ) : (
        <form onSubmit={valider} className="space-y-3 mb-6 border border-slate-200 rounded-xl p-4 bg-slate-50">
          <p className="text-sm font-medium text-slate-800">
            Rapport du jour{donnees?.client ? ` — client ${donnees.client}` : ''}{donnees?.technicien ? ` — technicien ${donnees.technicien}` : ''}
          </p>
          {!donnees && <p className="text-sm text-gray-500">Chargement des véhicules, équipements et cartes SIM…</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-sm text-gray-700">Date *</label>
              <input type="date" required max={aujourdhui()} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={champ} />
            </div>
            <div className="space-y-1">
              <label className="block text-sm text-gray-700">Véhicule du client *</label>
              {vehicules.length > 0 ? (
                <select required value={form.vehicule_choix} onChange={(e) => setForm({ ...form, vehicule_choix: e.target.value })} className={champ}>
                  <option value="">Choisir le véhicule</option>
                  {vehicules.map((v) => <option key={v.index} value={v.index}>{v.libelle}{v.plaque ? ` — ${v.plaque}` : ''}</option>)}
                  <option value="autre">Autre véhicule (absent de la fiche client)</option>
                </select>
              ) : (
                <p className="text-xs text-gray-500 py-2">{donnees ? 'Aucun véhicule dans la fiche du client : saisissez-le ci-dessous.' : '…'}</p>
              )}
            </div>
          </div>
          {saisieLibre && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-sm text-gray-700">Véhicule (marque, modèle) *</label>
                <input type="text" required value={form.vehicule} onChange={(e) => setForm({ ...form, vehicule: e.target.value })} className={champ} />
              </div>
              <div className="space-y-1">
                <label className="block text-sm text-gray-700">Plaque *</label>
                <input type="text" required value={form.plaque} onChange={(e) => setForm({ ...form, plaque: e.target.value })} className={champ} />
              </div>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1 sm:col-span-2">
              <label className="block text-sm text-gray-700">Équipement installé</label>
              <select value={form.affectation_equipement_id} onChange={(e) => setForm({ ...form, affectation_equipement_id: e.target.value, quantite_installee: 1 })} className={champ}>
                <option value="">Aucun équipement installé</option>
                {equipements.map((e) => (
                  <option key={e.affectation_id} value={e.affectation_id}>{e.nom}{e.numero_serie ? ` — N° ${e.numero_serie}` : ''} ({e.quantite} en main)</option>
                ))}
              </select>
              {donnees && equipements.length === 0 && <p className="text-xs text-amber-700">Aucun équipement n'est affecté au technicien de cette mission (menu Outils → Équipements).</p>}
            </div>
            <div className="space-y-1">
              <label className="block text-sm text-gray-700">Quantité</label>
              <input type="number" min="1" max={equipementChoisi?.quantite || 1} disabled={!equipementChoisi} value={form.quantite_installee}
                onChange={(e) => setForm({ ...form, quantite_installee: e.target.value })} className={`${champ} disabled:bg-gray-100`} />
            </div>
          </div>
          <div className="space-y-1">
            <label className="block text-sm text-gray-700">Carte SIM installée</label>
            <select value={form.simcard_id} onChange={(e) => setForm({ ...form, simcard_id: e.target.value })} className={champ}>
              <option value="">Aucune carte SIM installée</option>
              {simcards.map((s) => <option key={s.id} value={s.id}>{s.numero} — {s.operateur}{s.iccid ? ` — ICCID ${s.iccid}` : ''}</option>)}
            </select>
            {donnees && simcards.length === 0 && <p className="text-xs text-amber-700">Aucune carte SIM active et libre (menu Cartes SIM).</p>}
          </div>
          <div className="space-y-1">
            <label className="block text-sm text-gray-700">Travaux réalisés *</label>
            <textarea required rows={3} value={form.travaux} onChange={(e) => setForm({ ...form, travaux: e.target.value })} className={champ}
              placeholder="Emplacement du traceur, branchements, tests effectués (moteur coupé, GPS, alertes)…" />
          </div>
          <div className="space-y-1">
            <label className="block text-sm text-gray-700">Observations</label>
            <textarea rows={2} value={form.observations} onChange={(e) => setForm({ ...form, observations: e.target.value })} className={champ}
              placeholder="Difficultés, pièces manquantes, remarques du client…" />
          </div>
          <p className="text-xs text-gray-500">L'équipement installé sort du stock du technicien ; la carte SIM est rattachée au véhicule.</p>
          <div className="flex justify-end">
            <button type="submit" disabled={envoi || !donnees} className="inline-flex items-center px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50">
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
              <p className="text-sm font-semibold text-gray-900">{dateFr(r.date)}{r.vehicule ? ` — ${r.vehicule}` : ''}{r.plaque ? ` (${r.plaque})` : ''}</p>
              {(peutGerer || r.auteur_id === utilisateur?.id) && !cloturee && (
                <button type="button" title="Supprimer ce rapport (l'installation est annulée)" aria-label="Supprimer ce rapport" onClick={() => supprimer(r)} className="text-red-600 hover:text-red-800"><Trash2 size={15} aria-hidden="true" /></button>
              )}
            </div>
            {r.equipement && <p className="text-sm text-gray-700">Équipement : {r.equipement.quantite} × {r.equipement.nom}{r.equipement.numero_serie ? ` (N° ${r.equipement.numero_serie})` : ''}</p>}
            {r.simcard && <p className="text-sm text-gray-700">Carte SIM : {r.simcard.numero} — {r.simcard.operateur}</p>}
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
