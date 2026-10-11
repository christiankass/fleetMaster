// Message à afficher pour une erreur d'API : celui du serveur s'il existe, sinon le message par défaut
export const messageErreur = (error, parDefaut) => {
  const detail = error?.response?.data?.detail;
  if (typeof detail === 'string' && detail.trim()) return detail;
  if (Array.isArray(detail) && detail.length) {
    return detail.map(d => (typeof d === 'object' && d?.msg) ? d.msg : String(d)).join(', ');
  }
  return parDefaut;
};
