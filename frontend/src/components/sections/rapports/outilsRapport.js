import React from 'react';
import { Printer, FileDown } from 'lucide-react';
import { useApp } from '../../../contexts/AppContext';
import { LOGO_PAR_DEFAUT } from '../../LogoEntreprise';

const API_URL = process.env.REACT_APP_BACKEND_URL || '';
// Adresse absolue : la fenêtre d'impression est une page vierge
const adresseAbsolue = (chemin) => new URL(chemin, window.location.href).href;

export const liste = (valeur) => (Array.isArray(valeur) ? valeur : []);

export const dateFr = (valeur) => (valeur ? new Date(valeur).toLocaleDateString('fr-FR') : '—');
export const usd = (n) => `$${(Number(n) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const fc = (n) => `${Math.round(Number(n) || 0).toLocaleString('fr-FR')} FC`;

const echapperHtml = (texte) => String(texte ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Valeur texte d'une cellule (pour l'impression et l'export)
const texteCellule = (colonne, ligne) => {
  const v = colonne.texte ? colonne.texte(ligne) : colonne.valeur(ligne);
  return v === null || v === undefined ? '' : String(v);
};

export const exporterCsv = (nomFichier, colonnes, lignes) => {
  const cellule = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const contenu = [
    colonnes.map(c => cellule(c.titre)).join(';'),
    ...lignes.map(l => colonnes.map(c => cellule(texteCellule(c, l))).join(';'))
  ].join('\r\n');
  // BOM pour qu'Excel lise correctement les accents
  const blob = new Blob(['﻿' + contenu], { type: 'text/csv;charset=utf-8' });
  const lien = document.createElement('a');
  lien.href = URL.createObjectURL(blob);
  lien.download = `${nomFichier}.csv`;
  lien.click();
  URL.revokeObjectURL(lien.href);
};

export const imprimerRapport = (titre, periode, resume, colonnes, lignes, entreprise) => {
  const fenetre = window.open('', '_blank');
  if (!fenetre) return;
  const logo = adresseAbsolue(entreprise?.logo_url ? `${API_URL}${entreprise.logo_url}` : LOGO_PAR_DEFAUT);
  const logoSecours = adresseAbsolue(LOGO_PAR_DEFAUT);
  const coordonnees = [entreprise?.adresse, [entreprise?.telephone1, entreprise?.email].filter(Boolean).join(' — ')]
    .filter(Boolean).map(l => `<div>${echapperHtml(l)}</div>`).join('');
  const lignesResume = resume.map(r => `<div class="carte"><span>${echapperHtml(r.titre)}</span><strong>${echapperHtml(r.valeur)}</strong></div>`).join('');
  const entete = colonnes.map(c => `<th>${echapperHtml(c.titre)}</th>`).join('');
  const corps = lignes.length
    ? lignes.map(l => `<tr>${colonnes.map(c => `<td>${echapperHtml(texteCellule(c, l))}</td>`).join('')}</tr>`).join('')
    : `<tr><td colspan="${colonnes.length}">Aucune donnée sur la période</td></tr>`;
  fenetre.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${echapperHtml(titre)}</title>
<style>
body{font-family:Arial,sans-serif;color:#0f172a;margin:24px}
h1{font-size:20px;margin:0 0 4px} p{margin:0 0 16px;color:#475569;font-size:13px}
.resume{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px}
.carte{border:1px solid #cbd5e1;border-radius:6px;padding:6px 10px;font-size:12px;display:flex;flex-direction:column}
.carte strong{font-size:14px}
.entete{display:flex;justify-content:space-between;align-items:center;gap:16px;border-bottom:2px solid #0f172a;padding-bottom:12px;margin-bottom:16px}
.entete img{max-width:180px;max-height:80px;object-fit:contain}
.societe{text-align:right;font-size:11px;color:#475569}
.societe strong{display:block;font-size:14px;color:#0f172a}
table{width:100%;border-collapse:collapse;font-size:11px}
th,td{border:1px solid #cbd5e1;padding:4px 6px;text-align:left;vertical-align:top;white-space:pre-wrap}
th{background:#f1f5f9}
</style></head><body>
<div class="entete"><img src="${logo}" alt="Logo" onerror="if(this.src!=='${logoSecours}')this.src='${logoSecours}'">
<div class="societe"><strong>${echapperHtml(entreprise?.nom_entreprise || 'EXD Solution & Services')}</strong>${coordonnees}</div></div>
<h1>${echapperHtml(titre)}</h1><p>${echapperHtml(periode)} — imprimé le ${new Date().toLocaleString('fr-FR')}</p>
<div class="resume">${lignesResume}</div>
<table><thead><tr>${entete}</tr></thead><tbody>${corps}</tbody></table>
</body></html>`);
  fenetre.document.close();
  fenetre.focus();
  // Attendre le logo avant d'ouvrir la boîte d'impression
  const image = fenetre.document.querySelector('.entete img');
  let imprime = false;
  const imprimer = () => { if (!imprime) { imprime = true; fenetre.print(); } };
  if (!image || image.complete) imprimer();
  else {
    image.addEventListener('load', imprimer);
    image.addEventListener('error', () => setTimeout(imprimer, 500));
    setTimeout(imprimer, 3000);
  }
};

export const Carte = ({ icone: Icone, titre, valeur, detail }) => (
  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
    <div className="flex items-center">
      {Icone && (
        <div className="p-3 bg-slate-100 rounded-full">
          <Icone size={22} className="text-slate-700" aria-hidden="true" />
        </div>
      )}
      <div className={Icone ? 'ml-4' : ''}>
        <p className="text-sm text-gray-500">{titre}</p>
        <p className="text-xl font-bold text-slate-900">{valeur}</p>
        {detail && <p className="text-xs text-gray-500">{detail}</p>}
      </div>
    </div>
  </div>
);

// Tableau de rapport avec boutons Imprimer et Exporter.
// Avec onSelectionChange, une case à cocher par ligne (cleLigne donne la clé, null = non cochable)
// et une case « tout sélectionner » dans l'en-tête ; actionsSelection s'affiche quand des lignes sont cochées.
export const TableauRapport = ({ titre, nomFichier, periode, resume = [], colonnes, colonnesExport, lignes, filtres,
  cleLigne, selection = [], onSelectionChange, actionsSelection }) => {
  const { entrepriseSettings } = useApp();
  const selectionnable = typeof onSelectionChange === 'function';
  const cles = selectionnable ? lignes.map(cleLigne).filter(Boolean) : [];
  const coches = cles.filter(c => selection.includes(c));
  const tousCoches = cles.length > 0 && coches.length === cles.length;
  const basculer = (cle) => onSelectionChange(selection.includes(cle) ? selection.filter(c => c !== cle) : [...selection, cle]);
  const basculerTout = () => onSelectionChange(tousCoches ? [] : cles);
  const nbColonnes = colonnes.length + (selectionnable ? 1 : 0);
  return (
  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
      <h4 className="text-lg font-medium text-gray-900">{titre} <span className="text-sm text-gray-500 font-normal">({lignes.length})</span></h4>
      <div className="flex flex-wrap items-center gap-2">
        {selectionnable && coches.length > 0 && actionsSelection}
        {filtres}
        <button type="button" onClick={() => imprimerRapport(titre, periode, resume, colonnesExport || colonnes, lignes, entrepriseSettings)}
          className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50">
          <Printer size={16} className="mr-2" aria-hidden="true" />Imprimer
        </button>
        <button type="button" onClick={() => exporterCsv(nomFichier, colonnesExport || colonnes, lignes)}
          className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50">
          <FileDown size={16} className="mr-2" aria-hidden="true" />Exporter (Excel)
        </button>
      </div>
    </div>
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="bg-gray-50 text-left text-xs uppercase text-gray-500">
            {selectionnable && (
              <th className="px-3 py-2 w-8">
                <input type="checkbox" checked={tousCoches} disabled={cles.length === 0}
                  ref={(el) => { if (el) el.indeterminate = coches.length > 0 && !tousCoches; }}
                  onChange={basculerTout} aria-label="Tout sélectionner" className="h-4 w-4 cursor-pointer" />
              </th>
            )}
            {colonnes.map(c => <th key={c.titre} className="px-3 py-2 font-medium">{c.titre}</th>)}
          </tr>
        </thead>
        <tbody>
          {lignes.length === 0 ? (
            <tr><td colSpan={nbColonnes} className="px-3 py-6 text-center text-gray-500">Aucune donnée sur la période</td></tr>
          ) : lignes.map((l, i) => (
            <tr key={(selectionnable && cleLigne(l)) || l.id || i}
              className={`border-t border-gray-100 align-top ${selectionnable && selection.includes(cleLigne(l)) ? 'bg-slate-50' : ''}`}>
              {selectionnable && (
                <td className="px-3 py-2">
                  {cleLigne(l) && (
                    <input type="checkbox" checked={selection.includes(cleLigne(l))} onChange={() => basculer(cleLigne(l))}
                      aria-label="Sélectionner la ligne" className="h-4 w-4 cursor-pointer" />
                  )}
                </td>
              )}
              {colonnes.map(c => <td key={c.titre} className={`px-3 py-2 text-gray-900 ${c.classe || ''}`}>{c.valeur(l)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </div>
  );
};

export const SelectFiltre = ({ valeur, onChange, options, libelle }) => (
  <select aria-label={libelle} value={valeur} onChange={(e) => onChange(e.target.value)}
    className="px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900">
    {Object.entries(options).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
  </select>
);
