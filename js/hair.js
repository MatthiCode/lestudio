// Moteur de cheveux : ~400 mèches indépendantes, chacune avec sa longueur, sa boucle,
// sa couleur, son humidité et sa mousse. Tous les soins du salon modifient ces valeurs.
import * as THREE from '../vendor/three.module.min.js';
import { clamp, lerp, smooth, seeded, lin } from './util.js?v=19';

export const E = [1.06, 0.98, 1.0];      // demi-axes du crâne
// Le bas du visage : mâchoire large et menton carré pour un homme, menton fin pour une femme. L'arrière du crâne ne bouge pas.
export function galbe(g, x, y, z) {
  const f = smooth(-.35, .4, z); if (g === 'm') return [x * (1 + .14 * f * smooth(-.02, -.5, y)), y - .05 * f * smooth(-.5, -.9, y), z + .08 * f * smooth(-.5, -.85, y)];
  if (g === 'f') return [x * (1 - .17 * f * smooth(-.08, -.75, y)), y - .05 * f * smooth(-.65, -1, y), z]; return [x, y, z];
}
// Applique ce galbe à une boule (rayon 1), et recalcule les normales sans marquer de couture.
export function galber(geo, g) {
  if (!g) return geo; const p = geo.attributes.position, n = geo.attributes.normal, e = .01;
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)], r = Math.hypot(...v), u = v.map(c => c / r), a = Math.abs(u[1]) < .9 ? [0, 1, 0] : [1, 0, 0], croix = (s, t) => [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]], t1 = croix(a, u), t2 = croix(u, t1), en = t => galbe(g, ...u.map((c, k) => c + t[k] * e)), o = galbe(g, ...u), d = t => en(t).map((c, k) => c - o[k]), q = croix(d(t1), d(t2)), l = Math.hypot(...q) || 1;
    p.setXYZ(i, o[0] * r, o[1] * r, o[2] * r); n.setXYZ(i, q[0] / l, q[1] / l, q[2] / l);
  } return geo;
}
export const MAXL = 2.8;                 // longueur maximale
export const GUARDS = [                  // sabots de tondeuse
  { len: 0, color: '#6f8fb8', name: 'À blanc' },
  { len: 0.11, color: '#35b3a7', name: 'Sabot 1' },
  { len: 0.21, color: '#7cc04b', name: 'Sabot 2' },
  { len: 0.34, color: '#f0b429', name: 'Sabot 3' },
  { len: 0.54, color: '#ef6f5e', name: 'Sabot 4' },
];
const RINGS = 14, SIDES = 5, PS = 21, DS = MAXL / (PS - 1), BINS = 12;
const GUIDE = lin('#ff5a7a');
const GUARD_LIN = GUARDS.map(g => lin(g.color));

// Implantation : hauteur minimale des cheveux selon l'angle autour de la tête (0 = visage).
const LINE = [[0, 0.60], [0.45, 0.58], [0.85, 0.46], [1.08, 0.30], [1.2, -0.05], [1.36, -0.08], [1.5, 0.14], [1.75, 0.10], [1.95, -0.25], [2.5, -0.5], [3.15, -0.56]];
export function hairline(x, z) {
  const a = Math.abs(Math.atan2(x, z));
  for (let i = 1; i < LINE.length; i++) if (a <= LINE[i][0]) {
    const [a0, y0] = LINE[i - 1], [a1, y1] = LINE[i];
    return lerp(y0, y1, smooth(0, 1, (a - a0) / (a1 - a0)));
  }
  return -0.56;
}

const ROOTS = (() => {
  const out = [], n = 640, g = Math.PI * (3 - Math.sqrt(5)), r = seeded(7);
  for (let i = 0; i < n; i++) {
    const y = 1 - (i + 0.5) / n * 2, q = Math.sqrt(1 - y * y), a = i * g;
    let v = [Math.cos(a) * q + (r() - .5) * .05, y + (r() - .5) * .05, Math.sin(a) * q + (r() - .5) * .05];
    const l = Math.hypot(...v); v = v.map(c => c / l);
    if (v[1] > hairline(v[0], v[2]) + 0.02) out.push({ n: v, r1: r(), r2: r(), r3: r(), ph: r() * 6.283 });
  }
  return out;
})();
export const COUNT = ROOTS.length;

// Calotte : une fine couche de cheveux ras sur le crâne, visible quand c'est court.
const calotte = (geo, racines, h) => {
  const p = geo.attributes.position, near = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), m = 1 + h(x, y, z); p.setXYZ(i, x * E[0] * m, y * E[1] * m, z * E[2] * m);
    const d = racines.map((r, k) => [(r.n[0] - x) ** 2 + (r.n[1] - y) ** 2 + (r.n[2] - z) ** 2, k]).sort((a, b) => a[0] - b[0]).slice(0, 3);
    const w = d.map(([q]) => 1 / (q + 0.002)), t = w[0] + w[1] + w[2];
    near.push(d.map(([, k], j) => [k, w[j] / t]));
  }
  geo.computeVertexNormals();
  return { geo, near };
};
const index = n => {
  const a = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < RINGS - 1; j++) for (let k = 0; k < SIDES; k++) {
    const b = i * RINGS * SIDES, p = b + j * SIDES + k, q = b + j * SIDES + (k + 1) % SIDES;
    a.push(p, p + SIDES, q, q, p + SIDES, q + SIDES);
  }
  return new THREE.BufferAttribute(new Uint32Array(a), 1);
};
// Un jeu de mèches : ses racines, sa couche rase, sa grosseur et son pas de dessin. Il y en a
// un pour les cheveux et un pour la barbe (barbe.js), avec le même moteur.
export const jeu = (racines, geo, h, plus = {}) => ({ racines, cap: calotte(geo, racines, h), index: index(racines.length), gros: 1, ds: DS, ...plus });
const CHEVEUX = jeu(ROOTS, new THREE.SphereGeometry(1, 72, 48), (x, y, z) => clamp((y - hairline(x, z)) * 0.4, -0.05, 0.022));
const RING_COS = [], RING_SIN = [];
for (let k = 0; k < SIDES; k++) { RING_COS.push(Math.cos(k / SIDES * 6.2832)); RING_SIN.push(Math.sin(k / SIDES * 6.2832)); }

export class Hair {
  constructor({ color, skin, curl = 0, coil = 0, genre = null }, K = CHEVEUX) {
    const COUNT = this.n = K.racines.length; this.K = K; this.R = K.racines; this.ds = K.ds;
    this.base = lin(color); this.skin = lin(skin);
    const f = (v = 0, k = 1) => new Float32Array(COUNT * k).fill(v);
    this.len = f(1); this.tLen = f(1); this.tGuard = new Int8Array(COUNT).fill(-1);
    this.curl = f(curl); this.coil = f(coil); this.wet = f(); this.foam = f(); this.dirt = f();
    this.heat = f(); this.burn = f(); this.wind = f(); this.roule = f(); this.taille = f(); // roule : mèche enroulée sur un bigoudi
    this.dye = f(0, BINS); this.dyeT = f(0, BINS); this.dyeColor = null;
    this.comb = f(0, 3); this.fringe = new Uint8Array(COUNT); this.path = f(0, PS * 3);
    this.dirty = new Uint8Array(COUNT).fill(1);
    this.guide = false; this.windDir = [0, 0, 0]; this.time = 0;

    const v = COUNT * RINGS * SIDES;
    this.geo = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'color']) this.geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(v * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setIndex(K.index);
    this.geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -0.5, 0), 3.2);
    this.mesh = new THREE.Mesh(this.geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 }));
    this.mesh.receiveShadow = false;

    const cg = K.cap.geo.clone(), canaux = K.voile ? 4 : 3;
    cg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(cg.attributes.position.count * canaux), canaux));
    this.cap = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, ...K.voile }));
    this.cap.castShadow = !K.voile; if (K.voile) this.cap.renderOrder = 1;

    this.group = new THREE.Group(); this.group.add(this.mesh, this.cap);
    this.genre = genre; if (genre) { const p = cg.attributes.position, v = [0, 0, 0]; for (let i = 0; i < p.count; i++) { v[0] = p.getX(i); v[1] = p.getY(i); v[2] = p.getZ(i); this.suivre(v); p.setXYZ(i, ...v); } }
    this.setStyle({});
  }
  // Cheveux et barbe suivent la forme du visage.
  suivre(v) { const x = v[0] / E[0], y = v[1] / E[1], z = v[2] / E[2], l = Math.hypot(x, y, z) || 1, q = galbe(this.genre, x / l, y / l, z / l); v[0] += (q[0] - x / l) * E[0]; v[1] += (q[1] - y / l) * E[1]; v[2] += (q[2] - z / l) * E[2]; }
  galberMeche(i) { const P = this.path, v = this._v ||= [0, 0, 0]; for (let j = 0, q = i * PS * 3; j < PS; j++, q += 3) { v[0] = P[q]; v[1] = P[q + 1]; v[2] = P[q + 2]; this.suivre(v); P[q] = v[0]; P[q + 1] = v[1]; P[q + 2] = v[2]; } }

  dispose() { this.geo.dispose(); this.cap.geometry.dispose(); this.mesh.material.dispose(); this.cap.material.dispose(); }

  // Sens de coiffage : raie, frange, plaqué en arrière…
  setStyle({ part = 0, fringe = false, back = false, up = 0, fou = 0 }) {
    this.up = up; this.part = part;
    for (let i = 0; i < this.n; i++) {
      const [x, y, z] = this.R[i].n, side = x + part * -1 + (this.R[i].r1 - .5) * .04 >= 0 ? 1 : -1;
      const w = smooth(-0.35, 0.25, z);
      let c = [lerp(x * .7, side, w), lerp(-1, -0.25, w), lerp(-.35, -.12, w)];
      this.fringe[i] = 0;
      if (fringe && z > 0.18 && Math.abs(x) < 0.56 && y < 0.93) { c = [x * .25, -.4, 1]; this.fringe[i] = 1; }
      else if (back) c = [x * .15, .1 - w * .1, -1];
      if (fou) { // décoiffé : dessus rabattu devant, côtés balayés vers l'arrière, chaque mèche part un peu de travers
        const R = this.R[i], a = (R.r1 - .5) * fou, b = (R.r2 - .5) * fou;
        if (this.fringe[i]) c = [x * .3 + .35 + a * 1.5, -.3 + b * .4, .9]; else if (y > .5) c = [.25 + a * 2, b, z > -.2 ? .8 : -.5]; else if (z > -.4) c = [x * .15, -.45 + a, -1 + b * .5]; else c = [x * .4 + a, -.9, -.35 + b];
      }
      const d = c[0] * x + c[1] * y + c[2] * z;
      c = [c[0] - d * x, c[1] - d * y, c[2] - d * z];
      const l = Math.hypot(...c) || 1;
      for (let k = 0; k < 3; k++) this.comb[i * 3 + k] = c[k] / l;
    }
    this.touchAll();
  }

  touch(i) { this.dirty[i] = 1; this.any = true; }
  touchAll() { this.dirty.fill(1); this.any = true; }
  shrink(i) { const s = 1 - .2 * this.curl[i] - .45 * this.coil[i], r = this.roule[i]; return r > 0 ? lerp(s, Math.min(s, .3 / Math.max(.3, this.len[i])), r) : s; }

  sim(i) {
    const R = this.R[i], [nx, ny, nz] = R.n, P = this.path, o = i * PS * 3, c = i * 3;
    const L = this.len[i], wet = this.wet[i], short = 1 - smooth(.3, .75, L), coil = this.coil[i], wind = this.wind[i];
    const lift = lerp(.2, .5 + this.up * .3, short) * (1 - wet * .5);
    let dx = nx * lift + this.comb[c] * (1 - lift), dy = ny * lift + this.comb[c + 1] * (1 - lift), dz = nz * lift + this.comb[c + 2] * (1 - lift);
    let l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
    let x = nx * E[0], y = ny * E[1], z = nz * E[2];
    const layer = (.05 + .12 * Math.max(0, ny) + .06 * R.r1 + (this.fringe[i] ? .05 : 0)) * (1 - wet * .45);
    const G = (2.3 + wet) * (1 - short * .65), sg = this.comb[c] >= 0 ? 1 : -1;
    P[o] = x; P[o + 1] = y; P[o + 2] = z;
    for (let k = 1; k < PS; k++) {
      dy -= G * DS;
      if (wind > .01) {
        const g = wind * (1.1 + .9 * Math.sin(this.time * 13 + R.ph + k * .6)) * DS * 3;
        dx += this.windDir[0] * g; dy += this.windDir[1] * g + g * .35; dz += this.windDir[2] * g;
      }
      l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
      let px = x + dx * DS, py = y + dy * DS, pz = z + dz * DS;
      const q = Math.hypot(px / E[0], py / E[1], pz / E[2]), m = 1 + layer * Math.min(1, k * DS / .3);
      if (q < m) { const s = m / q; px *= s; py *= s; pz *= s; }
      // Les mèches libres encadrent le visage au lieu de le couvrir.
      if (!this.fringe[i] && pz > .15 && py < .52 && Math.abs(px) < .86) px = lerp(px, sg * .88, .55);
      if (py < -.8) { const r = Math.hypot(px, pz), rm = .66 + .1 * R.r2; if (r < rm) { px *= rm / r; pz *= rm / r; } }
      const ex = px - x, ey = py - y, ez = pz - z, e = Math.hypot(ex, ey, ez) || 1;
      dx = ex / e; dy = ey / e; dz = ez / e;
      x += dx * DS; y += dy * DS; z += dz * DS;
      if (coil > 0) {
        const s = k * DS;
        P[o + k * 3] = lerp(x, nx * (E[0] + s), coil); P[o + k * 3 + 1] = lerp(y, ny * (E[1] + s), coil); P[o + k * 3 + 2] = lerp(z, nz * (E[2] + s), coil);
      } else { P[o + k * 3] = x; P[o + k * 3 + 1] = y; P[o + k * 3 + 2] = z; }
    }
  }

  // Point sur la mèche i à la distance s de la racine (sans la boucle).
  at(i, s, out) {
    const f = clamp(s / this.ds, 0, PS - 1.001), k = f | 0, t = f - k, o = (i * PS + k) * 3, P = this.path;
    out[0] = lerp(P[o], P[o + 3], t); out[1] = lerp(P[o + 1], P[o + 4], t); out[2] = lerp(P[o + 2], P[o + 5], t);
    return out;
  }

  build(i) {
    const R = this.R[i], pos = this.geo.attributes.position.array, nor = this.geo.attributes.normal.array, col = this.geo.attributes.color.array;
    const L = this.len[i], sh = this.shrink(i), end = L * sh, curl = this.curl[i], coil = this.coil[i], wet = this.wet[i];
    const base = i * RINGS * SIDES * 3, a = this._a ||= [0, 0, 0], b = this._b ||= [0, 0, 0];
    const over = this.guide && L > this.tLen[i] + .035, g = this.tGuard[i];
    const r0 = L < .045 ? 0 : (.098 + .035 * R.r2 + coil * .03) * (1 - wet * .22) * Math.min(1, .45 + L * 1.6) * this.K.gros;
    const tone = .9 + R.r3 * .2, guideC = g >= 0 ? GUARD_LIN[g] : GUIDE;
    for (let j = 0; j < RINGS; j++) {
      // Le dernier anneau ferme la pointe.
      const last = j === RINGS - 1, t = last ? 1 : j / (RINGS - 2), s = t * end;
      this.at(i, s, a); this.at(i, s + .04 * this.K.gros, b);
      let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2], l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
      let ox = a[0] / E[0], oy = a[1] < -.45 ? 0 : a[1] / E[1], oz = a[2] / E[2]; l = Math.hypot(ox, oy, oz) || 1; ox /= l; oy /= l; oz /= l;
      let d = ox * tx + oy * ty + oz * tz, ux = ox - d * tx, uy = oy - d * ty, uz = oz - d * tz; l = Math.hypot(ux, uy, uz);
      if (l < .15) { ux = 1 - tx * tx; uy = -tx * ty; uz = -tx * tz; l = Math.hypot(ux, uy, uz) || 1; }
      ux /= l; uy /= l; uz /= l;
      const vx = ty * uz - tz * uy, vy = tz * ux - tx * uz, vz = tx * uy - ty * ux;
      if (curl > .01 || coil > .01) {
        const am = (curl * .1 * (1 - coil * .6) + coil * .035) * smooth(0, .35, s) * (1 - wet * .5), w = s * lerp(9, 22, coil) + R.ph, cc = Math.cos(w) * am, ss = Math.sin(w) * am;
        a[0] += ux * cc + vx * ss; a[1] += uy * cc + vy * ss; a[2] += uz * cc + vz * ss;
      }
      const r = last ? r0 * .12 : r0 * (t < .15 ? lerp(.75, 1, t / .15) : 1 - (.5 - coil * .4) * Math.pow(t, 2.4));
      const adv = last ? r0 * .5 : 0;
      // Couleur de l'anneau
      const sl = s / sh, bin = Math.min(BINS - 1, (sl / MAXL * BINS) | 0), dy = this.dye[i * BINS + bin];
      let cr = this.base[0], cg = this.base[1], cb = this.base[2];
      if (dy > 0) { cr = lerp(cr, this.dyeColor[0], dy); cg = lerp(cg, this.dyeColor[1], dy); cb = lerp(cb, this.dyeColor[2], dy); }
      const shine = Math.exp(-(((oy - .52 - R.r1 * .06) / .1) ** 2)) * .5 * (1 - this.dirt[i]) * (1 - coil * .7);
      let k = tone * lerp(.78, 1.12, smooth(0, .8, t)) * (1 - wet * .42) * (1 - this.burn[i] * .5 * t);
      cr = cr * k + shine * (cr * .7 + .05); cg = cg * k + shine * (cg * .7 + .045); cb = cb * k + shine * (cb * .7 + .04);
      if (this.dirt[i] > 0) { const q = this.dirt[i] * .4, m = (cr + cg + cb) / 3; cr = lerp(cr, m * .85 + .02, q); cg = lerp(cg, m * .8 + .02, q); cb = lerp(cb, m * .6, q); }
      if (over && (g >= 0 || sl > this.tLen[i] - .02)) { const q = g >= 0 ? .62 : .78; cr = lerp(cr, guideC[0], q); cg = lerp(cg, guideC[1], q); cb = lerp(cb, guideC[2], q); }
      if (this.dyeGuide) { const tt = this.dyeT[i * BINS + bin]; if (tt > .5 && dy < .5) { const q = this.meches ? .62 : .42; cr = lerp(cr, .85, q); cg = lerp(cg, .85, q); cb = lerp(cb, .9, q); } }
      for (let q = 0; q < SIDES; q++) {
        const c = RING_COS[q], ss = RING_SIN[q], p = base + (j * SIDES + q) * 3, ra = r * .78, rb = r * 1.2;
        pos[p] = a[0] + ux * c * ra + vx * ss * rb + tx * adv; pos[p + 1] = a[1] + uy * c * ra + vy * ss * rb + ty * adv; pos[p + 2] = a[2] + uz * c * ra + vz * ss * rb + tz * adv;
        let mx = (ux * c + vx * ss) * .7 + ox * .6, my = (uy * c + vy * ss) * .7 + oy * .6, mz = (uz * c + vz * ss) * .7 + oz * .6; const ml = Math.hypot(mx, my, mz) || 1;
        nor[p] = mx / ml; nor[p + 1] = my / ml; nor[p + 2] = mz / ml;
        col[p] = cr; col[p + 1] = cg; col[p + 2] = cb;
      }
    }
  }

  buildCap() {
    const col = this.cap.geometry.attributes.color, a = col.array, voile = this.K.voile;
    for (let v = 0; v < this.K.cap.near.length; v++) {
      let den = 0, dye = 0, wet = 0, gr = 0, gg = 0, gb = 0, gw = 0;
      for (const [k, w] of this.K.cap.near[v]) {
        den += w * smooth(-.01, .13, this.len[k]); dye += w * this.dye[k * BINS]; wet += w * this.wet[k];
        if (this.guide && this.tGuard[k] >= 0 && this.len[k] > this.tLen[k] + .035) { const g = GUARD_LIN[this.tGuard[k]]; gr += g[0] * w; gg += g[1] * w; gb += g[2] * w; gw += w; }
      }
      const q = .3 + .7 * den, dc = this.dyeColor || this.base; if (voile) { this.voiler(a, v, den, gw, gr, gg, gb); continue; }
      for (let c = 0; c < 3; c++) {
        let h = lerp(this.base[c], dc[c], dye) * .72 * (1 - wet * .4);
        h = lerp(this.skin[c], h, q);
        a[v * 3 + c] = gw > 0 ? lerp(h, [gr, gg, gb][c] / gw, .5 * gw) : h;
      }
    }
    col.needsUpdate = true;
  }

  update(dt = 0) {
    this.time += dt;
    if (!this.any) return false;
    for (let i = 0; i < this.n; i++) if (this.dirty[i]) { this.sim(i); if (this.genre) this.galberMeche(i); this.build(i); this.dirty[i] = 0; }
    for (const k of ['position', 'normal', 'color']) this.geo.attributes[k].needsUpdate = true;
    this.buildCap(); this.any = false;
    return true;
  }

  root(i) { return this.R[i]; }
  sabot(g) { return GUARDS[g].len; }

  // Calcule la longueur idéale de chaque mèche pour une coupe donnée.
  setTarget(cut) {
    this.setStyle(cut.style);
    const p = [0, 0, 0];
    for (let i = 0; i < this.n; i++) {
      this.len[i] = MAXL; this.sim(i); if (this.genre) this.galberMeche(i);
      const [x, y, z] = this.R[i].n, spec = cut.zone(x, y, z, this.fringe[i]);
      if (spec.guard !== undefined) { this.tGuard[i] = spec.guard; this.tLen[i] = GUARDS[spec.guard].len; continue; }
      this.tGuard[i] = -1;
      if (spec.len) { this.tLen[i] = spec.len * (.88 + .24 * this.R[i].r1); continue; } // mèches effilées, sans ligne nette
      const sh = this.shrink(i); let s = .2, ligne = false;
      for (; s < MAXL * sh - .3; s += .02) { this.at(i, s, p); if (p[1] < spec.y + (spec.tilt || 0) * p[2]) { ligne = true; break; } }
      this.tLen[i] = ligne ? Math.min(MAXL - .3, s / sh) : MAXL; // trop haut perchée pour atteindre la ligne : rien à couper
    }
    this.touchAll();
  }

  // Avant la coupe : les cheveux ont poussé, un peu n'importe comment.
  grow(amount = 1) {
    for (let i = 0; i < this.n; i++) {
      const r = this.R[i], g = this.tGuard[i];
      const extra = g >= 0 ? .28 + .26 * r.r1 : .3 + .22 * r.r1 + .12 * Math.sin(Math.atan2(r.n[0], r.n[2]) * 3);
      this.len[i] = Math.min(MAXL, this.tLen[i] + extra * amount);
    }
    this.touchAll();
  }
  finishCut() { this.len.set(this.tLen); this.touchAll(); }
  // La frange compte davantage : c'est ce qu'on voit en premier.
  similarity() { let t = 0, n = 0; for (let i = 0; i < this.n; i++) { const w = this.fringe[i] ? 4 : 1; n += w; t += w * clamp(1 - Math.abs(this.len[i] - this.tLen[i]) / .42); } return t / n; }

  // Zones à colorer : tout, seulement les pointes, ou un balayage (une mèche sur deux, en
  // fondu vers les pointes). `franc` donne le bord net d'un balayage pas encore fondu.
  setDyeTarget(kind, franc) {
    const p = [0, 0, 0]; this.meches = kind === 'balayage';
    for (let i = 0; i < this.n; i++) {
      const L = this.len[i], sh = this.shrink(i); let prise = true; if (this.meches) { this.at(i, L * sh * .55, p); prise = ((Math.floor((Math.atan2(p[0], p[2]) / 6.2832 + 1) * 18 + .5) % 2) === 0 || !!this.fringe[i]) && L > .3; }
      for (let b = 0; b < BINS; b++) {
        const s = (b + .5) * MAXL / BINS; let v = 1;
        if (kind === 'pointes') { this.at(i, s * sh, p); v = s > Math.max(.35, L * .45) && p[1] < .25 ? 1 : 0; }
        else if (this.meches) { v = prise ? smooth(.22, .78, s / L) : 0; if (franc) v = v > .35 ? 1 : 0; }
        this.dyeT[i * BINS + b] = v;
      }
    }
  }
  dyeScore() {
    let want = 0, got = 0, wrong = 0, off = 0;
    for (let i = 0; i < this.n; i++) if (this.len[i] > .05) for (let b = 0; b < BINS; b++) { // les mèches rasées ne se voient pas
      if (b * MAXL / BINS > this.len[i] - .02 && b > 0) continue;
      const k = i * BINS + b, t = this.dyeT[k]; if (t > .02) { want += t; got += Math.min(t, this.dye[k]); } else { off++; wrong += this.dye[k]; }
    }
    return { fill: want ? got / want : 1, spill: off ? wrong / off : 0 };
  }
  // Fixe la couleur : elle devient la nouvelle base là où elle est posée partout.
  avg(k) { let t = 0; for (const v of this[k]) t += v; return t / this[k].length; }
}
export { BINS, PS, DS };
