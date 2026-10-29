import React, { useState } from 'react';
import axios from 'axios';
import { Eye, EyeOff, ArrowLeft, KeyRound } from 'lucide-react';
import { messageErreur } from '../services/messageErreur';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useApp } from '../contexts/AppContext';


/**
 * Composant Login refactorisé pour utiliser useApp() directement
 */
const Login = () => {
  const [email, setEmail] = useState(localStorage.getItem('rememberedEmail') || '');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(!!localStorage.getItem('rememberedEmail'));
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  // Mot de passe oublié : « oubli » (demande), « nouveau » (lien reçu par e-mail : ?reinitialisation=...)
  const [jetonLien] = useState(() => new URLSearchParams(window.location.search).get('reinitialisation'));
  const [ecran, setEcran] = useState(jetonLien ? 'nouveau' : 'connexion');
  const [info, setInfo] = useState('');
  const [nouveau, setNouveau] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const { login } = useAuth();
  const { t } = useLanguage();
  const { appConfig } = useApp();

  const { appName } = appConfig || { appName: 'FleetMaster' };

  // Logo propre à la page de connexion (les autres écrans gardent le logo des paramètres)
  // WebP léger (~190 Ko) ; le PNG reste en secours si le navigateur ne lit pas le WebP
  const loginLogoSrc = '/logo_connexion.webp';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const result = await login(email, password, rememberMe);
    
    if (!result.success) {
      setError(result.error);
    }
    
    setLoading(false);
  };

  const changerEcran = (suivant) => {
    setEcran(suivant);
    setError('');
    setInfo('');
  };

  const demanderReinitialisation = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await axios.post('/api/auth/reset-password', { email: email.trim() });
      setInfo(res.data?.message || 'Demande envoyée.');
    } catch (err) {
      setError(messageErreur(err, 'Demande impossible pour le moment, réessayez plus tard'));
    }
    setLoading(false);
  };

  const choisirNouveauMotDePasse = async (e) => {
    e.preventDefault();
    setError('');
    if (nouveau !== confirmation) {
      setError('Les deux mots de passe ne sont pas identiques');
      return;
    }
    setLoading(true);
    try {
      await axios.post('/api/auth/reset-password/confirm', { token: jetonLien, new_password: nouveau });
      // Le lien ne sert qu'une fois : le retirer de l'adresse
      window.history.replaceState(null, '', '/');
      setPassword('');
      setNouveau('');
      setConfirmation('');
      setEcran('connexion');
      setInfo('Mot de passe changé : connectez-vous avec le nouveau.');
    } catch (err) {
      setError(messageErreur(err, 'Ce lien n\'est plus valable : refaites une demande'));
    }
    setLoading(false);
  };

  const champ = 'rounded-xl block w-full px-4 py-3.5 border border-slate-200 text-slate-800 bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-slate-300 focus:border-slate-300 focus:bg-white sm:text-sm transition-all placeholder-slate-400';
  const boutonPrincipal = 'w-full flex justify-center py-3.5 px-4 border border-transparent text-sm font-semibold rounded-xl text-white bg-slate-800 hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-slate-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-sm hover:shadow-md';
  const messages = (
    <>
      {error && <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-sm">{error}</div>}
      {info && <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-sm">{info}</div>}
    </>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center py-2 px-4 sm:px-6 lg:px-8 transition-colors duration-300">
      <div className="max-w-md w-full space-y-4">

        {/* Logo */}
        <div className="text-center relative">
          <div className="mx-auto flex items-center justify-center">
            <img 
              src={loginLogoSrc} 
              alt={`${appName} Logo`} 
              className="w-72 sm:w-80 md:w-96 h-auto object-contain drop-shadow-lg"
              onError={(e) => {
                e.target.src = e.target.src.endsWith('.webp') ? '/logo_connexion.png' : '/logo_exd.png';
              }}
            />
          </div>
          <p className="text-sm text-slate-400 mt-3 relative z-10">
            {t('login.subtitle')}
          </p>
        </div>

        {/* Formulaire de connexion */}
        <div className="bg-white rounded-3xl shadow-xl p-6 sm:p-10 border border-slate-200">
          {ecran === 'oubli' && (
            <form className="space-y-6" onSubmit={demanderReinitialisation}>
              <div>
                <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-800"><KeyRound size={20} aria-hidden="true" /> Mot de passe oublié</h2>
                <p className="mt-1 text-sm text-slate-500">Saisissez l'adresse e-mail de votre compte.</p>
              </div>
              {messages}
              <div>
                <label htmlFor="email-oubli" className="block text-sm font-medium text-slate-600 mb-2">{t('login.email')}</label>
                <input id="email-oubli" type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                  className={champ} placeholder="votre.email@exemple.com" />
              </div>
              {!info && (
                <button type="submit" disabled={loading} className={boutonPrincipal}>
                  {loading ? t('common.loading') : 'Réinitialiser mon mot de passe'}
                </button>
              )}
              <button type="button" onClick={() => changerEcran('connexion')} className="flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-slate-900">
                <ArrowLeft size={16} aria-hidden="true" /> Retour à la connexion
              </button>
            </form>
          )}

          {ecran === 'nouveau' && (
            <form className="space-y-6" onSubmit={choisirNouveauMotDePasse}>
              <div>
                <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-800"><KeyRound size={20} aria-hidden="true" /> Nouveau mot de passe</h2>
                <p className="mt-1 text-sm text-slate-500">Au moins 6 caractères, et pas un mot de passe trop simple comme 123456.</p>
              </div>
              {messages}
              <div>
                <label htmlFor="nouveau" className="block text-sm font-medium text-slate-600 mb-2">Nouveau mot de passe</label>
                <input id="nouveau" type={showPassword ? 'text' : 'password'} required minLength={6} autoComplete="new-password"
                  value={nouveau} onChange={(e) => setNouveau(e.target.value)} className={champ} />
              </div>
              <div>
                <label htmlFor="confirmation" className="block text-sm font-medium text-slate-600 mb-2">Confirmer le mot de passe</label>
                <input id="confirmation" type={showPassword ? 'text' : 'password'} required minLength={6} autoComplete="new-password"
                  value={confirmation} onChange={(e) => setConfirmation(e.target.value)} className={champ} />
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
                <input type="checkbox" checked={showPassword} onChange={(e) => setShowPassword(e.target.checked)} className="h-4 w-4 rounded border-gray-300" />
                Afficher les mots de passe
              </label>
              <button type="submit" disabled={loading} className={boutonPrincipal}>
                {loading ? t('common.loading') : 'Enregistrer le nouveau mot de passe'}
              </button>
              <button type="button" onClick={() => { window.history.replaceState(null, '', '/'); changerEcran('oubli'); }}
                className="flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-slate-900">
                <ArrowLeft size={16} aria-hidden="true" /> Refaire une demande
              </button>
            </form>
          )}

          {ecran === 'connexion' && (
          <form className="space-y-6" onSubmit={handleSubmit}>
            {messages}

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-600 mb-2">
                {t('login.email')}
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="rounded-xl block w-full px-4 py-3.5 border border-slate-200 text-slate-800 bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-slate-300 focus:border-slate-300 focus:bg-white sm:text-sm transition-all placeholder-slate-400"
                placeholder="votre.email@exemple.com"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-600 mb-2">
                {t('login.password')}
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="rounded-xl block w-full px-4 py-3.5 pr-11 border border-slate-200 text-slate-800 bg-slate-50/50 focus:outline-none focus:ring-2 focus:ring-slate-300 focus:border-slate-300 focus:bg-white sm:text-sm transition-all placeholder-slate-400"
                  placeholder="••••••••"
                />
                
          <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-2 pb-2">
              <div className="flex items-center">
              <input
                id="remember_me"
                name="remember_me"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 text-slate-800 focus:ring-slate-500 border-gray-300 rounded cursor-pointer"
              />
              <label htmlFor="remember_me" className="ml-2 block text-sm text-gray-900 cursor-pointer whitespace-nowrap">
                Se souvenir de moi
              </label>
              </div>
              <button type="button" onClick={() => changerEcran('oubli')} className="text-sm font-medium text-slate-600 hover:text-slate-900 underline-offset-2 hover:underline whitespace-nowrap">
                Mot de passe oublié ?
              </button>
            </div>

            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-3.5 px-4 border border-transparent text-sm font-semibold rounded-xl text-white bg-slate-800 hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-slate-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-sm hover:shadow-md"
              >
                {loading ? (
                  <span className="flex items-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    {t('common.loading')}
                  </span>
                ) : (
                  t('login.signin')
                )}
              </button>
            </div>
          </form>
          )}
        </div>

        {/* Footer */}
        <div className="text-center">
          <p className="text-slate-400 text-sm">
            {t('app.description')}
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
