import React from 'react';

const PaiementDetailsModal = ({
  isOpen,
  paiement,
  onClose
}) => {
  if (!isOpen || !paiement) return null;

  const getMethodeLabel = (methode) => {
    const labels = {
      especes: '💵 Espèces',
      carte: '💳 Carte bancaire',
      virement: '🏦 Virement',
      mobile: '📱 Mobile Money',
      cheque: '📄 Chèque'
    };
    return labels[methode] || methode;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              💳 Détails du paiement
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Informations du paiement #{paiement.id}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            ✕
          </button>
        </div>
        
        <div className="p-6 overflow-y-auto">
          <div className="space-y-6">
            {/* Informations du paiement */}
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                <span className="mr-2">📋</span> Informations
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Référence:</span>
                  <span className="text-gray-900 dark:text-white font-medium">#{paiement.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Date:</span>
                  <span className="text-gray-900 dark:text-white font-medium">
                    {paiement.date ? new Date(paiement.date).toLocaleDateString('fr-FR') : 'Non spécifiée'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Méthode:</span>
                  <span className="text-gray-900 dark:text-white font-medium">
                    {getMethodeLabel(paiement.methode_paiement)}
                  </span>
                </div>
                {paiement.reference_transaction && (
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-gray-400">Réf. transaction:</span>
                    <span className="text-gray-900 dark:text-white font-medium">
                      {paiement.reference_transaction}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Montants */}
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                <span className="mr-2">💰</span> Montant
              </h3>
              <div className="text-center">
                <p className="text-4xl font-bold text-green-600 dark:text-green-400">
                  ${paiement.montant || '0.00'}
                </p>
                <p className="text-gray-500 dark:text-gray-400 mt-2">
                  {paiement.devise || 'USD'}
                </p>
              </div>
            </div>

            {/* Facture associée */}
            {paiement.facture_numero && (
              <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2 flex items-center">
                  <span className="mr-2">🧾</span> Facture associée
                </h3>
                <p className="text-gray-900 dark:text-white">
                  Facture #{paiement.facture_numero}
                </p>
              </div>
            )}

            {/* Notes */}
            {paiement.notes && (
              <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2 flex items-center">
                  <span className="mr-2">📝</span> Notes
                </h3>
                <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{paiement.notes}</p>
              </div>
            )}
          </div>
        </div>

        <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-white rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};

export default PaiementDetailsModal;
