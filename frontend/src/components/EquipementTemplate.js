import React from 'react';

const API_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

// Logo dynamique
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
  
  return (
    <svg width="180" height="80" viewBox="0 0 180 80" xmlns="http://www.w3.org/2000/svg">
      <text x="0" y="50" style={{ fontFamily: 'Arial Black, Arial, sans-serif', fontSize: '48px', fontWeight: 'bold', fill: '#002654' }}>{companyName?.substring(0, 3) || 'EXD'}</text>
      <text x="0" y="70" style={{ fontFamily: 'Arial, sans-serif', fontSize: '12px', fill: '#888888' }}>Solution & Services</text>
    </svg>
  );
};

const EquipementTemplate = ({ equipement, entreprise }) => {
  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toISOString().split('T')[0];
  };

  const getStatutLabel = (statut) => {
    switch(statut) {
      case 'actif': return 'Actif';
      case 'inactif': return 'Inactif';
      case 'en_maintenance': return 'En maintenance';
      case 'hors_service': return 'Hors service';
      default: return statut || 'N/A';
    }
  };

  return (
    <div className="equipement-template" style={{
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
        <div><DynamicLogo logoUrl={entreprise?.logo_url} companyName={entreprise?.nom_entreprise} /></div>
        <div style={{ textAlign: 'right', maxWidth: '400px' }}>
          <div style={{ fontWeight: 'bold', fontSize: '12pt', marginBottom: '5px', color: '#002654' }}>
            Fiche Équipement
          </div>
          <div style={{ fontSize: '10pt', color: '#333', lineHeight: '1.4' }}>
            Date d'impression : {formatDate(new Date())}
          </div>
        </div>
      </div>

      {/* Titre - EXACT comme facture */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{ fontSize: '24pt', fontWeight: 'bold', color: '#002654', marginBottom: '10px' }}>
          FICHE ÉQUIPEMENT
        </div>
        <div style={{ marginBottom: '8px' }}>
          <span style={{ fontWeight: 'bold' }}>Nom : </span>
          <span>{equipement?.nom || 'N/A'}</span>
        </div>
        <div style={{ marginBottom: '8px' }}>
          <span style={{ fontWeight: 'bold' }}>Numéro de série : </span>
          <span>{equipement?.numero_serie || 'N/A'}</span>
        </div>
        <div style={{ marginBottom: '20px' }}>
          <span style={{ fontWeight: 'bold' }}>Statut : </span>
          <span>{getStatutLabel(equipement?.statut)}</span>
        </div>
      </div>

      {/* Tableau des détails de l'équipement */}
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
            <td style={{ padding: '10px 8px', borderRight: '1px solid #cccccc', fontWeight: 'bold' }}>Type</td>
            <td style={{ padding: '10px 8px' }}>{equipement?.type || 'N/A'}</td>
          </tr>
          <tr style={{ borderBottom: '1px solid #cccccc' }}>
            <td style={{ padding: '10px 8px', borderRight: '1px solid #cccccc', fontWeight: 'bold' }}>Marque</td>
            <td style={{ padding: '10px 8px' }}>{equipement?.marque || 'N/A'}</td>
          </tr>
          <tr style={{ borderBottom: '1px solid #cccccc' }}>
            <td style={{ padding: '10px 8px', borderRight: '1px solid #cccccc', fontWeight: 'bold' }}>Modèle</td>
            <td style={{ padding: '10px 8px' }}>{equipement?.modele || 'N/A'}</td>
          </tr>
          <tr style={{ borderBottom: '1px solid #cccccc' }}>
            <td style={{ padding: '10px 8px', borderRight: '1px solid #cccccc', fontWeight: 'bold' }}>Emplacement</td>
            <td style={{ padding: '10px 8px' }}>{equipement?.emplacement || 'N/A'}</td>
          </tr>
          <tr style={{ borderBottom: '1px solid #cccccc' }}>
            <td style={{ padding: '10px 8px', borderRight: '1px solid #cccccc', fontWeight: 'bold' }}>Date d'acquisition</td>
            <td style={{ padding: '10px 8px' }}>{formatDate(equipement?.date_acquisition)}</td>
          </tr>
          <tr style={{ borderBottom: '1px solid #cccccc' }}>
            <td style={{ padding: '10px 8px', borderRight: '1px solid #cccccc', fontWeight: 'bold' }}>Dernière maintenance</td>
            <td style={{ padding: '10px 8px' }}>{formatDate(equipement?.derniere_maintenance)}</td>
          </tr>
          <tr style={{ borderBottom: '1px solid #cccccc' }}>
            <td style={{ padding: '10px 8px', borderRight: '1px solid #cccccc', fontWeight: 'bold' }}>Prochaine maintenance</td>
            <td style={{ padding: '10px 8px' }}>{formatDate(equipement?.prochaine_maintenance)}</td>
          </tr>
          <tr style={{ borderBottom: '1px solid #cccccc' }}>
            <td style={{ padding: '10px 8px', borderRight: '1px solid #cccccc', fontWeight: 'bold' }}>Valeur (USD)</td>
            <td style={{ padding: '10px 8px' }}>${equipement?.valeur || 0}</td>
          </tr>
        </tbody>
      </table>

      {/* Description */}
      {equipement?.description && (
        <div style={{ marginTop: '20px', marginBottom: '40px' }}>
          <div style={{ fontSize: '14pt', fontWeight: 'bold', color: '#002654', marginBottom: '10px' }}>Description</div>
          <div style={{ padding: '10px', border: '1px solid #cccccc', borderRadius: '4px', backgroundColor: '#f9f9f9' }}>
            {equipement.description}
          </div>
        </div>
      )}

      {/* Notes */}
      {equipement?.notes && (
        <div style={{ marginTop: '20px', marginBottom: '40px' }}>
          <div style={{ fontSize: '14pt', fontWeight: 'bold', color: '#002654', marginBottom: '10px' }}>Notes</div>
          <div style={{ padding: '10px', border: '1px solid #cccccc', borderRadius: '4px', backgroundColor: '#f9f9f9' }}>
            {equipement.notes}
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
          <div style={{ flex: '1', marginRight: '30px' }}>
            <div style={{ fontWeight: 'bold', color: '#002654', marginBottom: '8px', fontSize: '10pt' }}>EXD Services</div>
            <div style={{ marginBottom: '5px' }}><span style={{ fontWeight: 'bold' }}>Contact : </span><span>+243 815 124 245 / +243 824 104 000</span></div>
            <div style={{ marginBottom: '5px' }}><span style={{ fontWeight: 'bold' }}>Email : </span><span>sales@exadgroup.org</span><span style={{ margin: '0 5px' }}>•</span><span style={{ fontWeight: 'bold' }}>Web : </span><span>www.exadgroup.org</span></div>
            <div style={{ marginBottom: '10px' }}><span style={{ fontWeight: 'bold' }}>Siège Social : </span><span>7ème Avenue, Immeuble Kasaï N°36, Kinshasa - République Démocratique du Congo</span></div>
            <div style={{ marginBottom: '5px' }}><span style={{ fontWeight: 'bold' }}>SWIFT/BIC : </span><span>EXADCD33</span><span style={{ margin: '0 5px' }}>•</span><span style={{ fontWeight: 'bold' }}>IBAN : </span><span>CD 02 0001000010175120001 - USD</span></div>
            <div style={{ marginBottom: '5px' }}><span style={{ fontWeight: 'bold' }}>Compte : </span><span>020001000010175120001 - USD</span></div>
            <div style={{ marginBottom: '5px' }}><span style={{ fontWeight: 'bold' }}>RCCM : </span><span>CD/KIN/RCCM/2007-B-21563</span><span style={{ margin: '0 5px' }}>•</span><span style={{ fontWeight: 'bold' }}>IDNAT : </span><span>A1622735F</span></div>
            <div style={{ marginBottom: '10px' }}><span style={{ fontWeight: 'bold' }}>Ecobank : </span><span>/000260000103009450130 - USD • EXAD sarl</span></div>
            <div style={{ fontSize: '8pt', fontStyle: 'italic', color: '#666' }}>Fiche équipement générée par FleetMaster</div>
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

      <style>{`@media print { .equipement-template { width: 210mm; height: 297mm; margin: 0; padding: 30px 40px; } body { margin: 0; padding: 0; } }`}</style>
    </div>
  );
};

export default EquipementTemplate;
