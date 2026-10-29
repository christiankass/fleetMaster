import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, CheckCircle, Clock, X } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';

const CalendarWidget = () => {
  const { rappels, toggleRappelStatus, setShowRappelModal } = useApp();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);
  
  // Navigation du calendrier
  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };
  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth();

  // Les jours du mois
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();
  
  // Ajuster pour que Lundi soit le premier jour de la semaine (1 = Lundi, 0 = Dimanche -> 7)
  const startDay = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;

  // Calcul des états des jours
  const dayStatuses = useMemo(() => {
    const statuses = {};
    if (!rappels) return statuses;
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    rappels.forEach(rappel => {
      const rappelDate = new Date(rappel.date_prevue);
      // Ignorer si ce n'est pas le même mois/année
      if (rappelDate.getFullYear() !== currentYear || rappelDate.getMonth() !== currentMonth) return;
      
      const day = rappelDate.getDate();
      if (!statuses[day]) {
        statuses[day] = { hasPending: false, hasPast: false, hasCompleted: false, rappels: [] };
      }
      
      statuses[day].rappels.push(rappel);
      
      if (rappel.statut === 'termine' || rappel.couleur === 'vert') {
        statuses[day].hasCompleted = true;
      } else if (rappel.couleur === 'rouge') {
        statuses[day].hasPast = true; // Utilisé pour Rouge
      } else {
        statuses[day].hasPending = true; // Utilisé pour Jaune
      }
    });
    
    return statuses;
  }, [rappels, currentMonth, currentYear]);

  // Construction de la grille (jours vides avant + jours du mois)
  const days = [];
  for (let i = 0; i < startDay; i++) {
    days.push(<div key={`empty-${i}`} className="w-8 h-8 md:w-10 md:h-10"></div>);
  }
  
  for (let day = 1; day <= daysInMonth; day++) {
    const status = dayStatuses[day];
    const isToday = day === new Date().getDate() && currentMonth === new Date().getMonth() && currentYear === new Date().getFullYear();
    
    let circleClass = "transparent";
    let textClass = "text-slate-700";
    
    if (status) {
      if (status.hasPast) {
        circleClass = "bg-red-500 text-white";
        textClass = "text-white";
      } else if (status.hasPending) {
        circleClass = "bg-amber-400 text-white";
        textClass = "text-white";
      } else if (status.hasCompleted) {
        circleClass = "bg-emerald-500 text-white";
        textClass = "text-white";
      }
    } else if (isToday) {
      circleClass = "bg-slate-200";
    }

    days.push(
      <button
        key={day}
        onClick={() => {
          if (status) {
            setSelectedDate(new Date(currentYear, currentMonth, day));
          }
        }}
        className={`relative w-8 h-8 md:w-10 md:h-10 flex items-center justify-center rounded-full transition-all text-sm
          ${circleClass !== 'transparent' ? circleClass : 'hover:bg-slate-100'}
          ${status ? 'cursor-pointer hover:shadow-md transform hover:scale-110' : 'cursor-default'}
        `}
      >
        <span className={`font-medium ${textClass}`}>{day}</span>
        {status && status.rappels && status.rappels.length >= 2 && (
          <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-slate-900 text-[10px] font-bold text-white ring-2 ring-white">
            {status.rappels.length}
          </span>
        )}
      </button>
    );
  }

  // Jours de la semaine
  const weekDays = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

  const selectedDateRappels = selectedDate ? (dayStatuses[selectedDate.getDate()]?.rappels || []) : [];

  return (
    <div className="relative h-full flex flex-col justify-center">
      {/* En-tête du calendrier */}
      <div className="flex items-center justify-between mb-4">
        <h4 className="font-semibold text-slate-800 capitalize">
          {currentDate.toLocaleString('fr-FR', { month: 'long', year: 'numeric' })}
        </h4>
        <div className="flex space-x-2">
          <button onClick={prevMonth} className="p-1 rounded-lg hover:bg-slate-100 text-slate-600 transition-colors">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button onClick={nextMonth} className="p-1 rounded-lg hover:bg-slate-100 text-slate-600 transition-colors">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Grille du calendrier */}
      <div className="grid grid-cols-7 gap-1 md:gap-2 mb-2 text-center place-items-center">
        {weekDays.map((d, i) => (
          <div key={i} className="text-xs font-semibold text-slate-400 w-8 md:w-10">{d}</div>
        ))}
        {days}
      </div>

      {/* Légende */}
      <div className="flex flex-wrap justify-center gap-3 mt-6 text-xs text-slate-500">
        <div className="flex items-center"><div className="w-3 h-3 rounded-full bg-red-500 mr-1.5"></div> Urgent</div>
        <div className="flex items-center"><div className="w-3 h-3 rounded-full bg-amber-400 mr-1.5"></div> À venir</div>
        <div className="flex items-center"><div className="w-3 h-3 rounded-full bg-emerald-500 mr-1.5"></div> Terminé</div>
      </div>

      {/* Pop-up Modale pour les détails du jour */}
      {selectedDate && (
        <div className="absolute inset-0 z-10 bg-white rounded-xl shadow-2xl border-2 border-violet-400 flex flex-col transform transition-all">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50 rounded-t-xl">
            <h4 className="font-bold text-slate-800 flex items-center">
              <CalendarIcon className="w-4 h-4 mr-2 text-slate-500" />
              {selectedDate.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
            </h4>
            <button onClick={() => setSelectedDate(null)} className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-full transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="p-4 overflow-y-auto flex-1">
            {selectedDateRappels.length > 0 ? (
              <div className="space-y-3">
                {selectedDateRappels.map(rappel => {
                  const isDone = rappel.statut === 'termine' || rappel.couleur === 'vert';
                  const isUrgent = rappel.couleur === 'rouge' && !isDone;
                  
                  return (
                    <div key={rappel.id} className={`p-3 border rounded-lg flex items-start space-x-3 transition-all ${isDone ? 'bg-slate-50 border-slate-100 opacity-70' : 'bg-white border-slate-200'}`}>
                      <button 
                        onClick={() => toggleRappelStatus(rappel)}
                        className={`mt-0.5 rounded-md p-1.5 ${isDone ? 'bg-slate-200 text-slate-500' : isUrgent ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600'} hover:bg-slate-200 transition-colors`}
                      >
                        {isDone ? <CheckCircle className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                      </button>
                      <div className="flex-1">
                        <p className={`text-sm font-bold ${isDone ? 'text-slate-500 line-through' : isUrgent ? 'text-red-600' : 'text-slate-800'}`}>
                          {rappel.titre}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          {new Date(rappel.date_prevue).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                          {rappel.client_nom ? ` - ${rappel.client_nom}` : ''}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-slate-500 text-center py-4">Aucun rappel pour ce jour.</p>
            )}
          </div>
          <div className="p-4 border-t border-slate-100">
             <button 
              onClick={() => {
                setShowRappelModal(true);
                setSelectedDate(null);
              }}
              className="w-full py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Nouveau rappel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// Icône locale pour l'en-tête du popup
const CalendarIcon = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
    <line x1="16" y1="2" x2="16" y2="6"></line>
    <line x1="8" y1="2" x2="8" y2="6"></line>
    <line x1="3" y1="10" x2="21" y2="10"></line>
  </svg>
);

export default CalendarWidget;
