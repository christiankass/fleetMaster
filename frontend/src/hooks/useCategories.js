import { useCallback } from 'react';
import { api } from '../services/api';

/**
 * Hook pour les opérations CRUD sur les catégories
 */
export const useCategories = ({
  categoryForm,
  setCategoryForm,
  setShowCategoryModal,
  loadData,
  showNotification
}) => {

  const saveCategory = useCallback(async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/categories', categoryForm);
      loadData();
      setShowCategoryModal(false);
      setCategoryForm({ nom: '', description: '' });
      showNotification('Catégorie créée avec succès');
    } catch (error) {
      console.error('Erreur sauvegarde catégorie:', error);
      showNotification('Erreur lors de la sauvegarde', 'error');
    }
  }, [categoryForm, setShowCategoryModal, setCategoryForm, loadData, showNotification]);

  const deleteCategory = useCallback(async (categoryId) => {
    try {
      await api.delete(`/api/categories/${categoryId}`);
      loadData();
      showNotification('Catégorie supprimée');
    } catch (error) {
      console.error('Erreur suppression catégorie:', error);
      showNotification('Erreur lors de la suppression', 'error');
    }
  }, [loadData, showNotification]);

  return { saveCategory, deleteCategory };
};

export default useCategories;
