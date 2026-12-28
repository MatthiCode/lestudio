// Boucle du salon : arrivées, déplacements, services, paiement, boutique, sauvegarde.
import * as THREE from '../vendor/three.module.min.js';
import { Character } from './character.js?v=7';
import { buildWorld } from './world.js?v=7';
import { Room, PORTE } from './piece.js?v=7';
import { DecoMode } from './deco.js?v=7';
import { Createur, creer } from './perso.js?v=7';
import { installation } from './installer.js?v=7';
import { DEPART, M, tile } from './meubles.js?v=7';
import { Atelier } from './atelier.js?v=7';
import { CLIENTS, CUTS, SERVICES, SHOP, makeDay, verdict } from './data.js?v=7';
import * as T from './textes.js?v=7';
import { $, el, say, dialogOpen, nextDialog, toast, iris, modal, icon, stars, wait } from './ui.js?v=7';
import { ICON } from './icons.js?v=7';
import { unlock, play, toggleMute, isMuted } from './audio.js?v=7';
import { clamp, lerp, rand, reduceMotion } from './util.js?v=7';

const KEY = 'lestudio.partie.v1', save = Object.assign({ day: 1, coins: 0, owned: [], album: [], marks: [] }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })());
// Anciennes parties : l'album dit qui est déjà venu.
if (!save.visites) { save.visites = {}; save.album.slice().reverse().forEach(p => { const c = CLIENTS.find(x => x.name === p.nom); if (c) T.noter(save, c.id, p.n); }); }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { try { save.album.length = Math.min(4, save.album.length); localStorage.setItem(KEY, JSON.stringify(save)); } catch {} } };

const canvas = $('jeu'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .1, 120), W = buildWorld(scene), atelier = new Atelier(renderer);
// Anciennes parties : les améliorations déjà achetées deviennent des objets de déco.
if (!save.deco) {
  const d = save.deco = DEPART(), has = k => save.owned.includes(k); if (has('fauteuil2')) d.items.push({ t: 'poste2', x: 1.7, z: -2.4, r: 0 }); if (has('cafe')) d.items.push({ t: 'cafe', x: 5.3, z: -1.75, r: 3 });
  if (has('plantes')) { d.stock.plante += 3; d.stock.suspension = 2; } if (has('tapis')) d.items.push({ t: 'tapisrond', x: .4, z: 1.3, r: 0 }); if (has('guirlande')) d.items.push({ t: 'guirlande', m: 'b', x: 0, y: 3.15 }); if (has('mur')) { d.acquis.push('peche'); d.mur = 'peche'; } if (has('sol')) { d.acquis.push('damier'); d.sol = 'damier'; }
}
const room = new Room(scene, W, save.deco), deco = new DecoMode({ renderer, canvas, cam, room, save, store, resize: () => resize() });
document.fonts?.load('700 40px "Baloo 2"').then(() => room.style()).catch(() => {});
const DEHORS = [9, 7.2];
const SC = .43;
function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); }
addEventListener('resize', resize); resize();

// Le personnage du joueur, recréé quand on change son apparence.
let me; const createur = new Createur(atelier);
function monPerso() { const p = me ? me.group.position.clone() : new THREE.Vector3(.4, 0, 1.4), r = me?.group.rotation.y || 0; me?.dispose(); me = creer(save.perso); me.group.scale.setScalar(SC); me.group.position.copy(p); me.group.rotation.y = r; scene.add(me.group); }
monPerso();

let mode = 'titre', clients = [], queue = [], spawnIn = 0, target = null, goal = null, results = [], total = 0, busy = false;
const patience = () => save.owned.includes('cafe') ? 240 : 120;
const markers = $('reperes');

// ---- Clients
class Client {
  constructor(order) {
    this.o = order; this.c = order.client; const a = this.actor = new Character(this.c), h = a.hair, cut = CUTS[order.cut];
    h.setTarget(cut); if (order.services.includes('coupe')) h.grow(); else h.finishCut(); if (order.services.includes('shampoing')) { h.dirt.fill(1); h.touchAll(); }
    a.group.scale.setScalar(SC); a.group.position.set(DEHORS[0], 0, DEHORS[1]); scene.add(a.group);
    this.who = { name: this.c.name, pitch: this.c.pitch, tint: this.c.top, actor: a }; this.step = 0; this.scores = []; this.wait = 0; this.state = 'arrive';
    this.seat = [0, 1, 2].find(i => !clients.some(c => c.seat === i)); this.goSeat();
    this.mark = el('button', 'repere'); this.mark.hidden = true; this.mark.onclick = e => { e.stopPropagation(); goTo(this); }; markers.append(this.mark);
  }
  walk(route, then) { this.route = route; this.then = then; const a = this.actor; a.pose = 'debout'; a.group.position.y = 0; }
  sit(p, rot) { const g = this.actor.group; g.position.set(p[0], p[1], p[2]); g.rotation.y = rot; this.actor.pose = 'assis'; }
  // Chemin vers un point de la pièce, en passant par la porte si on vient de dehors.
  way([x, z]) { const g = this.actor.group.position, out = g.z > 3.9; return [...(out ? [...(g.x > 3 ? [[2.6, 7]] : []), [2.6, 3.9]] : []), ...room.path(...(out ? PORTE : [g.x, g.z]), x, z)]; }
  goSeat() { this.walk(this.way(room.spot('banquette', this.seat)), () => { const s = room.seat('banquette', this.seat); this.state = 'attend'; this.sit(s.p, s.rot); play('pop'); }); }
  goStation() { this.state = 'marche'; this.walk(this.way(room.spot(this.station)), () => { const s = room.seat(this.station); this.sit(s.p, s.rot); this.state = 'pret'; play('pop'); }); }
  goOut() { this.state = 'part'; const g = this.actor.group.position; this.walk([...(g.z > 3.9 ? [] : [...room.path(g.x, g.z, ...PORTE), [2.6, 3.9]]), [2.6, 7], [-13, 7.3]], () => this.remove()); }
  // Après un changement de décoration, chacun retrouve sa place.
  refresh() {
    if (this.state === 'attend' || this.state === 'bloque') { const s = room.seat('banquette', this.seat); this.sit(s.p, s.rot); } else if (this.state === 'pret') { const s = room.seat(this.station); this.sit(s.p, s.rot); }
    else if (this.state === 'arrive') this.goSeat(); else if (this.state === 'marche') this.goStation(); else if (this.state === 'part') this.goOut();
  }
  toStation() {
    const s = SERVICES[this.o.services[this.step]]; let k = 'bac'; const free = n => !clients.some(c => c !== this && c.station === n);
    if (s.place === 'fauteuil') k = this.station?.startsWith('poste') ? this.station : free('poste1') ? 'poste1' : room.find('poste2') && free('poste2') ? 'poste2' : null; else if (!free('bac')) k = null;
    if (!k) { this.state = 'bloque'; return false; }
    if (k === this.station) { this.state = 'pret'; return true; }
    if (this.actor.pose === 'assis') { const p = this.station ? room.spot(this.station) : room.spot('banquette', this.seat); this.actor.group.position.set(p[0], 0, p[1]); }
    this.station = k; this.seat = undefined; this.goStation(); return true;
  }
  update(dt) {
    const a = this.actor, g = a.group; a.update(dt);
    if (this.route?.length) {
      const [x, z] = this.route[0], dx = x - g.position.x, dz = z - g.position.z, d = Math.hypot(dx, dz), v = 2.5 * dt; a.walk = 1;
      if (d <= v) { g.position.x = x; g.position.z = z; this.route.shift(); if (!this.route.length) { a.walk = 0; const t = this.then; this.then = null; t?.(); } }
      else { g.position.x += dx / d * v; g.position.z += dz / d * v; face(g, dx, dz, dt); }
      if (this.state === 'arrive' && !this.bell && g.position.z < 4.2) { this.bell = 1; play('porte'); }
    }
    if (this.state === 'attend' || this.state === 'bloque') { this.wait += dt; if (this.state === 'bloque') { this.retry = (this.retry || 0) + dt; if (this.retry > .5) { this.retry = 0; this.toStation(); } } }
    const show = !busy && mode === 'salon' && (this.state === 'attend' || this.state === 'pret'), m = this.mark; m.hidden = !show;
    if (show) {
      const k = this.state === 'attend' ? 'parler' : SERVICES[this.o.services[this.step]].icon; if (m.dataset.k !== k) { m.dataset.k = k; m.innerHTML = ICON[k]; m.setAttribute('aria-label', this.state === 'attend' ? `Parler à ${this.c.name}` : `${SERVICES[this.o.services[this.step]].name} pour ${this.c.name}`); }
      const p = V.set(g.position.x, g.position.y + 1.95, g.position.z).project(cam); m.style.translate = `${(p.x * .5 + .5) * innerWidth}px ${(.5 - p.y * .5) * innerHeight}px`;
    }
  }
  remove() { this.mark.remove(); this.actor.dispose(); clients = clients.filter(c => c !== this); }
}
const V = new THREE.Vector3();
function face(g, dx, dz, dt) { const t = Math.atan2(dx, dz); let d = (t - g.rotation.y) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; g.rotation.y += d * Math.min(1, dt * 11); }

// ---- Actions du joueur
function goTo(c) {
  if (busy || dialogOpen()) return; unlock(); play('tap'); target = c; const p = me.group.position;
  goal = room.path(p.x, p.z, ...(c.state === 'attend' ? room.spot('banquette', c.seat) : room.spot(c.station)));
}
async function interact(c) {
  if (busy) return; busy = true; goal = target = null; me.walk = 0; const mp = me.group.position, cp = c.actor.group.position; me.group.rotation.y = Math.atan2(cp.x - mp.x, cp.z - mp.z);
  try {
    if (c.state === 'attend') {
      const deja = c.commande; await say(c.who, deja ? T.relance(save) : T.bonjour(save, c.c)); await say(c.who, c.commande ||= T.demande(save, c.o));
      if (await say({ name: save.perso?.nom || 'Toi', pitch: save.perso?.voix || 1.2, tint: save.perso?.tablier || '#4fb6a8', actor: me }, T.reponse(save, c.o), { choices: T.choix(save) })) { if (!c.toStation()) toast('La place est prise, ton client patiente.'); }
      tickets();
    } else if (c.state === 'pret') await serve(c);
  } finally { busy = false; }
}
async function serve(c) {
  const key = c.o.services[c.step]; hud(false);
  await iris(() => { mode = 'atelier'; if (!c.before) { atelier.setDecor(tile(room.paper), room.paper.n); atelier.enter(c.actor); c.before = atelier.photo().toDataURL('image/jpeg', .8); atelier.leave(); } });
  const s = await atelier.service(c.actor, c.o, key, { golden: save.owned.includes('or') }); c.scores.push(s); c.step++;
  if (c.step < c.o.services.length) { await iris(() => { atelier.leave(); mode = 'salon'; hud(true); }); c.toStation(); tickets(); return; }
  await finish(c);
}
async function finish(c) {
  const avg = Math.round(c.scores.reduce((a, b) => a + b, 0) / c.scores.length), n = avg >= 93 ? 5 : avg >= 80 ? 4 : avg >= 62 ? 3 : avg >= 40 ? 2 : 1;
  let after; await iris(() => { atelier.leave(); atelier.enter(c.actor); after = atelier.photo().toDataURL('image/jpeg', .8); atelier.leave(); atelier.reveal(c.actor, n >= 4 ? 'joie' : n === 3 ? 'normal' : 'triste', n >= 4); });
  const price = c.o.services.reduce((t, k) => t + SERVICES[k].price, 0), pay = Math.round(price * (.35 + .65 * avg / 100)), calm = 1 - clamp(c.wait / patience()), tip = Math.round(price * .25 * calm * (avg / 100) * (1 + room.charm() * .02));
  play(n >= 4 ? 'bravo' : n === 3 ? 'etape' : 'bof');
  await say(c.who, T.avis(save, c.c, c.o, avg));
  const card = $('bilan'); $('bilan-nom').textContent = c.c.name; $('bilan-mot').textContent = verdict(avg); $('bilan-avant').src = c.before; $('bilan-apres').src = after; $('bilan-etoiles').replaceChildren(stars(n));
  $('bilan-lignes').replaceChildren(...c.o.services.map((k, i) => { const li = el('li'); li.append(el('span', '', k === 'coupe' ? CUTS[c.o.cut].name : SERVICES[k].name), el('b', '', c.scores[i] + ' %')); return li; }), ...[['Prestation', pay], ['Pourboire', tip]].map(([t, v]) => { const li = el('li', 'sous'), b = el('b', '', '+' + v); b.append(icon('piece')); li.append(el('span', '', t), b); return li; }));
  card.hidden = false; play('flash'); await new Promise(r => { $('bilan-ok').onclick = r; $('bilan-ok').focus({ preventScroll: true }); }); card.hidden = true; play('piece');
  save.coins += pay + tip; const mot = T.adieu(save, c.c, n); T.noter(save, c.c.id, n); results.push({ n, gain: pay + tip }); save.marks = [...save.marks, n].slice(-30); save.album.unshift({ nom: c.c.name, coupe: c.o.services.includes('coupe') ? CUTS[c.o.cut].name : c.o.services.map(k => SERVICES[k].name).join(', '), n, jour: save.day, img: after }); save.album.length = Math.min(24, save.album.length); store();
  await iris(() => { atelier.party = false; atelier.leave(); mode = 'salon'; hud(true); const p = room.spot(c.station), g = c.actor.group; g.position.set(p[0], 0, p[1]); g.rotation.y = 0; c.station = undefined; c.actor.pose = 'debout'; c.actor.setMood(n >= 3 ? 'joie' : 'triste'); });
  await say(c.who, mot);
  c.goOut(); tickets(); hud(true);
  if (!queue.length && !clients.some(x => x.state !== 'part')) setTimeout(endDay, 1800);
}

// ---- Journée
function startDay() {
  clients.slice().forEach(c => c.remove()); queue = makeDay(save.day); total = queue.length; results = []; spawnIn = .3; mode = 'salon'; hud(true); tickets();
  const [px, pz] = room.path(.4, 1.6, .4, 1.6).at(-1); me.group.position.set(px, 0, pz); me.group.rotation.y = 0; W.setTime(0); toast(`Jour ${save.day} : ${total} clients`);
}
async function endDay() {
  if (mode !== 'salon' || busy) { setTimeout(endDay, 500); return; } busy = true; const b = el('div', 'fin-jour'), gain = results.reduce((t, r) => t + r.gain, 0), moy = results.reduce((t, r) => t + r.n, 0) / results.length;
  b.append(stars(Math.round(moy)), el('p', 'gros', `+${gain}`), el('p', '', T.bilanJour(save, moy))); b.querySelector('.gros').append(icon('piece'));
  const row = el('div', 'rang'), shop = el('button', 'btn doux', 'Boutique'), dec = el('button', 'btn doux', 'Décorer'), next = el('button', 'btn', 'Jour suivant'); row.append(shop, dec, next); b.append(row); save.day++; store();
  const show = () => { busy = true; next.onclick = modal('Fin de la journée', b, () => { busy = false; startDay(); }, true); }; show();
  shop.onclick = () => openShop(show); dec.onclick = () => { $('modale').hidden = true; busy = false; openDeco(show); };
}
async function openPerso(premier) {
  if (busy || (mode !== 'salon' && !premier)) return; busy = true; hud(false); let choix; goal = target = null;
  await iris(() => { mode = 'perso'; atelier.setDecor(tile(room.paper), room.paper.n); $('titre').hidden = true; clients.forEach(c => { c.mark.hidden = true; }); choix = createur.ouvrir(save.perso, premier); });
  const p = await choix; if (p) { save.perso = p; store(); }
  await iris(() => { createur.fermer(); if (p) monPerso(); mode = 'salon'; busy = false; if (premier) startDay(); else { hud(true); tickets(); } });
}
function openDeco(back) {
  if (busy || mode !== 'salon') return; mode = 'deco'; goal = target = null; hud(false); me.group.visible = false; clients.forEach(c => { c.actor.group.visible = false; c.mark.hidden = true; });
  deco.open(() => { mode = 'salon'; me.group.visible = true; const p = me.group.position, q = room.path(p.x, p.z, p.x, p.z)[0]; if (!room.free(p.x, p.z)) p.set(q[0], 0, q[1]); clients.slice().forEach(c => { c.actor.group.visible = true; c.refresh(); }); hud(true); tickets(); back?.(); });
}

// ---- Interface
function hud(v) { $('hud').hidden = !v; $('tickets').hidden = !v; $('h-jour').textContent = `Jour ${save.day}`; $('h-pieces').textContent = save.coins; const m = save.marks.length ? save.marks.reduce((a, b) => a + b, 0) / save.marks.length : 0; $('h-note').textContent = m ? m.toFixed(1).replace('.', ',') : 'Nouveau'; }
function tickets() {
  $('tickets').replaceChildren(...clients.filter(c => ['marche', 'pret', 'bloque'].includes(c.state)).map(c => { const t = el('li'), n = el('b', '', c.c.name), r = el('span', 'svc'); n.style.setProperty('--c', c.c.top); c.o.services.forEach((k, i) => { const s = icon(i < c.step ? 'ok' : SERVICES[k].icon, 'ico' + (i < c.step ? ' fait' : i === c.step ? ' actif' : '')); s.title = SERVICES[k].name; r.append(s); }); t.append(n, r); return t; }));
}
function openShop(back) {
  const list = el('ul', 'boutique'); const draw = () => list.replaceChildren(...SHOP.map(s => { const li = el('li'), d = el('div'), own = save.owned.includes(s.id), b = el('button', own ? 'btn doux petit' : 'btn petit', own ? 'Installé' : String(s.price)); if (!own) b.append(icon('piece')); b.disabled = own || save.coins < s.price; d.append(el('b', '', s.name), el('span', '', s.desc)); li.append(d, b); b.onclick = () => { save.coins -= s.price; save.owned.push(s.id); const t = { fauteuil2: 'poste2', cafe: 'cafe' }[s.id]; if (t) { if (!room.place(t, t === 'cafe' ? [5.2, -1.75] : [1.75, -2.5])) { save.deco.stock[t] = 1; toast('Pas de place ! Il t\'attend dans le mode déco.'); } clients.forEach(c => c.route?.length && c.refresh()); } store(); play('piece'); hud(!$('hud').hidden); $('modale-titre').textContent = `Boutique : ${save.coins} pièces`; draw(); }; return li; })); draw();
  modal(`Boutique : ${save.coins} pièces`, list, back);
}
$('b-perso').onclick = () => { unlock(); play('tap'); openPerso(false); }; $('b-perso').insertAdjacentHTML('afterbegin', ICON.perso);
$('b-deco').onclick = () => { if (!busy) { unlock(); play('tap'); openDeco(); } };
$('b-boutique').onclick = () => { if (!busy) { play('tap'); openShop(); } };
installation();
$('b-album').onclick = () => { if (busy) return; play('tap'); const g = el('div', 'album'); if (!save.album.length) g.append(el('p', 'vide', 'Ton album est vide. Termine une coiffure pour y coller la première photo.')); save.album.forEach(p => { const f = el('figure'), i = el('img'), k = el('figcaption', '', p.nom); i.src = p.img; i.alt = `${p.nom}, ${p.coupe}`; k.append(el('span', '', `${p.coupe}, jour ${p.jour}`), stars(p.n)); f.append(i, k); g.append(f); }); modal('Album photo', g); };
const snd = () => { $('b-son').innerHTML = ICON[isMuted() ? 'muet' : 'son']; $('b-son').setAttribute('aria-label', isMuted() ? 'Activer le son' : 'Couper le son'); }; $('b-son').onclick = () => { unlock(); toggleMute(); snd(); }; snd();
$('b-boutique').insertAdjacentHTML('afterbegin', ICON.sac); $('b-deco').insertAdjacentHTML('afterbegin', ICON.rouleau); $('b-album').insertAdjacentHTML('afterbegin', ICON.album); $('h-piece').innerHTML = ICON.piece; $('h-etoile').innerHTML = ICON.etoile; $('tour-g').innerHTML = ICON.gauche; $('tour-d').innerHTML = ICON.droite; $('tour-h').innerHTML = ICON.haut; $('tour-b').innerHTML = ICON.bas; $('annuler').insertAdjacentHTML('afterbegin', ICON.annuler); $('aide').insertAdjacentHTML('afterbegin', ICON.aide);
$('bulle').onclick = () => nextDialog();
addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && dialogOpen() && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); nextDialog(); } });

const start = $('jouer'); start.textContent = save.day > 1 ? `Continuer, jour ${save.day}` : 'Ouvrir le salon'; start.disabled = false; $('chargement').hidden = true;
start.onclick = async () => { unlock(); play('porte'); start.disabled = true; if (!save.perso) return openPerso(true); await iris(() => { $('titre').hidden = true; startDay(); }); };
if (save.day > 1) { const b = $('neuf'); b.hidden = false; let sure = 0; b.onclick = () => { if (!sure++) { b.textContent = 'Effacer la partie ? Touche encore pour confirmer'; return; } Object.assign(save, { day: 1, coins: 0, owned: [], album: [], marks: [], deco: DEPART(), perso: null, vu: {}, visites: {} }); store(); room.deco = save.deco; room.rebuild(); monPerso(); b.hidden = true; start.textContent = 'Ouvrir le salon'; }; }

// ---- Déplacements : toucher le sol ou flèches / ZQSD
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), keys = {}; let hold = false;
function pointTo(e) { ray.setFromCamera(new THREE.Vector2(e.offsetX / innerWidth * 2 - 1, 1 - e.offsetY / innerHeight * 2), cam); const p = ray.ray.intersectPlane(plane, new THREE.Vector3()); if (p) { const g = me.group.position; goal = room.path(g.x, g.z, clamp(p.x, -5.4, 5.4), clamp(p.z, -3.4, 3.5)); } }
canvas.addEventListener('pointerdown', e => {
  if (mode !== 'salon' || busy) return; unlock(); target = null; pointTo(e);
  const c = clients.filter(c => !c.mark.hidden).map(c => { const p = V.copy(c.actor.group.position).setY(c.actor.group.position.y + .8).project(cam); return [Math.hypot((p.x * .5 + .5) * innerWidth - e.offsetX, (.5 - p.y * .5) * innerHeight - e.offsetY), c]; }).sort((a, b) => a[0] - b[0])[0]; if (c && c[0] < 60) goTo(c[1]); else hold = true;
});
canvas.addEventListener('pointermove', e => { if (hold && mode === 'salon' && !busy) pointTo(e); }); addEventListener('pointerup', () => { hold = false; }); addEventListener('pointercancel', () => { hold = false; });
addEventListener('keydown', e => { keys[e.key.toLowerCase()] = 1; }); addEventListener('keyup', e => { keys[e.key.toLowerCase()] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
canvas.addEventListener('contextmenu', e => e.preventDefault());

function movePlayer(dt) {
  const g = me.group.position; let dx = 0, dz = 0; me.walk = 0; if (busy || mode !== 'salon' || !$('modale').hidden) return;
  if (keys.arrowleft || keys.q || keys.a) dx--; if (keys.arrowright || keys.d) dx++; if (keys.arrowup || keys.z || keys.w) dz--; if (keys.arrowdown || keys.s) dz++;
  const v = 3.7 * dt;
  if (dx || dz) { // au clavier : on glisse le long des meubles
    goal = target = null; const d = Math.hypot(dx, dz), nx = clamp(g.x + dx / d * v, -5.5, 5.5), nz = clamp(g.z + dz / d * v, -3.4, 3.6), inside = !room.free(g.x, g.z); if (inside || room.free(nx, g.z)) g.x = nx; if (inside || room.free(g.x, nz)) g.z = nz;
  } else if (goal) { // au doigt : on suit le chemin calculé
    if (!goal.length) { goal = null; if (target) interact(target); return; } dx = goal[0][0] - g.x; dz = goal[0][1] - g.z; const d = Math.hypot(dx, dz); if (d <= v) { g.x = goal[0][0]; g.z = goal[0][1]; goal.shift(); } else { g.x += dx / d * v; g.z += dz / d * v; }
  } else return;
  me.walk = 1; if (dx || dz) face(me.group, dx, dz, dt);
}

const look = new THREE.Vector3(0, 1.2, 0); let camK = 0, camE = 0, panS = 0, tod = 0;
function camera(dt) {
  const a = innerWidth / innerHeight, tall = a < 1.05; cam.aspect = a; const intro = mode === 'titre' ? 1 : 0, edit = mode === 'deco' ? 1 : 0; camE = reduceMotion ? edit : lerp(camE, edit, 1 - Math.exp(-dt * 5)); camK = reduceMotion ? intro : lerp(camK, intro, 1 - Math.exp(-dt * 2.2));
  const wideNeed = tall ? 7.4 : 13.2, dist = clamp(Math.max(wideNeed / 2 / Math.tan(13 * Math.PI / 180) / a, 21), 21, 31), pan = edit ? $('deco-bas').offsetHeight : 0, room_ = Math.max(.35, 1 - (pan + 70) / innerHeight), far = clamp(Math.max(12.8 / 2 / Math.tan(13 * Math.PI / 180) / a, 8.6 / 2 / Math.tan(13 * Math.PI / 180) / room_), 21, 70), z = lerp(lerp(dist, dist * 1.25, camK), far, camE);
  scene.fog.near = Math.max(38, z + 18); scene.fog.far = scene.fog.near + 40; cam.far = 160;
  const fx = tall && !intro && !edit ? clamp(me.group.position.x, -2.9, 2.9) : 0, fz = tall && !intro && !edit ? me.group.position.z * .25 : 0; look.x = lerp(look.x, fx, 1 - Math.exp(-dt * 4)); look.z = lerp(look.z, fz, 1 - Math.exp(-dt * 4)); look.y = lerp(tall ? .3 : 1.0, tall ? 2.2 : 2.7, camK);
  const sway = reduceMotion ? 0 : Math.sin(performance.now() / 5200) * .9 * camK, el_ = lerp(lerp(.52, .3, camK), .68, camE); cam.position.set(look.x + sway, look.y + Math.sin(el_) * z, look.z + Math.cos(el_) * z); cam.lookAt(look); panS = lerp(panS, pan / 2 - (edit ? 28 : 0), reduceMotion ? 1 : 1 - Math.exp(-dt * 6)); if (panS > .5) cam.setViewOffset(innerWidth, innerHeight, 0, panS, innerWidth, innerHeight); else cam.clearViewOffset(); cam.updateProjectionMatrix();
}

let prev = performance.now(), speed = 1;
function loop(now) {
  const dt = Math.min(.05, (now - prev) / 1000); prev = now;
  if ((mode === 'atelier' || mode === 'perso') && atelier.active) { createur.update(); atelier.update(dt); }
  else {
    if (mode === 'salon' && $('modale').hidden && !busy) {
      spawnIn -= dt * speed; if (!clients.some(c => c.state !== 'part')) spawnIn = Math.min(spawnIn, 1.5); if (queue.length && spawnIn <= 0 && clients.filter(c => c.seat !== undefined).length < 3) { clients.push(new Client(queue.shift())); spawnIn = rand(14, 22); }
    }
    if (mode === 'deco') deco.update(dt); else for (let k = 0; k < speed; k++) { movePlayer(dt); me.update(dt); clients.slice().forEach(c => c.update(dt)); } W.anim.forEach(f => f(dt, now / 1000)); if (total) { tod = lerp(tod, results.length / total, dt * .4); W.setTime(tod); }
    camera(dt); renderer.render(scene, cam);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
// Accès pour les tests automatiques.
window.__studio = { set speed(v) { speed = v; }, get queue() { return queue; }, get busy() { return busy; }, atelier, save, get clients() { return clients; }, get mode() { return mode; }, set mode(v) { mode = v; }, goTo, interact, W, get me() { return me; }, createur, openPerso, room, deco, openDeco };
