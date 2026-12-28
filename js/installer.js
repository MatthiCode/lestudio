// Installation sur l'écran d'accueil et fonctionnement hors ligne.
import { $, el, modal, toast } from './ui.js?v=14';
import { play, unlock } from './audio.js?v=14';

const seul = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone, cadre = window.top !== window;
const ua = navigator.userAgent, android = /Android/i.test(ua), apple = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);

function etapes() {
  const b = el('div', 'installer'), liste = l => { const o = el('ol'); l.forEach(t => o.append(el('li', '', t))); b.append(o); };
  if (android) {
    liste(['Ouvre le jeu dans Chrome, pas depuis une autre application.', 'Touche le menu ⋮ en haut à droite.', 'Choisis « Ajouter à l\'écran d\'accueil », puis « Installer ».']);
    const a = el('a', 'btn', 'Ouvrir dans Chrome'); a.href = `intent://${location.host}${location.pathname}#Intent;scheme=https;package=com.android.chrome;end`; b.append(a);
  } else if (apple) liste(['Ouvre le jeu dans Safari.', 'Touche le bouton Partager (le carré avec une flèche).', 'Choisis « Sur l\'écran d\'accueil », puis « Ajouter ».']);
  else liste(['Ouvre le jeu dans Chrome ou Edge.', 'Clique sur l\'icône d\'installation, à droite de la barre d\'adresse.']);
  modal('Installer le jeu', b);
}
export function installation() {
  const b = $('installer'); if (cadre) return; b.hidden = !!seul;
  b.onclick = async () => {
    unlock(); play('tap'); const invite = window.invite; if (!invite) return etapes();
    window.invite = null; invite.prompt(); await invite.userChoice; // l'invitation ne sert qu'une fois
  };
  addEventListener('appinstalled', () => { b.hidden = true; toast('Le Studio est installé !', 'bien'); });
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(r => setTimeout(() => {
    if (navigator.onLine) r.active?.postMessage({ fichiers: performance.getEntriesByType('resource').map(e => e.name.split('#')[0]).filter(u => !/\/icones\/|manifest|sw\.js/.test(u)) });
  }, 4000)).catch(() => {});
}
