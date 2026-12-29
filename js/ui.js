import { ICON } from './icons.js?v=15';
import { babble, play } from './audio.js?v=15';
export const $ = id => document.getElementById(id);
export const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
export const wait = ms => new Promise(r => setTimeout(r, ms));

// Bulle de dialogue avec texte qui s'écrit et voix babillée.
let dlg = null;
export function say(who, text, { choices } = {}) {
  return new Promise(done => {
    const box = $('bulle'), out = $('bulle-texte'), ch = $('bulle-choix'), hint = $('bulle-suite');
    $('bulle-nom').textContent = who.name; $('bulle-nom').style.background = who.tint || '#ef7d8e';
    out.textContent = ''; ch.replaceChildren(); hint.hidden = true; box.hidden = false; box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop');
    let i = 0, full = false; const chars = [...text];
    const finish = v => { dlg = null; box.hidden = true; who.actor && (who.actor.talk = 0); done(v); };
    const end = () => {
      full = true; clearInterval(tm); out.textContent = text; if (who.actor) who.actor.talk = 0;
      if (choices) { choices.forEach(([label, v], k) => { const b = el('button', k ? 'btn doux' : 'btn', label); b.onclick = e => { e.stopPropagation(); play('tap'); finish(v); }; ch.append(b); }); ch.firstChild.focus({ preventScroll: true }); } else hint.hidden = false;
    };
    const tm = setInterval(() => { out.textContent += chars[i]; if (i % 2 === 0) babble(chars[i], who.pitch); if (who.actor) who.actor.talk = .15; if (++i >= chars.length) end(); }, 26);
    dlg = { next: () => { if (!full) end(); else if (!choices) { play('tap'); finish(); } } };
  });
}
export const dialogOpen = () => !!dlg;
export const nextDialog = () => dlg?.next();

export function toast(text, tone = '') { const t = el('div', 'toast ' + tone, text); $('toasts').append(t); setTimeout(() => t.classList.add('fin'), 2100); setTimeout(() => t.remove(), 2500); }

// Transition en iris.
export async function iris(mid) {
  const e = $('iris'); e.classList.add('ferme'); await wait(420); await mid(); await wait(120); e.classList.remove('ferme'); await wait(260);
}
export function modal(title, content, onClose, own = false) {
  const m = $('modale'); $('modale-titre').textContent = title; $('modale-corps').replaceChildren(content); m.hidden = false;
  const close = () => { m.hidden = true; play('tap'); onClose?.(); };
  $('modale-fermer').onclick = close; $('modale-fermer').hidden = own; m.onclick = e => { if (e.target === m && !own) close(); }; $('modale-fermer').focus({ preventScroll: true });
  return close;
}
export const icon = (k, cls = 'ico') => { const s = el('span', cls); s.innerHTML = ICON[k]; return s; };
export const stars = n => { const s = el('span', 'etoiles'); s.setAttribute('aria-label', `${n} étoiles sur 5`); for (let i = 0; i < 5; i++) { const k = icon('etoile', 'et' + (i < n ? ' on' : '')); k.style.setProperty('--i', i); s.append(k); } return s; };
