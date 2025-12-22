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
      padding: '15mm',
      margin: '0 auto',
      backgroundColor: 'white',
      fontFamily: 'Arial, Helvetica, sans-serif',
      fontSize: '11pt',
      color: '#000',
      position: 'relative'
    }}>
      {/* En-tête */}
      <div style={{ marginBottom: '30px', borderBottom: '2px solid #003366', paddingBottom: '15px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          {/* Logo */}
          <div>
            <EXDLogo />
          </div>
          
          {/* Date d'impression */}
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '10pt', color: '#666' }}>
              Imprimé le : {formatDate(new Date())}
            </div>
          </div>
        </div>
      </div>

      {/* Titre */}
      <div style={{ textAlign: 'center', margin: '30px 0' }}>
        <h1 style={{ fontSize: '20pt', fontWeight: 'bold', color: '#003366', margin: '0' }}>
          FICHE CLIENT
        </h1>
      </div>

      {/* Section Informations Personnelles */}
      <div style={{ marginBottom: '30px' }}>
        <h2 style={{ fontSize: '14pt', fontWeight: 'bold', color: '#003366', borderBottom: '2px solid #003366', paddingBottom: '5px', marginBottom: '15px' }}>
          📋 Informations Personnelles
        </h2>
        
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', backgroundColor: '#f8f9fa', padding: '20px', borderRadius: '8px' }}>
          <div>
            <div style={{ fontSize: '10pt', color: '#666', marginBottom: '5px' }}>Nom complet</div>
            <div style={{ fontSize: '12pt', fontWeight: 'bold' }}>
              {client?.nom || ''} {client?.postnom || ''} {client?.prenom || ''}
            </div>
          </div>
          
          <div>
            <div style={{ fontSize: '10pt', color: '#666', marginBottom: '5px' }}>Email</div>
            <div style={{ fontSize: '12pt', fontWeight: 'bold', color: '#0066CC' }}>
              {client?.email || 'N/A'}
            </div>
          </div>
          
          <div>
            <div style={{ fontSize: '10pt', color: '#666', marginBottom: '5px' }}>Téléphone</div>
            <div style={{ fontSize: '12pt', fontWeight: 'bold' }}>
              {client?.telephone || 'N/A'}
            </div>
          </div>
          
          <div>
            <div style={{ fontSize: '10pt', color: '#666', marginBottom: '5px' }}>Date d'inscription</div>
            <div style={{ fontSize: '12pt', fontWeight: 'bold' }}>
              {formatDate(client?.date_creation)}
            </div>
          </div>
        </div>
      </div>

      {/* Section Adresse */}
      <div style={{ marginBottom: '30px' }}>
        <h2 style={{ fontSize: '14pt', fontWeight: 'bold', color: '#003366', borderBottom: '2px solid #003366', paddingBottom: '5px', marginBottom: '15px' }}>
          📍 Adresse
        </h2>
        
        <div style={{ backgroundColor: '#f8f9fa', padding: '20px', borderRadius: '8px' }}>
          <div style={{ marginBottom: '10px' }}>
            <span style={{ fontSize: '10pt', color: '#666' }}>Rue : </span>
            <span style={{ fontSize: '12pt', fontWeight: 'bold' }}>{client?.adresse || 'N/A'}</span>
          </div>
          <div style={{ marginBottom: '10px' }}>
            <span style={{ fontSize: '10pt', color: '#666' }}>Ville : </span>
            <span style={{ fontSize: '12pt', fontWeight: 'bold' }}>{client?.ville || 'N/A'}</span>
          </div>
          <div style={{ marginBottom: '10px' }}>
            <span style={{ fontSize: '10pt', color: '#666' }}>Code postal : </span>
            <span style={{ fontSize: '12pt', fontWeight: 'bold' }}>{client?.code_postal || 'N/A'}</span>
          </div>
          <div>
            <span style={{ fontSize: '10pt', color: '#666' }}>Pays : </span>
            <span style={{ fontSize: '12pt', fontWeight: 'bold' }}>{client?.pays || 'N/A'}</span>
          </div>
        </div>
      </div>

      {/* Section Véhicules */}
      {client?.vehicules && client.vehicules.length > 0 && (
        <div style={{ marginBottom: '30px' }}>
          <h2 style={{ fontSize: '14pt', fontWeight: 'bold', color: '#003366', borderBottom: '2px solid #003366', paddingBottom: '5px', marginBottom: '15px' }}>
            🚗 Véhicules ({client.vehicules.length})
          </h2>
          
          <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: '#f8f9fa' }}>
            <thead>
              <tr style={{ backgroundColor: '#003366', color: 'white' }}>
                <th style={{ padding: '10px', textAlign: 'left', fontSize: '10pt' }}>#</th>
                <th style={{ padding: '10px', textAlign: 'left', fontSize: '10pt' }}>Marque</th>
                <th style={{ padding: '10px', textAlign: 'left', fontSize: '10pt' }}>Modèle</th>
                <th style={{ padding: '10px', textAlign: 'left', fontSize: '10pt' }}>Plaque</th>
                <th style={{ padding: '10px', textAlign: 'left', fontSize: '10pt' }}>Châssis</th>
                <th style={{ padding: '10px', textAlign: 'left', fontSize: '10pt' }}>Formule</th>
              </tr>
            </thead>
            <tbody>
              {client.vehicules.map((vehicule, index) => (
                <tr key={index} style={{ borderBottom: '1px solid #ddd' }}>
                  <td style={{ padding: '10px', fontSize: '11pt' }}>{index + 1}</td>
                  <td style={{ padding: '10px', fontSize: '11pt', fontWeight: 'bold' }}>{vehicule.marque || 'N/A'}</td>
                  <td style={{ padding: '10px', fontSize: '11pt' }}>{vehicule.modele || 'N/A'}</td>
                  <td style={{ padding: '10px', fontSize: '11pt', color: '#0066CC', fontWeight: 'bold' }}>{vehicule.plaque || 'N/A'}</td>
                  <td style={{ padding: '10px', fontSize: '9pt', color: '#666' }}>{vehicule.numero_chassis || 'N/A'}</td>
                  <td style={{ padding: '10px' }}>
                    <span style={{
                      padding: '3px 8px',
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
        <div style={{ marginBottom: '30px' }}>
          <h2 style={{ fontSize: '14pt', fontWeight: 'bold', color: '#003366', borderBottom: '2px solid #003366', paddingBottom: '5px', marginBottom: '15px' }}>
            📝 Notes
          </h2>
          <div style={{ backgroundColor: '#fff8dc', padding: '15px', borderRadius: '8px', border: '1px solid #ffd700' }}>
            <p style={{ margin: '0', fontSize: '11pt', lineHeight: '1.6' }}>{client.notes}</p>
          </div>
        </div>
      )}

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
          <div>
            <div style={{ fontWeight: 'bold', color: '#003366', marginBottom: '5px' }}>FacturApp</div>
            <div>Contact : {entreprise?.telephone || '+243 XXX XXX XXX'}</div>
            <div>Email: {entreprise?.email || 'contact@facturapp.com'}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '8pt', fontStyle: 'italic' }}>Document confidentiel</div>
            <div style={{ fontSize: '8pt', fontStyle: 'italic' }}>Fiche client générée par FacturApp</div>
          </div>
        </div>
      </div>

      {/* Style d'impression */}
      <style>{`
        @media print {
          .client-template {
            width: 210mm;
            min-height: 297mm;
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

export default ClientTemplate;
