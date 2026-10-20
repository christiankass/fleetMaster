import { useCallback } from 'react';
import { api } from '../services/api';
import { getAccessToken } from '../services/authStorage';
import { messageErreur } from '../services/messageErreur';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

/**
 * Hook pour les opérations CRUD sur les clients
 */
export const useClients = ({
 clientForm,
 setClientForm,
 editingClient,
 setEditingClient,
 setShowClientModal,
 setClients,
 onSuccess,
 showNotification,
 addNotification,
 t
}) => {
 
 const resetClientForm = useCallback(() => {
 setClientForm({ 
 nom: '', postnom: '', prenom: '', email: '', telephone: '', adresse: '', ville: 'Kinshasa', 
 code_postal: '', pays: 'RDC', devise_preferee: 'USD', 
 vehicules: [
 { marque: '', modele: '', numero_chassis: '', plaque: '', formule: 'Basic' }
 ]
 });
 }, [setClientForm]);

 const saveClient = useCallback(async (e) => {
 e.preventDefault();
 try {
 let savedClient;
 if (editingClient) {
 await api.put(`/api/clients/${editingClient.id}`, clientForm);
 savedClient = { ...editingClient, ...clientForm };
 } else {
 const vehiculesWithFormules = clientForm.vehicules?.filter(v => 
 v.formule && v.formule !== '' && ((v.marque && v.modele) || v.date_reabonnement)
 ) || [];
 
 if (vehiculesWithFormules.length > 0) {
 const response = await fetch(`${API_URL}/api/clients/with-proforma`, {
 method: 'POST',
 headers: {
 'Content-Type': 'application/json',
 'Authorization': `Bearer ${getAccessToken()}`
 },
 body: JSON.stringify(clientForm)
 });
 
 if (response.ok) {
 savedClient = await response.json();
 } else {
 throw new Error('Erreur lors de la création du client avec proforma');
 }
 } else {
 const response = await api.post('/api/clients', clientForm);
 savedClient = response.data || { ...clientForm, id: Date.now().toString() };
 }
 }

 setShowClientModal(false);
 resetClientForm();
 setEditingClient(null);
 
 // Recharger les données
 if (onSuccess) {
 setTimeout(() => {
 onSuccess();
 showNotification(
 editingClient 
 ? t('msg.clientUpdated', { name: `${clientForm.nom} ${clientForm.prenom}` })
 : t('msg.clientCreated', { name: `${clientForm.nom} ${clientForm.prenom}` })
 );
 }, 300);
 }
 
 } catch (error) {
 console.error('Erreur sauvegarde client:', error);
 if (addNotification) {
 addNotification('error', 'Erreur', messageErreur(error, 'Erreur lors de la sauvegarde du client'));
 }
 }
 }, [clientForm, editingClient, setShowClientModal, resetClientForm, setEditingClient, onSuccess, showNotification, addNotification, t]);

 return {
 saveClient,
 resetClientForm
 };
};

export default useClients;
