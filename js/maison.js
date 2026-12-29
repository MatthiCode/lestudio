// Les intérieurs à part : la maison du joueur, ses étages, et ceux du salon. Une seule petite scène,
// qu'on rebâtit selon le niveau où l'on se trouve.
import * as THREE from '../vendor/three.module.min.js';
import { mesh, rbox, cyl, sph } from './world.js?v=19';
import { build, Room } from './piece.js?v=19';
import { MURS, SOLS, tile } from './meubles.js?v=19';
import { ETAGES, colimacon } from './etages.js?v=19';
import { MAGASIN, vitrine } from './magasin.js?v=19';
import { Coque, LUMIERES } from './niveaux.js?v=19';
import { clamp, couche, lerp, reduceMotion } from './util.js?v=19';

export const MAISON0 = () => ({ n: 1, lit: 1, feu: 1, cuisine: 1, biblio: 0, bain: 0, mur: 'creme', sol: 'clair' });
// Ce qui s'améliore : prix pour passer au niveau suivant (à partir du niveau 0 ou 1).
export const TRAVAUX = [
  { k: 'n', de: 1, prix: [160, 380], nom: ['', 'Cabane', 'Cottage', 'Grande maison'], effet: 'Plus de place, et une plus belle façade.' },
  { k: 'lit', de: 1, prix: [60, 140], nom: ['', 'Petit lit', 'Lit douillet', 'Lit à baldaquin'], effet: 'Bien dormir : pourboires du lendemain +5 % par niveau.' },
  { k: 'feu', de: 1, prix: [70, 160], nom: ['', 'Poêle à bois', 'Cheminée', 'Grande cheminée'], effet: 'Se recueillir au coin du feu : clients plus patients, +10 % par niveau.' },
  { k: 'cuisine', de: 1, prix: [60, 150], nom: ['', 'Coin cuisine', 'Cuisine', 'Cuisine de chef'], effet: 'Un bon repas : pourboires +4 % par niveau.' },
  { k: 'biblio', de: 0, prix: [50, 80, 130], nom: ['Bibliothèque', 'Étagère à livres', 'Bibliothèque', 'Grande bibliothèque'], effet: 'De bons conseils à lire le soir.' },
  { k: 'bain', de: 0, prix: [90, 110, 180], nom: ['Baignoire', 'Baquet en bois', 'Baignoire', 'Bain à pattes dorées'], effet: 'Un bain moussant : clients plus patients, +5 % par niveau.' },
];
const LARG = [3.9, 4.7, 5.5], BORDS = ['#7e9f57', '#c9657a', '#5a7fc0'], OR = '#ffd166', BOIS = '#b98757';
const glow = c => new THREE.MeshBasicMaterial({ color: c });

function lit(g, n) {
  const c = ['#8ec7d8', '#ef9aa6', '#8d7bd0'][n - 1], b = n > 2 ? '#fff1dc' : BOIS;
  mesh(rbox(1.7, .34, 2.4, .08), b, 0, .24, 0, g); mesh(rbox(1.56, .26, 2.24, .12), '#fffaf0', 0, .5, 0, g); mesh(rbox(1.66, .26, 1.5, .12), c, 0, .56, .4, g); mesh(rbox(1.68, .12, .34, .06), '#fffaf0', 0, .64, -.26, g);
  mesh(rbox(1.7, [.9, 1.25, 1.5][n - 1], .14, .1), b, 0, [.5, .7, .8][n - 1], -1.18, g); for (const x of n > 1 ? [-.4, .4] : [0]) mesh(rbox(n > 1 ? .68 : 1, .18, .46, .09), '#fff', x, .7, -.8, g).rotation.x = .16;
  if (n > 1) { mesh(rbox(1.72, .4, .12, .08), b, 0, .4, 1.2, g); for (let i = 0; i < 3; i++) mesh(rbox(1.68, .03, .12, .01), '#fff1dc', 0, .69, .1 + i * .4, g); }
  if (n > 2) { for (const x of [-.82, .82]) for (const z of [-1.18, 1.18]) { mesh(cyl(.05, .06, 2.5, 10), b, x, 1.25, z, g); mesh(sph(.09, 12), OR, x, 2.55, z, g); } mesh(rbox(1.8, .1, 2.5, .04), c, 0, 2.42, 0, g); for (let i = 0; i < 6; i++) mesh(sph(.17, 12), i % 2 ? '#fff1dc' : c, -.75 + i * .3, 2.32, 1.24, g).scale.z = .4; }
}
function foyer(g, n) {
  if (n === 1) { mesh(cyl(.42, .48, .95, 20), '#4a4a58', 0, .62, .1, g); for (const s of [-1, 1]) mesh(cyl(.05, .04, .2, 8), '#33333d', s * .3, .1, .3, g); mesh(cyl(.5, .5, .08, 20), '#5b5b6b', 0, 1.12, .1, g); mesh(cyl(.13, .13, 2.4, 12), '#4a4a58', 0, 2.3, -.05, g); mesh(rbox(.5, .4, .08, .08), '#33333d', 0, .62, .55, g); mesh(cyl(.16, .12, .2, 14), '#d9566c', .12, 1.26, .1, g); return; }
  const w = n > 2 ? 2.5 : 1.9, c = n > 2 ? '#d8cfc4' : '#d08a6c', d = n > 2 ? '#c3b8ab' : '#bd7659';
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) mesh(rbox((w - 1.1) / 2, .32, .62, .06), (i + (s > 0)) % 2 ? c : d, s * (w / 2 - (w - 1.1) / 4), .17 + i * .33, .1, g);
  mesh(rbox(w, .32, .62, .06), c, 0, 1.46, .1, g); mesh(rbox(w + .3, .14, .8, .05), n > 2 ? '#fff7ea' : BOIS, 0, 1.68, .12, g); mesh(rbox(1.15, 1.32, .1, .02), '#33272a', 0, .66, -.12, g); mesh(rbox(w * .72, 1.7, .5, .08), n > 2 ? '#e6ded3' : '#d99a7a', 0, 2.55, 0, g); mesh(rbox(w + .1, .1, 1, .04), d, 0, .05, .3, g);
  for (const s of [-1, 1]) { mesh(cyl(.07, .07, .24, 12), '#fff1dc', s * (w / 2 - .2), 1.87, .15, g); mesh(sph(.045, 8), glow('#ffb84d'), s * (w / 2 - .2), 2.03, .15, g, false).scale.y = 1.6; }
  if (n > 2) { mesh(rbox(1.0, .74, .06, .03), OR, 0, 2.5, .28, g); mesh(rbox(.86, .6, .04, .02), '#a9e0ee', 0, 2.5, .31, g); mesh(sph(.16, 12), '#ffd84f', .2, 2.6, .33, g).scale.z = .2; mesh(rbox(.86, .2, .03, .02), '#8fcf63', 0, 2.31, .33, g); for (let i = 0; i < 7; i++) mesh(sph(.1, 8), i % 2 ? '#5cab6a' : '#ef7d8e', -1.1 + i * .37, 1.6 - Math.abs(Math.sin(i * 1.05)) * .14, .5, g); }
}
function fauteuil(g, n) { const c = ['#e2a35c', '#ef9aa6', '#8d7bd0'][n - 1]; mesh(rbox(.95, .4, .9, .14), c, 0, .28, 0, g); mesh(rbox(.95, .95, .28, .14), c, 0, .72, -.38, g); for (const s of [-1, 1]) mesh(rbox(.22, .4, .85, .1), c, s * .48, .52, .02, g); mesh(rbox(.62, .14, .62, .07), '#fff1dc', 0, .5, .05, g); if (n > 1) { mesh(rbox(.42, .36, .14, .07), '#ffd98a', .1, .78, -.18, g).rotation.set(-.2, 0, .2); } if (n > 2) mesh(sph(.42, 20), c, .1, .2, .95, g).scale.set(1, .55, .8); }
function cuisine(g, n) {
  const c = ['#d9b48a', '#8fc7b8', '#5b6fa8'][n - 1], w = n > 2 ? 2.1 : 1.8; mesh(rbox(w, .9, .72, .07), c, 0, .45, 0, g); mesh(rbox(w + .1, .1, .8, .04), n > 1 ? '#fffaf0' : BOIS, 0, .94, 0, g);
  mesh(rbox(.66, .6, .05, .05), '#4a4a58', -.45, .46, .36, g); mesh(rbox(.46, .32, .03, .03), glow('#ffb45c'), -.45, .44, .39, g, false); for (const x of [-.62, -.28]) mesh(cyl(.13, .13, .03, 18), '#4a4a58', x, 1.0, .05, g); mesh(cyl(.2, .17, .24, 20), ['#c98b58', '#d9566c', OR][n - 1], -.6, 1.13, .02, g); mesh(cyl(.17, .17, .02, 18), '#f0a94e', -.6, 1.25, .02, g);
  mesh(rbox(.44, .04, .3, .02), '#c98b58', .5, 1.01, .05, g); mesh(sph(.09, 12), '#e4574c', .42, 1.09, .05, g); mesh(sph(.08, 12), '#8fcf63', .58, 1.08, .1, g);
  mesh(rbox(w, .08, .34, .03), n > 1 ? '#fffaf0' : BOIS, 0, 2.0, -.2, g); ['#ef7d8e', '#ffd166', '#6fc3df', '#8fcf63', '#b48bf0'].slice(0, 2 + n).forEach((k, i) => { mesh(cyl(.09, .1, .24, 14), k, -.7 + i * .33, 2.16, -.18, g); mesh(cyl(.1, .1, .04, 14), '#fff7ea', -.7 + i * .33, 2.3, -.18, g); });
  if (n > 1) for (const s of [-.2, .3]) mesh(rbox(.42, .5, .03, .03), '#fffaf0', .3 + s, .45, .37, g); if (n > 2) { mesh(rbox(.9, .5, .5, .1), '#d8dee3', -.45, 1.75, -.05, g); mesh(rbox(.3, 1, .3, .06), '#d8dee3', -.45, 2.4, -.15, g); mesh(rbox(.62, 1.9, .7, .1), '#fff7ea', w / 2 + .4, .95, 0, g); mesh(rbox(.05, .4, .06, .02), OR, w / 2 + .2, 1.2, .37, g); }
}
function biblio(g, n) {
  const w = [1.1, 1.5, 2.1][n - 1], k = [3, 4, 5][n - 1], h = .2 + k * .44, L = ['#ef7d8e', '#ffd166', '#6fc3df', '#8fcf63', '#b48bf0', '#e58a55', '#4f7fc0'];
  for (const s of [-1, 1]) mesh(rbox(.08, h, .42, .03), BOIS, s * w / 2, h / 2, 0, g); mesh(rbox(w, h, .05, .02), '#a27243', 0, h / 2, -.18, g); mesh(rbox(w + .16, .08, .48, .03), BOIS, 0, h, 0, g);
  for (let j = 0; j < k; j++) { mesh(rbox(w, .06, .4, .02), BOIS, 0, .1 + j * .44, 0, g); for (let i = 0, x = -w / 2 + .12; x < w / 2 - .1; i++) { const e = .07 + ((i * 7 + j * 3) % 3) * .025, q = .24 + ((i * 5 + j) % 4) * .03; if ((i + j * 2) % 6 !== 5) mesh(rbox(e, q, .26, .015), L[(i * 3 + j) % 7], x + e / 2, .13 + j * .44 + q / 2, .02, g); x += e + .012; } }
  if (n > 1) { mesh(sph(.15, 14), '#6fc3df', w / 2 - .25, h + .22, 0, g); mesh(cyl(.09, .11, .06, 14), OR, w / 2 - .25, h + .06, 0, g); }
}
function bain(g, n) {
  const c = ['#b98757', '#fff7ea', '#fff7ea'][n - 1]; mesh(rbox(1.15, .62, 1.9, .3), c, 0, n > 1 ? .5 : .36, 0, g); mesh(rbox(.95, .1, 1.68, .05), '#a8e3f2', 0, n > 1 ? .8 : .66, 0, g);
  if (n === 1) for (const y of [.2, .55]) mesh(rbox(1.18, .07, 1.93, .03), '#8a5a3c', 0, y, 0, g); else for (const s of [-1, 1]) for (const z of [-.7, .7]) mesh(sph(.12, 12), n > 2 ? OR : '#c9c2d0', s * .4, .13, z, g);
  mesh(cyl(.04, .04, .6, 10), n > 2 ? OR : '#c9c2d0', 0, 1, -.98, g); mesh(cyl(.04, .04, .3, 10), n > 2 ? OR : '#c9c2d0', 0, 1.28, -.84, g).rotation.x = Math.PI / 2;
  for (let i = 0; i < 6 + n * 3; i++) mesh(sph(.12 + (i % 3) * .05, 12), '#ffffff', Math.sin(i * 2.4) * .34, n > 1 ? .88 : .74, Math.cos(i * 1.7) * .68, g); if (n > 1) { mesh(sph(.1, 12), OR, .3, n > 1 ? .98 : .86, .55, g); mesh(sph(.065, 10), OR, .3, 1.1, .6, g); }
}

export class Maison {
  constructor(save, SC) {
    this.save = save; this.SC = SC; const S = this.scene = new THREE.Scene(); S.background = new THREE.Color(); this.cam = new THREE.PerspectiveCamera(26, 1, .1, 90);
    this.hemi = new THREE.HemisphereLight('#fff1dc', '#d0ab86', 2); const L = this.sun = new THREE.DirectionalLight('#fff0d6', 2); L.position.set(-3.5, 8, 7); L.castShadow = true; L.shadow.mapSize.set(1024, 1024); Object.assign(L.shadow.camera, { left: -8, right: 8, top: 7, bottom: -6, near: 1, far: 22 }); L.shadow.bias = -.0006; L.shadow.normalBias = .03; L.shadow.radius = 5;
    this.feu = new THREE.PointLight('#ffb067', 5, 8, 1.2); S.add(this.hemi, L, L.target, this.feu); this.g = new THREE.Group(); S.add(this.g); this.look = new THREE.Vector3(0, 1, 0); this.dist = 0; this.noir = 0; this.nuit = 0; this.vitre = glow('#c8effa'); this.jourC = new THREE.Color('#c8effa'); this.nuitC = new THREE.Color('#31487f'); this.fonds = [new THREE.Color('#f3dcc0'), new THREE.Color('#2a2440')]; this.fait = ''; this.niv = 'rdc'; this.P = {}; this.hx = LARG[0];
  }
  get m() { return this.save.maison ||= MAISON0(); }
  get E() { return this.niv === 'magasin' ? MAGASIN : ETAGES[this.niv]; }
  // Un étage du salon ou le magasin : une vraie pièce, avec ses meubles posés.
  get enSalle() { const l = this.E?.lieu; return l === 'salon' || l === 'magasin'; }
  // La pièce d'un étage du salon, aménagée par le joueur (rien pour les pièces de la maison).
  get piece() { return this.enSalle ? this.salle : null; }
  a(k) { return !!this.save.etages?.[k]; }
  // On change d'étage : la caméra repart de zéro.
  aller(niv) { this.niv = niv; this.dist = 0; this.look.set(0, 1, 0); this.batir(); }
  // Papier peint et sol de la pièce où l'on est.
  get look0() { const E = this.E; return E ? { mur: E.mur, sol: E.sol, ...this.save.murs?.[this.niv] } : this.m; }
  peindre(k, id) { if (this.E) ((this.save.murs ||= {})[this.niv] ||= {})[k] = id; else this.m[k] = id; }
  escalier() { return { x: this.hx - .72, z: -.95, b: [.5, .5], ou: [this.hx - 1.6, -.32], f: g => colimacon(g, BOIS), n: 1 }; }
  // Place de chaque meuble : position, orientation, encombrement (demi-largeurs), et où l'on se tient.
  plan() {
    const m = this.m, hx = this.hx = this.E?.hx || LARG[m.n - 1]; if (this.E) { const P = { ...this.E.plan(this, hx), escalier: this.escalier() }; for (const k in P) P[k].n ??= 1; return P; }
    const etages = Object.keys(ETAGES).some(k => ETAGES[k].lieu === 'maison' && this.a(k)); return {
      ...(etages ? { escalier: this.escalier() } : {}),
      lit: { x: -hx + 1.05, z: -1.65, b: [.95, 1.3], ou: [-hx + 2.35, -1.1], f: lit, n: m.lit }, foyer: { x: 0, z: -2.72, b: [m.feu > 1 ? 1.25 : .55, .6], ou: [0, -1.5], f: foyer, n: m.feu }, fauteuil: { x: 1.55, z: -1.35, r: -.75, b: [.55, .55], ou: [.95, -.45], f: fauteuil, n: m.feu },
      cuisine: { x: hx - (m.cuisine > 2 ? 1.75 : 1.05), z: -2.55, b: [m.cuisine > 2 ? 1.1 : .95, .5], ou: [hx - 1.5, -1.65], f: cuisine, n: m.cuisine }, biblio: { x: -hx + .3, z: 1.2, r: Math.PI / 2, b: [.35, 1], ou: [-hx + 1.1, 1.2], f: biblio, n: m.biblio }, bain: { x: hx - .85, z: 1.25, b: [.65, 1.05], ou: [hx - 1.85, 1.25], f: bain, n: m.bain }, vase: { x: -hx + 2.2, z: -2.62, b: [.35, .35], ou: [-hx + 2.35, -1.75], f: (g) => this.vase(g), n: 1 },
    };
  }
  // Sur la petite table : les fleurs cueillies aujourd'hui.
  vase(g) { mesh(cyl(.34, .3, .08, 24), BOIS, 0, .66, 0, g); mesh(cyl(.05, .05, .64, 10), BOIS, 0, .33, 0, g); mesh(cyl(.2, .24, .05, 18), BOIS, 0, .03, 0, g); mesh(cyl(.1, .13, .28, 16), '#6fc3df', 0, .84, 0, g); const n = 1 + (this.save.fleurs || 0); for (let i = 0; i < n; i++) { const a = i * 2.4, d = i ? .13 : 0, x = Math.cos(a) * d, z = Math.sin(a) * d, y = 1.25 - d; mesh(cyl(.014, .014, .34, 6), '#5cab4a', x * .7, y - .16, z * .7, g); for (let k = 0; k < 5; k++) mesh(sph(.055, 8), ['#ff8fa3', '#b48bf0', '#fff', '#ffb45c'][i % 4], x + Math.cos(k * 1.257) * .065, y, z + Math.sin(k * 1.257) * .065, g); mesh(sph(.045, 8), '#ffd84f', x, y + .03, z, g); } }
  // Un étage du salon : une coque et une pièce, comme au rez-de-chaussée. Il grandit avec le salon.
  batirSalle() {
    const E = this.E, mag = this.niv === 'magasin'; if (mag && this.salle?.etage.k === 'magasin') return; const d = mag ? vitrine(this.save.deco.modeles || []) : this.save.niveaux[this.niv]; if (this.salle?.deco === d) return; this.fermerSalle(); this.vider(); this.fait = ''; this.P = {}; this.meubles = {}; this.murs = []; this.flammes = []; this.anime = null;
    const r = this.salle = new Room(this.scene, new Coque(this.scene, E, this.vitre), d, { ...E, k: this.niv }, () => this.save.album.filter(p => p.n >= 5 && p.img)); while (!mag && (d.taille || 0) < (this.save.deco.taille || 0)) r.agrandir(); this.hx = r.hx; this.eclairage();
  }
  eclairage() { const E = this.E, d = this.salle.deco; this.feu.color.set(LUMIERES[d.lum || 0]); this.feu.position.set(0, 2.6, 1); this.fonds[0].set(E.dehors ? '#a9e0ee' : E.rang < 0 ? '#b9a08c' : '#f3dcc0'); this.fonds[1].set(E.dehors ? '#1d2c57' : '#2a2440'); this.teinteL = new THREE.Color('#fff1dc').lerp(this.feu.color, d.lum ? .5 : .15); }
  fermerSalle() { if (!this.salle) return; this.salle.fermer(); this.salle.W.fermer(); this.salle = null; }
  vider() { this.g.traverse(o => { if (!o.isMesh && !o.isPoints) return; o.geometry.dispose(); if (o.material.map) { o.material.map.dispose(); o.material.dispose(); } else if (o.material.vertexColors || o.isPoints || o.material.transparent) o.material.dispose(); }); this.g.clear(); }
  batir() {
    if (this.enSalle) return this.batirSalle(); this.fermerSalle();
    const m = this.m, E = this.E, s0 = this.save, sig = JSON.stringify([this.niv, m, s0.fleurs, s0.etages, s0.murs?.[this.niv], s0.toiles, s0.graine?.n, s0.bricole]); if (sig === this.fait) return; this.fait = sig; this.vider();
    const P = this.P = this.plan(), hx = this.hx, w = hx * 2, G = this.g, L0 = this.look0, papier = MURS.find(p => p.id === L0.mur) || MURS[0], sol = SOLS.find(p => p.id === L0.sol) || SOLS[0], bord = E ? E.bord : BORDS[m.n - 1], ouvert = E?.dehors;
    const plan = (a, b, p) => { const t = new THREE.CanvasTexture(tile(p)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(a * p.n, b * p.n); t.anisotropy = 8; return mesh(new THREE.PlaneGeometry(a, b), new THREE.MeshLambertMaterial({ map: t }), 0, 0, 0, G, false); };
    const s = plan(w, 6.2, sol); s.rotation.x = -Math.PI / 2; s.position.set(0, .005, 0); if (!ouvert) plan(w, 3.2, papier).position.set(0, 1.6, -3.1); if (!ouvert) for (const k of [-1, 1]) { const c = plan(6.2, 3.2, papier); c.position.set(k * hx, 1.6, 0); c.rotation.y = -k * Math.PI / 2; }
    G.add(build({ build: g => {
      mesh(rbox(w + .6, .3, 6.8, .12), '#c9895a', 0, -.16, 0, g); E?.decor?.(g, this);
      if (ouvert) { // sur le toit : une balustrade à la place des murs
        for (let i = 0; i <= w / .45; i++) mesh(cyl(.045, .06, .75, 8), '#fff7ea', -hx + .05 + i * .45, .4, -3.1, g); mesh(rbox(w + .3, .1, .2, .04), bord, 0, .82, -3.1, g); for (const k of [-1, 1]) { for (let i = 0; i < 14; i++) mesh(cyl(.045, .06, .75, 8), '#fff7ea', k * hx, .4, -3.05 + i * .45, g); mesh(rbox(.2, .1, 6.3, .04), bord, k * hx, .82, 0, g); for (const z of [-3.1, 3.05]) mesh(sph(.14, 14), OR, k * hx, .98, z, g); } return;
      }
      mesh(rbox(w + .5, 3.3, .3, .08), '#fff1dc', 0, 1.6, -3.27, g); for (const k of [-1, 1]) { mesh(rbox(.3, 3.3, 6.4, .08), '#fff1dc', k * (hx + .17), 1.6, 0, g); mesh(rbox(.06, .22, 6.2, .02), '#fff7ea', k * (hx - .03), .12, 0, g); mesh(rbox(.5, .22, 6.7, .1), bord, k * (hx + .17), 3.35, 0, g); } mesh(rbox(w, .22, .06, .02), '#fff7ea', 0, .12, -3.07, g); mesh(rbox(w + .8, .22, .5, .1), bord, 0, 3.35, -3.27, g); const cave = E?.rang < 0;
      for (const x of cave ? [] : [E ? hx - 1.15 : -hx + 1.05]) { mesh(rbox(1.4, 1.1, .1, .12), '#fff7ea', x, 2.3, -3.05, g); mesh(rbox(1.2, .9, .06, .08), this.vitre, x, 2.3, -3.01, g, false); mesh(rbox(.06, .9, .05, .02), '#fff7ea', x, 2.3, -2.97, g); mesh(rbox(1.2, .06, .05, .02), '#fff7ea', x, 2.3, -2.97, g); for (const s of [-1, 1]) mesh(rbox(.3, 1.3, .1, .05), '#ef9aa6', x + s * .72, 2.28, -2.95, g); mesh(rbox(1.9, .08, .1, .03), BOIS, x, 2.95, -2.94, g); }
      if (cave) return;
      mesh(cyl(1.35, 1.35, .02, 40), E ? bord : '#ef9aa6', 0, .015, .75, g, false); mesh(cyl(1.15, 1.15, .02, 40), '#fff7ea', 0, .02, .75, g, false); mesh(cyl(.95, .95, .02, 40), E ? bord : '#f7c1c8', 0, .025, .75, g, false); if (!E) mesh(rbox(1.3, .05, .6, .03), '#7fc7c0', 0, .02, 2.75, g, false);
    } })); this.vitres = [];
    this.meubles = {}; this.murs = []; for (const k in P) { const p = P[k]; if (!p.n && !p.zero) continue; const o = build({ build: g => p.f(g, p.n) }); o.position.set(p.x, 0, p.z); o.rotation.y = p.r || 0; o.traverse(q => { q.userData.k = k; }); G.add(o); this.meubles[k] = o; if (!p.plat) this.murs.push([p.x - p.b[0], p.z - p.b[1], p.x + p.b[0], p.z + p.b[1]]); }
    this.anime = E?.vivant?.(G, this) || null; this.flammes = []; this.feu.color.set(E?.lum[0] || '#ffb067'); this.fonds[0].set(E?.fond?.[0] || (ouvert ? '#a9e0ee' : E?.rang < 0 ? '#b9a08c' : '#f3dcc0')); this.fonds[1].set(E?.fond?.[1] || (ouvert ? '#1d2c57' : '#2a2440')); if (E) return this.feu.position.set(...E.lum[2]);
    // Les flammes dansent dans le foyer.
    this.flammes = [['#ff8a3c', .2, 0], ['#ffb84d', .14, .03], ['#fff0a8', .08, .06]].map(([c, r, z], i) => { const f = mesh(new THREE.ConeGeometry(r, r * 2.6, 12), glow(c), 0, (m.feu > 1 ? .42 : .6) - i * .03, -2.72 + (m.feu > 1 ? .2 : .6) + z, G, false); if (m.feu < 2) f.scale.setScalar(.6); return f; });
    if (m.feu > 1) for (const s of [-1, 1]) mesh(cyl(.08, .08, .7, 10), '#7a4b2c', 0, .16, -2.5, G).rotation.set(0, s * .3, Math.PI / 2);
    this.feu.position.set(0, 1, -1.5);
  }
  // Au sous-sol ou sur le toit, la lumière n'est pas la même.
  libre(x, z) { const s = this.piece; if (s) return Math.abs(x) < s.hx - .3 && z > -3.4 && z < 3.5 && s.free(x, z); return Math.abs(x) < this.hx - .3 && z > -2.8 && z < 2.9 && !this.murs.some(r => x > r[0] - .2 && x < r[2] + .2 && z > r[1] - .2 && z < r[3] + .2); }
  direct(a, b) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .1); for (let k = 1; k < n; k++) if (!this.libre(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n)) return false; return true; }
  pres(x, z) { if (this.piece) return this.piece.path(x, z, x, z)[0]; x = clamp(x, .35 - this.hx, this.hx - .35); z = clamp(z, -2.75, 2.85); for (let r = 0; r < 3; r += .15) for (let a = 0; a < 12; a++) { const u = x + Math.cos(a * .5236) * r, v = z + Math.sin(a * .5236) * r; if (this.libre(u, v)) return [u, v]; } return [0, 1.5]; }
  chemin(x0, z0, x1, z1) { const s = this.piece; if (s) return s.path(x0, z0, clamp(x1, .4 - s.hx, s.hx - .4), clamp(z1, -3.4, 3.4)); const b = this.pres(x1, z1), a = this.pres(x0, z0), tete = this.libre(x0, z0) ? [] : [a]; if (this.direct(a, b)) return [...tete, b]; const v = [[0, .6], [0, -.9], [this.hx - 2.1, -.4], [-this.hx + 2.4, .3], [-1, 1.8], [1, 1.8]].filter(p => this.direct(a, p) && this.direct(p, b)).sort((p, q) => Math.hypot(p[0] - a[0], p[1] - a[1]) + Math.hypot(p[0] - b[0], p[1] - b[1]) - Math.hypot(q[0] - a[0], q[1] - a[1]) - Math.hypot(q[0] - b[0], q[1] - b[1]))[0]; return v ? [...tete, v, b] : [...tete, [0, .6], b]; }
  // Caméra, lumière du feu, jour ou nuit. `pres` : on se rapproche du feu pour se recueillir.
  update(dt, t, qui, nuit, proche, dort, assis) {
    const k = reduceMotion ? 1 : 1 - Math.exp(-dt * 2.4), a = innerWidth / innerHeight, cam = this.cam, tall = a < 1.05, large = this.hx * 2 + 1; this.noir = lerp(this.noir, dort ? 1 : 0, Math.min(1, dt * 1.6)); const n = nuit;
    let z = clamp(large / 2 / Math.tan(13 * Math.PI / 180) / a, couche() ? 14 : 15.5, tall ? 25 : 30); const C = this.cine; if (C) z *= C.d * (tall ? .9 : 1); else if (proche) z *= tall ? .62 : .6; else if (assis) z *= .82; this.dist = this.dist ? lerp(this.dist, z, k) : z;
    const demi = this.dist * Math.tan(13 * Math.PI / 180) * a, mx = Math.max(0, this.hx + .5 - demi); this.look.x = lerp(this.look.x, C ? C.x : proche ? 1 : clamp(qui.x, -mx, mx), k * 1.4 > 1 ? 1 : k * 1.4); this.look.y = lerp(this.look.y, C ? C.y : tall && !proche ? .7 : .95, k); this.look.z = lerp(this.look.z, C ? C.z : proche ? -1.6 : qui.z * (couche() ? .3 : .12), k);
    cam.aspect = a; cam.position.set(this.look.x, this.look.y + Math.sin(.46) * this.dist, this.look.z + Math.cos(.46) * this.dist); cam.lookAt(this.look); cam.updateProjectionMatrix();
    this.lumiere(dt, t, n);
  }
  lumiere(dt, t, n) {
    const o = 1 - this.noir * .72;
    const v = .85 + Math.sin(t * 11) * .08 + Math.sin(t * 17.3) * .07; const E = this.E, S = this.piece, bas = E?.rang < 0, h = bas ? .35 : n, cave = S ? [1, .84, .66][S.deco.amb || 0] : 1 - (E?.sombre || 0); this.anime?.(t, dt, n); if (S) { S.vivre(t, dt, n); S.W.vie?.(t, dt, n); } this.feu.intensity = S ? (3 + 2.2 * (S.deco.amb || 0) + (bas ? 2 : 5 * n)) : E ? (bas ? E.lum[1] : E.lum[1] * (.4 + 2 * n)) * (1 + Math.sin(t * 2.1) * .05) : (3 + 7 * n) * v * (1 - this.noir * .5); this.hemi.intensity = lerp(2.15, 1.45, h) * o * cave; this.sun.intensity = lerp(1.9, .95, h) * o * cave; if (S) { this.hemi.color.copy(this.teinteL); if (E.dehors && n > .5) this.hemi.color.set('#b9c0ff'); } else this.hemi.color.set(this.niv === 'grotte' ? '#d9ccff' : !bas && n > .5 ? '#e6d6ff' : '#fff1dc'); this.vitre.color.copy(this.jourC).lerp(this.nuitC, n); this.scene.background.copy(this.fonds[0]).lerp(this.fonds[1], bas ? 0 : Math.max(n, this.noir));
    this.flammes.forEach((f, i) => { const s = (this.m.feu > 1 ? 1 : .6); f.scale.set(s * (1 + Math.sin(t * 9 + i * 2) * .12), s * (1 + Math.sin(t * 13 + i) * .2), s); f.rotation.z = Math.sin(t * 7 + i) * .12; });
  }
}
