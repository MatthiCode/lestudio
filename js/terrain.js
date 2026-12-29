// La forme de l'île : côte, relief, rivière, sentiers, et tout ce qui dit où l'on peut marcher.
// Rien n'est dessiné ici : ce sont des champs de distances, lus par le sol, l'eau, la carte et les déplacements.
import { clamp, seeded, smooth } from './util.js?v=19';

export const QUAI = 7.3, MER = -.22; // le ponton (z) et le niveau de l'eau
export const SEUIL = [2.6, 5];
// Les lieux de l'île. `z` est le milieu des bâtiments ; leur façade regarde toujours vers le sud.
export const PLACES = {
  salon: [0, 0], boulangerie: [-21, -.2], brocante: [19.5, 2], maison: [33.5, 2.6], mobilier: [-27.4, .8], kiosque: [-29.5, -9], fontaine: [0, 13.6], phare: [31.5, -24], clairiere: [-17.5, -20], source: [18, -26.5], etang: [-1.5, -14.6], verger: [27, -9.5], prairie: [24, 15], crique: [6, 22.6], nord: [1, -29.5],
};
export const VOISINS = [[9.6, -21.5, '#ffe0dc', '#7e9f57'], [-24.5, 14.2, '#e6f0ff', '#e58a55'], [39.5, -7.5, '#fff1d6', '#c9657a'], [-6.5, -23.5, '#f3e6ff', '#8d79c9']];

// ---- La grille : une valeur tous les 25 cm
const X0 = -50, Z0 = -46, PAS = .25, NX = 417, NZ = 321, N = NX * NZ;
export const CADRE = { x0: X0, z0: Z0, l: (NX - 1) * PAS, h: (NZ - 1) * PAS, nx: NX, nz: NZ };
export const cote = new Float32Array(N), rive = new Float32Array(N).fill(9), sente = new Float32Array(N).fill(4), haut = new Float32Array(N);
function lire(f, x, z) { // interpolation entre les quatre voisins
  const u = clamp((x - X0) / PAS, 0, NX - 1.001), v = clamp((z - Z0) / PAS, 0, NZ - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * NX + i;
  return (f[k] * (1 - a) + f[k + 1] * a) * (1 - b) + (f[k + NX] * (1 - a) + f[k + NX + 1] * a) * b;
}
export const dCote = (x, z) => lire(cote, x, z), dRive = (x, z) => lire(rive, x, z), dSente = (x, z) => lire(sente, x, z);

// Une courbe souple qui passe par tous les points.
function courbe(pts, n = 7) {
  const out = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i - 1] || pts[i], b = pts[i], c = pts[i + 1], d = pts[i + 2] || c; for (let k = 0; k < n; k++) { const t = k / n, f = q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3); out.push([f(0), f(1), b[2] + (c[2] - b[2]) * t]); } } out.push(pts.at(-1)); return out;
}
// Trace un ruban dans un champ : distance au bord, négative dedans. Le troisième nombre est la demi-largeur.
function ruban(f, pts, loin) {
  for (let s = 0; s < pts.length - (pts.length > 1 ? 1 : 0); s++) {
    const [ax, az, aw] = pts[s], [bx, bz, bw] = pts[s + 1] || pts[s], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, m = loin + Math.max(aw, bw), i0 = Math.max(0, Math.ceil((Math.min(ax, bx) - m - X0) / PAS)), i1 = Math.min(NX - 1, (Math.max(ax, bx) + m - X0) / PAS | 0), j0 = Math.max(0, Math.ceil((Math.min(az, bz) - m - Z0) / PAS)), j1 = Math.min(NZ - 1, (Math.max(az, bz) + m - Z0) / PAS | 0);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = X0 + i * PAS, z = Z0 + j * PAS, t = clamp(((x - ax) * dx + (z - az) * dz) / L), d = Math.hypot(x - ax - dx * t, z - az - dz * t) - aw - (bw - aw) * t, k = j * NX + i; if (d < f[k]) f[k] = d; }
  }
}
const RIVIERE = courbe([[18, -26.5, 1.7], [17, -23, 1], [14.6, -19.2, 1], [11, -16.6, 1], [6.5, -15.4, 1.1], [2, -14.8, 1.5], [-2, -14.6, 1.9], [-6.5, -14.2, 1.3], [-10.6, -11.6, 1.05], [-13, -7, 1.05], [-13.2, -2, 1.05], [-14.3, 3, 1.05], [-14, 7.4, 1.05], [-12.4, 12, 1.1], [-13, 17, 1.2], [-14.6, 22, 1.6], [-15, 30, 2.6]]), ETANG = [[-1.5, -14.6, 2.3], [-3.6, -14.4, 1.7], [1, -15, 1.7]];
const CHEMINS = [
  [[-35.8, 7.3, 1], [-31, 7, .95], [-26, 8.8, .95], [-20.5, 7.6, 1], [-14, 7.3, .95], [-8, 8, 1], [-2.5, 7.1, 1], [2.6, 7.5, 1.1], [8.5, 8.3, 1], [14, 7.4, 1], [19.5, 8.9, 1], [26, 8.2, .95], [31, 10, .95], [33.5, 9.2, .95]],
  [[2.6, 4.3, .8], [2.6, 7.5, .8]], [[-20.6, 4.2, 1], [-20.5, 7.6, .8]], [[19.5, 6.4, 1], [19.5, 8.9, .8]], [[33.5, 6.6, .85], [33.5, 9.2, .85]],
  [[-29.4, 7.5, .85], [-32, 4, .85], [-32.2, -.6, .85], [-30.6, -3.6, .9], [-28, -5.2, .9], [-23, -6, .8], [-19.6, -9.6, .8], [-19.8, -14, .75], [-17.5, -17.6, .8], [-12.5, -19.2, .8], [-6.5, -19.6, .8], [0, -21.6, .8], [6, -20.4, .8], [11.4, -20, .8]],
  [[-27.4, 5.2, 1], [-27.2, 8.2, .8]], [[-6.5, -21.4, .75], [-6.5, -19.6, .7]], [[-20.5, 7.6, .75], [-21.6, 12, .75], [-24, 17.4, .8]],
  [[8.5, 8.3, .85], [11.6, 4, .8], [12.4, -2, .8], [11.7, -8, .8], [11.4, -13, .85], [11.4, -20, .85]], [[11.4, -20, .75], [13, -25, .75], [16, -30, .75], [21.6, -29.6, .75], [26, -25.4, .8], [31, -20.6, .9]],
  [[0, -21.6, .7], [2.4, -25.4, .7], [1, -29.5, .8]], [[26, 8.2, .85], [26.5, 3, .8], [25.4, -3, .8], [27, -9.5, .8], [26.6, -15, .8], [31, -20.6, .85]], [[25.4, -3, .7], [32, -4, .75], [39.4, -4.6, .8]],
  [[2.6, 7.5, .9], [2.4, 10, .9]], [[2.8, 16.4, .8], [6, 20.4, .8]], [[2.8, 16, .75], [10, 15.4, .75], [17, 14, .8], [24, 14.4, .8], [26, 8.2, .8]],
].map(c => courbe(c)), CERCLES = [[0, 13.6, 4.3], [-29, -6.4, 2.3], [-17.5, -19.4, 2.6], [31.3, -20.8, 1.9]].map(c => [c]);
// Les ponts : `a` est l'axe de passage, `l` la demi-longueur, `w` la demi-largeur.
export const PONTS = [{ x: -14, z: 7.3, a: 'x', l: 2.3, w: 1 }, { x: 11.4, z: -16.7, a: 'z', l: 2.3, w: .95 }];
const PLATS = [[0, 1, 15], [-21, 2, 6], [-27.4, 3, 6], [19.5, 4, 6], [33.5, 5, 6], [-29.5, -7.5, 4.5], [0, 13.6, 6], ...VOISINS.map(([x, z]) => [x, z + 1, 4]), ...PONTS.map(p => [p.x, p.z, 3])];
const TACHES = [[0, -3, 20], [-19, 2, 15], [-27, 6, 9.6], [-19, -18, 13], [-29, -11, 9], [3, -24, 12], [27, -22, 13.6], [31, -2, 13.6], [18, -9, 11], [22, 9, 13], [5, 11.8, 13.4], [-23, 13, 8]];

// Dessine toute l'île. La graine change le tracé de la côte, jamais la place des lieux.
export let graine = -1, PLAGE = -36.4;
export function modeler(g = 0) {
  if (g === graine) return false; const r = seeded(g * 7 + 5), o = Array.from({ length: 10 }, () => r() * 6.283), premier = graine < 0; graine = g;
  if (premier) { ruban(rive, RIVIERE, 6); for (const p of ETANG) ruban(rive, [p], 6); for (const c of [...CHEMINS, ...CERCLES]) ruban(sente, c, 3); }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = X0 + i * PAS, z = Z0 + j * PAS, k = j * NX + i; let d = 99; for (const [a, b, q] of TACHES) { const e = Math.hypot(x - a, z - b) - q, h = Math.max(5 - Math.abs(d - e), 0) / 5; d = Math.min(d, e) - h * h * 1.25; }
    if (d < 14 && d > -14) d += (Math.sin(x * .21 + z * .13 + o[0]) * .9 + Math.sin(z * .27 - x * .11 + o[1]) * .8 + Math.sin(x * .52 + o[2]) * Math.sin(z * .47 + o[3]) * .8 + Math.sin(x * 1.1 + z * .7 + o[4]) * .16) * smooth(5, 13, Math.hypot(x + 36, z - QUAI)); cote[k] = clamp(-d, -12, 12);
  }
  let x = -30; while (lire(cote, x, QUAI) > 0) x -= .02; PLAGE = x;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = X0 + i * PAS, z = Z0 + j * PAS, k = j * NX + i, D = cote[k], R = rive[k]; let y = 0;
    if (D > 0) {
      let plat = 9; for (const [a, b, q] of PLATS) plat = Math.min(plat, Math.hypot(x - a, z - b) - q);
      const s = smooth(0, 5, plat) * smooth(.5, 4.5, R); y = (.42 + .22 * Math.sin(x * .33 + z * .19 + 1.3) + .16 * Math.sin(z * .41 - x * .17 + 4.1) + .06 * Math.sin(x * .9 + 0.6) * Math.sin(z * .8 + 2.2)) * s * smooth(1.5, 5, D);
      y += (2.5 * (1 - smooth(3, 13, Math.hypot(x - 31.5, z + 23.5))) * smooth(0, 2.6, D) + 1.3 * (1 - smooth(1, 9, Math.hypot(x + 28, z + 19))) * smooth(.5, 4, D)) * smooth(.6, 5.5, R);
    }
    y += D > 0 ? MER * Math.max(0, 1 - D / 3.4) ** 1.4 : MER - Math.min(1.3, -D * .28); if (R < .9) { const p = R > 0 ? MER * (1 - R / .9 * .8) : MER - Math.min(.55, -R * .75); y = y + (Math.min(y, p) - y) * (1 - smooth(.05, .9, R)); } haut[k] = y;
  }
  sale = true; return true;
}

// ---- Où marcher
const pont = (p, x, z) => { const u = p.a === 'x' ? x - p.x : z - p.z, v = p.a === 'x' ? z - p.z : x - p.x; return Math.abs(v) < p.w && Math.abs(u) < p.l ? u / p.l : null; };
export const surPonton = (x, z) => x < PLAGE + .9 && x > PLAGE - 5.2 && Math.abs(z - QUAI) < .75;
// Hauteur du sol sous les pieds.
export function sol(x, z) { if (surPonton(x, z)) return .05; for (const p of PONTS) { const u = pont(p, x, z); if (u !== null) return .06 + .34 * (1 - u * u); } return Math.max(MER, lire(haut, x, z)); }
export const pente = (x, z) => Math.hypot(lire(haut, x + .3, z) - lire(haut, x - .3, z), lire(haut, x, z + .3) - lire(haut, x, z - .3)) / .6;
let sale = true; const cases = new Map(), cle = (x, z) => Math.floor(x / 4) * 1000 + Math.floor(z / 4);
// Un obstacle est un rond { x, z, r } ou un rectangle { x, z, w, h } (demi-côtés) ; `off` le désactive.
export function obstacle(o) { const w = o.r || o.w, h = o.r || o.h; for (let i = Math.floor((o.x - w) / 4); i <= Math.floor((o.x + w) / 4); i++) for (let j = Math.floor((o.z - h) / 4); j <= Math.floor((o.z + h) / 4); j++) { const k = i * 1000 + j; if (!cases.has(k)) cases.set(k, []); cases.get(k).push(o); } sale = true; return o; }
export function oter(l) { const s = new Set(l); for (const [k, c] of cases) cases.set(k, c.filter(o => !s.has(o))); sale = true; }
export const changer = () => { sale = true; };
export const heurte = (x, z, m = 0) => !!cases.get(cle(x, z))?.some(o => !o.off && (o.r ? Math.hypot(x - o.x, z - o.z) < o.r + m : Math.abs(x - o.x) < o.w + m && Math.abs(z - o.z) < o.h + m));
export function libre(x, z) {
  if (x < PLAGE + .3) return x > PLAGE - 5 && Math.abs(z - QUAI) < .62; for (const p of PONTS) { const u = p.a === 'x' ? x - p.x : z - p.z, v = p.a === 'x' ? z - p.z : x - p.x; if (Math.abs(u) < p.l + .2 && Math.abs(v) < p.w - .22) return true; }
  return lire(cote, x, z) > .3 && lire(rive, x, z) > .2 && !heurte(x, z) && pente(x, z) < .85;
}

// ---- Trouver son chemin : une grille de 50 cm, puis on tend le fil.
const C = .5, GX = 208, GZ = 160, G = GX * GZ, ok = new Uint8Array(G), dist = new Float32Array(G), de_ = new Int32Array(G), vu = new Uint8Array(G), px = i => X0 + (i + .5) * C, pz = j => Z0 + (j + .5) * C;
const pave = (x, z) => clamp(Math.floor((z - Z0) / C), 0, GZ - 1) * GX + clamp(Math.floor((x - X0) / C), 0, GX - 1);
function paver() { // 1 : libre, 2 : relié à la porte du salon
  sale = false; for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) ok[j * GX + i] = libre(px(i), pz(j)) ? 1 : 0;
  const s = pave(SEUIL[0], SEUIL[1] + .6), pile = [s]; ok[s] = 2; while (pile.length) { const k = pile.pop(); for (const d of [1, -1, GX, -GX]) if (ok[k + d] === 1) { ok[k + d] = 2; pile.push(k + d); } }
}
function proche(x, z) { const k = pave(x, z); if (ok[k] === 2) return k; let m = 1e9, b = k; for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) if (ok[j * GX + i] === 2) { const d = (px(i) - x) ** 2 + (pz(j) - z) ** 2; if (d < m) { m = d; b = j * GX + i; } } return b; }
export const joignable = (x, z) => { if (sale) paver(); return ok[pave(x, z)] === 2; };
export function degage(x0, z0, x1, z1) { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / .2); for (let i = 1; i <= n; i++) if (!libre(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n)) return false; return true; }
export function chemin(x0, z0, x1, z1) {
  if (sale) paver(); if (libre(x1, z1) && ok[pave(x1, z1)] === 2 && degage(x0, z0, x1, z1)) return [[x1, z1]];
  const a = proche(x0, z0), b = proche(x1, z1), bx = b % GX, bz = b / GX | 0, h = k => { const u = Math.abs(k % GX - bx), v = Math.abs((k / GX | 0) - bz); return u + v - .586 * Math.min(u, v); }; dist.fill(1e9); vu.fill(0); dist[a] = 0; de_[a] = -1;
  const tas = [[h(a), a]], monter = i => { for (; i;) { const p = (i - 1) >> 1; if (tas[p][0] <= tas[i][0]) break; [tas[p], tas[i]] = [tas[i], tas[p]]; i = p; } }, tirer = () => { const t = tas[0], f = tas.pop(); if (tas.length) { tas[0] = f; for (let i = 0; ;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < tas.length && tas[c][0] < tas[m][0]) m = c; if (m === i) break; [tas[m], tas[i]] = [tas[i], tas[m]]; i = m; } } return t[1]; };
  while (tas.length) { const k = tirer(); if (vu[k]) continue; vu[k] = 1; if (k === b) break; for (const [d, c] of [[1, 1], [-1, 1], [GX, 1], [-GX, 1], [GX + 1, 1.414], [GX - 1, 1.414], [1 - GX, 1.414], [-GX - 1, 1.414]]) { const n = k + d; if (ok[n] !== 2 || vu[n] || (c > 1 && (ok[k + (Math.abs(d) > GX ? Math.sign(d) * GX : d + (d < 0 ? GX : -GX))] !== 2 || ok[k + d - (d > 0 ? GX : -GX)] !== 2))) continue; const e = dist[k] + c; if (e < dist[n]) { dist[n] = e; de_[n] = k; tas.push([e + h(n), n]); monter(tas.length - 1); } } }
  const l = []; for (let k = b; k >= 0 && l.length < G; k = de_[k]) l.unshift([px(k % GX), pz(k / GX | 0)]); if (libre(x1, z1) && ok[pave(x1, z1)] === 2) l.push([x1, z1]);
  const out = []; let p = [x0, z0], i = 0; while (i < l.length) { let j = Math.min(l.length - 1, i + 60); while (j > i && !degage(...p, ...l[j])) j--; out.push(p = l[j]); i = j + 1; } return out;
}
