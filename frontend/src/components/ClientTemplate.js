import React from 'react';

// Logo EXD - EXACT comme facture
const EXDLogo = () => (
  <svg width="180" height="80" viewBox="0 0 180 80" xmlns="http://www.w3.org/2000/svg">
    <text x="0" y="50" style={{ fontFamily: 'Arial Black, Arial, sans-serif', fontSize: '48px', fontWeight: 'bold', fill: '#002654' }}>EXD</text>
    <text x="0" y="70" style={{ fontFamily: 'Arial, sans-serif', fontSize: '12px', fill: '#888888' }}>Solution & Services</text>
  </svg>
);

const ClientTemplate = ({ client, entreprise }) => {
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR');
  };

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
      position: 'relative'
    }}>
      {/* En-tête avec logo et date */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '30px' }}>
        <div><EXDLogo /></div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '10pt', color: '#666' }}>Imprimé le : {formatDate(new Date())}</div>
        </div>
      </div>

      {/* Titre */}
      <div style={{ textAlign: 'center', margin: '30px 0' }}>
        <h1 style={{ fontSize: '24pt', fontWeight: 'bold', color: '#002654', margin: '0' }}>FICHE CLIENT</h1>
      </div>

      {/* Section Informations Personnelles */}
      <div style={{ marginBottom: '25px' }}>
        <h2 style={{ fontSize: '14pt', fontWeight: 'bold', color: '#002654', borderBottom: '2px solid #002654', paddingBottom: '5px', marginBottom: '15px' }}>
          📋 Informations Personnelles
        </h2>
        
        <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid #cccccc' }}>
          <tbody>
            <tr style={{ borderBottom: '1px solid #cccccc' }}>
              <td style={{ padding: '12px', backgroundColor: '#e6e6e6', fontWeight: 'bold', width: '180px', borderRight: '1px solid #cccccc' }}>Nom complet</td>
              <td style={{ padding: '12px', fontSize: '12pt', fontWeight: 'bold' }}>
                {client?.nom || ''} {client?.postnom || ''} {client?.prenom || ''}
              </td>
            </tr>
            <tr style={{ borderBottom: '1px solid #cccccc' }}>
              <td style={{ padding: '12px', backgroundColor: '#e6e6e6', fontWeight: 'bold', borderRight: '1px solid #cccccc' }}>Email</td>
              <td style={{ padding: '12px', fontSize: '12pt', color: '#002654' }}>{client?.email || 'N/A'}</td>
            </tr>
            <tr style={{ borderBottom: '1px solid #cccccc' }}>
              <td style={{ padding: '12px', backgroundColor: '#e6e6e6', fontWeight: 'bold', borderRight: '1px solid #cccccc' }}>Téléphone</td>
              <td style={{ padding: '12px', fontSize: '12pt' }}>{client?.telephone || 'N/A'}</td>
            </tr>
            <tr>
              <td style={{ padding: '12px', backgroundColor: '#e6e6e6', fontWeight: 'bold', borderRight: '1px solid #cccccc' }}>Date d'inscription</td>
              <td style={{ padding: '12px', fontSize: '12pt' }}>{formatDate(client?.date_creation)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section Adresse */}
      <div style={{ marginBottom: '25px' }}>
        <h2 style={{ fontSize: '14pt', fontWeight: 'bold', color: '#002654', borderBottom: '2px solid #002654', paddingBottom: '5px', marginBottom: '15px' }}>
          📍 Adresse
        </h2>
        
        <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid #cccccc' }}>
          <tbody>
            <tr style={{ borderBottom: '1px solid #cccccc' }}>
              <td style={{ padding: '12px', backgroundColor: '#e6e6e6', fontWeight: 'bold', width: '180px', borderRight: '1px solid #cccccc' }}>Rue</td>
              <td style={{ padding: '12px' }}>{client?.adresse || 'N/A'}</td>
            </tr>
            <tr style={{ borderBottom: '1px solid #cccccc' }}>
              <td style={{ padding: '12px', backgroundColor: '#e6e6e6', fontWeight: 'bold', borderRight: '1px solid #cccccc' }}>Ville</td>
              <td style={{ padding: '12px' }}>{client?.ville || 'N/A'}</td>
            </tr>
            <tr style={{ borderBottom: '1px solid #cccccc' }}>
              <td style={{ padding: '12px', backgroundColor: '#e6e6e6', fontWeight: 'bold', borderRight: '1px solid #cccccc' }}>Code postal</td>
              <td style={{ padding: '12px' }}>{client?.code_postal || 'N/A'}</td>
            </tr>
            <tr>
              <td style={{ padding: '12px', backgroundColor: '#e6e6e6', fontWeight: 'bold', borderRight: '1px solid #cccccc' }}>Pays</td>
              <td style={{ padding: '12px' }}>{client?.pays || 'N/A'}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section Véhicules */}
      {client?.vehicules && client.vehicules.length > 0 && (
        <div style={{ marginBottom: '25px' }}>
          <h2 style={{ fontSize: '14pt', fontWeight: 'bold', color: '#002654', borderBottom: '2px solid #002654', paddingBottom: '5px', marginBottom: '15px' }}>
            🚗 Véhicules ({client.vehicules.length})
          </h2>
          
          <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid #cccccc' }}>
            <thead>
              <tr style={{ backgroundColor: '#e6e6e6' }}>
                <th style={{ padding: '10px', textAlign: 'center', fontSize: '10pt', borderRight: '1px solid #cccccc', borderBottom: '1px solid #cccccc' }}>#</th>
                <th style={{ padding: '10px', textAlign: 'left', fontSize: '10pt', borderRight: '1px solid #cccccc', borderBottom: '1px solid #cccccc' }}>Marque</th>
                <th style={{ padding: '10px', textAlign: 'left', fontSize: '10pt', borderRight: '1px solid #cccccc', borderBottom: '1px solid #cccccc' }}>Modèle</th>
                <th style={{ padding: '10px', textAlign: 'left', fontSize: '10pt', borderRight: '1px solid #cccccc', borderBottom: '1px solid #cccccc' }}>Plaque</th>
                <th style={{ padding: '10px', textAlign: 'left', fontSize: '10pt', borderRight: '1px solid #cccccc', borderBottom: '1px solid #cccccc' }}>Châssis</th>
                <th style={{ padding: '10px', textAlign: 'center', fontSize: '10pt', borderBottom: '1px solid #cccccc' }}>Formule</th>
              </tr>
            </thead>
            <tbody>
              {client.vehicules.map((vehicule, index) => (
                <tr key={index} style={{ borderBottom: '1px solid #cccccc' }}>
                  <td style={{ padding: '10px', textAlign: 'center', borderRight: '1px solid #cccccc' }}>{index + 1}</td>
                  <td style={{ padding: '10px', fontWeight: 'bold', borderRight: '1px solid #cccccc' }}>{vehicule.marque || 'N/A'}</td>
                  <td style={{ padding: '10px', borderRight: '1px solid #cccccc' }}>{vehicule.modele || 'N/A'}</td>
                  <td style={{ padding: '10px', color: '#002654', fontWeight: 'bold', borderRight: '1px solid #cccccc' }}>{vehicule.plaque || 'N/A'}</td>
                  <td style={{ padding: '10px', fontSize: '9pt', color: '#666', borderRight: '1px solid #cccccc' }}>{vehicule.numero_chassis || 'N/A'}</td>
                  <td style={{ padding: '10px', textAlign: 'center' }}>
                    <span style={{
                      padding: '4px 12px',
                      borderRadius: '12px',
                      fontSize: '9pt',
                      fontWeight: 'bold',
                      backgroundColor: vehicule.formule === 'Premium' ? '#10b981' : vehicule.formule === 'Standard' ? '#3b82f6' : '#f59e0b',
                      color: 'white'
                    }}>
                      {vehicule.formule || 'Basic'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Section Notes */}
      {client?.notes && (
        <div style={{ marginBottom: '25px' }}>
          <h2 style={{ fontSize: '14pt', fontWeight: 'bold', color: '#002654', borderBottom: '2px solid #002654', paddingBottom: '5px', marginBottom: '15px' }}>
            📝 Notes
          </h2>
          <div style={{ border: '1px solid #cccccc', padding: '15px', borderRadius: '4px', backgroundColor: '#fffbea' }}>
            <p style={{ margin: '0', fontSize: '11pt', lineHeight: '1.6' }}>{client.notes}</p>
          </div>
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
          {/* Colonne gauche */}
          <div style={{ flex: '1', marginRight: '30px' }}>
            <div style={{ fontWeight: 'bold', color: '#002654', marginBottom: '8px', fontSize: '10pt' }}>EXD Services</div>
            
            <div style={{ marginBottom: '5px' }}>
              <span style={{ fontWeight: 'bold' }}>Contact : </span>
              <span>+243 815 124 245 / +243 824 104 000</span>
            </div>
            
            <div style={{ marginBottom: '5px' }}>
              <span style={{ fontWeight: 'bold' }}>Email : </span>
              <span>sales@exadgroup.org</span>
              <span style={{ margin: '0 5px' }}>•</span>
              <span style={{ fontWeight: 'bold' }}>Web : </span>
              <span>www.exadgroup.org</span>
            </div>
            
            <div style={{ marginBottom: '10px' }}>
              <span style={{ fontWeight: 'bold' }}>Siège Social : </span>
              <span>7ème Avenue, Immeuble Kasaï N°36, Kinshasa - République Démocratique du Congo</span>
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
              <span>CD/KIN/RCCM/2007-B-21563</span>
              <span style={{ margin: '0 5px' }}>•</span>
              <span style={{ fontWeight: 'bold' }}>IDNAT : </span>
              <span>A1622735F</span>
            </div>
            
            <div style={{ marginBottom: '10px' }}>
              <span style={{ fontWeight: 'bold' }}>Ecobank : </span>
              <span>/000260000103009450130 - USD • EXAD sarl</span>
            </div>
            
            <div style={{ fontSize: '8pt', fontStyle: 'italic', color: '#666' }}>
              Fiche client générée par FacturApp
            </div>
          </div>

          {/* Colonne droite - Contact */}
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
