// Le joystick, pour jouer au doigt. Il attend en bas à gauche, et on peut aussi glisser le
// doigt n'importe où sur le jeu : il vient alors se placer dessous.
import { clamp } from './util.js?v=13';

const R = 44, MORT = .17; // course du pouce en pixels, et zone centrale où rien ne bouge

export class Manette {
  constructor(boite) {
    this.boite = boite; this.x = this.z = this.force = 0; this.id = null;
    const tactile = oui => document.body.classList.toggle('tactile', oui); tactile(matchMedia('(pointer:coarse)').matches);
    addEventListener('pointerdown', e => { if (e.pointerType) tactile(e.pointerType !== 'mouse'); }, true);
    boite.addEventListener('pointerdown', e => { if (this.id !== null) return; e.preventDefault(); const [x, y] = this.repos(); this.prendre(e, x, y); });
    addEventListener('pointermove', e => { if (e.pointerId === this.id) this.suivre(e.clientX, e.clientY); });
    for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { if (e.pointerId === this.id) this.lacher(); });
    // Pendant qu'un pouce pousse, les navigateurs n'envoient pas toujours le clic de l'autre main : on s'en charge.
    let autre = null, vu = 0; const bouton = e => e.target.closest?.('button');
    addEventListener('pointerdown', e => { autre = this.actif && e.pointerId !== this.id && bouton(e) ? { id: e.pointerId, b: bouton(e), x: e.clientX, y: e.clientY } : null; }, true);
    addEventListener('pointerup', e => { const a = autre; if (a?.id !== e.pointerId) return; autre = null; if (Math.hypot(e.clientX - a.x, e.clientY - a.y) < 24 && !a.b.disabled) { a.b.click(); vu = performance.now(); } }, true);
    addEventListener('click', e => { if (e.isTrusted && performance.now() - vu < 500) { e.stopPropagation(); e.preventDefault(); } }, true);
    for (const k of ['blur', 'resize']) addEventListener(k, () => this.lacher()); document.addEventListener('visibilitychange', () => this.lacher());
  }
  get actif() { return this.id !== null; }
  repos() { const r = this.boite.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
  prendre(e, x, y) { this.base = this.repos(); this.id = e.pointerId; this.c = [x, y]; this.boite.classList.add('tenu'); this.suivre(e.clientX, e.clientY); }
  suivre(x, y) {
    const c = this.c; let dx = x - c[0], dy = y - c[1]; const d = Math.hypot(dx, dy) || 1, loin = d - R * 1.5;
    if (loin > 0) { c[0] += dx / d * loin; c[1] += dy / d * loin; dx = x - c[0]; dy = y - c[1]; } // le pouce entraîne la base : on change de sens sans revenir au centre
    const l = Math.min(d, R), f = clamp((l / R - MORT) / (.9 - MORT)); this.x = dx / Math.hypot(dx, dy) || 0; this.z = dy / Math.hypot(dx, dy) || 0; this.force = f && .35 + .65 * f; this.dessiner(this.x * l, this.z * l);
  }
  dessiner(x, y) { this.boite.style.translate = this.c ? `${this.c[0] - this.base[0]}px ${this.c[1] - this.base[1]}px` : ''; this.boite.firstElementChild.style.translate = `${x}px ${y}px`; }
  lacher() { if (this.id === null) return; this.id = null; this.x = this.z = this.force = 0; this.c = null; this.boite.classList.remove('tenu'); this.dessiner(0, 0); }
}
