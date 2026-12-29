// Dehors : les boutiques, les maisons, les ponts, les passants et ce qu'on trouve en se promenant.
import * as THREE from '../vendor/three.module.min.js';
import { mesh, rbox, cyl, sph, tex, mat } from './world.js?v=19';
import { build } from './piece.js?v=19';
import { M, MEUBLES } from './meubles.js?v=19';
import { CLIENTS, PIGMENTS } from './data.js?v=19';
import { Character } from './character.js?v=19';
import { creer } from './perso.js?v=19';
import { rivage } from './ile.js?v=19';
import { Nature, percerTout } from './nature.js?v=19';
import { changer, chemin, dCote, dRive, dSente, joignable, libre, modeler, obstacle, oter, pente, PLACES, PONTS, sol, VOISINS } from './terrain.js?v=19';
import { seeded, rand, pick, shuffle } from './util.js?v=19';

const P = PLACES, [BX, BZ] = P.boulangerie, [RX, RZ] = P.brocante, [QX, QZ] = P.mobilier, [MX, MZ] = P.maison, [KX, KZ] = P.kiosque, [FX, FZ] = P.fontaine, [LX, LZ] = P.phare;
export const DEVANT = [MX, MZ + 4]; // devant la porte de la maison
export const PANNEAU = [KX - 2.6, KZ + 3.3];
const BANCS = [[-3.9, 9.6], [3.2, 18.6], [-33.6, -5.2], [-1.6, -18.5], [27.4, -19.4], [9.8, 19.8], [37, 6.3], [21.6, 11.6], [-13.2, -21.4]], BACS = [[BX + 3.6, BZ + 2.6, '#ff8fa3'], [-24.2, 4.8, '#ffd84f'], [RX - 3.6, RZ + 2.6, '#b48bf0'], [RX + 3.6, RZ + 2.6, '#ff8fa3'], [-4.9, 14.6, '#ffd84f'], [4.9, 12.6, '#b48bf0']], SOUCHES = [[-19.2, -20.9], [-15.9, -20.8]];
const LAMPES = [[-10.6, 5.7], [-17.4, 5.5], [-23.6, 6.3], [-30.3, 5.5], [-26, -8], [13.6, 5.6], [23.1, 6.3], [29.8, 7.2], [36.7, 7.6], [-5.2, 11.4], [5.4, 15], [10, -5.4], [13.6, -12.6], [-15.1, -16.6], [24, -.4], [28.8, -18.6], [25.4, 17], [-9.2, -21.6], [7.9, 19.4]];
// Ce qu'on peut faire en route : s'asseoir, sentir les bacs fleuris.
export const RUE = [...BANCS.map(([x, z]) => ({ k: 'banc', x, z, y: 1.3, siege: [x, .19, z + .02], ou: [x, z + 1.15] })), ...SOUCHES.map(([x, z]) => ({ k: 'souche', x, z, y: 1.1, siege: [x, .09, z + .05], ou: [x, z + 1] })), ...BACS.map(([x, z]) => ({ k: 'bac', x, z, y: 1.4, ou: [x, z + .95] }))];
export const VENDEURS = {
  colette: { nom: 'Colette', voix: 1.3, x: BX + .9, z: BZ + 3.3, look: { genre: 'f', peau: '#f3c39d', coupe: 'bol', texture: 'boucle', cheveux: '#e2604f', cHaut: '#fff7ea', tablier: '#e4574c', cBas: '#7a5a43', cPieds: '#3b3b46', yeux: '#5b8a4a', cils: 1, joues: 2, bouche: 'dents', tete: 'bandeau', cTete: '#fff7ea' } },
  basile: { nom: 'Basile', voix: .7, x: RX - .9, z: RZ + 3.3, look: { genre: 'm', peau: '#9c6440', coupe: 'brosse', texture: 'crepu', cheveux: '#dcd8d2', cHaut: '#3f6ea8', tablier: '#ffce54', cBas: '#46607d', cPieds: '#7a5a43', yeux: '#3a2418', cils: 0, sourcil: 1.6, barbe: 'tout', lunettes: 'rondes', cLunettes: '#3b3b46' } },
};
const enseigne = (g, t, c, x, y, z, w) => { mesh(rbox(w, .95, .2, .16), c, x, y, z, g); const m = new THREE.MeshLambertMaterial(); m.map = tex(512, 128, k => { k.fillStyle = c; k.fillRect(0, 0, 512, 128); k.fillStyle = '#fff7ea'; k.font = '700 76px "Baloo 2", Nunito, sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(t, 256, 70); }); mesh(new THREE.PlaneGeometry(w - .2, .8), m, x, y, z + .11, g, false); };
function boutique(g, x, titre, mur, toit, store, dedans) { // façade tournée vers la rue
  const z = 1.4, f = z + 1.75; mesh(rbox(5.4, 3.5, 3.5, .2), mur, x, 1.75, z, g); mesh(rbox(5.9, .4, 4, .18), toit, x, 3.6, z, g); mesh(new THREE.ConeGeometry(3.3, 1.4, 4).rotateY(Math.PI / 4).scale(1.18, 1, .78), toit, x, 4.45, z, g);
  mesh(rbox(1.1, 2.1, .12, .1), '#a56b45', x + 1.8, 1.05, f, g); mesh(rbox(.75, .8, .08, .08), '#c8effa', x + 1.8, 1.5, f + .05, g); mesh(sph(.06, 8), '#ffd166', x + 1.42, 1, f + .1, g);
  mesh(rbox(3, 1.5, .12, .1), '#fff7ea', x - .75, 1.6, f, g); mesh(rbox(2.75, 1.25, .08, .08), '#c8effa', x - .75, 1.6, f + .05, g); mesh(rbox(3.1, .14, .5, .05), '#c98b58', x - .75, .82, f + .2, g); dedans(g, x - .75, .9, f + .25);
  for (let i = 0; i < 9; i++) { const s = mesh(rbox(.6, .08, 1.1, .03), store[i % 2], x - 2.4 + i * .6, 2.62, f + .5, g); s.rotation.x = .38; mesh(cyl(.3, .3, .07, 12), store[i % 2], x - 2.4 + i * .6, 2.42, f + 1, g).rotation.x = Math.PI / 2; }
}
// Les fleurs à pigments : deux ou trois bouquets de chaque par jour, toujours dans le même coin.
const PLANTS = ['clair', 'clair', 'clair', 'or', 'or', 'or', 'rouge', 'rouge', 'rouge', 'bleu', 'bleu', 'brun', 'brun'], COINS = { clair: [P.prairie, 9], or: [P.verger, 9], rouge: [P.fontaine, 10], brun: [P.clairiere, 9] };
const TETES = { clair: ['#ffffff', 8, .085, .15, '#ffc93c', .09, .46], or: ['#ffc02e', 10, .085, .19, '#6b4226', .15, .68], rouge: ['#e8323f', 4, .15, .1, '#2d1c1c', .08, .46], bleu: ['#3f66e8', 9, .06, .14, '#7a4fd0', .1, .5], brun: ['#8a4433', 6, .1, .13, '#f2b45c', .06, .52] }; // pétales, nombre, taille, rayon, cœur, taille, tige
function tete(g, x, z, s, k) {
  const [c, n, t, d, coeur, u, h] = TETES[k], q = new THREE.Group(); mesh(cyl(.028, .028, h * s, 5), '#5cab4a', x, h * s / 2, z, g, false); mesh(sph(.1 * s, 6).scale(1, .3, .5), '#5cab4a', x + .08 * s, h * s * .4, z, g, false); q.position.set(x, h * s, z); q.rotation.x = .55; g.add(q);
  for (let i = 0; i < n; i++) { const a = i * 6.2832 / n; mesh(sph(t * s, 7).scale(1, .6, 1), c, Math.cos(a) * d * s, 0, Math.sin(a) * d * s, q, false); } mesh(sph(u * s, 8).scale(1, .7, 1), coeur, 0, .03 * s, 0, q, false);
}
const fleur = (g, x, z, c, s = 1) => { mesh(cyl(.03, .03, .4 * s, 5), '#5cab4a', x, .2 * s, z, g, false); for (let k = 0; k < 5; k++) mesh(sph(.1 * s, 8), c, x + Math.cos(k * 1.257) * .11 * s, .44 * s, z + Math.sin(k * 1.257) * .11 * s, g, false); mesh(sph(.08 * s, 8), '#ffd84f', x, .48 * s, z, g, false); };

function maisonnette(g, c, t) { // chez les voisins
  mesh(rbox(4.2, 2.8, 3.4, .25), c, 0, 1.35, 0, g); mesh(new THREE.ConeGeometry(3.6, 2, 4).rotateY(Math.PI / 4), t, 0, 3.7, 0, g); mesh(rbox(.95, 1.65, .1, .06), '#fff7ea', 0, .82, 1.7, g); mesh(rbox(.8, 1.5, .12, .05), '#a56b45', 0, .78, 1.73, g); mesh(sph(.05, 8), '#ffd166', .26, .78, 1.82, g); mesh(rbox(1.3, .1, .7, .04), '#d9c3a0', 0, .03, 2, g); mesh(rbox(.5, 1.2, .5, .06), '#d99a7a', 1.1, 3.9, -.4, g);
  for (const s of [-1, 1]) { mesh(rbox(.95, .95, .1, .1), '#fff7ea', s * 1.35, 1.6, 1.7, g); mesh(rbox(.78, .78, .1, .1), '#c8effa', s * 1.35, 1.6, 1.73, g); mesh(rbox(.05, .78, .05, .02), '#fff7ea', s * 1.35, 1.6, 1.8, g); mesh(rbox(1, .18, .26, .05), t, s * 1.35, 1.04, 1.85, g); for (let i = 0; i < 4; i++) mesh(sph(.09, 7), ['#ff8fa3', '#ffd84f', '#b48bf0'][i % 3], s * 1.35 - .33 + i * .22, 1.2, 1.88, g); mesh(sph(.34, 9), '#74bf57', s * 1.95, .26, 2, g); mesh(sph(.26, 9), '#86cc66', s * 1.55, .2, 2.05, g); }
}
const PIERRE = ['#b9b3bd', '#a8a2ae', '#c7c1ca'];
function decor(tout) {
  const coin = (x, z, y = sol(x, z)) => { const g = new THREE.Group(); g.position.set(x, y, z); tout.add(g); return g; }, bloc = (x, z, w, h) => obstacle({ x, z, w, h });
  boutique(coin(BX, BZ - 1.4), 0, '', '#fff1d6', '#d98a4e', ['#e4574c', '#fff7ea'], (h, x, y, z) => { for (let i = 0; i < 4; i++) { const b = mesh(sph(.2, 10), i % 2 ? '#d99a4e' : '#e8b46a', x - 1.1 + i * .42, y + .1, z, h); b.scale.set(1, .65, .8); } for (let i = 0; i < 3; i++) { const b = mesh(cyl(.07, .07, .8, 8), '#dba055', x + .6 + i * .2, y + .32, z, h); b.rotation.z = .25; } });
  boutique(coin(RX, RZ - 1.4), 0, '', '#e3f0e6', '#4f8fa8', ['#4fb6a8', '#fff7ea'], (h, x, y, z) => { mesh(cyl(.12, .16, .5, 10), '#8d6bc4', x - 1, y + .25, z, h); mesh(cyl(.3, .4, .26, 12), '#ffe9a8', x - 1, y + .6, z, h); mesh(rbox(.5, .5, .2, .05), '#e58a55', x - .1, y + .25, z, h); mesh(sph(.24, 10), '#6fc3df', x + .8, y + .24, z, h); });
  boutique(coin(QX, QZ - 1.4), 0, '', '#e9e4f6', '#8d6bc4', ['#8d6bc4', '#fff7ea'], (h, x, y, z) => { for (const [k, c, rond] of [[-.95, '#ff9fb8', 1], [0, '#8d4fb5', 0], [.95, '#ffb45e', 1]]) { const u = x + k; mesh(cyl(.17, .2, .05, 12), '#d8dee3', u, y, z, h); mesh(cyl(.04, .04, .2, 6), '#c3ccd4', u, y + .1, z, h); mesh(cyl(.27, .24, .12, 14), c, u, y + .25, z + .02, h); mesh(rond ? sph(.27, 12).scale(1, 1, .35) : new THREE.BoxGeometry(.5, .5, .1), c, u, y + .5, z - .2, h); mesh(sph(.09, 8).scale(1, 1, .5), '#ffd166', u, y + .5, z - .11, h); } }); bloc(QX, QZ + 1, 2.95, 2.75);
  bloc(BX, BZ + 1, 2.95, 2.75); bloc(RX, RZ + 1, 2.95, 2.75); bloc(MX, MZ + .3, 3.5, 2.2); obstacle({ x: KX, z: KZ, r: 3.05 }); bloc(...PANNEAU, 1.1, .22); obstacle({ x: FX, z: FZ, r: 2.45 }); obstacle({ x: LX, z: LZ, r: 1.85 });
  for (const [x, z, c] of BACS) { const g = coin(x, z); mesh(rbox(.8, .5, .8, .1), '#c98b58', 0, .25, 0, g); mesh(sph(.42, 12), '#6dbb55', 0, .75, 0, g); for (let k = 0; k < 5; k++) mesh(sph(.1, 8), c, Math.cos(k * 1.3) * .32, .9 + (k % 2) * .14, Math.sin(k * 1.3) * .32, g); obstacle({ x, z, r: .5 }); }
  for (const [x, z, c, t] of VOISINS) { maisonnette(coin(x, z), c, t); bloc(x, z + .25, 2.35, 2.05); }
  // Kiosque à musique et panneau d'affichage
  { const g = coin(KX, KZ), x = 0, z = 0; mesh(cyl(2.7, 2.9, .5, 8), '#f3e3c8', x, .25, z, g); for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4; mesh(cyl(.09, .09, 2.6, 8), '#fff7ea', x + Math.cos(a) * 2.3, 1.8, z + Math.sin(a) * 2.3, g); } mesh(new THREE.ConeGeometry(3.2, 1.5, 8), '#5aa9c9', x, 3.8, z, g); mesh(cyl(2.85, 2.95, .25, 8), '#fff7ea', x, 3.1, z, g); mesh(sph(.2), '#ffd166', x, 4.65, z, g);
}
  { const g = coin(...PANNEAU), x = 0; for (const s of [-1, 1]) mesh(cyl(.07, .07, 1.9, 8), '#a56b45', x + s * .85, .95, 0, g); mesh(rbox(2, 1.15, .14, .08), '#c98b58', x, 1.4, 0, g); [['#fff7ea', -.6, .1], ['#ffd1d9', -.05, -.08], ['#cfe8ff', .5, .1]].forEach(([c, a, b]) => mesh(rbox(.44, .6, .04, .02), c, x + a, 1.4 + b, 0.09, g).rotation.z = b); }
  // Fontaine
  { const g = coin(FX, FZ), x = 0, z = 0; mesh(cyl(2.1, 2.3, .6, 28), '#d9d3de', x, .3, z, g); mesh(cyl(1.85, 1.85, .1, 28), '#8fdcf0', x, .58, z, g); mesh(cyl(.28, .4, 1.5, 14), '#c9c2d0', x, 1, z, g); mesh(cyl(1, .45, .3, 20), '#d9d3de', x, 1.75, z, g); mesh(cyl(.85, .85, .06, 20), '#8fdcf0', x, 1.9, z, g); mesh(sph(.25), '#d9d3de', x, 2.1, z, g); }
  // Bancs, réverbères, petites barrières du salon
  for (const [x, z] of BANCS) { const g = coin(x, z); mesh(rbox(2, .14, .6, .05), '#c98b58', 0, .55, 0, g); mesh(rbox(2, .5, .12, .05), '#c98b58', 0, .95, -.3, g).rotation.x = -.15; for (const s of [-1, 1]) mesh(rbox(.14, .55, .5, .04), '#7a5a43', s * .8, .27, 0, g); bloc(x, z - .05, 1.05, .4); }
  for (const [x, z] of LAMPES) { const g = coin(x, z); mesh(cyl(.07, .1, 2.7, 8), '#46607d', 0, 1.35, 0, g); mesh(sph(.28, 12), '#fff0b8', 0, 2.85, 0, g); mesh(new THREE.ConeGeometry(.36, .25, 10), '#46607d', 0, 3.15, 0, g); obstacle({ x, z, r: .22 }); }
  for (const s of [-1, 1]) { const g = coin(s * 6.15, 5.7); mesh(cyl(.06, .09, 1.5, 8), '#46607d', 0, .75, 0, g); mesh(sph(.2, 12), '#fff0b8', 0, 1.6, 0, g); mesh(new THREE.ConeGeometry(.27, .2, 10), '#46607d', 0, 1.83, 0, g); const f = coin(s * 8.3, 5.7); for (let i = 0; i < 4; i++) { mesh(rbox(.14, .8, .14, .05), '#fff7ea', -1.35 + i * .9, .36, 0, f); if (i < 3) for (const y of [.25, .5]) mesh(rbox(.9, .1, .07, .03), '#fff7ea', -.9 + i * .9, y, 0, f); } bloc(s * 7.85, 5.7, 1.95, .2); }
  // Les ponts de bois, en dos d'âne
  for (const p of PONTS) { const g = coin(p.x, p.z, 0), y = u => .02 + .34 * (1 - Math.min(1, u * u)); if (p.a === 'z') g.rotation.y = Math.PI / 2; const n = 11; for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) / ((n - 1) / 2), q = mesh(rbox(.45, .1, p.w * 2 + .1, .04), i % 2 ? '#d9a066' : '#c98b58', u * p.l, y(u), 0, g); q.rotation.z = -Math.atan(.68 * u / p.l); }
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const u = (i - 2) / 2 * .96; mesh(cyl(.075, .085, .8, 8), '#8a5a3c', u * p.l, y(u) + .35, s * p.w, g); mesh(sph(.1, 8), '#fff7ea', u * p.l, y(u) + .8, s * p.w, g); if (i < 4) { const v = u + .24, q = mesh(rbox(1.15, .09, .09, .03), '#a56b45', v * p.l, y(v) + .6, s * p.w, g); q.rotation.z = -Math.atan(.68 * v / p.l); } } }
  // Le phare, sur la colline
  { const g = coin(LX, LZ); mesh(cyl(1.75, 1.95, .5, 20), '#cfc8d4', 0, .1, 0, g); for (let i = 0; i < 5; i++) mesh(cyl(1.22 - i * .11, 1.33 - i * .11, 1.15, 22), i % 2 ? '#e4574c' : '#fff7ea', 0, .9 + i * 1.15, 0, g); mesh(cyl(1.15, .95, .22, 22), '#46607d', 0, 6.15, 0, g); for (let i = 0; i < 12; i++) mesh(cyl(.03, .03, .5, 5), '#fff7ea', Math.cos(i * .5236) * 1.08, 6.5, Math.sin(i * .5236) * 1.08, g); mesh(new THREE.TorusGeometry(1.08, .04, 6, 28), '#fff7ea', 0, 6.76, 0, g).rotation.x = Math.PI / 2;
    mesh(cyl(.5, .5, .95, 16), '#fff3c0', 0, 6.75, 0, g); mesh(new THREE.ConeGeometry(.78, .75, 18), '#e4574c', 0, 7.6, 0, g); mesh(sph(.12, 8), '#ffd166', 0, 8.05, 0, g); mesh(rbox(.95, 1.6, .2, .1), '#fff7ea', 0, 1.1, 1.24, g); mesh(rbox(.78, 1.45, .2, .08), '#4fb6a8', 0, 1.05, 1.3, g); mesh(sph(.05, 8), '#ffd166', .24, 1.05, 1.43, g); for (const y of [2.9, 4.7]) mesh(cyl(.2, .2, .1, 14), '#c8effa', 0, y, 1.2 - y * .06, g).rotation.x = Math.PI / 2; }
  // La source : l'eau sort des rochers
  { const [x, z] = P.source, g = coin(x, z, -.2); for (let i = 0; i < 7; i++) { const a = -Math.PI * (.12 + i * .127), k = .75 + (i % 3) * .28, q = mesh(new THREE.IcosahedronGeometry(k, 1), PIERRE[i % 3], Math.cos(a) * 1.9, k * .55 + (i === 3 ? .5 : 0), Math.sin(a) * 1.75, g); q.scale.y = 1.25; q.rotation.y = i; } mesh(rbox(.7, 1.5, .2, .1), '#9be3ee', 0, .85, -.95, g).rotation.x = -.18; mesh(rbox(.24, 1.45, .2, .08), '#e8fbff', .12, .86, -.9, g).rotation.x = -.18; mesh(sph(.42, 10).scale(1.3, .35, .8), '#f4fdff', 0, .1, -.55, g); obstacle({ x, z: z - 1.5, r: 1.9 }); }
  // Le feu de camp de la clairière, la crique et son parasol, la barque du nord
  { const g = coin(...P.clairiere); for (let i = 0; i < 8; i++) mesh(sph(.16, 7), PIERRE[i % 3], Math.cos(i * .785) * .55, .07, Math.sin(i * .785) * .55, g); for (let i = 0; i < 3; i++) { const b = mesh(cyl(.07, .09, .8, 7), '#7a5138', 0, .16, 0, g); b.rotation.set(1.35, i * 1.05, 0, 'YXZ'); } mesh(new THREE.ConeGeometry(.2, .55, 8), '#ff9d3c', 0, .42, 0, g); mesh(new THREE.ConeGeometry(.12, .38, 8), '#ffe07a', .04, .36, .1, g); obstacle({ x: P.clairiere[0], z: P.clairiere[1], r: .75 }); }
}
// Le parasol et le château de sable : ils se posent au bord de l'eau, où que passe la côte.
function plage(tout) {
  const coin = (x, z) => { const g = new THREE.Group(); g.position.set(x, 0, z); tout.add(g); return g; }, g = coin(-1.9, -.9); mesh(rbox(1.9, .04, 1.2, .02), '#fff7ea', 0, .05, .3, g); for (let i = 0; i < 4; i++) mesh(rbox(.22, .05, 1.2, .02), '#ff8fa3', -.7 + i * .46, .055, .3, g); mesh(cyl(.04, .05, 2.3, 8), '#fff7ea', -.5, 1.1, -.55, g); for (let i = 0; i < 8; i++) { const s = mesh(new THREE.ConeGeometry(1.35, .5, 3, 1, false, i * .785, .785), i % 2 ? '#fff7ea' : '#4fb6a8', -.5, 2.3, -.55, g); s.scale.y = 1; } mesh(cyl(.16, .13, .22, 10), '#c98b58', .65, .14, .1, g); const h = coin(1.8, -.7); mesh(cyl(.3, .4, .34, 10), '#e8cf92', 0, .14, 0, h); for (let i = 0; i < 4; i++) mesh(cyl(.11, .14, .34, 8), '#efd9a2', Math.cos(i * 1.57) * .36, .16, Math.sin(i * 1.57) * .36, h); mesh(cyl(.13, .15, .3, 8), '#efd9a2', 0, .42, 0, h); mesh(rbox(.16, .1, .02, .01), '#e4574c', .08, .82, 0, h); mesh(cyl(.012, .012, .34, 5), '#8a5a3c', 0, .72, 0, h);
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
const COQUES = ['#ffb3c6', '#fff7ea', '#ffd84f', '#cbb6f2', '#ffb48a'];
const coquille = c => build({ build(g) { const q = mesh(sph(.2, 10), c, 0, .07, 0, g); q.scale.set(1, .42, .85); for (let i = 0; i < 5; i++) { const b = mesh(rbox(.035, .03, .3, .012), '#fffaf2', -.12 + i * .06, .145 - Math.abs(i - 2) * .02, 0, g); b.rotation.y = (i - 2) * .22; } mesh(sph(.06, 6), c, 0, .06, -.17, g); } });
const bouteille = () => build({ build(g) { const q = new THREE.Group(); q.rotation.z = 1.2; q.position.y = .14; g.add(q); mesh(cyl(.13, .13, .4, 12), '#7fd3b4', 0, 0, 0, q); mesh(cyl(.05, .12, .14, 12), '#7fd3b4', 0, .26, 0, q); mesh(cyl(.05, .05, .1, 10), '#c98b58', 0, .37, 0, q); mesh(cyl(.07, .07, .28, 8), '#fff7ea', 0, 0, .075, q); } });

const numero = ile => ile ? [...String(ile)].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 9973, 7) : 0;

export class Village {
  constructor(scene, W, SC, face, ile) {
    this.scene = scene; this.SC = SC; this.face = face; this.W = W; W.percer = g => percerTout(g, W.propres); W.sousPied = (x, z) => dCote(x, z) > 0 && dRive(x, z) > 0 ? sol(x, z) : -1; modeler(numero(ile)); const tout = new THREE.Group(); decor(tout); tout.updateMatrixWorld(true);
    this.nature = new Nature(scene, W); const lots = new Map(); for (const o of [...tout.children]) { const k = Math.round(o.position.x / 13) * 100 + Math.round(o.position.z / 13); if (!lots.has(k)) lots.set(k, []); lots.get(k).push(o); }
    this.g = new THREE.Group(); scene.add(this.g); for (const l of lots.values()) { const b = build({ build: g => l.forEach(o => g.add(o)) }); this.g.add(b); b.traverse(o => { if (!o.isMesh) return; o.material = this.nature.decorM; o.geometry.computeBoundingSphere(); o.geometry.boundingSphere.radius += 4; }); } // par morceaux : on ne dessine que ce qu'on voit
    // Le tour du salon : il pousse les arbres quand il grandit.
    this.murs = obstacle({ x: 0, z: -1.85, w: 6.4, h: 6.35 }); this.pres = [[-8.3, -1.2, 'cerisier', 1.15], [8.6, -1, 'rond', 1.1], [-9.9, 2.8, 'fruit', 1], [9.9, -3.8, 'cerisier', 1.2], [-10.3, -4.6, 'sapin', 1.3], [-7.4, -6.6, 'sapin', 1.3], [7.4, -6.8, 'fruit', 1.3], [-8, 4.3, 'massif', 1], [8.2, 4.3, 'massif', 1], [-1.5, -8.3, 'cerisier', 1.35], [3, -8.2, 'rond', 1.3]].map(a => ({ a, o: obstacle({ x: a[0], z: a[1], r: .45 }) }));
    W.agrandi = hx => { this.murs.w = hx + .55; this.pres.forEach(({ a: [x, z], o, m }) => { o.off = z > -8 && Math.abs(x) < hx + 1.7; if (m) m.visible = !o.off; }); changer(); };
    for (const [x, z] of LAMPES) { const y = sol(x, z); W.halo(x, y + 2.85, z + .1, 3); W.flaque(x, z + .6, 6.5, y); } for (const s of [-1, 1]) { W.halo(s * 6.15, 1.6, 5.8, 2); W.flaque(s * 6.15, 6, 4.6); } for (const [x, z] of [P.boulangerie, P.brocante]) { W.carreau(x - .75, 1.6, z + 1.86, 2.7, 1.2); W.carreau(x + 1.8, 1.5, z + 1.86, .7, .75); W.flaque(x - .4, z + 3.6, 6.5); } for (const [x, z] of VOISINS) for (const s of [-1, 1]) W.carreau(x + s * 1.35, sol(x, z) + 1.6, z + 1.8, .74, .74); W.halo(P.clairiere[0], sol(...P.clairiere) + .5, P.clairiere[1] + .2, 3.4); W.flaque(...P.clairiere, 6, sol(...P.clairiere));
    // Le faisceau du phare tourne la nuit
    const fy = sol(LX, LZ) + 6.75, rayon = this.rayon = new THREE.Group(); rayon.position.set(LX, fy, LZ); scene.add(rayon); for (const s of [0, Math.PI]) { const m = mesh(new THREE.ConeGeometry(1.7, 15, 20, 1, true).translate(0, -7.5, 0).rotateZ(Math.PI / 2), W.vitreM, 0, 0, 0, rayon, false); m.rotation.y = s; } W.halo(LX, fy, LZ + .5, 5);
    this.passants = []; this.fleurs = []; this.coquilles = []; this.vitre = new THREE.MeshBasicMaterial({ color: '#c8effa' }); this.vitres = [new THREE.Color('#c8effa'), new THREE.Color('#ffc766')];
    this.quai = rivage(scene, W);
    this.pancartes = new THREE.Group(); scene.add(this.pancartes); this.pancarter(); this.vendeurs = {}; const goutte = new THREE.InstancedMesh(new THREE.SphereGeometry(.07, 6, 5), mat('#bfeefa'), 40), m4 = new THREE.Matrix4(); goutte.frustumCulled = false; scene.add(goutte);
    W.anim.push((dt, t) => { goutte.visible = this.visible; rayon.visible = W.nuit > .05; rayon.rotation.y = t * .45; if (this.visible) { for (let i = 0; i < 40; i++) { const p = (t * .8 + i / 26 * 3) % 1, a = i * 2.4; if (i < 26) m4.makeTranslation(FX + Math.cos(a) * p * 1.6, 2.2 + p * 1.7 - p * p * 3.3, FZ + Math.sin(a) * p * 1.6); else m4.makeTranslation(P.source[0] + Math.cos(a) * (.3 + p * .5), -.1 + p * 1.1 - p * p * 1.4, P.source[1] - .5 + Math.abs(Math.sin(a)) * p * .9); goutte.setMatrixAt(i, m4); } goutte.instanceMatrix.needsUpdate = true; } });
    this.terrain(ile, true);
  }
  // La plage du sud suit la côte.
  poserPlage() { let z = 27; while (dCote(6, z) < 2 && z > 16) z -= .1; P.crique[1] = z; const y = sol(6, z) + .02; if (!this.plageG) { this.plageG = build({ build: plage }); this.plageG.traverse(o => { if (o.isMesh) o.material = this.nature.decorM; }); this.scene.add(this.plageG); } this.plageG.position.set(6, y, z); oter(this.sable || []); this.sable = [obstacle({ x: 3.6, z: z - 1.45, r: .3 }), obstacle({ x: 7.8, z: z - .7, r: .55 })]; }
  // Chaque île a sa côte et sa saison, tirées de son identifiant.
  terrain(ile, force) { if (!modeler(numero(ile)) && !force) return; this.poserPlage(); this.nature.refaire(); this.pres.forEach(p => { p.m?.removeFromParent(); const [x, z, k, s] = p.a, m = p.m = this.nature.isole(k, x, z, s); this.scene.add(m); m.visible = !p.o.off; }); this.quai.replacer(); }
  pancarter() { this.pancartes.clear(); enseigne(this.pancartes, 'Boulangerie', '#e4574c', BX, 3.4, BZ + 2.22, 3.6); enseigne(this.pancartes, 'Mobilier', '#7450ab', QX, 3.4, QZ + 2.22, 3.2); enseigne(this.pancartes, 'Brocante', '#3f8f86', RX, 3.4, RZ + 2.22, 3.2); }
  maison(n, etages) { this.maisonG?.traverse(o => o.geometry?.dispose()); this.maisonG?.removeFromParent(); this.maisonG = build({ build: g => facade(g, n, this.vitre, etages) }); this.maisonG.position.set(MX, 0, MZ - 1.4); this.scene.add(this.maisonG); this.barrieres ||= [-1, 1].map(s => obstacle({ x: MX + s * 3.85, z: MZ + 3.8, w: .8, h: .2 })); this.barrieres.forEach(b => { b.off = n < 3; }); changer(); }

  // Un endroit au hasard, où l'on peut vraiment aller.
  coin(r, bon, essais = 200, [a, b, l, h] = [-42, -36, 86, 60]) { for (let i = 0; i < essais; i++) { const x = a + r() * l, z = b + r() * h; if (bon(x, z) && joignable(x, z) && libre(x, z)) return [x, z]; } }
  // Nouvelle journée : d'autres passants, d'autres fleurs, une autre affaire à la brocante.
  jour(n, occupes, prises = []) {
    this.passants.slice().forEach(p => this.retirer(p)); const dispo = CLIENTS.filter(c => !occupes.includes(c)); this.reserve = shuffle(dispo); for (const [x, z] of [[-9 + rand(-2, 2), 8], [16 + rand(-3, 3), 8.2], pick([[-24, 12], [-19.6, -11], [26, -3], [3, 16.8]])]) this.passer(x, z);
    this.n = n; this.fleurs.forEach(f => f.g.removeFromParent()); this.coquilles.forEach(f => f.g.removeFromParent()); const r = seeded(n * 31 + 7); this.fleurs = []; this.coquilles = []; const seul = (x, z, d) => [...this.fleurs, ...this.coquilles].every(f => Math.hypot(f.x - x, f.z - z) > d);
    const semer = (l, x, z, g, c, plus) => { g.position.set(x, sol(x, z), z); this.scene.add(g); l.push({ x, z, g, c, ...plus }); };
    const bon = (x, z) => dCote(x, z) > 2.2 && dSente(x, z) > .45 && dRive(x, z) > .8 && pente(x, z) < .45 && !(Math.abs(x) < 10 && z < 4.6 && z > -9) && seul(x, z, 2.6), rives = (x, z) => dRive(x, z) < 3 && bon(x, z) && seul(x, z, 8);
    PLANTS.forEach((k, i) => { const c = COINS[k]; let p; if (c) for (let R = c[1]; !p && R < 30; R += 4) p = this.coin(r, bon, 160, [c[0][0] - R, c[0][1] - R, R * 2, R * 2]); else p = this.coin(r, rives, 1500) || this.coin(r, bon, 400); if (p) semer(this.fleurs, ...p, build({ build: g => { tete(g, 0, 0, 1.5, k); tete(g, .27, .15, 1.1, k); tete(g, -.24, .12, 1.2, k); } }), PIGMENTS.find(p => p.id === k).hex, { k, i }); });
    this.fleurs = this.fleurs.filter(f => { const la = !prises.includes(f.i); if (!la) f.g.removeFromParent(); return la; }); // celles d'aujourd'hui déjà cueillies ne repoussent pas
    for (let i = 0; i < 9; i++) { const p = this.coin(r, (x, z) => dCote(x, z) > .5 && dCote(x, z) < 2.1 && dRive(x, z) > 1 && pente(x, z) < .35 && seul(x, z, 5), 600), c = COQUES[r() * 5 | 0]; if (!p) continue; const lettre = !i; semer(this.coquilles, ...p, lettre ? bouteille() : coquille(c), lettre ? '#7fd3b4' : c, { lettre }); this.coquilles.at(-1).g.rotation.y = r() * 6; }
    const l = MEUBLES.filter(m => m.price && !m.trouve && m.cat !== 'poste' && m.id !== 'comptoir'), a = l[Math.floor(seeded(n * 97 + 3)() * l.length)]; this.affaire = { id: a.id, nom: a.name, prix: Math.max(5, Math.round(a.price * .5 / 5) * 5) };
  }
  // Quand on part en visite, on met de côté l'île du jour ; on la retrouve en rentrant.
  ranger() { const { passants, fleurs, coquilles, reserve, affaire, n } = this; passants.forEach(p => p.actor.group.removeFromParent()); [...fleurs, ...coquilles].forEach(f => f.g.removeFromParent()); this.passants = []; this.fleurs = []; this.coquilles = []; return { passants, fleurs, coquilles, reserve, affaire, n }; }
  rendre(s) { this.passants.slice().forEach(p => this.retirer(p)); [...this.fleurs, ...this.coquilles].forEach(f => f.g.removeFromParent()); Object.assign(this, s); s.passants.forEach(p => this.scene.add(p.actor.group)); [...s.fleurs, ...s.coquilles].forEach(f => this.scene.add(f.g)); }
  montrer(v) { this.passants.forEach(p => { p.actor.group.visible = v; }); }
  passer(x, z) { const c = this.reserve.shift(); if (!c) return; const a = new Character(c); a.group.scale.setScalar(this.SC); a.group.position.set(x, sol(x, z), z); this.scene.add(a.group); this.passants.push({ c, actor: a, but: null, pause: rand(1, 4) }); }
  retirer(p) { this.passants = this.passants.filter(q => q !== p); p.actor.dispose(); }
  ouvrir(oui) { // les marchands n'existent que quand on sort
    this.visible = oui; for (const k in VENDEURS) { let a = this.vendeurs[k]; if (oui && !a) { const v = VENDEURS[k]; a = this.vendeurs[k] = creer({ nom: v.nom, ...v.look }); a.group.scale.setScalar(this.SC); a.group.position.set(v.x, 0, v.z); this.scene.add(a.group); } if (a) a.group.visible = oui; }
  }
  update(dt, [x, z], pause) {
    this.vitre.color.copy(this.vitres[0]).lerp(this.vitres[1], this.W.nuit); this.fleurs.forEach((f, i) => { if (!f.prise) f.g.rotation.z = Math.sin(performance.now() / 700 + i) * .05; });
    for (const p of this.passants) {
      const a = p.actor, g = a.group; g.visible = Math.abs(g.position.x - x) < 17 && Math.abs(g.position.z - z) < 22; a.walk = 0;
      if (!pause) { if (p.but?.length) { const dx = p.but[0][0] - g.position.x, dz = p.but[0][1] - g.position.z, d = Math.hypot(dx, dz), v = 1.5 * dt; if (d <= v) { p.but.shift(); if (!p.but.length) { p.but = null; p.pause = rand(2, 7); } } else { g.position.x += dx / d * v; g.position.z += dz / d * v; g.position.y = sol(g.position.x, g.position.z); a.walk = 1; this.face(g, dx, dz, dt); } } else if ((p.pause -= dt) <= 0) this.flaner(p); }
      if (g.visible) a.update(dt);
    }
    if (this.visible) for (const k in this.vendeurs) { const a = this.vendeurs[k]; a.group.visible = Math.abs(a.group.position.x - x) < 15 && Math.abs(a.group.position.z - z) < 20; if (a.group.visible) a.update(dt); }
  }
  // Les habitants se promènent le long des sentiers, dans toute l'île.
  flaner(p) { const g = p.actor.group.position, q = this.coin(Math.random, (x, z) => { const d = Math.hypot(x - g.x, z - g.z); return dSente(x, z) < .1 && d > 4 && d < 16 && !(Math.abs(x - 2.6) < 1.6 && z < 7); }, 60); if (q) p.but = chemin(g.x, g.z, ...q); else p.pause = 3; }
  cueillir(f) { this.fleurs = this.fleurs.filter(o => o !== f); this.coquilles = this.coquilles.filter(o => o !== f); f.g.removeFromParent(); f.g.traverse(o => o.geometry?.dispose()); }
}
