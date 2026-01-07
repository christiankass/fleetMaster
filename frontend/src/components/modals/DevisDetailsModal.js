import React from 'react';

const DevisDetailsModal = ({
  isOpen,
  devis,
  onClose,
  onConvertToProforma,
  onPrint
}) => {
  if (!isOpen || !devis) return null;

  const getStatusBadge = (statut) => {
    const styles = {
      accepte: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
      refuse: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
      en_attente: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
      converti: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200'
    };
    const labels = {
      accepte: '✅ Accepté',
      refuse: '❌ Refusé',
      en_attente: '⏳ En attente',
      converti: '🔄 Converti'
    };
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles[statut] || styles.en_attente}`}>
        {labels[statut] || '⏳ En attente'}
      </span>
    );
  };

  const calculateTotal = () => {
    if (!devis.lignes || !Array.isArray(devis.lignes)) return 0;
    return devis.lignes.reduce((total, ligne) => {
      return total + ((ligne.quantite || 0) * (ligne.prix_unitaire || 0));
    }, 0);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              📋 Détails du devis
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Devis #{devis.numero || devis.id}
            </p>
          </div>
          <div className="flex items-center space-x-3">
            {onConvertToProforma && devis.statut !== 'converti' && (
              <button
                onClick={() => onConvertToProforma(devis)}
                className="px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-lg transition flex items-center gap-2"
              >
                🔄 Convertir en Proforma
              </button>
            )}
            {onPrint && (
              <button
                onClick={() => onPrint(devis)}
                className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg transition flex items-center gap-2"
              >
                🖨️ Imprimer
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
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Informations du devis */}
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                <span className="mr-2">📋</span> Informations
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Numéro:</span>
                  <span className="text-gray-900 dark:text-white font-medium">#{devis.numero || devis.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Date:</span>
                  <span className="text-gray-900 dark:text-white font-medium">
                    {devis.date_creation ? new Date(devis.date_creation).toLocaleDateString('fr-FR') : 'Non spécifiée'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Validité:</span>
                  <span className="text-gray-900 dark:text-white font-medium">
                    {devis.validite_jours || 30} jours
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Statut:</span>
                  {getStatusBadge(devis.statut)}
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Client:</span>
                  <span className="text-gray-900 dark:text-white font-medium">
                    {devis.client_nom || 'Non spécifié'}
                  </span>
                </div>
              </div>
            </div>

            {/* Montants */}
            <div className="bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                <span className="mr-2">💰</span> Montant total
              </h3>
              <div className="text-center">
                <p className="text-4xl font-bold text-blue-600 dark:text-blue-400">
                  ${(devis.montant_total_usd || calculateTotal()).toFixed(2)}
                </p>
                <p className="text-gray-500 dark:text-gray-400 mt-2">
                  {devis.devise || 'USD'}
                </p>
              </div>
            </div>
          </div>

          {/* Lignes du devis */}
          {devis.lignes && devis.lignes.length > 0 && (
            <div className="mt-6 bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                <span className="mr-2">📦</span> Lignes du devis ({devis.lignes.length})
              </h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                  <thead className="bg-gray-100 dark:bg-gray-700">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Description</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Qté</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Prix unitaire</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                    {devis.lignes.map((ligne, index) => (
                      <tr key={index}>
                        <td className="px-4 py-3 text-gray-900 dark:text-white">{ligne.description}</td>
                        <td className="px-4 py-3 text-right text-gray-900 dark:text-white">{ligne.quantite}</td>
                        <td className="px-4 py-3 text-right text-gray-900 dark:text-white">${ligne.prix_unitaire?.toFixed(2)}</td>
                        <td className="px-4 py-3 text-right font-medium text-gray-900 dark:text-white">
                          ${((ligne.quantite || 0) * (ligne.prix_unitaire || 0)).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Notes */}
          {devis.notes && (
            <div className="mt-6 bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2 flex items-center">
                <span className="mr-2">📝</span> Notes
              </h3>
              <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{devis.notes}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DevisDetailsModal;
