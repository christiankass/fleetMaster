// Sur iPhone, le clavier fait défiler toute la page ; une fois fermé, Safari ne la remet pas
// toujours en place et la barre du bas reste au milieu de l'écran. Seul le contenu (main) défile
// dans l'application : on ramène donc la page en haut dès qu'aucun champ n'est plus actif.
const estUnChamp = (el) => el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);

export const initialiserEcranMobile = () => {
  document.addEventListener('focusout', () => {
    setTimeout(() => {
      if (!estUnChamp(document.activeElement) && (window.scrollY || window.pageYOffset)) {
        window.scrollTo(0, 0);
      }
    }, 100);
  });
};
