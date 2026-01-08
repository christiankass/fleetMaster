import { useCallback } from 'react';
import { api } from '../services/api';

/**
 * Hook pour les opérations CRUD sur les missions
 */
export const useMissions = ({
  missionForm,
  setMissionForm,
  editingMission,
  setEditingMission,
  setShowMissionModal,
  onSuccess,
  showNotification
}) => {

  const saveMission = useCallback(async (e) => {
    e.preventDefault();
    try {
      const missionData = {
        ...missionForm,
        nombre_jours: parseInt(missionForm.nombre_jours) || 1
      };

      if (editingMission) {
        await api.put(`/api/missions/${editingMission.id}`, missionData);
      } else {
        await api.post('/api/missions', missionData);
      }

      onSuccess && onSuccess();
      setShowMissionModal(false);
      setMissionForm({
        titre: '',
        province: '',
        pays: '',
        nombre_jours: 1,
        installation: '',
        equipement: '',
        vehicule: '',
        moto: '',
        rapport_installation: '',
        rapport_mission: '',
        outil_installation: '',
        autres: '',
        client_id: '',
        technicien_id: '',
        statut: 'planifiee'
      });
      setEditingMission(null);
      showNotification(editingMission ? 'Mission modifiée avec succès' : 'Mission créée avec succès');
    } catch (error) {
      console.error('Erreur sauvegarde mission:', error);
      showNotification('Erreur lors de la sauvegarde de la mission', 'error');
    }
  }, [missionForm, editingMission, setShowMissionModal, setMissionForm, setEditingMission, onSuccess, showNotification]);

  return { saveMission };
};

export default useMissions;
