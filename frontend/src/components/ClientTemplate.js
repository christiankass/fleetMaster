import React from 'react';
import LogoEntreprise from './LogoEntreprise';

const ClientTemplate = ({ client, entreprise }) => {
 const formatDate = (dateString) => {
 if (!dateString) return '';
 const date = new Date(dateString);
 return date.toISOString().split('T')[0];
 };

 // Même contenu que « Détails du client » : tous les véhicules, même ceux sans marque ni modèle
 const vehicules = Array.isArray(client?.vehicules) ? client.vehicules : [];
 const forfaitsActifs = vehicules.filter(v => v?.formule).length;
 const nomComplet = [client?.prenom, client?.nom, client?.postnom].filter(Boolean).join(' ');
 const adresse = [client?.adresse, [client?.ville, client?.pays].filter(Boolean).join(' - ')].filter(Boolean).join(', ');
 const valeur = (v) => (v && String(v).trim()) || '—';

 const cellLabel = { padding: '7px 10px', fontWeight: 'bold', backgroundColor: '#f2f2f2', border: '1px solid #cccccc', width: '22%', fontSize: '10pt' };
 const cellValeur = { padding: '7px 10px', border: '1px solid #cccccc', fontSize: '10pt', wordBreak: 'break-word' };
 const titreSection = { fontSize: '14pt', fontWeight: 'bold', color: '#002654', marginBottom: '10px' };

 return (
 <div className="client-template" style={{
 width: '210mm',
 minHeight: '297mm',
 padding: '30px 40px',
 margin: '0 auto',
 backgroundColor: 'white',
 fontFamily: 'Arial, Helvetica, sans-serif',
 fontSize: '11pt',
 color: '#000',
 position: 'relative',
 display: 'flex',
 flexDirection: 'column'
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

 {/* Titre */}
 <div style={{ fontSize: '24pt', fontWeight: 'bold', color: '#002654', marginBottom: '16px' }}>
 FICHE CLIENT
 </div>

 {/* Informations personnelles et parc automobile (comme « Détails du client ») */}
 <div style={titreSection}>Informations du client</div>
 <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '20px' }}>
 <tbody>
 <tr>
 <td style={cellLabel}>Nom complet</td><td style={cellValeur}>{valeur(nomComplet)}</td>
 <td style={cellLabel}>Date d'inscription</td><td style={cellValeur}>{valeur(formatDate(client?.date_creation))}</td>
 </tr>
 <tr>
 <td style={cellLabel}>Email</td><td style={cellValeur}>{valeur(client?.email)}</td>
 <td style={cellLabel}>Téléphone</td><td style={cellValeur}>{valeur(client?.telephone)}</td>
 </tr>
 <tr>
 <td style={cellLabel}>Adresse</td><td style={cellValeur} colSpan={3}>{valeur(adresse)}</td>
 </tr>
 <tr>
 <td style={cellLabel}>Nombre de véhicules</td><td style={{ ...cellValeur, fontWeight: 'bold' }}>{vehicules.length}</td>
 <td style={cellLabel}>Forfaits actifs</td><td style={{ ...cellValeur, fontWeight: 'bold' }}>{forfaitsActifs}</td>
 </tr>
 <tr>
 <td style={cellLabel}>Statut client</td><td style={cellValeur} colSpan={3}>Actif</td>
 </tr>
 </tbody>
 </table>

 {/* Véhicules - Format tableau comme facture */}
 {vehicules.length > 0 && (
 <div>
 <div style={titreSection}>
 Détail des véhicules
 </div>
 <table style={{
 width: '100%',
 borderCollapse: 'collapse',
 marginBottom: '20px',
 border: '1px solid #cccccc'
 }}>
 <thead>
 <tr style={{ backgroundColor: '#e6e6e6' }}>
 <th style={{ padding: '10px 8px', textAlign: 'center', fontWeight: 'bold', width: '40px', borderRight: '1px solid #cccccc', borderBottom: '1px solid #cccccc', fontSize: '10pt' }}>#</th>
 <th style={{ padding: '10px 8px', textAlign: 'left', fontWeight: 'bold', borderRight: '1px solid #cccccc', borderBottom: '1px solid #cccccc', fontSize: '10pt' }}>Marque</th>
 <th style={{ padding: '10px 8px', textAlign: 'left', fontWeight: 'bold', borderRight: '1px solid #cccccc', borderBottom: '1px solid #cccccc', fontSize: '10pt' }}>Modèle</th>
 <th style={{ padding: '10px 8px', textAlign: 'left', fontWeight: 'bold', borderRight: '1px solid #cccccc', borderBottom: '1px solid #cccccc', fontSize: '10pt' }}>Plaque</th>
 <th style={{ padding: '10px 8px', textAlign: 'left', fontWeight: 'bold', borderRight: '1px solid #cccccc', borderBottom: '1px solid #cccccc', fontSize: '10pt' }}>Châssis</th>
 <th style={{ padding: '10px 8px', textAlign: 'center', fontWeight: 'bold', borderBottom: '1px solid #cccccc', fontSize: '10pt' }}>Formule</th>
 </tr>
 </thead>
 <tbody>
 {vehicules.map((vehicule, index) => (
 <tr key={index} style={{ borderBottom: '1px solid #cccccc' }}>
 <td style={{ padding: '10px 8px', textAlign: 'center', borderRight: '1px solid #cccccc' }}>{index + 1}</td>
 <td style={{ padding: '10px 8px', borderRight: '1px solid #cccccc' }}>{valeur(vehicule.marque)}</td>
 <td style={{ padding: '10px 8px', borderRight: '1px solid #cccccc' }}>{valeur(vehicule.modele)}</td>
 <td style={{ padding: '10px 8px', fontWeight: 'bold', borderRight: '1px solid #cccccc' }}>{valeur(vehicule.plaque)}</td>
 <td style={{ padding: '10px 8px', fontSize: '9pt', color: '#666', borderRight: '1px solid #cccccc' }}>{valeur(vehicule.numero_chassis)}</td>
 <td style={{ padding: '10px 8px', textAlign: 'center', fontWeight: 'bold' }}>{valeur(vehicule.formule)}</td>
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 )}

 {/* Notes */}
 {client?.notes && (
 <div style={{ marginTop: '20px', marginBottom: '40px' }}>
 <div style={{ fontSize: '14pt', fontWeight: 'bold', color: '#002654', marginBottom: '10px' }}>Notes</div>
 <div style={{ padding: '10px', border: '1px solid #cccccc', borderRadius: '4px', backgroundColor: '#f9f9f9' }}>
 {client.notes}
 </div>
 </div>
 )}

 {/* Footer - EXACT comme facture */}
 <div style={{
 marginTop: 'auto',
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
 <div style={{ fontSize: '8pt', fontStyle: 'italic', color: '#666' }}>Fiche client générée par FleetMaster</div>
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

 <style>{`@media print { .client-template { width: 210mm; min-height: 297mm; margin: 0; padding: 30px 40px; } body { margin: 0; padding: 0; } }`}</style>
 </div>
 );
};

export default ClientTemplate;
