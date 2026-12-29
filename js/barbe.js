// La barbe et la moustache : de vrais poils, avec le même moteur que les cheveux. On taille à
// la tondeuse et aux ciseaux, on mousse, puis on rase au coupe-chou.
import * as THREE from '../vendor/three.module.min.js';
import { BARBES } from './data.js?v=18';
import { E, Hair, PS, jeu } from './hair.js?v=18';
import { clamp, lerp, smooth, seeded, lin, rand } from './util.js?v=18';
import { play } from './audio.js?v=18';

// Où pousse quoi. 0 = face, x et y sur la tête ronde ; null là où il n'y a pas de poil.
function zone(x, y, z) {
  const a = Math.abs(Math.atan2(x, z)), ax = Math.abs(x); if (z < 0 || a > 1.34 || y < -.97) return null;
  if (ax < .37 && y < -.262 - .2 * ax && y > -.372 - .24 * ax) return 'moustache';
  if (ax < .2 ? y > -.565 : ax < .37 ? y > -.36 - .24 * ax : y > Math.min(-.07, -.42 + .55 * ax)) return null;
  if (y < -.8) return 'cou';
  if (ax < .35) return 'bouc';
  if (y > -.57 + .55 * ax) return 'haut';
  return a > 1 && y > -.24 ? 'favoris' : 'joues';
}
const SABOTS = [0, .05, .13, .24, .4]; // plus courts que pour les cheveux : une barbe est plus fine
let JEU = null;
function poils() {
  if (JEU) return JEU; const R = [], n = 2500, g = Math.PI * (3 - Math.sqrt(5)), r = seeded(11);
  for (let i = 0; i < n; i++) {
    const y = 1 - (i + .5) / n * 2, q = Math.sqrt(1 - y * y), a = i * g; let v = [Math.cos(a) * q + (r() - .5) * .025, y + (r() - .5) * .025, Math.sin(a) * q + (r() - .5) * .025]; const l = Math.hypot(...v); v = v.map(c => c / l);
    const k = zone(...v); if (k) R.push({ n: v, r1: r(), r2: r(), r3: r(), ph: r() * 6.283, zone: k });
  }
  JEU = jeu(R, new THREE.SphereGeometry(1, 60, 44, Math.PI / 2 - 1.42, 2.84, 1.6, 1.4), () => .011, { gros: .5, ds: .05, voile: { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 } });
  const p = new THREE.SphereGeometry(1, 60, 44, Math.PI / 2 - 1.42, 2.84, 1.6, 1.4).attributes.position; JEU.bord = [];
  for (let i = 0; i < p.count; i++) { let m = 9; for (const q of R) m = Math.min(m, Math.hypot(q.n[0] - p.getX(i), q.n[1] - p.getY(i), q.n[2] - p.getZ(i))); JEU.bord.push(1 - smooth(.035, .085, m)); }
  return JEU;
}

export class Barbe extends Hair {
  constructor(o, style) {
    super(o, poils());
    this.style(style); this.finishCut();
  }
  // Sens du poil : vers le bas, la moustache vers les côtés.
  setStyle({ guidon } = {}) {
    this.guidon = guidon;
    for (let i = 0; i < this.n; i++) {
      const { n: [x, y, z], zone: k, r1 } = this.R[i], s = x + (r1 - .5) * .03 >= 0 ? 1 : -1; let c = k === 'moustache' ? (guidon ? [s, -.12, 0] : [s * (.6 + Math.abs(x) * 2), -.62, 0]) : k === 'cou' ? [x * .2, -.6, .5] : [x * -.12 + (r1 - .5) * .2, -1, .16];
      const d = c[0] * x + c[1] * y + c[2] * z; c = [c[0] - d * x, c[1] - d * y, c[2] - d * z]; const l = Math.hypot(...c) || 1; for (let j = 0; j < 3; j++) this.comb[i * 3 + j] = c[j] / l;
    }
    this.touchAll();
  }
  sim(i) {
    const { n: [nx, ny, nz], zone: k, r1 } = this.R[i], P = this.path, o = i * PS * 3, c = i * 3, D = this.ds, m0 = k === 'moustache', lift = m0 ? .3 : .42, g = this.guidon && m0 ? 0 : 1.7;
    let dx = nx * lift + this.comb[c] * (1 - lift), dy = ny * lift * .4 + this.comb[c + 1] * (1 - lift), dz = nz * lift + this.comb[c + 2] * (1 - lift), l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
    let x = nx * E[0], y = ny * E[1], z = nz * E[2]; const h = .025 + .05 * r1; P[o] = x; P[o + 1] = y; P[o + 2] = z;
    for (let j = 1; j < PS; j++) {
      dy -= g * D; if (this.guidon && m0) dy += (j * D > .2 ? 9 : j * D > .1 ? 2 : -1.5) * D; l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
      let px = x + dx * D, py = y + dy * D, pz = z + dz * D; const q = Math.hypot(px / E[0], py / E[1], pz / E[2]), m = 1 + h * Math.min(1, j * D / .1); if (q < m) { const s = m / q; px *= s; py *= s; pz *= s; }
      if (!m0 && py < -.85) px *= .975; // la pointe se resserre sous le menton
      dx = px - x; dy = py - y; dz = pz - z; l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; x += dx * D; y += dy * D; z += dz * D; P[o + j * 3] = x; P[o + j * 3 + 1] = y; P[o + j * 3 + 2] = z;
    }
  }
  // Longueurs voulues. Avant de raser, on dégrossit au sabot 1 (`gros`).
  style(id, gros) {
    const b = BARBES[id]; this.setStyle({ guidon: b?.guidon && !gros }); this.rase = [];
    for (let i = 0; i < this.n; i++) { const R = this.R[i], v = b?.zones[R.zone] ?? 0; if (!v) this.rase.push(i); const s = v || (gros ? 1 : 0), long = s && s.len; this.tGuard[i] = long ? -1 : s; this.tLen[i] = long ? s.len * (.94 + .12 * R.r1) : SABOTS[s]; }
    this.touchAll();
  }
  sabot(g) { return SABOTS[g]; }
  grow() { for (let i = 0; i < this.n; i++) this.len[i] = Math.min(.95, this.tLen[i] + .15 + .13 * this.R[i].r1); this.touchAll(); }
  similarity() { let t = 0; for (let i = 0; i < this.n; i++) t += clamp(1 - Math.abs(this.len[i] - this.tLen[i]) / .22); return t / this.n; }
  // La peau ombrée sous les poils ras.
  voiler(a, v, den, gw, gr, gg, gb) { const g = [gr, gg, gb]; for (let c = 0; c < 3; c++) { const h = this.base[c] * .72; a[v * 4 + c] = gw > 0 ? lerp(h, g[c] / gw, .5 * gw) : h; } a[v * 4 + 3] = this.K.bord[v] * clamp(den * 1.15 - .12); }
}

// Avant le soin : une barbe de quelques semaines, un peu partout.
export function preparerBarbe(actor, order) { if (order.services.includes('barbe') && order.barbe) { actor.poserBarbe(order.barbe); actor.barbe.style(order.barbe, 1); actor.barbe.grow(); } }

export const barbier = {
  async barbe(order) {
    const T = BARBES[order.barbe], tete = this.hair, H = this.hair = this.actor.barbe, title = T.name, v = Object.values(T.zones), aRaser = H.rase.length > 0, steps = ['Tailler', ...(aRaser ? ['Mousser', 'Raser'] : [])]; this.fin = .62; H.style(order.barbe, 1);
    const sc = v.some(z => z.len), taille = await this.coupe(order, { cut: T, steps, clip: true, sc, sabots: new Set([1, ...v.filter(z => z > 0)]), fini: () => { H.style(order.barbe); H.finishCut(); }, retour: () => H.style(order.barbe, 1) });
    let note = taille;
    if (aRaser) {
      H.style(order.barbe); const zone = new Set(H.rase), moy = f => { let t = 0; for (const i of H.rase) t += f(i); return t / H.rase.length; }, reste = f => (i, p) => { if (!zone.has(i) || f(i) > .85) return; p.splice(0, 3, ...H.R[i].n); return -1; };
      // 2. La mousse à raser, au blaireau, là où tout doit partir.
      H.guide = true; H.foam.fill(0); H.taille.fill(0); H.touchAll(); this.makeFoam(); this.actor.setMood('detente');
      this.ui({ title, tip: !v.length ? 'Étale la mousse à raser partout sur la barbe.' : 'Étale la mousse sur le bleu : c\'est ce qu\'on va raser.', steps, step: 1 });
      const f = i => zone.has(i) ? H.foam[i] : undefined, mousser = (i, q) => { if (zone.has(i)) H.foam[i] = Math.min(1, H.foam[i] + q); };
      const mousse = await this.run({ tool: 'blaireau', atEnd: .985, part: f, fondre: mousser, pour: 'étaler la mousse', value: () => moy(f) / .97, manque: reste(f), end: () => this.finGuide(), tick: dt => { this.brush(this.doigt ? .5 : .42, -.3, i => { mousser(i, dt * 5); return false; }); if (Math.random() < dt * 9) play('bulle'); } });
      // 3. Le rasoir : il glisse sur la mousse. À sec, il avance mal et ça tire.
      H.guide = false; H.touchAll(); this.ui({ title, tip: 'Passe le rasoir sur la mousse, tout doucement. La peau devient toute lisse.', steps, step: 2 }); let sec = 0;
      const r = i => zone.has(i) ? H.taille[i] : undefined, raser = (i, q) => {
        if (!zone.has(i) || H.taille[i] >= 1) return; const mouille = H.foam[i] > .05; if (!mouille) sec += q * .4; H.taille[i] = Math.min(1, H.taille[i] + q * (mouille ? 1 : .35)); H.foam[i] = Math.min(H.foam[i], 1 - H.taille[i]);
        if (H.taille[i] >= 1) { const p = [...H.R[i].n]; if (Math.random() < .5) this.bits.add({ x: p[0] * 1.08, y: p[1] * 1.08, z: p[2] * 1.08, c: this.lockColor(i), vx: rand(-.3, .3), vy: 0, vz: .4, s: .4, sy: .5 }); H.foam[i] = 0; H.len[i] = 0; H.touch(i); }
      };
      const ras = await this.run({ tool: 'rasoir', atEnd: .985, part: r, fondre: raser, pour: 'passer le rasoir', value: () => moy(r) / .97, manque: reste(r), end: () => this.finGuide(), tick: dt => { this.brush(this.doigt ? .42 : .34, -.3, i => { raser(i, dt * 9); return false; }); if (performance.now() - (this.gratte || 0) > 170) { this.gratte = performance.now(); play('rasoir'); } } });
      H.foam.fill(0); this.drawFoam(); H.taille.fill(0); if (sec > H.rase.length * .2) this.actor.setMood('surprise'); note = taille * .5 + mousse * .15 + ras * .35 - clamp(sec / H.rase.length) * .1;
    }
    H.guide = false; H.touchAll(); this.fin = 1; this.hair = tete; return clamp(note);
  },
};
