import { useState, useCallback } from 'react';

const BASE_URL = process.env.REACT_APP_BACKEND_URL;

/**
 * Hook pour la gestion des abonnements
 */
export const useSubscriptions = ({
  clients,
  backendSubscriptionPlans,
  setBackendSubscriptionPlans,
  subscriptionPlans,
  setSubscriptionPlans,
  clientSubscriptions,
  setClientSubscriptions,
  addNotification,
  user
}) => {
  const [subscriptionLoading, setSubscriptionLoading] = useState(false);
  const [subscriptionError, setSubscriptionError] = useState(null);

  // Récupérer les plans d'abonnement depuis le backend
  const fetchBackendSubscriptionPlans = useCallback(async () => {
    try {
      setSubscriptionLoading(true);
      setSubscriptionError(null);
      
      const token = localStorage.getItem('accessToken');
      
      if (!token || !user) {
        setSubscriptionLoading(false);
        return;
      }
      
      const response = await fetch(`${BASE_URL}/api/subscription-plans`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const plans = await response.json();
        setBackendSubscriptionPlans(plans);
        
        requestAnimationFrame(() => {
          const updatedPlans = subscriptionPlans.map(frontendPlan => {
            const backendPlan = plans.find(p => p.name.toLowerCase() === frontendPlan.name.toLowerCase());
            if (backendPlan) {
              return {
                ...frontendPlan,
                price: backendPlan.price_usd,
                price_fc: backendPlan.price_fc
              };
            }
            return frontendPlan;
          });
          setSubscriptionPlans(updatedPlans);
        });
      } else {
        console.warn('Impossible de charger les plans d\'abonnement');
        setSubscriptionError('Plans d\'abonnement indisponibles');
      }
    } catch (error) {
      console.warn('Erreur récupération plans (non critique):', error);
      setSubscriptionError('Erreur chargement plans');
    } finally {
      setSubscriptionLoading(false);
    }
  }, [user, subscriptionPlans, setBackendSubscriptionPlans, setSubscriptionPlans]);

  // Récupérer les abonnements d'un client spécifique
  const fetchClientSubscriptions = useCallback(async (clientId) => {
    try {
      const response = await fetch(`${BASE_URL}/api/clients/${clientId}/subscriptions`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('accessToken')}` }
      });

      if (response.ok) {
        const subscriptionData = await response.json();
        setClientSubscriptions(prev => ({
          ...prev,
          [clientId]: subscriptionData
        }));
        return subscriptionData;
      } else {
        throw new Error('Erreur lors de la récupération des abonnements');
      }
    } catch (error) {
      console.error('Erreur récupération abonnements:', error);
      return null;
    }
  }, [setClientSubscriptions]);

  // Récupérer tous les abonnements de tous les clients
  const fetchAllClientSubscriptions = useCallback(async () => {
    try {
      setSubscriptionLoading(true);
      setSubscriptionError(null);
      
      if (!clients || clients.length === 0) {
        setSubscriptionLoading(false);
        return;
      }
      
      for (const client of clients) {
        try {
          await fetchClientSubscriptions(client.id);
          await new Promise(resolve => setTimeout(resolve, 50));
        } catch (error) {
          console.warn(`Erreur abonnements client ${client.id}:`, error);
        }
      }
    } catch (error) {
      console.warn('Erreur récupération abonnements (non critique):', error);
      setSubscriptionError('Erreur chargement abonnements');
    } finally {
      setSubscriptionLoading(false);
    }
  }, [clients, fetchClientSubscriptions]);

  // Créer un abonnement pour un véhicule
  const createVehicleSubscription = useCallback(async (clientId, vehicleIndex, planId) => {
    try {
      const response = await fetch(`${BASE_URL}/api/clients/${clientId}/subscriptions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({
          client_id: clientId,
          vehicle_index: vehicleIndex,
          plan_id: planId,
          auto_renewal: true
        })
      });

      if (response.ok) {
        const result = await response.json();
        addNotification('success', 'Abonnement créé', `Abonnement créé pour le véhicule ${result.vehicle.marque} ${result.vehicle.modele}`);
        return result;
      } else {
        throw new Error('Erreur lors de la création de l\'abonnement');
      }
    } catch (error) {
      console.error('Erreur création abonnement:', error);
      addNotification('error', 'Erreur', 'Erreur lors de la création de l\'abonnement');
      return null;
    }
  }, [addNotification]);

  // Mettre à jour un abonnement
  const updateVehicleSubscription = useCallback(async (clientId, vehicleIndex, newPlanId, subscriptionId) => {
    try {
      const response = await fetch(`${BASE_URL}/api/subscriptions/${subscriptionId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        body: JSON.stringify({
          plan_id: newPlanId,
          vehicle_index: vehicleIndex
        })
      });

      if (response.ok) {
        const result = await response.json();
        addNotification('success', 'Abonnement modifié', 'L\'abonnement a été mis à jour');
        await fetchClientSubscriptions(clientId);
        return result;
      } else {
        throw new Error('Erreur lors de la mise à jour');
      }
    } catch (error) {
      console.error('Erreur mise à jour abonnement:', error);
      addNotification('error', 'Erreur', 'Erreur lors de la mise à jour de l\'abonnement');
      return null;
    }
  }, [addNotification, fetchClientSubscriptions]);

  // Activer/Désactiver le renouvellement automatique
  const toggleVehicleAutoRenewal = useCallback(async (clientId, vehicleIndex, subscription) => {
    try {
      const response = await fetch(`${BASE_URL}/api/subscriptions/${subscription.id}/toggle-renewal`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });

      if (response.ok) {
        const result = await response.json();
        addNotification('success', 'Renouvellement', `Renouvellement automatique ${result.auto_renewal ? 'activé' : 'désactivé'}`);
        await fetchClientSubscriptions(clientId);
        return result;
      }
    } catch (error) {
      console.error('Erreur toggle auto-renewal:', error);
      addNotification('error', 'Erreur', 'Erreur lors de la modification');
    }
  }, [addNotification, fetchClientSubscriptions]);

  // Synchroniser les abonnements avec les formules des véhicules
  const synchronizeSubscriptions = useCallback(async (clientId, client) => {
    try {
      const vehiclesWithFormulas = client.vehicules?.filter(v => v.formule && v.formule !== '') || [];
      
      if (vehiclesWithFormulas.length === 0) return;

      const existingSubscriptions = await fetchClientSubscriptions(clientId);
      
      for (let vehicleIndex = 0; vehicleIndex < vehiclesWithFormulas.length; vehicleIndex++) {
        const vehicule = vehiclesWithFormulas[vehicleIndex];
        const hasExistingSubscription = existingSubscriptions?.subscriptions?.some(
          sub => sub.vehicle_index === vehicleIndex && sub.status === 'active'
        );

        if (!hasExistingSubscription) {
          const plan = backendSubscriptionPlans.find(p => 
            p.name.toLowerCase() === vehicule.formule.toLowerCase()
          );
          
          if (plan) {
            await createVehicleSubscription(clientId, vehicleIndex, plan.id);
          }
        }
      }

      await fetchClientSubscriptions(clientId);
    } catch (error) {
      console.error('Erreur synchronisation abonnements:', error);
    }
  }, [fetchClientSubscriptions, backendSubscriptionPlans, createVehicleSubscription]);

  // Créer un abonnement pour un véhicule existant
  const createVehicleSubscriptionForVehicle = useCallback(async (clientId, vehicleIndex) => {
    try {
      const client = clients.find(c => c.id === clientId);
      if (!client || !client.vehicules || !client.vehicules[vehicleIndex]) {
        throw new Error('Véhicule non trouvé');
      }

      const vehicule = client.vehicules[vehicleIndex];
      const plan = backendSubscriptionPlans.find(p => 
        p.name.toLowerCase() === (vehicule.formule || 'basic').toLowerCase()
      );

      if (!plan) {
        throw new Error('Plan non trouvé');
      }

      return await createVehicleSubscription(clientId, vehicleIndex, plan.id);
    } catch (error) {
      console.error('Erreur création abonnement véhicule:', error);
      addNotification('error', 'Erreur', error.message);
      return null;
    }
  }, [clients, backendSubscriptionPlans, createVehicleSubscription, addNotification]);

  // Générer une proforma pour un client existant
  const generateProformaForExistingClient = useCallback(async (clientId) => {
    try {
      const response = await fetch(`${BASE_URL}/api/clients/${clientId}/generate-proforma`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        }
      });

      if (response.ok) {
        const result = await response.json();
        addNotification('success', 'Proforma générée', 'La proforma a été générée avec succès');
        return result;
      } else {
        throw new Error('Erreur lors de la génération de la proforma');
      }
    } catch (error) {
      console.error('Erreur génération proforma:', error);
      addNotification('error', 'Erreur', 'Erreur lors de la génération de la proforma');
      return null;
    }
  }, [addNotification]);

  // Calculer le montant total des abonnements d'un client
  const calculateClientSubscriptionTotal = useCallback((clientId) => {
    const clientSub = clientSubscriptions[clientId];
    
    if (!clientSub) {
      return { 
        monthly_usd: 0, 
        monthly_fc: 0, 
        annual_usd: 0, 
        annual_fc: 0, 
        active_subscriptions: 0 
      };
    }

    if (clientSub.total_monthly_usd !== undefined) {
      return {
        monthly_usd: clientSub.total_monthly_usd || 0,
        monthly_fc: clientSub.total_monthly_fc || 0,
        annual_usd: (clientSub.total_monthly_usd || 0) * 12,
        annual_fc: (clientSub.total_monthly_fc || 0) * 12,
        active_subscriptions: clientSub.subscriptions?.filter(s => s.status === 'active').length || 0
      };
    }

    const activeSubscriptions = clientSub.subscriptions?.filter(s => s.status === 'active') || [];
    let totalUSD = 0;
    let totalFC = 0;

    activeSubscriptions.forEach(sub => {
      totalUSD += sub.plan?.price_usd || 0;
      totalFC += sub.plan?.price_fc || 0;
    });

    return {
      monthly_usd: totalUSD,
      monthly_fc: totalFC,
      annual_usd: totalUSD * 12,
      annual_fc: totalFC * 12,
      active_subscriptions: activeSubscriptions.length
    };
  }, [clientSubscriptions]);

  return {
    subscriptionLoading,
    subscriptionError,
    fetchBackendSubscriptionPlans,
    fetchClientSubscriptions,
    fetchAllClientSubscriptions,
    createVehicleSubscription,
    updateVehicleSubscription,
    toggleVehicleAutoRenewal,
    synchronizeSubscriptions,
    createVehicleSubscriptionForVehicle,
    generateProformaForExistingClient,
    calculateClientSubscriptionTotal
  };
};

export default useSubscriptions;
