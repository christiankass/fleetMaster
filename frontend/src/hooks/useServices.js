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
  loadData,
  showNotification
}) => {

  const saveService = useCallback(async (e) => {
    e.preventDefault();
    try {
      if (editingService) {
        await api.put(`/api/services/${editingService.id}`, serviceForm);
      } else {
        await api.post('/api/services', serviceForm);
      }

      loadData();
      setShowServiceModal(false);
      setServiceForm({ nom: '', description: '', prix_usd: '', categorie_id: '' });
      setEditingService(null);
      showNotification(editingService ? 'Service modifié' : 'Service créé');
    } catch (error) {
      console.error('Erreur sauvegarde service:', error);
    }
  }, [serviceForm, editingService, setShowServiceModal, setServiceForm, setEditingService, loadData, showNotification]);

  return { saveService };
};

export default useServices;
