// Le salon en « maison de poupée », posé dans un petit village.
import * as THREE from '../vendor/three.module.min.js';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
import { seeded, rand } from './util.js';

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
const cyl = (a, b, h, n = 24) => new THREE.CylinderGeometry(a, b, h, n);
const sph = (r, n = 20) => new THREE.SphereGeometry(r, n, Math.round(n * .7));

function tex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t;
}
const TEX = {
  parquet: () => tex(256, 256, (c, w) => { const r = seeded(3), cols = ['#d9a066', '#e0aa70', '#d29759', '#e6b27a']; for (let i = 0; i < 4; i++) { const off = i % 2 * 64; for (let j = -1; j < 2; j++) { c.fillStyle = cols[(r() * 4) | 0]; c.fillRect(j * 128 + off, i * 64, 128, 64); c.fillStyle = 'rgba(120,70,30,.28)'; c.fillRect(j * 128 + off, i * 64, 3, 64); } c.fillStyle = 'rgba(120,70,30,.28)'; c.fillRect(0, i * 64, w, 3); } }, 4, 3),
  damier: () => tex(128, 128, c => { c.fillStyle = '#fff6ea'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#f29aa2'; c.fillRect(0, 0, 64, 64); c.fillRect(64, 64, 64, 64); }, 6, 4),
  menthe: () => tex(128, 128, c => { c.fillStyle = '#bfe5d6'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#d3efe3'; for (const [x, y] of [[32, 32], [96, 96]]) { for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(x + Math.cos(i * 1.257) * 9, y + Math.sin(i * 1.257) * 9, 7, 0, 7); c.fill(); } c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); c.fillStyle = '#d3efe3'; } }, 5, 1.6),
  peche: () => tex(128, 32, c => { c.fillStyle = '#ffd3b8'; c.fillRect(0, 0, 128, 32); c.fillStyle = '#ffe3cf'; c.fillRect(0, 0, 64, 32); c.fillStyle = '#fff3e6'; c.fillRect(62, 0, 5, 32); }, 9, 1),
  herbe: () => tex(256, 256, c => { c.fillStyle = '#8fcf63'; c.fillRect(0, 0, 256, 256); const r = seeded(9); for (let i = 0; i < 90; i++) { c.fillStyle = r() > .5 ? 'rgba(160,220,110,.75)' : 'rgba(110,185,80,.5)'; const x = r() * 256, y = r() * 256, s = 5 + r() * 5; c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s, y + s * .7); c.lineTo(x - s, y + s * .7); c.fill(); } }, 26, 26),
  marguerite: () => tex(512, 512, c => { c.translate(256, 256); c.fillStyle = '#7fc7c0'; c.beginPath(); c.arc(0, 0, 256, 0, 7); c.fill(); c.fillStyle = '#fffaf0'; for (let i = 0; i < 12; i++) { c.save(); c.rotate(i * Math.PI / 6); c.beginPath(); c.ellipse(0, -145, 40, 92, 0, 0, 7); c.fill(); c.restore(); } c.fillStyle = '#ffc94d'; c.beginPath(); c.arc(0, 0, 72, 0, 7); c.fill(); }),
  auvent: () => tex(128, 16, c => { c.fillStyle = '#ef7d8e'; c.fillRect(0, 0, 64, 16); c.fillStyle = '#fff7ea'; c.fillRect(64, 0, 64, 16); }, 9, 1),
  poster: () => tex(256, 320, c => { c.fillStyle = '#ffd98a'; c.fillRect(0, 0, 256, 320); c.fillStyle = '#5b3a5e'; c.beginPath(); c.ellipse(128, 150, 88, 100, 0, 0, 7); c.fill(); c.fillRect(40, 150, 176, 90); c.fillStyle = '#f5c7a4'; c.beginPath(); c.ellipse(128, 172, 58, 66, 0, 0, 7); c.fill(); c.fillStyle = '#5b3a5e'; c.fillRect(68, 100, 120, 42); c.fillStyle = '#ef7d8e'; c.fillRect(0, 272, 256, 48); }),
};
function signTex() {
  return tex(1024, 256, c => {
    c.fillStyle = '#ef7d8e'; c.fillRect(0, 0, 1024, 256); c.strokeStyle = '#fff7ea'; c.lineWidth = 12; c.setLineDash([2, 26]); c.lineCap = 'round'; c.strokeRect(28, 28, 968, 200); c.setLineDash([]);
    c.fillStyle = '#fff7ea'; c.font = '700 150px "Baloo 2", "Nunito", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Le Studio', 512, 142);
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
function plant(x, z, s, parent) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g);
  mesh(cyl(.3, .22, .42), '#e98b5b', 0, .21, 0, g); mesh(cyl(.27, .27, .04), '#6b4a34', 0, .42, 0, g);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, l = mesh(sph(.3, 12), i % 2 ? '#4fae6a' : '#67c07a', Math.cos(a) * .26, .75 + (i % 3) * .24, Math.sin(a) * .26, g); l.scale.set(.42, 1.25, .2); l.rotation.set(Math.sin(a) * .6, -a + Math.PI / 2, 0); l.rotateX(.6); }
  return g;
}
function chair(x, z, c, parent) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  mesh(cyl(.42, .48, .08), '#d8dee3', 0, .04, 0, g); mesh(cyl(.08, .08, .34), '#c3ccd4', 0, .22, 0, g);
  mesh(rbox(.95, .2, .9, .1), c, 0, .46, 0, g); mesh(rbox(.9, .62, .18, .09), c, 0, .82, .42, g);
  for (const s of [-1, 1]) { mesh(rbox(.13, .1, .7, .05), '#fff3e0', s * .52, .74, .02, g); mesh(rbox(.08, .26, .08, .03), '#c3ccd4', s * .52, .6, -.18, g); }
  return g;
}
function mirror(x, parent) {
  const g = new THREE.Group(); g.position.set(x, 0, -3.36); parent.add(g);
  mesh(rbox(1.7, 1.75, .12, .3), '#fff7ea', 0, 1.95, 0, g);
  mesh(rbox(1.42, 1.47, .06, .24), new THREE.MeshPhongMaterial({ color: '#bfe6f2', emissive: '#4a8ea8', emissiveIntensity: .35, shininess: 90 }), 0, 1.95, .06, g, false);
  const gl = mesh(new THREE.PlaneGeometry(.14, 1.0), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .5 }), -.3, 2.0, .1, g, false); gl.rotation.z = -.5;
  const gl2 = mesh(new THREE.PlaneGeometry(.06, .8), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .5 }), -.1, 1.95, .1, g, false); gl2.rotation.z = -.5;
  for (let i = 0; i < 5; i++) mesh(sph(.075, 12), new THREE.MeshBasicMaterial({ color: '#fff0b8' }), -.6 + i * .3, 2.92, .1, g, false);
  mesh(rbox(1.8, .12, .5, .05), '#c98b58', 0, .95, .22, g);
  const cols = ['#ef7d8e', '#ffd166', '#6fc3df', '#8fcf63'];
  cols.forEach((c, i) => { mesh(cyl(.07, .08, .22, 14), c, -.66 + i * .2, 1.12, .24, g); mesh(cyl(.035, .035, .07, 10), '#fff7ea', -.66 + i * .2, 1.26, .24, g); });
  mesh(cyl(.1, .09, .2, 14), '#fff7ea', .55, 1.11, .24, g); for (const [a, b] of [[-.03, .2], [.04, -.15]]) { const c = mesh(rbox(.04, .3, .04, .01), '#8a5a3c', .55 + a, 1.28, .24, g); c.rotation.z = b; }
}

export const SPOTS = {
  aisle: .75,
  bac: { x: -4.1, z: -2.0, seat: [-4.1, .12, -2.12], rot: 0, work: [-3.0, -1.7] },
  fauteuil1: { x: -1.0, z: -2.05, seat: [-1.0, .2, -2.05], rot: Math.PI, work: [-1.0, -.95] },
  fauteuil2: { x: 1.7, z: -2.05, seat: [1.7, .2, -2.05], rot: Math.PI, work: [1.7, -.95] },
  bench: [[4.85, .06, -.15], [4.85, .06, 1.0], [4.85, .06, 2.15]],
  caisse: { x: -4.1, z: 2.2, work: [-3.0, 1.7] },
  door: [2.6, 3.9], street: [9, 7.2],
};

export function buildWorld(scene) {
  const W = { obstacles: [], anim: [] }, r = seeded(21);
  scene.background = new THREE.Color('#a9e0ee'); scene.fog = new THREE.Fog('#c4ebef', 38, 78);
  W.hemi = new THREE.HemisphereLight('#fff6e6', '#cfdcae', 2.35); scene.add(W.hemi);
  const sun = W.sun = new THREE.DirectionalLight('#fff0d0', 2.3); sun.position.set(-7, 15, 11); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 13, bottom: -11, near: 1, far: 45 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .035; sun.shadow.radius = 5; scene.add(sun);

  // Extérieur
  const ground = mesh(new THREE.PlaneGeometry(130, 130, 60, 60), new THREE.MeshLambertMaterial({ map: TEX.herbe() }), 0, -.06, -8, scene, false); ground.rotation.x = -Math.PI / 2;
  const path = '#ead7a4';
  for (let i = 0; i < 24; i++) { const x = -14 + i * 1.5, s = mesh(cyl(.92, .92, .07, 18), i % 2 ? path : '#e2cc95', x, -.035 + (i % 2) * .02, 7.3 + Math.sin(i) * .25, scene, false); s.scale.z = .8; }
  for (let i = 0; i < 3; i++) mesh(cyl(.8, .8, .07, 18), i % 2 ? path : '#e2cc95', 2.6 + 0, -.02 + (i % 2) * .02, 4.6 + i * 1.0, scene, false);
  const kinds = ['rond', 'fruit', 'cerisier', 'sapin'];
  [[-8.2, -1, 1.2, 2], [-9.6, 3, 1, 1], [-8, 5.0, .8, 3], [8.4, 1.8, 1.15, 0], [9.6, -2.4, 1.3, 2], [7.7, 4.8, .8, 1], [-12.5, -4, 1.5, 0], [13, -4, 1.5, 3], [-6.4, -7, 1.5, 3], [6.8, -7, 1.5, 1], [-1.5, -8.5, 1.7, 2], [2.6, -8, 1.6, 0], [-12, 9.6, 1.1, 0], [12.5, 4, 1.2, 2]].forEach(([x, z, s, k]) => tree(x, z, s, scene, kinds[k], r));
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
    const q = seeded(s * 77), pts = Array.from({ length: 24 }, () => { let x, z; do { x = -15 + q() * 30; z = -6 + q() * 17; } while ((Math.abs(x) < 6.6 && z < 4.6) || (z > 6 && z < 8.5) || (Math.abs(x - 2.6) < 1.3 && z > 3)); return [x, z]; });
    fl(24, new THREE.SphereGeometry(.13, 8, 6).scale(1, .6, 1), c, .3, i => pts[i]); fl(24, cyl(.025, .025, .34, 5), '#5cab4a', .12, i => pts[i]);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = s * (6.7 + i * .9); mesh(rbox(.14, .8, .14, .05), '#fff7ea', x, .36, 5.7, scene); if (i < 4) { mesh(rbox(.9, .1, .07, .03), '#fff7ea', x + s * .45, .5, 5.7, scene); mesh(rbox(.9, .1, .07, .03), '#fff7ea', x + s * .45, .25, 5.7, scene); } }
  // Nuages
  for (let i = 0; i < 6; i++) { const g = new THREE.Group(); g.position.set(-32 + i * 13, 11.5 + (i % 3) * 1.6, -30 - (i % 2) * 5); scene.add(g); const m = new THREE.MeshBasicMaterial({ color: '#fff', fog: false }); [[0, 0, 1.5], [1.5, -.2, 1.1], [-1.5, -.25, 1.15], [.6, .7, 1.05]].forEach(([x, y, q]) => mesh(sph(q, 14), m, x, y, 0, g, false)); W.anim.push((dt) => { g.position.x += dt * .25; if (g.position.x > 45) g.position.x = -45; }); }
  // Papillons
  for (let i = 0; i < 3; i++) { const g = new THREE.Group(), c = ['#ffd84f', '#8ed3f5', '#ffa6c1'][i], wg = new THREE.CircleGeometry(.16, 12); scene.add(g); const a = mesh(wg, mat(c, { side: 2 }), 0, 0, 0, g, false), b = mesh(wg, a.material, 0, 0, 0, g, false); a.geometry = wg.clone().translate(.15, 0, 0); b.geometry = wg.clone().translate(-.15, 0, 0); const p = rand(9); W.anim.push((dt, t) => { const f = Math.sin(t * 18 + i) * 1.1; a.rotation.y = f; b.rotation.y = -f; g.rotation.x = -.8; g.position.set([-8, 7.6, -5][i] + Math.sin(t * .5 + p) * 1.6, 1.2 + Math.sin(t * 1.7 + p) * .35, [3, 3.6, 5.9][i] + Math.cos(t * .4 + p) * 1); }); }

  // Salon : sol et murs
  mesh(rbox(12.2, .3, 8.2, .12), '#c9895a', 0, -.16, 0, scene);
  const floor = W.floor = mesh(new THREE.PlaneGeometry(11.6, 7.6), new THREE.MeshLambertMaterial({ map: TEX.parquet() }), 0, .005, 0, scene, false); floor.rotation.x = -Math.PI / 2;
  const wm = new THREE.MeshLambertMaterial({ map: TEX.menthe() }), wmS = new THREE.MeshLambertMaterial({ map: TEX.menthe() }); wmS.map.repeat.set(3.4, 1.6);
  const back = mesh(new THREE.PlaneGeometry(11.6, 3.5), wm, 0, 1.75, -3.6, scene, false);
  const L = mesh(new THREE.PlaneGeometry(7.4, 3.5), wmS, -5.8, 1.75, 0, scene, false); L.rotation.y = Math.PI / 2;
  const R = mesh(new THREE.PlaneGeometry(7.4, 3.5), wmS, 5.8, 1.75, 0, scene, false); R.rotation.y = -Math.PI / 2;
  mesh(rbox(12.1, 3.6, .3, .08), '#fff1dc', 0, 1.75, -3.78, scene); mesh(rbox(.3, 3.6, 7.8, .08), '#fff1dc', -5.97, 1.75, 0, scene); mesh(rbox(.3, 3.6, 7.8, .08), '#fff1dc', 5.97, 1.75, 0, scene);
  // Plinthe et lambris
  for (const [w, x, z, ry] of [[11.6, 0, -3.56, 0], [7.4, -5.76, 0, Math.PI / 2], [7.4, 5.76, 0, Math.PI / 2]]) { mesh(rbox(w, .8, .08, .03), '#fff7ea', x, .4, z, scene, false).rotation.y = ry; mesh(rbox(w, .08, .14, .03), '#f0c892', x, .82, z, scene, false).rotation.y = ry; }
  // Toit et enseigne
  const roof = mesh(rbox(12.7, .34, .8, .15), '#e0697c', 0, 3.7, -3.75, scene);
  for (const s of [-1, 1]) mesh(rbox(.8, .34, 8.1, .15), '#e0697c', s * 5.97, 3.7, 0, scene);
  const sign = mesh(rbox(4.8, 1.25, .22, .2), '#c9566a', 0, 4.55, -3.6, scene), st = signTex();
  const face = mesh(new THREE.PlaneGeometry(4.6, 1.1), new THREE.MeshLambertMaterial({ map: st }), 0, 4.55, -3.48, scene, false);
  document.fonts?.load('700 40px "Baloo 2"').then(() => { face.material.map = signTex(); face.material.needsUpdate = true; }).catch(() => {});
  for (const s of [-1, 1]) { mesh(cyl(.07, .07, .7, 10), '#c9566a', s * 1.8, 3.95, -3.6, scene); }
  // Enseigne de barbier
  const pole = tex(64, 64, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 64, 64); for (let i = -2; i < 4; i++) { c.fillStyle = i % 2 ? '#e4574c' : '#3f7fc4'; c.beginPath(); c.moveTo(0, i * 32); c.lineTo(64, i * 32 + 32); c.lineTo(64, i * 32 + 48); c.lineTo(0, i * 32 + 16); c.fill(); } }, 1, 2);
  mesh(cyl(.2, .2, 1.3), new THREE.MeshLambertMaterial({ map: pole }), 6.0, 1.7, 4.05, scene); mesh(sph(.23), '#ffd166', 6.0, 2.42, 4.05, scene); mesh(sph(.23), '#ffd166', 6.0, 1.0, 4.05, scene); W.anim.push(dt => { pole.offset.y += dt * .25; });

  // Fenêtres
  const win = (x, y, z, ry) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g); mesh(rbox(1.7, 1.5, .1, .2), '#fff7ea', 0, 0, 0, g); mesh(rbox(1.45, 1.25, .06, .14), new THREE.MeshBasicMaterial({ color: '#c8effa' }), 0, 0, .04, g, false); mesh(rbox(.07, 1.3, .06, .02), '#fff7ea', 0, 0, .08, g); mesh(rbox(1.5, .07, .06, .02), '#fff7ea', 0, 0, .08, g); mesh(rbox(1.8, .1, .3, .04), '#f0c892', 0, -.78, .12, g); };
  win(-5.74, 2.1, .6, Math.PI / 2); win(5.74, 2.2, .9, -Math.PI / 2);

  // Bac à shampoing
  const b = new THREE.Group(); b.position.set(-4.1, 0, -2.3); scene.add(b);
  mesh(rbox(1.0, .22, 1.2, .1), '#6fc3df', 0, .42, .35, b); mesh(rbox(.9, .36, .9, .1), '#5aafcd', 0, .18, .35, b); mesh(rbox(1.0, .75, .2, .1), '#6fc3df', 0, .8, -.2, b);
  mesh(rbox(1.25, .95, .65, .12), '#fff7ea', 0, .48, -.72, b); const bowl = mesh(new THREE.SphereGeometry(.52, 24, 12, 0, 6.3, Math.PI / 2, Math.PI / 2), mat('#ffffff', { side: 2 }), 0, 1.3, -.62, b); bowl.scale.y = .8;
  mesh(new THREE.TorusGeometry(.52, .06, 10, 28), '#ffffff', 0, 1.3, -.62, b).rotation.x = Math.PI / 2; mesh(cyl(.05, .05, .4, 10), '#c3ccd4', 0, 1.45, -1.05, b); mesh(rbox(.1, .08, .35, .03), '#c3ccd4', 0, 1.64, -.92, b);
  mesh(rbox(1.7, .1, .3, .04), '#c98b58', -4.1, 2.2, -3.42, scene); ['#ef7d8e', '#8fcf63', '#ffd166', '#b48bf0', '#6fc3df'].forEach((c, i) => { mesh(rbox(.2, .34, .2, .06), c, -4.75 + i * .32, 2.42, -3.42, scene); mesh(cyl(.05, .05, .09, 8), '#fff7ea', -4.75 + i * .32, 2.63, -3.42, scene); });

  // Fauteuils et miroirs
  mirror(-1.0, scene); chair(-1.0, -2.05, '#ef7d8e', scene);
  // Coin couleur
  mesh(rbox(1.5, 1.0, .6, .1), '#c98b58', 4.35, .5, -3.2, scene); mesh(rbox(1.6, .1, .7, .04), '#fff7ea', 4.35, 1.03, -3.2, scene);
  for (let k = 0; k < 2; k++) { mesh(rbox(1.6, .09, .3, .03), '#c98b58', 4.35, 1.75 + k * .6, -3.42, scene); ['#d3283a', '#f3b32c', '#2f55cf', '#8d5bd0', '#46a56b', '#f58fb0'].forEach((c, i) => { const t = mesh(cyl(.09, .09, .26, 12), k ? ['#3b2216', '#e9c98a', '#b4512a', '#ef7d57', '#6fc3df', '#fff0d2'][i] : c, 3.7 + i * .26, 1.93 + k * .6, -3.42, scene); }); }
  for (const [c, x] of [['#d3283a', 4.0], ['#f3b32c', 4.4], ['#2f55cf', 4.8]]) { mesh(cyl(.16, .1, .14, 18), '#fff', x, 1.14, -3.12, scene); mesh(cyl(.13, .13, .03, 18), c, x, 1.21, -3.12, scene); }

  // Banquette d'attente
  mesh(rbox(1.0, .36, 3.6, .14), '#ffc46b', 5.05, .3, 1.0, scene); mesh(rbox(.26, .95, 3.6, .13), '#f7b04f', 5.55, .62, 1.0, scene); for (const z of [-.6, 2.6]) mesh(cyl(.06, .06, .2, 8), '#8a5a3c', 4.75, .08, z, scene);
  for (const [z, c] of [[-.15, '#ef7d8e'], [2.1, '#6fc3df']]) { const c2 = mesh(rbox(.18, .5, .5, .09), c, 5.36, .75, z + .4, scene); c2.rotation.z = -.2; }
  // Comptoir
  mesh(rbox(1.0, 1.05, 2.0, .14), '#fff1dc', -4.3, .52, 2.2, scene); mesh(rbox(1.16, .12, 2.16, .05), '#c98b58', -4.3, 1.08, 2.2, scene); for (let i = 0; i < 4; i++) mesh(rbox(.04, .8, .12, .02), '#f6b9a7', -3.79, .5, 1.5 + i * .46, scene, false);
  mesh(rbox(.5, .32, .5, .07), '#7a8794', -4.3, 1.3, 2.7, scene); mesh(rbox(.1, .34, .42, .04), '#94a2af', -4.45, 1.56, 2.7, scene).rotation.z = .25; mesh(cyl(.1, .13, .26, 14), '#6fc3df', -4.2, 1.27, 1.6, scene); for (const [a, c] of [[-.08, '#ff8fa3'], [.08, '#ffd84f'], [0, '#fff']]) mesh(sph(.1, 10), c, -4.2 + a, 1.55 + Math.abs(a), 1.6 + a, scene);
  const po = mesh(new THREE.PlaneGeometry(1, 1.25), new THREE.MeshLambertMaterial({ map: TEX.poster() }), -5.72, 2.15, -1.9, scene, false); po.rotation.y = Math.PI / 2;
  const mat1 = mesh(rbox(1.9, .06, .8, .03), '#7fc7c0', 2.6, .02, 3.55, scene, false); mesh(rbox(1.6, .02, .55, .01), '#a6dcd6', 2.6, .055, 3.55, scene, false);
  plant(5.2, -2.5, .001, scene); plant(-5.2, 3.35, .85, scene);

  W.obstacles.push({ x: -4.1, z: -2.4, r: 1.05 }, { x: -1, z: -2.05, r: .72 }, { x: 4.35, z: -3.2, r: .95 }, { x: 5.1, z: -.4, r: .7 }, { x: 5.1, z: .6, r: .7 }, { x: 5.1, z: 1.6, r: .7 }, { x: 5.1, z: 2.5, r: .7 }, { x: -4.3, z: 1.6, r: .85 }, { x: -4.3, z: 2.7, r: .85 }, { x: -1, z: -3.3, r: .8 });

  // Améliorations achetées en boutique
  const up = W.upgrades = {}, U = id => { const g = up[id] = new THREE.Group(); g.visible = false; scene.add(g); return g; };
  let g = U('fauteuil2'); mirror(1.7, g); chair(1.7, -2.05, '#6fc3df', g);
  g = U('cafe'); mesh(rbox(.8, .8, .6, .1), '#c98b58', 5.3, .4, -1.7, g); mesh(rbox(.5, .6, .42, .1), '#e4574c', 5.3, 1.1, -1.7, g); mesh(rbox(.3, .2, .1, .03), '#3a2c24', 5.05, 1.0, -1.7, g); mesh(cyl(.07, .05, .12, 12), '#fff', 5.0, .87, -1.45, g);
  g = U('plantes'); plant(-5.2, -.6, 1.15, g); plant(3.2, -3.05, 1.2, g); plant(5.15, 3.25, 1.2, g); for (const x of [-2.6, .35]) { mesh(sph(.24, 14), '#fff7ea', x, 3.0, -3.3, g); for (let i = 0; i < 7; i++) mesh(sph(.13, 10), i % 2 ? '#4fae6a' : '#7dcb7f', x + Math.cos(i) * .22, 2.95 - i * .11, -3.25 + Math.sin(i * 2) * .12, g); }
  g = U('tapis'); const ru = mesh(new THREE.CircleGeometry(1.75, 48), new THREE.MeshLambertMaterial({ map: TEX.marguerite() }), .4, .02, 1.3, g, false); ru.rotation.x = -Math.PI / 2;
  g = U('guirlande'); for (let i = 0; i < 25; i++) { const x = -5.6 + i * .466; mesh(sph(.085, 10), new THREE.MeshBasicMaterial({ color: ['#ff8fa3', '#ffd84f', '#8ed3f5', '#a5e07f'][i % 4] }), x, 3.36 - Math.abs(Math.sin(i * Math.PI / 6)) * .26, -3.45, g, false); }
  W.apply = owned => {
    for (const k in up) up[k].visible = owned.includes(k);
    const paper = owned.includes('mur') ? 'peche' : 'menthe', sol = owned.includes('sol') ? 'damier' : 'parquet';
    if (W.paper !== paper) { W.paper = paper; wm.map = TEX[paper](); wmS.map = TEX[paper](); wmS.map.repeat.x *= .64; wm.needsUpdate = wmS.needsUpdate = true; }
    if (W.sol !== sol) { W.sol = sol; floor.material.map = TEX[sol](); floor.material.needsUpdate = true; }
    W.obstacles = W.obstacles.filter(o => !o.up); if (owned.includes('fauteuil2')) W.obstacles.push({ x: 1.7, z: -2.05, r: .72, up: 1 }, { x: 1.7, z: -3.3, r: .8, up: 1 });
    if (owned.includes('cafe')) W.obstacles.push({ x: 5.3, z: -1.7, r: .55, up: 1 });
    if (owned.includes('plantes')) W.obstacles.push({ x: -5.2, z: -.6, r: .4, up: 1 }, { x: 3.2, z: -3.05, r: .4, up: 1 });
  };
  // La lumière suit la journée : matin clair, fin d'après-midi dorée.
  const cA = new THREE.Color('#a9e0ee'), cB = new THREE.Color('#ffd2a6'), sA = new THREE.Color('#fff0d0'), sB = new THREE.Color('#ffb877');
  W.setTime = k => { k = k * k; scene.background.lerpColors(cA, cB, k); scene.fog.color.lerpColors(new THREE.Color('#c4ebef'), new THREE.Color('#ffe0bd'), k); sun.color.lerpColors(sA, sB, k); sun.position.set(-7 - 5 * k, 15 - 5 * k, 11); };
  return W;
}
