import React from 'react';
import PrintableInvoice from './PrintableInvoice';
import PrintableClient from './PrintableClient';
import PrintableMission from './PrintableMission';
import PrintableOutil from './PrintableOutil';
import PrintableEquipement from './PrintableEquipement';
import { useApp } from '../contexts/AppContext';

/**
 * Composant regroupant tous les modaux d'impression
 * Refactorisé pour utiliser useApp() directement
 */
const PrintModals = () => {
  const {
    // Facture
    showPrintModal,
    printFacture,
    setShowPrintModal,
    setPrintFacture,
    clients,
    services,
    entrepriseSettings,
    // Client
    showPrintClientModal,
    printClient,
    setShowPrintClientModal,
    setPrintClient,
    // Mission
    showPrintMissionModal,
    printMission,
    setShowPrintMissionModal,
    setPrintMission,
    // Outil
    showPrintOutilModal,
    printOutil,
    setShowPrintOutilModal,
    setPrintOutil,
    // Equipement
    showPrintEquipementModal,
    printEquipement,
    setShowPrintEquipementModal,
    setPrintEquipement
  } = useApp();

  return (
    <>
      {/* Modal d'impression de facture */}
      {showPrintModal && printFacture && (
        <PrintableInvoice
          facture={printFacture}
          client={clients.find(c => c.id === printFacture.client_id)}
          services={services}
          entreprise={entrepriseSettings}
          onClose={() => {
            setShowPrintModal(false);
            setPrintFacture(null);
          }}
        />
      )}

      {/* Modal d'impression de fiche client */}
      {showPrintClientModal && printClient && (
        <PrintableClient
          client={printClient}
          entreprise={entrepriseSettings}
          onClose={() => {
            setShowPrintClientModal(false);
            setPrintClient(null);
          }}
        />
      )}

      {/* Modal d'impression de mission */}
      {showPrintMissionModal && printMission && (
        <PrintableMission
          mission={printMission}
          client={clients.find(c => c.id === printMission.client_id)}
          entreprise={entrepriseSettings}
          onClose={() => {
            setShowPrintMissionModal(false);
            setPrintMission(null);
          }}
        />
      )}

      {/* Modal d'impression d'outil */}
      {showPrintOutilModal && printOutil && (
        <PrintableOutil
          outil={printOutil}
          entreprise={entrepriseSettings}
          onClose={() => {
            setShowPrintOutilModal(false);
            setPrintOutil(null);
          }}
        />
      )}

      {/* Modal d'impression d'équipement */}
      {showPrintEquipementModal && printEquipement && (
        <PrintableEquipement
          equipement={printEquipement}
          entreprise={entrepriseSettings}
          onClose={() => {
            setShowPrintEquipementModal(false);
            setPrintEquipement(null);
          }}
        />
      )}
    </>
  );
};

export default PrintModals;
