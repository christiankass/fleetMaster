import React from 'react';

const FactureDetailsModal = ({
  isOpen,
  facture,
  onClose,
  onPrint
}) => {
  if (!isOpen || !facture) return null;

  const getStatusBadge = (statut) => {
    const styles = {
      payee: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
      envoyee: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
      brouillon: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
    };
    const labels = {
      payee: '✅ Payée',
      envoyee: '📤 Envoyée',
      brouillon: '📝 Brouillon'
    };
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles[statut] || styles.brouillon}`}>
        {labels[statut] || '📝 Brouillon'}
      </span>
    );
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              🧾 Détails de la facture
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Informations complètes de la facture #{facture.numero || facture.id}
            </p>
          </div>
          <div className="flex items-center space-x-3">
            {onPrint && (
              <button
                onClick={() => onPrint(facture)}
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
            {/* Informations de la facture */}
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                <span className="mr-2">📋</span> Informations facture
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Numéro:</span>
                  <span className="text-gray-900 dark:text-white font-medium">#{facture.numero || facture.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Date:</span>
                  <span className="text-gray-900 dark:text-white font-medium">
                    {facture.date ? new Date(facture.date).toLocaleDateString('fr-FR') : 'Non spécifiée'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Statut:</span>
                  {getStatusBadge(facture.statut)}
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Client:</span>
                  <span className="text-gray-900 dark:text-white font-medium">
                    {facture.client_nom || 'Client non spécifié'}
                  </span>
                </div>
              </div>
            </div>

            {/* Montants */}
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                <span className="mr-2">💰</span> Montants
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Montant USD:</span>
                  <span className="text-green-600 dark:text-green-400 font-bold">
                    ${facture.montant_usd || '0.00'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Montant FC:</span>
                  <span className="text-blue-600 dark:text-blue-400 font-bold">
                    {facture.montant_fc || '0'} FC
                  </span>
                </div>
                <div className="border-t pt-2 mt-3">
                  <div className="flex justify-between text-lg font-bold">
                    <span className="text-gray-900 dark:text-white">Total:</span>
                    <span className="text-purple-600 dark:text-purple-400">
                      ${facture.montant_usd || '0.00'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Articles/Services */}
          {facture.articles && facture.articles.length > 0 && (
            <div className="mt-6 bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                <span className="mr-2">📦</span> Articles/Services ({facture.articles.length})
              </h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                  <thead className="bg-gray-100 dark:bg-gray-700">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Description</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Qté</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Prix</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                    {facture.articles.map((article, index) => (
                      <tr key={index}>
                        <td className="px-4 py-3 text-gray-900 dark:text-white">{article.description || article.nom}</td>
                        <td className="px-4 py-3 text-right text-gray-900 dark:text-white">{article.quantite || 1}</td>
                        <td className="px-4 py-3 text-right text-gray-900 dark:text-white">${article.prix_unitaire || 0}</td>
                        <td className="px-4 py-3 text-right font-medium text-gray-900 dark:text-white">
                          ${((article.quantite || 1) * (article.prix_unitaire || 0)).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Notes */}
          {facture.notes && (
            <div className="mt-6 bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2 flex items-center">
                <span className="mr-2">📝</span> Notes
              </h3>
              <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{facture.notes}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FactureDetailsModal;
