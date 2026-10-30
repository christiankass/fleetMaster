import React, { useCallback, useEffect, useState } from 'react';
import { CalendarClock, Pencil } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { peutAgir } from '../../constants/droits';

// Statuts qu'on peut choisir en corrigeant un abonnement enregistré par erreur
const STATUTS = [
 { id: 'active', label: 'En cours' },
 { id: 'expired', label: 'Expiré' },
 { id: 'cancelled', label: 'Arrêté' },
];

const enCours = (a) => a.status === 'active' && a.end_date && new Date(a.end_date) > new Date();
const dateCourte = (d) => (d ? new Date(d).toLocaleDateString('fr-FR') : '—');
const pourChamp = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

// Abonnements des véhicules d'un client, avec correction du statut et de la date de fin
const AbonnementsClient = ({ client }) => {
 const { apiCall, setClients, showNotification } = useApp();
 const { user } = useAuth();
 const peutCorriger = peutAgir(user, ['admin', 'manager'], 'clients');
 const [abonnements, setAbonnements] = useState(null);
 const [edition, setEdition] = useState(null); // { id, status, end_date }

 const charger = useCallback(async () => {
 try {
 const reponse = await apiCall('GET', `/api/clients/${client.id}/subscriptions`);
 setAbonnements(reponse.data?.subscriptions || []);
 } catch {
 setAbonnements([]);
 }
 }, [apiCall, client.id]);

 useEffect(() => { charger(); }, [charger]);

 const enregistrer = async () => {
 try {
 await apiCall('PUT', `/api/vehicle-subscriptions/${edition.id}/corriger`, {
 status: edition.status,
 end_date: edition.end_date ? `${edition.end_date}T23:59:59` : null,
 });
 setEdition(null);
 await charger();
 const liste = await apiCall('GET', '/api/clients');
 setClients(liste.data || []);
 showNotification('Abonnement corrigé', 'success');
 } catch (error) {
 showNotification(error.response?.data?.detail || "Impossible de corriger l'abonnement", 'error');
 }
 };

 const vehicule = (a) => {
 const v = client.vehicules?.[a.vehicle_index];
 return v ? [v.marque, v.modele].filter(Boolean).join(' ') + (v.plaque ? ` • ${v.plaque}` : '') : `Véhicule ${a.vehicle_index + 1}`;
 };

 return (
 <div className="mt-3 sm:mt-6 bg-gray-50 rounded-lg p-3 sm:p-4">
 <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-3 sm:mb-4 flex items-center">
 <CalendarClock size={18} className="mr-2" aria-hidden="true" /> Abonnements
 </h3>
 {abonnements === null && <p className="text-sm text-gray-500">Chargement…</p>}
 {abonnements?.length === 0 && <p className="text-sm text-gray-500">Aucun abonnement enregistré pour ce client.</p>}
 <div className="space-y-2 sm:space-y-3">
 {abonnements?.map((a) => (
 <div key={a.id} className="bg-white rounded-lg p-3 border border-gray-200">
 {edition?.id === a.id ? (
 <div className="flex flex-col sm:flex-row sm:items-end gap-3">
 <div className="flex-1 min-w-0 font-medium text-gray-900">{vehicule(a)} <span className="text-gray-500 font-normal">· {a.plan_name}</span></div>
 <label className="text-xs text-gray-500">Statut
 <select value={edition.status} onChange={(e) => setEdition({ ...edition, status: e.target.value })}
 className="mt-1 block w-full rounded-lg border border-gray-300 px-2 py-1.5 text-sm text-gray-900">
 {STATUTS.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
 </select>
 </label>
 <label className="text-xs text-gray-500">Date de fin
 <input type="date" value={edition.end_date} onChange={(e) => setEdition({ ...edition, end_date: e.target.value })}
 className="mt-1 block w-full rounded-lg border border-gray-300 px-2 py-1.5 text-sm text-gray-900" />
 </label>
 <div className="flex gap-2">
 <button onClick={() => setEdition(null)} className="px-3 py-1.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 text-sm">Annuler</button>
 <button onClick={enregistrer} className="px-3 py-1.5 bg-slate-900 text-white rounded-lg hover:bg-slate-800 text-sm">Enregistrer</button>
 </div>
 </div>
 ) : (
 <div className="flex items-center justify-between gap-2">
 <div className="flex-1 min-w-0">
 <div className="font-medium text-gray-900">{vehicule(a)} <span className="text-gray-500 font-normal">· {a.plan_name}</span></div>
 <div className="text-xs text-gray-500">Du {dateCourte(a.start_date)} au {dateCourte(a.end_date)}</div>
 </div>
 <span className={`px-2 py-1 rounded-full text-xs font-medium ${enCours(a) ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
 {enCours(a) ? 'En cours' : a.status === 'cancelled' ? 'Arrêté' : 'Expiré'}
 </span>
 {peutCorriger && (
 <button title="Corriger cet abonnement" aria-label="Corriger cet abonnement"
 onClick={() => setEdition({ id: a.id, status: enCours(a) ? 'active' : (a.status === 'cancelled' ? 'cancelled' : 'expired'), end_date: pourChamp(a.end_date) })}
 className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg"><Pencil size={16} aria-hidden="true" /></button>
 )}
 </div>
 )}
 </div>
 ))}
 </div>
 </div>
 );
};

export default AbonnementsClient;
