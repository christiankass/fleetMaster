import React, { useLayoutEffect, useRef, useState } from 'react';

// Largeur d'une page A4 (210 mm) en pixels CSS
const LARGEUR_A4 = 794;

/**
 * Affiche une page A4 (facture, fiche client…) réduite à la largeur de l'écran,
 * comme un aperçu PDF : sur téléphone, rien n'est coupé et il n'y a pas de défilement horizontal.
 * À l'impression, la page reprend sa taille réelle, collée au coin de la feuille A4 (sans marges du navigateur),
 * et la fenêtre qui l'entoure cesse d'être fixe pour qu'un long document continue sur les pages suivantes.
 */
const ApercuA4 = ({ children }) => {
 const cadre = useRef(null);
 const page = useRef(null);
 const [echelle, setEchelle] = useState(1);
 const [hauteur, setHauteur] = useState(null);

 useLayoutEffect(() => {
 const mesurer = () => {
 if (!cadre.current || !page.current) return;
 const e = Math.min(1, cadre.current.clientWidth / LARGEUR_A4);
 setEchelle(e);
 setHauteur(page.current.offsetHeight * e);
 };
 mesurer();
 const observateur = new ResizeObserver(mesurer);
 observateur.observe(cadre.current);
 observateur.observe(page.current);
 return () => observateur.disconnect();
 }, []);

 return (
 <div ref={cadre} className="apercu-a4" style={{ width: '100%', overflow: 'hidden', height: echelle < 1 && hauteur ? hauteur : undefined }}>
 <div
 ref={page}
 className="apercu-a4-page"
 style={echelle < 1 ? { width: LARGEUR_A4, transform: `scale(${echelle})`, transformOrigin: 'top left' } : undefined}
 >
 {children}
 </div>
 <style>{`@page { size: A4; margin: 0; } @media print { .apercu-a4 { height: auto !important; overflow: visible !important; } .apercu-a4-page { transform: none !important; width: auto !important; } .apercu-a4-page > * { position: absolute !important; left: 0 !important; top: 0 !important; margin: 0 !important; } .fixed:has(.apercu-a4) { position: absolute !important; inset: 0 auto auto 0 !important; display: block !important; padding: 0 !important; background: none !important; } .overflow-y-auto:has(.apercu-a4) { max-height: none !important; overflow: visible !important; } }`}</style>
 </div>
 );
};

export default ApercuA4;
