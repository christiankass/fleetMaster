import axios from 'axios';
import { getAccessToken, clearAuthStorage } from './authStorage';

const BASE_URL = '';

/**
 * Service API centralisé pour toutes les requêtes HTTP
 */
class ApiService {
 constructor() {
 this.client = axios.create({
 baseURL: BASE_URL,
 headers: {
 'Content-Type': 'application/json'
 }
 });

 // Intercepteur pour ajouter le token automatiquement
 this.client.interceptors.request.use((config) => {
 const token = getAccessToken();
 if (token) {
 config.headers.Authorization = `Bearer ${token}`;
 }
 return config;
 });

 // Intercepteur pour gérer les erreurs
 this.client.interceptors.response.use(
 (response) => response,
 (error) => {
 if (error.response?.status === 401) {
 // Token expiré ou invalide
 clearAuthStorage();
 if (window.location.pathname !== '/login') {
 window.location.href = '/login';
 }
 }
 if (error.response?.data?.detail && Array.isArray(error.response.data.detail)) {
     error.response.data.detail = error.response.data.detail.map(d => (typeof d === 'object' && d.msg) ? d.msg : String(d)).join(', ');
 }
 return Promise.reject(error);

 }
 );
 }

 // Méthode générique pour les appels API
 async call(method, url, data = null) {
 const config = { method, url };
 if (data && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
 config.data = data;
 }
 return this.client(config);
 }

 // Méthodes raccourcies
 get(url) { return this.call('GET', url); }
 post(url, data) { return this.call('POST', url, data); }
 put(url, data) { return this.call('PUT', url, data); }
 patch(url, data) { return this.call('PATCH', url, data); }
 delete(url) { return this.call('DELETE', url); }
}

// Instance singleton
const apiService = new ApiService();

export default apiService;

// Export des méthodes pour une utilisation directe
export const api = {
 get: (url) => apiService.get(url),
 post: (url, data) => apiService.post(url, data),
 put: (url, data) => apiService.put(url, data),
 patch: (url, data) => apiService.patch(url, data),
 delete: (url) => apiService.delete(url),
 call: (method, url, data) => apiService.call(method, url, data)
};

export const getTransactions = () => api.get('/transactions');
