import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../contexts/AppContext';
import { Boxes, PackageCheck, UserRound, AlertTriangle, Wallet, PackagePlus, UserPlus, Trash2 } from 'lucide-react';
import { useConfirm } from '../../contexts/ConfirmContext';
import { messageErreur } from '../../services/messageErreur';
import { Carte, TableauRapport, SelectFiltre, liste, dateFr, usd } from './rapports/outilsRapport';

const SEUIL_STOCK_BAS = 2;
const TYPES_MOUVEMENT = {
 approvisionnement: 'Approvisionnement', affectation: 'Affectation', retour: 'Retour',
 modification_affectation: "Modification d'affectation"
};

const niveau = (dispo) => (dispo <= 0 ? 'epuise' : dispo <= SEUIL_STOCK_BAS ? 'bas' : 'ok');
const NIVEAUX = { ok: 'Suffisant', bas: 'Stock bas', epuise: 'Épuisé' };
const STYLE_NIVEAU = { ok: 'bg-emerald-50 text-emerald-700', bas: 'bg-amber-50 text-amber-700', epuise: 'bg-red-50 text-red-700' };

const StockOnglet = ({ affectationsOutils, affectationsEquipements, peutGerer, onApprovisionner, onAffecter }) => {
 const { apiCall, outils, equipements, showNotification } = useApp();
 const confirmer = useConfirm();
 const [selection, setSelection] = useState([]);
 const [rechargement, setRechargement] = useState(0);
 const [suppressionEnCours, setSuppressionEnCours] = useState(false);
 const [type, setType] = useState('tous');
 const [etat, setEtat] = useState('tous');
 const [recherche, setRecherche] = useState('');
 const [mouvements, setMouvements] = useState([]);

 // Historique des mouvements des deux stocks, rechargé après chaque changement
 useEffect(() => {
 let actif = true;
 Promise.allSettled([
 apiCall('GET', '/api/outils/rapports/mouvements'),
 apiCall('GET', '/api/equipements/rapports/mouvements')
 ]).then(([o, e]) => {
 if (!actif) return;
 const deOutils = o.status === 'fulfilled' ? liste(o.value.data?.mouvements).map(m => ({ ...m, categorie: 'Outil', article: m.outil_nom, cle: m.id ? `outil:${m.id}` : null })) : [];
 const dEquipements = e.status === 'fulfilled' ? liste(e.value.data?.mouvements).map(m => ({ ...m, categorie: 'Équipement', article: m.equipement_nom || 'Équipement supprimé', cle: m.id ? `equipement:${m.id}` : null })) : [];
 setMouvements([...deOutils, ...dEquipements].sort((a, b) => new Date(b.date_mouvement) - new Date(a.date_mouvement)));
 });
 return () => { actif = false; };
 }, [apiCall, outils, equipements, rechargement]);

 const derniersMouvements = useMemo(() => mouvements.slice(0, 50), [mouvements]);
 // La sélection ne garde que les lignes encore affichées
 useEffect(() => {
 const visibles = new Set(derniersMouvements.map(m => m.cle));
 setSelection(s => (s.every(c => visibles.has(c)) ? s : s.filter(c => visibles.has(c))));
 }, [derniersMouvements]);

 const supprimerSelection = async () => {
 const nombre = selection.length;
 if (!nombre || !(await confirmer({
 titre: `Supprimer ${nombre} mouvement${nombre > 1 ? 's' : ''} ?`,
 message: "Ces lignes seront retirées de l'historique. Les quantités en stock ne changent pas. Cette action est définitive.",
 libelleConfirmer: 'Supprimer'
 }))) return;
 const ids = (prefixe) => selection.filter(c => c.startsWith(`${prefixe}:`)).map(c => c.slice(prefixe.length + 1));
 setSuppressionEnCours(true);
 try {
 const reponse = await apiCall('POST', '/api/stock/mouvements/supprimer', { outils: ids('outil'), equipements: ids('equipement') });
 showNotification(reponse.data?.message || 'Mouvements supprimés', 'success');
 setSelection([]);
 setRechargement(r => r + 1);
 } catch (erreur) {
 showNotification(messageErreur(erreur, 'La suppression a échoué'), 'error');
 } finally {
 setSuppressionEnCours(false);
 }
 };

 const articles = useMemo(() => {
 const quantiteChez = (affectations, cle, champ, id) => affectations
 .filter(a => a.statut === 'affecte' && a[cle] === id)
 .reduce((s, a) => s + (Number(a[champ] ?? 1) || 0), 0);
 const deOutils = liste(outils).map(o => ({
 type: 'outil', categorie: 'Outil', article: o, id: o.id, nom: o.nom, reference: o.reference,
 stock: o.quantite_stock ?? 0, dispo: o.quantite_disponible ?? o.quantite_stock ?? 0, prix: o.prix_unitaire_usd || 0,
 chez: quantiteChez(affectationsOutils, 'outil_id', 'quantite_affectee', o.id)
 }));
 const dEquipements = liste(equipements).map(e => ({
 type: 'equipement', categorie: 'Équipement', article: e, id: e.id, nom: e.nom, reference: e.numero_serie,
 stock: e.quantite_stock ?? 0, dispo: e.quantite_disponible ?? 0, prix: e.prix_achat_usd || 0,
 chez: quantiteChez(affectationsEquipements, 'equipement_id', 'quantite', e.id)
 }));
 return [...deOutils, ...dEquipements].map(a => ({ ...a, niveau: niveau(a.dispo), valeur: a.stock * a.prix }));
 }, [outils, equipements, affectationsOutils, affectationsEquipements]);

 const terme = recherche.trim().toLowerCase();
 const lignes = articles.filter(a =>
 (type === 'tous' || a.type === type) &&
 (etat === 'tous' || a.niveau === etat) &&
 (!terme || `${a.nom} ${a.reference || ''}`.toLowerCase().includes(terme)));

 const somme = (cle) => articles.reduce((s, a) => s + a[cle], 0);
 const alertes = articles.filter(a => a.niveau !== 'ok');

 const colonnes = [
 { titre: 'Type', valeur: a => a.categorie },
 { titre: 'Article', valeur: a => <span className="font-medium">{a.nom}</span>, texte: a => a.nom },
 { titre: 'Réf. / N° de série', valeur: a => a.reference || '—' },
 { titre: 'Stock', valeur: a => a.stock },
 { titre: 'Disponible', valeur: a => a.dispo },
 { titre: 'Chez les techniciens', valeur: a => a.chez },
 { titre: 'Niveau', valeur: a => <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STYLE_NIVEAU[a.niveau]}`}>{NIVEAUX[a.niveau]}</span>, texte: a => NIVEAUX[a.niveau] },
 { titre: 'Prix unitaire', valeur: a => (a.prix ? usd(a.prix) : '—') },
 { titre: 'Valeur du stock', valeur: a => usd(a.valeur) },
 ...(peutGerer ? [{
 titre: 'Actions',
 valeur: a => (
 <span className="inline-flex gap-2">
 <button title="Approvisionner le stock" aria-label="Approvisionner le stock" onClick={() => onApprovisionner(a.type, a.article)} className="text-slate-700 hover:text-slate-900"><PackagePlus size={16} aria-hidden="true" /></button>
 <button title="Affecter à un technicien" aria-label="Affecter à un technicien" onClick={() => onAffecter(a.type, a.article)} className="text-slate-700 hover:text-slate-900"><UserPlus size={16} aria-hidden="true" /></button>
 </span>
 ),
 texte: () => ''
 }] : [])
 ];
 const colonnesExport = colonnes.filter(c => c.titre !== 'Actions');

 const colonnesMouvements = [
 { titre: 'Date', valeur: m => dateFr(m.date_mouvement) },
 { titre: 'Type', valeur: m => m.categorie },
 { titre: 'Article', valeur: m => m.article || '—' },
 { titre: 'Mouvement', valeur: m => TYPES_MOUVEMENT[m.type_mouvement] || m.type_mouvement },
 { titre: 'Quantité', valeur: m => m.quantite },
 { titre: 'Stock avant → après', valeur: m => (typeof m.stock_avant === 'number' ? `${m.stock_avant} → ${m.stock_apres}` : '—') },
 { titre: 'Motif', valeur: m => m.motif || '—', classe: 'max-w-xs' },
 { titre: 'Fait par', valeur: m => m.fait_par || '—' }
 ];

 return (
 <div className="space-y-6">
 <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
 <Carte icone={Boxes} titre="Unités en stock" valeur={somme('stock')} detail={`${articles.length} article(s)`} />
 <Carte icone={PackageCheck} titre="Disponibles" valeur={somme('dispo')} />
 <Carte icone={UserRound} titre="Chez les techniciens" valeur={somme('chez')} />
 <Carte icone={Wallet} titre="Valeur du stock" valeur={usd(somme('valeur'))} />
 <Carte icone={AlertTriangle} titre="Alertes" valeur={alertes.length} detail={`${alertes.filter(a => a.niveau === 'epuise').length} épuisé(s), ${alertes.filter(a => a.niveau === 'bas').length} bas`} />
 </div>

 {alertes.length > 0 && (
 <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm text-amber-800">
 <p className="font-medium flex items-center mb-1"><AlertTriangle size={16} className="mr-2" aria-hidden="true" />À réapprovisionner (disponible ≤ {SEUIL_STOCK_BAS})</p>
 <p>{alertes.map(a => `${a.nom} (${a.dispo} disponible${a.dispo > 1 ? 's' : ''})`).join(' · ')}</p>
 </div>
 )}

 <TableauRapport titre="État du stock" nomFichier="etat-du-stock" periode={`État au ${new Date().toLocaleDateString('fr-FR')}`}
 resume={[
 { titre: 'Unités en stock', valeur: somme('stock') },
 { titre: 'Disponibles', valeur: somme('dispo') },
 { titre: 'Chez les techniciens', valeur: somme('chez') },
 { titre: 'Valeur', valeur: usd(somme('valeur')) }
 ]}
 colonnes={colonnes} colonnesExport={colonnesExport} lignes={lignes}
 filtres={(
 <>
 <input type="search" value={recherche} onChange={(e) => setRecherche(e.target.value)} placeholder="Rechercher un article…" aria-label="Rechercher un article"
 className="px-3 py-2 border border-gray-300 rounded-lg text-sm" />
 <SelectFiltre libelle="Type d'article" valeur={type} onChange={setType} options={{ tous: 'Outils et équipements', outil: 'Outils', equipement: 'Équipements' }} />
 <SelectFiltre libelle="Niveau de stock" valeur={etat} onChange={setEtat} options={{ tous: 'Tous les niveaux', ...NIVEAUX }} />
 </>
 )} />

 <TableauRapport titre="Derniers mouvements de stock" nomFichier="mouvements-de-stock" periode="Historique complet"
 colonnes={colonnesMouvements} lignes={derniersMouvements}
 {...(peutGerer ? {
 cleLigne: m => m.cle, selection, onSelectionChange: setSelection,
 actionsSelection: (
 <button type="button" onClick={supprimerSelection} disabled={suppressionEnCours}
 className="inline-flex items-center px-3 py-2 rounded-lg text-sm text-white bg-red-600 hover:bg-red-700 disabled:opacity-60">
 <Trash2 size={16} className="mr-2" aria-hidden="true" />Supprimer la sélection ({selection.length})
 </button>
 )
 } : {})} />
 </div>
 );
};

export default StockOnglet;
