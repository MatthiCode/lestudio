// Le mobilier de créateur, en vente au magasin du village : fauteuils, miroirs, bacs et matériel de coiffure.
// Les fauteuils sont dessinés à la même place que les autres : assise à .56 du sol, dossier vers +z.
import * as THREE from '../vendor/three.module.min.js';
import { mesh, mat, rbox, cyl, sph } from './world.js?v=19';

const OR = '#ffc94d', GRIS = '#d8dee3', CREME = '#fff7ea', PI = Math.PI, shade = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
const tore = (r, e, c, x, y, z, g, a = PI * 2) => mesh(new THREE.TorusGeometry(r, e, 10, 32, a), c, x, y, z, g);

export const SIEGES = {
  chrome(z, c, g) { // un fauteuil des années 50 : boudins et chromes
    mesh(cyl(.46, .5, .07), GRIS, 0, .04, z, g); mesh(cyl(.09, .09, .34), GRIS, 0, .22, z, g); mesh(rbox(.98, .2, .9, .09), c, 0, .46, z, g); mesh(rbox(1.02, .05, .94, .02), GRIS, 0, .35, z, g);
    for (let i = 0; i < 5; i++) mesh(rbox(.2, .74, .2, .1), i % 2 ? CREME : c, -.38 + i * .19, .84, z + .5, g); mesh(rbox(1.04, .06, .1, .03), GRIS, 0, 1.21, z + .5, g);
    for (const s of [-1, 1]) { mesh(rbox(.14, .1, .72, .05), c, s * .56, .78, z + .04, g); tore(.17, .03, GRIS, s * .56, .58, z - .02, g).rotation.y = PI / 2; } mesh(rbox(.66, .05, .24, .02), GRIS, 0, .18, z - .64, g);
  },
  fleur(z, c, g) { // le dossier est une marguerite
    mesh(cyl(.4, .46, .08), '#8fcf63', 0, .04, z, g); mesh(cyl(.08, .08, .34), '#6fb75a', 0, .22, z, g); mesh(cyl(.52, .48, .2, 28), c, 0, .46, z, g); mesh(cyl(.3, .3, .03, 24), '#ffd84f', 0, .565, z, g);
    for (let i = 0; i < 8; i++) { const a = i * PI / 4, m = mesh(sph(.2, 14), i % 2 ? shade(c, 1.12) : c, Math.sin(a) * .34, .92 + Math.cos(a) * .34, z + .58, g); m.scale.set(.85, .85, .45); } mesh(sph(.21, 18), '#ffd84f', 0, .92, z + .56, g).scale.z = .5;
    for (const s of [-1, 1]) { const m = mesh(sph(.2, 14), '#8fcf63', s * .55, .72, z + .1, g); m.scale.set(.4, .3, 1.5); mesh(cyl(.03, .03, .22, 8), '#6fb75a', s * .52, .6, z + .1, g); }
  },
  oeuf(z, c, g) { // une coquille qui enveloppe
    mesh(cyl(.4, .5, .06), GRIS, 0, .03, z, g); mesh(cyl(.07, .1, .34), GRIS, 0, .2, z, g); mesh(cyl(.5, .4, .2, 28), shade(c, .82), 0, .46, z, g);
    const h = mesh(new THREE.SphereGeometry(.64, 28, 18, PI, PI, .25, 1.75).scale(1, 1.18, 1), mat(c, { side: 2 }), 0, .78, z + .02, g); h.rotation.y = PI; mesh(rbox(.7, .44, .16, .08), CREME, 0, .84, z + .44, g);
  },
  nuage(z, c, g) { // moelleux de partout
    mesh(cyl(.42, .48, .08), GRIS, 0, .04, z, g); mesh(cyl(.08, .08, .3), '#c3ccd4', 0, .2, z, g); mesh(rbox(.98, .24, .92, .12), c, 0, .44, z, g);
    for (const [x, y, r] of [[-.4, .82, .24], [-.14, .98, .29], [.18, .96, .27], [.42, .8, .23], [0, .76, .3]]) mesh(sph(r, 16), '#ffffff', x, y, z + .5, g).scale.z = .6; for (const s of [-1, 1]) for (const [k, r] of [[-.24, .15], [0, .18], [.24, .17]]) mesh(sph(r, 14), '#ffffff', s * .54, .66, z + k, g);
  },
  trone(z, c, g) { // velours, dorures et couronne
    mesh(rbox(1.04, .12, .98, .05), OR, 0, .3, z, g); mesh(rbox(.96, .2, .9, .09), c, 0, .46, z, g); for (const a of [-1, 1]) for (const b of [-1, 1]) { mesh(cyl(.06, .04, .26, 12), OR, a * .42, .13, z + b * .38, g); mesh(sph(.06, 10), OR, a * .42, .03, z + b * .38, g); }
    mesh(rbox(1.04, .92, .12, .12), OR, 0, .92, z + .63, g); mesh(rbox(.86, .76, .12, .1), c, 0, .91, z + .58, g); mesh(rbox(.72, .6, .05, .1), c, 0, .94, z + .69, g); for (const [x, y] of [[-.2, 1.08], [.2, 1.08], [0, .92], [-.2, .76], [.2, .76]]) for (const q of [.52, .72]) mesh(sph(.035, 8), OR, x, y, z + q, g);
    for (let i = -1; i < 2; i++) { mesh(new THREE.ConeGeometry(.12, .24, 4), OR, i * .26, 1.46, z + .63, g); mesh(sph(.06, 12), i ? '#ef7d8e' : '#6fc3df', i * .26, 1.61, z + .63, g); } for (const s of [-1, 1]) { mesh(rbox(.15, .12, .76, .05), c, s * .56, .78, z + .04, g); mesh(sph(.1, 14), OR, s * .56, .8, z - .34, g); mesh(rbox(.08, .3, .08, .03), OR, s * .56, .58, z - .26, g); }
  },
};

// Les miroirs : le contour du cadre, au centimètre (k : échelle).
export const CONTOURS = {
  etoile(s, k) { for (let i = 0; i <= 10; i++) { const a = i * PI / 5, r = (i % 2 ? .62 : 1) * k; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } },
  nuage(s, k) { for (let i = 0; i <= 84; i++) { const a = i / 84 * PI * 2, r = (.8 + .12 * Math.abs(Math.sin(a * 2.5))) * k; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r * 1.02, Math.cos(a) * r * .9); } },
  soleil(s, k) { for (let i = 0; i <= 48; i++) { const a = i * PI / 24, r = k > .95 ? (i % 2 ? 1 : .8) * k : .78 * k; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } },
};

// Les bacs : la cuve et sa robinetterie changent, le siège garde sa place.
const cuve = (g, c, r = .52) => { mesh(new THREE.SphereGeometry(r, 24, 12, 0, 6.3, PI / 2, PI / 2), mat(c, { side: 2 }), 0, 1.3, -.62, g).scale.y = .8; }, robinet = (g, c) => { mesh(cyl(.05, .05, .4, 10), c, 0, 1.45, -1.0, g); mesh(rbox(.1, .08, .35, .03), c, 0, 1.64, -.88, g); };
export const BACS = {
  marbre(g) { mesh(rbox(1.25, .95, .65, .06), '#f6f1ee', 0, .48, -.72, g); for (const [x, y, a] of [[-.3, .5, .5], [.2, .62, -.4], [.36, .3, .6], [-.1, .28, -.5]]) mesh(rbox(.03, .46, .02, .01), '#c9c1c6', x, y, -.39, g).rotation.z = a; cuve(g, '#fffdfb'); tore(.52, .06, OR, 0, 1.3, -.62, g).rotation.x = PI / 2; robinet(g, OR); for (const s of [-1, 1]) mesh(sph(.07, 12), OR, s * .24, 1.42, -1, g); },
  cuivre(g) { mesh(cyl(.5, .4, .7, 28), '#c4764a', 0, .5, -.72, g); for (const y of [.3, .72]) mesh(cyl(.52, .52, .06, 28), '#e09a6a', 0, y, -.72, g); cuve(g, '#d98a5a', .56); tore(.56, .06, '#e9a878', 0, 1.3, -.62, g).rotation.x = PI / 2; mesh(cyl(.4, .5, .12, 28), '#c4764a', 0, .06, -.72, g); robinet(g, '#e9a878'); },
  coquillage(g) { mesh(rbox(.7, .8, .5, .2), '#ffe3df', 0, .42, -.74, g); cuve(g, '#fff3f0', .54); for (let i = 0; i < 9; i++) { const a = (i - 4) * .34, m = mesh(sph(.2, 12), i % 2 ? '#ffc4c4' : '#ffd8d4', Math.sin(a) * .56, 1.42 + Math.cos(a) * .24, -.78 - Math.cos(a) * .26, g); m.scale.set(.62, 1.3, .5); m.rotation.z = -a * .6; } tore(.52, .05, '#ffb3b6', 0, 1.3, -.62, g).rotation.x = PI / 2; mesh(sph(.12, 16), '#fffaf5', .42, 1.38, -.3, g); robinet(g, OR); },
};

// Du matériel de coiffeur, à poser où l'on veut.
export const MATERIEL = [
  { id: 'desserte', name: 'Desserte à roulettes', prix: 45, w: .9, d: .7, build(g, c) { for (const x of [-.36, .36]) for (const z of [-.24, .24]) { mesh(cyl(.025, .025, 1, 8), GRIS, x, .6, z, g); mesh(sph(.06, 10), '#3b3b46', x, .06, z, g); } for (const y of [.26, .62, 1.02]) { mesh(rbox(.82, .06, .58, .03), c, 0, y, 0, g); mesh(rbox(.82, .1, .03, .01), shade(c, .85), 0, y + .06, .28, g); } ['#ef7d8e', '#ffd166', '#6fc3df'].forEach((k, i) => mesh(cyl(.06, .07, .2, 12), k, -.24 + i * .2, 1.15, -.1, g)); mesh(cyl(.09, .08, .16, 14), CREME, .28, 1.13, .08, g); for (const s of [-1, 1]) mesh(rbox(.03, .26, .03, .01), '#8a5a3c', .28 + s * .03, 1.28, .08, g).rotation.z = s * .15; for (let i = 0; i < 4; i++) mesh(cyl(.07, .07, .3, 12).rotateX(PI / 2), i % 2 ? '#b48bf0' : '#ffc46b', -.26 + i * .17, .73, 0, g); mesh(rbox(.5, .14, .34, .06), CREME, 0, .36, 0, g); } },
  { id: 'casquepied', name: 'Casque séchoir', prix: 70, w: 1, d: 1.1, build(g, c) { for (let i = 0; i < 5; i++) { const a = i * 1.2566, m = mesh(rbox(.07, .05, .42, .02), GRIS, Math.sin(a) * .2, .1, -.25 + Math.cos(a) * .2, g); m.rotation.y = a; mesh(sph(.05, 8), '#3b3b46', Math.sin(a) * .4, .05, -.25 + Math.cos(a) * .4, g); } mesh(cyl(.04, .05, 1.7, 12), GRIS, 0, .95, -.25, g); mesh(rbox(.1, .1, .5, .04), GRIS, 0, 1.8, -.05, g); mesh(new THREE.SphereGeometry(.44, 28, 14, 0, PI * 2, 0, PI * .56), mat(c, { side: 2 }), 0, 1.68, .22, g); tore(.44, .04, OR, 0, 1.6, .22, g).rotation.x = PI / 2; mesh(sph(.08, 12), OR, 0, 2.13, .22, g); mesh(cyl(.07, .07, .05, 14).rotateX(PI / 2), CREME, .16, 1.86, .6, g); } },
  { id: 'sterilisateur', name: 'Stérilisateur', prix: 55, w: .9, d: .7, build(g, c) { mesh(rbox(.86, .8, .62, .06), c, 0, .42, 0, g); mesh(rbox(.72, .3, .04, .03), shade(c, 1.12), 0, .3, .31, g); mesh(sph(.04, 10), OR, 0, .3, .35, g); mesh(rbox(.82, .5, .5, .1), '#d7f2fb', 0, 1.07, 0, g); mesh(rbox(.68, .36, .06, .04), new THREE.MeshBasicMaterial({ color: '#8fb8ff' }), 0, 1.07, .24, g, false); for (const x of [-.2, 0, .2]) { mesh(rbox(.03, .24, .02, .01), '#5b6785', x, 1.07, .28, g); tore(.045, .013, '#5b6785', x, .95, .29, g); } mesh(rbox(.86, .06, .56, .03), CREME, 0, 1.34, 0, g); } },
  { id: 'presentoir', name: 'Présentoir à produits', prix: 80, w: 1.7, d: .8, build(g, c) { mesh(rbox(1.7, .16, .8, .05), c, 0, .08, 0, g); mesh(rbox(1.7, 1.3, .08, .04), CREME, 0, .72, -.34, g); for (const s of [-1, 1]) mesh(rbox(.08, 1.3, .5, .03), c, s * .81, .72, -.12, g); const K = ['#ef7d8e', '#ffd166', '#6fc3df', '#8fcf63', '#b48bf0', '#ffa86b']; for (let r = 0; r < 2; r++) { mesh(rbox(1.56, .06, .46, .02), c, 0, .5 + r * .5, -.12, g); for (let i = 0; i < 6; i++) { const k = K[(i + r * 2) % 6], x = -.62 + i * .25; if (r % 2) mesh(cyl(.09, .09, .16, 14), k, x, .61 + r * .5, -.06, g); else mesh(cyl(.06, .07, .26, 12), k, x, .66 + r * .5, -.06, g); mesh(cyl(.035, .035, .08, 10), CREME, x, r % 2 ? .72 + r * .5 : .83 + r * .5, -.06, g); } } mesh(rbox(1.7, .2, .3, .08), c, 0, 1.42, -.2, g); mesh(sph(.08, 12), OR, 0, 1.42, -.04, g); } },
];

// Ce que vend le magasin. s : fauteuil, m : miroir, v : bac, e : matériel. Les modèles s'achètent une fois, pour tous les postes.
export const ARTICLES = [
  ...[['chrome', 'Fauteuil 1950', 90, 'Du chrome, des boudins, et un petit air de rock.'], ['fleur', 'Fauteuil marguerite', 110, 'On s\'assoit dedans et on se sent déjà coiffé.'], ['oeuf', 'Fauteuil œuf', 130, 'Il fait un cocon. Certains clients refusent d\'en sortir.'], ['nuage', 'Fauteuil nuage', 150, 'Je l\'ai testé dix minutes. Je me suis réveillé le lendemain.'], ['trone', 'Trône de velours', 220, 'Velours, dorures, couronne. Pour les têtes qui le méritent.']].map(([v, nom, prix, mot]) => ({ k: 's', v, nom, prix, mot })),
  ...[['nuage', 'Miroir nuage', 70, 'Le seul nuage où l\'on se voit sourire.'], ['etoile', 'Miroir étoile', 80, 'Tes clients seront la vedette, c\'est écrit dessus.'], ['soleil', 'Miroir soleil', 100, 'Même en novembre, il réchauffe la pièce.']].map(([v, nom, prix, mot]) => ({ k: 'm', v, nom, prix, mot })),
  ...[['cuivre', 'Bac en cuivre', 110, 'Martelé à la main. La mienne, d\'ailleurs. Aïe.'], ['marbre', 'Bac en marbre', 140, 'Lourd, beau, et frais sur la nuque.'], ['coquillage', 'Bac coquillage', 160, 'Colle l\'oreille : on entend le shampoing.']].map(([v, nom, prix, mot]) => ({ k: 'v', v, nom, prix, mot })),
  ...[['desserte', 'Tout sous la main, et ça roule tout seul.'], ['sterilisateur', 'Des ciseaux propres, un coiffeur serein.'], ['casquepied', 'Un modèle solide. Il a survécu à ma belle-mère.'], ['presentoir', 'Pour montrer tes plus beaux flacons.']].map(([v, mot]) => { const m = MATERIEL.find(m => m.id === v); return { k: 'e', v, nom: m.name, prix: m.prix, mot }; }),
];
export const article = (k, v) => ARTICLES.find(a => a.k === k && a.v === v);
export const CONFORT = { s: 5, v: 3 }; // pourboires en plus, en %
