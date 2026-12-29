// Le salon en « maison de poupée », posé dans un petit village.
import * as THREE from '../vendor/three.module.min.js';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
import { seeded, rand } from './util.js?v=15';

// Le monde s'enroule doucement vers l'horizon.
THREE.ShaderChunk.project_vertex += `
#if defined( USE_FOG ) && ! defined( USE_INSTANCING )
{ vec4 wp = modelMatrix * vec4( transformed, 1.0 ); float bz = max( 0.0, - 7.0 - wp.z ); mvPosition = viewMatrix * vec4( wp.x, wp.y - bz * bz * 0.012, wp.z, 1.0 ); gl_Position = projectionMatrix * mvPosition; }
#endif
`;

const M = {}; // matériaux partagés
export const mat = (c, o) => o ? new THREE.MeshLambertMaterial({ color: c, ...o }) : (M[c] ||= new THREE.MeshLambertMaterial({ color: c }));
export function mesh(geo, m, x = 0, y = 0, z = 0, parent, shadow = true) {
  const o = new THREE.Mesh(geo, typeof m === 'string' ? mat(m) : m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; if (parent) parent.add(o); return o;
}
export const rbox = (w, h, d, r = .08) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2) * .99);
export const cyl = (a, b, h, n = 24) => new THREE.CylinderGeometry(a, b, h, n);
export const sph = (r, n = 20) => new THREE.SphereGeometry(r, n, Math.round(n * .7));

export function tex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t;
}
const TEX = {
  herbe: () => tex(256, 256, c => { c.fillStyle = '#8fcf63'; c.fillRect(0, 0, 256, 256); const r = seeded(9); for (let i = 0; i < 90; i++) { c.fillStyle = r() > .5 ? 'rgba(160,220,110,.75)' : 'rgba(110,185,80,.5)'; const x = r() * 256, y = r() * 256, s = 5 + r() * 5; c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s, y + s * .7); c.lineTo(x - s, y + s * .7); c.fill(); } }, 26, 26),
};
function signTex(name, color) {
  return tex(1024, 256, c => {
    c.fillStyle = color; c.fillRect(0, 0, 1024, 256); c.strokeStyle = '#fff7ea'; c.lineWidth = 12; c.setLineDash([2, 26]); c.lineCap = 'round'; c.strokeRect(28, 28, 968, 200); c.setLineDash([]);
    let s = 150; c.fillStyle = '#fff7ea'; c.textAlign = 'center'; c.textBaseline = 'middle'; do { c.font = `700 ${s}px "Baloo 2", "Nunito", sans-serif`; s -= 6; } while (c.measureText(name).width > 880 && s > 40); c.fillText(name, 512, 142);
  });
}

function tree(x, z, s, parent, kind, r) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  mesh(cyl(.16, .26, 1.1, 10), '#9a6a44', 0, .55, 0, g);
  if (kind === 'sapin') for (let i = 0; i < 3; i++) mesh(new THREE.ConeGeometry(1.05 - i * .25, 1.05, 14), i % 2 ? '#4fa06a' : '#45935f', 0, 1.35 + i * .62, 0, g);
  else {
    const c = kind === 'cerisier' ? '#f7b3c6' : '#69b954', c2 = kind === 'cerisier' ? '#fbcad7' : '#7dc962';
    mesh(sph(.95), c, 0, 1.75, 0, g); mesh(sph(.68), c2, -.55, 1.55, .3, g); mesh(sph(.66), c, .6, 1.6, .2, g); mesh(sph(.6), c2, .1, 2.35, .1, g);
    if (kind === 'fruit') for (const [a, b, d] of [[-.5, 1.5, .92], [.55, 1.75, .78], [.05, 2.2, .72]]) mesh(sph(.17, 12), '#ff8a4c', a, b, d, g);
  }
  return g;
}
export function buildWorld(scene) {
  const W = { anim: [] }, r = seeded(21);
  scene.background = new THREE.Color('#a9e0ee'); scene.fog = new THREE.Fog('#c4ebef', 38, 78);
  W.hemi = new THREE.HemisphereLight('#fff6e6', '#cfdcae', 2.35); scene.add(W.hemi);
  const sun = W.sun = new THREE.DirectionalLight('#fff0d0', 2.3); sun.position.set(-7, 15, 11); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 13, bottom: -11, near: 1, far: 45 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .035; sun.shadow.radius = 5; scene.add(sun, sun.target); W.cx = 0;

  // Extérieur
  const ground = mesh(new THREE.PlaneGeometry(130, 130, 60, 60), new THREE.MeshLambertMaterial({ map: TEX.herbe() }), 0, -.06, -8, scene, false); ground.rotation.x = -Math.PI / 2;
  const path = '#ead7a4';
  for (let i = 0; i < 24; i++) { const x = -14 + i * 1.5, s = mesh(cyl(.92, .92, .07, 18), i % 2 ? path : '#e2cc95', x, -.035 + (i % 2) * .02, 7.3 + Math.sin(i) * .25, scene, false); s.scale.z = .8; }
  for (let i = 0; i < 3; i++) mesh(cyl(.8, .8, .07, 18), i % 2 ? path : '#e2cc95', 2.6 + 0, -.02 + (i % 2) * .02, 4.6 + i * 1.0, scene, false);
  const arbres = [], kinds = ['rond', 'fruit', 'cerisier', 'sapin'];
  [[-8.2, -1, 1.2, 2], [-9.6, 3, 1, 1], [-8, 5.0, .8, 3], [8.4, 1.8, 1.15, 0], [9.6, -2.4, 1.3, 2], [7.7, 4.8, .8, 1], [-12.5, -4, 1.5, 0], [13, -4, 1.5, 3], [-6.4, -7, 1.5, 3], [6.8, -7, 1.5, 1], [-1.5, -8.5, 1.7, 2], [2.6, -8, 1.6, 0], [-12.4, 1.2, 1.1, 0], [11.4, .6, 1.2, 2]].forEach(([x, z, s, k]) => arbres.push(tree(x, z, s, scene, kinds[k], r)));
  for (let i = 0; i < 26; i++) { const a = -18 + r() * 36, z = -13 - r() * 16; tree(a * 1.6, z, 1.2 + r() * .9, scene, kinds[(r() * 4) | 0], r); }
  // Maisons du village
  [[-11.5, -10, '#fff1d6', '#5aa9c9'], [11.5, -10.5, '#ffe0dc', '#7e9f57'], [-20, -17, '#e6f0ff', '#e58a55'], [20, -18, '#fff1d6', '#c9657a']].forEach(([x, z, c, t]) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    mesh(rbox(4.2, 2.8, 3.4, .25), c, 0, 1.35, 0, g); const roof = mesh(new THREE.ConeGeometry(3.6, 2, 4), t, 0, 3.7, 0, g); roof.rotation.y = Math.PI / 4;
    mesh(rbox(.8, 1.5, .1, .05), '#a56b45', 0, .8, 1.72, g); for (const s of [-1, 1]) mesh(rbox(.8, .8, .1, .1), '#ffeaa0', s * 1.3, 1.6, 1.72, g);
  });
  // Fleurs et touffes
  const fl = (n, geo, color, y, f) => { const im = new THREE.InstancedMesh(geo, mat(color), n), m = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const [x, z] = f(i); m.makeScale(1, 1, 1).setPosition(x, y, z); im.setMatrixAt(i, m); } scene.add(im); };
  for (const [c, s] of [['#ff8fa3', 1], ['#ffd84f', 2], ['#ffffff', 3], ['#b48bf0', 4]]) {
    const q = seeded(s * 77), pts = Array.from({ length: 24 }, () => { let x, z; do { x = -15 + q() * 30; z = -6 + q() * 17; } while ((Math.abs(x) < 9.6 && z < 4.6) || (z > 6 && z < 8.5) || (Math.abs(x - 2.6) < 1.3 && z > 3)); return [x, z]; });
    fl(24, new THREE.SphereGeometry(.13, 8, 6).scale(1, .6, 1), c, .3, i => pts[i]); fl(24, cyl(.025, .025, .34, 5), '#5cab4a', .12, i => pts[i]);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = s * (6.7 + i * .9); mesh(rbox(.14, .8, .14, .05), '#fff7ea', x, .36, 5.7, scene); if (i < 4) { mesh(rbox(.9, .1, .07, .03), '#fff7ea', x + s * .45, .5, 5.7, scene); mesh(rbox(.9, .1, .07, .03), '#fff7ea', x + s * .45, .25, 5.7, scene); } }
  // Nuages
  W.nuages = new THREE.MeshBasicMaterial({ color: '#fff', fog: false }); W.papillons = [];
  for (let i = 0; i < 6; i++) { const g = new THREE.Group(); g.position.set(-32 + i * 13, 11.5 + (i % 3) * 1.6, -30 - (i % 2) * 5); scene.add(g); const m = W.nuages; [[0, 0, 1.5], [1.5, -.2, 1.1], [-1.5, -.25, 1.15], [.6, .7, 1.05]].forEach(([x, y, q]) => mesh(sph(q, 14), m, x, y, 0, g, false)); W.anim.push((dt) => { g.position.x += dt * .25; if (g.position.x > 45) g.position.x = -45; }); }
  // Papillons
  for (let i = 0; i < 3; i++) { const g = new THREE.Group(), c = ['#ffd84f', '#8ed3f5', '#ffa6c1'][i], wg = new THREE.CircleGeometry(.16, 12); scene.add(g); W.papillons.push(g); const a = mesh(wg, mat(c, { side: 2 }), 0, 0, 0, g, false), b = mesh(wg, a.material, 0, 0, 0, g, false); a.geometry = wg.clone().translate(.15, 0, 0); b.geometry = wg.clone().translate(-.15, 0, 0); const p = rand(9); W.anim.push((dt, t) => { const f = Math.sin(t * 18 + i) * 1.1; a.rotation.y = f; b.rotation.y = -f; g.rotation.x = -.8; g.position.set([-8, 7.6, -5][i] + Math.sin(t * .5 + p) * 1.6, 1.2 + Math.sin(t * 1.7 + p) * .35, [3, 3.6, 5.9][i] + Math.cos(t * .4 + p) * 1); }); }

  // Salon : la coque est reconstruite quand on agrandit (hx = demi-largeur).
  const own = c => new THREE.MeshLambertMaterial({ color: c }), roofM = own('#e0697c'), signM = own('#c9566a'), woodM = own('#fff7ea'), mapped = () => new THREE.MeshLambertMaterial();
  const pole = tex(64, 64, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 64, 64); for (let i = -2; i < 4; i++) { c.fillStyle = i % 2 ? '#e4574c' : '#3f7fc4'; c.beginPath(); c.moveTo(0, i * 32); c.lineTo(64, i * 32 + 32); c.lineTo(64, i * 32 + 48); c.lineTo(0, i * 32 + 16); c.fill(); } }, 1, 2), poleM = new THREE.MeshLambertMaterial({ map: pole }); W.anim.push(dt => { pole.offset.y += dt * .25; });
  const murM = mapped(), coteM = mapped(), solM = mapped(), faceM = mapped(), vitre = new THREE.MeshBasicMaterial({ color: '#c8effa' }); let coque = null, larg = 11.6;
  W.setSize = hx => {
    if (coque) { coque.removeFromParent(); coque.traverse(o => o.geometry?.dispose()); } const S = coque = new THREE.Group(), w = larg = hx * 2; scene.add(S);
    mesh(rbox(w + .6, .3, 8.2, .12), '#c9895a', 0, -.16, 0, S);
    const surf = (a, b, m) => mesh(new THREE.PlaneGeometry(a, b), m, 0, 0, 0, S, false);
    const floor = surf(w, 7.6, solM); floor.position.y = .005; floor.rotation.x = -Math.PI / 2;
    surf(w, 3.5, murM).position.set(0, 1.75, -3.6); for (const k of [-1, 1]) { const c = surf(7.4, 3.5, coteM); c.position.set(k * hx, 1.75, 0); c.rotation.y = -k * Math.PI / 2; }
    mesh(rbox(w + .5, 3.6, .3, .08), '#fff1dc', 0, 1.75, -3.78, S); for (const k of [-1, 1]) mesh(rbox(.3, 3.6, 7.8, .08), '#fff1dc', k * (hx + .17), 1.75, 0, S);
    for (const [l, x, z, ry] of [[w, 0, -3.56, 0], [7.4, -hx + .04, 0, Math.PI / 2], [7.4, hx - .04, 0, Math.PI / 2]]) { mesh(rbox(l, .8, .08, .03), woodM, x, .4, z, S, false).rotation.y = ry; mesh(rbox(l, .08, .14, .03), '#f0c892', x, .82, z, S, false).rotation.y = ry; }
    mesh(rbox(w + 1.1, .34, .8, .15), roofM, 0, 3.7, -3.75, S); for (const k of [-1, 1]) { mesh(rbox(.8, .34, 8.1, .15), roofM, k * (hx + .17), 3.7, 0, S); mesh(cyl(.07, .07, .7, 10), signM, k * 1.8, 3.95, -3.6, S); }
    mesh(rbox(4.8, 1.25, .22, .2), signM, 0, 4.55, -3.6, S); mesh(new THREE.PlaneGeometry(4.6, 1.1), faceM, 0, 4.55, -3.48, S, false);
    const px = hx + .2; mesh(cyl(.2, .2, 1.3), poleM, px, 1.7, 4.05, S); mesh(sph(.23), '#ffd166', px, 2.42, 4.05, S); mesh(sph(.23), '#ffd166', px, 1.0, 4.05, S);
    const win = (x, y, z, ry) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; S.add(g); mesh(rbox(1.7, 1.5, .1, .2), '#fff7ea', 0, 0, 0, g); mesh(rbox(1.45, 1.25, .06, .14), vitre, 0, 0, .04, g, false); mesh(rbox(.07, 1.3, .06, .02), '#fff7ea', 0, 0, .08, g); mesh(rbox(1.5, .07, .06, .02), '#fff7ea', 0, 0, .08, g); mesh(rbox(1.8, .1, .3, .04), '#f0c892', 0, -.78, .12, g); };
    win(-hx + .06, 2.1, .6, Math.PI / 2); win(hx - .06, 2.2, .9, -Math.PI / 2);
    mesh(rbox(1.9, .06, .8, .03), '#7fc7c0', 2.6, .02, 3.55, S, false); mesh(rbox(1.6, .02, .55, .01), '#a6dcd6', 2.6, .055, 3.55, S, false);
    W.setEtages();
    arbres.forEach(a => { const { x, z } = a.position; a.visible = !(Math.abs(x) < hx + 1.7 && z > -5 && z < 5.6 && hx > 6); }); // on fait de la place
  };

  // Les étages du salon : une façade derrière l'enseigne, un toit-terrasse, des cheminées pour les sous-sols.
  let hautG = null, ouverts = {}; W.setEtages = e => {
    if (e) ouverts = e; hautG?.traverse(o => o.geometry?.dispose()); hautG?.removeFromParent(); if (!coque) return; const S = hautG = new THREE.Group(), w = larg * .86, z = -5; coque.add(S);
    if (ouverts.prive) { mesh(rbox(w, 2.7, 2.1, .12), '#fff1dc', 0, 4.9, z, S); mesh(rbox(w + .5, .28, 2.5, .12), roofM, 0, 6.3, z, S); const n = Math.floor((w - 4.6) / 2 / 1.5); for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const x = s * (w / 2 - .95 - i * 1.5); mesh(rbox(1.1, 1.4, .1, .3), '#fff7ea', x, 5.0, z + 1.06, S); mesh(rbox(.88, 1.18, .08, .24), vitre, x, 5.0, z + 1.1, S, false); mesh(rbox(.05, 1.18, .05, .02), '#fff7ea', x, 5, z + 1.15, S); mesh(rbox(1.2, .16, .3, .05), signM, x, 4.25, z + 1.2, S); for (let k = 0; k < 4; k++) mesh(sph(.1, 8), ['#ff8fa3', '#ffd84f', '#b48bf0'][k % 3], x - .4 + k * .27, 4.4, z + 1.25, S); } }
    if (ouverts.terrasse) { for (let i = 0; i <= w / .6; i++) mesh(cyl(.045, .055, .6, 6), '#fff7ea', -w / 2 + .1 + i * .6, 6.7, z + 1, S); mesh(rbox(w + .2, .1, .16, .04), signM, 0, 7.02, z + 1, S); mesh(cyl(.05, .05, 1.8, 8), '#fff7ea', -w * .3, 7.2, z, S); mesh(new THREE.ConeGeometry(1.1, .5, 8), '#ffd166', -w * .3, 8.1, z, S); for (let i = 0; i < 5; i++) mesh(sph(.42, 10), i % 2 ? '#7dc962' : '#69b954', w * .16 + i * .6, 6.75, z, S); for (let i = 0; i < 6; i++) mesh(sph(.09, 8), '#b48bf0', w * .14 + i * .55, 7.15, z + .3, S); }
    if (ouverts.spa) { mesh(cyl(.26, .3, 1.5, 16), '#4fb6a8', larg / 2 - .7, 4.4, z + .4, S); mesh(cyl(.34, .34, .16, 16), '#fff7ea', larg / 2 - .7, 5.2, z + .4, S); for (let i = 0; i < 3; i++) mesh(sph(.22 + i * .08, 10), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .55 - i * .13 }), larg / 2 - .7 + i * .12, 5.6 + i * .42, z + .4, S, false); }
    if (ouverts.labo) { const x = -larg / 2 + .7; mesh(cyl(.12, .12, 1.5, 12), '#9fb0bd', x, 4.4, z + .4, S); mesh(sph(.42, 16), '#8ff0d2', x, 5.4, z + .4, S); mesh(cyl(.12, .15, .45, 12), '#d6f7ee', x, 5.9, z + .4, S); }
  };

  // Papier peint, sol, boiseries, toit et enseigne choisis par le joueur.
  const cover = (m, w, h, canvas, n) => { m.map?.dispose(); const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w * n, h * n); t.anisotropy = 8; m.map = t; m.needsUpdate = true; };
  W.setWall = (canvas, n) => { cover(murM, larg, 3.5, canvas, n); cover(coteM, 7.4, 3.5, canvas, n); };
  W.setFloor = (canvas, n) => cover(solM, larg, 7.6, canvas, n);
  W.setWood = c => woodM.color.set(c);
  W.setRoof = (c, name) => { roofM.color.set(c); signM.color.set(c).multiplyScalar(.82); faceM.map?.dispose(); faceM.map = signTex(name, c); faceM.needsUpdate = true; };

  // La lumière suit la journée : matin clair, fin d'après-midi dorée, puis la nuit.
  const col = c => new THREE.Color(c), J = { ciel: col('#a9e0ee'), brume: col('#c4ebef'), sol: col('#fff0d0'), haut: col('#fff6e6'), bas: col('#cfdcae') }, C = { ciel: col('#ffd2a6'), brume: col('#ffe0bd'), sol: col('#ffb877'), haut: col('#ffeedd'), bas: col('#d9c9a0') }, N = { ciel: col('#1d2c57'), brume: col('#26396b'), sol: col('#9fb6ff'), haut: col('#8fa3ea'), bas: col('#5a6796') };
  const mel = (out, k, or, n) => out.copy(J[k]).lerp(C[k], or).lerp(N[k], n), vJ = col('#c8effa'), vN = col('#31487f'), nJ = col('#ffffff'), nN = col('#4a5c92');
  // Deux vraies lumières (le plafonnier, et une lueur qui suit le joueur dehors) ; le reste est peint.
  const plafond = new THREE.PointLight('#ffdca8', 0, 16, 1.1), lueur = new THREE.PointLight('#ffcf8f', 0, 7, 1.2); plafond.position.set(0, 3.3, 2.6); scene.add(plafond, lueur);
  const feux = new THREE.Group(); scene.add(feux); const rond = tex(128, 128, c => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,214,140,1)'); g.addColorStop(.35, 'rgba(255,196,110,.42)'); g.addColorStop(1, 'rgba(255,180,90,0)'); c.clearRect(0, 0, 128, 128); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  const feu = o => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, ...o }), flaqueM = feu({ map: rond }), haloM = new THREE.SpriteMaterial({ map: rond, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), vitreM = feu({ color: '#ffb84f' });
  const halo = (x, y, z, q) => { const h = new THREE.Sprite(haloM); h.position.set(x, y, z); h.scale.setScalar(q); feux.add(h); }, flaque = (x, z, q) => { const m = mesh(new THREE.PlaneGeometry(q, q), flaqueM, x, .06, z, feux, false); m.rotation.x = -Math.PI / 2; m.renderOrder = 1; }, carreau = (x, y, z, w, h) => mesh(new THREE.PlaneGeometry(w, h), vitreM, x, y, z, feux, false);
  for (const s of [-1, 1]) { const x = s * 6.15; mesh(cyl(.06, .09, 1.5, 8), '#46607d', x, .75, 5.7, scene); mesh(sph(.2, 12), '#fff0b8', x, 1.6, 5.7, scene); mesh(new THREE.ConeGeometry(.27, .2, 10), '#46607d', x, 1.83, 5.7, scene); halo(x, 1.6, 5.8, 2); flaque(x, 6, 4.6); }
  for (const x of [-12, 11.7, 28.3, -28.3, 39.6]) { halo(x, 2.85, 6, 3); flaque(x, 6.6, 7); }
  for (const x of [-17, 16.3]) { carreau(x - .75, 1.6, 3.26, 2.7, 1.2); carreau(x + 1.8, 1.5, 3.26, .7, .75); flaque(x - .4, 4.9, 6.5); }
  for (const [x, z] of [[-11.5, -10], [11.5, -10.5], [-20, -17], [20, -18]]) for (const s of [-1, 1]) carreau(x + s * 1.3, 1.6, z + 1.79, .78, .78);
  // Lucioles
  const L = 46, lp = Array.from({ length: L }, (_, i) => [-26 + i * 1.42 + rand(1), rand(.4, 1.9), i % 3 ? rand(5.2, 11.6) : rand(-1, 4.6), rand(9)]).map(p => { if (p[2] < 5 && Math.abs(p[0]) < 9.6) p[2] = rand(5.2, 11.6); return p; }), lg = new THREE.BufferGeometry(), la = new THREE.Float32BufferAttribute(new Float32Array(L * 3), 3); lg.setAttribute('position', la); const lucM = new THREE.PointsMaterial({ map: rond, color: '#e8ff9a', size: .42, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), luc = new THREE.Points(lg, lucM); luc.frustumCulled = false; scene.add(luc);
  W.anim.push((dt, t) => { luc.visible = W.nuit > .05; if (!luc.visible) return; for (let i = 0; i < L; i++) { const p = lp[i], on = Math.sin(t * 1.3 + p[3] * 5) > -.45; la.setXYZ(i, p[0] + Math.sin(t * .5 + p[3]) * .9, on ? p[1] + Math.sin(t * .9 + p[3] * 2) * .4 : -9, p[2] + Math.cos(t * .4 + p[3]) * .6); } la.needsUpdate = true; });
  W.nuit = 0;
  // k : heure de la journée, de 0 (matin) à 1 (nuit). `clair` atténue la nuit (mode déco).
  W.setTime = (k, clair = 0, qui) => {
    const l = (a, b) => { const t = Math.min(1, Math.max(0, (k - a) / (b - a))); return t * t * (3 - 2 * t); }, or = l(.2, .72), n = W.nuit = l(.72, 1) * (1 - clair * .6);
    mel(scene.background, 'ciel', or, n); mel(scene.fog.color, 'brume', or, n); mel(sun.color, 'sol', or, n); mel(W.hemi.color, 'haut', or, n); mel(W.hemi.groundColor, 'bas', or, n); sun.intensity = 2.3 - 1.2 * n; W.hemi.intensity = 2.35 - 1.05 * n; sun.position.set(-7 - 5 * or + 6 * n + W.cx, 15 - 5 * or + n, 11 + 4 * n);
    plafond.intensity = 15 * n * larg / 11.6; plafond.distance = larg / 2 + 9; lueur.intensity = 6 * n; if (qui) lueur.position.set(qui.x, 1.9, qui.z + 2.6);
    vitre.color.copy(vJ).lerp(vN, n); W.nuages.color.copy(nJ).lerp(nN, n); flaqueM.opacity = n * .55; haloM.opacity = n; vitreM.opacity = n * .8; lucM.opacity = n; feux.visible = plafond.visible = lueur.visible = n > .02; // le jour, ces lumières ne coûtent rien
    W.papillons.forEach(p => { p.visible = n < .4; });
  };
  // Dehors, les ombres suivent le joueur.
  W.suivre = x => { x = Math.round(x); if (x === W.cx) return; sun.position.x += x - W.cx; sun.target.position.x = W.cx = x; };
  return W;
}
