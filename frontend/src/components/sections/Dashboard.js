import React from 'react';
import { useApp } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { Users, Package, FileText, DollarSign, FilePlus, Wrench, BarChart3, Calendar, CheckCircle, Clock, Trash2, Zap, ArrowRight, CalendarPlus } from 'lucide-react';
import CalendarWidget from '../widgets/CalendarWidget';
import AccueilMobile from '../mobile/AccueilMobile';
import { useConfirm } from '../../contexts/ConfirmContext';
import { getActionsRapides } from '../mobile/actionsRapides';
import DemandesMotDePasse from '../DemandesMotDePasse';


const Dashboard = () => {
 const confirmer = useConfirm();
 const { t } = useLanguage();
 const { user } = useAuth();
 const app = useApp();
 // Boutons du technicien : planifier une installation, enregistrer une SIM ou un chauffeur, rapport d'installation
 const actionsTechnicien = getActionsRapides(app).filter(a => a.technicien);
 const estTechnicien = user?.role === 'technicien';
 const {
 stats,
 clients,
 rappels,
 setShowRappelModal,
 toggleRappelStatus,
 deleteRappel,
 services,
 factures,
 setActiveSection,
 setSelectedFactureTab,
 setShowFactureModal,
 setShowDevisModal,
 setShowOutilModal
 } = app;

 return (
 <div className="space-y-6">
 <AccueilMobile />
 <DemandesMotDePasse />


 <div className={`grid grid-cols-1 gap-6 ${estTechnicien ? '' : 'lg:grid-cols-2'}`}>
  {/* Calendrier des Rappels */}
  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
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
        const isDone = rappel.statut === 'termine';
        const isUrgent = rappel.couleur === 'rouge' && !isDone;
        const isGreen = rappel.couleur === 'vert' && !isDone;
        
        return (
          <div key={rappel.id} className={`p-4 border rounded-xl flex items-start space-x-3 transition-all hover:border-slate-300 ${isDone ? 'bg-slate-50 border-slate-100 opacity-70' : 'bg-white border-slate-200 shadow-sm'}`}>
            <button 
              onClick={() => toggleRappelStatus(rappel)}
              className={`mt-0.5 rounded-lg p-2 ${isDone ? 'bg-slate-200 text-slate-500' : isUrgent ? 'bg-red-100 text-red-600' : isGreen ? 'bg-emerald-100 text-emerald-600' : 'bg-amber-100 text-amber-600'} hover:bg-slate-200 transition-colors`}
            >
              {isDone ? <CheckCircle className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
            </button>
            <div className="flex-1">
              <p className={`text-sm font-bold ${isDone ? 'text-slate-500 line-through' : isUrgent ? 'text-red-600' : isGreen ? 'text-emerald-600' : 'text-slate-800'}`}>
                {rappel.titre}
              </p>
            <p className="text-xs text-slate-500 mt-1">
              {new Date(rappel.date_prevue).toLocaleString('fr-FR', {
                weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
              })}
              {rappel.client_nom ? ` - Client : ${rappel.client_nom}` : ''}
            </p>
          </div>
            <button 
              onClick={async () => { if (await confirmer({ titre: 'Supprimer ce rappel ?' })) deleteRappel(rappel.id); }}
              className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
              title="Supprimer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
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
    <p className="text-sm font-medium inline-flex items-center gap-1"><CalendarPlus size={16} aria-hidden="true" /> Ajouter un rappel</p>
  </button>
  </div>
  </div>
  </div>

  {/* Raccourcis Actions Rapides (sur téléphone, ils sont dans l'accueil), masqués pour le technicien */}
 {!estTechnicien && (
 <div className="hidden lg:block bg-white rounded-2xl shadow-sm border border-slate-200 p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
 <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
 <Zap size={18} className="mr-2" aria-hidden="true" />
 Actions Rapides
 </h3>
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
 <button
 onClick={() => {
 setActiveSection('factures');
 setSelectedFactureTab('factures');
 setTimeout(() => setShowFactureModal(true), 100);
 }}
 className="bg-blue-50 border-2 border-blue-200 hover:border-blue-400 hover:bg-blue-100 text-slate-800 rounded-xl p-4 hover:shadow-md transition-all duration-200 flex items-center justify-between group"
 >
 <div className="flex items-center space-x-3">
  <div className="bg-blue-500 rounded-lg p-3">
  <FilePlus className="w-6 h-6 text-white" />
   </div>
   <div className="text-left">
   <h4 className="font-bold text-base text-slate-800">Nouvelle Facture</h4>
  <p className="text-xs text-slate-400">Créer une facture</p>
  </div>
  </div>
  <ArrowRight size={22} className="text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity" aria-hidden="true" />
 </button>

 <button
 onClick={() => {
 setActiveSection('factures');
 setSelectedFactureTab('devis');
 setTimeout(() => setShowDevisModal(true), 100);
 }}
  className="bg-amber-50 border-2 border-amber-200 hover:border-amber-400 hover:bg-amber-100 text-slate-800 rounded-xl p-4 hover:shadow-md transition-all duration-200 flex items-center justify-between group"
  >
  <div className="flex items-center space-x-3">
  <div className="bg-amber-500 rounded-lg p-3">
  <FileText className="w-6 h-6 text-white" />
   </div>
   <div className="text-left">
   <h4 className="font-bold text-base text-slate-800">Nouveau Devis</h4>
  <p className="text-xs text-slate-400">Créer un devis</p>
  </div>
  </div>
  <ArrowRight size={22} className="text-amber-500 opacity-0 group-hover:opacity-100 transition-opacity" aria-hidden="true" />
 </button>

 <button
 onClick={() => {
 setActiveSection('tools');
 setTimeout(() => setShowOutilModal(true), 100);
 }}
  className="bg-emerald-50 border-2 border-emerald-200 hover:border-emerald-400 hover:bg-emerald-100 text-slate-800 rounded-xl p-4 hover:shadow-md transition-all duration-200 flex items-center justify-between group"
  >
  <div className="flex items-center space-x-3">
  <div className="bg-emerald-500 rounded-lg p-3">
  <Wrench className="w-6 h-6 text-white" />
   </div>
   <div className="text-left">
   <h4 className="font-bold text-base text-slate-800">Nouvel Outil</h4>
  <p className="text-xs text-slate-400">Ajouter un outil</p>
  </div>
  </div>
  <ArrowRight size={22} className="text-emerald-500 opacity-0 group-hover:opacity-100 transition-opacity" aria-hidden="true" />
 </button>

 <button
 onClick={() => setActiveSection('reports')}
  className="bg-purple-50 border-2 border-purple-200 hover:border-purple-400 hover:bg-purple-100 text-slate-800 rounded-xl p-4 hover:shadow-md transition-all duration-200 flex items-center justify-between group"
  >
  <div className="flex items-center space-x-3">
  <div className="bg-purple-500 rounded-lg p-3">
  <BarChart3 className="w-6 h-6 text-white" />
   </div>
   <div className="text-left">
   <h4 className="font-bold text-base text-slate-800">Rapports</h4>
  <p className="text-xs text-slate-400">Voir les statistiques</p>
  </div>
  </div>
  <ArrowRight size={22} className="text-purple-500 opacity-0 group-hover:opacity-100 transition-opacity" aria-hidden="true" />
 </button>
 </div>
 </div>
 )}

 
 </div>

 {/* Boutons du technicien (sur téléphone, ils sont déjà dans les raccourcis de l'accueil) */}
 {estTechnicien && actionsTechnicien.length > 0 && (
 <div className="hidden lg:grid lg:grid-cols-3 gap-3">
 {actionsTechnicien.map(({ id, label, Icone, lancer, couleur, survol }) => (
 <button key={id} onClick={lancer} className={`btn-action justify-center ${couleur} ${survol}`}>
 <Icone size={16} aria-hidden="true" /> {label}
 </button>
 ))}
 </div>
 )}
 </div>
 );
};

export default Dashboard;
