import React from 'react';

const OpportuniteDetailsModal = ({
  isOpen,
  opportunite,
  onClose,
  onEdit
}) => {
  if (!isOpen || !opportunite) return null;

  const getEtapeBadge = (etape) => {
    const styles = {
      prospect: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
      qualification: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
      proposition: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
      negociation: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
      gagnee: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
      perdue: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
    };
    const labels = {
      prospect: '🔍 Prospect',
      qualification: '📋 Qualification',
      proposition: '📄 Proposition',
      negociation: '🤝 Négociation',
      gagnee: '🏆 Gagnée',
      perdue: '❌ Perdue'
    };
    return (
      <span className={`px-3 py-1 rounded-full text-sm font-medium ${styles[etape] || styles.prospect}`}>
        {labels[etape] || '🔍 Prospect'}
      </span>
    );
  };

  const getPrioriteBadge = (priorite) => {
    const styles = {
      haute: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
      moyenne: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
      basse: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
    };
    const labels = {
      haute: '🔴 Haute',
      moyenne: '🟡 Moyenne',
      basse: '🟢 Basse'
    };
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles[priorite] || styles.moyenne}`}>
        {labels[priorite] || '🟡 Moyenne'}
      </span>
    );
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-3xl max-h-[90vh] overflow-hidden">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              💼 Détails de l'opportunité
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {opportunite.titre}
            </p>
          </div>
          <div className="flex items-center space-x-3">
            {onEdit && (
              <button
                onClick={() => onEdit(opportunite)}
                className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition flex items-center gap-2"
              >
                ✏️ Modifier
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              ✕
            </button>
          </div>
        </div>
        
        <div className="p-6 overflow-y-auto max-h-[70vh]">
          <div className="space-y-6">
            {/* Statut et priorité */}
            <div className="flex items-center justify-between">
              <div>
                <span className="text-gray-500 dark:text-gray-400 text-sm">Étape:</span>
                <div className="mt-1">{getEtapeBadge(opportunite.etape)}</div>
              </div>
              <div>
                <span className="text-gray-500 dark:text-gray-400 text-sm">Priorité:</span>
                <div className="mt-1">{getPrioriteBadge(opportunite.priorite)}</div>
              </div>
              <div>
                <span className="text-gray-500 dark:text-gray-400 text-sm">Probabilité:</span>
                <div className="mt-1">
                  <span className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                    {opportunite.probabilite || 0}%
                  </span>
                </div>
              </div>
            </div>

            {/* Valeur estimée */}
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2 flex items-center">
                <span className="mr-2">💰</span> Valeur estimée
              </h3>
              <p className="text-4xl font-bold text-green-600 dark:text-green-400">
                ${opportunite.valeur_estimee_usd?.toLocaleString() || '0'}
              </p>
            </div>

            {/* Informations */}
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                <span className="mr-2">📋</span> Informations
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Client:</span>
                  <span className="text-gray-900 dark:text-white font-medium">
                    {opportunite.client_nom || 'Non spécifié'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Date de création:</span>
                  <span className="text-gray-900 dark:text-white font-medium">
                    {opportunite.date_creation ? new Date(opportunite.date_creation).toLocaleDateString('fr-FR') : 'Non spécifiée'}
                  </span>
                </div>
              </div>
            </div>

            {/* Description */}
            {opportunite.description && (
              <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2 flex items-center">
                  <span className="mr-2">📝</span> Description
                </h3>
                <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{opportunite.description}</p>
              </div>
            )}

            {/* Notes */}
            {opportunite.notes && (
              <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2 flex items-center">
                  <span className="mr-2">💡</span> Notes
                </h3>
                <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{opportunite.notes}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default OpportuniteDetailsModal;
