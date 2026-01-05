import React from 'react';

const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

// Logo dynamique - utilise le logo des paramètres ou le logo par défaut
const DynamicLogo = ({ logoUrl, companyName }) => {
  if (logoUrl) {
    return (
      <img 
        src={`${API_URL}${logoUrl}`} 
        alt={companyName || 'Logo'} 
        style={{ maxWidth: '180px', maxHeight: '80px', objectFit: 'contain' }}
      />
    );
  }
  
  // Logo par défaut si aucun logo n'est défini
  return (
    <svg width="180" height="80" viewBox="0 0 180 80" xmlns="http://www.w3.org/2000/svg">
      <text x="0" y="50" style={{ fontFamily: 'Arial Black, Arial, sans-serif', fontSize: '48px', fontWeight: 'bold', fill: '#002654' }}>{companyName?.substring(0, 3) || 'EXD'}</text>
      <text x="0" y="70" style={{ fontFamily: 'Arial, sans-serif', fontSize: '12px', fill: '#888888' }}>Solution & Services</text>
    </svg>
  );
};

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
      padding: '30px 40px',
      margin: '0 auto',
      backgroundColor: 'white',
      fontFamily: 'Arial, Helvetica, sans-serif',
      fontSize: '11pt',
      color: '#000',
      position: 'relative'
    }}>
      {/* En-tête avec logo et destinataire */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '30px' }}>
        {/* Logo gauche */}
        <div>
          <DynamicLogo logoUrl={entreprise?.logo_url} companyName={entreprise?.nom_entreprise} />
        </div>
        
        {/* Destinataire droite */}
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

      {/* Titre facture et date */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{ fontSize: '24pt', fontWeight: 'bold', color: '#002654', marginBottom: '10px' }}>
          FACTURE N° {facture.numero_facture || 'N/A'}
        </div>
        <div style={{ marginBottom: '8px' }}>
          <span style={{ fontWeight: 'bold' }}>Date : </span>
          <span>{formatDate(facture.date_emission)}</span>
        </div>
        <div style={{ marginBottom: '20px' }}>
          <span style={{ fontWeight: 'bold' }}>Concerne : </span>
          <span>{facture.notes || 'Services de maintenance et réparation automobile'}</span>
        </div>
      </div>

      {/* Tableau des articles */}
      <table style={{
        width: '100%',
        borderCollapse: 'collapse',
        marginBottom: '20px',
        border: '1px solid #cccccc'
      }}>
        <thead>
          <tr style={{ backgroundColor: '#e6e6e6' }}>
            <th style={{ 
              padding: '10px 8px', 
              textAlign: 'center', 
              fontWeight: 'bold', 
              width: '40px',
              borderRight: '1px solid #cccccc',
              borderBottom: '1px solid #cccccc',
              fontSize: '10pt'
            }}>#</th>
            <th style={{ 
              padding: '10px 8px', 
              textAlign: 'left', 
              fontWeight: 'bold', 
              width: '100px',
              borderRight: '1px solid #cccccc',
              borderBottom: '1px solid #cccccc',
              fontSize: '10pt'
            }}>REF/SKU</th>
            <th style={{ 
              padding: '10px 8px', 
              textAlign: 'left', 
              fontWeight: 'bold',
              borderRight: '1px solid #cccccc',
              borderBottom: '1px solid #cccccc',
              fontSize: '10pt'
            }}>Description</th>
            <th style={{ 
              padding: '10px 8px', 
              textAlign: 'center', 
              fontWeight: 'bold', 
              width: '80px',
              borderRight: '1px solid #cccccc',
              borderBottom: '1px solid #cccccc',
              fontSize: '10pt'
            }}>Quantité</th>
            <th style={{ 
              padding: '10px 8px', 
              textAlign: 'right', 
              fontWeight: 'bold', 
              width: '120px',
              borderRight: '1px solid #cccccc',
              borderBottom: '1px solid #cccccc',
              fontSize: '10pt'
            }}>Prix unitaire USD</th>
            <th style={{ 
              padding: '10px 8px', 
              textAlign: 'right', 
              fontWeight: 'bold', 
              width: '120px',
              borderBottom: '1px solid #cccccc',
              fontSize: '10pt'
            }}>Prix total USD</th>
          </tr>
        </thead>
        <tbody>
          {facture.lignes && facture.lignes.map((ligne, index) => {
            const service = services?.find(s => s.id === ligne.service_id);
            return (
              <tr key={index} style={{ borderBottom: '1px solid #cccccc' }}>
                <td style={{ padding: '10px 8px', textAlign: 'center', borderRight: '1px solid #cccccc' }}>{index + 1}</td>
                <td style={{ padding: '10px 8px', borderRight: '1px solid #cccccc' }}>{service?.reference || ligne.service_id}</td>
                <td style={{ padding: '10px 8px', borderRight: '1px solid #cccccc' }}>
                  {ligne.description || service?.nom || ''}
                  {ligne.notes && <div style={{ fontSize: '9pt', color: '#666', marginTop: '2px' }}>{ligne.notes}</div>}
                </td>
                <td style={{ padding: '10px 8px', textAlign: 'center', borderRight: '1px solid #cccccc' }}>{ligne.quantite || 1}</td>
                <td style={{ padding: '10px 8px', textAlign: 'right', borderRight: '1px solid #cccccc' }}>{formatCurrency(ligne.prix_unitaire_usd)}</td>
                <td style={{ padding: '10px 8px', textAlign: 'right', fontWeight: 'bold' }}>{formatCurrency(ligne.prix_total_usd)}</td>
              </tr>
            );
          })}</tbody>
      </table>

      {/* Totaux */}
      <div style={{ marginTop: '20px', marginBottom: '40px' }}>
        <div style={{ borderTop: '2px solid #002654', paddingTop: '15px' }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '10px' }}>
            <span style={{ width: '200px', textAlign: 'right', fontWeight: 'bold' }}>Total (H.T) USD :</span>
            <span style={{ width: '120px', textAlign: 'right', fontSize: '12pt', marginLeft: '20px' }}>{formatCurrency(totalHT)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '10px' }}>
            <span style={{ width: '200px', textAlign: 'right', fontWeight: 'bold' }}>TVA 16% :</span>
            <span style={{ width: '120px', textAlign: 'right', fontSize: '12pt', marginLeft: '20px' }}>{formatCurrency(tva)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '10px', borderTop: '1px solid #cccccc' }}>
            <span style={{ width: '200px', textAlign: 'right', fontWeight: 'bold', fontSize: '13pt', color: '#002654' }}>Total (T.T.C) USD :</span>
            <span style={{ width: '120px', textAlign: 'right', fontWeight: 'bold', fontSize: '14pt', color: '#002654', marginLeft: '20px' }}>{formatCurrency(totalTTC)}</span>
          </div>
        </div>
      </div>

      {/* Footer - EXACT comme PDF */}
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
          {/* Colonne gauche */}
          <div style={{ flex: '1', marginRight: '30px' }}>
            <div style={{ fontWeight: 'bold', color: '#002654', marginBottom: '8px', fontSize: '10pt' }}>EXD Services</div>
            
            <div style={{ marginBottom: '5px' }}>
              <span style={{ fontWeight: 'bold' }}>Contact : </span>
              <span>{entreprise?.telephone || '+243 815 124 245'} / +243 824 104 000</span>
            </div>
            
            <div style={{ marginBottom: '5px' }}>
              <span style={{ fontWeight: 'bold' }}>Email : </span>
              <span>{entreprise?.email || 'sales@exadgroup.org'}</span>
              <span style={{ margin: '0 5px' }}>•</span>
              <span style={{ fontWeight: 'bold' }}>Web : </span>
              <span>{entreprise?.website || 'www.exadgroup.org'}</span>
            </div>
            
            <div style={{ marginBottom: '10px' }}>
              <span style={{ fontWeight: 'bold' }}>Siège Social : </span>
              <span>{entreprise?.adresse || '7ème Avenue, Immeuble Kasaï N°36, Kinshasa - République Démocratique du Congo'}</span>
            </div>
            
            <div style={{ marginBottom: '5px' }}>
              <span style={{ fontWeight: 'bold' }}>SWIFT/BIC : </span>
              <span>EXADCD33</span>
              <span style={{ margin: '0 5px' }}>•</span>
              <span style={{ fontWeight: 'bold' }}>IBAN : </span>
              <span>CD 02 0001000010175120001 - USD</span>
            </div>
            
            <div style={{ marginBottom: '5px' }}>
              <span style={{ fontWeight: 'bold' }}>Compte : </span>
              <span>020001000010175120001 - USD</span>
            </div>
            
            <div style={{ marginBottom: '5px' }}>
              <span style={{ fontWeight: 'bold' }}>RCCM : </span>
              <span>{entreprise?.rccm || 'CD/KIN/RCCM/2007-B-21563'}</span>
              <span style={{ margin: '0 5px' }}>•</span>
              <span style={{ fontWeight: 'bold' }}>IDNAT : </span>
              <span>{entreprise?.idnat || 'A1622735F'}</span>
            </div>
            
            <div style={{ marginBottom: '10px' }}>
              <span style={{ fontWeight: 'bold' }}>Ecobank : </span>
              <span>/000260000103009450130 - USD • EXAD sarl</span>
            </div>
            
            <div style={{ fontSize: '8pt', fontStyle: 'italic', color: '#666' }}>
              Facture générée par FleetMaster
            </div>
          </div>

          {/* Colonne droite - Contact */}
          <div style={{ width: '250px', textAlign: 'right' }}>
            <div style={{ fontWeight: 'bold', marginBottom: '5px', color: '#002654' }}>
              {entreprise?.contact_nom || 'ISRAEL KANDA'}
            </div>
            <div style={{ fontSize: '9pt', marginBottom: '3px' }}>
              {entreprise?.contact_titre || 'Technical Support Team Leader'}
            </div>
            <div style={{ fontSize: '9pt', marginBottom: '3px' }}>
              Fleet Management
            </div>
            <div style={{ marginTop: '8px', fontSize: '10pt' }}>
              <div style={{ marginBottom: '3px' }}>{entreprise?.contact_tel || '+243 971 661 715'}</div>
              <div>{entreprise?.contact_email || 'israelkanda@exadgroup.org'}</div>
            </div>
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
            padding: 30px 40px;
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
