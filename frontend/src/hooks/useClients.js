import { useCallback } from 'react';
import { api } from '../services/api';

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
  showNotification,
  addNotification,
  fetchClientSubscriptions,
  t
}) => {
  
  const resetClientForm = useCallback(() => {
    setClientForm({ 
      nom: '', postnom: '', prenom: '', email: '', telephone: '', adresse: '', ville: 'Kinshasa', 
      code_postal: '', pays: 'RDC', devise_preferee: 'USD', 
      vehicules: [
        { marque: '', modele: '', numero_chassis: '', plaque: '', formule: 'basic' }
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
          v.formule && v.formule !== '' && v.marque && v.modele
        ) || [];
        
        if (vehiculesWithFormules.length > 0) {
          const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/clients/with-proforma`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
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
      
      setTimeout(async () => {
        try {
          const response = await api.get('/api/clients');
          setClients(response.data || []);
          
          if (savedClient?.id && fetchClientSubscriptions) {
            await fetchClientSubscriptions(savedClient.id);
          }
        } catch (error) {
          console.error('Erreur rechargement clients:', error);
        }
        
        setTimeout(() => {
          showNotification(
            t('msg.clientCreated', { name: `${clientForm.nom} ${clientForm.prenom}` })
          );
        }, 100);
      }, 300);
      
    } catch (error) {
      console.error('Erreur sauvegarde client:', error);
      addNotification('error', 'Erreur', 'Erreur lors de la sauvegarde du client');
    }
  }, [clientForm, editingClient, setShowClientModal, resetClientForm, setEditingClient, setClients, fetchClientSubscriptions, showNotification, addNotification, t]);

  return {
    saveClient,
    resetClientForm
  };
};

export default useClients;
