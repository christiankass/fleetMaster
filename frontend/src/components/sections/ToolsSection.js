import React, { useCallback, useEffect, useState } from 'react';
import { useApp } from '../../contexts/AppContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { Pencil, Printer, Trash2, Package, Wrench, UserPlus, Undo2, PackagePlus } from 'lucide-react';
import { AffectationTechnicienModal, RetourModal, ApprovisionnementModal } from '../modals/AffectationTechnicienModal';
import { useAuth } from '../../contexts/AuthContext';
import { messageErreur } from '../../services/messageErreur';
import { useConfirm } from '../../contexts/ConfirmContext';
import { peutAgir } from '../../constants/droits';
import StockOnglet from './StockOnglet';

const FORM_OUTIL = {
 nom: '', description: '', reference: '', quantite_stock: 0, prix_unitaire_usd: '',
 fournisseur: '', date_achat: '', etat: 'neuf', localisation: '', numero_serie: ''
};
const FORM_EQUIPEMENT = {
 nom: '', description: '', type_equipement: '', marque: '', modele: '', numero_serie: '',
 puissance: '', capacite: '', tension: '', annee_fabrication: '', date_installation: '',
 localisation: '', etat: 'neuf', fournisseur: '', prix_achat_usd: '', garantie_mois: '', notes: '', quantite_stock: 1
};
// Remplit le formulaire avec toutes les valeurs de la fiche (sinon la modification les efface)
const remplirFormulaire = (modele, fiche) => Object.fromEntries(Object.entries(modele).map(([cle, defaut]) => [cle, fiche[cle] ?? defaut]));

const disponibleDe = (article) => article.quantite_disponible ?? article.quantite_stock ?? 0;

const th = 'px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider';
const td = 'px-6 py-4 whitespace-nowrap text-sm text-gray-900 ';
const bouton = 'text-slate-700 hover:text-slate-900 ';

const ChezTechniciens = ({ affectations, champQuantite }) => (affectations.length === 0
 ? <span className="text-gray-400">—</span>
 : affectations.map(a => <div key={a.id}>{a.technicien_nom} <span className="text-gray-500">({a[champQuantite] ?? 1})</span></div>));

const ToolsSection = () => {
 const confirmer = useConfirm();
 const { user: utilisateurConnecte } = useAuth();
 const peutGerer = peutAgir(utilisateurConnecte, ['admin', 'manager'], 'tools');
 const estTechnicien = utilisateurConnecte?.role === 'technicien';
 const peutEnregistrer = peutGerer || estTechnicien;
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
 actionEnAttente,
 setActionEnAttente,
 setOutils,
 setEquipements,
 showNotification
 } = useApp();

 const [affectationsOutils, setAffectationsOutils] = useState([]);
 const [affectationsEquipements, setAffectationsEquipements] = useState([]);
 const [cibleAffectation, setCibleAffectation] = useState(null);
 const [cibleApprovisionnement, setCibleApprovisionnement] = useState(null);
 const [retour, setRetour] = useState(null);

 const chargerAffectations = useCallback(async () => {
 const [o, e] = await Promise.allSettled([apiCall('GET', '/api/affectations'), apiCall('GET', '/api/affectations-equipements')]);
 setAffectationsOutils(o.status === 'fulfilled' && Array.isArray(o.value.data) ? o.value.data : []);
 setAffectationsEquipements(e.status === 'fulfilled' && Array.isArray(e.value.data) ? e.value.data : []);
 }, [apiCall]);

 // Rechargées à chaque actualisation des outils/équipements (toutes les 30 s)
 useEffect(() => { chargerAffectations(); }, [chargerAffectations, outils, equipements]);

 // Raccourci « Outil » de l'accueil : ouvrir le formulaire une fois la rubrique affichée
 useEffect(() => {
 if (actionEnAttente !== 'nouvel-outil' && actionEnAttente !== 'nouvel-equipement') return;
 const action = actionEnAttente;
 setActionEnAttente(null);
 if (!peutEnregistrer) return;
 if (action === 'nouvel-outil') nouvelOutil(); else nouvelEquipement();
 }, [actionEnAttente]); // eslint-disable-line react-hooks/exhaustive-deps

 const rechargerTout = async () => {
 const [o, e] = await Promise.all([apiCall('GET', '/api/outils'), apiCall('GET', '/api/equipements')]);
 setOutils(o.data || []);
 setEquipements(e.data || []);
 await chargerAffectations();
 };

 const outilsAffectes = affectationsOutils.filter(a => a.statut === 'affecte');
 const equipementsAffectes = affectationsEquipements.filter(a => a.statut === 'affecte');
 const chemin = (type) => (type === 'outil' ? 'outils' : 'equipements');

 const validerAffectation = async (form) => {
 const cible = cibleAffectation;
 const quantite = parseInt(form.quantite, 10) || 1;
 try {
 if (cible.type === 'outil') {
 await apiCall('POST', `/api/outils/${cible.id}/affecter`, {
 technicien_id: form.technicien_id,
 quantite_affectee: quantite,
 date_retour_prevue: form.date_retour_prevue || null,
 notes_affectation: form.notes || null
 });
 } else {
 await apiCall('POST', `/api/equipements/${cible.id}/affecter`, { technicien_id: form.technicien_id, quantite, notes: form.notes || null });
 }
 await rechargerTout();
 showNotification(`${quantite} × ${cible.nom} affecté(s) au technicien`, 'success');
 return true;
 } catch (error) {
 showNotification(messageErreur(error, "Erreur lors de l'affectation"), 'error');
 return false;
 }
 };

 const validerApprovisionnement = async (form) => {
 const cible = cibleApprovisionnement;
 try {
 await apiCall('POST', `/api/${chemin(cible.type)}/${cible.id}/approvisionner`, {
 quantite_ajoutee: parseInt(form.quantite, 10) || 0,
 prix_unitaire_usd: form.prix_unitaire_usd === '' ? null : parseFloat(form.prix_unitaire_usd),
 fournisseur: form.fournisseur || null,
 notes: form.notes || null
 });
 await rechargerTout();
 showNotification(`Stock de ${cible.nom} approvisionné`, 'success');
 return true;
 } catch (error) {
 showNotification(messageErreur(error, "Erreur lors de l'approvisionnement"), 'error');
 return false;
 }
 };

 const validerRetour = async (form) => {
 const { type, affectation } = retour;
 try {
 if (type === 'outil') {
 await apiCall('PUT', `/api/affectations/${affectation.id}/retourner`, {
 quantite_retournee: affectation.quantite_affectee,
 etat_retour: form.etat_retour,
 notes_retour: form.notes_retour || null
 });
 } else {
 await apiCall('PUT', `/api/affectations-equipements/${affectation.id}/retourner`, {
 etat_retour: form.etat_retour,
 notes_retour: form.notes_retour || null
 });
 }
 await rechargerTout();
 showNotification('Retour enregistré', 'success');
 return true;
 } catch (error) {
 showNotification(messageErreur(error, 'Erreur lors du retour'), 'error');
 return false;
 }
 };

 const supprimer = async (type, article) => {
 const libelle = type === 'outil' ? 'cet outil' : 'cet équipement';
 if (!(await confirmer({ titre: `Supprimer ${libelle} ?`, message: 'Cette action est définitive.' }))) return;
 try {
 await apiCall('DELETE', `/api/${chemin(type)}/${article.id}`);
 await rechargerTout();
 showNotification(type === 'outil' ? 'Outil supprimé avec succès' : 'Équipement supprimé avec succès', 'success');
 } catch (error) {
 showNotification(messageErreur(error, 'Erreur lors de la suppression'), 'error');
 }
 };

 const nouvelOutil = () => {
 closeAllModals();
 setEditingOutil(null);
 setOutilForm(FORM_OUTIL);
 setShowOutilModal(true);
 };

 const handleEditOutil = (outil) => {
 setEditingOutil(outil);
 setOutilForm(remplirFormulaire(FORM_OUTIL, outil));
 setShowOutilModal(true);
 };

 const nouvelEquipement = () => {
 closeAllModals();
 setSelectedOutilTab('equipements');
 setEditingEquipement(null);
 setEquipementForm(FORM_EQUIPEMENT);
 setShowEquipementModal(true);
 };

 const handleEditEquipement = (equipement) => {
 setEditingEquipement(equipement);
 setEquipementForm(remplirFormulaire(FORM_EQUIPEMENT, equipement));
 setShowEquipementModal(true);
 };

 const ouvrirApprovisionnement = (type, article) => setCibleApprovisionnement({ type, id: article.id, nom: article.nom, stock: article.quantite_stock ?? 0, prix: type === 'outil' ? article.prix_unitaire_usd : article.prix_achat_usd, fournisseur: article.fournisseur });
 const ouvrirAffectation = (type, article) => setCibleAffectation({ type, id: article.id, nom: article.nom, disponible: disponibleDe(article) });

 // Le technicien affecte (à lui-même ou à un collègue) ; l'approvisionnement reste à l'admin et au manager
 const actionsStock = (type, article) => (
 <>
 {peutGerer && <button title="Approvisionner le stock" aria-label="Approvisionner le stock" onClick={() => ouvrirApprovisionnement(type, article)} className={bouton}><PackagePlus size={16} aria-hidden="true" /></button>}
 {peutEnregistrer && <button title="Affecter à un technicien" aria-label="Affecter à un technicien" onClick={() => ouvrirAffectation(type, article)} className={bouton}><UserPlus size={16} aria-hidden="true" /></button>}
 </>
 );

 const onglet = (id, libelle) => (
 <button
 onClick={() => setSelectedOutilTab(id)}
 className={`pb-4 px-2 font-medium text-sm transition-colors ${selectedOutilTab === id ? 'border-b-2 border-slate-900 text-slate-900 ' : 'text-gray-500 hover:text-gray-700 '}`}
 >
 {libelle}
 </button>
 );

 const tableauAffectations = (titre, Icone, lignes, colonnes, type) => (
 <div className="bg-white rounded-2xl shadow-sm border-2 border-violet-400 p-6">
 <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center"><Icone size={18} className="mr-2" aria-hidden="true" />{titre}</h3>
 <div className="overflow-x-auto border rounded-lg">
 <table className="tableau-fiches min-w-full divide-y divide-gray-200 text-sm">
 <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
 <tr>{colonnes.map(([c]) => <th key={c} className="px-4 py-3">{c}</th>)}<th className="px-4 py-3">Actions</th></tr>
 </thead>
 <tbody className="divide-y divide-gray-200">
 {lignes.length === 0 ? (
 <tr><td colSpan={colonnes.length + 1} className="px-4 py-4 text-center text-gray-500">Aucune affectation en cours</td></tr>
 ) : lignes.map(a => (
 <tr key={a.id} className="hover:bg-gray-50">
 {colonnes.map(([c, valeur]) => <td key={c} className="px-4 py-3">{valeur(a)}</td>)}
 <td className="px-4 py-3">
 <button title="Enregistrer le retour" aria-label="Enregistrer le retour" onClick={() => setRetour({ type, affectation: a })} className="inline-flex items-center text-slate-700 hover:text-slate-900"><Undo2 size={16} className="mr-1" aria-hidden="true" />Retour</button>
 </td>
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 </div>
 );
 const dateFr = (d) => (d ? new Date(d).toLocaleDateString('fr-FR') : '—');

 return (
 <div className="space-y-6">
 {/* En-tête avec titre et boutons */}
 <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
 <div>
 <h2 className="titre-page">{t('tools.title')}</h2>
 <p className="text-gray-500 text-sm">Gestion des outils et équipements</p>
 </div>
 <div className="barre-actions">
 {peutEnregistrer && (<button
 onClick={nouvelOutil}
 className="btn-action btn-vert"
 >
 <Wrench size={16} aria-hidden="true" /> {estTechnicien ? 'Enregistrer un outil' : 'Nouvel Outil'}
 </button>)}
 {peutEnregistrer && (<button
 onClick={nouvelEquipement}
 className="btn-action btn-ambre"
 >
 <Package size={16} aria-hidden="true" /> {estTechnicien ? 'Enregistrer un équipement' : 'Nouvel Équipement'}
 </button>)}
 </div>
 </div>

 {/* Onglets */}
 <div className="flex gap-4 overflow-x-auto whitespace-nowrap border-b border-gray-200">
 {onglet('outils', 'Outils')}
 {onglet('equipements', 'Équipements')}
 {onglet('affectations', `Affectations aux techniciens (${outilsAffectes.length + equipementsAffectes.length})`)}
 {onglet('stock', 'Stock')}
 </div>

 {/* Outils */}
 {selectedOutilTab === 'outils' && (
 <div className="bg-white rounded-2xl shadow-sm border-2 border-violet-400">
 <div className="p-6">
 <div className="overflow-x-auto sm:max-h-96 lg:max-h-full sm:overflow-y-auto sm:border sm:rounded-lg">
 <table className="tableau-fiches min-w-full divide-y divide-gray-200 ">
 <thead className="bg-gray-50 ">
 <tr>
 <th className={th}>Outil</th><th className={th}>Stock</th><th className={th}>Disponible</th>
 <th className={th}>Chez les techniciens</th><th className={th}>Prix USD</th><th className={th}>Actions</th>
 </tr>
 </thead>
 <tbody className="bg-white divide-y divide-gray-200 ">
 {Array.isArray(outils) && outils.map((outil) => (
 <tr key={outil.id} className="hover:bg-gray-50 ">
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-sm font-medium text-gray-900 ">{outil.nom}</div>
 {outil.enregistre_par && <div className="text-xs text-gray-500">Enregistré par {outil.enregistre_par}</div>}
 <div className="text-sm text-gray-500 ">Réf: {outil.reference || '—'}</div>
 </td>
 <td className={td}>{outil.quantite_stock ?? 0}</td>
 <td className={td}>{disponibleDe(outil)}</td>
 <td className="px-6 py-4 text-sm text-gray-900 "><ChezTechniciens affectations={outilsAffectes.filter(a => a.outil_id === outil.id)} champQuantite="quantite_affectee" /></td>
 <td className={td}>{outil.prix_unitaire_usd ? `$${outil.prix_unitaire_usd}` : '—'}</td>
 <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
 {actionsStock('outil', outil)}
 {peutGerer && (<button title="Modifier" aria-label="Modifier" onClick={() => handleEditOutil(outil)} className={bouton}><Pencil size={16} aria-hidden="true" /></button>)}
 <button title="Imprimer" aria-label="Imprimer" onClick={() => { setPrintOutil(outil); setShowPrintOutilModal(true); }} className={bouton}><Printer size={16} aria-hidden="true" /></button>
 {peutGerer && (<button title="Supprimer" aria-label="Supprimer" onClick={() => supprimer('outil', outil)} className="text-red-600 hover:text-red-900 "><Trash2 size={16} aria-hidden="true" /></button>)}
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

 {/* Équipements */}
 {selectedOutilTab === 'equipements' && (
 <div className="bg-white rounded-2xl shadow-sm border-2 border-violet-400">
 <div className="p-6">
 <div className="overflow-x-auto sm:max-h-96 lg:max-h-full sm:overflow-y-auto sm:border sm:rounded-lg">
 <table className="tableau-fiches min-w-full divide-y divide-gray-200 ">
 <thead className="bg-gray-50 ">
 <tr>
 <th className={th}>Équipement</th><th className={th}>Marque/Modèle</th><th className={th}>Stock</th><th className={th}>Disponible</th>
 <th className={th}>Chez les techniciens</th><th className={th}>Prix USD</th><th className={th}>Actions</th>
 </tr>
 </thead>
 <tbody className="bg-white divide-y divide-gray-200 ">
 {Array.isArray(equipements) && equipements.map((equipement) => (
 <tr key={equipement.id} className="hover:bg-gray-50 ">
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-sm font-medium text-gray-900 ">{equipement.nom}</div>
 {equipement.enregistre_par && <div className="text-xs text-gray-500">Enregistré par {equipement.enregistre_par}</div>}
 <div className="text-sm text-gray-500 ">N°: {equipement.numero_serie || '—'}</div>
 </td>
 <td className={td}>{[equipement.marque, equipement.modele].filter(Boolean).join(' ') || '—'}</td>
 <td className={td}>{equipement.quantite_stock ?? 0}</td>
 <td className={td}>{disponibleDe(equipement)}</td>
 <td className="px-6 py-4 text-sm text-gray-900 "><ChezTechniciens affectations={equipementsAffectes.filter(a => a.equipement_id === equipement.id)} champQuantite="quantite" /></td>
 <td className={td}>{equipement.prix_achat_usd ? `$${equipement.prix_achat_usd}` : '—'}</td>
 <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
 {actionsStock('equipement', equipement)}
 {peutGerer && (<button title="Modifier" aria-label="Modifier" onClick={() => handleEditEquipement(equipement)} className={bouton}><Pencil size={16} aria-hidden="true" /></button>)}
 <button title="Imprimer" aria-label="Imprimer" onClick={() => { setPrintEquipement(equipement); setShowPrintEquipementModal(true); }} className={bouton}><Printer size={16} aria-hidden="true" /></button>
 {peutGerer && (<button title="Supprimer" aria-label="Supprimer" onClick={() => supprimer('equipement', equipement)} className="text-red-600 hover:text-red-900 "><Trash2 size={16} aria-hidden="true" /></button>)}
 </td>
 </tr>
 ))}
 {(!Array.isArray(equipements) || equipements.length === 0) && (
 <tr><td colSpan="7" className="px-6 py-4 text-center text-gray-500 ">Aucun équipement enregistré</td></tr>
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
 {tableauAffectations('Outils chez les techniciens', Wrench, outilsAffectes, [
 ['Outil', a => <span className="font-medium text-gray-900">{a.outil_nom}</span>],
 ['Technicien', a => a.technicien_nom],
 ['Quantité', a => a.quantite_affectee],
 ['Affecté le', a => dateFr(a.date_affectation)],
 ['Retour prévu', a => dateFr(a.date_retour_prevue)],
 ['Notes', a => a.notes_affectation || '—']
 ], 'outil')}
 {tableauAffectations('Équipements chez les techniciens', Package, equipementsAffectes, [
 ['Équipement', a => <span className="font-medium text-gray-900">{a.equipement_nom}</span>],
 ['Technicien', a => a.technicien_nom],
 ['Quantité', a => a.quantite ?? 1],
 ['Affecté le', a => dateFr(a.date_affectation)],
 ['Notes', a => a.notes || '—']
 ], 'equipement')}
 </div>
 )}

 {selectedOutilTab === 'stock' && (
 <StockOnglet affectationsOutils={affectationsOutils} affectationsEquipements={affectationsEquipements} peutGerer={peutGerer}
 onApprovisionner={ouvrirApprovisionnement} onAffecter={ouvrirAffectation} />
 )}

 <AffectationTechnicienModal cible={cibleAffectation} onClose={() => setCibleAffectation(null)} onValider={validerAffectation} />
 <ApprovisionnementModal cible={cibleApprovisionnement} onClose={() => setCibleApprovisionnement(null)} onValider={validerApprovisionnement} />
 <RetourModal retour={retour} onClose={() => setRetour(null)} onValider={validerRetour} />
 </div>
 );
};

export default ToolsSection;
