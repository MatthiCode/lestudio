// La pièce : meubles posés, places libres et recherche de chemin.
import * as THREE from '../vendor/three.module.min.js';
import { M, MURS, SOLS, tile } from './meubles.js?v=19';

const Z0 = -3.56, Z1 = 3.6, C = .2, NZ = 37, MARGE = .25, LIBRE = {};
export const TAILLES = [5.8, 7.2, 8.6]; // demi-largeur du salon
export const PORTE = [2.6, 3.4];
const FENETRES = { l: [.6, 2.1], r: [.9, 2.2] }, cellZ = j => -3.5 + j * C;
const V = new THREE.Vector3(), N3 = new THREE.Matrix3();

// Regroupe les petites formes opaques d'un meuble en un seul maillage (bien plus léger à dessiner).
export function build(def, color, niv = 1, style) {
  const src = new THREE.Group(), out = new THREE.Group(), pos = [], nor = [], col = []; def.build(src, color, niv, style); src.updateMatrixWorld(true); const keep = [];
  src.traverse(o => {
    if (!o.isMesh) return; const m = o.material;
    if (!m.isMeshLambertMaterial || m.map || m.side || m.transparent || m.emissiveIntensity !== 1) return keep.push(o);
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = g.attributes.position, n = g.attributes.normal; N3.getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); pos.push(V.x, V.y, V.z); V.fromBufferAttribute(n, i).applyMatrix3(N3).normalize(); nor.push(V.x, V.y, V.z); col.push(m.color.r, m.color.g, m.color.b); }
    g.dispose(); o.geometry.dispose();
  });
  for (const o of keep) { o.matrixWorld.decompose(o.position, o.quaternion, o.scale); out.add(o); }
  if (pos.length) { const g = new THREE.BufferGeometry(); [['position', pos], ['normal', nor], ['color', col]].forEach(([k, a]) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3))); const o = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); o.castShadow = o.receiveShadow = true; out.add(o); }
  return out;
}

// Une pièce du salon. `etage` (facultatif) : sa fiche, si ce n'est pas le rez-de-chaussée ; on y entre alors par l'ascenseur.
export class Room {
  constructor(scene, W, deco, etage = null, album = () => []) { Object.assign(this, { scene, W, deco, etage, album }); this.HX = 5.8; this.X = 5.65; this.BX = 5.6; this.NX = 57; this.groups = new Map(); this.vies = new Map(); this.rebuild(); }
  get hx() { return this.HX; }
  murx(m) { return m === 'b' ? this.HX - .1 : 3.6; }
  cellX(i) { return -this.BX + i * C; }
  idx(x, z) { return [Math.min(this.NX - 1, Math.max(0, Math.round((x + this.BX) / C))), Math.min(NZ - 1, Math.max(0, Math.round((z + 3.5) / C)))]; }
  // Par où l'on arrive : la porte de la rue, ou devant l'ascenseur.
  get porte() { const a = this.etage && this.find('ascenseur'); return a ? this.world(a, 0, 1.2) : PORTE; }
  get fenetres() { return !this.etage ? FENETRES : this.etage.rang > 0 && !this.etage.dehors ? FENETRES : LIBRE; }
  taille() { this.HX = TAILLES[this.deco.taille ||= 0]; this.X = this.HX - .15; this.BX = this.HX - .2; this.NX = Math.round(this.BX * 2 / C) + 1; this.W.setSize(this.HX); }
  // Repousse les murs ; ce qui était collé aux côtés suit le mur.
  agrandir() {
    const avant = this.HX, bouge = this.deco.items.filter(i => !i.m).map(i => [i, this.rect(i)]).filter(([, r]) => r[0] < -this.X + .4 || r[2] > this.X - .4); this.deco.taille++; this.taille(); const d = this.HX - avant, vieux = bouge.map(([i]) => i.x);
    bouge.forEach(([i, r]) => { i.x += r[0] < 0 && r[2] > 0 ? 0 : i.x < 0 ? -d : d; }); if (bouge.some(([i]) => this.refuse(i))) bouge.forEach(([i], k) => { i.x = vieux[k]; }); this.rebuild();
  }
  // Niveau d'un poste ; la caisse est le meilleur comptoir posé.
  niveau(t) { return Math.max(1, ...this.deco.items.filter(i => i.t === t).map(i => i.niv || 1)); }
  rebuild() { this.taille(); for (const it of [...this.groups.keys()]) this.drop(it); this.deco.items = this.deco.items.filter(i => M[i.t]); this.deco.items.forEach(i => this.show(i)); this.style(); this.map(); }
  style() { const d = this.deco, p = MURS.find(m => m.id === d.mur) || MURS[0], s = SOLS.find(m => m.id === d.sol) || SOLS[0]; this.paper = p; this.W.setWall(tile(p), p.n); this.W.setFloor(tile(s), s.n); this.W.setWood(d.bois); this.W.setRoof(d.toit, d.nom || 'Le Studio'); this.W.setBord?.(d.bord); }
  color(it) { const c = M[it.t].cols; return c[(it.c || 0) % c.length]; }
  show(it) { this.drop(it); const g = build(M[it.t], this.color(it), it.niv || 1, it.s); const d = M[it.t], v = d.vie?.(g, ...(it.t === 'photo' ? [this.album(), this.deco.items.filter(i => i.t === 'photo').indexOf(it)] : [])); if (v) this.vies.set(it, v); g.traverse(o => { o.userData.item = it; }); this.groups.set(it, g); this.scene.add(g); this.pose(it); }
  drop(it) { const g = this.groups.get(it); if (!g) return; g.removeFromParent(); g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); if (o.material.vertexColors || o.material.transparent) o.material.dispose(); } }); this.groups.delete(it); this.vies.delete(it); }
  // L'eau, la vapeur, les abeilles…
  vivre(t, dt, nuit) { for (const f of this.vies.values()) f(t, dt, nuit); }
  fermer() { for (const it of [...this.groups.keys()]) this.drop(it); }
  pose(it, lift = 0) {
    const g = this.groups.get(it), d = M[it.t];
    if (it.m) { it.m === 'b' ? g.position.set(it.x, it.y, -3.56 + lift) : g.position.set(it.m === 'l' ? -this.HX + .05 + lift : this.HX - .05 - lift, it.y, it.x); g.rotation.y = it.m === 'b' ? 0 : it.m === 'l' ? Math.PI / 2 : -Math.PI / 2; }
    else { g.position.set(it.x, (d.cat === 'tapis' ? .014 + this.deco.items.indexOf(it) * .0012 : 0) + lift, it.z); g.rotation.y = it.r * Math.PI / 2; }
  }
  rect(it) { const d = M[it.t], q = it.r % 2, w = (q ? d.d : d.w) / 2, h = (q ? d.w : d.d) / 2; return [it.x - w, it.z - h, it.x + w, it.z + h]; }
  solids(but) { return this.deco.items.filter(i => i !== but && !i.m && M[i.t].cat !== 'tapis'); }
  clampItem(it) {
    const d = M[it.t];
    if (it.m) { const a = this.murx(it.m) - d.w / 2; it.x = Math.min(a, Math.max(-a, it.x)); it.y = Math.min(3.45 - d.h / 2, Math.max(.95 + d.h / 2, it.y)); return; }
    const q = it.r % 2, w = (q ? d.d : d.w) / 2, h = (q ? d.w : d.d) / 2; it.x = Math.min(this.X - w, Math.max(-this.X + w, it.x)); it.z = Math.min(Z1 - h, Math.max(Z0 + h, it.z));
  }
  // Renvoie null si la place convient, sinon la raison du refus.
  refuse(it) {
    const d = M[it.t], hit = (a, b) => a[0] < b[2] - .02 && a[2] > b[0] + .02 && a[1] < b[3] - .02 && a[3] > b[1] + .02;
    if (d.cat === 'tapis') return null;
    if (it.m) {
      if (it.t === 'guirlande') return null; const box = (x, y, w, h) => [x - w / 2, y - h / 2, x + w / 2, y + h / 2], me = box(it.x, it.y, d.w, d.h), f = this.fenetres[it.m];
      if (f && hit(me, box(f[0], f[1], 1.8, 1.7))) return 'La fenêtre est déjà là.';
      return this.deco.items.some(o => o !== it && o.m === it.m && o.t !== 'guirlande' && hit(me, box(o.x, o.y, M[o.t].w, M[o.t].h))) ? 'Il y a déjà quelque chose ici.' : null;
    }
    const me = this.rect(it); if (this.solids(it).some(o => hit(me, this.rect(o)))) return 'Il y a déjà un meuble ici.';
    if (!this.etage && hit(me, [1.9, 2.9, 3.3, 3.9])) return 'Laisse l\'entrée libre.';
    return this.open(this.grid(it)) ? null : 'Laisse un passage pour les clients.';
  }
  grid(extra) {
    const g = new Uint8Array(this.NX * NZ), all = this.solids(extra); if (extra && !extra.m && M[extra.t].cat !== 'tapis') all.push(extra);
    for (const it of all) { const r = this.rect(it); for (let j = 0; j < NZ; j++) { const z = cellZ(j); if (z < r[1] - MARGE || z > r[3] + MARGE) continue; for (let i = 0; i < this.NX; i++) { const x = this.cellX(i); if (x > r[0] - MARGE && x < r[2] + MARGE) g[j * this.NX + i] = 1; } } }
    this._extra = extra; return g;
  }
  flood(g, from) { // distances depuis un point, en évitant les meubles
    const D = new Float32Array(this.NX * NZ).fill(1e9), q = []; const [a, b] = from; D[b * this.NX + a] = 0; q.push(b * this.NX + a);
    for (let h = 0; h < q.length; h++) { const k = q[h], i = k % this.NX, j = (k / this.NX) | 0, d = D[k]; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const u = i + x, v = j + y; if ((!x && !y) || u < 0 || v < 0 || u >= this.NX || v >= NZ) continue; const n = v * this.NX + u; if (g[n] || (x && y && (g[j * this.NX + u] || g[v * this.NX + i]))) continue; const e = d + (x && y ? 1.414 : 1); if (e < D[n] - .001) { D[n] = e; q.push(n); } } }
    return D;
  }
  open(g) {
    const D = this.flood(g, this.idx(...this.porte)), ok = ([x, z]) => { if (Math.abs(x) > this.BX || z < -3.5 || z > 3.6) return false; const [i, j] = this.idx(x, z); return !g[j * this.NX + i] && D[j * this.NX + i] < 1e8; }, all = this.solids(this._extra); if (this._extra && !all.includes(this._extra)) all.push(this._extra);
    if (this.etage && !ok(this.porte)) return false;
    return all.every(it => { const d = M[it.t]; if (!d.seats && !d.spots) return true; return it.t === 'banquette' ? d.seats.every(s => ok(this.world(it, s[0], .95))) : d.spots.some(s => ok(this.world(it, ...s))); });
  }
  map() { this.g = this.grid(); this.D = this.flood(this.g, this.idx(...this.porte)); this.reach = ([x, z]) => { if (Math.abs(x) > this.BX || z < -3.5 || z > 3.6) return false; const [i, j] = this.idx(x, z), k = j * this.NX + i; return !this.g[k] && this.D[k] < 1e8; }; }

  world(it, x, z) { const a = it.r * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); return [it.x + x * c + z * s, it.z - x * s + z * c]; }
  find(t) { return this.deco.items.find(i => i.t === t); }
  seat(t, i = 0) { const it = this.find(t), s = M[t].seats[i], [x, z] = this.world(it, s[0], s[2]); return { p: [x, s[1], z], rot: s[3] + it.r * Math.PI / 2 }; }
  spot(t, i = 0) { const it = this.find(t), d = M[t]; if (t === 'banquette') return this.world(it, d.seats[i][0], .95); const all = d.spots.map(s => this.world(it, ...s)); return all.find(this.reach) || all[0]; }

  // La caisse : où se tient le client (rang i dans la file) et où l'on se place pour encaisser.
  caisse(i = 0) {
    const it = this.find('comptoir'), ou = l => { const all = l.map(p => this.world(it, ...p)); return all.find(this.reach) || this.path(...all[0], ...all[0]).at(-1); };
    return { client: ou([[0, 1.1 + i * .8], [i % 2 ? 1.5 : -1.5, 1.1], [i % 2 ? -1.5 : 1.5, 1.1], [0, 1.6], [1.6, .2], [-1.6, .2]]), derriere: ou([[0, -.95], [.5, -.85], [-.5, -.85], [1.5, -.4], [-1.5, -.4], [1.55, .3], [-1.55, .3], [1, 1.2]]), centre: [it.x, it.z] };
  }
  near(x, z) { const [a, b] = this.idx(x, z); if (this.D[b * this.NX + a] < 1e8) return [a, b]; let best = null, m = 1e9; for (let j = 0; j < NZ; j++) for (let i = 0; i < this.NX; i++) if (this.D[j * this.NX + i] < 1e8) { const d = (this.cellX(i) - x) ** 2 + (cellZ(j) - z) ** 2; if (d < m) { m = d; best = [i, j]; } } return best || this.idx(...this.porte); }
  free(x, z) { const [i, j] = this.idx(x, z); return !this.g[j * this.NX + i]; }
  clear(a, b) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .08); for (let k = 0; k <= n; k++) if (!this.free(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n)) return false; return true; }
  path(x0, z0, x1, z1) {
    const s = this.near(x0, z0), e = this.near(x1, z1), D = this.flood(this.g, e), pts = []; let [i, j] = s;
    for (let n = 0; n < 400 && (i !== e[0] || j !== e[1]); n++) { pts.push([this.cellX(i), cellZ(j)]); let bi = i, bj = j, m = D[j * this.NX + i]; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const u = i + x, v = j + y; if (u < 0 || v < 0 || u >= this.NX || v >= NZ) continue; if (x && y && (this.g[j * this.NX + u] || this.g[v * this.NX + i])) continue; const d = D[v * this.NX + u]; if (d < m) { m = d; bi = u; bj = v; } } if (bi === i && bj === j) break; i = bi; j = bj; }
    const [a, b] = this.idx(x1, z1); pts.push(a === e[0] && b === e[1] ? [x1, z1] : [this.cellX(e[0]), cellZ(e[1])]);
    const out = []; let k = 0; if (this.free(x0, z0)) pts[0] = pts.length > 1 ? [x0, z0] : pts[0]; else out.push(pts[0]); // raccourcit en lignes droites
    while (k < pts.length - 1) { let n = pts.length - 1; while (n > k + 1 && !this.clear(pts[k], pts[n])) n--; out.push(pts[n]); k = n; } if (!out.length) out.push(pts[0]); return out;
  }

  // Cherche une place libre pour un nouveau meuble.
  place(t, prefer) {
    const d = M[t], it = { t }, list = [];
    if (d.cat === 'mural') { it.m = 'b'; for (const m of ['b', 'l', 'r']) for (const y of t === 'guirlande' ? [3.15] : [2.3, 1.8, 2.7]) for (let x = 0; x < this.murx(m); x += .25) for (const s of [1, -1]) list.push({ m, x: x * s, y }); }
    else { const [px, pz] = prefer || (d.cat === 'tapis' ? [.4, 1.4] : [-1, 1.6]); for (const r of [0, 3, 1, 2]) for (let x = Math.round((.55 - this.HX) * 4) / 4; x <= this.HX - .55; x += .25) for (let z = -3.25; z <= 3.25; z += .25) list.push({ x, z, r, k: Math.hypot(x - px, z - pz) + r * .4 }); list.sort((a, b) => a.k - b.k); }
    for (const { k, ...c } of list) { Object.assign(it, c); this.clampItem(it); if (!this.refuse(it) && !this.hidden(it)) { if (d.s) it.s = { ...d.s }; this.deco.items.push(it); this.show(it); this.map(); return it; } }
    return null;
  }
  // Un objet mural ne doit pas se retrouver derrière un miroir ou une étagère.
  hidden(it) {
    if (!it.m || it.t === 'guirlande') return false; const w = M[it.t].w / 2, tall = { poste1: 1, poste2: 1, poste3: 1, etagere: 1, palmier: 1, lampe: 1, paravent: 1, ascenseur: 1, vip: 1, grimoire: 1, deformant: 1, bambou: 1, gong: 1 };
    return this.solids().some(o => { if (!tall[o.t]) return false; const r = this.rect(o), gap = it.m === 'b' ? r[1] + 3.56 : it.m === 'l' ? r[0] + this.HX - .1 : this.HX - .1 - r[2], [a, b] = it.m === 'b' ? [r[0], r[2]] : [r[1], r[3]]; return gap < 1 && it.x + w > a && it.x - w < b; });
  }
  remove(it) { this.drop(it); this.deco.items = this.deco.items.filter(i => i !== it); this.map(); }
  // Plus la déco est variée, plus les pourboires montent.
  bonus() { return this.etage ? Math.min(3, this.charm() / 3 | 0) : this.charm() * 2; } // en %
  charm() { const kinds = new Set(this.deco.items.filter(i => M[i.t].cat !== 'poste').map(i => i.t)); return Math.min(20, kinds.size); }
}
