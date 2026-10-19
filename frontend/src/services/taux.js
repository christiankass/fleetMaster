// Taux de change USD -> FC. Le taux réel se configure dans Paramètres > Taux de change.
export const TAUX_PAR_DEFAUT = 2800;

// Une facture garde le taux du jour de sa création : son reste en FC se calcule avec ce taux-là
export const tauxDeLaFacture = (facture, tauxActuel) => {
  const usd = Number(facture?.total_ttc_usd) || 0;
  const fc = Number(facture?.total_ttc_fc) || 0;
  if (usd > 0 && fc > 0) return fc / usd;
  return tauxActuel || TAUX_PAR_DEFAUT;
};
