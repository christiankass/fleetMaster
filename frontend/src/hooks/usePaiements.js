import { useCallback } from 'react';
import { api } from '../services/api';

/**
 * Hook pour les opérations CRUD sur les paiements
 */
export const usePaiements = ({
  paiementForm,
  setPaiementForm,
  setShowPaiementModal,
  onSuccess,
  showNotification
}) => {

  const savePaiement = useCallback(async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/paiements', paiementForm);

      if (onSuccess) onSuccess();
      setShowPaiementModal(false);
      setPaiementForm({
        facture_id: '',
        montant: '',
        devise: 'USD',
        methode_paiement: 'especes',
        reference_transaction: '',
        notes: ''
      });
      showNotification('Paiement enregistré avec succès');
    } catch (error) {
      console.error('Erreur sauvegarde paiement:', error);
      showNotification('Erreur lors de l\'enregistrement du paiement', 'error');
    }
  }, [paiementForm, setShowPaiementModal, setPaiementForm, onSuccess, showNotification]);

  return { savePaiement };
};

export default usePaiements;
