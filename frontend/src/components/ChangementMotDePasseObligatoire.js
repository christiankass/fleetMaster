import React, { useState } from 'react';
import axios from 'axios';
import { Eye, EyeOff, KeyRound } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

// Mêmes règles que le serveur (MOTS_DE_PASSE_FAIBLES dans backend/server.py)
const MOTS_DE_PASSE_FAIBLES = [
  '123456', '1234567', '12345678', '123456789', '1234567890', '000000', '111111',
  'password', 'motdepasse', 'azerty', 'qwerty', 'fleetmaster',
];

const champ = 'rounded-xl block w-full px-4 py-3.5 pr-11 border border-slate-200 text-slate-800 bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-slate-300 focus:border-slate-300 focus:bg-white sm:text-sm transition-all placeholder-slate-400';

// Affichée à la première connexion (ou avec un mot de passe trop simple) :
// l'utilisateur doit choisir son propre mot de passe avant d'entrer dans l'application.
const ChangementMotDePasseObligatoire = () => {
  const { user, logout, marquerMotDePasseChange } = useAuth();
  const [actuel, setActuel] = useState('');
  const [nouveau, setNouveau] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [afficher, setAfficher] = useState(false);
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);

  const verifier = () => {
    if (nouveau.length < 6) return 'Le nouveau mot de passe doit contenir au moins 6 caractères.';
    if (nouveau === actuel) return "Le nouveau mot de passe doit être différent de l'actuel.";
    const mot = nouveau.trim().toLowerCase();
    if (MOTS_DE_PASSE_FAIBLES.includes(mot) || mot === (user?.email || '').split('@')[0].toLowerCase()) {
      return 'Ce mot de passe est trop simple, choisissez-en un autre.';
    }
    if (nouveau !== confirmation) return 'Les deux nouveaux mots de passe ne correspondent pas.';
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const probleme = verifier();
    if (probleme) {
      setErreur(probleme);
      return;
    }
    setErreur('');
    setEnvoi(true);
    try {
      await axios.put('/api/auth/change-password', {
        current_password: actuel,
        new_password: nouveau,
      });
      marquerMotDePasseChange();
    } catch (error) {
      setErreur(error.response?.data?.detail || 'Erreur lors du changement de mot de passe.');
    } finally {
      setEnvoi(false);
    }
  };

  const typeChamp = afficher ? 'text' : 'password';

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center py-8 px-4">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-3xl shadow-xl p-8 sm:p-10 border border-slate-200">
          <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-slate-100 text-slate-700 mx-auto mb-4">
            <KeyRound className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-semibold text-slate-800 text-center">Choisissez votre mot de passe</h1>
          <p className="text-sm text-slate-500 text-center mt-2 mb-6">
            Bienvenue {user?.prenom || ''} ! Pour sécuriser votre compte, remplacez le mot de passe
            qui vous a été donné par un mot de passe personnel.
          </p>

          <form className="space-y-5" onSubmit={handleSubmit}>
            {erreur && (
              <div className="bg-red-50 border border-gray-200 text-red-600 px-4 py-3 rounded-xl text-sm">
                {erreur}
              </div>
            )}

            <div>
              <label htmlFor="mdp-actuel" className="block text-sm font-medium text-slate-600 mb-2">
                Mot de passe actuel
              </label>
              <input id="mdp-actuel" type={typeChamp} required autoComplete="current-password"
                value={actuel} onChange={(e) => setActuel(e.target.value)} className={champ} />
            </div>

            <div>
              <label htmlFor="mdp-nouveau" className="block text-sm font-medium text-slate-600 mb-2">
                Nouveau mot de passe
              </label>
              <div className="relative">
                <input id="mdp-nouveau" type={typeChamp} required autoComplete="new-password"
                  value={nouveau} onChange={(e) => setNouveau(e.target.value)} className={champ}
                  placeholder="Au moins 6 caractères" />
                <button type="button" onClick={() => setAfficher(!afficher)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition-colors"
                  aria-label={afficher ? 'Masquer les mots de passe' : 'Afficher les mots de passe'}>
                  {afficher ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="mdp-confirmation" className="block text-sm font-medium text-slate-600 mb-2">
                Confirmez le nouveau mot de passe
              </label>
              <input id="mdp-confirmation" type={typeChamp} required autoComplete="new-password"
                value={confirmation} onChange={(e) => setConfirmation(e.target.value)} className={champ} />
            </div>

            <button type="submit" disabled={envoi}
              className="w-full flex justify-center py-3.5 px-4 text-sm font-semibold rounded-xl text-white bg-slate-800 hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-slate-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-sm">
              {envoi ? 'Enregistrement…' : 'Enregistrer et continuer'}
            </button>
          </form>

          <button type="button" onClick={logout}
            className="w-full mt-4 text-sm text-slate-500 hover:text-slate-700 transition-colors">
            Se déconnecter
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChangementMotDePasseObligatoire;
