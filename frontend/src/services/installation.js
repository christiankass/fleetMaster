// Installation de l'application sur l'écran d'accueil (PWA).
// L'événement « beforeinstallprompt » peut arriver avant le montage de React :
// on l'écoute dès le chargement et on le garde ici.
import { useSyncExternalStore } from 'react';

const abonnes = new Set();
let invite = null;

const estAutonome = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;

const estIOS = () =>
  /iphone|ipad|ipod/i.test(window.navigator.userAgent) ||
  (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);

const estMobile = () => /android|iphone|ipad|ipod|mobile/i.test(window.navigator.userAgent) || estIOS();

// Navigateur à guider pas à pas quand le bouton « Installer » n'est pas proposé
const aideManuelle = () => {
  const ua = window.navigator.userAgent;
  if (estIOS()) {
    if (/CriOS/i.test(ua)) return 'ios-chrome';
    if (/FxiOS|EdgiOS|OPiOS/i.test(ua)) return 'ios-autre';
    return 'ios-safari';
  }
  if (estMobile()) return /SamsungBrowser/i.test(ua) ? 'samsung' : 'android';
  return null;
};

let etat = { peutInstaller: false, aide: null, installee: false };

const calculer = () => {
  const installee = estAutonome();
  etat = { peutInstaller: !!invite, aide: installee || invite ? null : aideManuelle(), installee };
  abonnes.forEach((f) => f());
};

export const initialiserInstallation = () => {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    invite = e;
    calculer();
  });
  window.addEventListener('appinstalled', () => {
    invite = null;
    calculer();
  });
  calculer();

  if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
    navigator.serviceWorker.register('/service-worker.js').catch(() => {});
  }
};

// Ouvre la fenêtre d'installation du navigateur ; renvoie true si l'utilisateur accepte
export const lancerInstallation = async () => {
  if (!invite) return false;
  invite.prompt();
  const { outcome } = await invite.userChoice;
  invite = null;
  calculer();
  return outcome === 'accepted';
};

export const useInstallation = () =>
  useSyncExternalStore(
    (f) => { abonnes.add(f); return () => abonnes.delete(f); },
    () => etat
  );
