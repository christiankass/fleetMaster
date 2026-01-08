import { useCallback } from 'react';
import { api } from '../services/api';

/**
 * Hook pour les opérations CRUD sur les factures
 */
export const useFactures = ({
  factureForm,
  setFactureForm,
  editingFacture,
  setEditingFacture,
  setShowFactureModal,
  onSuccess,
  showNotification
}) => {

  const saveFacture = useCallback(async (e) => {
    e.preventDefault();
    try {
      const factureData = {
        ...factureForm,
        items: factureForm.items.filter(item => item.service_id && item.quantite > 0)
      };

      if (editingFacture) {
        await api.put(`/api/factures/${editingFacture.id}`, factureData);
      } else {
        await api.post('/api/factures', factureData);
      }

      if (onSuccess) onSuccess();
      setShowFactureModal(false);
      setFactureForm({ 
        client_id: '', 
        items: [{ service_id: '', quantite: 1, prix_unitaire: '', description: '' }], 
        devise: 'USD', 
        notes: '', 
        numero: '' 
      });
      setEditingFacture(null);
      showNotification(editingFacture ? 'Facture modifiée' : 'Facture créée');
    } catch (error) {
      console.error('Erreur sauvegarde facture:', error);
      showNotification('Erreur lors de la sauvegarde', 'error');
    }
  }, [factureForm, editingFacture, setShowFactureModal, setFactureForm, setEditingFacture, onSuccess, showNotification]);

  return { saveFacture };
};

/**
 * Hook pour les opérations CRUD sur les devis
 */
export const useDevis = ({
  devisForm,
  setDevisForm,
  setShowDevisModal,
  onSuccess,
  showNotification
}) => {

  const saveDevis = useCallback(async (e) => {
    e.preventDefault();
    try {
      const devisData = {
        ...devisForm,
        items: devisForm.items.filter(item => item.service_id && item.quantite > 0),
        validite_jours: parseInt(devisForm.validite_jours) || 30
      };

      await api.post('/api/devis', devisData);

      if (onSuccess) onSuccess();
      setShowDevisModal(false);
      setDevisForm({ 
        client_id: '', 
        items: [{ service_id: '', quantite: 1, prix_unitaire: '', description: '' }], 
        devise: 'USD', 
        notes: '', 
        validite_jours: 30 
      });
      showNotification('Devis créé avec succès');
    } catch (error) {
      console.error('Erreur sauvegarde devis:', error);
      showNotification('Erreur lors de la sauvegarde du devis', 'error');
    }
  }, [devisForm, setShowDevisModal, setDevisForm, onSuccess, showNotification]);

  return { saveDevis };
};

/**
 * Hook pour les opérations CRUD sur les proformas
 */
export const useProformas = ({
  proformaForm,
  setProformaForm,
  setShowProformaModal,
  onSuccess,
  showNotification
}) => {

  const saveProforma = useCallback(async (e) => {
    e.preventDefault();
    try {
      const proformaData = {
        ...proformaForm,
        items: proformaForm.items.filter(item => item.service_id && item.quantite > 0),
        validite_jours: parseInt(proformaForm.validite_jours) || 30
      };

      await api.post('/api/proformas', proformaData);

      if (onSuccess) onSuccess();
      setShowProformaModal(false);
      setProformaForm({ 
        client_id: '', 
        items: [{ service_id: '', quantite: 1, prix_unitaire: '', description: '' }], 
        devise: 'USD', 
        notes: '', 
        validite_jours: 30 
      });
      showNotification('Proforma créé avec succès');
    } catch (error) {
      console.error('Erreur sauvegarde proforma:', error);
      showNotification('Erreur lors de la sauvegarde du proforma', 'error');
    }
  }, [proformaForm, setShowProformaModal, setProformaForm, onSuccess, showNotification]);

  return { saveProforma };
};

export default useFactures;
