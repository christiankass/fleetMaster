import React, { useState } from 'react';
import { useApp } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { peutLire } from '../../constants/droits';
import { CircleCheck, FileText, Hourglass, Wallet, ChartPie, Users, CalendarRange, LayoutDashboard, Target, Wrench, Package, Cpu } from 'lucide-react';
import { RapportMissions, RapportInstallations, RapportCaisse, RapportOutils, RapportEquipements } from './rapports/RapportsMetier';

const CIRCONFERENCE = 2 * Math.PI * 80;
const PERIODES = {
 jour: "Aujourd'hui",
 semaine: 'Cette semaine',
 mois: 'Ce mois',
 annee: 'Cette année',
 tout: 'Tout',
 perso: 'Personnalisée'
};

const FINANCE = ['admin', 'manager', 'comptable'];

// Chaque onglet n'apparaît qu'à qui peut lire le module correspondant (le technicien ne voit pas la caisse)
const ONGLETS = [
 { id: 'general', libelle: "Vue d'ensemble", icone: LayoutDashboard, roles: FINANCE, modules: ['factures', 'paiements'] },
 { id: 'missions', libelle: 'Missions', icone: Target, roles: null, modules: 'missions' },
 { id: 'installations', libelle: 'Installations', icone: Wrench, roles: null, modules: 'missions' },
 { id: 'caisse', libelle: 'Caisse', icone: Wallet, roles: FINANCE, modules: 'caisse' },
 { id: 'outils', libelle: 'Outils', icone: Package, roles: ['admin', 'manager', 'technicien'], modules: 'tools' },
 { id: 'equipements', libelle: 'Équipements', icone: Cpu, roles: ['admin', 'manager', 'technicien'], modules: 'tools' }
];

const liste = (valeur) => (Array.isArray(valeur) ? valeur : []);
const totalUsd = (docs) => docs.reduce((somme, d) => somme + (d.total_ttc_usd || 0), 0);
const versChamp = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

// Bornes [début, fin] (dates locales AAAA-MM-JJ, incluses) d'une période prédéfinie
const bornesPeriode = (periode) => {
 const auj = new Date();
 if (periode === 'jour') return [versChamp(auj), versChamp(auj)];
 if (periode === 'semaine') {
 const lundi = new Date(auj);
 lundi.setDate(auj.getDate() - ((auj.getDay() + 6) % 7));
 return [versChamp(lundi), versChamp(auj)];
 }
 if (periode === 'mois') return [versChamp(new Date(auj.getFullYear(), auj.getMonth(), 1)), versChamp(auj)];
 if (periode === 'annee') return [versChamp(new Date(auj.getFullYear(), 0, 1)), versChamp(auj)];
 return ['', ''];
};

const ReportsSection = () => {
 const {
 factures,
 devis,
 proformas,
 paiements,
 clients
 } = useApp();
 const { user } = useAuth();
 const onglets = ONGLETS.filter(o => peutLire(user, o.roles, o.modules));
 const [ongletChoisi, setOnglet] = useState('general');
 const onglet = onglets.some(o => o.id === ongletChoisi) ? ongletChoisi : onglets[0]?.id;
 const [periode, setPeriode] = useState('mois');
 const [debut, setDebut] = useState(() => bornesPeriode('mois')[0]);
 const [fin, setFin] = useState(() => bornesPeriode('mois')[1]);

 const choisirPeriode = (valeur) => {
 setPeriode(valeur);
 if (valeur !== 'perso') {
 const [d, f] = bornesPeriode(valeur);
 setDebut(d);
 setFin(f);
 }
 };
 const changerDate = (setter) => (e) => {
 setter(e.target.value);
 setPeriode('perso');
 };

 // Filtre par date : de 00:00 du jour de début à 23:59 du jour de fin
 const depuis = debut ? new Date(`${debut}T00:00:00`).getTime() : -Infinity;
 const jusqua = fin ? new Date(`${fin}T23:59:59.999`).getTime() : Infinity;
 const dansPeriode = (docs, champ = (d) => d.date_creation) => liste(docs).filter(d => {
 const valeur = champ(d);
 if (!valeur) return false;
 const t = new Date(valeur).getTime();
 return t >= depuis && t <= jusqua;
 });
 const libellePeriode = periode === 'tout' ? 'depuis le début'
 : `du ${debut ? new Date(`${debut}T00:00:00`).toLocaleDateString('fr-FR') : '…'} au ${fin ? new Date(`${fin}T00:00:00`).toLocaleDateString('fr-FR') : '…'}`;

 // Calcul des statistiques sur la période
 const facturesPeriode = dansPeriode(factures);
 const totalFactures = facturesPeriode.length;
 const facturesPayees = facturesPeriode.filter(f => f.statut === 'payee').length;
 const facturesEnAttente = facturesPeriode.filter(f => !['payee', 'annulee'].includes(f.statut)).length;

 const paiementsValides = dansPeriode(paiements, p => p.date_paiement || p.date_creation)
 .filter(p => !['failed', 'cancelled'].includes(p.statut));
 const totalPaiements = paiementsValides.reduce((sum, p) => sum + (p.montant_usd || 0), 0);
 const paiementsUSD = paiementsValides.filter(p => p.devise_paiement !== 'FC').reduce((s, p) => s + (p.montant_usd || 0), 0);
 const paiementsFC = paiementsValides.filter(p => p.devise_paiement === 'FC').reduce((s, p) => s + (p.montant_fc || 0), 0);
 const totalClients = liste(clients).length;
 const nouveauxClients = dansPeriode(clients).length;

 // Répartition des montants sur la période
 const montantPaye = totalUsd(facturesPeriode.filter(f => f.statut === 'payee'));
 const montantDevis = totalUsd(dansPeriode(devis).filter(d => !['accepte', 'refuse', 'expire', 'converti'].includes(d.statut)));
 const montantProformas = totalUsd(dansPeriode(proformas).filter(p => p.statut !== 'convertie'));
 const totalPeriode = montantPaye + montantDevis + montantProformas;
 const part = (montant) => (totalPeriode > 0 ? (montant / totalPeriode) * 100 : 0);
 const segments = [
 { couleur: '#10B981', pourcentage: part(montantPaye) },
 { couleur: '#F59E0B', pourcentage: part(montantDevis) },
 { couleur: '#3B82F6', pourcentage: part(montantProformas) }
 ];

 return (
 <div className="space-y-6">
 <h3 className="titre-page">Rapports et Statistiques</h3>

 {/* Filtres de période */}
 <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 flex flex-wrap items-end gap-4">
 <div className="flex items-center text-slate-700 font-medium self-center">
 <CalendarRange size={20} className="mr-2" aria-hidden="true" />
 Filtrer par date
 </div>
 <label className="flex flex-col text-xs text-gray-500">
 Période
 <select value={periode} onChange={(e) => choisirPeriode(e.target.value)} className="mt-1 px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900">
 {Object.entries(PERIODES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
 </select>
 </label>
 <label className="flex flex-col text-xs text-gray-500">
 Du
 <input type="date" value={debut} max={fin || undefined} onChange={changerDate(setDebut)} className="mt-1 w-40 px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900" />
 </label>
 <label className="flex flex-col text-xs text-gray-500">
 Au
 <input type="date" value={fin} min={debut || undefined} onChange={changerDate(setFin)} className="mt-1 w-40 px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900" />
 </label>
 <p className="text-sm text-gray-500 self-center">Chiffres {libellePeriode}</p>
 </div>
 
 {/* Onglets des rapports */}
 <div className="flex gap-4 overflow-x-auto whitespace-nowrap border-b border-gray-200">
 {onglets.map(({ id, libelle, icone: Icone }) => (
 <button key={id} type="button" onClick={() => setOnglet(id)}
 className={`inline-flex items-center px-4 py-2 -mb-px border-b-2 text-sm font-medium ${onglet === id ? 'border-slate-900 text-slate-900' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
 <Icone size={16} className="mr-2" aria-hidden="true" />{libelle}
 </button>
 ))}
 </div>

 {onglet === 'missions' && <RapportMissions dansPeriode={dansPeriode} libellePeriode={`Chiffres ${libellePeriode}`} />}
 {onglet === 'installations' && <RapportInstallations dansPeriode={dansPeriode} libellePeriode={`Chiffres ${libellePeriode}`} />}
 {onglet === 'caisse' && <RapportCaisse dansPeriode={dansPeriode} libellePeriode={`Chiffres ${libellePeriode}`} />}
 {onglet === 'outils' && <RapportOutils debut={debut} fin={fin} libellePeriode={`Chiffres ${libellePeriode}`} />}
 {onglet === 'equipements' && <RapportEquipements debut={debut} fin={fin} libellePeriode={`Chiffres ${libellePeriode}`} />}

 {onglet === 'general' && (<>
 {/* Stats Cards */}
 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
 <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
 <div className="flex items-center">
 <div className="p-3 bg-slate-100 rounded-full">
 <FileText size={24} className="text-slate-700" aria-hidden="true" />
 </div>
 <div className="ml-4">
 <p className="text-sm text-gray-500 ">Total Factures</p>
 <p className="text-2xl font-bold text-gray-900 ">{totalFactures}</p>
 </div>
 </div>
 </div>

 <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
 <div className="flex items-center">
 <div className="p-3 bg-slate-100 rounded-full">
 <CircleCheck size={24} className="text-slate-700" aria-hidden="true" />
 </div>
 <div className="ml-4">
 <p className="text-sm text-gray-500 ">Factures Payées</p>
 <p className="text-2xl font-bold text-slate-700 ">{facturesPayees}</p>
 </div>
 </div>
 </div>

 <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
 <div className="flex items-center">
 <div className="p-3 bg-slate-100 rounded-full">
 <Hourglass size={24} className="text-slate-700" aria-hidden="true" />
 </div>
 <div className="ml-4">
 <p className="text-sm text-gray-500 ">En Attente</p>
 <p className="text-2xl font-bold text-slate-700 ">{facturesEnAttente}</p>
 </div>
 </div>
 </div>

 <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
 <div className="flex items-center">
 <div className="p-3 bg-slate-100 rounded-full">
 <Wallet size={24} className="text-slate-700" aria-hidden="true" />
 </div>
 <div className="ml-4">
 <p className="text-sm text-gray-500 ">Total Paiements</p>
 <p className="text-2xl font-bold text-slate-900 ">${totalPaiements.toFixed(2)}</p>
 <p className="text-xs text-gray-500">dont ${paiementsUSD.toFixed(2)} en USD et {Math.round(paiementsFC).toLocaleString('fr-FR')} FC</p>
 </div>
 </div>
 </div>
 </div>

 {/* Graphique de répartition */}
 <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
 <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
 <h4 className="text-lg font-medium text-gray-900 mb-4 flex items-center"><FileText size={18} className="mr-2" aria-hidden="true" />Répartition des Factures</h4>
 <div className="space-y-4">
 <div>
 <div className="flex justify-between text-sm mb-1">
 <span className="text-gray-600 ">Payées</span>
 <span className="text-slate-700 ">{totalFactures > 0 ? Math.round((facturesPayees/totalFactures)*100) : 0}%</span>
 </div>
 <div className="w-full bg-gray-200 rounded-full h-3">
 <div className="bg-slate-500 h-3 rounded-full" style={{width: `${totalFactures > 0 ? (facturesPayees/totalFactures)*100 : 0}%`}}></div>
 </div>
 </div>
 <div>
 <div className="flex justify-between text-sm mb-1">
 <span className="text-gray-600 ">En attente</span>
 <span className="text-slate-700 ">{totalFactures > 0 ? Math.round((facturesEnAttente/totalFactures)*100) : 0}%</span>
 </div>
 <div className="w-full bg-gray-200 rounded-full h-3">
 <div className="bg-slate-500 h-3 rounded-full" style={{width: `${totalFactures > 0 ? (facturesEnAttente/totalFactures)*100 : 0}%`}}></div>
 </div>
 </div>
 </div>
 </div>

 <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
 <h4 className="text-lg font-medium text-gray-900 mb-4 flex items-center"><Users size={18} className="mr-2" aria-hidden="true" />Statistiques Clients</h4>
 <div className="space-y-4">
 <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
 <span className="text-gray-600 ">Total Clients</span>
 <span className="text-xl font-bold text-gray-900 ">{totalClients}</span>
 </div>
 <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
 <span className="text-gray-600 ">Nouveaux clients sur la période</span>
 <span className="text-xl font-bold text-gray-900 ">{nouveauxClients}</span>
 </div>
 <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
 <span className="text-gray-600 ">Revenu moyen par client (période)</span>
 <span className="text-xl font-bold text-slate-700 ">
 ${totalClients > 0 ? (totalPaiements / totalClients).toFixed(2) : '0.00'}
 </span>
 </div>
 </div>
 </div>
 

  <div className="mt-8">
  {/* Graphique Circulaire des Revenus */}
  <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
  <div className="flex justify-between items-center mb-6">
  <h3 className="text-lg font-bold text-gray-900 flex items-center">
  <ChartPie size={20} className="mr-2" aria-hidden="true" />
  Répartition des Revenus
  </h3>
  </div>

  <div className="flex flex-col xl:flex-row items-center justify-center gap-8">
  <div className="relative w-48 h-48 xl:w-64 xl:h-64">
  <svg viewBox="0 0 200 200" className="transform -rotate-90">
  {segments.reduce((acc, seg) => {
  acc.cercles.push(
  <circle key={seg.couleur} cx="100" cy="100" r="80" fill="transparent" stroke={seg.couleur} strokeWidth="40"
  strokeDasharray={`${(seg.pourcentage / 100) * CIRCONFERENCE} ${CIRCONFERENCE}`}
  strokeDashoffset={`-${(acc.decalage / 100) * CIRCONFERENCE}`} className="transition-all duration-1000" />
  );
  acc.decalage += seg.pourcentage;
  return acc;
  }, { cercles: [], decalage: 0 }).cercles}
  <circle cx="100" cy="100" r="60" fill="white" className="" />
  <text x="100" y="95" textAnchor="middle" className="text-xs fill-gray-500 transform rotate-90" style={{ transformOrigin: 'center' }}>Total</text>
  <text x="100" y="110" textAnchor="middle" className="text-lg font-bold fill-gray-900 transform rotate-90" style={{ transformOrigin: 'center' }}>${totalPeriode.toFixed(0)}</text>
  </svg>
  </div>

  <div className="space-y-4 w-full xl:w-auto">
  <div className="flex items-center justify-between gap-4">
  <div className="flex items-center gap-3">
  <div className="w-4 h-4 rounded-full bg-emerald-500"></div>
  <div>
  <p className="text-sm font-medium text-gray-900 ">Factures payées</p>
  <p className="text-xs text-gray-500 ">{Math.round(part(montantPaye))}% du total</p>
  </div>
  </div>
  <span className="text-sm font-bold text-gray-900 ">${montantPaye.toFixed(2)}</span>
  </div>

  <div className="flex items-center justify-between gap-4">
  <div className="flex items-center gap-3">
  <div className="w-4 h-4 rounded-full bg-amber-500"></div>
  <div>
  <p className="text-sm font-medium text-gray-900 ">Devis en attente</p>
  <p className="text-xs text-gray-500 ">{Math.round(part(montantDevis))}% du total</p>
  </div>
  </div>
  <span className="text-sm font-bold text-gray-900 ">${montantDevis.toFixed(2)}</span>
  </div>

  <div className="flex items-center justify-between gap-4">
  <div className="flex items-center gap-3">
  <div className="w-4 h-4 rounded-full bg-blue-500"></div>
  <div>
  <p className="text-sm font-medium text-gray-900 ">Proformas</p>
  <p className="text-xs text-gray-500 ">{Math.round(part(montantProformas))}% du total</p>
  </div>
  </div>
  <span className="text-sm font-bold text-gray-900 ">${montantProformas.toFixed(2)}</span>
  </div>

  <div className="pt-4 border-t border-gray-200 ">
  <div className="flex justify-between items-center">
  <span className="text-base font-bold text-gray-900 ">Total sur la période</span>
  <span className="text-xl font-bold text-slate-700 ">${totalPeriode.toFixed(2)}</span>
  </div>
  </div>
  </div>
  </div>
  </div>
  </div>
</div>
 </>)}
 </div>
 );
};

export default ReportsSection;
