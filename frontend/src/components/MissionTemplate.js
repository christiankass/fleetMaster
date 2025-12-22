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
    <rect x="0" y="10" width="15" height="35" fill="#003366"/>
    <rect x="15" y="10" width="10" height="10" fill="#0066CC"/>
    <rect x="15" y="22.5" width="10" height="10" fill="#0066CC"/>
    <rect x="15" y="35" width="10" height="10" fill="#0066CC"/>
    <rect x="30" y="10" width="8" height="35" fill="#003366" transform="rotate(30 34 27.5)"/>
    <rect x="42" y="10" width="8" height="35" fill="#003366" transform="rotate(-30 46 27.5)"/>
    <rect x="55" y="10" width="15" height="35" fill="#003366"/>
    <path d="M 70 10 Q 85 10 85 27.5 Q 85 45 70 45 Z" fill="#0066CC"/>
    <text x="0" y="58" className="logo-text" fontSize="24">EXD</text>
    <text x="95" y="35" className="logo-subtext">Solution &</text>
    <text x="95" y="47" className="logo-subtext">Services</text>
  </svg>
);

const MissionTemplate = ({ mission, client, entreprise }) => {
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR');
  };

  const getStatutColor = (statut) => {
    switch(statut) {
      case 'terminee': return { bg: '#10b981', text: 'white' };
      case 'en_cours': return { bg: '#3b82f6', text: 'white' };
      case 'planifiee': return { bg: '#f59e0b', text: 'white' };
      default: return { bg: '#6b7280', text: 'white' };
    }
  };

  const statut = getStatutColor(mission?.statut);

  return (
    <div className="mission-template" style={{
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
          <div><EXDLogo /></div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '10pt', color: '#666' }}>Imprimé le : {formatDate(new Date())}</div>
          </div>
        </div>
      </div>

      {/* Titre */}
      <div style={{ textAlign: 'center', margin: '30px 0' }}>
        <h1 style={{ fontSize: '20pt', fontWeight: 'bold', color: '#003366', margin: '0' }}>FICHE MISSION</h1>
      </div>

      {/* Informations Générales */}
      <div style={{ marginBottom: '30px' }}>
        <h2 style={{ fontSize: '14pt', fontWeight: 'bold', color: '#003366', borderBottom: '2px solid #003366', paddingBottom: '5px', marginBottom: '15px' }}>
          📋 Informations Générales
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', backgroundColor: '#f8f9fa', padding: '20px', borderRadius: '8px' }}>
          <div>
            <div style={{ fontSize: '10pt', color: '#666', marginBottom: '5px' }}>Titre de la mission</div>
            <div style={{ fontSize: '12pt', fontWeight: 'bold' }}>{mission?.titre || 'N/A'}</div>
          </div>
          <div>
            <div style={{ fontSize: '10pt', color: '#666', marginBottom: '5px' }}>Statut</div>
            <div>
              <span style={{
                padding: '5px 15px',
                borderRadius: '20px',
                fontSize: '11pt',
                fontWeight: 'bold',
                backgroundColor: statut.bg,
                color: statut.text
              }}>
                {mission?.statut === 'terminee' ? '✅ Terminée' :
                 mission?.statut === 'en_cours' ? '🔄 En cours' :
                 mission?.statut === 'planifiee' ? '📅 Planifiée' : '⏸️ Annulée'}
              </span>
            </div>
          </div>
          <div>
            <div style={{ fontSize: '10pt', color: '#666', marginBottom: '5px' }}>Technicien assigné</div>
            <div style={{ fontSize: '12pt', fontWeight: 'bold', color: '#0066CC' }}>{mission?.technicien_nom || 'Non assigné'}</div>
          </div>
          <div>
            <div style={{ fontSize: '10pt', color: '#666', marginBottom: '5px' }}>Date de création</div>
            <div style={{ fontSize: '12pt', fontWeight: 'bold' }}>{formatDate(mission?.date_creation)}</div>
          </div>
        </div>
      </div>

      {/* Client */}
      {client && (
        <div style={{ marginBottom: '30px' }}>
          <h2 style={{ fontSize: '14pt', fontWeight: 'bold', color: '#003366', borderBottom: '2px solid #003366', paddingBottom: '5px', marginBottom: '15px' }}>
            👤 Client
          </h2>
          <div style={{ backgroundColor: '#f8f9fa', padding: '20px', borderRadius: '8px' }}>
            <div style={{ marginBottom: '10px' }}>
              <span style={{ fontSize: '10pt', color: '#666' }}>Nom : </span>
              <span style={{ fontSize: '12pt', fontWeight: 'bold' }}>{client.nom} {client.postnom} {client.prenom}</span>
            </div>
            <div style={{ marginBottom: '10px' }}>
              <span style={{ fontSize: '10pt', color: '#666' }}>Email : </span>
              <span style={{ fontSize: '11pt', color: '#0066CC' }}>{client.email || 'N/A'}</span>
            </div>
            <div>
              <span style={{ fontSize: '10pt', color: '#666' }}>Téléphone : </span>
              <span style={{ fontSize: '11pt' }}>{client.telephone || 'N/A'}</span>
            </div>
          </div>
        </div>
      )}

      {/* Localisation */}
      <div style={{ marginBottom: '30px' }}>
        <h2 style={{ fontSize: '14pt', fontWeight: 'bold', color: '#003366', borderBottom: '2px solid #003366', paddingBottom: '5px', marginBottom: '15px' }}>
          📍 Localisation
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', backgroundColor: '#f8f9fa', padding: '20px', borderRadius: '8px' }}>
          <div>
            <div style={{ fontSize: '10pt', color: '#666', marginBottom: '5px' }}>Province</div>
            <div style={{ fontSize: '12pt', fontWeight: 'bold' }}>{mission?.province || 'N/A'}</div>
          </div>
          <div>
            <div style={{ fontSize: '10pt', color: '#666', marginBottom: '5px' }}>Pays</div>
            <div style={{ fontSize: '12pt', fontWeight: 'bold' }}>{mission?.pays || 'N/A'}</div>
          </div>
        </div>
      </div>

      {/* Description */}
      {mission?.description && (
        <div style={{ marginBottom: '30px' }}>
          <h2 style={{ fontSize: '14pt', fontWeight: 'bold', color: '#003366', borderBottom: '2px solid #003366', paddingBottom: '5px', marginBottom: '15px' }}>
            📝 Description
          </h2>
          <div style={{ backgroundColor: '#fff8dc', padding: '15px', borderRadius: '8px', border: '1px solid #ffd700' }}>
            <p style={{ margin: '0', fontSize: '11pt', lineHeight: '1.6' }}>{mission.description}</p>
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
            <div style={{ fontSize: '8pt', fontStyle: 'italic' }}>Fiche mission générée par FacturApp</div>
          </div>
        </div>
      </div>

      <style>{`@media print { .mission-template { width: 210mm; min-height: 297mm; margin: 0; padding: 15mm; } body { margin: 0; padding: 0; } }`}</style>
    </div>
  );
};

export default MissionTemplate;