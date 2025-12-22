import React from 'react';
import InvoiceTemplate from './InvoiceTemplate';

const PrintableInvoice = ({ facture, client, services, onClose }) => {
  const handlePrint = () => {
    window.print();
  };

  // Informations entreprise par défaut (à personnaliser)
  const entrepriseInfo = {
    nom: 'FacturApp',
    rccm: 'CD/KIN/RCCM/23-XXXXX',
    idnat: '01-XXXXX-N00000X',
    telephone: '+243 XXX XXX XXX',
    email: 'contact@facturapp.com',
    website: 'www.facturapp.com',
    adresse: 'Kinshasa, RDC',
    banque1: 'Equity BCDC',
    compte1: 'USD - XXXXXXXXXXXX',
    contact_nom: 'Contact Principal',
    contact_titre: 'Responsable Commercial',
    contact_tel: '+243 XXX XXX XXX',
    contact_email: 'commercial@facturapp.com'
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-6xl w-full max-h-[90vh] overflow-y-auto">
        {/* Barre d'actions */}
        <div className="sticky top-0 bg-white border-b border-gray-200 p-4 flex justify-between items-center print:hidden z-10">
          <h2 className="text-xl font-bold text-gray-900">Aperçu de la facture</h2>
          <div className="flex gap-3">
            <button
              onClick={handlePrint}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg flex items-center gap-2 transition"
            >
              <span>🖨️</span>
              Imprimer
            </button>
            <button
              onClick={onClose}
              className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-6 py-2 rounded-lg transition"
            >
              Fermer
            </button>
          </div>
        </div>

        {/* Contenu de la facture */}
        <div className="p-6">
          <InvoiceTemplate
            facture={facture}
            client={client}
            services={services}
            entreprise={entrepriseInfo}
          />
        </div>
      </div>

      {/* Style d'impression */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .invoice-template,
          .invoice-template * {
            visibility: visible;
          }
          .invoice-template {
            position: absolute;
            left: 0;
            top: 0;
          }
        }
      `}</style>
    </div>
  );
};

export default PrintableInvoice;
