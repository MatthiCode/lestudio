// Les étages du salon : des pièces vides que le joueur aménage, reliées par l'ascenseur.
// Chaque étage a sa déco (`save.niveaux[k]`), dans le même format que celle du rez-de-chaussée ; le stock est commun.
import * as THREE from '../vendor/three.module.min.js';
import { mesh, rbox, cyl, sph } from './world.js?v=19';
import { build } from './piece.js?v=19';
import { BOISERIES } from './meubles.js?v=19';
import { ETAGES, ciel, niveaux, village } from './etages.js?v=19';

export const LUMIERES = ['#ffd9a0', '#fff6e6', '#ff9fb8', '#c3a2ff', '#7fd6f5', '#8df0cc'], AMBIANCES = ['Claire', 'Douce', 'Tamisée'];
export const BORDS = ['#8d6bc4', '#e0697c', '#4fb6a8', '#5a9fd0', '#f0a63c', '#7eb356', '#c98b58', '#5b6785', '#fff1dc'];
const ASCENSEUR = () => ({ t: 'ascenseur', x: 4.85, z: -2.75, r: 0 });

// Les étages d'avant avaient des meubles fixes : on les garde, mais tout peut désormais bouger.
const ANCIENS = {
  prive: { nom: 'Le salon privé', mur: 'marbremur', sol: 'marbresol', items: [{ t: 'vip', x: -2.75, z: -2.4, r: 0, s: { m: 'arche', k: 1, f: 'colonnes', s: 'barbier' } }, { t: 'samovar', x: 1.5, z: -2.75, r: 0 }, { t: 'sofa', x: -5, z: 1.25, r: 1 }, { t: 'palmier', x: 5, z: 2.5, r: 0 }, { t: 'tapisrond', x: 0, z: .9, r: 0, c: 5 }, ...[0, 1.25, 2.5].map(x => ({ t: 'photo', m: 'b', x, y: 2.4 }))] },
  terrasse: { nom: 'Le toit-terrasse', mur: 'creme', sol: 'gazon', items: [{ t: 'transat', x: -4.5, z: -2.25, r: 0 }, { t: 'lampions', x: 0, z: -3.35, r: 0 }, { t: 'lavande', x: .25, z: -2.5, r: 0 }, { t: 'ruche', x: 4.5, z: 2, r: 0 }, { t: 'bouquet', x: -5.25, z: 2, r: 0 }] },
  spa: { nom: 'Le spa', mur: 'zellige', sol: 'galetsol', amb: 1, items: [{ t: 'bassin', x: 0, z: -2, r: 0 }, { t: 'hammam', x: -5, z: .5, r: 1 }, { t: 'gong', x: 4.5, z: 2.5, r: 0 }, { t: 'palmier', x: -5, z: -2.75, r: 0 }, { t: 'bambou', x: 2.9, z: -3.25, r: 0 }, { t: 'bougies', x: -2.25, z: -.25, r: 0 }, { t: 'bougies', x: 2.25, z: -.25, r: 0 }] },
  labo: { nom: 'Le laboratoire', mur: 'metro', sol: 'noirblanc', lum: 5, items: [{ t: 'paillasse', x: 0, z: -3, r: 0 }, { t: 'grimoire', x: -3.5, z: -3.25, r: 0 }, { t: 'deformant', x: -5.25, z: .75, r: 1 }, { t: 'perruque', x: 5, z: 2.5, r: 0 }] },
};
export const nouveau = (k, ancien) => { const E = ETAGES[k], a = ancien ? structuredClone(ANCIENS[k]) : {}; return { nom: E.nom, mur: E.mur, sol: E.sol, bord: E.bord, bois: BOISERIES[0], lum: 0, amb: 0, taille: 0, ...a, items: [ASCENSEUR(), ...(a.items || [])] }; };
export const nomEtage = (save, k) => save.niveaux?.[k]?.nom || ETAGES[k].nom;
// Met une partie (ou un code d'île) d'avant les étages libres au nouveau format.
export function accorder(save) {
  const N = save.niveaux ||= {}, D = save.deco;
  for (const k of niveaux('salon')) if (save.etages?.[k] && !N[k]) { N[k] = nouveau(k, true); Object.assign(N[k], save.murs?.[k]); if (save.murs) delete save.murs[k]; }
  D.items.forEach(i => { if (i.t === 'escalier') { i.t = 'ascenseur'; i.r = 0; } }); if (D.stock?.escalier) { D.stock.ascenseur = 1; delete D.stock.escalier; }
}
export const possede = (save, t) => save.deco.items.some(i => i.t === t) || Object.keys(save.niveaux || {}).some(k => save.etages[k] && save.niveaux[k].items.some(i => i.t === t));

// ---- La coque d'un étage : elle répond aux mêmes demandes que celle du salon (taille, papier peint, sol, boiseries).
export class Coque {
  constructor(scene, E, vitre) {
    this.scene = scene; this.E = E; this.vitre = vitre; const own = () => new THREE.MeshLambertMaterial(); this.murM = own(); this.coteM = own(); this.solM = own(); this.woodM = own(); this.bordM = own(); this.g = null;
  }
  setSize(hx) {
    this.vider(); const G = this.g = new THREE.Group(), { E, murM, coteM, solM, woodM, bordM } = this, w = this.w = hx * 2, pan = (a, b, m) => mesh(new THREE.PlaneGeometry(a, b), m, 0, 0, 0, G, false); this.scene.add(G);
    mesh(rbox(w + .6, .3, 8, .12), '#c9895a', 0, -.16, 0, G); const s = pan(w, 7.6, solM); s.rotation.x = -Math.PI / 2; s.position.y = .005;
    if (E.dehors) { // sur le toit : une balustrade, le ciel et les toits du village
      G.add(build({ build: g => { village(g); for (let i = 0; i <= w / .45; i++) mesh(cyl(.045, .06, .75, 8), '#fff7ea', -hx + .05 + i * .45, .4, -3.7, g); for (const k of [-1, 1]) for (let i = 0; i < 17; i++) mesh(cyl(.045, .06, .75, 8), '#fff7ea', k * hx, .4, -3.65 + i * .45, g); } }));
      mesh(rbox(w + .3, .1, .2, .04), bordM, 0, .82, -3.7, G); for (const k of [-1, 1]) { mesh(rbox(.2, .1, 7.5, .04), bordM, k * hx, .82, 0, G); for (const z of [-3.7, 3.7]) mesh(sph(.14, 14), '#ffc94d', k * hx, .98, z, G); } this.vie = ciel(G); return;
    }
    this.vie = null; pan(w, 3.5, murM).position.set(0, 1.75, -3.6); for (const k of [-1, 1]) { const c = pan(7.4, 3.5, coteM); c.position.set(k * hx, 1.75, 0); c.rotation.y = -k * Math.PI / 2; }
    mesh(rbox(w + .5, 3.6, .3, .08), '#fff1dc', 0, 1.75, -3.78, G); for (const k of [-1, 1]) mesh(rbox(.3, 3.6, 7.6, .08), '#fff1dc', k * (hx + .17), 1.75, 0, G);
    for (const [l, x, z, ry] of [[w, 0, -3.56, 0], [7.4, -hx + .04, 0, Math.PI / 2], [7.4, hx - .04, 0, Math.PI / 2]]) { mesh(rbox(l, .8, .08, .03), woodM, x, .4, z, G, false).rotation.y = ry; mesh(rbox(l, .08, .14, .03), '#f0c892', x, .82, z, G, false).rotation.y = ry; }
    mesh(rbox(w + 1, .26, .6, .12), bordM, 0, 3.66, -3.76, G); for (const k of [-1, 1]) mesh(rbox(.6, .26, 7.9, .12), bordM, k * (hx + .17), 3.66, 0, G);
    if (E.rang > 0) for (const [x, y, z, ry] of [[-hx + .06, 2.1, .6, Math.PI / 2], [hx - .06, 2.2, .9, -Math.PI / 2]]) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; G.add(g); mesh(rbox(1.7, 1.5, .1, .2), '#fff7ea', 0, 0, 0, g); mesh(rbox(1.45, 1.25, .06, .14), this.vitre, 0, 0, .04, g, false); mesh(rbox(.07, 1.3, .06, .02), '#fff7ea', 0, 0, .08, g); mesh(rbox(1.5, .07, .06, .02), '#fff7ea', 0, 0, .08, g); }
  }
  papier(m, w, h, canvas, n) { m.map?.dispose(); const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w * n, h * n); t.anisotropy = 8; m.map = t; m.needsUpdate = true; }
  setWall(c, n) { this.papier(this.murM, this.w, 3.5, c, n); this.papier(this.coteM, 7.4, 3.5, c, n); }
  setFloor(c, n) { this.papier(this.solM, this.w, 7.6, c, n); }
  setWood(c) { this.woodM.color.set(c); }
  setRoof() {}
  setBord(c) { this.bordM.color.set(c); }
  vider() { this.g?.traverse(o => { o.geometry?.dispose(); if (o.isPoints) o.material.dispose(); }); this.g?.removeFromParent(); }
  fermer() { this.vider(); for (const m of [this.murM, this.coteM, this.solM, this.woodM, this.bordM]) { m.map?.dispose(); m.dispose(); } }
}
