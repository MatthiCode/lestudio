// Le paysage de l'île : le sol peint d'après la forme du terrain, la mer et la rivière, les arbres et les fleurs.
import * as THREE from '../vendor/three.module.min.js';
import { cyl, mesh, sph, tex } from './world.js?v=19';
import { CADRE, cote, dCote, dRive, dSente, graine, haut, heurte, MER, obstacle, oter, pente, PLACES, PONTS, rive, sente, sol } from './terrain.js?v=19';
import { seeded } from './util.js?v=19';

// Ce qui cache le joueur s'efface en pointillé autour de lui.
const qui = { value: new THREE.Vector3() }, heureEau = { value: 0 };
export function percer(m) {
  if (m.userData.perce) return m; m.userData.perce = 1; const avant = m.onBeforeCompile; m.onBeforeCompile = (s, r) => {
    avant?.call(m, s, r); s.uniforms.qui = qui; s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vMonde;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\nvMonde = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform vec3 qui; varying vec3 vMonde;\nvoid main() {
      { vec3 a = cameraPosition - qui; float l = length( a ); a /= l; vec3 b = vMonde - qui; float t = dot( b, a ), e = length( b - a * t ); vec2 g = floor( gl_FragCoord.xy / 2.0 ); if ( t > .9 && t < l && ( e < .85 || ( e < 1.3 && mod( g.x + g.y, 2.0 ) < .5 ) ) ) discard; }`);
  }; m.customProgramCacheKey = () => 'perce'; return m;
}
// Le toit et l'enseigne du salon aussi. Les couleurs partagées sont recopiées, celles qu'on repeint restent les mêmes.
const copies = new Map(); export function percerTout(g, propres) { g.traverse(o => { if (!o.isMesh || o.material.userData.perce || o.material.isMeshBasicMaterial) return; if (propres.has(o.material)) { o.material = percer(o.material); o.material.needsUpdate = true; } else { let m = copies.get(o.material); if (!m) copies.set(o.material, m = percer(o.material.clone())); o.material = m; } }); }
export const suivreQui = p => qui.value.set(p.x, p.y + .85, p.z);

// ---- Le sol et l'eau lisent la même image : distances à la mer, à la rivière et aux sentiers.
const demi = THREE.DataUtils.toHalfFloat, champs = new THREE.DataTexture(new Uint16Array(CADRE.nx * CADRE.nz * 4), CADRE.nx, CADRE.nz, THREE.RGBAFormat, THREE.HalfFloatType); champs.minFilter = champs.magFilter = THREE.LinearFilter;
function peindre() { const d = champs.image.data; for (let k = 0, i = 0; i < cote.length; i++) { d[k++] = demi(cote[i]); d[k++] = demi(rive[i]); d[k++] = demi(sente[i]); d[k++] = 0; } champs.needsUpdate = true; }
const lire = `uniform sampler2D champs; varying vec3 vSol; vec4 champ() { return texture2D( champs, ( ( vSol.xz - vec2( ${CADRE.x0.toFixed(2)}, ${CADRE.z0.toFixed(2)} ) ) / ${CADRE.l / (CADRE.nx - 1)} + .5 ) / vec2( ${CADRE.nx}.0, ${CADRE.nz}.0 ) ); }`;
const sommet = s => { s.uniforms.champs = { value: champs }; s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vSol; varying float vRaide;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\nvSol = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz; vRaide = normal.y;'); };
const herbe = () => tex(256, 256, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 256); const r = seeded(9); for (let i = 0; i < 90; i++) { c.fillStyle = r() > .5 ? 'rgba(255,255,255,1)' : 'rgba(170,205,150,.42)'; const x = r() * 256, y = r() * 256, s = 5 + r() * 5; c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s, y + s * .7); c.lineTo(x - s, y + s * .7); c.fill(); } });
// Chaque île a sa saison ; l'herbe et les feuillages changent de teinte.
const SAISONS = [
  { herbe: '#8fcf63', arbres: [['rond', 4], ['fruit', 1], ['cerisier', 2], ['sapin', 2]], fleurs: ['#ff8fa3', '#ffd84f', '#ffffff', '#b48bf0'] },
  { herbe: '#9bd070', arbres: [['cerisier', 5], ['rond', 3], ['sapin', 1]], fleurs: ['#ffb3c6', '#ffffff', '#ff8fa3', '#ffd84f'] },
  { herbe: '#a9c95e', arbres: [['roux', 4], ['dore', 3], ['rond', 1], ['sapin', 2]], fleurs: ['#ff9f4a', '#ffd84f', '#fff7ea', '#e4574c'] },
  { herbe: '#7fcb7a', arbres: [['sapin', 5], ['rond', 3], ['cerisier', 1]], fleurs: ['#8fb4ff', '#ffffff', '#b48bf0', '#ffd84f'] },
];

// ---- Modèles : des petites listes de triangles, recopiées partout sur l'île.
function modele(f) {
  const g = new THREE.Group(), pos = [], nor = [], col = [], V = new THREE.Vector3(), N3 = new THREE.Matrix3(); f(g); g.updateMatrixWorld(true);
  g.traverse(o => { if (!o.isMesh) return; const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = q.attributes.position, n = q.attributes.normal, c = o.material.color; N3.getNormalMatrix(o.matrixWorld); for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); pos.push(V.x, V.y, V.z); V.fromBufferAttribute(n, i).applyMatrix3(N3).normalize(); nor.push(V.x, V.y, V.z); col.push(c.r, c.g, c.b); } });
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), col: new Float32Array(col) };
}
const tronc = (g, a = .16, b = .26, h = 1.1) => mesh(cyl(a, b, h, 7), '#9a6a44', 0, h / 2, 0, g), boule = (g, r, c, x, y, z) => mesh(sph(r, 11), c, x, y, z, g), touffu = (a, b) => g => { tronc(g); boule(g, .95, a, 0, 1.75, 0); boule(g, .68, b, -.55, 1.55, .3); boule(g, .66, a, .6, 1.6, .2); boule(g, .6, b, .1, 2.35, .1); };
const fleurette = c => g => { for (const [x, z, h] of [[0, 0, .3], [.2, .12, .22], [-.17, .15, .25]]) { mesh(cyl(.02, .02, h, 4), '#5cab4a', x, h / 2, z, g); mesh(sph(.1, 6).scale(1, .6, 1), c, x, h, z, g); mesh(sph(.045, 5), '#fff1a8', x, h + .05, z, g); } };
const FORMES = {
  rond: touffu('#69b954', '#7dc962'), cerisier: touffu('#f7b3c6', '#fbcad7'), roux: touffu('#e58a4e', '#f0a262'), dore: touffu('#eebd4b', '#f6d06d'),
  fruit: g => { touffu('#69b954', '#7dc962')(g); for (const [a, b, d] of [[-.5, 1.5, .92], [.55, 1.75, .78], [.05, 2.2, .72], [-.85, 1.9, .35], [.95, 1.45, .55]]) mesh(sph(.15, 8), '#ff7a4c', a, b, d, g); },
  sapin: g => { tronc(g, .15, .22, .9); for (let i = 0; i < 3; i++) mesh(new THREE.ConeGeometry(1.05 - i * .25, 1.05, 10), i % 2 ? '#4fa06a' : '#45935f', 0, 1.35 + i * .62, 0, g); },
  palmier: g => { for (let i = 0; i < 6; i++) mesh(cyl(.13, .17, .58, 7), i % 2 ? '#b98556' : '#a5754a', -.45 * (i / 6) ** 2, .25 + i * .5, 0, g); for (let i = 0; i < 7; i++) { const b = i * .9, f = mesh(sph(.62, 9), i % 2 ? '#5cb85a' : '#74cc62', -.45 + Math.cos(b) * .55, 3.02, Math.sin(b) * .55, g); f.scale.set(1, .16, .36); f.rotation.set(0, -b, -.42, 'YXZ'); } mesh(sph(.13, 7), '#8a5a3c', -.3, 2.85, .15, g); mesh(sph(.12, 7), '#8a5a3c', -.55, 2.83, .12, g); },
  buisson: g => { boule(g, .5, '#69b954', 0, .3, 0); boule(g, .38, '#7dc962', .42, .24, .1); boule(g, .36, '#74bf57', -.4, .22, .08); }, massif: g => { FORMES.buisson(g); for (let i = 0; i < 9; i++) mesh(sph(.08, 6), ['#ff8fa3', '#fff7ea', '#ffb3c6'][i % 3], Math.cos(i * 2.4) * .42, .42 + (i % 3) * .13, Math.sin(i * 2.4) * .3 + .15, g); },
  rocher: g => { const a = mesh(new THREE.IcosahedronGeometry(.62, 1), '#b9b3bd', 0, .24, 0, g); a.scale.set(1.15, .75, .9); a.rotation.y = .6; const b = mesh(new THREE.IcosahedronGeometry(.36, 1), '#a8a2ae', .62, .13, .22, g); b.scale.y = .7; mesh(sph(.3, 8).scale(1.3, .3, 1), '#8fc46a', -.1, .66, -.05, g); },
  galet: g => { mesh(sph(.2, 7).scale(1.2, .5, 1), '#c7c1ca', 0, .04, 0, g); mesh(sph(.13, 7).scale(1.2, .5, 1), '#aea8b4', .27, .03, .1, g); }, touffe: g => { for (let i = 0; i < 5; i++) { const b = mesh(new THREE.ConeGeometry(.05, .34 + (i % 3) * .08, 3), i % 2 ? '#79bd4f' : '#69ad45', Math.cos(i * 1.257) * .09, .15, Math.sin(i * 1.257) * .09, g); b.rotation.set(Math.sin(i * 1.257) * .35, 0, -Math.cos(i * 1.257) * .35); } },
  roseau: g => { for (let i = 0; i < 5; i++) { const x = Math.cos(i * 2.2) * .2, z = Math.sin(i * 2.2) * .16, h = .8 + (i % 3) * .22; mesh(cyl(.018, .026, h, 4), '#6fa851', x, h / 2 - .15, z, g); if (i % 2 === 0) mesh(cyl(.05, .05, .24, 6), '#8a5a3c', x, h - .2, z, g); } }, nenuphar: g => { mesh(cyl(.42, .42, .035, 12, 1), '#5fae5a', 0, 0, 0, g); mesh(cyl(.27, .27, .035, 10), '#78c16b', .55, 0, .28, g); for (let i = 0; i < 6; i++) mesh(sph(.1, 6).scale(1, .7, 1), i % 2 ? '#ffd1e0' : '#ffb3cf', Math.cos(i * 1.05) * .11, .08, Math.sin(i * 1.05) * .11, g); mesh(sph(.06, 6), '#ffe27a', 0, .14, 0, g); },
  champignon: g => { for (const [x, z, k, c] of [[0, 0, 1, '#e4574c'], [.32, .14, .66, '#e4574c'], [-.22, .22, .5, '#f0a262']]) { mesh(cyl(.07 * k, .1 * k, .3 * k, 8), '#fff4e2', x, .15 * k, z, g); mesh(new THREE.SphereGeometry(.24 * k, 10, 6, 0, 6.283, 0, 1.6), c, x, .27 * k, z, g); for (let i = 0; i < 4; i++) mesh(sph(.035 * k, 5), '#fff7ea', x + Math.cos(i * 1.6) * .15 * k, .43 * k, z + Math.sin(i * 1.6) * .15 * k, g); } },
  souche: g => { mesh(cyl(.36, .44, .42, 12), '#9a6a44', 0, .2, 0, g); mesh(cyl(.32, .32, .03, 12), '#e6c08c', 0, .42, 0, g); mesh(cyl(.17, .17, .035, 10), '#d4a66f', 0, .425, 0, g); }, flotte: g => { const a = mesh(cyl(.09, .13, 1.6, 7), '#c2a585', 0, .06, 0, g); a.rotation.z = 1.5; const b = mesh(cyl(.04, .06, .5, 6), '#b39372', .3, .2, 0, g); b.rotation.z = -.6; },
};
const MODELES = {}, forme = k => MODELES[k] ||= modele(k[0] === '#' ? fleurette(k) : FORMES[k]);

export class Nature {
  constructor(scene, W) {
    this.g = new THREE.Group(); this.arbres = []; this.obs = []; scene.add(this.g); this.solM = new THREE.MeshLambertMaterial({ map: herbe() }); this.teinte = { value: new THREE.Color() };
    this.solM.onBeforeCompile = s => { sommet(s); s.uniforms.teinte = this.teinte; s.fragmentShader = s.fragmentShader.replace('void main() {', `${lire} varying float vRaide; uniform vec3 teinte;\nvoid main() {`).replace('#include <map_fragment>', `
      vec4 c = champ(); float grain = texture2D( map, vSol.xz * .2 ).g, tache = sin( vSol.x * .43 + sin( vSol.z * .31 ) * 1.7 ) * sin( vSol.z * .37 + sin( vSol.x * .23 ) * 1.4 ), ond = sin( vSol.x * 2.1 + vSol.z * 1.3 ) * .05 + sin( vSol.z * 3.3 - vSol.x * 1.7 ) * .035;
      vec3 t = teinte * mix( .84, 1.04, grain ) * ( 1.0 + .07 * smoothstep( -.1, .1, tache ) );
      vec3 sable = vec3( .92, .77, .47 ) * mix( .95, 1.03, grain ) * mix( .80, 1.0, smoothstep( .25, .75, c.r + ond ) ), terre = vec3( .80, .61, .35 ) * mix( .93, 1.02, grain );
      t = mix( t, terre, 1.0 - smoothstep( .26, .32, c.g + ond ) ); t = mix( t, sable, 1.0 - smoothstep( 2.5, 2.56, c.r + ond * 3.0 ) );
      float p = c.b + ond; t = mix( t, terre * .93, ( 1.0 - smoothstep( .02, .08, p ) ) * smoothstep( .3, .9, c.r ) ); t = mix( t, vec3( .87, .71, .43 ) * mix( .93, 1.03, grain ), ( 1.0 - smoothstep( -.10, -.04, p ) ) * smoothstep( .3, .9, c.r ) );
      t = mix( t, vec3( .46, .42, .46 ) * ( .9 + .12 * step( .5, fract( vSol.y * 2.2 + ond * 3.0 ) ) ), 1.0 - smoothstep( .74, .79, vRaide + ond * .4 ) );
      diffuseColor.rgb *= t;`); };
    const E = this.eauM = new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true }); E.onBeforeCompile = s => { sommet(s); s.uniforms.temps = heureEau; s.fragmentShader = s.fragmentShader.replace('void main() {', `${lire} uniform float temps;\nvoid main() {`).replace('#include <map_fragment>', `
      vec4 c = champ(); float mer = -c.r, eau = max( mer, -c.g ), larg = smoothstep( -.4, .6, mer ), o = sin( vSol.x * 1.3 + temps ) * .5 + sin( vSol.z * 1.7 - temps * .8 ) * .5;
      vec3 t = mix( vec3( .33, .78, .84 ), vec3( .10, .52, .69 ), smoothstep( .4, 5.0, eau + o * .3 ) ); float a = mix( .55, 1.0, smoothstep( 0.0, mix( .7, 3.0, larg ), eau ) );
      float vague = fract( temps * .11 + .04 * sin( vSol.x * .35 + vSol.z * .4 ) ), loin = ( 1.0 - vague ) * 2.4, f = ( 1.0 - smoothstep( .05, .13, abs( mer - loin + o * .12 ) ) ) * vague * larg * .8;
      f = max( f, ( 1.0 - smoothstep( mix( .05, .16, larg ), mix( .09, .22, larg ), eau + o * mix( .025, .05, larg ) ) ) ); f = max( f, smoothstep( .986, .992, sin( vSol.x * .9 + temps * .5 + sin( vSol.z * 2.3 ) ) * sin( vSol.z * 1.9 - temps * .35 + sin( vSol.x * 1.1 ) ) ) * .7 * step( .5, eau ) );
      diffuseColor = vec4( mix( t, vec3( 1.0 ), f ), max( a, f ) );`); };
    W.anim.push((dt, t) => { heureEau.value = t % 1000; }); this.eau(scene); this.decorM = percer(new THREE.MeshLambertMaterial({ vertexColors: true })); this.sols = [];
  }
  isole(k, x, z, s) { const m = forme(k), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(m.col, 3)); const o = mesh(g, this.decorM, x, sol(x, z) - .04, z); o.scale.setScalar(s); return o; }
  eau(scene) { // des mailles serrées près de l'île, larges au loin
    const l = (a, b) => { const o = []; for (let v = a - 130; v < a; v += 18) o.push(v); for (let v = a; v < b; v += 2.5) o.push(v); for (let v = b; v <= b + 130; v += 18) o.push(v); return o; }, X = l(-48, 52), Z = l(-42, 32), p = [], n = [], i = []; for (const z of Z) for (const x of X) { p.push(x, 0, z); n.push(0, 1, 0); } for (let b = 0; b < Z.length - 1; b++) for (let a = 0; a < X.length - 1; a++) { const k = b * X.length + a; i.push(k, k + X.length, k + 1, k + 1, k + X.length, k + X.length + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(i); const m = mesh(g, this.eauM, 0, MER - .035, 0, scene, false); m.frustumCulled = false; m.receiveShadow = false;
  }
  // Tout refaire pour une autre île.
  refaire() {
    this.sols.forEach(m => { m.geometry.dispose(); m.removeFromParent(); }); this.sols = []; const S = this.saison = SAISONS[graine % SAISONS.length]; this.teinte.value.set(S.herbe).multiplyScalar(1.03); peindre();
    const { nx, nz, x0, z0 } = CADRE, H = (i, j) => haut[Math.min(nz - 1, Math.max(0, j)) * nx + Math.min(nx - 1, Math.max(0, i))], T = 64; // des dalles de 16 m, une maille tous les 50 cm
    for (let J = 0; J < nz - 1; J += T) for (let I = 0; I < nx - 1; I += T) {
      const w = Math.min(T, nx - 1 - I) / 2, h = Math.min(T, nz - 1 - J) / 2, p = [], n = [], u = [], ix = []; for (let b = 0; b <= h; b++) for (let a = 0; a <= w; a++) { const i = I + a * 2, j = J + b * 2, x = x0 + i * .25, z = z0 + j * .25, dx = H(i - 1, j) - H(i + 1, j), dz = H(i, j - 1) - H(i, j + 1), q = Math.hypot(dx, .5, dz); p.push(x, H(i, j) - .035, z); n.push(dx / q, .5 / q, dz / q); u.push(x * .2, z * .2); }
      for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) { if (cote[(J + b * 2) * nx + I + a * 2] < -4.2) continue; const k = b * (w + 1) + a; ix.push(k, k + w + 1, k + 1, k + 1, k + w + 1, k + w + 2); } if (!ix.length) continue;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeBoundingSphere(); g.boundingSphere.radius += 4; const m = mesh(g, this.solM, 0, 0, 0, this.g, false); this.sols.push(m);
    }
    this.planter();
  }
  planter() {
    this.arbres.forEach(m => { m.geometry.dispose(); m.removeFromParent(); }); this.arbres = []; oter(this.obs); this.obs = []; const S = this.saison, r = seeded(graine * 13 + 3), L = [], somme = S.arbres.reduce((s, a) => s + a[1], 0), hasard = () => { let k = r() * somme; for (const [n, p] of S.arbres) if ((k -= p) <= 0) return n; return 'rond'; };
    const pose = (k, x, z, s, tr = 0, y) => { L.push([k, x, y ?? sol(x, z) - .04, z, s, r() * 6.283]); if (tr) this.obs.push(obstacle({ x, z, r: tr })); }, loinDe = (x, z, p, d) => Math.hypot(x - PLACES[p][0], z - PLACES[p][1]) > d;
    const place = (x, z, m) => dCote(x, z) > 3.1 && dRive(x, z) > .9 + m && dSente(x, z) > .5 + m && !heurte(x, z, .5 + m) && !PONTS.some(p => Math.hypot(x - p.x, z - p.z) < 3.4), vert = (x, z) => !(Math.abs(x) < 9.4 && Math.abs(z) < 4.4) && dCote(x, z) > 2.7 && dRive(x, z) > .5 && dSente(x, z) > .18 && !heurte(x, z, .12) && pente(x, z) < .6;
    this.fruitiers = [];
    for (const [x, z] of [[24.6, -7.2], [29.3, -8.6], [24.2, -11.6], [29.4, -12.4], [31.6, -10.4], [23, -14.6], [21.8, -9.2]]) { const a = x + r() * .8 - .4, b = z + r() * .8 - .4; if (!place(a, b, .2)) continue; pose('fruit', a, b, .95 + r() * .15, .42); this.fruitiers.push({ x: a, z: b }); }
    for (const [x, z] of [[-19.2, -20.9], [-15.9, -20.8]]) pose('souche', x, z, 1, .45); pose('champignon', -17.6, -21.7, 1.5, .4); // la clairière et ses sièges
    // La forêt au nord-ouest, des bosquets ailleurs, rien dans la prairie ni devant les maisons.
    for (let j = -38; j < 24; j += 2) for (let i = -42; i < 46; i += 2) {
      const x = i + r() * 1.7, z = j + r() * 1.7, bois = Math.hypot((x + 19) / 1.25, z + 20), bosquet = Math.sin(x * .31 + graine) * Math.sin(z * .29 + 1.7) + Math.sin(x * .17 - z * .13), p = bois < 11 ? .85 : bosquet > .75 ? .7 : bosquet > .2 ? .22 : .07, q = r();
      if (q > p || !place(x, z, .35) || !loinDe(x, z, 'salon', 11.5) || !loinDe(x, z, 'prairie', 5.5) || !loinDe(x, z, 'fontaine', 6) || !loinDe(x, z, 'phare', 5) || !loinDe(x, z, 'clairiere', 4.4) || !loinDe(x, z, 'verger', 7) || !loinDe(x, z, 'maison', 5.4) || !loinDe(x, z, 'mobilier', 7)) continue;
      const a = r(); if (a < .72) pose(bois < 11 && r() < .5 ? 'sapin' : hasard(), x, z, 1 + r() * .5, .4); else if (a < .9) pose(r() < .4 ? 'massif' : 'buisson', x, z, 1 + r() * .45, .5); else pose('rocher', x, z, .8 + r() * .6, .62);
    }
    // Le bord de mer : palmiers, bois flotté, galets.
    for (let n = 0, e = 0; n < 24 && e < 3000; e++) { const x = -44 + r() * 92, z = -40 + r() * 66, d = dCote(x, z); if (d < 1.5 || d > 3 || dSente(x, z) < 1.2 || dRive(x, z) < 1.6 || heurte(x, z, 1.6) || Math.abs(z - 7.3) + Math.abs(x + 34) < 6 || pente(x, z) > .3) continue; pose('palmier', x, z, .85 + r() * .3, .3); n++; }
    for (let n = 0, e = 0; n < 46 && e < 3000; e++) { const x = -44 + r() * 92, z = -40 + r() * 66, d = dCote(x, z), k = n % 6; if (d < .5 || d > 2.4 || dRive(x, z) < 1.2 || heurte(x, z, .5) || pente(x, z) > .3) continue; pose(k === 0 ? 'flotte' : k === 1 ? 'rocher' : 'galet', x, z, k === 1 ? .7 : 1, k === 1 ? .5 : 0); n++; }
    // Au fil de l'eau
    for (let n = 0, e = 0; n < 40 && e < 4000; e++) { const x = -18 + r() * 40, z = -29 + r() * 50, d = dRive(x, z); if (d < -.12 || d > .3 || dCote(x, z) < 1 || PONTS.some(p => Math.hypot(x - p.x, z - p.z) < 2.6)) continue; pose('roseau', x, z, .8 + r() * .5); n++; } for (const [x, z] of [[-2.6, -14.9], [-.6, -13.9], [.8, -15.4], [-4.4, -14.1], [2.2, -14.6]]) pose('nenuphar', x, z, .8 + r() * .4, 0, MER);
    // Fleurs et touffes ; la prairie en est couverte.
    for (let i = 0; i < 1500; i++) { const pr = i < 260, a = r() * 6.283, q = Math.sqrt(r()) * 8, x = pr ? PLACES.prairie[0] + Math.cos(a) * q * 1.2 : -42 + r() * 88, z = pr ? PLACES.prairie[1] + Math.sin(a) * q * .8 : -38 + r() * 60; if (!vert(x, z)) continue; const champ = Math.sin(x * .5 + graine) * Math.sin(z * .6) > .35; pose(pr ? r() < .75 : champ ? r() < .6 : r() < .12, x, z, .85 + r() * .5); const l = L.at(-1); l[0] = l[0] ? S.fleurs[(Math.sin(x * .8) + Math.sin(z * .9) + 2 + r()) * 1 % 4 | 0] : 'touffe'; }
    // Recopie par carrés de 12 m : la carte graphique ne traite que ce qu'on voit.
    const lots = new Map(); for (const o of L) { const k = Math.floor(o[1] / 12) * 100 + Math.floor(o[3] / 12); if (!lots.has(k)) lots.set(k, []); lots.get(k).push(o); }
    for (const l of lots.values()) {
      const n = l.reduce((s, o) => s + forme(o[0]).pos.length, 0), P = new Float32Array(n), Q = new Float32Array(n), C = new Float32Array(n); let k = 0;
      for (const [f, x, y, z, s, a] of l) { const m = forme(f), c = Math.cos(a) , d = Math.sin(a), v = .94 + (a * 7 % 1) * .1; for (let i = 0; i < m.pos.length; i += 3, k += 3) { const X = m.pos[i], Z = m.pos[i + 2], U = m.nor[i], W_ = m.nor[i + 2]; P[k] = x + (X * c + Z * d) * s; P[k + 1] = y + m.pos[i + 1] * s; P[k + 2] = z + (Z * c - X * d) * s; Q[k] = U * c + W_ * d; Q[k + 1] = m.nor[i + 1]; Q[k + 2] = W_ * c - U * d; C[k] = m.col[i] * v; C[k + 1] = m.col[i + 1] * v; C[k + 2] = m.col[i + 2] * v; } }
      const g = new THREE.BufferGeometry(); [['position', P], ['normal', Q], ['color', C]].forEach(([n, a]) => g.setAttribute(n, new THREE.BufferAttribute(a, 3))); g.computeBoundingSphere(); g.boundingSphere.radius += 4; this.arbres.push(mesh(g, this.decorM, 0, 0, 0, this.g));
    }
  }
}
