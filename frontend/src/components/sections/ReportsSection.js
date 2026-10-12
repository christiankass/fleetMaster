import React, { useState } from 'react';
import { useApp } from '../../contexts/AppContext';
import { CircleCheck, FileText, Hourglass, Wallet, ChartPie, Users } from 'lucide-react';

const JOURS_PAR_PERIODE = { week: 7, month: 30, year: 365 };
const CIRCONFERENCE = 2 * Math.PI * 80;

const liste = (valeur) => (Array.isArray(valeur) ? valeur : []);
const totalUsd = (docs) => docs.reduce((somme, d) => somme + (d.total_ttc_usd || 0), 0);

const ReportsSection = () => {
 const {
 factures,
 devis,
 proformas,
 paiements,
 clients
 } = useApp();
 const [periode, setPeriode] = useState('month');

 // Calcul des statistiques
 const toutesFactures = liste(factures);
 const totalFactures = toutesFactures.length;
 const facturesPayees = toutesFactures.filter(f => f.statut === 'payee').length;
 const facturesEnAttente = toutesFactures.filter(f => !['payee', 'annulee'].includes(f.statut)).length;

 const totalPaiements = liste(paiements)
 .filter(p => !['failed', 'cancelled'].includes(p.statut))
 .reduce((sum, p) => sum + (p.montant_usd || 0), 0);
 const paiementsValides = liste(paiements).filter(p => !['failed', 'cancelled'].includes(p.statut));
 const paiementsUSD = paiementsValides.filter(p => p.devise_paiement !== 'FC').reduce((s, p) => s + (p.montant_usd || 0), 0);
 const paiementsFC = paiementsValides.filter(p => p.devise_paiement === 'FC').reduce((s, p) => s + (p.montant_fc || 0), 0);
 const totalClients = liste(clients).length;

 // Répartition des montants sur la période choisie (date de création)
 const depuis = Date.now() - JOURS_PAR_PERIODE[periode] * 86400000;
 const dansPeriode = (docs) => liste(docs).filter(d => d.date_creation && new Date(d.date_creation).getTime() >= depuis);
 const montantPaye = totalUsd(dansPeriode(factures).filter(f => f.statut === 'payee'));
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
 <h3 className="text-lg font-medium text-gray-900 ">Rapports et Statistiques</h3>
 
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
 <span className="text-gray-600 ">Revenu Moyen/Client</span>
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
  <select 
  className="px-3 py-2 border border-gray-300 rounded-lg text-sm "
  value={periode}
  onChange={(e) => setPeriode(e.target.value)}
  >
  <option value="week">Cette semaine</option>
  <option value="month">Ce mois</option>
  <option value="year">Cette année</option>
  </select>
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
 </div>
 );
};

export default ReportsSection;
