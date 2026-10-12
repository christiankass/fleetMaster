import React, { useCallback, useEffect, useState } from 'react';
import { useApp } from '../../contexts/AppContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { Pencil, Printer, Trash2, Package, Wrench, UserPlus, UserMinus, Undo2 } from 'lucide-react';
import { AffectationTechnicienModal, RetourOutilModal } from '../modals/AffectationTechnicienModal';
import { useAuth } from '../../contexts/AuthContext';
import { messageErreur } from '../../services/messageErreur';
import { useConfirm } from '../../contexts/ConfirmContext';

const ToolsSection = () => {
 const confirmer = useConfirm();
 const { user: utilisateurConnecte } = useAuth();
 const peutGerer = ['admin', 'manager'].includes(utilisateurConnecte?.role);
 const { t } = useLanguage();
 const {
 outils,
 equipements,
 selectedOutilTab,
 setSelectedOutilTab,
 closeAllModals,
 setShowOutilModal,
 setShowEquipementModal,
 setEditingOutil,
 setOutilForm,
 setEditingEquipement,
 setEquipementForm,
 setPrintOutil,
 setShowPrintOutilModal,
 setPrintEquipement,
 setShowPrintEquipementModal,
 apiCall,
 setOutils,
 setEquipements,
 showNotification
 } = useApp();

 const [affectations, setAffectations] = useState([]);
 const [cibleAffectation, setCibleAffectation] = useState(null);
 const [affectationRetour, setAffectationRetour] = useState(null);

 const chargerAffectations = useCallback(async () => {
 try {
 const response = await apiCall('GET', '/api/affectations');
 setAffectations(Array.isArray(response.data) ? response.data : []);
 } catch (error) {
 setAffectations([]);
 }
 }, [apiCall]);

 useEffect(() => { chargerAffectations(); }, [chargerAffectations]);

 const rechargerTout = async () => {
 const [o, e] = await Promise.all([apiCall('GET', '/api/outils'), apiCall('GET', '/api/equipements')]);
 setOutils(o.data || []);
 setEquipements(e.data || []);
 await chargerAffectations();
 };

 const affectationsEnCours = affectations.filter(a => a.statut === 'affecte');
 const affectationsOutil = (outil) => affectationsEnCours.filter(a => a.outil_id === outil.id);
 const equipementsAffectes = (Array.isArray(equipements) ? equipements : []).filter(e => e.technicien_id);

 const validerAffectation = async (form) => {
 const cible = cibleAffectation;
 try {
 if (cible.type === 'outil') {
 await apiCall('POST', `/api/outils/${cible.id}/affecter`, {
 technicien_id: form.technicien_id,
 quantite_affectee: parseInt(form.quantite, 10) || 1,
 date_retour_prevue: form.date_retour_prevue || null,
 notes_affectation: form.notes || null
 });
 } else {
 await apiCall('POST', `/api/equipements/${cible.id}/affecter`, { technicien_id: form.technicien_id, notes: form.notes || null });
 }
 await rechargerTout();
 showNotification(`${cible.nom} affecté au technicien`, 'success');
 return true;
 } catch (error) {
 showNotification(messageErreur(error, "Erreur lors de l'affectation"), 'error');
 return false;
 }
 };

 const validerRetour = async (form) => {
 const a = affectationRetour;
 try {
 await apiCall('PUT', `/api/affectations/${a.id}/retourner`, {
 quantite_retournee: a.quantite_affectee,
 etat_retour: form.etat_retour,
 notes_retour: form.notes_retour || null
 });
 await rechargerTout();
 showNotification('Retour enregistré', 'success');
 return true;
 } catch (error) {
 showNotification(messageErreur(error, 'Erreur lors du retour'), 'error');
 return false;
 }
 };

 const retirerEquipement = async (equipement) => {
 if (!(await confirmer({ titre: "Retirer l'équipement ?", message: `${equipement.nom} sera retiré à ${equipement.technicien_nom} et remis en stock.` }))) return;
 try {
 await apiCall('POST', `/api/equipements/${equipement.id}/retirer`);
 await rechargerTout();
 showNotification('Équipement remis en stock', 'success');
 } catch (error) {
 showNotification(messageErreur(error, 'Erreur lors du retrait'), 'error');
 }
 };

 const handleDeleteOutil = async (outil) => {
 if (await confirmer({ titre: 'Supprimer cet outil ?', message: 'Cette action est définitive.' })) {
 try {
 await apiCall('DELETE', `/api/outils/${outil.id}`);
 const response = await apiCall('GET', '/api/outils');
 setOutils(response.data || []);
 showNotification('Outil supprimé avec succès', 'success');
 } catch (error) {
 console.error('Erreur lors de la suppression:', error);
 showNotification(messageErreur(error, 'Erreur lors de la suppression'), 'error');
 }
 }
 };

 const handleDeleteEquipement = async (equipement) => {
 if (await confirmer({ titre: 'Supprimer cet équipement ?', message: 'Cette action est définitive.' })) {
 try {
 await apiCall('DELETE', `/api/equipements/${equipement.id}`);
 const response = await apiCall('GET', '/api/equipements');
 setEquipements(response.data || []);
 showNotification('Équipement supprimé avec succès', 'success');
 } catch (error) {
 console.error('Erreur lors de la suppression:', error);
 showNotification(messageErreur(error, 'Erreur lors de la suppression'), 'error');
 }
 }
 };

 const handleEditOutil = (outil) => {
 setEditingOutil(outil);
 setOutilForm({
 nom: outil.nom || '',
 reference: outil.reference || '',
 quantite_stock: outil.quantite_stock || 0,
 prix_unitaire_usd: outil.prix_unitaire_usd || 0,
 etat: outil.etat || 'bon',
 description: outil.description || ''
 });
 setShowOutilModal(true);
 };

 const handleEditEquipement = (equipement) => {
 setEditingEquipement(equipement);
 setEquipementForm({
 nom: equipement.nom || '',
 numero_serie: equipement.numero_serie || '',
 marque: equipement.marque || '',
 modele: equipement.modele || '',
 date_acquisition: equipement.date_acquisition || '',
 etat: equipement.etat || 'bon',
 localisation: equipement.localisation || '',
 description: equipement.description || ''
 });
 setShowEquipementModal(true);
 };

 return (
 <div className="space-y-6">
 {/* En-tête avec titre et boutons */}
 <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
 <div>
 <h2 className="text-xl font-bold text-gray-900 ">{t('tools.title')}</h2>
 <p className="text-gray-500 text-sm">Gestion des outils et équipements</p>
 </div>
 <div className="flex space-x-3">
 {peutGerer && (<button 
 onClick={() => {
 closeAllModals();
 setShowOutilModal(true);
 }}
 className="bg-white border-2 border-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:border-gray-400 hover:shadow-md transition flex items-center gap-2"
 >
 <Wrench size={16} aria-hidden="true" /> Nouvel Outil
 </button>)}
 {peutGerer && (<button 
 onClick={() => {
 closeAllModals();
 setShowEquipementModal(true);
 }}
 className="bg-white border-2 border-gray-300 text-gray-800 px-4 py-2 rounded-lg hover:border-gray-400 hover:shadow-md transition flex items-center gap-2"
 >
 <Package size={16} aria-hidden="true" /> Nouvel Équipement
 </button>)}
 </div>
 </div>

 {/* Onglets Outils / Équipements */}
 <div className="flex space-x-4 border-b border-gray-200 ">
 <button
 onClick={() => setSelectedOutilTab('outils')}
 className={`pb-4 px-2 font-medium text-sm transition-colors ${
 selectedOutilTab === 'outils'
 ? 'border-b-2 border-slate-900 text-slate-700 '
 : 'text-gray-500 hover:text-gray-700 '
 }`}
 >
 Outils
 </button>
 <button
 onClick={() => setSelectedOutilTab('equipements')}
 className={`pb-4 px-2 font-medium text-sm transition-colors ${
 selectedOutilTab === 'equipements'
 ? 'border-b-2 border-slate-900 text-slate-900 '
 : 'text-gray-500 hover:text-gray-700 '
 }`}
 >
 Équipements
 </button>
 <button
 onClick={() => setSelectedOutilTab('affectations')}
 className={`pb-4 px-2 font-medium text-sm transition-colors ${
 selectedOutilTab === 'affectations'
 ? 'border-b-2 border-slate-900 text-slate-900 '
 : 'text-gray-500 hover:text-gray-700 '
 }`}
 >
 Affectations aux techniciens ({affectationsEnCours.length + equipementsAffectes.length})
 </button>
 </div>

 {/* Contenu Outils */}
 {selectedOutilTab === 'outils' && (
 <div className="bg-white rounded-2xl shadow-sm border border-slate-100">
 <div className="p-6">
 <div className="overflow-x-auto max-h-96 lg:max-h-full overflow-y-auto border rounded-lg">
 <table className="min-w-full divide-y divide-gray-200 ">
 <thead className="bg-gray-50 ">
 <tr>
 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Outil</th>
 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Stock</th>
 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Disponible</th>
 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Chez les techniciens</th>
 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Prix USD</th>
 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
 </tr>
 </thead>
 <tbody className="bg-white divide-y divide-gray-200 ">
 {Array.isArray(outils) && outils.map((outil) => (
 <tr key={outil.id} className="hover:bg-gray-50 ">
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-sm font-medium text-gray-900 ">{outil.nom}</div>
 <div className="text-sm text-gray-500 ">Réf: {outil.reference}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 ">{outil.quantite_stock}</td>
 <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 ">{outil.quantite_disponible ?? outil.quantite_stock}</td>
 <td className="px-6 py-4 text-sm text-gray-900 ">
 {affectationsOutil(outil).length === 0 ? <span className="text-gray-400">—</span> : affectationsOutil(outil).map(a => (
 <div key={a.id}>{a.technicien_nom} <span className="text-gray-500">({a.quantite_affectee})</span></div>
 ))}
 </td>
 <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 ">${outil.prix_unitaire_usd}</td>
 <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
 {peutGerer && (<button title="Affecter à un technicien" aria-label="Affecter à un technicien" onClick={() => setCibleAffectation({ type: 'outil', id: outil.id, nom: outil.nom, disponible: outil.quantite_disponible ?? outil.quantite_stock })} className="text-slate-700 hover:text-slate-900 "><UserPlus size={16} aria-hidden="true" /></button>)}
 {peutGerer && (<button title="Modifier" aria-label="Modifier" onClick={() => handleEditOutil(outil)} className="text-slate-700 hover:text-indigo-900 "><Pencil size={16} aria-hidden="true" /></button>)}
 <button title="Imprimer" aria-label="Imprimer" onClick={() => { setPrintOutil(outil); setShowPrintOutilModal(true); }} className="text-slate-700 hover:text-green-900 "><Printer size={16} aria-hidden="true" /></button>
 {peutGerer && (<button title="Supprimer" aria-label="Supprimer" onClick={() => handleDeleteOutil(outil)} className="text-red-600 hover:text-red-900 "><Trash2 size={16} aria-hidden="true" /></button>)}
 </td>
 </tr>
 ))}
 {(!Array.isArray(outils) || outils.length === 0) && (
 <tr><td colSpan="6" className="px-6 py-4 text-center text-gray-500 ">Aucun outil enregistré</td></tr>
 )}
 </tbody>
 </table>
 </div>
 </div>
 </div>
 )}

 {/* Contenu Équipements */}
 {selectedOutilTab === 'equipements' && (
 <div className="bg-white rounded-2xl shadow-sm border border-slate-100">
 <div className="p-6">
 <div className="overflow-x-auto max-h-96 lg:max-h-full overflow-y-auto border rounded-lg">
 <table className="min-w-full divide-y divide-gray-200 ">
 <thead className="bg-gray-50 ">
 <tr>
 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Équipement</th>
 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Marque/Modèle</th>
 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">État</th>
 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Technicien</th>
 <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
 </tr>
 </thead>
 <tbody className="bg-white divide-y divide-gray-200 ">
 {Array.isArray(equipements) && equipements.map((equipement) => (
 <tr key={equipement.id} className="hover:bg-gray-50 ">
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-sm font-medium text-gray-900 ">{equipement.nom}</div>
 <div className="text-sm text-gray-500 ">N°: {equipement.numero_serie}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 ">{equipement.marque} {equipement.modele}</td>
 <td className="px-6 py-4 whitespace-nowrap">
 <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
 equipement.etat === 'neuf' ? 'bg-slate-100 text-slate-900 ' :
 equipement.etat === 'bon' ? 'bg-slate-100 text-slate-900 ' :
 'bg-slate-100 text-slate-900 '
 }`}>
 {equipement.etat}
 </span>
 </td>
 <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 ">
 {equipement.technicien_nom ? (
 <>
 <div>{equipement.technicien_nom}</div>
 <div className="text-xs text-gray-500">depuis le {new Date(equipement.date_affectation).toLocaleDateString('fr-FR')}</div>
 </>
 ) : <span className="text-gray-400">En stock</span>}
 </td>
 <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
 {peutGerer && (<button title="Affecter à un technicien" aria-label="Affecter à un technicien" onClick={() => setCibleAffectation({ type: 'equipement', id: equipement.id, nom: equipement.nom, technicien_id: equipement.technicien_id, technicien_nom: equipement.technicien_nom })} className="text-slate-700 hover:text-slate-900 "><UserPlus size={16} aria-hidden="true" /></button>)}
 {peutGerer && equipement.technicien_id && (<button title="Retirer au technicien" aria-label="Retirer au technicien" onClick={() => retirerEquipement(equipement)} className="text-slate-700 hover:text-slate-900 "><UserMinus size={16} aria-hidden="true" /></button>)}
 {peutGerer && (<button title="Modifier" aria-label="Modifier" onClick={() => handleEditEquipement(equipement)} className="text-slate-700 hover:text-indigo-900 "><Pencil size={16} aria-hidden="true" /></button>)}
 <button title="Imprimer" aria-label="Imprimer" onClick={() => { setPrintEquipement(equipement); setShowPrintEquipementModal(true); }} className="text-slate-700 hover:text-green-900 "><Printer size={16} aria-hidden="true" /></button>
 {peutGerer && (<button title="Supprimer" aria-label="Supprimer" onClick={() => handleDeleteEquipement(equipement)} className="text-red-600 hover:text-red-900 "><Trash2 size={16} aria-hidden="true" /></button>)}
 </td>
 </tr>
 ))}
 {(!Array.isArray(equipements) || equipements.length === 0) && (
 <tr><td colSpan="5" className="px-6 py-4 text-center text-gray-500 ">Aucun équipement enregistré</td></tr>
 )}
 </tbody>
 </table>
 </div>
 </div>
 </div>
 )}

 {/* Affectations en cours */}
 {selectedOutilTab === 'affectations' && (
 <div className="space-y-6">
 <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
 <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center"><Wrench size={18} className="mr-2" aria-hidden="true" />Outils chez les techniciens</h3>
 <div className="overflow-x-auto border rounded-lg">
 <table className="min-w-full divide-y divide-gray-200 text-sm">
 <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
 <tr>
 <th className="px-4 py-3">Outil</th><th className="px-4 py-3">Technicien</th><th className="px-4 py-3">Quantité</th>
 <th className="px-4 py-3">Affecté le</th><th className="px-4 py-3">Retour prévu</th><th className="px-4 py-3">Notes</th><th className="px-4 py-3">Actions</th>
 </tr>
 </thead>
 <tbody className="divide-y divide-gray-200">
 {affectationsEnCours.length === 0 ? (
 <tr><td colSpan="7" className="px-4 py-4 text-center text-gray-500">Aucun outil affecté</td></tr>
 ) : affectationsEnCours.map(a => (
 <tr key={a.id} className="hover:bg-gray-50">
 <td className="px-4 py-3 font-medium text-gray-900">{a.outil_nom}</td>
 <td className="px-4 py-3">{a.technicien_nom}</td>
 <td className="px-4 py-3">{a.quantite_affectee}</td>
 <td className="px-4 py-3">{new Date(a.date_affectation).toLocaleDateString('fr-FR')}</td>
 <td className="px-4 py-3">{a.date_retour_prevue ? new Date(a.date_retour_prevue).toLocaleDateString('fr-FR') : '—'}</td>
 <td className="px-4 py-3 text-gray-600">{a.notes_affectation || '—'}</td>
 <td className="px-4 py-3">
 <button title="Enregistrer le retour" aria-label="Enregistrer le retour" onClick={() => setAffectationRetour(a)} className="inline-flex items-center text-slate-700 hover:text-slate-900"><Undo2 size={16} className="mr-1" aria-hidden="true" />Retour</button>
 </td>
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 </div>

 <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
 <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center"><Package size={18} className="mr-2" aria-hidden="true" />Équipements chez les techniciens</h3>
 <div className="overflow-x-auto border rounded-lg">
 <table className="min-w-full divide-y divide-gray-200 text-sm">
 <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
 <tr>
 <th className="px-4 py-3">Équipement</th><th className="px-4 py-3">N° de série</th><th className="px-4 py-3">Technicien</th><th className="px-4 py-3">Affecté le</th><th className="px-4 py-3">Actions</th>
 </tr>
 </thead>
 <tbody className="divide-y divide-gray-200">
 {equipementsAffectes.length === 0 ? (
 <tr><td colSpan="5" className="px-4 py-4 text-center text-gray-500">Aucun équipement affecté</td></tr>
 ) : equipementsAffectes.map(e => (
 <tr key={e.id} className="hover:bg-gray-50">
 <td className="px-4 py-3 font-medium text-gray-900">{e.nom}</td>
 <td className="px-4 py-3">{e.numero_serie || '—'}</td>
 <td className="px-4 py-3">{e.technicien_nom}</td>
 <td className="px-4 py-3">{new Date(e.date_affectation).toLocaleDateString('fr-FR')}</td>
 <td className="px-4 py-3">
 {peutGerer ? (
 <button title="Retirer au technicien" aria-label="Retirer au technicien" onClick={() => retirerEquipement(e)} className="inline-flex items-center text-slate-700 hover:text-slate-900"><UserMinus size={16} className="mr-1" aria-hidden="true" />Retirer</button>
 ) : '—'}
 </td>
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 </div>
 </div>
 )}

 <AffectationTechnicienModal cible={cibleAffectation} onClose={() => setCibleAffectation(null)} onValider={validerAffectation} />
 <RetourOutilModal affectation={affectationRetour} onClose={() => setAffectationRetour(null)} onValider={validerRetour} />
 </div>
 );
};

export default ToolsSection;
