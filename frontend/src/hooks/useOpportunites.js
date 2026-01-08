import { useCallback } from 'react';
import { api } from '../services/api';

/**
 * Hook pour les opérations CRUD sur les opportunités
 */
export const useOpportunites = ({
  opportuniteForm,
  setOpportuniteForm,
  editingOpportunite,
  setEditingOpportunite,
  setShowOpportuniteModal,
  onSuccess,
  showNotification
}) => {

  const saveOpportunite = useCallback(async (e) => {
    e.preventDefault();
    try {
      const opportuniteData = {
        ...opportuniteForm,
        valeur_estimee_usd: parseFloat(opportuniteForm.valeur_estimee_usd) || 0,
        probabilite: parseInt(opportuniteForm.probabilite) || 0
      };

      if (editingOpportunite) {
        await api.put(`/api/opportunites/${editingOpportunite.id}`, opportuniteData);
      } else {
        await api.post('/api/opportunites', opportuniteData);
      }

      if (onSuccess) onSuccess();
      setShowOpportuniteModal(false);
      setOpportuniteForm({
        titre: '',
        description: '',
        client_id: '',
        valeur_estimee_usd: '',
        probabilite: 50,
        etape: 'prospect',
        notes: ''
      });
      setEditingOpportunite(null);
      showNotification(editingOpportunite ? 'Opportunité modifiée' : 'Opportunité créée');
    } catch (error) {
      console.error('Erreur sauvegarde opportunité:', error);
      showNotification('Erreur lors de la sauvegarde', 'error');
    }
  }, [opportuniteForm, editingOpportunite, setShowOpportuniteModal, setOpportuniteForm, setEditingOpportunite, onSuccess, showNotification]);

  return { saveOpportunite };
};

export default useOpportunites;
