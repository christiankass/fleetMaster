import { useCallback } from 'react';
import { api } from '../services/api';

/**
 * Hook pour les opérations CRUD sur les outils
 */
export const useOutils = ({
  outilForm,
  setOutilForm,
  editingOutil,
  setEditingOutil,
  setShowOutilModal,
  onSuccess,
  showNotification,
  user
}) => {

  const saveOutil = useCallback(async (e) => {
    e.preventDefault();
    try {
      const outilData = {
        ...outilForm,
        quantite_stock: parseInt(outilForm.quantite_stock) || 0,
        prix_unitaire_usd: parseFloat(outilForm.prix_unitaire_usd) || 0,
        user_id: user?.id
      };

      if (editingOutil) {
        await api.put(`/api/outils/${editingOutil.id}`, outilData);
      } else {
        await api.post('/api/outils', outilData);
      }

      if (onSuccess) onSuccess();
      setShowOutilModal(false);
      setOutilForm({
        nom: '',
        description: '',
        numero_serie: '',
        quantite_stock: 0,
        prix_unitaire_usd: '',
        fournisseur: '',
        date_achat: '',
        statut: 'disponible'
      });
      setEditingOutil(null);
      showNotification(editingOutil ? 'Outil modifié avec succès' : 'Outil créé avec succès');
    } catch (error) {
      console.error('Erreur sauvegarde outil:', error);
      showNotification('Erreur lors de la sauvegarde', 'error');
    }
  }, [outilForm, editingOutil, setShowOutilModal, setOutilForm, setEditingOutil, onSuccess, showNotification, user]);

  return { saveOutil };
};

/**
 * Hook pour les opérations CRUD sur les équipements
 */
export const useEquipements = ({
  equipementForm,
  setEquipementForm,
  editingEquipement,
  setEditingEquipement,
  setShowEquipementModal,
  onSuccess,
  showNotification
}) => {

  const saveEquipement = useCallback(async (e) => {
    e.preventDefault();
    try {
      const equipementData = {
        ...equipementForm,
        quantite_stock: parseInt(equipementForm.quantite_stock) || 0,
        prix_unitaire_usd: parseFloat(equipementForm.prix_unitaire_usd) || 0
      };

      if (editingEquipement) {
        await api.put(`/api/equipements/${editingEquipement.id}`, equipementData);
      } else {
        await api.post('/api/equipements', equipementData);
      }

      if (onSuccess) onSuccess();
      setShowEquipementModal(false);
      setEquipementForm({
        nom: '',
        description: '',
        numero_serie: '',
        quantite_stock: 0,
        prix_unitaire_usd: '',
        fournisseur: '',
        date_achat: '',
        statut: 'disponible'
      });
      setEditingEquipement(null);
      showNotification(editingEquipement ? 'Équipement modifié avec succès' : 'Équipement créé avec succès');
    } catch (error) {
      console.error('Erreur sauvegarde équipement:', error);
      showNotification('Erreur lors de la sauvegarde', 'error');
    }
  }, [equipementForm, editingEquipement, setShowEquipementModal, setEquipementForm, setEditingEquipement, onSuccess, showNotification]);

  return { saveEquipement };
};

export default useOutils;
