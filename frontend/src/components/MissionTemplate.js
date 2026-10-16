import React from 'react';
import LogoEntreprise from './LogoEntreprise';

const MissionTemplate = ({ mission, client, entreprise }) => {
 const formatDate = (dateString) => {
 if (!dateString) return '';
 const date = new Date(dateString);
 return date.toISOString().split('T')[0];
 };

 const getStatutLabel = (statut) => {
 switch(statut) {
 case 'terminee': return 'Terminée';
 case 'en_cours': return 'En cours';
 case 'planifiee': return 'Planifiée';
 case 'annulee': return 'Annulée';
 default: return statut || 'N/A';
 }
 };

 return (
 <div className="mission-template" style={{
 width: '210mm',
 minHeight: '297mm',
 padding: '30px 40px',
 margin: '0 auto',
 backgroundColor: 'white',
 fontFamily: 'Arial, Helvetica, sans-serif',
 fontSize: '11pt',
 color: '#000',
 position: 'relative'
 }}>
 {/* En-tête - EXACT comme facture */}
 <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '30px' }}>
 <div><LogoEntreprise logoUrl={entreprise?.logo_url} companyName={entreprise?.nom_entreprise} /></div>
 <div style={{ textAlign: 'right', maxWidth: '400px' }}>
 <div style={{ fontWeight: 'bold', fontSize: '12pt', marginBottom: '5px', color: '#002654' }}>
 {client?.nom || ''} {client?.prenom || ''} {client?.postnom || ''}
 </div>
 <div style={{ fontSize: '10pt', color: '#333', lineHeight: '1.4' }}>
 {client?.adresse || ''}<br />
 {client?.ville || ''} - {client?.pays || 'RDC'}
 </div>
 </div>
 </div>

 {/* Titre - EXACT comme facture */}
 <div style={{ marginBottom: '20px' }}>
 <div style={{ fontSize: '24pt', fontWeight: 'bold', color: '#002654', marginBottom: '10px' }}>
 FICHE MISSION
 </div>
 <div style={{ marginBottom: '8px' }}>
 <span style={{ fontWeight: 'bold' }}>Date : </span>
 <span>{formatDate(mission?.date_creation)}</span>
 </div>
 <div style={{ marginBottom: '8px' }}>
 <span style={{ fontWeight: 'bold' }}>Statut : </span>
 <span>{getStatutLabel(mission?.statut)}</span>
 </div>
 <div style={{ marginBottom: '20px' }}>
 <span style={{ fontWeight: 'bold' }}>Titre : </span>
 <span>{mission?.titre || 'N/A'}</span>
 </div>
 </div>

 {/* Tableau des détails de la mission */}
 <table style={{
 width: '100%',
 borderCollapse: 'collapse',
 marginBottom: '20px',
 border: '1px solid #cccccc'
 }}>
 <thead>
 <tr style={{ backgroundColor: '#e6e6e6' }}>
 <th style={{ padding: '10px 8px', textAlign: 'left', fontWeight: 'bold', borderRight: '1px solid #cccccc', borderBottom: '1px solid #cccccc', fontSize: '10pt' }}>Champ</th>
 <th style={{ padding: '10px 8px', textAlign: 'left', fontWeight: 'bold', borderBottom: '1px solid #cccccc', fontSize: '10pt' }}>Valeur</th>
 </tr>
 </thead>
 <tbody>
 <tr style={{ borderBottom: '1px solid #cccccc' }}>
 <td style={{ padding: '10px 8px', borderRight: '1px solid #cccccc', fontWeight: 'bold' }}>Technicien assigné</td>
 <td style={{ padding: '10px 8px' }}>{mission?.technicien_nom || 'Non assigné'}</td>
 </tr>
 <tr style={{ borderBottom: '1px solid #cccccc' }}>
 <td style={{ padding: '10px 8px', borderRight: '1px solid #cccccc', fontWeight: 'bold' }}>Province</td>
 <td style={{ padding: '10px 8px' }}>{mission?.province || 'N/A'}</td>
 </tr>
 <tr style={{ borderBottom: '1px solid #cccccc' }}>
 <td style={{ padding: '10px 8px', borderRight: '1px solid #cccccc', fontWeight: 'bold' }}>Pays</td>
 <td style={{ padding: '10px 8px' }}>{mission?.pays || 'RDC'}</td>
 </tr>
 <tr style={{ borderBottom: '1px solid #cccccc' }}>
 <td style={{ padding: '10px 8px', borderRight: '1px solid #cccccc', fontWeight: 'bold' }}>Date de début</td>
 <td style={{ padding: '10px 8px' }}>{formatDate(mission?.date_debut)}</td>
 </tr>
 <tr style={{ borderBottom: '1px solid #cccccc' }}>
 <td style={{ padding: '10px 8px', borderRight: '1px solid #cccccc', fontWeight: 'bold' }}>Date de fin</td>
 <td style={{ padding: '10px 8px' }}>{formatDate(mission?.date_fin)}</td>
 </tr>
 </tbody>
 </table>

 {/* Description */}
 {mission?.description && (
 <div style={{ marginTop: '20px', marginBottom: '40px' }}>
 <div style={{ fontSize: '14pt', fontWeight: 'bold', color: '#002654', marginBottom: '10px' }}>Description</div>
 <div style={{ padding: '10px', border: '1px solid #cccccc', borderRadius: '4px', backgroundColor: '#f9f9f9' }}>
 {mission.description}
 </div>
 </div>
 )}

 {/* Rapports d'installation journaliers */}
 {(mission?.rapports_installation || []).length > 0 && (
 <div style={{ marginTop: '20px' }}>
 <div style={{ fontSize: '14pt', fontWeight: 'bold', color: '#002654', marginBottom: '10px' }}>Rapports d'installation journaliers</div>
 <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9.5pt' }}>
 <thead>
 <tr style={{ backgroundColor: '#002654', color: '#fff' }}>
 <th style={{ padding: '6px', textAlign: 'left', width: '80px' }}>Date</th>
 <th style={{ padding: '6px', textAlign: 'left', width: '110px' }}>Véhicule</th>
 <th style={{ padding: '6px', textAlign: 'left' }}>Travaux réalisés / observations</th>
 <th style={{ padding: '6px', textAlign: 'left', width: '100px' }}>Technicien</th>
 </tr>
 </thead>
 <tbody>
 {[...mission.rapports_installation].sort((a, b) => String(a.date).localeCompare(String(b.date))).map(r => (
 <tr key={r.id} style={{ borderBottom: '1px solid #cccccc', verticalAlign: 'top' }}>
 <td style={{ padding: '6px' }}>{new Date(`${r.date}T00:00:00`).toLocaleDateString('fr-FR')}</td>
 <td style={{ padding: '6px' }}>{[r.vehicule, r.plaque].filter(Boolean).join(' — ') || '—'}</td>
 <td style={{ padding: '6px', whiteSpace: 'pre-wrap' }}>{[r.equipement && `Équipement : ${r.equipement.quantite} × ${r.equipement.nom}${r.equipement.numero_serie ? ` (N° ${r.equipement.numero_serie})` : ''}`, r.simcard && `Carte SIM : ${r.simcard.numero} (${r.simcard.operateur})`, r.travaux, r.observations && `Observations : ${r.observations}`].filter(Boolean).join('\n')}</td>
 <td style={{ padding: '6px' }}>{r.auteur}</td>
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 )}

 {/* Rapports d'installation (ancien format) et de mission */}
 {[["Rapport d'installation", mission?.rapport_installation], ['Rapport de mission', mission?.rapport_mission]]
 .filter(([, texte]) => texte)
 .map(([titre, texte]) => (
 <div key={titre} style={{ marginTop: '20px' }}>
 <div style={{ fontSize: '14pt', fontWeight: 'bold', color: '#002654', marginBottom: '10px' }}>{titre}</div>
 <div style={{ padding: '10px', border: '1px solid #cccccc', borderRadius: '4px', backgroundColor: '#f9f9f9', whiteSpace: 'pre-wrap' }}>{texte}</div>
 </div>
 ))}
 {mission?.date_rapport && (
 <div style={{ marginTop: '8px', marginBottom: '230px', fontSize: '9pt', color: '#666' }}>
 Rapport rédigé le {new Date(mission.date_rapport).toLocaleString('fr-FR')}{mission.rapport_par ? ` par ${mission.rapport_par}` : ''}
 </div>
 )}

 {/* Footer - EXACT comme facture */}
 <div style={{
 position: 'absolute',
 bottom: '30px',
 left: '40px',
 right: '40px',
 borderTop: '2px solid #002654',
 paddingTop: '20px',
 fontSize: '9pt',
 color: '#333'
 }}>
 <div style={{ display: 'flex', justifyContent: 'space-between' }}>
 <div style={{ flex: '1', marginRight: '30px' }}>
 <div style={{ fontWeight: 'bold', color: '#002654', marginBottom: '8px', fontSize: '10pt' }}>EXD Services</div>
 <div style={{ marginBottom: '5px' }}><span style={{ fontWeight: 'bold' }}>Contact : </span><span>+243 815 124 245 / +243 824 104 000</span></div>
 <div style={{ marginBottom: '5px' }}><span style={{ fontWeight: 'bold' }}>Email : </span><span>sales@exadgroup.org</span><span style={{ margin: '0 5px' }}>•</span><span style={{ fontWeight: 'bold' }}>Web : </span><span>www.exadgroup.org</span></div>
 <div style={{ marginBottom: '10px' }}><span style={{ fontWeight: 'bold' }}>Siège Social : </span><span>7ème Avenue, Immeuble Kasaï N°36, Kinshasa - République Démocratique du Congo</span></div>
 <div style={{ marginBottom: '5px' }}><span style={{ fontWeight: 'bold' }}>SWIFT/BIC : </span><span>EXADCD33</span><span style={{ margin: '0 5px' }}>•</span><span style={{ fontWeight: 'bold' }}>IBAN : </span><span>CD 02 0001000010175120001 - USD</span></div>
 <div style={{ marginBottom: '5px' }}><span style={{ fontWeight: 'bold' }}>Compte : </span><span>020001000010175120001 - USD</span></div>
 <div style={{ marginBottom: '5px' }}><span style={{ fontWeight: 'bold' }}>RCCM : </span><span>CD/KIN/RCCM/2007-B-21563</span><span style={{ margin: '0 5px' }}>•</span><span style={{ fontWeight: 'bold' }}>IDNAT : </span><span>A1622735F</span></div>
 <div style={{ marginBottom: '10px' }}><span style={{ fontWeight: 'bold' }}>Ecobank : </span><span>/000260000103009450130 - USD • EXAD sarl</span></div>
 <div style={{ fontSize: '8pt', fontStyle: 'italic', color: '#666' }}>Fiche mission générée par FleetMaster</div>
 </div>
 <div style={{ width: '250px', textAlign: 'right' }}>
 <div style={{ fontWeight: 'bold', marginBottom: '5px', color: '#002654' }}>ISRAEL KANDA</div>
 <div style={{ fontSize: '9pt', marginBottom: '3px' }}>Technical Support Team Leader</div>
 <div style={{ fontSize: '9pt', marginBottom: '3px' }}>Fleet Management</div>
 <div style={{ marginTop: '8px', fontSize: '10pt' }}>
 <div style={{ marginBottom: '3px' }}>+243 971 661 715</div>
 <div>israelkanda@exadgroup.org</div>
 </div>
 </div>
 </div>
 </div>

 <style>{`@media print { .mission-template { width: 210mm; height: 297mm; margin: 0; padding: 30px 40px; } body { margin: 0; padding: 0; } }`}</style>
 </div>
 );
};

export default MissionTemplate;
