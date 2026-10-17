// Sur téléphone, les tableaux « tableau-fiches » s'affichent en fiches (voir index.css) :
// chaque cellule reçoit le titre de sa colonne pour rester lisible sans l'en-tête.
const etiqueter = (table) => {
  const titres = Array.from(table.querySelectorAll('thead th')).map((th) => th.textContent.trim());
  if (!titres.length) return;
  table.querySelectorAll('tbody tr').forEach((tr) => {
    Array.from(tr.children).forEach((td, i) => {
      if (td.colSpan > 1) td.setAttribute('data-plein', '');
      else if (titres[i] && td.getAttribute('data-label') !== titres[i]) td.setAttribute('data-label', titres[i]);
    });
  });
};

export const initialiserTableauxMobiles = () => {
  const tout = () => document.querySelectorAll('table.tableau-fiches').forEach(etiqueter);
  let enAttente = false;
  new MutationObserver(() => {
    if (enAttente) return;
    enAttente = true;
    requestAnimationFrame(() => { enAttente = false; tout(); });
  }).observe(document.body, { childList: true, subtree: true });
  tout();
};
