import React from 'react';
import { useApp } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { Users, Package, FileText, DollarSign, FilePlus, Wrench, BarChart3, Calendar, CheckCircle, Clock } from 'lucide-react';
import CalendarWidget from '../widgets/CalendarWidget';


const Dashboard = () => {
 const { t } = useLanguage();
 const { user } = useAuth();
 const {
 stats,
 clients,
 rappels,
 setShowRappelModal,
 toggleRappelStatus,
 services,
 factures,
 missions,
 mesOutils,
 missionStats,
 setActiveSection,
 setSelectedFactureTab,
 setShowFactureModal,
 setShowDevisModal,
 setShowOutilModal,
 setSelectedMissionDetails,
 setShowMissionDetailsModal
 } = useApp();

 return (
 <div className="space-y-6">
 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
 {/* Stats cards */}
 <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 lg:p-6">
 <div className="flex items-center">
 <div className="flex-shrink-0">
 <div className="w-10 h-10 lg:w-12 lg:h-12 bg-slate-500 rounded-xl flex items-center justify-center">
 <Users className="w-6 h-6 text-white" />
 </div>
 </div>
 <div className="ml-3 lg:ml-5 w-0 flex-1">
 <dl>
 <dt className="text-xs lg:text-sm font-medium text-gray-500 truncate">
 {t('dashboard.stats.totalClients')}
 </dt>
 <dd className="text-lg lg:text-xl font-bold text-gray-900 ">
 {stats.totalClients || clients.length || 0}
 </dd>
 </dl>
 </div>
 </div>
 </div>

 <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 lg:p-6">
 <div className="flex items-center">
 <div className="flex-shrink-0">
 <div className="w-10 h-10 lg:w-12 lg:h-12 bg-slate-500 rounded-xl flex items-center justify-center">
 <Package className="w-6 h-6 text-white" />
 </div>
 </div>
 <div className="ml-3 lg:ml-5 w-0 flex-1">
 <dl>
 <dt className="text-xs lg:text-sm font-medium text-gray-500 truncate">
 {t('dashboard.stats.totalProducts')}
 </dt>
 <dd className="text-lg lg:text-xl font-bold text-gray-900 ">
 {stats.totalServices || services.length || 0}
 </dd>
 </dl>
 </div>
 </div>
 </div>

 <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 lg:p-6">
 <div className="flex items-center">
 <div className="flex-shrink-0">
 <div className="w-10 h-10 lg:w-12 lg:h-12 bg-slate-500 rounded-xl flex items-center justify-center">
 <FileText className="w-6 h-6 text-white" />
 </div>
 </div>
 <div className="ml-3 lg:ml-5 w-0 flex-1">
 <dl>
 <dt className="text-xs lg:text-sm font-medium text-gray-500 truncate">
 {t('dashboard.stats.totalInvoices')}
 </dt>
 <dd className="text-lg lg:text-xl font-bold text-gray-900 ">
 {stats.totalFactures || factures.length || 0}
 </dd>
 </dl>
 </div>
 </div>
 </div>

 <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 lg:p-6">
 <div className="flex items-center">
 <div className="flex-shrink-0">
 <div className="w-10 h-10 lg:w-12 lg:h-12 bg-slate-500 rounded-xl flex items-center justify-center">
 <DollarSign className="w-6 h-6 text-white" />
 </div>
 </div>
 <div className="ml-3 lg:ml-5 w-0 flex-1">
 <dl>
 <dt className="text-xs lg:text-sm font-medium text-gray-500 truncate">
 {t('dashboard.stats.totalRevenue')}
 </dt>
 <dd className="text-lg lg:text-xl font-bold text-gray-900 ">
 ${(stats.totalRevenue || 0).toFixed(2)}
 </dd>
 </dl>
 </div>
 </div>
 </div>
 </div>

 {/* Raccourcis Actions Rapides */}
 <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
 <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
 <span className="mr-2">⚡</span>
 Actions Rapides
 </h3>
 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
 <button
 onClick={() => {
 setActiveSection('factures');
 setSelectedFactureTab('factures');
 setTimeout(() => setShowFactureModal(true), 100);
 }}
 className="bg-white border-2 border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-800 rounded-xl p-4 hover:shadow-md transition-all duration-200 flex items-center justify-between group"
 >
 <div className="flex items-center space-x-3">
  <div className="bg-slate-100 rounded-lg p-3">
  <FilePlus className="w-6 h-6 text-slate-600" />
   </div>
   <div className="text-left">
   <h4 className="font-bold text-base text-slate-800">Nouvelle Facture</h4>
  <p className="text-xs text-slate-400">Créer une facture</p>
  </div>
  </div>
  <span className="text-2xl text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">→</span>
 </button>

 <button
 onClick={() => {
 setActiveSection('factures');
 setSelectedFactureTab('devis');
 setTimeout(() => setShowDevisModal(true), 100);
 }}
  className="bg-white border-2 border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-800 rounded-xl p-4 hover:shadow-md transition-all duration-200 flex items-center justify-between group"
  >
  <div className="flex items-center space-x-3">
  <div className="bg-slate-100 rounded-lg p-3">
  <FileText className="w-6 h-6 text-slate-600" />
   </div>
   <div className="text-left">
   <h4 className="font-bold text-base text-slate-800">Nouveau Devis</h4>
  <p className="text-xs text-slate-400">Créer un devis</p>
  </div>
  </div>
  <span className="text-2xl text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">→</span>
 </button>

 <button
 onClick={() => {
 setActiveSection('tools');
 setTimeout(() => setShowOutilModal(true), 100);
 }}
  className="bg-white border-2 border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-800 rounded-xl p-4 hover:shadow-md transition-all duration-200 flex items-center justify-between group"
  >
  <div className="flex items-center space-x-3">
  <div className="bg-slate-100 rounded-lg p-3">
  <Wrench className="w-6 h-6 text-slate-600" />
   </div>
   <div className="text-left">
   <h4 className="font-bold text-base text-slate-800">Nouvel Outil</h4>
  <p className="text-xs text-slate-400">Ajouter un outil</p>
  </div>
  </div>
  <span className="text-2xl text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">→</span>
 </button>

 <button
 onClick={() => setActiveSection('reports')}
  className="bg-white border-2 border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-800 rounded-xl p-4 hover:shadow-md transition-all duration-200 flex items-center justify-between group"
  >
  <div className="flex items-center space-x-3">
  <div className="bg-slate-100 rounded-lg p-3">
  <BarChart3 className="w-6 h-6 text-slate-600" />
   </div>
   <div className="text-left">
   <h4 className="font-bold text-base text-slate-800">Rapports</h4>
  <p className="text-xs text-slate-400">Voir les statistiques</p>
  </div>
  </div>
  <span className="text-2xl text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">→</span>
 </button>
 </div>
 </div>

 <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
  {/* Calendrier des Rappels */}
  <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
  <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center">
  <Calendar className="mr-2 w-5 h-5 text-slate-700" />
  Calendrier & Rappels
  </h3>
  
  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
    <div className="flex-1">
      <CalendarWidget />
    </div>
    
    <div className="flex-1 flex flex-col">
      <div className="space-y-4 max-h-[320px] overflow-y-auto pr-2 flex-1">
    {rappels && rappels.length > 0 ? (
      rappels.map((rappel) => {
        const isDone = rappel.statut === 'termine' || rappel.couleur === 'vert';
        const isUrgent = rappel.couleur === 'rouge' && !isDone;
        
        return (
          <div key={rappel.id} className={`p-4 border rounded-xl flex items-start space-x-3 transition-all hover:border-slate-300 ${isDone ? 'bg-slate-50 border-slate-100 opacity-70' : 'bg-white border-slate-200 shadow-sm'}`}>
            <button 
              onClick={() => toggleRappelStatus(rappel)}
              className={`mt-0.5 rounded-lg p-2 ${isDone ? 'bg-slate-200 text-slate-500' : isUrgent ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600'} hover:bg-slate-200 transition-colors`}
            >
              {isDone ? <CheckCircle className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
            </button>
            <div className="flex-1">
              <p className={`text-sm font-bold ${isDone ? 'text-slate-500 line-through' : isUrgent ? 'text-red-600' : 'text-slate-800'}`}>
                {rappel.titre}
              </p>
            <p className="text-xs text-slate-500 mt-1">
              {new Date(rappel.date_prevue).toLocaleString('fr-FR', {
                weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
              })}
              {rappel.client_nom ? ` - Client : ${rappel.client_nom}` : ''}
            </p>
          </div>
        </div>
      );
    })
  ) : (
    <div className="p-4 border border-slate-100 rounded-xl bg-slate-50 text-center">
      <p className="text-sm font-medium text-slate-600">Aucun rappel prévu</p>
      <p className="text-xs text-slate-400 mt-1">Vos prochains rappels s'afficheront ici.</p>
    </div>
  )}
  </div>
    
  <button 
    onClick={() => setShowRappelModal(true)}
    className="w-full p-4 border border-slate-200 rounded-xl bg-slate-50 flex items-center justify-center border-dashed mt-4 hover:bg-slate-100 hover:border-slate-300 transition-all text-slate-600 hover:text-slate-800 flex-shrink-0"
  >
    <p className="text-sm font-medium">+ Ajouter un rappel</p>
  </button>
  </div>
  </div>
  </div>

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

 {/* Stats Missions pour les Techniciens */}
 {user && user.role === 'technicien' && (
 <div className="bg-white border-2 border-gray-300 rounded-lg shadow p-6">
 <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center">
 <span className="mr-2">🎯</span>
 Mes Missions
 </h3>
 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
 <div className="bg-white border border-gray-300 rounded-lg p-4">
 <div className="text-gray-700 text-sm font-medium opacity-90">Total</div>
 <div className="text-gray-800 text-3xl font-bold mt-1">{missionStats.total}</div>
 </div>
 <div className="bg-white border border-gray-300 rounded-lg p-4">
 <div className="text-gray-700 text-sm font-medium opacity-90"> Planifiées</div>
 <div className="text-gray-800 text-3xl font-bold mt-1">{missionStats.planifiees}</div>
 </div>
 <div className="bg-white border border-gray-300 rounded-lg p-4">
 <div className="text-gray-700 text-sm font-medium opacity-90"> En cours</div>
 <div className="text-gray-800 text-3xl font-bold mt-1">{missionStats.en_cours}</div>
 </div>
 <div className="bg-white border border-gray-300 rounded-lg p-4">
 <div className="text-gray-700 text-sm font-medium opacity-90"> Terminées</div>
 <div className="text-gray-800 text-3xl font-bold mt-1">{missionStats.terminees}</div>
 </div>
 </div>

 <div className="mt-6">
 <h4 className="text-lg font-semibold text-gray-800 mb-3"> Missions assignées</h4>
 <div className="space-y-3">
 {Array.isArray(missions) && missions.slice(0, 3).map((mission) => (
 <div key={mission.id} className="bg-white border border-gray-300 rounded-lg p-4 hover:border-gray-400 hover:shadow-md transition cursor-pointer"
 onClick={() => {
 setSelectedMissionDetails(mission);
 setShowMissionDetailsModal(true);
 }}>
 <div className="flex justify-between items-start">
 <div>
 <h5 className="text-gray-800 font-semibold">{mission.titre}</h5>
 <p className="text-gray-700 text-sm mt-1"> {mission.pays}, {mission.province}</p>
 <p className="text-gray-600 text-xs mt-1">️ {mission.nombre_jours} jour(s)</p>
 </div>
 <span className={`px-3 py-1 rounded-full text-xs font-medium `}>
 {mission.statut === 'terminee' ? '' : mission.statut === 'en_cours' ? '' : ''}
 </span>
 </div>
 </div>
 ))}
 {(!Array.isArray(missions) || missions.length === 0) && (
 <div className="text-gray-600 text-center py-4">Aucune mission assignée</div>
 )}
 {Array.isArray(missions) && missions.length > 3 && (
 <button
 onClick={() => setActiveSection('missions')}
 className="w-full bg-white border border-gray-300 rounded-lg p-3 text-gray-800 font-medium hover:border-gray-400 hover:shadow-md transition"
 >
 Voir toutes les missions ({missions.length})
 </button>
 )}
 </div>
 </div>

 <div className="mt-6">
 <h4 className="text-lg font-semibold text-gray-800 mb-3"> Mes outils assignés</h4>
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
 {Array.isArray(mesOutils) && mesOutils.map((outil) => (
 <div key={outil.id} className="bg-white border border-gray-300 rounded-lg p-4">
 <div className="flex justify-between items-start">
 <div>
 <h5 className="text-gray-800 font-semibold text-sm">{outil.nom}</h5>
 {outil.reference && <p className="text-gray-600 text-xs mt-1">Réf: {outil.reference}</p>}
 <p className="text-gray-600 text-xs mt-1">Qté: {outil.quantite_disponible || outil.quantite_stock}</p>
 </div>
 <span className={`px-2 py-1 rounded text-xs font-medium `}>
 {outil.etat}
 </span>
 </div>
 </div>
 ))}
 {(!Array.isArray(mesOutils) || mesOutils.length === 0) && (
 <div className="text-gray-600 text-center py-4 col-span-2">Aucun outil assigné</div>
 )}
 </div>
 </div>
 </div>
 )}
 </div>
 );
};

export default Dashboard;
