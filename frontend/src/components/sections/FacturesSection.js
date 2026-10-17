import React from 'react';
import { useApp } from '../../contexts/AppContext';
import { Eye, Printer, Trash2, CreditCard, ClipboardList, FilePlus, Files, FileCheck, Ban } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { messageErreur } from '../../services/messageErreur';
import { useConfirm } from '../../contexts/ConfirmContext';

const FacturesSection = () => {
 const confirmer = useConfirm();
 const { user: utilisateurConnecte } = useAuth();
 const peutGerer = ['admin', 'manager'].includes(utilisateurConnecte?.role);
 const peutEncaisser = ['admin', 'manager', 'comptable'].includes(utilisateurConnecte?.role);
 const {
 factures,
 devis,
 proformas,
 searchFactures,
 setSearchFactures,
 selectedFactureTab,
 setSelectedFactureTab,
 closeAllModals,
 setShowFactureModal,
 setShowDevisModal,
 setShowProformaModal,
 setPrintFacture,
 setPaiementForm,
 setShowPaiementModal,
 setShowPrintModal,
 setSelectedFactureDetails,
 setShowFactureDetailsModal,
 setSelectedDevisDetails,
 setShowDevisDetailsModal,
 apiCall,
 setActiveSection,
 setFactures,
 setDevis,
 setProformas,
 showNotification
 } = useApp();

 // Filtrage des factures
 const filteredFactures = Array.isArray(factures) ? factures.filter(facture => {
 if (!searchFactures) return true;
 const search = searchFactures.toLowerCase();
 return (facture.numero && facture.numero.toLowerCase().includes(search)) || 
 (facture.client_nom && facture.client_nom.toLowerCase().includes(search));
 }) : [];

 // Filtrage des devis
 const filteredDevis = Array.isArray(devis) ? devis.filter(d => {
 if (!searchFactures) return true;
 const search = searchFactures.toLowerCase();
 return (d.numero && d.numero.toLowerCase().includes(search)) || 
 (d.client_nom && d.client_nom.toLowerCase().includes(search));
 }) : [];

 // Filtrage des proformas : un proforma converti vit désormais dans Factures, il quitte la liste
 const filteredProformas = Array.isArray(proformas) ? proformas.filter(p => {
 if (p.statut === 'convertie' || p.facture_id) return false;
 if (!searchFactures) return true;
 const search = searchFactures.toLowerCase();
 return (p.numero && p.numero.toLowerCase().includes(search)) || 
 (p.client_nom && p.client_nom.toLowerCase().includes(search));
 }) : [];

 const ouvrirPaiement = (facture) => {
 const reste = Math.max(0, (facture.total_ttc_usd || 0) - (facture.montant_paye_usd || 0));
 setPaiementForm({
 facture_id: facture.id, devise: facture.devise === 'FC' ? 'FC' : 'USD',
 montant: facture.devise === 'FC' ? Math.round(reste * 2800) : Math.round(reste * 100) / 100,
 methode_paiement: 'especes', date_paiement: new Date().toISOString().slice(0, 10),
 reference_transaction: '', notes: ''
 });
 setShowPaiementModal(true);
 };

 // Le serveur archive chaque suppression avec son motif
 const demanderMotif = (libelle) => confirmer({
 titre: `Supprimer ${libelle} ?`,
 message: 'Cette action est définitive. Le motif est conservé dans l’historique des suppressions.',
 motif: true
 });

 const handleDeleteFacture = async (facture) => {
 // Une facture payée ne se supprime pas (paiement et caisse en dépendent) : on explique la marche à suivre
 if (facture.statut === 'payee') {
 const ouvrir = await confirmer({
 titre: 'Facture payée',
 message: `La facture ${facture.numero || ''} est payée : elle ne peut pas être supprimée directement, car son paiement et l'entrée de caisse correspondante en dépendent. Supprimez d'abord son paiement dans la page Paiements (l'entrée de caisse est retirée avec lui) ; la facture pourra ensuite être supprimée.`,
 libelleConfirmer: 'Ouvrir la page Paiements',
 libelleAnnuler: 'Fermer',
 danger: false
 });
 if (ouvrir) setActiveSection('paiements');
 return;
 }
 const motif = await demanderMotif('cette facture');
 if (motif !== null) {
 try {
 await apiCall('DELETE', `/api/factures/${facture.id}?motif=${encodeURIComponent(motif)}`);
 const response = await apiCall('GET', '/api/factures');
 setFactures(response.data || []);
 showNotification('Facture supprimée avec succès', 'success');
 } catch (error) {
 console.error('Erreur:', error);
 showNotification(messageErreur(error, 'Erreur lors de la suppression'), 'error');
 }
 }
 };

 const annulerFacture = async (facture) => {
 // Un paiement déjà encaissé doit d'abord être supprimé (il retire aussi l'entrée de caisse)
 if ((facture.montant_paye_usd || 0) > 0) {
 const ouvrir = await confirmer({
 titre: 'Facture déjà encaissée en partie',
 message: `La facture ${facture.numero || ''} a déjà reçu $${(facture.montant_paye_usd || 0).toFixed(2)}. Supprimez d'abord ses paiements dans la page Paiements, puis annulez la facture.`,
 libelleConfirmer: 'Ouvrir la page Paiements',
 libelleAnnuler: 'Fermer',
 danger: false
 });
 if (ouvrir) setActiveSection('paiements');
 return;
 }
 const motif = await confirmer({
 titre: `Annuler la facture ${facture.numero || ''} ?`,
 message: 'La facture reste dans la liste avec le statut « Annulée » et ne pourra plus être encaissée. Le motif est conservé.',
 libelleConfirmer: 'Annuler la facture',
 libelleAnnuler: 'Retour',
 motif: true
 });
 if (motif === null) return;
 try {
 await apiCall('POST', `/api/factures/${facture.id}/annuler?motif=${encodeURIComponent(motif)}`);
 const response = await apiCall('GET', '/api/factures');
 setFactures(response.data || []);
 showNotification('Facture annulée', 'success');
 } catch (error) {
 showNotification(messageErreur(error, "Erreur lors de l'annulation de la facture"), 'error');
 }
 };

 const handleDeleteDevis = async (devisItem) => {
 const motif = await demanderMotif('ce devis');
 if (motif !== null) {
 try {
 await apiCall('DELETE', `/api/devis/${devisItem.id}?motif=${encodeURIComponent(motif)}`);
 const response = await apiCall('GET', '/api/devis');
 setDevis(response.data || []);
 showNotification('Devis supprimé avec succès', 'success');
 } catch (error) {
 console.error('Erreur:', error);
 showNotification(messageErreur(error, 'Erreur lors de la suppression'), 'error');
 }
 }
 };

 const convertirProformaEnFacture = async (proforma) => {
 const ok = await confirmer({
 titre: 'Convertir en facture',
 message: `Le proforma ${proforma.numero} deviendra une facture, que vous pourrez ensuite encaisser dans Paiements.`,
 libelleConfirmer: 'Convertir',
 danger: false
 });
 if (!ok) return;
 try {
 const { data } = await apiCall('POST', `/api/proformas/${proforma.id}/convert-to-facture`);
 const [facturesRes, proformasRes] = await Promise.all([apiCall('GET', '/api/factures'), apiCall('GET', '/api/proformas')]);
 setFactures(facturesRes.data || []);
 setProformas(proformasRes.data || []);
 setSelectedFactureTab('factures');
 showNotification(`Facture ${data?.facture_numero || ''} créée : elle peut maintenant être encaissée`, 'success');
 } catch (error) {
 showNotification(messageErreur(error, 'Erreur lors de la conversion du proforma'), 'error');
 }
 };

 const handleDeleteProforma = async (proforma) => {
 const motif = await demanderMotif('ce proforma');
 if (motif !== null) {
 try {
 await apiCall('DELETE', `/api/proformas/${proforma.id}?motif=${encodeURIComponent(motif)}`);
 const response = await apiCall('GET', '/api/proformas');
 setProformas(response.data || []);
 showNotification('Proforma supprimé avec succès', 'success');
 } catch (error) {
 console.error('Erreur:', error);
 showNotification(messageErreur(error, 'Erreur lors de la suppression'), 'error');
 }
 }
 };

 const getStatusBadge = (statut) => {
 const statusConfig = {
 'payee': { bg: 'bg-emerald-100 ', text: 'text-emerald-800 ', label: 'Payée' },
 'partiellement_payee': { bg: 'bg-amber-100 ', text: 'text-amber-800 ', label: 'Partiellement payée' },
 'brouillon': { bg: 'bg-slate-100 ', text: 'text-slate-700 ', label: 'Brouillon' },
 'envoyee': { bg: 'bg-slate-100 ', text: 'text-slate-900 ', label: 'Envoyée' },
 'envoye': { bg: 'bg-slate-100 ', text: 'text-slate-900 ', label: 'Envoyé' },
 'en_attente': { bg: 'bg-slate-100 ', text: 'text-slate-900 ', label: ' En attente' },
 'annulee': { bg: 'bg-red-100 ', text: 'text-red-800 ', label: ' Annulée' },
 'accepte': { bg: 'bg-slate-100 ', text: 'text-slate-900 ', label: ' Accepté' },
 'refuse': { bg: 'bg-red-100 ', text: 'text-red-800 ', label: ' Refusé' },
 'converti': { bg: 'bg-slate-100 ', text: 'text-slate-900 ', label: ' Converti' },
 };
 const config = statusConfig[statut] || { bg: 'bg-gray-100 ', text: 'text-gray-800 ', label: statut };
 return (
 <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
 {config.label}
 </span>
 );
 };

 return (
 <div className="space-y-6">
 <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
 <h3 className="text-lg font-medium text-gray-900 ">Gestion des factures, devis et proformas</h3>
 <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
 {/* Barre de recherche */}
 <div className="relative">
 <input
 type="text"
 placeholder="Rechercher..."
 value={searchFactures}
 onChange={(e) => setSearchFactures(e.target.value)}
 className="w-full sm:w-64 px-4 py-2 pl-10 border border-gray-300 rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-slate-900 focus:border-transparent"
 />
 <svg className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
 </svg>
 </div>
 <div className="flex flex-wrap gap-2 sm:gap-3">
 <button 
 onClick={() => { closeAllModals(); setShowFactureModal(true); }}
 className="bg-white border-2 border-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:border-gray-400 hover:shadow-md transition flex items-center gap-2"
 >
 <FilePlus size={16} aria-hidden="true" /> Facture
 </button>
 {peutGerer && (<button 
 onClick={() => { closeAllModals(); setShowDevisModal(true); }}
 className="bg-white border-2 border-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:border-gray-400 hover:shadow-md transition flex items-center gap-2"
 >
 <ClipboardList size={16} aria-hidden="true" /> Devis
 </button>)}
 {peutGerer && (<button 
 onClick={() => { closeAllModals(); setShowProformaModal(true); }}
 className="bg-white border-2 border-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:border-gray-400 hover:shadow-md transition flex items-center gap-2"
 >
 <Files size={16} aria-hidden="true" /> Proforma
 </button>)}
 </div>
 </div>
 </div>

 {/* Onglets Factures / Devis / Proforma */}
 <div className="flex gap-4 overflow-x-auto whitespace-nowrap border-b border-gray-200 ">
 <button
 onClick={() => setSelectedFactureTab('factures')}
 className={`pb-4 px-2 font-medium text-sm transition-colors ${
 selectedFactureTab === 'factures'
 ? 'border-b-2 border-slate-900 text-slate-900 '
 : 'text-gray-500 hover:text-gray-700 '
 }`}
 >
 Factures ({filteredFactures.length})
 </button>
 <button
 onClick={() => setSelectedFactureTab('devis')}
 className={`pb-4 px-2 font-medium text-sm transition-colors ${
 selectedFactureTab === 'devis'
 ? 'border-b-2 border-slate-900 text-slate-900 '
 : 'text-gray-500 hover:text-gray-700 '
 }`}
 >
 Devis ({filteredDevis.length})
 </button>
 <button
 onClick={() => setSelectedFactureTab('proformas')}
 className={`pb-4 px-2 font-medium text-sm transition-colors ${
 selectedFactureTab === 'proformas'
 ? 'border-b-2 border-slate-900 text-slate-700 '
 : 'text-gray-500 hover:text-gray-700 '
 }`}
 >
 Proformas ({filteredProformas.length})
 </button>
 </div>

 {/* Tableau des Factures */}
 {selectedFactureTab === 'factures' && (
 <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
 <div className="overflow-x-auto sm:max-h-96 lg:max-h-full sm:overflow-y-auto sm:border sm:rounded-lg">
 <table className="tableau-fiches min-w-full divide-y divide-gray-200 ">
 <thead className="bg-gray-100 ">
 <tr>
 <th className="px-3 lg:px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Numéro</th>
 <th className="px-3 lg:px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Client</th>
 <th className="px-3 lg:px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Montant</th>
 <th className="px-3 lg:px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Statut</th>
 <th className="px-3 lg:px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Date</th>
 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
 </tr>
 </thead>
 <tbody className="bg-white divide-y divide-gray-200 ">
 {filteredFactures.map((facture) => (
 <tr key={facture.id} className="hover:bg-gray-50 ">
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-sm font-medium text-gray-900 ">{facture.numero}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-sm text-gray-900 ">{facture.client_nom}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-sm font-medium text-slate-700 ">
 {facture.devise === 'FC' ? `${facture.total_ttc_fc ?? 0} FC` : `$${facture.total_ttc_usd ?? facture.montant_total_usd ?? facture.total_usd ?? 0}`}
 </div>
 {facture.statut === 'partiellement_payee' && (
 <div className="text-xs text-amber-700">Reste ${Math.max(0, (facture.total_ttc_usd || 0) - (facture.montant_paye_usd || 0)).toFixed(2)}</div>
 )}
 </td>
 <td className="px-6 py-4 whitespace-nowrap">{getStatusBadge(facture.statut)}</td>
 <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 ">
 {(facture.date_emission || facture.date_creation) ? new Date(facture.date_emission || facture.date_creation).toLocaleDateString('fr-FR') : 'N/A'}
 </td>
 <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
 <button title="Voir" aria-label="Voir" onClick={() => { setSelectedFactureDetails(facture); setShowFactureDetailsModal(true); }} className="text-slate-900 hover:text-blue-900 "><Eye size={16} aria-hidden="true" /></button>
 <button title="Imprimer" aria-label="Imprimer" onClick={() => { setPrintFacture(facture); setShowPrintModal(true); }} className="text-slate-700 hover:text-green-900 "><Printer size={16} aria-hidden="true" /></button>
 {peutEncaisser && !['payee', 'annulee'].includes(facture.statut) && (
 <button title="Enregistrer un paiement" aria-label="Enregistrer un paiement" onClick={() => ouvrirPaiement(facture)} className="text-emerald-700 hover:text-emerald-900 "><CreditCard size={16} aria-hidden="true" /></button>
 )}
 {peutEncaisser && !['payee', 'annulee'].includes(facture.statut) && (
 <button title="Annuler la facture" aria-label="Annuler la facture" onClick={() => annulerFacture(facture)} className="text-amber-700 hover:text-amber-900 "><Ban size={16} aria-hidden="true" /></button>
 )}
 <button title="Supprimer" aria-label="Supprimer" onClick={() => handleDeleteFacture(facture)} className="text-red-600 hover:text-red-900 "><Trash2 size={16} aria-hidden="true" /></button>
 </td>
 </tr>
 ))}
 {filteredFactures.length === 0 && (
 <tr><td colSpan="6" className="px-6 py-4 text-center text-gray-500 ">Aucune facture trouvée</td></tr>
 )}
 </tbody>
 </table>
 </div>
 </div>
 )}

 {/* Tableau des Devis */}
 {selectedFactureTab === 'devis' && (
 <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
 <div className="overflow-x-auto sm:max-h-96 lg:max-h-full sm:overflow-y-auto sm:border sm:rounded-lg">
 <table className="tableau-fiches min-w-full divide-y divide-gray-200 ">
 <thead className="bg-gray-100 ">
 <tr>
 <th className="px-3 lg:px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Numéro</th>
 <th className="px-3 lg:px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Client</th>
 <th className="px-3 lg:px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Montant</th>
 <th className="px-3 lg:px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Statut</th>
 <th className="px-3 lg:px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Validité</th>
 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
 </tr>
 </thead>
 <tbody className="bg-white divide-y divide-gray-200 ">
 {filteredDevis.map((devisItem) => (
 <tr key={devisItem.id} className="hover:bg-gray-50 ">
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-sm font-medium text-gray-900 ">{devisItem.numero}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-sm text-gray-900 ">{devisItem.client_nom}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-sm font-medium text-slate-900 ">
 {devisItem.devise === 'FC' ? `${devisItem.total_ttc_fc ?? 0} FC` : `$${devisItem.total_ttc_usd ?? devisItem.montant_total_usd ?? devisItem.total_usd ?? 0}`}
 </div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">{getStatusBadge(devisItem.statut)}</td>
 <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 ">
 {(devisItem.date_validite || devisItem.date_expiration) ? new Date(devisItem.date_validite || devisItem.date_expiration).toLocaleDateString('fr-FR') : 'N/A'}
 </td>
 <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
 <button title="Voir" aria-label="Voir" onClick={() => { setSelectedDevisDetails(devisItem); setShowDevisDetailsModal(true); }} className="text-slate-900 hover:text-blue-900 "><Eye size={16} aria-hidden="true" /></button>
 <button title="Imprimer" aria-label="Imprimer" onClick={() => { setPrintFacture(devisItem); setShowPrintModal(true); }} className="text-slate-700 hover:text-green-900 "><Printer size={16} aria-hidden="true" /></button>
 {peutGerer && (<button title="Supprimer" aria-label="Supprimer" onClick={() => handleDeleteDevis(devisItem)} className="text-red-600 hover:text-red-900 "><Trash2 size={16} aria-hidden="true" /></button>)}
 </td>
 </tr>
 ))}
 {filteredDevis.length === 0 && (
 <tr><td colSpan="6" className="px-6 py-4 text-center text-gray-500 ">Aucun devis trouvé</td></tr>
 )}
 </tbody>
 </table>
 </div>
 </div>
 )}

 {/* Tableau des Proformas */}
 {selectedFactureTab === 'proformas' && (
 <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
 <div className="overflow-x-auto sm:max-h-96 lg:max-h-full sm:overflow-y-auto sm:border sm:rounded-lg">
 <table className="tableau-fiches min-w-full divide-y divide-gray-200 ">
 <thead className="bg-gray-100 ">
 <tr>
 <th className="px-3 lg:px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Numéro</th>
 <th className="px-3 lg:px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Client</th>
 <th className="px-3 lg:px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Montant</th>
 <th className="px-3 lg:px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Statut</th>
 <th className="px-3 lg:px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase">Date</th>
 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
 </tr>
 </thead>
 <tbody className="bg-white divide-y divide-gray-200 ">
 {filteredProformas.map((proforma) => (
 <tr key={proforma.id} className="hover:bg-gray-50 ">
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-sm font-medium text-gray-900 ">{proforma.numero}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-sm text-gray-900 ">{proforma.client_nom}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-sm font-medium text-slate-700 ">
 {proforma.devise === 'FC' ? `${proforma.total_ttc_fc ?? 0} FC` : `$${proforma.total_ttc_usd ?? proforma.montant_total_usd ?? proforma.total_usd ?? 0}`}
 </div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">{getStatusBadge(proforma.statut)}</td>
 <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 ">
 {(proforma.date_emission || proforma.date_creation) ? new Date(proforma.date_emission || proforma.date_creation).toLocaleDateString('fr-FR') : 'N/A'}
 </td>
 <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
 <button title="Imprimer" aria-label="Imprimer" onClick={() => { setPrintFacture(proforma); setShowPrintModal(true); }} className="text-slate-700 hover:text-green-900 "><Printer size={16} aria-hidden="true" /></button>
 {peutGerer && proforma.statut !== 'convertie' && !proforma.facture_id && (<button title="Convertir en facture" aria-label="Convertir en facture" onClick={() => convertirProformaEnFacture(proforma)} className="text-emerald-700 hover:text-emerald-900 "><FileCheck size={16} aria-hidden="true" /></button>)}
 {peutGerer && (<button title="Supprimer" aria-label="Supprimer" onClick={() => handleDeleteProforma(proforma)} className="text-red-600 hover:text-red-900 "><Trash2 size={16} aria-hidden="true" /></button>)}
 </td>
 </tr>
 ))}
 {filteredProformas.length === 0 && (
 <tr><td colSpan="6" className="px-6 py-4 text-center text-gray-500 ">Aucun proforma trouvé</td></tr>
 )}
 </tbody>
 </table>
 </div>
 </div>
 )}
 </div>
 );
};

export default FacturesSection;
