import React, { useState } from 'react';
import { useApp } from '../../contexts/AppContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { Archive, ArchiveRestore, Eye, Pencil, Trash2, UserPlus } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useConfirm } from '../../contexts/ConfirmContext';
import { peutAgir } from '../../constants/droits';

const ClientsSection = () => {
 const confirmer = useConfirm();
 const { user: utilisateurConnecte } = useAuth();
 const peutCreer = peutAgir(utilisateurConnecte, ['admin', 'manager', 'comptable'], 'clients');
 const peutGerer = peutAgir(utilisateurConnecte, ['admin', 'manager'], 'clients');
 const { t } = useLanguage();
 const {
 clients,
 searchClients,
 setSearchClients,
 closeAllModals,
 resetClientForm,
 setShowClientModal,
 setClientForm,
 setEditingClient,
 setSelectedClientDetails,
 setShowClientDetailsModal,
 apiCall,
 setClients,
 showNotification
 } = useApp();

 // Les clients archivés (abonnement expiré, désactivés) sont rangés à part
 const [voirArchives, setVoirArchives] = useState(false);
 const nbArchives = Array.isArray(clients) ? clients.filter(c => c.archive).length : 0;

 const voirClient = (client) => {
 closeAllModals();
 setSelectedClientDetails(client);
 setShowClientDetailsModal(true);
 };

 const modifierClient = (client) => {
 closeAllModals();
 setEditingClient(client);
 setClientForm({
 ...client,
 vehicules: client.vehicules?.length
 ? client.vehicules.map(v => ({ numero_chassis: '', plaque: '', formule: 'Basic', ...v }))
 : [{ marque: '', modele: '', numero_chassis: '', plaque: '', formule: 'Basic' }]
 });
 setShowClientModal(true);
 };

 // Filtrage des clients
 const filteredClients = Array.isArray(clients) ? clients.filter(client => {
 if (Boolean(client.archive) !== voirArchives) return false;
 if (!searchClients) return true;
 const search = searchClients.toLowerCase();
 const fullName = `${client.prenom || ''} ${client.nom || ''} ${client.postnom || ''}`.toLowerCase();
 return fullName.includes(search) || 
 (client.email && client.email.toLowerCase().includes(search)) ||
 (client.telephone && client.telephone.includes(search));
 }) : [];

 const handleDeleteClient = async (client) => {
 if (await confirmer({ titre: 'Supprimer ce client ?', message: 'Le client et ses véhicules seront supprimés définitivement.' })) {
 try {
 await apiCall('DELETE', `/api/clients/${client.id}`);
 const response = await apiCall('GET', '/api/clients');
 setClients(response.data || []);
 showNotification(t('msg.clientDeleted') || 'Client supprimé', 'success');
 } catch (error) {
 console.error('Erreur lors de la suppression du client:', error);
 showNotification(t('msg.error') || 'Erreur', 'error');
 }
 }
 };

 const rechargerClients = async () => {
 const response = await apiCall('GET', '/api/clients');
 setClients(response.data || []);
 };

 const archiverClient = async (client) => {
 if (!await confirmer({ titre: 'Archiver ce client ?', message: "Son abonnement est expiré : il sera désactivé et rangé dans les archives. Il ne recevra plus de proforma de renouvellement. Vous pourrez le réactiver à tout moment." })) return;
 try {
 await apiCall('POST', `/api/clients/${client.id}/archiver`);
 await rechargerClients();
 showNotification('Client archivé', 'success');
 } catch (error) {
 showNotification(error.response?.data?.detail || "Impossible d'archiver ce client", 'error');
 }
 };

 const reactiverClient = async (client) => {
 try {
 await apiCall('POST', `/api/clients/${client.id}/desarchiver`);
 await rechargerClients();
 showNotification('Client réactivé', 'success');
 } catch (error) {
 showNotification(error.response?.data?.detail || 'Impossible de réactiver ce client', 'error');
 }
 };

 // Archiver n'est proposé qu'aux clients sans abonnement en cours
 const peutArchiver = (client) => peutGerer && !client.archive && client.abonnement_actif === false;

 const badgeStatut = (client) => client.archive ? (
 <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-200 text-gray-700">
 Archivé{client.date_archivage ? ` le ${new Date(client.date_archivage).toLocaleDateString('fr-FR')}` : ''}
 </span>
 ) : client.abonnement_actif === false ? (
 <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
 Abonnement expiré
 </span>
 ) : null;

 return (
 <div className="space-y-6">
 <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
 <h3 className="titre-page">Gestion des clients</h3>
 <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
 {/* Barre de recherche */}
 <div className="relative">
 <input
 type="text"
 placeholder="Rechercher un client..."
 value={searchClients}
 onChange={(e) => setSearchClients(e.target.value)}
 className="w-full sm:w-64 px-4 py-2 pl-10 border border-gray-300 rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-slate-900 focus:border-transparent"
 />
 <svg className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
 </svg>
 </div>
 {peutCreer && (<button 
 onClick={() => {
 closeAllModals();
 resetClientForm();
 setShowClientModal(true);
 }}
 className="btn-action"
 >
 <UserPlus size={16} aria-hidden="true" /> {t('clients.add')}
 </button>)}
 </div>
 </div>

 {/* Clients actifs / archivés */}
 <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 text-sm">
 <button onClick={() => setVoirArchives(false)}
 className={`px-4 py-1.5 rounded-md font-medium ${!voirArchives ? 'bg-slate-100 text-slate-900' : 'text-gray-500 hover:text-gray-800'}`}>
 Clients actifs
 </button>
 <button onClick={() => setVoirArchives(true)}
 className={`px-4 py-1.5 rounded-md font-medium inline-flex items-center gap-1.5 ${voirArchives ? 'bg-slate-100 text-slate-900' : 'text-gray-500 hover:text-gray-800'}`}>
 <Archive size={14} aria-hidden="true" /> Archives ({nbArchives})
 </button>
 </div>

 {/* AFFICHAGE MOBILE : Cards empilées */}
 <div className="lg:hidden">
 <div className="space-y-4">
 {filteredClients.map((client) => (
 <div key={client.id || client.email || Math.random()} 
 className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4">
 {/* Header de la card avec nom et avatar */}
 <div className="flex items-center justify-between mb-3">
 <div className="flex items-center space-x-3">
 <div className="h-12 w-12 rounded-full bg-slate-500 flex items-center justify-center flex-shrink-0">
 <span className="text-white font-bold text-lg">
 {client.nom.charAt(0)}{client.prenom ? client.prenom.charAt(0) : ''}
 </span>
 </div>
 <div>
 <h3 className="text-lg font-semibold text-gray-900 ">
 {`${client.prenom || ''} ${client.nom} ${client.postnom || ''}`.trim()}
 </h3>
 <p className="text-sm text-gray-500 ">
 Client depuis {client.date_creation ? new Date(client.date_creation).toLocaleDateString('fr-FR') : 'Date inconnue'}
 </p>
 {badgeStatut(client)}
 </div>
 </div>
 
 {/* Badge véhicules */}
 <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-900 ">
 {client.vehicules?.length || 0} véhicule(s)
 </span>
 </div>

 {/* Informations de contact */}
 <div className="space-y-2 mb-4">
 <div className="flex items-center space-x-2">
 <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
 </svg>
 <span className="text-sm text-gray-900 font-medium break-all">
 {client.email}
 </span>
 </div>
 <div className="flex items-center space-x-2">
 <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
 </svg>
 <span className="text-sm text-gray-600 ">
 {client.telephone}
 </span>
 </div>
 </div>

 {/* Boutons d'action */}
 <div className="flex space-x-3">
 <button
 onClick={() => voirClient(client)}
 className="flex-1 bg-slate-50 text-slate-900 px-4 py-2 rounded-lg font-medium flex items-center justify-center space-x-2 hover:bg-slate-100 transition-colors"
 >
 <Eye size={16} aria-hidden="true" />
 <span>Voir</span>
 </button>
 {peutGerer && (<button title="Modifier" aria-label="Modifier"
 onClick={() => modifierClient(client)}
 className="bg-slate-50 text-slate-700 px-4 py-2 rounded-lg font-medium flex items-center justify-center hover:bg-slate-100 transition-colors"
 ><Pencil size={16} aria-hidden="true" /></button>)}
 {peutArchiver(client) && (<button title="Archiver" aria-label="Archiver"
 onClick={() => archiverClient(client)}
 className="bg-amber-50 text-amber-700 px-4 py-2 rounded-lg font-medium flex items-center justify-center hover:bg-amber-100 transition-colors"
 ><Archive size={16} aria-hidden="true" /></button>)}
 {peutGerer && client.archive && (<button title="Réactiver" aria-label="Réactiver"
 onClick={() => reactiverClient(client)}
 className="bg-emerald-50 text-emerald-700 px-4 py-2 rounded-lg font-medium flex items-center justify-center hover:bg-emerald-100 transition-colors"
 ><ArchiveRestore size={16} aria-hidden="true" /></button>)}
 {peutGerer && (<button title="Supprimer" aria-label="Supprimer"
 onClick={() => handleDeleteClient(client)}
 className="bg-red-50 text-red-600 px-4 py-2 rounded-lg font-medium flex items-center justify-center hover:bg-red-100 transition-colors"
 ><Trash2 size={16} aria-hidden="true" /></button>)}
 </div>
 </div>
 ))}
 {filteredClients.length === 0 && searchClients && (
 <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 text-center">
 <p className="text-gray-500 ">Aucun client trouvé pour "{searchClients}"</p>
 </div>
 )}
 {filteredClients.length === 0 && !searchClients && voirArchives && (
 <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 text-center">
 <p className="text-gray-500 ">Aucun client archivé</p>
 </div>
 )}
 {filteredClients.length === 0 && !searchClients && !voirArchives && Array.isArray(clients) && clients.length === 0 && (
 <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 text-center">
 <p className="text-gray-500 ">Aucun client enregistré</p>
 </div>
 )}
 </div>
 </div>

 {/* AFFICHAGE DESKTOP : Tableau classique */}
 <div className="hidden lg:block bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
 <div className="overflow-x-auto sm:max-h-96 lg:max-h-full sm:overflow-y-auto sm:border sm:rounded-lg">
 <table className="tableau-fiches min-w-full divide-y divide-gray-200 ">
 <thead className="bg-gray-50 ">
 <tr>
 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
 {t('sales.client')}
 </th>
 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
 Contact
 </th>
 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
 Véhicules / Formules
 </th>
 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
 {t('products.actions')}
 </th>
 </tr>
 </thead>
 <tbody className="bg-white divide-y divide-gray-200 ">
 {filteredClients.map((client) => (
 <tr key={client.id || client.email || Math.random()} className="hover:bg-gray-50 ">
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="flex items-center">
 <div className="h-10 w-10 flex-shrink-0">
 <div className="h-10 w-10 rounded-full bg-slate-500 flex items-center justify-center">
 <span className="text-sm font-medium text-white">
 {client.nom.charAt(0)}{client.prenom ? client.prenom.charAt(0) : ''}
 </span>
 </div>
 </div>
 <div className="ml-4">
 <div className="text-sm font-medium text-gray-900 ">
 {`${client.prenom || ''} ${client.nom} ${client.postnom || ''}`.trim()}
 </div>
 <div className="text-sm text-gray-500 ">
 Client depuis {client.date_creation ? new Date(client.date_creation).toLocaleDateString('fr-FR') : 'Date inconnue'}
 </div>
 {badgeStatut(client)}
 </div>
 </div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-sm text-gray-900 ">{client.email}</div>
 <div className="text-sm text-gray-500 ">{client.telephone || 'Non renseigné'}</div>
 </td>
 <td className="px-6 py-4">
 <div className="text-sm text-gray-900 ">
 {client.vehicules && client.vehicules.length > 0 ? (
 <div className="space-y-2">
 <div className="flex items-center space-x-2">
 <span className="text-gray-600 ">
 {client.vehicules[0].marque} {client.vehicules[0].modele}
 {client.vehicules.length > 1 && (
 <span className="ml-2 px-2 py-1 bg-slate-100 text-slate-900 rounded-full text-xs font-medium">
 +{client.vehicules.length - 1}
 </span>
 )}
 </span>
 </div>
 {(() => {
 const forfaits = Array.isArray(client.vehicules) ? 
 client.vehicules.filter(v => v.formule).map(v => v.formule) : [];
 const uniqueForfaits = [...new Set(forfaits)];
 
 if (uniqueForfaits.length > 0) {
 return (
 <div className="flex items-center space-x-2">
 <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
 uniqueForfaits[0] === 'Premium' ? 'bg-slate-100 text-slate-900 ' :
 uniqueForfaits[0] === 'Standard' ? 'bg-slate-100 text-slate-900 ' :
 'bg-gray-100 text-gray-800 '
 }`}>
 {uniqueForfaits[0]}
 {forfaits.length > 1 && (
 <span className="ml-1 px-1.5 py-0.5 bg-white text-gray-700 rounded-full text-xs">
 +{forfaits.length - 1}
 </span>
 )}
 </span>
 </div>
 );
 }
 return null;
 })()}
 </div>
 ) : (
 <span className="text-gray-500 italic">{t('msg.noVehicles')}</span>
 )}
 </div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
 <button
 onClick={() => voirClient(client)}
 className="text-slate-900 hover:text-blue-900 "
 title="Voir le détail du client"
 >
 {t('btn.details')}
 </button>
 {peutGerer && (<button
 onClick={() => modifierClient(client)}
 className="text-slate-700 hover:text-indigo-900 "
 title="Modifier le client"
 >
 {t('btn.edit')}
 </button>)}
 {peutArchiver(client) && (<button
 onClick={() => archiverClient(client)}
 className="text-amber-700 hover:text-amber-900 "
 title="Désactiver et archiver ce client"
 >
 Archiver
 </button>)}
 {peutGerer && client.archive && (<button
 onClick={() => reactiverClient(client)}
 className="text-emerald-700 hover:text-emerald-900 "
 title="Remettre ce client parmi les clients actifs"
 >
 Réactiver
 </button>)}
 {peutGerer && (<button
 onClick={() => handleDeleteClient(client)}
 className="text-red-600 hover:text-red-900 "
 >
 {t('btn.delete')}
 </button>)}
 </td>
 </tr>
 ))}
 {filteredClients.length === 0 && (
 <tr>
 <td colSpan="5" className="px-6 py-4 text-center text-gray-500 ">
 {searchClients ? `Aucun client trouvé pour "${searchClients}"` : voirArchives ? 'Aucun client archivé' : t('msg.noClients')}
 </td>
 </tr>
 )}
 </tbody>
 </table>
 </div>
 </div>
 </div>
 );
};

export default ClientsSection;
