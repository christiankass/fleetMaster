import React, { useEffect, useState } from 'react';
import { useApp } from '../../../contexts/AppContext';
import {
  Target, CalendarClock, Loader, CircleCheck, Wrench, ArrowDownCircle, ArrowUpCircle, Scale,
  PackagePlus, PackageMinus, Undo2, Cpu, Wallet, Receipt
} from 'lucide-react';
import { Carte, TableauRapport, SelectFiltre, liste, dateFr, usd, fc } from './outilsRapport';

const STATUTS_MISSION = { planifiee: 'Planifiée', en_cours: 'En cours', terminee: 'Terminée', annulee: 'Annulée' };
const MOYENS = { especes: 'Espèces', virement: 'Virement', carte: 'Carte', cheque: 'Chèque', mobile_money: 'Mobile Money' };
const TYPES_MOUVEMENT = {
  approvisionnement: 'Approvisionnement', affectation: 'Affectation', retour: 'Retour',
  modification_affectation: 'Modification d\'affectation', entree: 'Entrée', sortie: 'Sortie'
};
const ETATS = { neuf: 'Neuf', bon: 'Bon', use: 'Usé', defaillant: 'Défaillant' };

const dateMission = (m) => m.date_debut || m.date_creation;
// Rapports journaliers (jour par jour) puis éventuel rapport saisi avant leur mise en place
const texteRapportsInstallation = (m) => [
  ...[...(m.rapports_installation || [])].sort((a, b) => String(a.date).localeCompare(String(b.date)))
    .map(r => `${dateFr(r.date)}${r.vehicule || r.plaque ? ` (${[r.vehicule, r.plaque].filter(Boolean).join(' — ')})` : ''} : `
      + [r.equipement && `${r.equipement.quantite} × ${r.equipement.nom}${r.equipement.numero_serie ? ` N° ${r.equipement.numero_serie}` : ''}`,
         r.simcard && `SIM ${r.simcard.numero}`, r.travaux, r.observations].filter(Boolean).join(' — ')),
  ...(m.rapport_installation ? [m.rapport_installation] : [])
].join('\n') || '—';
const nomClient = (m) => m.client_nom || '—';

// ---------- Missions ----------
export const RapportMissions = ({ dansPeriode, libellePeriode }) => {
  const { missions } = useApp();
  const [statut, setStatut] = useState('tous');
  const missionsPeriode = dansPeriode(missions, dateMission);
  const lignes = missionsPeriode
    .filter(m => statut === 'tous' || m.statut === statut)
    .sort((a, b) => new Date(dateMission(b)) - new Date(dateMission(a)));
  const compte = (s) => missionsPeriode.filter(m => m.statut === s).length;
  const jours = missionsPeriode.reduce((s, m) => s + (Number(m.nombre_jours) || 0), 0);

  const resume = [
    { titre: 'Missions', valeur: missionsPeriode.length },
    { titre: 'Planifiées', valeur: compte('planifiee') },
    { titre: 'En cours', valeur: compte('en_cours') },
    { titre: 'Terminées', valeur: compte('terminee') },
    { titre: 'Annulées', valeur: compte('annulee') },
    { titre: 'Jours de mission', valeur: jours }
  ];
  const colonnes = [
    { titre: 'Début', valeur: m => dateFr(dateMission(m)) },
    { titre: 'Fin', valeur: m => dateFr(m.date_fin) },
    { titre: 'Mission', valeur: m => m.titre },
    { titre: 'Client', valeur: nomClient },
    { titre: 'Technicien', valeur: m => m.technicien_nom || '—' },
    { titre: 'Lieu', valeur: m => [m.province, m.pays].filter(Boolean).join(', ') || '—' },
    { titre: 'Jours', valeur: m => m.nombre_jours ?? '—' },
    { titre: 'Statut', valeur: m => STATUTS_MISSION[m.statut] || m.statut },
    { titre: 'Rapport de mission', valeur: m => m.rapport_mission || '—', classe: 'whitespace-pre-wrap max-w-xs' }
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Carte icone={Target} titre="Missions" valeur={missionsPeriode.length} detail={`${jours} jour(s) au total`} />
        <Carte icone={CalendarClock} titre="Planifiées" valeur={compte('planifiee')} />
        <Carte icone={Loader} titre="En cours" valeur={compte('en_cours')} />
        <Carte icone={CircleCheck} titre="Terminées" valeur={compte('terminee')} />
        <Carte titre="Annulées" valeur={compte('annulee')} />
      </div>
      <TableauRapport titre="Liste des missions" nomFichier="rapport-missions" periode={libellePeriode}
        resume={resume} colonnes={colonnes} lignes={lignes}
        filtres={<SelectFiltre libelle="Statut" valeur={statut} onChange={setStatut} options={{ tous: 'Tous les statuts', ...STATUTS_MISSION }} />} />
    </div>
  );
};

// ---------- Installations ----------
export const RapportInstallations = ({ dansPeriode, libellePeriode }) => {
  const { missions } = useApp();
  const installations = dansPeriode(missions, dateMission)
    .filter(m => m.installation || m.rapport_installation || (m.rapports_installation || []).length || m.equipement || m.outil_installation)
    .sort((a, b) => new Date(dateMission(b)) - new Date(dateMission(a)));
  const terminees = installations.filter(m => m.statut === 'terminee').length;
  const avecRapport = installations.filter(m => m.rapport_installation || (m.rapports_installation || []).length).length;

  const resume = [
    { titre: 'Installations', valeur: installations.length },
    { titre: 'Terminées', valeur: terminees },
    { titre: 'Avec rapport', valeur: avecRapport }
  ];
  const colonnes = [
    { titre: 'Date', valeur: m => dateFr(dateMission(m)) },
    { titre: 'Mission', valeur: m => m.titre },
    { titre: 'Client', valeur: nomClient },
    { titre: 'Véhicule / moto', valeur: m => [m.vehicule, m.moto].filter(Boolean).join(' / ') || '—' },
    { titre: 'Installation', valeur: m => m.installation || '—' },
    { titre: 'Équipement', valeur: m => m.equipement || '—' },
    { titre: 'Outils utilisés', valeur: m => m.outil_installation || '—' },
    { titre: 'Technicien', valeur: m => m.technicien_nom || '—' },
    { titre: 'Statut', valeur: m => STATUTS_MISSION[m.statut] || m.statut },
    { titre: 'Rapport d\'installation', valeur: m => texteRapportsInstallation(m), classe: 'whitespace-pre-wrap max-w-xs' }
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Carte icone={Wrench} titre="Installations" valeur={installations.length} />
        <Carte icone={CircleCheck} titre="Terminées" valeur={terminees} />
        <Carte icone={Receipt} titre="Avec rapport d'installation" valeur={avecRapport} detail={`${installations.length - avecRapport} sans rapport`} />
      </div>
      <TableauRapport titre="Rapports d'installation" nomFichier="rapport-installations" periode={libellePeriode}
        resume={resume} colonnes={colonnes} lignes={installations} />
    </div>
  );
};

// ---------- Caisse ----------
const montantOperation = (t) => (t.devise === 'FC' ? fc(t.montant_devise) : usd(t.montant_devise ?? t.montant));

export const RapportCaisse = ({ dansPeriode, libellePeriode }) => {
  const { transactions } = useApp();
  const [type, setType] = useState('tous');
  const operations = dansPeriode(transactions, t => t.date || t.date_creation);
  const lignes = operations
    .filter(t => type === 'tous' || t.type === type)
    .sort((a, b) => new Date(b.date || b.date_creation) - new Date(a.date || a.date_creation));

  const totaux = (sens) => {
    const ops = operations.filter(t => t.type === sens);
    return {
      usd: ops.filter(t => t.devise !== 'FC').reduce((s, t) => s + (t.montant_devise ?? t.montant ?? 0), 0),
      fc: ops.filter(t => t.devise === 'FC').reduce((s, t) => s + (t.montant_devise || 0), 0),
      equivalent: ops.reduce((s, t) => s + (t.montant || 0), 0)
    };
  };
  const entrees = totaux('entree');
  const sorties = totaux('sortie');
  const depensesParCategorie = Object.entries(operations.filter(t => t.type === 'sortie').reduce((acc, t) => {
    const cle = t.categorie || 'Sans catégorie';
    acc[cle] = (acc[cle] || 0) + (t.montant || 0);
    return acc;
  }, {})).sort((a, b) => b[1] - a[1]);

  const resume = [
    { titre: 'Entrées', valeur: `${usd(entrees.usd)} + ${fc(entrees.fc)}` },
    { titre: 'Sorties / dépenses', valeur: `${usd(sorties.usd)} + ${fc(sorties.fc)}` },
    { titre: 'Solde', valeur: `${usd(entrees.usd - sorties.usd)} + ${fc(entrees.fc - sorties.fc)}` }
  ];
  const colonnes = [
    { titre: 'Date', valeur: t => dateFr(t.date || t.date_creation) },
    { titre: 'Type', valeur: t => (t.type === 'entree' ? 'Entrée' : 'Sortie') },
    { titre: 'Catégorie', valeur: t => t.categorie || '—' },
    { titre: 'Description', valeur: t => t.description || '—', classe: 'max-w-xs' },
    { titre: 'Moyen', valeur: t => MOYENS[t.moyen_paiement] || t.moyen_paiement || '—' },
    { titre: 'Montant', valeur: t => `${t.type === 'sortie' ? '−' : '+'} ${montantOperation(t)}` },
    { titre: 'Équivalent USD', valeur: t => usd(t.montant) }
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Carte icone={ArrowDownCircle} titre="Entrées" valeur={usd(entrees.usd)} detail={`+ ${fc(entrees.fc)} — équivalent ${usd(entrees.equivalent)}`} />
        <Carte icone={ArrowUpCircle} titre="Sorties et dépenses" valeur={usd(sorties.usd)} detail={`+ ${fc(sorties.fc)} — équivalent ${usd(sorties.equivalent)}`} />
        <Carte icone={Scale} titre="Solde de la période" valeur={usd(entrees.usd - sorties.usd)} detail={`${fc(entrees.fc - sorties.fc)} — équivalent ${usd(entrees.equivalent - sorties.equivalent)}`} />
      </div>
      <div className="bg-white rounded-2xl shadow-sm border-2 border-violet-400 p-6">
        <h4 className="text-lg font-medium text-gray-900 mb-3 flex items-center"><Wallet size={18} className="mr-2" aria-hidden="true" />Dépenses par catégorie</h4>
        {depensesParCategorie.length === 0 ? (
          <p className="text-sm text-gray-500">Aucune dépense sur la période</p>
        ) : (
          <div className="space-y-2">
            {depensesParCategorie.map(([categorie, montant]) => (
              <div key={categorie} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg text-sm">
                <span className="text-gray-700">{categorie}</span>
                <span className="font-bold text-gray-900">{usd(montant)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      <TableauRapport titre="Opérations de caisse" nomFichier="rapport-caisse" periode={libellePeriode}
        resume={resume} colonnes={colonnes} lignes={lignes}
        filtres={<SelectFiltre libelle="Type d'opération" valeur={type} onChange={setType} options={{ tous: 'Entrées et sorties', entree: 'Entrées', sortie: 'Sorties / dépenses' }} />} />
    </div>
  );
};

// ---------- Outils ----------
export const RapportOutils = ({ debut, fin, libellePeriode }) => {
  const { apiCall, outils } = useApp();
  const [mouvements, setMouvements] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState('');
  const [type, setType] = useState('tous');

  useEffect(() => {
    let actif = true;
    setChargement(true);
    const params = new URLSearchParams();
    if (debut) params.set('date_debut', debut);
    if (fin) params.set('date_fin', fin);
    apiCall('GET', `/api/outils/rapports/mouvements?${params}`)
      .then(res => { if (actif) { setMouvements(liste(res.data?.mouvements)); setErreur(''); } })
      .catch(() => { if (actif) { setMouvements([]); setErreur('Impossible de charger les mouvements d\'outils.'); } })
      .finally(() => { if (actif) setChargement(false); });
    return () => { actif = false; };
  }, [apiCall, debut, fin]);

  const lignes = mouvements.filter(m => type === 'tous' || m.type_mouvement === type);
  const appros = mouvements.filter(m => m.type_mouvement === 'approvisionnement');
  const quantite = (ops) => ops.reduce((s, m) => s + (Number(m.quantite) || 0), 0);
  const coutAppro = appros.reduce((s, m) => s + (Number(m.quantite) || 0) * (Number(m.prix_unitaire_usd) || 0), 0);
  const affectations = mouvements.filter(m => m.type_mouvement === 'affectation');
  const retours = mouvements.filter(m => m.type_mouvement === 'retour');

  const resume = [
    { titre: 'Approvisionnements', valeur: `${appros.length} (${quantite(appros)} unités, ${usd(coutAppro)})` },
    { titre: 'Affectations', valeur: `${affectations.length} (${quantite(affectations)} unités)` },
    { titre: 'Retours', valeur: `${retours.length} (${quantite(retours)} unités)` }
  ];
  const colonnes = [
    { titre: 'Date', valeur: m => dateFr(m.date_mouvement) },
    { titre: 'Outil', valeur: m => m.outil_nom },
    { titre: 'Référence', valeur: m => m.outil_reference || '—' },
    { titre: 'Mouvement', valeur: m => TYPES_MOUVEMENT[m.type_mouvement] || m.type_mouvement },
    { titre: 'Quantité', valeur: m => m.quantite },
    { titre: 'Stock avant → après', valeur: m => (typeof m.stock_avant === 'number' ? `${m.stock_avant} → ${m.stock_apres}` : '—') },
    { titre: 'Prix unitaire', valeur: m => (m.prix_unitaire_usd ? usd(m.prix_unitaire_usd) : '—') },
    { titre: 'Coût', valeur: m => (m.type_mouvement === 'approvisionnement' && m.prix_unitaire_usd ? usd(m.quantite * m.prix_unitaire_usd) : '—') },
    { titre: 'Fournisseur', valeur: m => m.fournisseur || '—' },
    { titre: 'Motif', valeur: m => m.motif || '—', classe: 'max-w-xs' },
    { titre: 'Fait par', valeur: m => m.fait_par || '—' }
  ];

  const stock = liste(outils);
  const colonnesStock = [
    { titre: 'Outil', valeur: o => o.nom },
    { titre: 'Référence', valeur: o => o.reference || '—' },
    { titre: 'Stock', valeur: o => o.quantite_stock ?? 0 },
    { titre: 'Disponible', valeur: o => o.quantite_disponible ?? 0 },
    { titre: 'Prix unitaire', valeur: o => (o.prix_unitaire_usd ? usd(o.prix_unitaire_usd) : '—') },
    { titre: 'Valeur du stock', valeur: o => usd((o.quantite_stock || 0) * (o.prix_unitaire_usd || 0)) },
    { titre: 'État', valeur: o => ETATS[o.etat] || o.etat || '—' }
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Carte icone={PackagePlus} titre="Approvisionnements" valeur={`${quantite(appros)} unité(s)`} detail={`${appros.length} opération(s) — coût ${usd(coutAppro)}`} />
        <Carte icone={PackageMinus} titre="Affectations aux techniciens" valeur={`${quantite(affectations)} unité(s)`} detail={`${affectations.length} opération(s)`} />
        <Carte icone={Undo2} titre="Retours" valeur={`${quantite(retours)} unité(s)`} detail={`${retours.length} opération(s)`} />
      </div>
      {erreur && <p className="text-sm text-red-600">{erreur}</p>}
      {chargement ? <p className="text-sm text-gray-500">Chargement des mouvements…</p> : (
        <TableauRapport titre="Approvisionnements et mouvements d'outils" nomFichier="rapport-outils" periode={libellePeriode}
          resume={resume} colonnes={colonnes} lignes={lignes}
          filtres={<SelectFiltre libelle="Type de mouvement" valeur={type} onChange={setType} options={{ tous: 'Tous les mouvements', approvisionnement: 'Approvisionnements', affectation: 'Affectations', retour: 'Retours' }} />} />
      )}
      <TableauRapport titre="État actuel du stock d'outils" nomFichier="stock-outils" periode="État au jour de l'impression"
        resume={[{ titre: 'Outils', valeur: stock.length }, { titre: 'Valeur totale', valeur: usd(stock.reduce((s, o) => s + (o.quantite_stock || 0) * (o.prix_unitaire_usd || 0), 0)) }]}
        colonnes={colonnesStock} lignes={stock} />
    </div>
  );
};

// ---------- Équipements ----------
export const RapportEquipements = ({ debut, fin, libellePeriode }) => {
  const { apiCall, equipements } = useApp();
  const [mouvements, setMouvements] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState('');
  const [type, setType] = useState('tous');

  useEffect(() => {
    let actif = true;
    setChargement(true);
    const params = new URLSearchParams();
    if (debut) params.set('date_debut', debut);
    if (fin) params.set('date_fin', fin);
    apiCall('GET', `/api/equipements/rapports/mouvements?${params}`)
      .then(res => { if (actif) { setMouvements(liste(res.data?.mouvements)); setErreur(''); } })
      .catch(() => { if (actif) { setMouvements([]); setErreur("Impossible de charger les mouvements d'équipements."); } })
      .finally(() => { if (actif) setChargement(false); });
    return () => { actif = false; };
  }, [apiCall, debut, fin]);

  const lignes = mouvements.filter(m => type === 'tous' || m.type_mouvement === type);
  const quantite = (ops) => ops.reduce((s, m) => s + (Number(m.quantite) || 0), 0);
  const appros = mouvements.filter(m => m.type_mouvement === 'approvisionnement');
  const affectations = mouvements.filter(m => m.type_mouvement === 'affectation');
  const retours = mouvements.filter(m => m.type_mouvement === 'retour');
  const coutAppro = appros.reduce((s, m) => s + (Number(m.quantite) || 0) * (Number(m.prix_unitaire_usd) || 0), 0);

  const resume = [
    { titre: 'Approvisionnements', valeur: `${appros.length} (${quantite(appros)} unités, ${usd(coutAppro)})` },
    { titre: 'Affectations', valeur: `${affectations.length} (${quantite(affectations)} unités)` },
    { titre: 'Retours', valeur: `${retours.length} (${quantite(retours)} unités)` }
  ];
  const colonnes = [
    { titre: 'Date', valeur: m => dateFr(m.date_mouvement) },
    { titre: 'Équipement', valeur: m => m.equipement_nom || 'Équipement supprimé' },
    { titre: 'Mouvement', valeur: m => TYPES_MOUVEMENT[m.type_mouvement] || m.type_mouvement },
    { titre: 'Quantité', valeur: m => m.quantite },
    { titre: 'Stock avant → après', valeur: m => (typeof m.stock_avant === 'number' ? `${m.stock_avant} → ${m.stock_apres}` : '—') },
    { titre: 'Prix unitaire', valeur: m => (m.prix_unitaire_usd ? usd(m.prix_unitaire_usd) : '—') },
    { titre: 'Coût', valeur: m => (m.type_mouvement === 'approvisionnement' && m.prix_unitaire_usd ? usd(m.quantite * m.prix_unitaire_usd) : '—') },
    { titre: 'Fournisseur', valeur: m => m.fournisseur || '—' },
    { titre: 'Motif', valeur: m => m.motif || '—', classe: 'max-w-xs' },
    { titre: 'Fait par', valeur: m => m.fait_par || '—' }
  ];

  const stock = liste(equipements);
  const valeurStock = stock.reduce((s, e) => s + (e.quantite_stock || 0) * (e.prix_achat_usd || 0), 0);
  const colonnesStock = [
    { titre: 'Équipement', valeur: e => e.nom },
    { titre: 'Marque / modèle', valeur: e => [e.marque, e.modele].filter(Boolean).join(' ') || '—' },
    { titre: 'N° de série', valeur: e => e.numero_serie || '—' },
    { titre: 'Stock', valeur: e => e.quantite_stock ?? 0 },
    { titre: 'Disponible', valeur: e => e.quantite_disponible ?? 0 },
    { titre: 'Chez les techniciens', valeur: e => Math.max(0, (e.quantite_stock ?? 0) - (e.quantite_disponible ?? 0)) },
    { titre: 'Prix unitaire', valeur: e => (e.prix_achat_usd ? usd(e.prix_achat_usd) : '—') },
    { titre: 'Valeur du stock', valeur: e => usd((e.quantite_stock || 0) * (e.prix_achat_usd || 0)) },
    { titre: 'État', valeur: e => ETATS[e.etat] || e.etat || '—' }
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Carte icone={PackagePlus} titre="Approvisionnements" valeur={`${quantite(appros)} unité(s)`} detail={`${appros.length} opération(s) — coût ${usd(coutAppro)}`} />
        <Carte icone={PackageMinus} titre="Affectations aux techniciens" valeur={`${quantite(affectations)} unité(s)`} detail={`${affectations.length} opération(s)`} />
        <Carte icone={Cpu} titre="Stock actuel" valeur={`${stock.reduce((s, e) => s + (e.quantite_stock || 0), 0)} unité(s)`} detail={`${stock.length} équipement(s) — valeur ${usd(valeurStock)}`} />
      </div>
      {erreur && <p className="text-sm text-red-600">{erreur}</p>}
      {chargement ? <p className="text-sm text-gray-500">Chargement des mouvements…</p> : (
        <TableauRapport titre="Approvisionnements et mouvements d'équipements" nomFichier="rapport-equipements" periode={libellePeriode}
          resume={resume} colonnes={colonnes} lignes={lignes}
          filtres={<SelectFiltre libelle="Type de mouvement" valeur={type} onChange={setType} options={{ tous: 'Tous les mouvements', approvisionnement: 'Approvisionnements', affectation: 'Affectations', retour: 'Retours' }} />} />
      )}
      <TableauRapport titre="État actuel du stock d'équipements" nomFichier="stock-equipements" periode="État au jour de l'impression"
        resume={[{ titre: 'Équipements', valeur: stock.length }, { titre: 'Valeur totale', valeur: usd(valeurStock) }]}
        colonnes={colonnesStock} lignes={stock} />
    </div>
  );
};
