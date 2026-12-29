// Le magasin de mobilier : une salle d'exposition où l'on se promène entre les fauteuils, et son vendeur.
import * as THREE from '../vendor/three.module.min.js';
import { mesh, rbox, cyl, tex } from './world.js?v=19';
import { M, morceau } from './meubles.js?v=19';
import { ARTICLES, article } from './mobilier.js?v=19';

// Sa fiche, comme celle d'un étage : même genre de pièce, mais on y entre par la rue.
export const MAGASIN = { lieu: 'magasin', rang: 1, nom: 'Fauteuils & Cie' };
export const VENDEUR = { nom: 'Anatole', voix: .85, look: { genre: 'm', peau: '#e9b48a', coupe: 'brosse', texture: 'ondule', cheveux: '#c9713a', cHaut: '#fff7ea', tablier: '#5b6785', cBas: '#7a5a43', cPieds: '#3b3b46', yeux: '#4a6a8a', cils: 0, sourcil: 1.4, barbe: 'moustache', lunettes: 'rondes', cLunettes: '#c98b58' } };
const TEINTES = { chrome: '#e4574c', fleur: '#ff9fb8', oeuf: '#ffb45e', nuage: '#a9dcf2', trone: '#8d4fb5' }, COULEUR = '#ef7d8e';
const etiquette = (g, t, z, y) => { const m = new THREE.MeshLambertMaterial(); m.map = tex(256, 96, k => { k.fillStyle = '#fffaf0'; k.fillRect(0, 0, 256, 96); k.fillStyle = '#5a3d35'; k.font = '800 58px "Baloo 2", Nunito, sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(t, 128, 52); }); mesh(rbox(.72, .3, .05, .04), '#ffc94d', 0, y, z, g); mesh(new THREE.PlaneGeometry(.64, .24), m, 0, y, z + .03, g, false); };
// Un article sur son estrade. `niv` 2 : déjà acheté.
function expo(g, c, niv, a) {
  const { w, d } = M['expo' + a.k], p = article(a.k, a.v), q = new THREE.Group(); mesh(rbox(w, .18, d, .08), '#fff1dc', 0, .09, 0, g); mesh(rbox(w - .12, .05, d - .12, .02), '#e9c79a', 0, .185, 0, g); etiquette(g, niv > 1 ? 'À toi' : String(p.prix), d / 2 + .02, .16); q.position.y = .2; g.add(q);
  if (a.k === 's') { q.rotation.y = Math.PI; q.position.z = -.02; morceau('s', { s: a.v }).build(q, TEINTES[a.v]); }
  else if (a.k === 'm') { q.position.set(0, -.62, 0); morceau('m', { m: a.v, l: 'non', k: a.v === 'soleil' ? 1 : a.v === 'etoile' ? 5 : 0 }).build(q, COULEUR); for (const s of [-1, 1]) mesh(cyl(.04, .05, .7, 10), '#c98b58', s * .35, .5, -.12, g); }
  else if (a.k === 'v') M.bac.build(q, '#6fc3df', 1, { v: a.v }); else M[a.v].build(q, M[a.v].cols[0]);
}
for (const [k, w, d] of [['s', 1.45, 1.45], ['m', 2, .8], ['v', 1.5, 2.25], ['e', 1.8, 1.15]]) M['expo' + k] = { id: 'expo' + k, name: 'Exposition', cat: 'expo', w, d, haut: k === 'm' ? 2.5 : 1.9, cols: [COULEUR], build: expo };
const PLACE = { s: i => [-5.9 + i * 2.1, .55], m: i => [-5.8 + i * 2.3, -3.05], v: i => [1.5 + i * 1.9, -2.35], e: i => [-4.85 + i * 2.05, 2.95] };
export const COMPTOIR = [6.35, .7]; // là où se tient le vendeur
export function vitrine(modeles) {
  const n = {}; return { nom: MAGASIN.nom, mur: 'peche', sol: 'hexagones', bord: '#5b6785', bois: '#c98b58', lum: 0, amb: 0, taille: 1, items: [
    ...ARTICLES.map(a => { const [x, z] = PLACE[a.k](n[a.k] = (n[a.k] ?? -1) + 1); return { t: 'expo' + a.k, x, z, r: 0, s: { k: a.k, v: a.v }, niv: modeles.includes(a.k + ':' + a.v) ? 2 : 1 }; }),
    { t: 'comptoir', x: 5.3, z: .7, r: 3, c: 0 }, { t: 'suspension', m: 'b', x: 6.6, y: 2.5 },
  ] };
}
