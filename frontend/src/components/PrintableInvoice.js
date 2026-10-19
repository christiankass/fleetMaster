import React from 'react';
import InvoiceTemplate from './InvoiceTemplate';
import ApercuA4 from './ApercuA4';
import { Printer } from 'lucide-react';

const PrintableInvoice = ({ facture, client, services, entreprise, onClose }) => {
 const handlePrint = () => {
 window.print();
 };

 // Utiliser les paramètres d'entreprise transmis ou des valeurs par défaut
 const entrepriseInfo = entreprise || {
 nom_entreprise: 'FleetMaster',
 rccm: 'CD/KIN/RCCM/23-XXXXX',
 idnat: '01-XXXXX-N00000X',
 telephone1: '+243 XXX XXX XXX',
 email: 'contact@facturapp.com',
 website: 'www.facturapp.com',
 adresse: 'Kinshasa, RDC',
 logo_url: null
 };

 return (
 <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-2 sm:p-4">
 <div className="bg-white rounded-lg shadow-xl max-w-6xl w-full max-h-[95vh] sm:max-h-[90vh] overflow-y-auto">
 {/* Barre d'actions */}
 <div className="sticky top-0 bg-white border-b border-gray-200 p-3 sm:p-4 flex justify-between items-center gap-2 print:hidden z-10">
 <h2 className="text-base sm:text-xl font-bold text-gray-900 leading-tight">Aperçu {(facture?.numero || '').startsWith('DEVIS') ? 'du devis' : (facture?.numero || '').startsWith('PRO') ? 'du proforma' : 'de la facture'}</h2>
 <div className="flex gap-2 sm:gap-3 shrink-0">
 <button
 onClick={handlePrint}
 className="bg-slate-900 hover:bg-slate-800 text-white px-3 sm:px-6 py-2 rounded-lg flex items-center gap-2 transition"
 >
 <Printer size={16} aria-hidden="true" />
 Imprimer
 </button>
 <button
 onClick={onClose}
 className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-3 sm:px-6 py-2 rounded-lg transition"
 >
 Fermer
 </button>
 </div>
 </div>

 {/* Contenu de la facture */}
 <div className="p-2 sm:p-6">
 <ApercuA4>
 <InvoiceTemplate
 facture={facture}
 client={client}
 services={services}
 entreprise={entrepriseInfo}
 />
 </ApercuA4>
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
