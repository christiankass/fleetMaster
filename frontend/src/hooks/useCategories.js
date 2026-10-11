import { useCallback } from 'react';
import { api } from '../services/api';
import { messageErreur } from '../services/messageErreur';

/**
 * Hook pour les opérations CRUD sur les catégories
 */
export const useCategories = ({
 categoryForm,
 setCategoryForm,
 setShowCategoryModal,
 onSuccess,
 showNotification
}) => {

 const saveCategory = useCallback(async (e) => {
 e.preventDefault();
 try {
 await api.post('/api/categories', categoryForm);
 if (onSuccess) onSuccess();
 setShowCategoryModal(false);
 setCategoryForm({ nom: '', description: '' });
 showNotification('Catégorie créée avec succès');
 } catch (error) {
 console.error('Erreur sauvegarde catégorie:', error);
 showNotification(messageErreur(error, 'Erreur lors de la sauvegarde'), 'error');
 }
 }, [categoryForm, setShowCategoryModal, setCategoryForm, onSuccess, showNotification]);

 const deleteCategory = useCallback(async (categoryId) => {
 try {
 await api.delete(`/api/categories/${categoryId}`);
 if (onSuccess) onSuccess();
 showNotification('Catégorie supprimée');
 } catch (error) {
 console.error('Erreur suppression catégorie:', error);
 showNotification(messageErreur(error, 'Erreur lors de la suppression'), 'error');
 }
 }, [onSuccess, showNotification]);

 return { saveCategory, deleteCategory };
};

export default useCategories;
