import { useState, useCallback, useEffect } from 'react';
import { api } from '../services/api';

/**
 * Hook pour charger toutes les données de l'application
 */
export const useDataLoader = (isAuthenticated) => {
 const [loading, setLoading] = useState(true);
 const [data, setData] = useState({
 clients: [],
 services: [],
 factures: [],
 stats: {},
 categories: [],
 users: [],
 devis: [],
 proformas: [],
 missions: [],
 opportunites: [],
 outils: [],
 equipements: [],
 settings: {},
 rappels: [],
 transactions: []
 });

 const loadData = useCallback(async () => {
 if (!isAuthenticated) return;
 
 try {
 setLoading(true);
 
 const endpoints = [
 { key: 'clients', url: '/api/clients' },
 { key: 'services', url: '/api/services' },
 { key: 'factures', url: '/api/factures' },
 { key: 'stats', url: '/api/stats' },
 { key: 'categories', url: '/api/categories' },
 { key: 'users', url: '/api/users' },
 { key: 'devis', url: '/api/devis' },
 { key: 'proformas', url: '/api/proformas' },
 { key: 'missions', url: '/api/missions' },
 { key: 'opportunites', url: '/api/opportunites' },
 { key: 'outils', url: '/api/outils' },
 { key: 'equipements', url: '/api/equipements' },
 { key: 'settings', url: '/api/settings' },
 { key: 'rappels', url: '/api/rappels' },
 { key: 'transactions', url: '/api/transactions' }
 ];

 const results = await Promise.allSettled(
 endpoints.map(e => api.get(e.url))
 );

 const newData = { ...data };
 results.forEach((result, index) => {
 const key = endpoints[index].key;
 if (result.status === 'fulfilled') {
 newData[key] = result.value.data;
 }
 });

 setData(newData);
 } catch (error) {
 console.error('Erreur chargement données:', error);
 } finally {
 setLoading(false);
 }
 }, [isAuthenticated]);

 // Recharger les données périodiquement
 useEffect(() => {
 if (isAuthenticated) {
 loadData();
 const interval = setInterval(loadData, 30000); // Refresh toutes les 30s
 return () => clearInterval(interval);
 }
 }, [isAuthenticated, loadData]);

 return { data, loading, refresh: loadData };
};

export default useDataLoader;
