import React from 'react';

const Dashboard = ({
  stats,
  clients,
  services,
  factures,
  missions,
  mesOutils,
  missionStats,
  tauxChange,
  user,
  t,
  setActiveSection,
  setSelectedFactureTab,
  setShowFactureModal,
  setShowDevisModal,
  setShowOutilModal,
  setSelectedMissionDetails,
  setShowMissionDetailsModal
}) => {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        {/* Stats cards */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 lg:p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 lg:w-12 lg:h-12 bg-blue-500 rounded-md flex items-center justify-center">
                <span className="text-white text-lg lg:text-xl font-bold">👥</span>
              </div>
            </div>
            <div className="ml-3 lg:ml-5 w-0 flex-1">
              <dl>
                <dt className="text-xs lg:text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
                  {t('dashboard.stats.totalClients')}
                </dt>
                <dd className="text-lg lg:text-xl font-bold text-gray-900 dark:text-white">
                  {stats.totalClients || clients.length || 0}
                </dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 lg:p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 lg:w-12 lg:h-12 bg-green-500 rounded-md flex items-center justify-center">
                <span className="text-white text-lg lg:text-xl font-bold">⚙️</span>
              </div>
            </div>
            <div className="ml-3 lg:ml-5 w-0 flex-1">
              <dl>
                <dt className="text-xs lg:text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
                  {t('dashboard.stats.totalProducts')}
                </dt>
                <dd className="text-lg lg:text-xl font-bold text-gray-900 dark:text-white">
                  {stats.totalServices || services.length || 0}
                </dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 lg:p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 lg:w-12 lg:h-12 bg-purple-500 rounded-md flex items-center justify-center">
                <span className="text-white text-lg lg:text-xl font-bold">📄</span>
              </div>
            </div>
            <div className="ml-3 lg:ml-5 w-0 flex-1">
              <dl>
                <dt className="text-xs lg:text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
                  {t('dashboard.stats.totalInvoices')}
                </dt>
                <dd className="text-lg lg:text-xl font-bold text-gray-900 dark:text-white">
                  {stats.totalFactures || factures.length || 0}
                </dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 lg:p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 lg:w-12 lg:h-12 bg-yellow-500 rounded-md flex items-center justify-center">
                <span className="text-white text-lg lg:text-xl font-bold">💰</span>
              </div>
            </div>
            <div className="ml-3 lg:ml-5 w-0 flex-1">
              <dl>
                <dt className="text-xs lg:text-sm font-medium text-gray-500 dark:text-gray-400 truncate">
                  {t('dashboard.stats.totalRevenue')}
                </dt>
                <dd className="text-lg lg:text-xl font-bold text-gray-900 dark:text-white">
                  ${(stats.totalRevenue || 0).toFixed(2)}
                </dd>
              </dl>
            </div>
          </div>
        </div>
      </div>

      {/* Raccourcis Actions Rapides */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center">
          <span className="mr-2">⚡</span>
          Actions Rapides
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Raccourci Nouvelle Facture */}
          <button
            onClick={() => {
              setActiveSection('factures');
              setSelectedFactureTab('factures');
              setTimeout(() => setShowFactureModal(true), 100);
            }}
            className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-lg p-4 shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-between group"
          >
            <div className="flex items-center space-x-3">
              <div className="bg-white bg-opacity-20 rounded-lg p-3">
                <span className="text-2xl">📄</span>
              </div>
              <div className="text-left">
                <h4 className="font-bold text-base">Nouvelle Facture</h4>
                <p className="text-xs text-blue-100">Créer une facture</p>
              </div>
            </div>
            <span className="text-2xl opacity-0 group-hover:opacity-100 transition-opacity">→</span>
          </button>

          {/* Raccourci Nouveau Devis */}
          <button
            onClick={() => {
              setActiveSection('factures');
              setSelectedFactureTab('devis');
              setTimeout(() => setShowDevisModal(true), 100);
            }}
            className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white rounded-lg p-4 shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-between group"
          >
            <div className="flex items-center space-x-3">
              <div className="bg-white bg-opacity-20 rounded-lg p-3">
                <span className="text-2xl">📋</span>
              </div>
              <div className="text-left">
                <h4 className="font-bold text-base">Nouveau Devis</h4>
                <p className="text-xs text-green-100">Créer un devis</p>
              </div>
            </div>
            <span className="text-2xl opacity-0 group-hover:opacity-100 transition-opacity">→</span>
          </button>

          {/* Raccourci Outils */}
          <button
            onClick={() => {
              setActiveSection('tools');
              setTimeout(() => setShowOutilModal(true), 100);
            }}
            className="bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-lg p-4 shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-between group"
          >
            <div className="flex items-center space-x-3">
              <div className="bg-white bg-opacity-20 rounded-lg p-3">
                <span className="text-2xl">🔧</span>
              </div>
              <div className="text-left">
                <h4 className="font-bold text-base">Nouvel Outil</h4>
                <p className="text-xs text-orange-100">Ajouter un outil</p>
              </div>
            </div>
            <span className="text-2xl opacity-0 group-hover:opacity-100 transition-opacity">→</span>
          </button>

          {/* Raccourci Rapports */}
          <button
            onClick={() => setActiveSection('reports')}
            className="bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white rounded-lg p-4 shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-between group"
          >
            <div className="flex items-center space-x-3">
              <div className="bg-white bg-opacity-20 rounded-lg p-3">
                <span className="text-2xl">📊</span>
              </div>
              <div className="text-left">
                <h4 className="font-bold text-base">Rapports</h4>
                <p className="text-xs text-purple-100">Voir les statistiques</p>
              </div>
            </div>
            <span className="text-2xl opacity-0 group-hover:opacity-100 transition-opacity">→</span>
          </button>
        </div>
      </div>

      {/* Graphique Circulaire des Revenus */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center">
            <span className="mr-2">📊</span>
            Répartition des Revenus
          </h3>
          <select 
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm dark:bg-gray-700 dark:text-white"
            defaultValue="month"
          >
            <option value="week">Cette semaine</option>
            <option value="month">Ce mois</option>
            <option value="year">Cette année</option>
          </select>
        </div>

        <div className="flex flex-col lg:flex-row items-center justify-center gap-8">
          {/* Graphique Circulaire SVG */}
          <div className="relative w-64 h-64">
            <svg viewBox="0 0 200 200" className="transform -rotate-90">
              {/* Factures payées - 70% (Vert) */}
              <circle
                cx="100"
                cy="100"
                r="80"
                fill="transparent"
                stroke="#10B981"
                strokeWidth="40"
                strokeDasharray={`${70 * 5.027} ${100 * 5.027}`}
                strokeDashoffset="0"
                className="transition-all duration-1000"
              />
              {/* Devis en attente - 20% (Jaune) */}
              <circle
                cx="100"
                cy="100"
                r="80"
                fill="transparent"
                stroke="#F59E0B"
                strokeWidth="40"
                strokeDasharray={`${20 * 5.027} ${100 * 5.027}`}
                strokeDashoffset={`-${70 * 5.027}`}
                className="transition-all duration-1000"
              />
              {/* Proformas - 10% (Bleu) */}
              <circle
                cx="100"
                cy="100"
                r="80"
                fill="transparent"
                stroke="#3B82F6"
                strokeWidth="40"
                strokeDasharray={`${10 * 5.027} ${100 * 5.027}`}
                strokeDashoffset={`-${90 * 5.027}`}
                className="transition-all duration-1000"
              />
              {/* Centre du cercle avec total */}
              <circle
                cx="100"
                cy="100"
                r="60"
                fill="white"
                className="dark:fill-gray-700"
              />
              <text
                x="100"
                y="95"
                textAnchor="middle"
                className="text-xs fill-gray-500 dark:fill-gray-400 transform rotate-90"
                style={{ transformOrigin: 'center' }}
              >
                Total
              </text>
              <text
                x="100"
                y="110"
                textAnchor="middle"
                className="text-lg font-bold fill-gray-900 dark:fill-white transform rotate-90"
                style={{ transformOrigin: 'center' }}
              >
                ${(stats.totalRevenue || 0).toFixed(0)}
              </text>
            </svg>
          </div>

          {/* Légende */}
          <div className="space-y-4 w-full lg:w-auto">
            {/* Factures payées */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 rounded-full bg-green-500"></div>
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">Factures payées</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">70% du total</p>
                </div>
              </div>
              <span className="text-sm font-bold text-gray-900 dark:text-white">
                ${((stats.totalRevenue || 0) * 0.7).toFixed(2)}
              </span>
            </div>

            {/* Devis en attente */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 rounded-full bg-yellow-500"></div>
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">Devis en attente</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">20% du total</p>
                </div>
              </div>
              <span className="text-sm font-bold text-gray-900 dark:text-white">
                ${((stats.totalRevenue || 0) * 0.2).toFixed(2)}
              </span>
            </div>

            {/* Proformas */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-4 h-4 rounded-full bg-blue-500"></div>
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">Proformas</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">10% du total</p>
                </div>
              </div>
              <span className="text-sm font-bold text-gray-900 dark:text-white">
                ${((stats.totalRevenue || 0) * 0.1).toFixed(2)}
              </span>
            </div>

            {/* Total */}
            <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
              <div className="flex justify-between items-center">
                <span className="text-base font-bold text-gray-900 dark:text-white">💰 Total Revenus</span>
                <span className="text-xl font-bold text-green-600 dark:text-green-400">
                  ${(stats.totalRevenue || 0).toFixed(2)}
                </span>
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
              <div className="text-gray-700 text-sm font-medium opacity-90">📅 Planifiées</div>
              <div className="text-gray-800 text-3xl font-bold mt-1">{missionStats.planifiees}</div>
            </div>
            <div className="bg-white border border-gray-300 rounded-lg p-4">
              <div className="text-gray-700 text-sm font-medium opacity-90">🔄 En cours</div>
              <div className="text-gray-800 text-3xl font-bold mt-1">{missionStats.en_cours}</div>
            </div>
            <div className="bg-white border border-gray-300 rounded-lg p-4">
              <div className="text-gray-700 text-sm font-medium opacity-90">✅ Terminées</div>
              <div className="text-gray-800 text-3xl font-bold mt-1">{missionStats.terminees}</div>
            </div>
          </div>

          {/* Liste des missions du technicien */}
          <div className="mt-6">
            <h4 className="text-lg font-semibold text-gray-800 mb-3">📋 Missions assignées</h4>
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
                      <p className="text-gray-700 text-sm mt-1">
                        📍 {mission.pays}, {mission.province}
                      </p>
                      <p className="text-gray-600 text-xs mt-1">
                        ⏱️ {mission.nombre_jours} jour(s)
                      </p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                      mission.statut === 'terminee' ? 'bg-green-500 text-white' :
                      mission.statut === 'en_cours' ? 'bg-blue-500 text-white' :
                      'bg-yellow-500 text-white'
                    }`}>
                      {mission.statut === 'terminee' ? '✅' :
                       mission.statut === 'en_cours' ? '🔄' :
                       '📅'}
                    </span>
                  </div>
                </div>
              ))}
              {(!Array.isArray(missions) || missions.length === 0) && (
                <div className="text-gray-600 text-center py-4">
                  Aucune mission assignée
                </div>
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

          {/* Liste des outils du technicien */}
          <div className="mt-6">
            <h4 className="text-lg font-semibold text-gray-800 mb-3">🔧 Mes outils assignés</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {Array.isArray(mesOutils) && mesOutils.map((outil) => (
                <div key={outil.id} className="bg-white border border-gray-300 rounded-lg p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h5 className="text-gray-800 font-semibold text-sm">{outil.nom}</h5>
                      {outil.reference && (
                        <p className="text-gray-600 text-xs mt-1">
                          Réf: {outil.reference}
                        </p>
                      )}
                      <p className="text-gray-600 text-xs mt-1">
                        Qté: {outil.quantite_disponible || outil.quantite_stock}
                      </p>
                    </div>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      outil.etat === 'neuf' ? 'bg-green-500 text-white' :
                      outil.etat === 'bon' ? 'bg-blue-500 text-white' :
                      outil.etat === 'use' ? 'bg-yellow-500 text-white' :
                      'bg-red-500 text-white'
                    }`}>
                      {outil.etat}
                    </span>
                  </div>
                </div>
              ))}
              {(!Array.isArray(mesOutils) || mesOutils.length === 0) && (
                <div className="text-gray-600 text-center py-4 col-span-2">
                  Aucun outil assigné
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Taux de change */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 lg:p-6">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">
              💱 {t('dashboard.exchangeRate')}
            </h3>
            <p className="text-3xl font-bold text-green-600 mt-2">
              1 USD = {tauxChange.taux_change_actuel.toLocaleString()} FC
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
