// Dehors : la rue du village, ses boutiques, ses passants et ses fleurs à cueillir.
import * as THREE from '../vendor/three.module.min.js';
import { mesh, rbox, cyl, sph, tex, mat } from './world.js?v=15';
import { build } from './piece.js?v=15';
import { M, MEUBLES } from './meubles.js?v=15';
import { CLIENTS } from './data.js?v=15';
import { Character } from './character.js?v=15';
import { creer } from './perso.js?v=15';
import { rivage, PLAGE, QUAI } from './ile.js?v=15';
import { seeded, rand, pick, shuffle } from './util.js?v=15';

export const SEUIL = [2.6, 5], OUEST = -37.6, EST = 41, MAISON = 34.5;
const KIOSQUE = -24, FONTAINE = 24.5, BANCS = [-20.8, 20.8, 29.6], BACS = [[-13.6, '#ff8fa3'], [-20.2, '#ffd84f'], [12.9, '#b48bf0'], [19.6, '#ff8fa3']];
// Ce qu'on peut faire dans la rue : s'asseoir sur les bancs, sentir les bacs fleuris.
export const RUE = [...BANCS.map(x => ({ k: 'banc', x, z: 5.1, y: 1.3, siege: [x, .19, 5.12], ou: [x, 6.3] })), ...BACS.map(([x]) => ({ k: 'bac', x, z: 3.9, y: 1.4, ou: [x, 4.75] }))];
export const VENDEURS = {
  colette: { nom: 'Colette', voix: 1.3, x: -16.1, z: 4.75, look: { peau: '#f3c39d', coupe: 'bol', texture: 'boucle', cheveux: '#e2604f', cHaut: '#fff7ea', tablier: '#e4574c', cBas: '#7a5a43', cPieds: '#3b3b46', yeux: '#5b8a4a', cils: 1, joues: 2, bouche: 'dents', tete: 'bandeau', cTete: '#fff7ea' } },
  basile: { nom: 'Basile', voix: .7, x: 15.4, z: 4.75, look: { peau: '#9c6440', coupe: 'brosse', texture: 'crepu', cheveux: '#dcd8d2', cHaut: '#3f6ea8', tablier: '#ffce54', cBas: '#46607d', cPieds: '#7a5a43', yeux: '#3a2418', cils: 0, sourcil: 1.6, barbe: 'tout', lunettes: 'rondes', cLunettes: '#3b3b46' } },
};
const enseigne = (g, t, c, x, y, z, w) => { mesh(rbox(w, .95, .2, .16), c, x, y, z, g); const m = new THREE.MeshLambertMaterial(); m.map = tex(512, 128, k => { k.fillStyle = c; k.fillRect(0, 0, 512, 128); k.fillStyle = '#fff7ea'; k.font = '700 76px "Baloo 2", Nunito, sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(t, 256, 70); }); mesh(new THREE.PlaneGeometry(w - .2, .8), m, x, y, z + .11, g, false); };
function boutique(g, x, titre, mur, toit, store, dedans) { // façade tournée vers la rue
  const z = 1.4, f = z + 1.75; mesh(rbox(5.4, 3.5, 3.5, .2), mur, x, 1.75, z, g); mesh(rbox(5.9, .4, 4, .18), toit, x, 3.6, z, g); mesh(new THREE.ConeGeometry(3.3, 1.4, 4).rotateY(Math.PI / 4).scale(1.18, 1, .78), toit, x, 4.45, z, g);
  mesh(rbox(1.1, 2.1, .12, .1), '#a56b45', x + 1.8, 1.05, f, g); mesh(rbox(.75, .8, .08, .08), '#c8effa', x + 1.8, 1.5, f + .05, g); mesh(sph(.06, 8), '#ffd166', x + 1.42, 1, f + .1, g);
  mesh(rbox(3, 1.5, .12, .1), '#fff7ea', x - .75, 1.6, f, g); mesh(rbox(2.75, 1.25, .08, .08), '#c8effa', x - .75, 1.6, f + .05, g); mesh(rbox(3.1, .14, .5, .05), '#c98b58', x - .75, .82, f + .2, g); dedans(g, x - .75, .9, f + .25);
  for (let i = 0; i < 9; i++) { const s = mesh(rbox(.6, .08, 1.1, .03), store[i % 2], x - 2.4 + i * .6, 2.62, f + .5, g); s.rotation.x = .38; mesh(cyl(.3, .3, .07, 12), store[i % 2], x - 2.4 + i * .6, 2.42, f + 1, g).rotation.x = Math.PI / 2; }
}
const fleur = (g, x, z, c, s = 1) => { mesh(cyl(.03, .03, .4 * s, 5), '#5cab4a', x, .2 * s, z, g, false); for (let k = 0; k < 5; k++) mesh(sph(.1 * s, 8), c, x + Math.cos(k * 1.257) * .11 * s, .44 * s, z + Math.sin(k * 1.257) * .11 * s, g, false); mesh(sph(.08 * s, 8), '#ffd84f', x, .48 * s, z, g, false); };

function decor(g) {
  const r = seeded(44); for (let i = 0; i < 54; i++) { const x = -34 + i * 1.5; if (x < -31.4 || (x > -14.6 && x < 21)) continue; mesh(cyl(.92, .92, .07, 16), i % 2 ? '#ead7a4' : '#e2cc95', x, -.035 + (i % 2) * .02, 7.3 + Math.sin(i) * .25, g, false).scale.z = .8; }
  for (const x of [-16.1, 15.4, KIOSQUE, FONTAINE, MAISON]) for (let i = 0; i < 2; i++) mesh(cyl(.75, .75, .07, 16), i ? '#ead7a4' : '#e2cc95', x, -.03, 5.3 + i, g, false);
  boutique(g, -17, '', '#fff1d6', '#d98a4e', ['#e4574c', '#fff7ea'], (h, x, y, z) => { for (let i = 0; i < 4; i++) { const b = mesh(sph(.2, 10), i % 2 ? '#d99a4e' : '#e8b46a', x - 1.1 + i * .42, y + .1, z, h); b.scale.set(1, .65, .8); } for (let i = 0; i < 3; i++) { const b = mesh(cyl(.07, .07, .8, 8), '#dba055', x + .6 + i * .2, y + .32, z, h); b.rotation.z = .25; } });
  boutique(g, 16.3, '', '#e3f0e6', '#4f8fa8', ['#4fb6a8', '#fff7ea'], (h, x, y, z) => { mesh(cyl(.12, .16, .5, 10), '#8d6bc4', x - 1, y + .25, z, h); mesh(cyl(.3, .4, .26, 12), '#ffe9a8', x - 1, y + .6, z, h); mesh(rbox(.5, .5, .2, .05), '#e58a55', x - .1, y + .25, z, h); mesh(sph(.24, 10), '#6fc3df', x + .8, y + .24, z, h); });
  for (const [x, c] of BACS) { mesh(rbox(.8, .5, .8, .1), '#c98b58', x, .25, 3.9, g); mesh(sph(.42, 12), '#6dbb55', x, .75, 3.9, g); for (let k = 0; k < 5; k++) mesh(sph(.1, 8), c, x + Math.cos(k * 1.3) * .32, .9 + (k % 2) * .14, 3.9 + Math.sin(k * 1.3) * .32, g); }
  // Kiosque à musique et panneau d'affichage
  { const x = KIOSQUE, z = 1.6; mesh(cyl(2.7, 2.9, .5, 8), '#f3e3c8', x, .25, z, g); for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4; mesh(cyl(.09, .09, 2.6, 8), '#fff7ea', x + Math.cos(a) * 2.3, 1.8, z + Math.sin(a) * 2.3, g); } mesh(new THREE.ConeGeometry(3.2, 1.5, 8), '#5aa9c9', x, 3.8, z, g); mesh(cyl(2.85, 2.95, .25, 8), '#fff7ea', x, 3.1, z, g); mesh(sph(.2), '#ffd166', x, 4.65, z, g);
    for (const s of [-1, 1]) mesh(cyl(.07, .07, 1.9, 8), '#a56b45', x + s * .85, .95, 5, g); mesh(rbox(2, 1.15, .14, .08), '#c98b58', x, 1.4, 5, g); [['#fff7ea', -.6, .1], ['#ffd1d9', -.05, -.08], ['#cfe8ff', .5, .1]].forEach(([c, a, b]) => mesh(rbox(.44, .6, .04, .02), c, x + a, 1.4 + b, 5.09, g).rotation.z = b); }
  // Fontaine
  { const x = FONTAINE, z = 3; mesh(cyl(2.1, 2.3, .6, 28), '#d9d3de', x, .3, z, g); mesh(cyl(1.85, 1.85, .1, 28), '#8fdcf0', x, .58, z, g); mesh(cyl(.28, .4, 1.5, 14), '#c9c2d0', x, 1, z, g); mesh(cyl(1, .45, .3, 20), '#d9d3de', x, 1.75, z, g); mesh(cyl(.85, .85, .06, 20), '#8fdcf0', x, 1.9, z, g); mesh(sph(.25), '#d9d3de', x, 2.1, z, g); }
  // Bancs, réverbères, haies et arbres du fond
  for (const x of BANCS) { mesh(rbox(2, .14, .6, .05), '#c98b58', x, .55, 5.1, g); mesh(rbox(2, .5, .12, .05), '#c98b58', x, .95, 4.8, g).rotation.x = -.15; for (const s of [-1, 1]) mesh(rbox(.14, .55, .5, .04), '#7a5a43', x + s * .8, .27, 5.1, g); }
  for (const x of [-12, 11.7, 28.3, -28.3, 39.6]) { mesh(cyl(.07, .1, 2.7, 8), '#46607d', x, 1.35, 5.9, g); mesh(sph(.28, 12), '#fff0b8', x, 2.85, 5.9, g); mesh(new THREE.ConeGeometry(.36, .25, 10), '#46607d', x, 3.15, 5.9, g); }
  for (let i = 0; i < 71; i++) { const x = -34 + i * 1.16; if (x < -31) continue; const b = mesh(sph(.62 + r() * .15, 10), i % 3 ? '#74bf57' : '#86cc66', x, .22, 12.4 + r() * .4, g, false); b.scale.y = .75; if (i % 4 === 0) mesh(sph(.1, 6), '#ffb3c6', x, .72, 12.7, g, false); }
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) if (s > 0) mesh(sph(.9 + r() * .3, 10), i % 2 ? '#69b954' : '#7dc962', 43 + r() * .8, .5, 3 + i * 1.1, g);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const x = s * (13 + i * 2.5 + r()), z = -3.4 - r() * 5, k = 1.2 + r() * .5, c = pick2(r); if (x < -29.5) continue; mesh(cyl(.16 * k, .25 * k, 1.2 * k, 8), '#9a6a44', x, .6 * k, z, g); mesh(sph(.95 * k, 12), c[0], x, 1.8 * k, z, g); mesh(sph(.68 * k, 10), c[1], x - .5 * k, 1.6 * k, z + .3 * k, g); mesh(sph(.62 * k, 10), c[1], x + .5 * k, 2.1 * k, z + .1, g); }
  for (let i = 0; i < 16; i++) { const x = 38 + (i % 8) * 3 + r() * 2, z = i < 8 ? -2 - r() * 3 : -10 - r() * 14, k = 1.2 + r() * .7, c = pick2(r); mesh(cyl(.16 * k, .25 * k, 1.2 * k, 8), '#9a6a44', x, .6 * k, z, g); mesh(sph(.95 * k, 12), c[0], x, 1.8 * k, z, g); mesh(sph(.68 * k, 10), c[1], x - .5 * k, 1.6 * k, z + .3 * k, g); }
}
// La maison du joueur, vue de la rue : cabane, cottage, puis grande maison.
function facade(g, n, vitre, e = {}) {
  const z = 1.4, f = 3.1, w = [3.8, 4.8, 5.6][n - 1], h = [2.5, 2.8, 4.7][n - 1], mur = ['#ffe9c7', '#fff1dc', '#fdf3e4'][n - 1], toit = ['#7e9f57', '#c9657a', '#5a7fc0'][n - 1];
  mesh(rbox(w, h, 3.4, .2), mur, 0, h / 2, z, g); mesh(rbox(w + .5, .34, 3.9, .16), toit, 0, h + .05, z, g); mesh(new THREE.ConeGeometry(w * .68, n > 2 ? 1.7 : 1.5, 4).rotateY(Math.PI / 4).scale(1, 1, .8), toit, 0, h + .95, z, g);
  mesh(rbox(1.15, 2, .14, .12), '#fff7ea', 0, 1, f, g); mesh(rbox(.95, 1.85, .14, .1), ['#a56b45', '#4fb6a8', '#d9566c'][n - 1], 0, .95, f + .04, g); mesh(sph(.06, 10), '#ffd166', .32, .95, f + .15, g); mesh(rbox(1.5, .12, .8, .05), '#d9c3a0', 0, .03, f + .45, g);
  const fen = (x, y, s = 1) => { mesh(rbox(1 * s, 1 * s, .12, .1), '#fff7ea', x, y, f, g); mesh(rbox(.8 * s, .8 * s, .08, .06), vitre, x, y, f + .05, g, false); mesh(rbox(.05, .8 * s, .04, .02), '#fff7ea', x, y, f + .1, g); mesh(rbox(.8 * s, .05, .04, .02), '#fff7ea', x, y, f + .1, g); if (n > 1) { mesh(rbox(1.05 * s, .2, .28, .05), '#c98b58', x, y - .58 * s, f + .16, g); for (let i = 0; i < 4; i++) mesh(sph(.11, 8), ['#ff8fa3', '#ffd84f', '#b48bf0'][i % 3], x - .36 * s + i * .24 * s, y - .42 * s, f + .2, g); } };
  if (n === 1) fen(1.22, 1.45, .82); else for (const s of [-1, 1]) fen(s * w * .32, 1.5); if (n > 2) for (const x of [-1.75, 0, 1.75]) fen(x, 3.65, .95);
  if (n > 1) { mesh(rbox(.6, 1.5, .6, .08), '#d99a7a', -w * .28, h + 1.1, z - .3, g); mesh(rbox(.74, .16, .74, .05), '#fff1dc', -w * .28, h + 1.85, z - .3, g); for (let i = 0; i < 5; i++) { const s = mesh(rbox(.34, .07, .8, .03), i % 2 ? '#fff7ea' : toit, -.68 + i * .34, 2.3, f + .4, g); s.rotation.x = .35; } }
  mesh(cyl(.05, .05, .9, 8), '#8a5a3c', -w / 2 - .5, .45, 4.3, g); mesh(rbox(.34, .3, .5, .1), '#d9566c', -w / 2 - .5, 1, 4.3, g);
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const x = s * (w / 2 - .3 + i * .5); if (s < 0 && i === 1) continue; mesh(sph(.34, 10), i % 2 ? '#7dc962' : '#69b954', x, .3, 3.6, g); if (n > 1) mesh(sph(.1, 8), ['#ff8fa3', '#fff7ea', '#ffd84f'][i], x, .62, 3.75, g); }
  // Les étages achetés se voient de la rue.
  if (e.atelier) { mesh(rbox(1.5, 1.25, 1.2, .1), mur, w * .16, h + .72, z + 1.35, g); mesh(rbox(1.75, .16, 1.5, .06), toit, w * .16, h + 1.4, z + 1.4, g); mesh(rbox(1, .85, .1, .08), '#fff7ea', w * .16, h + .78, z + 1.96, g); mesh(rbox(.82, .67, .08, .06), vitre, w * .16, h + .78, z + 2.0, g, false); }
  if (e.observatoire) { const y = h + (n > 2 ? 1.75 : 1.65); mesh(rbox(1.9, .14, 1.7, .05), '#c98b58', 0, y, z, g); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) mesh(cyl(.04, .04, .5, 6), '#fff7ea', -.85 + i * .34, y + .3, z + s * .78, g); for (const s of [-1, 1]) mesh(rbox(1.9, .07, .09, .03), toit, 0, y + .56, z + s * .78, g); const t = mesh(cyl(.13, .15, .95, 14), '#5a7fc0', .1, y + .95, z, g); t.rotation.z = -.7; const b = mesh(cyl(.17, .17, .12, 14), '#ffd166', .43, y + 1.33, z, g); b.rotation.z = -.7; mesh(cyl(.05, .07, .7, 8), '#8a5a3c', 0, y + .4, z, g); }
  if (e.cave) { const x = w / 2 + 1.05; mesh(rbox(1.3, .5, 1.3, .08), '#cdbfae', x, .2, 2.9, g); const p = mesh(rbox(1.1, .1, 1.15, .04), '#8a5a3c', x, .52, 2.95, g); p.rotation.x = .22; for (const s of [-1, 1]) mesh(sph(.045, 8), '#ffd166', x + s * .12, .52, 3.35, g); }
  if (e.grotte) [[1.95, 3.5, .5, '#8fe6ff'], [2.15, 3.2, .75, '#b9a4ff'], [2.4, 3.55, .4, '#ff9fd6']].forEach(([x, q, k, c]) => mesh(new THREE.ConeGeometry(k * .22, k, 6), c, w / 2 + x, k / 2, q, g));
  if (n > 2) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) mesh(rbox(.13, .75, .13, .05), '#fff7ea', s * (3.3 + i * .55), .34, 5.2, g);
}
const pick2 = r => [['#69b954', '#7dc962'], ['#f7b3c6', '#fbcad7'], ['#5cab6a', '#6fbb78']][r() * 3 | 0];

export class Village {
  constructor(scene, W, SC, face) {
    this.scene = scene; this.SC = SC; this.face = face; const tout = new THREE.Group(), bords = [-99, -20.5, -11, 0, 11, 20.5, 31.5, 99]; decor(tout);
    this.g = new THREE.Group(); scene.add(this.g); for (let i = 1; i < bords.length; i++) this.g.add(build({ build: g => tout.children.filter(o => o.position.x >= bords[i - 1] && o.position.x < bords[i]).forEach(o => g.add(o)) })); // par tronçons : on ne dessine que ce qu'on voit
    this.passants = []; this.fleurs = []; this.vitre = new THREE.MeshBasicMaterial({ color: '#c8effa' }); this.vitres = [new THREE.Color('#c8effa'), new THREE.Color('#ffc766')]; this.W = W;
    this.quai = rivage(scene, W);
    this.pancartes = new THREE.Group(); scene.add(this.pancartes); this.pancarter(); this.vendeurs = {}; const goutte = new THREE.InstancedMesh(new THREE.SphereGeometry(.07, 6, 5), mat('#bfeefa'), 26), m4 = new THREE.Matrix4(); goutte.frustumCulled = false; scene.add(goutte);
    W.anim.push((dt, t) => { goutte.visible = this.visible; if (this.visible) { for (let i = 0; i < 26; i++) { const p = (t * .8 + i / 26 * 3) % 1, a = i * 2.4; goutte.setMatrixAt(i, m4.makeTranslation(FONTAINE + Math.cos(a) * p * 1.6, 2.2 + p * 1.7 - p * p * 3.3, 3 + Math.sin(a) * p * 1.6)); } goutte.instanceMatrix.needsUpdate = true; } });
  }
  pancarter() { this.pancartes.clear(); enseigne(this.pancartes, 'Boulangerie', '#e4574c', -17, 3.4, 3.62, 3.6); enseigne(this.pancartes, 'Brocante', '#3f8f86', 16.3, 3.4, 3.62, 3.2); }
  // Zone où l'on marche : la rue, et la pelouse devant le salon.
  libre(x, z) { if (x < PLAGE) return x > OUEST && Math.abs(z - QUAI) < .62; return x > OUEST && x < EST && z < 11.3 && (z >= 6.15 || (z > 4.5 && Math.abs(x) < 6.2) || (z > 4.45 && BACS.some(b => Math.abs(b[0] - x) < .75))); }
  maison(n, etages) { this.maisonG?.traverse(o => o.geometry?.dispose()); this.maisonG?.removeFromParent(); this.maisonG = build({ build: g => facade(g, n, this.vitre, etages) }); this.maisonG.position.x = MAISON; this.scene.add(this.maisonG); }
  rue(x0, z0, x1, z1) { if (x0 < PLAGE && x1 < PLAGE) return [[x1, QUAI]]; if (x0 < PLAGE) return [[PLAGE + .4, QUAI], ...this.rue(PLAGE + .4, QUAI, x1, z1)]; if (x1 < PLAGE) return [...this.rue(x0, z0, PLAGE + .4, QUAI), [x1, QUAI]]; return Math.abs(x1 - x0) > 1.5 && (z0 < 6.4 || z1 < 6.4 || Math.abs(x1 - x0) > 12) ? [[x0 + (x1 > x0 ? .8 : -.8), 7], [x1, 7], [x1, z1]] : [[x1, z1]]; }

  // Nouvelle journée : d'autres passants, d'autres fleurs, une autre affaire à la brocante.
  jour(n, occupes) {
    this.passants.slice().forEach(p => this.retirer(p)); const dispo = CLIENTS.filter(c => !occupes.includes(c)); this.reserve = shuffle(dispo); for (let i = 0; i < 2; i++) this.passer([-9, 11][i] + rand(-2, 2));
    this.fleurs.forEach(f => f.g.removeFromParent()); const r = seeded(n * 31 + 7); this.fleurs = Array.from({ length: 9 }, (_, i) => { const x = -25 + i * 7.8 + r() * 4 - 2, z = 8.9 + r() * 1.9, c = ['#ff6f91', '#b48bf0', '#ffffff', '#ff9f4a'][r() * 4 | 0], g = build({ build: g => { fleur(g, 0, 0, c, 1.5); fleur(g, .25, .15, c, 1.1); fleur(g, -.22, .12, c, 1.2); } }); g.position.set(x, 0, z); this.scene.add(g); return { x, z, g, c }; }).filter(f => this.libre(f.x, f.z) || (f.g.removeFromParent(), false));
    const l = MEUBLES.filter(m => m.price && m.cat !== 'poste' && m.id !== 'comptoir'), a = l[Math.floor(seeded(n * 97 + 3)() * l.length)]; this.affaire = { id: a.id, nom: a.name, prix: Math.max(5, Math.round(a.price * .5 / 5) * 5) };
  }
  // Quand on part en visite, on met de côté la rue du jour ; on la retrouve en rentrant.
  ranger() { const s = { passants: this.passants, fleurs: this.fleurs, reserve: this.reserve, affaire: this.affaire }; s.passants.forEach(p => p.actor.group.removeFromParent()); s.fleurs.forEach(f => f.g.removeFromParent()); this.passants = []; this.fleurs = []; return s; }
  rendre(s) { this.passants.slice().forEach(p => this.retirer(p)); this.fleurs.forEach(f => f.g.removeFromParent()); Object.assign(this, s); s.passants.forEach(p => this.scene.add(p.actor.group)); s.fleurs.forEach(f => this.scene.add(f.g)); }
  montrer(v) { this.passants.forEach(p => { p.actor.group.visible = v; }); }
  passer(x) { const c = this.reserve.shift(); if (!c) return; const a = new Character(c), z = rand(7, 8.4); a.group.scale.setScalar(this.SC); a.group.position.set(x, 0, z); this.scene.add(a.group); this.passants.push({ c, actor: a, but: null, pause: rand(1, 4) }); }
  retirer(p) { this.passants = this.passants.filter(q => q !== p); p.actor.dispose(); }
  ouvrir(oui) { // les marchands n'existent que quand on sort
    this.visible = oui; for (const k in VENDEURS) { let a = this.vendeurs[k]; if (oui && !a) { const v = VENDEURS[k]; a = this.vendeurs[k] = creer({ nom: v.nom, ...v.look }); a.group.scale.setScalar(this.SC); a.group.position.set(v.x, 0, v.z); this.scene.add(a.group); } if (a) a.group.visible = oui; }
  }
  update(dt, x, pause) {
    this.vitre.color.copy(this.vitres[0]).lerp(this.vitres[1], this.W.nuit); this.fleurs.forEach((f, i) => { if (!f.prise) f.g.rotation.z = Math.sin(performance.now() / 700 + i) * .05; });
    for (const p of this.passants) {
      const a = p.actor, g = a.group; g.visible = Math.abs(g.position.x - x) < 17; a.walk = 0;
      if (!pause) { if (p.but) { const dx = p.but[0] - g.position.x, dz = p.but[1] - g.position.z, d = Math.hypot(dx, dz), v = 1.5 * dt; if (d <= v) { p.but = null; p.pause = rand(2, 7); } else { g.position.x += dx / d * v; g.position.z += dz / d * v; a.walk = 1; this.face(g, dx, dz, dt); } } else if ((p.pause -= dt) <= 0) p.but = [Math.max(-27, Math.min(27, g.position.x + rand(4, 11) * (Math.random() < .5 ? -1 : 1))), rand(6.8, 8.6)]; }
      if (g.visible) a.update(dt);
    }
    if (this.visible) for (const k in this.vendeurs) { const a = this.vendeurs[k]; a.group.visible = Math.abs(a.group.position.x - x) < 15; if (a.group.visible) a.update(dt); }
  }
  cueillir(f) { this.fleurs = this.fleurs.filter(o => o !== f); f.g.removeFromParent(); f.g.traverse(o => o.geometry?.dispose()); }
}
