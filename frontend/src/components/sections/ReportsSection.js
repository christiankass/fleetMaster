import React from 'react';
import { useApp } from '../../contexts/AppContext';

const ReportsSection = () => {
 const {
 stats,
 factures,
 paiements,
 clients
 } = useApp();

 // Calcul des statistiques
 const totalFactures = Array.isArray(factures) ? factures.length : 0;
 const facturesPayees = Array.isArray(factures) ? factures.filter(f => f.statut === 'payee').length : 0;
 const facturesEnAttente = Array.isArray(factures) ? factures.filter(f => f.statut === 'en_attente').length : 0;
 
 const totalPaiements = Array.isArray(paiements) ? paiements.reduce((sum, p) => sum + (p.montant_usd || 0), 0) : 0;
 const totalClients = Array.isArray(clients) ? clients.length : 0;

 return (
 <div className="space-y-6">
 <h3 className="text-lg font-medium text-gray-900 ">Rapports et Statistiques</h3>
 
 {/* Stats Cards */}
 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
 <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
 <div className="flex items-center">
 <div className="p-3 bg-slate-100 rounded-full">
 <span className="text-2xl"></span>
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
 <span className="text-2xl"></span>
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
 <span className="text-2xl"></span>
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
 <span className="text-2xl"></span>
 </div>
 <div className="ml-4">
 <p className="text-sm text-gray-500 ">Total Paiements</p>
 <p className="text-2xl font-bold text-slate-900 ">${totalPaiements.toFixed(2)}</p>
 </div>
 </div>
 </div>
 </div>

 {/* Graphique de répartition */}
 <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
 <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
 <h4 className="text-lg font-medium text-gray-900 mb-4"> Répartition des Factures</h4>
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
 <h4 className="text-lg font-medium text-gray-900 mb-4"> Statistiques Clients</h4>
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
  <span className="mr-2">📊</span>
  Répartition des Revenus
  </h3>
  <select 
  className="px-3 py-2 border border-gray-300 rounded-lg text-sm "
  defaultValue="month"
  >
  <option value="week">Cette semaine</option>
  <option value="month">Ce mois</option>
  <option value="year">Cette année</option>
  </select>
  </div>

  <div className="flex flex-col xl:flex-row items-center justify-center gap-8">
  <div className="relative w-48 h-48 xl:w-64 xl:h-64">
  <svg viewBox="0 0 200 200" className="transform -rotate-90">
  <circle cx="100" cy="100" r="80" fill="transparent" stroke="#10B981" strokeWidth="40" strokeDasharray={`${70 * 5.027} ${100 * 5.027}`} strokeDashoffset="0" className="transition-all duration-1000" />
  <circle cx="100" cy="100" r="80" fill="transparent" stroke="#F59E0B" strokeWidth="40" strokeDasharray={`${20 * 5.027} ${100 * 5.027}`} strokeDashoffset={`-${70 * 5.027}`} className="transition-all duration-1000" />
  <circle cx="100" cy="100" r="80" fill="transparent" stroke="#3B82F6" strokeWidth="40" strokeDasharray={`${10 * 5.027} ${100 * 5.027}`} strokeDashoffset={`-${90 * 5.027}`} className="transition-all duration-1000" />
  <circle cx="100" cy="100" r="60" fill="white" className="" />
  <text x="100" y="95" textAnchor="middle" className="text-xs fill-gray-500 transform rotate-90" style={{ transformOrigin: 'center' }}>Total</text>
  <text x="100" y="110" textAnchor="middle" className="text-lg font-bold fill-gray-900 transform rotate-90" style={{ transformOrigin: 'center' }}>${(stats.totalRevenue || 0).toFixed(0)}</text>
  </svg>
  </div>

  <div className="space-y-4 w-full xl:w-auto">
  <div className="flex items-center justify-between gap-4">
  <div className="flex items-center gap-3">
  <div className="w-4 h-4 rounded-full bg-emerald-500"></div>
  <div>
  <p className="text-sm font-medium text-gray-900 ">Factures payées</p>
  <p className="text-xs text-gray-500 ">70% du total</p>
  </div>
  </div>
  <span className="text-sm font-bold text-gray-900 ">${((stats.totalRevenue || 0) * 0.7).toFixed(2)}</span>
  </div>

  <div className="flex items-center justify-between gap-4">
  <div className="flex items-center gap-3">
  <div className="w-4 h-4 rounded-full bg-amber-500"></div>
  <div>
  <p className="text-sm font-medium text-gray-900 ">Devis en attente</p>
  <p className="text-xs text-gray-500 ">20% du total</p>
  </div>
  </div>
  <span className="text-sm font-bold text-gray-900 ">${((stats.totalRevenue || 0) * 0.2).toFixed(2)}</span>
  </div>

  <div className="flex items-center justify-between gap-4">
  <div className="flex items-center gap-3">
  <div className="w-4 h-4 rounded-full bg-blue-500"></div>
  <div>
  <p className="text-sm font-medium text-gray-900 ">Proformas</p>
  <p className="text-xs text-gray-500 ">10% du total</p>
  </div>
  </div>
  <span className="text-sm font-bold text-gray-900 ">${((stats.totalRevenue || 0) * 0.1).toFixed(2)}</span>
  </div>

  <div className="pt-4 border-t border-gray-200 ">
  <div className="flex justify-between items-center">
  <span className="text-base font-bold text-gray-900 "> Total Revenus</span>
  <span className="text-xl font-bold text-slate-700 ">${(stats.totalRevenue || 0).toFixed(2)}</span>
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
