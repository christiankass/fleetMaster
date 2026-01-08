import React from 'react';
import { useApp } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';

const SubscriptionsSection = () => {
  const { t } = useLanguage();
  const { user } = useAuth();
  const {
    clients,
    subscriptionPlans,
    currentSubscription,
    selectedSubscriptionTab,
    setSelectedSubscriptionTab,
    toggleAutoRenewal,
    handlePlanChange,
    handleSubscriptionRenewal,
    showNotification
  } = useApp();

  const currentPlan = subscriptionPlans.find(p => p.id === currentSubscription.planId);
  const vehicleCount = clients.reduce((total, client) => total + (client.vehicules?.length || 0), 0);
  const daysUntilExpiry = Math.ceil((new Date(currentSubscription.endDate) - new Date()) / (1000 * 60 * 60 * 24));

  const tabs = [
    { id: 'overview', name: t('subscriptions.tabs.overview') || 'Vue d\'ensemble', icon: '📊' },
    { id: 'plans', name: t('subscriptions.tabs.plans') || 'Plans', icon: '📋' },
    { id: 'history', name: t('subscriptions.tabs.history') || 'Historique', icon: '📄' }
  ];

  if (user?.role === 'admin') {
    tabs.push({ id: 'management', name: t('subscriptions.tabs.management') || 'Gestion', icon: '⚙️' });
  }

  const getPlanColor = (color) => {
    const colors = {
      blue: 'bg-blue-500',
      green: 'bg-green-500',
      purple: 'bg-purple-500',
      orange: 'bg-orange-500'
    };
    return colors[color] || 'bg-gray-500';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
            {t('subscriptions.title') || 'Abonnements'}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {t('subscriptions.subtitle') || 'Gérez vos abonnements et plans'}
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${
            currentSubscription.status === 'active' 
              ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
              : 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
          }`}>
            {currentSubscription.status === 'active' ? '✅ Actif' : '❌ Inactif'}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="-mb-px flex space-x-8">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setSelectedSubscriptionTab(tab.id)}
              className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${
                selectedSubscriptionTab === tab.id
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
              }`}
            >
              <span>{tab.icon}</span>
              {tab.name}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content - Overview */}
      {selectedSubscriptionTab === 'overview' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              {t('subscriptions.currentPlan') || 'Plan actuel'}
            </h4>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
              <div className="flex items-center">
                <div className={`w-12 h-12 ${getPlanColor(currentPlan?.color)} rounded-lg flex items-center justify-center mr-4`}>
                  <span className="text-white text-xl font-bold">
                    {currentPlan?.name?.charAt(0) || 'P'}
                  </span>
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Plan</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-white">
                    {currentPlan?.name || 'Standard'}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Prix</p>
                <p className="text-lg font-semibold text-gray-900 dark:text-white">
                  ${currentPlan?.price || 0}/an
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Véhicules</p>
                <p className="text-lg font-semibold text-gray-900 dark:text-white">
                  {vehicleCount}/{currentPlan?.vehicleLimit || '∞'}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Expiration</p>
                <p className={`text-lg font-semibold ${daysUntilExpiry < 30 ? 'text-red-600' : 'text-gray-900 dark:text-white'}`}>
                  {daysUntilExpiry > 0 ? `${daysUntilExpiry} jours` : 'Expiré'}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <button
                onClick={toggleAutoRenewal}
                className={`px-4 py-2 rounded-lg transition flex items-center gap-2 ${
                  currentSubscription.autoRenewal
                    ? 'bg-green-500 text-white hover:bg-green-600'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300'
                }`}
              >
                {currentSubscription.autoRenewal ? '✅' : '❌'}
                Renouvellement auto
              </button>

              <button
                onClick={() => setSelectedSubscriptionTab('plans')}
                className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition"
              >
                Changer de plan
              </button>
            </div>
          </div>

          {/* Features */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Fonctionnalités incluses
            </h4>
            <ul className="space-y-2">
              {(currentPlan?.features || ['Fonctionnalités de base']).map((feature, index) => (
                <li key={index} className="flex items-center text-gray-600 dark:text-gray-300">
                  <span className="text-green-500 mr-2">✓</span>
                  {feature}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Tab Content - Plans */}
      {selectedSubscriptionTab === 'plans' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {subscriptionPlans.map(plan => (
            <div
              key={plan.id}
              className={`bg-white dark:bg-gray-800 rounded-lg shadow p-6 border-2 transition ${
                currentSubscription.planId === plan.id
                  ? 'border-blue-500'
                  : 'border-transparent hover:border-gray-300 dark:hover:border-gray-600'
              }`}
            >
              <div className={`w-12 h-12 ${getPlanColor(plan.color)} rounded-lg flex items-center justify-center mb-4`}>
                <span className="text-white text-xl font-bold">{plan.name.charAt(0)}</span>
              </div>
              
              <h4 className="text-xl font-bold text-gray-900 dark:text-white">{plan.name}</h4>
              <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                ${plan.price}<span className="text-sm font-normal text-gray-500">/an</span>
              </p>
              
              <ul className="mt-4 space-y-2">
                {plan.features.map((feature, index) => (
                  <li key={index} className="flex items-center text-sm text-gray-600 dark:text-gray-300">
                    <span className="text-green-500 mr-2">✓</span>
                    {feature}
                  </li>
                ))}
              </ul>
              
              <button
                onClick={() => handlePlanChange(plan.id)}
                disabled={currentSubscription.planId === plan.id}
                className={`mt-6 w-full py-2 rounded-lg transition ${
                  currentSubscription.planId === plan.id
                    ? 'bg-gray-200 text-gray-500 cursor-not-allowed dark:bg-gray-700'
                    : 'bg-blue-500 text-white hover:bg-blue-600'
                }`}
              >
                {currentSubscription.planId === plan.id ? 'Plan actuel' : 'Choisir ce plan'}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Tab Content - History */}
      {selectedSubscriptionTab === 'history' && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Historique des abonnements
          </h4>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Plan</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Montant</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Statut</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {new Date(currentSubscription.startDate).toLocaleDateString('fr-FR')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {currentPlan?.name || 'Standard'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    ${currentPlan?.price || 0}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400">
                      Actif
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab Content - Management (Admin only) */}
      {selectedSubscriptionTab === 'management' && user?.role === 'admin' && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Gestion des abonnements
          </h4>
          <p className="text-gray-600 dark:text-gray-300 mb-4">
            En tant qu&apos;administrateur, vous pouvez gérer les plans d&apos;abonnement et les paramètres.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <h5 className="font-medium text-gray-900 dark:text-white">Total abonnés</h5>
              <p className="text-2xl font-bold text-blue-600">{clients.length}</p>
            </div>
            <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <h5 className="font-medium text-gray-900 dark:text-white">Revenu mensuel</h5>
              <p className="text-2xl font-bold text-green-600">${(currentPlan?.price || 0) * clients.length / 12}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SubscriptionsSection;
