import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertTriangle, HelpCircle } from 'lucide-react';

const ConfirmContext = createContext(null);

/**
 * Fenêtre de confirmation de l'application (remplace window.confirm / window.prompt).
 *
 * const confirmer = useConfirm();
 * if (await confirmer({ titre: 'Supprimer ce client ?', message: '…' })) { … }
 * const motif = await confirmer({ titre: '…', motif: true }); // texte, ou null si annulé
 */
export const ConfirmProvider = ({ children }) => {
  const [demande, setDemande] = useState(null);
  const [motif, setMotif] = useState('');
  const resolveur = useRef(null);
  const champ = useRef(null);
  const boutonConfirmer = useRef(null);

  const confirmer = useCallback((options = {}) => new Promise((resolve) => {
    resolveur.current = resolve;
    setMotif('');
    setDemande({
      titre: 'Confirmer l’action',
      message: '',
      libelleConfirmer: 'Supprimer',
      libelleAnnuler: 'Annuler',
      danger: true,
      motif: false,
      ...options
    });
  }), []);

  const fermer = useCallback((valider) => {
    const avecMotif = demande?.motif;
    setDemande(null);
    const resolve = resolveur.current;
    resolveur.current = null;
    if (!resolve) return;
    if (avecMotif) resolve(valider ? (motif.trim() || 'Non précisé') : null);
    else resolve(Boolean(valider));
  }, [demande, motif]);

  useEffect(() => {
    if (!demande) return undefined;
    (demande.motif ? champ.current : boutonConfirmer.current)?.focus();
    const surTouche = (e) => { if (e.key === 'Escape') fermer(false); };
    window.addEventListener('keydown', surTouche);
    return () => window.removeEventListener('keydown', surTouche);
  }, [demande, fermer]);

  const Icone = demande?.danger ? AlertTriangle : HelpCircle;

  return (
    <ConfirmContext.Provider value={confirmer}>
      {children}
      {demande && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4"
          style={{ zIndex: 60 }}
          onClick={() => fermer(false)}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirmation-titre"
            className="bg-white rounded-2xl shadow-2xl border-2 border-violet-400 w-full max-w-md p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-4">
              <div className={`h-10 w-10 shrink-0 rounded-full flex items-center justify-center ${demande.danger ? 'bg-red-100 text-red-600' : 'bg-slate-100 text-slate-700'}`}>
                <Icone size={20} aria-hidden="true" />
              </div>
              <div className="flex-1">
                <h3 id="confirmation-titre" className="text-lg font-semibold text-gray-900">{demande.titre}</h3>
                {demande.message && <p className="mt-1 text-sm text-gray-600">{demande.message}</p>}
              </div>
            </div>

            <form
              onSubmit={(e) => { e.preventDefault(); fermer(true); }}
              className="mt-5 space-y-4"
            >
              {demande.motif && (
                <div className="space-y-1">
                  <label htmlFor="confirmation-motif" className="block text-sm font-medium text-gray-700">Motif</label>
                  <textarea
                    id="confirmation-motif"
                    ref={champ}
                    rows={2}
                    value={motif}
                    onChange={(e) => setMotif(e.target.value)}
                    placeholder="Facultatif – conservé dans l’historique"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-slate-500 focus:border-slate-900"
                  />
                </div>
              )}
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => fermer(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  {demande.libelleAnnuler}
                </button>
                <button
                  type="submit"
                  ref={boutonConfirmer}
                  className={`px-4 py-2 text-white rounded-lg ${demande.danger ? 'bg-red-600 hover:bg-red-700' : 'bg-slate-700 hover:bg-slate-900'}`}
                >
                  {demande.libelleConfirmer}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
};

export const useConfirm = () => {
  const confirmer = useContext(ConfirmContext);
  if (!confirmer) throw new Error('useConfirm doit être utilisé dans ConfirmProvider');
  return confirmer;
};
