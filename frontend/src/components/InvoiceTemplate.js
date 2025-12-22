import React from 'react';

// Logo EXD SVG Component
const EXDLogo = () => (
  <svg width="120" height="60" viewBox="0 0 120 60" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <style>{`
        .logo-text { font-family: Arial, sans-serif; font-weight: bold; fill: #003366; }
        .logo-subtext { font-family: Arial, sans-serif; font-weight: normal; fill: #666; font-size: 10px; }
      `}</style>
    </defs>
    {/* Bloc E */}
    <rect x="0" y="10" width="15" height="35" fill="#003366"/>
    <rect x="15" y="10" width="10" height="10" fill="#0066CC"/>
    <rect x="15" y="22.5" width="10" height="10" fill="#0066CC"/>
    <rect x="15" y="35" width="10" height="10" fill="#0066CC"/>
    
    {/* Bloc X */}
    <rect x="30" y="10" width="8" height="35" fill="#003366" transform="rotate(30 34 27.5)"/>
    <rect x="42" y="10" width="8" height="35" fill="#003366" transform="rotate(-30 46 27.5)"/>
    
    {/* Bloc D */}
    <rect x="55" y="10" width="15" height="35" fill="#003366"/>
    <path d="M 70 10 Q 85 10 85 27.5 Q 85 45 70 45 Z" fill="#0066CC"/>
    
    {/* Texte EXD */}
    <text x="0" y="58" className="logo-text" fontSize="24">EXD</text>
    
    {/* Solution & Services */}
    <text x="95" y="35" className="logo-subtext">Solution &</text>
    <text x="95" y="47" className="logo-subtext">Services</text>
  </svg>
);

const InvoiceTemplate = ({ facture, client, services, entreprise }) => {
  // Calculs
  const totalHT = facture.total_ht_usd || 0;
  const tva = facture.total_tva_usd || 0;
  const totalTTC = facture.total_ttc_usd || 0;

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toISOString().split('T')[0];
  };

  const formatCurrency = (amount) => {
    return Number(amount || 0).toFixed(2);
  };

  return (
    <div className="invoice-template" style={{
      width: '210mm',
      minHeight: '297mm',
      padding: '15mm',
      margin: '0 auto',
      backgroundColor: 'white',
      fontFamily: 'Arial, Helvetica, sans-serif',
      fontSize: '11pt',
      color: '#000',
      position: 'relative'
    }}>
      {/* En-tête */}
      <div style={{ marginBottom: '20px', borderBottom: '1px solid #ddd', paddingBottom: '10px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          {/* Logo */}
          <div>
            <EXDLogo />
          </div>
          
          {/* Informations entreprise destinataire */}
          <div style={{ textAlign: 'right', maxWidth: '300px' }}>
            <div style={{ fontWeight: 'bold', fontSize: '12pt', marginBottom: '5px' }}>
              {client?.nom || ''} {client?.prenom || ''} {client?.postnom || ''}
            </div>
            <div style={{ fontSize: '10pt', color: '#666' }}>
              {client?.adresse || ''}<br />
              {client?.ville || ''}, {client?.pays || 'RDC'}
            </div>
          </div>
        </div>
      </div>

      {/* Titre de la facture */}
      <div style={{ textAlign: 'center', margin: '20px 0' }}>
        <h1 style={{ fontSize: '18pt', fontWeight: 'bold', color: '#003366', margin: '0' }}>
          FACTURE N° {facture.numero_facture || 'N/A'}
        </h1>
      </div>

      {/* Date et Concerne */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{ marginBottom: '8px' }}>
          <span style={{ fontWeight: 'bold' }}>Date : </span>
          <span>{formatDate(facture.date_emission)}</span>
        </div>
        <div>
          <span style={{ fontWeight: 'bold' }}>Concerne : </span>
          <span>{facture.notes || 'Services de maintenance et réparation automobile'}</span>
        </div>
      </div>

      {/* Tableau des articles */}
      <table style={{
        width: '100%',
        borderCollapse: 'collapse',
        marginBottom: '20px'
      }}>
        <thead>
          <tr style={{ borderBottom: '2px solid #003366' }}>
            <th style={{ padding: '10px 5px', textAlign: 'left', fontWeight: 'bold', width: '30px' }}>#</th>
            <th style={{ padding: '10px 5px', textAlign: 'left', fontWeight: 'bold', width: '100px' }}>REF/SKU</th>
            <th style={{ padding: '10px 5px', textAlign: 'left', fontWeight: 'bold' }}>Description</th>
            <th style={{ padding: '10px 5px', textAlign: 'center', fontWeight: 'bold', width: '70px' }}>Quantité</th>
            <th style={{ padding: '10px 5px', textAlign: 'right', fontWeight: 'bold', width: '100px' }}>Prix unitaire USD</th>
            <th style={{ padding: '10px 5px', textAlign: 'right', fontWeight: 'bold', width: '100px' }}>Prix total USD</th>
          </tr>
        </thead>
        <tbody>
          {facture.lignes && facture.lignes.map((ligne, index) => {
            const service = services?.find(s => s.id === ligne.service_id);
            return (
              <tr key={index} style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: '10px 5px', textAlign: 'center' }}>{index + 1}</td>
                <td style={{ padding: '10px 5px' }}>{service?.reference || ligne.service_id}</td>
                <td style={{ padding: '10px 5px' }}>
                  {ligne.description || service?.nom || ''}
                  {ligne.notes && <div style={{ fontSize: '9pt', color: '#666', marginTop: '2px' }}>{ligne.notes}</div>}
                </td>
                <td style={{ padding: '10px 5px', textAlign: 'center' }}>{ligne.quantite || 1}</td>
                <td style={{ padding: '10px 5px', textAlign: 'right' }}>{formatCurrency(ligne.prix_unitaire_usd)}</td>
                <td style={{ padding: '10px 5px', textAlign: 'right', fontWeight: 'bold' }}>{formatCurrency(ligne.prix_total_usd)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* Totaux */}
      <div style={{ marginTop: '30px', marginBottom: '40px' }}>
        <div style={{ borderTop: '2px solid #003366', paddingTop: '15px' }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '8px' }}>
            <span style={{ width: '200px', textAlign: 'right', fontWeight: 'bold' }}>Total (H.T) USD :</span>
            <span style={{ width: '120px', textAlign: 'right', fontSize: '12pt' }}>{formatCurrency(totalHT)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '8px' }}>
            <span style={{ width: '200px', textAlign: 'right', fontWeight: 'bold' }}>TVA 16% :</span>
            <span style={{ width: '120px', textAlign: 'right', fontSize: '12pt' }}>{formatCurrency(tva)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '8px', borderTop: '1px solid #ddd' }}>
            <span style={{ width: '200px', textAlign: 'right', fontWeight: 'bold', fontSize: '13pt' }}>Total (T.T.C) USD :</span>
            <span style={{ width: '120px', textAlign: 'right', fontWeight: 'bold', fontSize: '14pt', color: '#003366' }}>{formatCurrency(totalTTC)}</span>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div style={{
        position: 'absolute',
        bottom: '15mm',
        left: '15mm',
        right: '15mm',
        borderTop: '1px solid #ddd',
        paddingTop: '15px',
        fontSize: '9pt',
        color: '#666'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          {/* Colonne gauche - Informations entreprise */}
          <div style={{ flex: '1', marginRight: '20px' }}>
            <div style={{ fontWeight: 'bold', color: '#003366', marginBottom: '5px' }}>FacturApp</div>
            <div>RCCM: {entreprise?.rccm || 'CD/GOMA/RCCM/XX-XXXXX'}</div>
            <div>IDNAT: {entreprise?.idnat || 'XXXXXXXXXXXXX'}</div>
            <div style={{ marginTop: '8px' }}>
              <div>Contact : {entreprise?.telephone || '+243 XXX XXX XXX'}</div>
              <div>Email: {entreprise?.email || 'contact@facturapp.com'}</div>
              <div>Web: {entreprise?.website || 'www.facturapp.com'}</div>
            </div>
            <div style={{ marginTop: '8px' }}>
              <div>Adresse : {entreprise?.adresse || 'Kinshasa, RDC'}</div>
            </div>
            <div style={{ marginTop: '8px' }}>
              <div style={{ fontWeight: 'bold', marginBottom: '3px' }}>Coordonnées bancaires :</div>
              <div>{entreprise?.banque1 || 'Equity BCDC - USD'}</div>
              <div>{entreprise?.compte1 || 'Compte : XXXXXXXXXXXX'}</div>
            </div>
            <div style={{ marginTop: '12px', fontSize: '8pt', fontStyle: 'italic' }}>
              Facture générée par FacturApp
            </div>
          </div>

          {/* Colonne droite - Contact spécifique */}
          <div style={{ width: '250px', textAlign: 'right' }}>
            <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>{entreprise?.contact_nom || 'Contact Principal'}</div>
            <div>{entreprise?.contact_titre || 'Responsable Commercial'}</div>
            <div style={{ marginTop: '5px' }}>{entreprise?.contact_tel || '+243 XXX XXX XXX'}</div>
            <div>{entreprise?.contact_email || 'commercial@facturapp.com'}</div>
          </div>
        </div>
      </div>

      {/* Style d'impression */}
      <style>{`
        @media print {
          .invoice-template {
            width: 210mm;
            height: 297mm;
            margin: 0;
            padding: 15mm;
          }
          body {
            margin: 0;
            padding: 0;
          }
        }
      `}</style>
    </div>
  );
};

export default InvoiceTemplate;
