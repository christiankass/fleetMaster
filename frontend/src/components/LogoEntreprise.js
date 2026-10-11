import React from 'react';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';

export const LOGO_PAR_DEFAUT = '/logo_exd.png';

// Logo des documents imprimés : celui des paramètres d'entreprise, sinon le logo EXD
const LogoEntreprise = ({ logoUrl, companyName }) => (
  <img
    src={logoUrl ? `${API_URL}${logoUrl}` : LOGO_PAR_DEFAUT}
    alt={companyName || 'EXD Solution & Services'}
    style={{ maxWidth: '180px', maxHeight: '80px', objectFit: 'contain' }}
    onError={(e) => {
      if (!e.currentTarget.src.endsWith(LOGO_PAR_DEFAUT)) e.currentTarget.src = LOGO_PAR_DEFAUT;
    }}
  />
);

export default LogoEntreprise;
