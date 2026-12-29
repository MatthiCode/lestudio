// Tout le jeu au clavier : menus, déplacements, soins. L'aide des touches n'apparaît que si
// on se sert du clavier, et disparaît dès qu'on touche l'écran ou qu'on clique.
import { $, el, dialogOpen, nextDialog } from './ui.js?v=19';

const NOMS = { ArrowLeft: 'gauche', ArrowRight: 'droite', ArrowUp: 'haut', ArrowDown: 'bas', ' ': 'action', Enter: 'entree', Escape: 'retour', Backspace: 'retour' };
const LIBRE = { q: 'x1', a: 'x1', d: 'x2', z: 'y1', w: 'y1', s: 'y2' };
const visible = e => !e.disabled && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
export const chiffre = e => /^(Digit|Numpad)[1-9]$/.test(e.code) ? +e.code.slice(-1) : 0;

export class Clavier {
  // jeu : { mode(), deco, agir(), libelle(), pret(), raccourcis: [boutons] }
  constructor(at, jeu) {
    this.at = at; this.jeu = jeu; this.on = false; const b = this.boite = el('ul'); b.id = 'touches'; b.hidden = true; b.setAttribute('aria-label', 'Touches du clavier'); document.body.append(b);
    addEventListener('keydown', e => this.bas(e)); addEventListener('keyup', e => this.haut(e)); addEventListener('blur', () => at.tech.lacher());
    addEventListener('pointerdown', () => this.activer(false), true);
  }
  activer(oui) { if (this.on === oui) return; this.on = oui; document.body.classList.toggle('clavier', oui); this.at.tech.montrer(oui); this.boite.hidden = !oui; this.sig = ''; if (!oui && document.activeElement?.tagName === 'BUTTON') document.activeElement.blur(); }

  // Le menu ouvert le plus en avant, ou null si on est dans la scène.
  menu() {
    const v = id => !$(id).hidden; if (v('modale')) return $('modale'); if (v('bulle')) return $('bulle-choix').children.length ? $('bulle-choix') : null; if (v('bilan')) return $('bilan'); if (v('perso')) return $('perso'); if (v('deco')) return this.jeu.deco.sel && !this.jeu.deco.stand ? null : $('deco');
    if (!$('atelier').hidden && document.querySelector('.melange')) return $('atelier'); return v('titre') ? $('titre') : null;
  }
  liste(m) { return [...m.querySelectorAll('button, input, a[href]')].filter(visible); }
  premier(m, l) { return [$('jouer'), $('at-fin')].find(b => l.includes(b) && m.id === 'titre') || l.find(b => b.getAttribute('aria-pressed') === 'true') || l.find(b => b.matches('.btn:not(.doux)')) || l[0]; }
  viser(b) { if (!b) return; b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  // Va vers le bouton le plus proche dans la direction voulue.
  aller(m, dir) {
    const l = this.liste(m), a = document.activeElement; const pied = b => b.id === 'modale-fermer' || !!b.closest('.perso-pied'), corps = l.filter(b => !pied(b)); if (!l.includes(a)) return this.viser(this.premier(m, l));
    if (a.id === 'modale-fermer' && corps.length) return this.viser(dir === 'haut' ? corps.at(-1) : corps.find(b => b.matches('.btn:not(.doux)')) || corps[0]); const r = a.getBoundingClientRect(), H = dir === 'gauche' || dir === 'droite', s = dir === 'droite' || dir === 'bas' ? 1 : -1; let best = null, m0 = 1e9;
    for (const b of l) {
      if (b === a) continue; const q = b.getBoundingClientRect(), dx = (q.left + q.right - r.left - r.right) / 2, dy = (q.top + q.bottom - r.top - r.bottom) / 2, av = (H ? dx : dy) * s; if (av < 5) continue;
      const cote = H ? Math.max(0, q.top - r.bottom, r.top - q.bottom) : Math.max(0, q.left - r.right, r.left - q.right), d = av + cote * 4 + Math.abs(H ? dy : dx) * .35 + (H && cote > 0 ? 900 : 0) + (pied(b) && !pied(a) ? 1e5 : 0); // le pied du panneau vient après toute la liste
      if (d < m0) { m0 = d; best = b; }
    }
    this.viser(best);
  }
  fermer(m) { const b = m.id === 'modale' ? $('modale-fermer') : m.id === 'perso' ? $('perso-annuler') : null; if (b && visible(b)) b.click(); }

  bas(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) { if (e.key === 'z' && e.target.tagName !== 'INPUT') { if (!$('deco').hidden) { e.preventDefault(); this.jeu.deco.annuler(); } else if (this.at.active) { e.preventDefault(); $('annuler').click(); } } return; }
    if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock'].includes(e.key)) return; const texte = e.target.tagName === 'INPUT', t = NOMS[e.key];
    if (texte && !['haut', 'bas'].includes(t) && e.key !== 'Tab') { if (e.key === 'Escape' || (e.key === 'Enter' && !e.target.form)) e.target.blur(); return; }
    this.activer(true); if (e.key === 'Tab' || e.defaultPrevented) return; const m = this.menu(), foc = document.activeElement, bouton = ['BUTTON', 'A'].includes(foc?.tagName) && (!m || m.contains(foc));
    if (e.repeat && (t === 'action' || t === 'entree')) return e.preventDefault();
    if (dialogOpen() && !m) { if (t === 'action' || t === 'entree') { e.preventDefault(); nextDialog(); } return; }
    if (m) {
      const n = chiffre(e), mel = m.querySelector('.melange'); if (mel && n && !mel.hidden) { mel.querySelectorAll('.pigment')[n - 1]?.click(); return; }
      if (t === 'action' || t === 'entree') { if (mel && t === 'entree') { e.preventDefault(); $('at-fin').click(); } else if (!bouton) { e.preventDefault(); const b = this.premier(m, this.liste(m)); m.id === 'deco' ? this.viser(b) : b?.click(); } else this.retrouver(m, foc); }
      else if (t === 'retour') { if (m.id === 'deco') { if (e.key === 'Backspace') this.jeu.deco.stand ? this.jeu.deco.finStand() : this.jeu.deco.close(); } else { e.preventDefault(); if (mel) mel.querySelector('.rang button').click(); else this.fermer(m); } }
      else if (t) { e.preventDefault(); this.aller(m, t); } else if (m.id === 'deco' && e.key.toLowerCase() === 'n') this.jeu.deco.suivant(1);
      return;
    }
    if (bouton) foc.blur();
    if (!$('deco').hidden) { const D = this.jeu.deco, k = e.key.toLowerCase(); if (t === 'entree' || t === 'action') { e.preventDefault(); $('d-ok').click(); } else if (k === 'n') D.suivant(1); else if (k === 'v') $('d-vendre').click(); else if (k === 'e') { if (visible($('d-plus'))) $('d-plus').click(); } else if (k === 'c') D.teinte(); else if (k === 'p' && visible($('d-perso'))) $('d-perso').click(); return; }
    if (this.jeu.mode() === 'salon') { const n = chiffre(e); if (t) e.preventDefault(); if (t === 'action' || t === 'entree') this.jeu.agir(); else if (n) { const b = this.jeu.raccourcis[n - 1]; if (b && visible(b)) b.click(); } else if (e.key.toLowerCase() === 'm' && visible($('b-maison'))) $('b-maison').click(); else if (e.key.toLowerCase() === 'c' && visible($('b-carte'))) $('b-carte').click(); return; }
    if (this.jeu.mode() === 'atelier' && !$('atelier').hidden) this.soin(e, t);
  }
  soin(e, t) {
    const A = this.at, T = A.tech, k = e.key.toLowerCase(), n = chiffre(e); if (t) e.preventDefault(); if (!A.phase || A.locked) return;
    if (LIBRE[k] && T.geste) { if (!T.libre) T.mainLibre(true); T.dir[LIBRE[k]] = true; return; }
    if (t === 'action' && e.repeat) return; if (t && T.touche(t, true)) return; if (e.repeat) return;
    if (t === 'gauche') A.turn(-1); else if (t === 'droite') A.turn(1); else if (t === 'haut') A.tilt(1); else if (t === 'bas') A.tilt(-1);
    else if (t === 'entree') { if (A.phase.pret || !T.geste || performance.now() - (this.sur || 0) < 2500) { this.sur = 0; $('at-fin').click(); } else { this.sur = performance.now(); T.mot('Encore Entrée pour terminer'); T.motT = 2.4; } }
    else if (e.key === 'Backspace') { if (visible($('annuler'))) { $('annuler').click(); T.bilan(true); } }
    else if (n) [...$('plateau').children].filter(b => !b.hidden)[n - 1]?.click(); else if (k === 'f') T.mainLibre(); else if (k === 't') T.technique(); else if (k === 'l') A.loupe(); else if (k === 'g' && visible($('aide'))) $('aide').click();
  }
  haut(e) { const T = this.at.tech, k = LIBRE[e.key.toLowerCase()], t = NOMS[e.key]; if (k) T.dir[k] = false; if (t && T.phase) T.touche(t, false); }
  // Un menu redessiné perd le bouton choisi : on le retrouve à la même place.
  retrouver(m, foc) { const i = this.liste(m).indexOf(foc); setTimeout(() => { if (!this.on || document.contains(foc) && visible(foc) && document.activeElement === foc) return; const n = this.menu(); if (n !== m) return; const l = this.liste(m); if (!l.includes(document.activeElement)) this.viser(l[Math.min(i, l.length - 1)]); }, 60); }

  aides() {
    const m = this.menu(), F = [['← → ↑ ↓'], 'Choisir'], E = [['Entrée'], 'Valider'], X = [['Échap'], 'Fermer']; if (dialogOpen() && !m) return [[['Espace'], 'Suite']];
    if (m?.querySelector('.melange')) return [[['1', '5'], 'Ajouter un pigment'], [['Retour'], 'Retirer une dose'], F, [['Espace'], 'Valider le choix'], [['Entrée'], 'Appliquer']];
    if (m) return m.id === 'deco' ? [F, E, [['N'], 'Prendre un meuble posé'], X] : m.id === 'modale' && !$('modale-fermer').hidden || m.id === 'perso' && visible($('perso-annuler')) ? [F, E, X] : [F, E];
    if (!$('deco').hidden) return [[['← → ↑ ↓'], 'Déplacer'], [['R'], 'Tourner'], [['C'], 'Couleur'], ...(visible($('d-perso')) ? [[['P'], 'Personnaliser']] : []), [['Entrée'], 'Poser'], [['N'], 'Objet suivant'], [['V'], 'Vendre'], ...(visible($('d-plus')) ? [[['E'], 'Améliorer']] : []), [['Suppr'], 'Ranger']];
    if (this.jeu.mode() === 'salon' && !this.jeu.occupe()) { const l = this.jeu.libelle(); return [[['← → ↑ ↓'], 'Marcher'], [['Maj'], 'Courir'], ...(l ? [[['Espace'], l]] : []), ...(visible($('b-carte')) ? [[['C'], 'Carte']] : []), ...(visible($('b-maison')) ? [[['M'], 'Améliorer la maison']] : document.body.dataset.visite === '1' ? [] : [[['1', '5'], 'Boutons du haut']])]; }
    return !$('atelier').hidden && this.at.phase && !this.at.locked ? this.at.tech.aides() : [];
  }
  update() {
    const c = this.on && this.at.phase ? this.at.tech.conseil() : ''; if (c !== this.con) { this.con = c; $('at-clavier').textContent = c; } if (!this.on) return; const a = this.aides(), sig = JSON.stringify(a); if (sig === this.sig) return; this.sig = sig; this.boite.hidden = !a.length; this.boite.dataset.ou = this.menu()?.id || (!$('deco').hidden ? 'deco' : this.jeu.mode());
    this.boite.replaceChildren(...a.map(([k, t]) => { const li = el('li'), s = el('span', 'caps'); k.forEach((c, i) => { if (i && /\d/.test(c)) s.append(' à '); s.append(el('kbd', '', c)); }); li.append(s, el('span', '', t)); return li; }));
  }
}
