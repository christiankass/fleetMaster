import { useCallback } from 'react';
import { api } from '../services/api';

/**
 * Hook pour les opérations CRUD sur les services
 */
export const useServices = ({
  serviceForm,
  setServiceForm,
  editingService,
  setEditingService,
  setShowServiceModal,
  onSuccess,
  showNotification
}) => {

  const saveService = useCallback(async (e) => {
    e.preventDefault();
    try {
      const serviceData = {
        ...serviceForm,
        prix_usd: parseFloat(serviceForm.prix_usd) || 0,
        prix_fc: parseFloat(serviceForm.prix_fc) || 0,
        duree_estimee: serviceForm.duree_estimee || null
      };

      if (editingService) {
        await api.put(`/api/services/${editingService.id}`, serviceData);
      } else {
        await api.post('/api/services', serviceData);
      }

      if (onSuccess) onSuccess();
      setShowServiceModal(false);
      setServiceForm({ nom: '', description: '', prix_usd: '', prix_fc: '', categorie_id: '', duree_estimee: '' });
      setEditingService(null);
      showNotification(editingService ? 'Service modifié' : 'Service créé');
    } catch (error) {
      console.error('Erreur sauvegarde service:', error);
      showNotification('Erreur lors de la sauvegarde', 'error');
    }
  }, [serviceForm, editingService, setShowServiceModal, setServiceForm, setEditingService, onSuccess, showNotification]);

  return { saveService };
};

export default useServices;
