// Les visites : une île tient dans un code, qu'on envoie à un ami. Ici, on écrit ce code, on le relit
// (sans jamais lui faire confiance : il vient de l'extérieur), et on anime l'ami qui nous reçoit.
import * as THREE from '../vendor/three.module.min.js';
import { mesh, rbox, cyl, sph, tex } from './world.js?v=15';
import { build } from './piece.js?v=15';
import { BOISERIES, BOIS_POSTE, CADRES, M, MURS, SOLS, STAND, TOITS } from './meubles.js?v=15';
import { EQUIPE } from './equipe.js?v=15';
import { ETAGES, TOILES } from './etages.js?v=15';
import { creer, valide } from './perso.js?v=15';

const TETE = 'LS1', BRUT = 'LS0', LONG = 24000, SITE = 'https://matthicode.github.io/lestudio/';
const POSTES = ['bac', 'poste1', 'banquette', 'comptoir'];
export const de = n => (/^[aeiouyhéèêàâîïôœ]/i.test(n) ? 'd\'' : 'de ') + n;

// ---- Du jeu vers le code
function resume(save) {
  const D = save.deco, m = save.maison, r = v => Math.round(v * 100) / 100;
  return {
    i: save.ile ||= Array.from(crypto.getRandomValues(new Uint8Array(8)), b => (b % 36).toString(36)).join(''), j: save.day, p: save.perso, e: Object.keys(save.equipe || {}).filter(k => save.equipe[k].actif),
    d: { n: D.nom, t: D.toit, b: D.bois, m: D.mur, s: D.sol, g: D.taille || 0, o: D.items.map(i => [i.t, r(i.x), r(i.m ? i.y : i.z), i.m || i.r || 0, i.c || 0, i.niv || 1, ...(i.s ? [i.s] : [])]) },
    m: [m.n, m.lit, m.feu, m.cuisine, m.biblio, m.bain, m.mur, m.sol], k: Object.keys(save.etages || {}).filter(k => save.etages[k]), w: save.murs || {}, a: save.toiles || [], q: save.graine?.n || 0, z: save.bricole || 0,
  };
}
const b64 = o => { let s = ''; for (const c of o) s += String.fromCharCode(c); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const lire64 = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
// Fait passer des octets dans un (dé)compresseur, sans jamais dépasser `max` à la sortie.
async function passer(o, flux, max) {
  const lecteur = new Blob([o]).stream().pipeThrough(flux).getReader(), l = []; let n = 0;
  for (;;) { const { done, value } = await lecteur.read(); if (done) break; n += value.length; if (n > max) { lecteur.cancel(); throw Error('trop long'); } l.push(value); }
  const out = new Uint8Array(n); let k = 0; for (const v of l) { out.set(v, k); k += v.length; } return out;
}
export async function ecrire(save) {
  const o = new TextEncoder().encode(JSON.stringify(resume(save)));
  try { return TETE + b64(await passer(o, new CompressionStream('deflate'), 1e6)); } catch { return BRUT + b64(o); } // vieux navigateur : code plus long, mais lisible partout
}
export const lien = code => `${/\.github\.io$/.test(location.hostname) ? location.origin + location.pathname : SITE}#visite=${code}`;
// Deux lectures possibles : le code tel quel, ou recollé si la messagerie l'a coupé en lignes.
export const extraire = t => [t = String(t), t.replace(/\s+/g, '')].map(x => /LS[01][\w-]{20,}/.exec(x)?.[0]).filter((c, i, l) => c && l.indexOf(c) === i);

// ---- Du code vers le jeu : tout est vérifié, ce qui est inconnu est laissé de côté.
const texte = (t, n, defaut) => (typeof t === 'string' ? [...t.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').trim()].slice(0, n).join('') : '') || defaut;
const nb = (v, a, b, d = a) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d, ent = (v, a, b) => Math.round(nb(v, a, b)), parmi = (v, l) => l.includes(v) ? v : l[0], liste = (v, n) => Array.isArray(v) ? v.slice(0, n) : [];
const objet = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, a = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), idm = MURS.map(m => m.id), ids = SOLS.map(m => m.id);
function stand(s) { const q = objet(s), o = {}; for (const k in STAND) if (STAND[k][1].some(([v]) => v === q[k])) o[k] = q[k]; if (q.k) o.k = ent(q.k, 0, CADRES.length - 1); if (q.b) o.b = ent(q.b, 0, BOIS_POSTE.length - 1); return o; }
function propre(o) {
  o = objet(o); const D = objet(o.d), m = liste(o.m, 8), seuls = new Set(), items = [];
  for (const l of liste(D.o, 160)) {
    if (!Array.isArray(l) || !a(M, l[0])) continue; const [t, x, y, r, c, niv, s] = l, mural = M[t].cat === 'mural'; if (M[t].cat === 'poste' && seuls.has(t)) continue; seuls.add(t); if (mural !== ['b', 'l', 'r'].includes(r)) continue;
    items.push({ t, x: nb(x, -9, 9, 0), ...(mural ? { m: r, y: nb(y, .5, 3.5, 2) } : { z: nb(y, -3.6, 3.6, 0), r: ent(r, 0, 3) }), c: ent(c, 0, 20), niv: ent(niv, 1, 3), ...(s ? { s: stand(s) } : {}) });
  }
  const perso = valide(o.p); perso.nom = texte(perso.nom, 14, 'Alex'); if (!/^[a-z0-9]{4,12}$/.test(o.i) || POSTES.some(t => !seuls.has(t))) throw Error('code incomplet');
  const murs = {}; for (const k in ETAGES) { const q = objet(objet(o.w)[k]), z = {}; if (idm.includes(q.mur)) z.mur = q.mur; if (ids.includes(q.sol)) z.sol = q.sol; murs[k] = z; }
  return {
    ile: o.i, day: ent(o.j, 1, 99999), coins: 0, owned: [], album: [], marks: [], visites: {}, perso, equipe: Object.fromEntries(liste(o.e, 9).filter(k => EQUIPE.some(d => d.id === k)).map(k => [k, { n: 0, actif: true }])),
    deco: { nom: texte(D.n, 22, 'Le Studio'), toit: parmi(D.t, TOITS), bois: parmi(D.b, BOISERIES), mur: parmi(D.m, idm), sol: parmi(D.s, ids), taille: ent(D.g, 0, 2), acquis: [], stock: {}, items },
    maison: { n: ent(m[0], 1, 3), lit: ent(m[1], 1, 3), feu: ent(m[2], 1, 3), cuisine: ent(m[3], 1, 3), biblio: ent(m[4], 0, 3), bain: ent(m[5], 0, 3), mur: idm.includes(m[6]) ? m[6] : 'creme', sol: ids.includes(m[7]) ? m[7] : 'clair' }, vuMaison: 1, vuBateau: 1,
    etages: Object.fromEntries(liste(o.k, 12).filter(k => a(ETAGES, k)).map(k => [k, 1])), murs, toiles: [...new Set(liste(o.a, 40).filter(i => Number.isInteger(i) && i >= 0 && i < TOILES.length))], graine: { n: ent(o.q, 0, 4) }, bricole: ent(o.z, 0, 2),
  };
}
export async function relire(code) {
  if (code.length > LONG) throw Error('trop long'); const o = lire64(code.slice(3)), clair = code.startsWith(TETE) ? await passer(o, new DecompressionStream('deflate'), 2e5) : o;
  return propre(JSON.parse(new TextDecoder().decode(clair)));
}

// ---- Le bout du village : la plage, le ponton, le bateau
export const PLAGE = -32.4, QUAI = 7.3;
export function rivage(scene, W) {
  const nappe = (x0, x1, c, y, vague, o) => { const g = new THREE.PlaneGeometry(x1 - x0, 90, 12, 60).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) > (x1 - x0) / 2 - .1) p.setX(i, p.getX(i) + Math.sin(p.getZ(i) * .7) * vague + Math.sin(p.getZ(i) * 1.9) * vague * .4); g.computeVertexNormals(); return mesh(g, new THREE.MeshLambertMaterial({ color: c, ...o }), (x0 + x1) / 2, y, -15, scene, false); };
  nappe(-64, PLAGE + 1.1, '#f6e3b0', -.05, .3); const ecume = nappe(-64, PLAGE - .35, '#ffffff', -.04, .3, { transparent: true, opacity: .8 }); nappe(-64, PLAGE - .6, '#77d3e4', -.03, .3); nappe(-64, PLAGE - 5, '#58bfd9', -.02, .6);
  const large = mesh(new THREE.PlaneGeometry(120, 90), '#58bfd9', -124, -.021, -15, scene, false); large.rotation.x = -Math.PI / 2;
  scene.add(build({ build(g) {
    for (let i = 0; i < 12; i++) mesh(rbox(.46, .1, 1.5, .04), i % 2 ? '#d9a066' : '#c98b58', PLAGE + .3 - i * .5, 0, QUAI, g); for (const x of [0, 2, 4, 5.6]) for (const s of [-1, 1]) { mesh(cyl(.1, .1, .75, 10), '#8a5a3c', PLAGE + .2 - x, .22, QUAI + s * .76, g); mesh(sph(.11, 10), '#fff7ea', PLAGE + .2 - x, .62, QUAI + s * .76, g); }
    for (const [x, z, h, d] of [[-31.7, 2.6, 3, .5], [-32.2, -5.2, 2.7, -.4], [-31.4, -1.4, 3.3, .3]]) { for (let i = 0; i < 6; i++) mesh(cyl(.13, .17, h / 6 + .08, 8), i % 2 ? '#b98556' : '#a5754a', x - d * (i / 6) ** 2, h / 12 + i * h / 6, z, g); for (let i = 0; i < 7; i++) { const b = i * .9, f = mesh(sph(.62, 10), i % 2 ? '#5cb85a' : '#74cc62', x - d + Math.cos(b) * .55, h + .02, z + Math.sin(b) * .55, g); f.scale.set(1, .16, .36); f.rotation.set(0, -b, -.42, 'YXZ'); } mesh(sph(.13, 8), '#8a5a3c', x - d + .15, h - .15, z + .15, g); }
    for (const [x, z, c] of [[-32.1, 9.2, '#ffb3c6'], [-32.5, 5.6, '#fff7ea'], [-31.7, 5.9, '#ffd84f']]) mesh(sph(.12, 8), c, x, -.02, z, g).scale.y = .5;
    for (const s of [-1, 1]) mesh(cyl(.07, .07, 1.5, 8), '#a56b45', -31.2 + s * .95, .75, 5.6, g); mesh(rbox(2.5, .8, .14, .1), '#c98b58', -31.2, 1.45, 5.6, g);
  } }));
  // Le panneau porte le nom de l'île.
  const face = mesh(new THREE.PlaneGeometry(2.3, .62), new THREE.MeshLambertMaterial(), -31.2, 1.45, 5.68, scene, false), dessin = t => tex(512, 138, c => { c.fillStyle = '#fff1d6'; c.fillRect(0, 0, 512, 138); let s = 74; c.fillStyle = '#5a3d35'; c.textAlign = 'center'; c.textBaseline = 'middle'; do { c.font = `700 ${s}px "Baloo 2", Nunito, sans-serif`; s -= 4; } while (c.measureText(t).width > 470 && s > 24); c.fillText(t, 256, 74); });
  const bateau = build({ build(g) {
    const q = mesh(sph(1, 22), '#d9566c', 0, .2, 0, g); q.scale.set(1.35, .42, .72); const l = mesh(sph(1, 22), '#fff7ea', 0, .3, 0, g); l.scale.set(1.38, .2, .75); const p = mesh(cyl(1, 1, .05, 28), '#c98b58', 0, .47, 0, g); p.scale.set(1.2, 1, .6); mesh(rbox(.3, .14, .95, .05), '#a56b45', .35, .56, 0, g);
    mesh(cyl(.045, .06, 2.4, 8), '#a56b45', -.35, 1.6, 0, g); for (let i = 0; i < 6; i++) mesh(rbox(.86 - i * .13, .27, .05, .02), i % 2 ? '#ffce54' : '#fff7ea', -.35 + .48 - i * .065, 1.12 + i * .27, 0, g); mesh(rbox(.42, .22, .04, .02), '#4fb6a8', -.56, 2.72, 0, g);
  } }); bateau.position.set(PLAGE - 6.4, 0, QUAI); scene.add(bateau); const b = { g: bateau, x: bateau.position.x, nommer(t) { face.material.map?.dispose(); face.material.map = dessin(t); face.material.needsUpdate = true; } };
  W.anim.push((dt, t) => { bateau.position.y = -.1 + Math.sin(t * 1.4) * .05; bateau.rotation.z = Math.sin(t * 1.1) * .04; ecume.position.x = (-64 + PLAGE - .35) / 2 + Math.sin(t * .8) * .16; }); return b;
}

// ---- L'ami chez qui l'on est : il accueille, puis accompagne la visite partout.
export class Hote {
  constructor(perso, ctx) { this.ctx = ctx; this.nom = perso.nom; this.actor = creer(perso); this.actor.group.scale.setScalar(ctx.SC); this.who = { name: perso.nom, pitch: perso.voix, tint: perso.tablier || '#4fb6a8', actor: this.actor }; this.route = null; this.t = 0; }
  placer(parent, x, z, r = 0) { const g = this.actor.group; parent.add(g); g.position.set(x, 0, z); g.rotation.y = r; this.route = null; this.parent = parent; }
  update(dt, qui, libre) {
    const a = this.actor, g = a.group; a.update(dt); a.walk = 0; const d = Math.hypot(qui.x - g.position.x, qui.z - g.position.z); this.t -= dt;
    if (libre && d > 2.6 && this.t <= 0) { this.t = .5; this.route = this.ctx.trajet(g.position, qui.x, qui.z); }
    if (d < 1.55 || !libre) this.route = null;
    if (!this.route?.length) { if (d > .2) this.ctx.face(g, qui.x - g.position.x, qui.z - g.position.z, dt * .5); return; }
    const [x, z] = this.route[0], dx = x - g.position.x, dz = z - g.position.z, n = Math.hypot(dx, dz), v = (d > 5 ? 6.4 : 3.3) * dt; a.walk = 1; a.course = d > 5;
    if (n <= v) { g.position.x = x; g.position.z = z; this.route.shift(); } else { g.position.x += dx / n * v; g.position.z += dz / n * v; this.ctx.face(g, dx, dz, dt); }
  }
  partir() { this.actor.dispose(); }
}
