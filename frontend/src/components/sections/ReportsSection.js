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
 </div>
 </div>
 );
};

export default ReportsSection;
