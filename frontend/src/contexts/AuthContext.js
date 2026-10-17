import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const AuthContext = createContext();

export const useAuth = () => {
 const context = useContext(AuthContext);
 if (!context) {
 throw new Error('useAuth must be used within an AuthProvider');
 }
 return context;
};

export const AuthProvider = ({ children }) => {
 const [user, setUser] = useState(null);
 const [accessToken, setAccessToken] = useState((localStorage.getItem('accessToken') || sessionStorage.getItem('accessToken')));
 const [loading, setLoading] = useState(true);

 const API_URL = '';

 // Configuration d'axios
 useEffect(() => {
 // Configuration de l'intercepteur pour ajouter le token à toutes les requêtes
 const requestInterceptor = axios.interceptors.request.use(
 (config) => {
 if (accessToken) {
 config.headers.Authorization = `Bearer ${accessToken}`;
 }
 return config;
 },
 (error) => {
 return Promise.reject(error);
 }
 );

 // Configuration de l'intercepteur pour gérer les erreurs d'authentification
 const responseInterceptor = axios.interceptors.response.use(
 (response) => response,
 async (error) => {
 if (error.response?.status === 401) {
 logout();
 }
 return Promise.reject(error);
 }
 );

 return () => {
 axios.interceptors.request.eject(requestInterceptor);
 axios.interceptors.response.eject(responseInterceptor);
 };
 }, [accessToken]);

 const login = async (email, password, rememberMe = false) => {
 try {
 console.log(' Tentative de connexion:', email);
 
 const response = await axios.post(`${API_URL}/api/auth/login`, {
 email,
 password
 });
 
 const { access_token, user: userData } = response.data;
 
 console.log(' Connexion réussie:', userData);
 
 // Définir le token et l'utilisateur
 setAccessToken(access_token);
 
 if (rememberMe) {
 // Se souvenir de moi: stocker dans localStorage (persistant)
 localStorage.setItem('accessToken', access_token);
 localStorage.setItem('user', JSON.stringify(userData));
 localStorage.setItem('rememberMe', 'true');
 localStorage.setItem('rememberedEmail', userData.email);
 // Nettoyer sessionStorage au cas où
 sessionStorage.removeItem('accessToken');
 sessionStorage.removeItem('user');
 } else {
 // Ne pas se souvenir: stocker dans sessionStorage (supprimé à la fermeture)
 sessionStorage.setItem('accessToken', access_token);
 sessionStorage.setItem('user', JSON.stringify(userData));
 // Nettoyer localStorage au cas où
 localStorage.removeItem('accessToken');
 localStorage.removeItem('user');
 localStorage.removeItem('rememberMe');
 localStorage.removeItem('rememberedEmail');
 }
 
 // Mise à jour immédiate de l'utilisateur pour déclencher les useEffect dépendants
 setUser(userData);
 console.log(' User state updated to:', userData.email);
 
 return { success: true, user: userData };
 } catch (error) {
 console.error(' Erreur de connexion:', error.response?.data || error.message);
 return { 
 success: false, 
 error: error.response?.data?.detail || 'Erreur de connexion' 
 };
 }
 };

 const logout = () => {
 console.log(' Déconnexion');
 // Révoquer la session côté serveur (sans bloquer la déconnexion locale)
 const jeton = localStorage.getItem('accessToken') || sessionStorage.getItem('accessToken');
 if (jeton) {
 fetch(`${process.env.REACT_APP_BACKEND_URL || ''}/api/auth/logout`, {
 method: 'POST',
 headers: { Authorization: `Bearer ${jeton}` }
 }).catch(() => {});
 }
 setUser(null);
 setAccessToken(null);
 localStorage.removeItem('accessToken');
 localStorage.removeItem('user');
 localStorage.removeItem('rememberMe');
 sessionStorage.removeItem('accessToken');
 sessionStorage.removeItem('user');
 };

 const checkPermission = (requiredRoles) => {
 if (!user) return false;
 
 // Admin a tous les droits
 if (user.role === 'admin') return true;
 
 // Vérifier si le rôle de l'utilisateur est dans la liste des rôles requis
 return requiredRoles.includes(user.role);
 };

 // Vérification de l'authentification au chargement
 useEffect(() => {
 const checkAuth = async () => {
 const savedToken = (localStorage.getItem('accessToken') || sessionStorage.getItem('accessToken'));
 const savedUser = (localStorage.getItem('user') || sessionStorage.getItem('user'));
 
 if (savedToken && savedUser) {
 try {
 // Vérifier que le token est toujours valide
 const response = await axios.get(`${API_URL}/api/auth/me`, {
 headers: { Authorization: `Bearer ${savedToken}` }
 });
 
 setAccessToken(savedToken);
 setUser(response.data);
 console.log(' Session restaurée:', response.data);
 } catch (error) {
 console.log(' Session expirée, déconnexion');
 logout();
 }
 }
 setLoading(false);
 };

 checkAuth();
 }, []);

 // Après le changement obligatoire du mot de passe : l'utilisateur peut entrer dans l'application
 const marquerMotDePasseChange = () => {
 const misAJour = { ...user, doit_changer_mot_de_passe: false };
 setUser(misAJour);
 const stockage = localStorage.getItem('user') ? localStorage : sessionStorage;
 stockage.setItem('user', JSON.stringify(misAJour));
 };

 // Nom ou prénom changés dans Paramètres : l'accueil les affiche tout de suite
 const actualiserProfil = useCallback((infos) => {
 setUser(actuel => {
 if (!actuel || !infos) return actuel;
 const misAJour = { ...actuel, nom: infos.nom ?? actuel.nom, prenom: infos.prenom ?? actuel.prenom };
 const stockage = localStorage.getItem('user') ? localStorage : sessionStorage;
 stockage.setItem('user', JSON.stringify(misAJour));
 return misAJour;
 });
 }, []);

 // Rôle ou droits changés par un admin : appliqués sans devoir se reconnecter
 const actualiserDroits = useCallback((infos) => {
 setUser(actuel => {
 if (!actuel || !infos) return actuel;
 if (actuel.role === infos.role && JSON.stringify(actuel.permissions || {}) === JSON.stringify(infos.permissions || {})) return actuel;
 const misAJour = { ...actuel, role: infos.role, permissions: infos.permissions || {} };
 const stockage = localStorage.getItem('user') ? localStorage : sessionStorage;
 stockage.setItem('user', JSON.stringify(misAJour));
 return misAJour;
 });
 }, []);

 const value = {
 user,
 accessToken,
 login,
 logout,
 marquerMotDePasseChange,
 actualiserDroits,
 actualiserProfil,
 loading,
 checkPermission,
 // Helper functions pour les permissions
 isAdmin: () => user?.role === 'admin',
 isManager: () => user?.role === 'manager',
 isComptable: () => user?.role === 'comptable',
 isUtilisateur: () => user?.role === 'utilisateur',
 isTechnicien: () => user?.role === 'technicien',
 canManageClients: () => checkPermission(['admin', 'manager']),
 canManageProducts: () => checkPermission(['admin', 'manager']),
 canManageInvoices: () => checkPermission(['admin', 'manager', 'comptable']),
 canManagePayments: () => checkPermission(['admin', 'manager', 'comptable']),
 canManageUsers: () => checkPermission(['admin']),
 canViewOnly: () => user?.role === 'utilisateur'
 };

 return (
 <AuthContext.Provider value={value}>
 {children}
 </AuthContext.Provider>
 );
};
