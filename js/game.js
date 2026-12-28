// Boucle du salon : arrivées, déplacements, services, paiement, boutique, sauvegarde.
import * as THREE from '../vendor/three.module.min.js';
import { Character } from './character.js?v=11';
import { buildWorld } from './world.js?v=11';
import { Room, PORTE } from './piece.js?v=11';
import { DecoMode } from './deco.js?v=11';
import { Createur, creer } from './perso.js?v=11';
import { installation } from './installer.js?v=11';
import { EQUIPE, Equipe, places } from './equipe.js?v=11';
import { AMELIO, DEPART, M, tile } from './meubles.js?v=11';
import { Atelier } from './atelier.js?v=11';
import { Village, VENDEURS, SEUIL, BORD } from './village.js?v=11';
import { Clavier } from './clavier.js?v=11';
import { AGRANDIR, CLIENTS, CUTS, SERVICES, SHOP, commande, makeDay, verdict } from './data.js?v=11';
import * as T from './textes.js?v=11';
import { $, el, say, dialogOpen, nextDialog, toast, iris, modal, icon, stars, wait } from './ui.js?v=11';
import { ICON } from './icons.js?v=11';
import { unlock, play, toggleMute, isMuted } from './audio.js?v=11';
import { clamp, lerp, rand, reduceMotion } from './util.js?v=11';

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
const room = new Room(scene, W, save.deco), deco = new DecoMode({ renderer, canvas, cam, room, save, store, resize: () => resize(), occupe: t => clients.some(c => c.station === t && c.state !== 'part') });
save.equipe ||= {};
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
const caisse = () => room.niveau('comptoir') - 1, canape = () => room.niveau('banquette') - 1, patience = () => (save.owned.includes('cafe') ? 240 : 120) * (1 + .25 * caisse() + .5 * canape());
const POSTES = ['poste1', 'poste2', 'poste3'], tarif = (k, niv) => SERVICES[k].price * (1 + (k === 'shampoing' ? .25 : .15) * (niv - 1));
const markers = $('reperes'); let dehors = false, soir = null, fini = false;

// ---- Clients
class Client {
  constructor(order) {
    this.o = order; this.c = order.client; const a = this.actor = new Character(this.c), h = a.hair, cut = CUTS[order.cut];
    h.setTarget(cut); if (order.services.includes('coupe')) h.grow(); else h.finishCut(); if (order.services.includes('shampoing')) { h.dirt.fill(1); h.touchAll(); }
    a.group.scale.setScalar(SC); a.group.position.set(...(order.place ? [order.place[0], 0, order.place[1]] : [DEHORS[0], 0, DEHORS[1]])); scene.add(a.group);
    this.who = { name: this.c.name, pitch: this.c.pitch, tint: this.c.top, actor: a }; this.step = 0; this.scores = []; this.tarifs = []; this.wait = 0; this.depuis = 0; this.state = 'arrive';
    this.seat = [0, 1, 2].find(i => !clients.some(c => c.seat === i)); this.goSeat();
    this.mark = el('button', 'repere'); this.mark.hidden = true; this.mark.onclick = e => { e.stopPropagation(); goTo(this); }; markers.append(this.mark);
  }
  walk(route, then) { this.route = route; this.then = then; const a = this.actor; a.pose = 'debout'; a.group.position.y = 0; }
  sit(p, rot) { const g = this.actor.group; g.position.set(p[0], p[1], p[2]); g.rotation.y = rot; this.actor.pose = 'assis'; }
  // Chemin vers un point de la pièce, en passant par la porte si on vient de dehors.
  way([x, z]) { const g = this.actor.group.position, out = g.z > 3.9; return [...(out ? [...(Math.abs(g.x - 2.6) > .5 ? [[2.6, 7]] : []), [2.6, 3.9]] : []), ...room.path(...(out ? PORTE : [g.x, g.z]), x, z)]; }
  goSeat() { this.walk(this.way(room.spot('banquette', this.seat)), () => { const s = room.seat('banquette', this.seat); this.state = 'attend'; this.sit(s.p, s.rot); play('pop'); if (dehors) toast(`${this.c.name} t'attend au salon`); }); }
  goStation() { this.state = 'marche'; this.walk(this.way(room.spot(this.station)), () => { const s = room.seat(this.station); this.sit(s.p, s.rot); this.state = 'pret'; play('pop'); }); }
  // Coiffure finie : on va payer au comptoir, chacun son rang dans la file.
  goCaisse() {
    const g = this.actor.group.position; if (this.actor.pose === 'assis' && this.station) { const p = room.spot(this.station); g.set(p[0], 0, p[1]); } this.station = this.seat = undefined; this.state = 'caisse';
    const pris = clients.filter(c => c !== this && ['caisse', 'fini'].includes(c.state)).map(c => c.rang); this.rang = [0, 1, 2, 3, 4].find(i => !pris.includes(i)) ?? 0; const k = room.caisse(this.rang);
    this.walk(room.path(g.x, g.z, ...k.client), () => { this.state = 'fini'; this.actor.group.rotation.y = Math.atan2(k.centre[0] - g.x, k.centre[1] - g.z); play('pop'); tickets(); }); tickets();
  }
  goOut() { this.state = 'part'; const g = this.actor.group.position; this.walk([...(g.z > 3.9 ? [] : [...room.path(g.x, g.z, ...PORTE), [2.6, 3.9]]), [2.6, 7], [-13, 7.3]], () => this.remove()); }
  // Après un changement de décoration, chacun retrouve sa place.
  refresh() {
    if (this.state === 'attend' || this.state === 'bloque') { const s = room.seat('banquette', this.seat); this.sit(s.p, s.rot); } else if (this.state === 'pret') { const s = room.seat(this.station); this.sit(s.p, s.rot); }
    else if (this.state === 'arrive') this.goSeat(); else if (this.state === 'marche') this.goStation(); else if (this.state === 'caisse' || this.state === 'fini') this.goCaisse(); else if (this.state === 'part') this.goOut();
  }
  // Le poste libre pour le prochain soin, ou null.
  poste() {
    const s = SERVICES[this.o.services[this.step]], free = n => room.find(n) && !clients.some(c => c !== this && c.station === n);
    return s.place !== 'fauteuil' ? (free('bac') ? 'bac' : null) : this.station?.startsWith('poste') ? this.station : POSTES.find(free) || null;
  }
  installer(k) { this.station = k; this.seat = undefined; this.route = null; this.state = 'pret'; const s = room.seat(k); this.sit(s.p, s.rot); }
  toStation() {
    const k = this.poste();
    if (!k) { this.state = 'bloque'; return false; }
    if (k === this.station) { this.state = 'pret'; return true; }
    if (this.actor.pose === 'assis') { const p = this.station ? room.spot(this.station) : room.spot('banquette', this.seat); this.actor.group.position.set(p[0], 0, p[1]); }
    this.station = k; this.seat = undefined; this.goStation(); return true;
  }
  update(dt) {
    const a = this.actor, g = a.group; a.update(dt); if (this.vu !== this.state) { this.vu = this.state; this.depuis = 0; } this.depuis += dt;
    if (this.route?.length) {
      const [x, z] = this.route[0], dx = x - g.position.x, dz = z - g.position.z, d = Math.hypot(dx, dz), v = 2.5 * dt; a.walk = 1;
      if (d <= v) { g.position.x = x; g.position.z = z; this.route.shift(); if (!this.route.length) { a.walk = 0; const t = this.then; this.then = null; t?.(); } }
      else { g.position.x += dx / d * v; g.position.z += dz / d * v; face(g, dx, dz, dt); }
      if (this.state === 'arrive' && !this.bell && g.position.z < 4.2) { this.bell = 1; play('porte'); }
    }
    if (this.state === 'attend' || this.state === 'bloque') { if (mode === 'salon') this.wait += dt; if (this.state === 'bloque') { this.retry = (this.retry || 0) + dt; if (this.retry > .5) { this.retry = 0; this.toStation(); } } }
    const show = !busy && mode === 'salon' && ['attend', 'pret', 'fini'].includes(this.state), m = this.mark; m.hidden = !show;
    if (show) {
      const k = this.state === 'attend' ? 'parler' : this.state === 'fini' ? 'piece' : SERVICES[this.o.services[this.step]].icon, pris = !!this.pris && this.pris.t >= 0; m.classList.toggle('occupe', pris); if (pris) m.style.setProperty('--k', this.avance || 0);
      if (m.dataset.k !== k) { m.dataset.k = k; m.innerHTML = ICON[k]; m.setAttribute('aria-label', this.state === 'attend' ? `Parler à ${this.c.name}` : this.state === 'fini' ? `Encaisser ${this.c.name}` : `${SERVICES[this.o.services[this.step]].name} pour ${this.c.name}`); }
      const p = V.set(g.position.x, g.position.y + 1.95, g.position.z).project(cam); m.style.translate = `${(p.x * .5 + .5) * innerWidth}px ${(.5 - p.y * .5) * innerHeight}px`;
    }
  }
  remove() { this.parti = true; this.mark.remove(); this.actor.dispose(); clients = clients.filter(c => c !== this); }
}
const V = new THREE.Vector3();
function face(g, dx, dz, dt) { const t = Math.atan2(dx, dz); let d = (t - g.rotation.y) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; g.rotation.y += d * Math.min(1, dt * 11); }

// ---- Actions du joueur
function goTo(c) {
  if (busy || dialogOpen() || c.pris?.t >= 0) return; unlock(); play('tap'); target = c;
  goal = chemin(...(c.state === 'attend' ? room.spot('banquette', c.seat) : c.state === 'fini' ? room.caisse().derriere : room.spot(c.station)));
}
async function interact(c) {
  if (busy || c.pris?.t >= 0) return target = goal = null; busy = true; c.enSoin = true; c.auto = false; goal = target = null; me.walk = 0; const mp = me.group.position, cp = c.actor.group.position; me.group.rotation.y = Math.atan2(cp.x - mp.x, cp.z - mp.z);
  try {
    if (c.state === 'attend') {
      const deja = c.commande; await say(c.who, deja ? T.relance(save) : T.bonjour(save, c.c)); await say(c.who, c.commande ||= T.demande(save, c.o));
      if (await say(moi(), T.reponse(save, c.o), { choices: T.choix(save) })) { if (!c.toStation()) toast('La place est prise, ton client patiente.'); }
      tickets();
    } else if (c.state === 'pret') await serve(c); else if (c.state === 'fini') await regler(c);
  } finally { busy = false; c.enSoin = false; }
}
// Photo « avant » ou « après » : prise dans l'atelier, sans que l'écran ne change.
function decorAtelier() { const nuit = tod > .84, k = room.paper.id + nuit; if (atelier.papier !== k) { atelier.papier = k; atelier.setDecor(tile(room.paper), room.paper.n, nuit); } }
function portrait(c) { decorAtelier(); const v = c.actor.mood; atelier.enter(c.actor); const u = atelier.photo().toDataURL('image/jpeg', .8); atelier.leave(); c.actor.setMood(v); return u; }
// Tous les soins demandés s'enchaînent, sans repasser par le salon.
async function serve(c) {
  hud(false); const n = c.o.services.length;
  for (let k = c.station; ;) {
    const key = c.o.services[c.step], niv = room.niveau(k); let soin;
    await iris(() => { atelier.leave(); if (k !== c.station) c.installer(k); mode = 'atelier'; decorAtelier(); c.before ||= portrait(c); soin = atelier.service(c.actor, c.o, key, { golden: save.owned.includes('or'), niv, suite: c.step < n - 1 }); });
    c.scores.push(await soin); c.tarifs.push(tarif(key, niv)); c.step++; if (c.step >= n) break;
    k = c.poste(); if (k) { toast(`On enchaîne : ${SERVICES[c.o.services[c.step]].name}`); continue; }
    c.auto = true; await iris(() => { atelier.leave(); mode = 'salon'; hud(true); }); c.toStation(); tickets(); return; // poste occupé : on reprendra dès qu'il se libère
  }
  await finish(c);
}
function compte(c) {
  const avg = Math.round(c.scores.reduce((a, b) => a + b, 0) / c.scores.length), n = avg >= 93 ? 5 : avg >= 80 ? 4 : avg >= 62 ? 3 : avg >= 40 ? 2 : 1, price = c.tarifs.reduce((a, b) => a + b, 0), calm = 1 - clamp(c.wait / patience());
  return { avg, n, pay: Math.round(price * (.35 + .65 * avg / 100)), tip: Math.round(price * .25 * calm * (avg / 100) * (1 + room.charm() * .02) * (1 + .2 * caisse()) * (1 + .1 * canape()) * (1 + (balade().croissants ? .2 : 0) + (balade().voeu ? .1 : 0))) };
}
function encaisser(c, { n, pay, tip }, img) {
  save.coins += pay + tip; T.noter(save, c.c.id, n); results.push({ n, gain: pay + tip }); save.marks = [...save.marks, n].slice(-30);
  save.album.unshift({ nom: c.c.name, coupe: c.o.services.includes('coupe') ? CUTS[c.o.cut].name : c.o.services.map(k => SERVICES[k].name).join(', '), n, jour: save.day, img }); save.album.length = Math.min(24, save.album.length); store();
}
function auRevoir(c) { c.station = undefined; c.goOut(); tickets(); if (!queue.length && !clients.some(x => x.state !== 'part')) setTimeout(endDay, 1800); }
const calme = k => { if (mode === 'salon') play(k); }; // pas de bruit de fond pendant qu'on coiffe
const equipe = new Equipe({
  scene, room, save, SC, face, clients: () => clients, cible: () => target,
  installer(c) { c.commande ||= T.demande(save, c.o); if (!c.toStation()) c.state = 'bloque'; tickets(); },
  fini(c, note, k, niv) { c.scores.push(note); c.tarifs.push(tarif(k, niv)); c.step++; c.avance = 0; calme('etape'); if (c.step < c.o.services.length) c.toStation(); else c.goCaisse(); tickets(); },
  encaisser(c) { if (mode !== 'salon' || busy) return false; const f = compte(c); encaisser(c, f, c.photo || portrait(c)); c.actor.setMood('joie'); play('piece'); toast(`${c.c.name} : +${f.pay + f.tip} pièces`, 'bien'); hud(true); auRevoir(c); return true; },
});
async function finish(c) {
  const { avg, n } = compte(c); hud(false);
  let after; await iris(() => { mode = 'atelier'; decorAtelier(); atelier.leave(); atelier.enter(c.actor); after = atelier.photo().toDataURL('image/jpeg', .8); atelier.leave(); atelier.reveal(c.actor, n >= 4 ? 'joie' : n === 3 ? 'normal' : 'triste', n >= 4); });
  play(n >= 4 ? 'bravo' : n === 3 ? 'etape' : 'bof');
  await say(c.who, T.avis(save, c.c, c.o, avg));
  const card = $('bilan'); $('bilan-nom').textContent = c.c.name; $('bilan-mot').textContent = verdict(avg); $('bilan-avant').src = c.before; $('bilan-apres').src = after; $('bilan-etoiles').replaceChildren(stars(n));
  $('bilan-lignes').replaceChildren(...c.o.services.map((k, i) => { const li = el('li'); li.append(el('span', '', k === 'coupe' ? CUTS[c.o.cut].name : SERVICES[k].name), el('b', '', c.scores[i] + ' %')); return li; }));
  card.hidden = false; play('flash'); await new Promise(r => { $('bilan-ok').onclick = r; $('bilan-ok').focus({ preventScroll: true }); }); card.hidden = true; play('tap'); c.photo = after;
  await iris(() => { atelier.party = false; atelier.leave(); mode = 'salon'; hud(true); const p = room.spot(c.station), g = c.actor.group; g.position.set(p[0], 0, p[1]); g.rotation.y = 0; c.actor.pose = 'debout'; c.actor.setMood(n >= 3 ? 'joie' : 'triste'); c.goCaisse(); });
  goal = chemin(...room.caisse().derriere); toast(`${c.c.name} t'attend à la caisse`);
}
// À la caisse : le client règle, puis s'en va.
async function regler(c) {
  const f = compte(c); await say(c.who, T.regler(save)); hud(true);
  const t = el('div', 'note-caisse'), l = el('ul'), somme = c.tarifs.reduce((a, b) => a + b, 0), li = (nom, v, cls = '') => { const x = el('li', cls), b = el('b', '', String(v)); b.append(icon('piece')); x.append(el('span', '', nom), b); l.append(x); };
  let reste = f.pay; c.o.services.forEach((k, i) => { const v = i === c.o.services.length - 1 ? reste : Math.round(f.pay * c.tarifs[i] / somme); reste -= v; li(k === 'coupe' ? CUTS[c.o.cut].name : SERVICES[k].name, v); }); if (f.tip) li('Pourboire', f.tip); li('Total', f.pay + f.tip, 'total');
  const ok = el('button', 'btn', 'Encaisser'); t.append(l, ok); await new Promise(r => { ok.onclick = modal(`La note de ${c.c.name}`, t, r, true); ok.focus({ preventScroll: true }); });
  play('piece'); encaisser(c, f, c.photo || portrait(c)); toast(`+${f.pay + f.tip} pièces`, 'bien'); hud(true); await say(c.who, T.adieu(save, c.c, f.n)); auRevoir(c); hud(true);
}

// ---- Journée
function startDay() {
  clients.slice().forEach(c => c.remove()); queue = makeDay(save.day, (save.deco.taille || 0) + (equipe.gens.length > 1 ? 1 : 0) + (save.affiche ? 1 : 0)); fini = false; soir = null; save.affiche = 0;
  for (const id of save.invites || []) { const c = CLIENTS.find(x => x.id === id); if (c && !queue.some(o => o.client === c)) queue.push(commande(c)); } save.invites = []; store(); village.jour(save.day, queue.map(o => o.client)); equipe.replacer(); total = queue.length; results = []; spawnIn = .3; mode = 'salon'; hud(true); tickets();
  const [px, pz] = room.path(.4, 1.6, .4, 1.6).at(-1); me.group.position.set(px, 0, pz); me.group.rotation.y = 0; toast(`Jour ${save.day} : ${total} clients`);
}
// L'heure avance avec les clients : le dernier arrive au crépuscule, et la nuit tombe quand il repart.
let phase = '';
function heure() { const n = results.length, reste = total - n; return fini || reste <= 0 ? 1 : reste === 1 && total > 1 ? .87 : n / total * .85; }
function moment() { const p = tod > .84 ? 'lune' : tod > .42 ? 'couchant' : 'soleil'; if (p === phase) return; phase = p; const i = $('h-jour').querySelector('.ico'); if (i) i.replaceWith(icon(p)); $('h-jour').title = { lune: 'Nuit', couchant: 'Fin d\'après-midi', soleil: 'Matin' }[p]; }
async function endDay() {
  if (fini || queue.length || clients.some(x => x.state !== 'part')) return; if (mode !== 'salon' || busy) { setTimeout(endDay, 500); return; } busy = true; fini = true; const paie = Math.min(save.coins, equipe.paie()); save.coins -= paie; const b = el('div', 'fin-jour'), gain = results.reduce((t, r) => t + r.gain, 0), moy = results.reduce((t, r) => t + r.n, 0) / results.length;
  b.append(stars(Math.round(moy)), el('p', 'gros', `+${gain}`), el('p', '', T.bilanJour(save, moy))); b.querySelector('.gros').append(icon('piece')); if (paie) b.append(el('p', '', `Salaires de l'équipe : ${paie} pièces`));
  const row = el('div', 'rang'), shop = el('button', 'btn doux', 'Boutique'), dec = el('button', 'btn doux', 'Décorer'), tour = el('button', 'btn doux', 'Se promener'), next = el('button', 'btn', 'Jour suivant'); row.append(shop, dec, tour, next); b.append(row); save.day++; store();
  const show = () => { busy = true; soir = null; hud(true); next.onclick = modal('Fin de la journée', b, () => { busy = false; startDay(); }, true); }; show();
  shop.onclick = () => openShop(show); dec.onclick = () => { $('modale').hidden = true; busy = false; openDeco(show); };
  tour.onclick = () => { $('modale').hidden = true; play('tap'); busy = false; soir = show; hud(true); };
}
async function openPerso(premier) {
  if (busy || (mode !== 'salon' && !premier)) return; busy = true; hud(false); let choix; goal = target = null;
  await iris(() => { mode = 'perso'; decorAtelier(); $('titre').hidden = true; clients.forEach(c => { c.mark.hidden = true; }); choix = createur.ouvrir(save.perso, premier); });
  const p = await choix; if (p) { save.perso = p; store(); }
  await iris(() => { createur.fermer(); if (p) monPerso(); mode = 'salon'; busy = false; if (premier) nommer(startDay); else { hud(true); tickets(); } });
}
// Le nom du salon, choisi au début de la partie et modifiable à tout moment.
const IDEES = ['Chez {nom}', 'Mèche rebelle', 'L\'Hair du temps', 'Tif et Tondeuse', 'Boucle d\'or', 'Au bon poil', 'L\'Atelier de {nom}', 'Coup de peigne', 'Les Ciseaux dorés', 'Hair libre', 'Mille et une mèches', 'Le Petit Salon'];
function nommer(suite) {
  if (busy) return; busy = true; goal = target = null; const f = el('form', 'nommer'), l = el('label', '', suite ? 'C\'est ce que tout le village lira sur ton enseigne.' : 'Il s\'affiche sur ton enseigne.'), i = el('input'), r = el('div', 'idees'), ok = el('button', 'btn', suite ? 'Ouvrir le salon' : 'Valider'); i.id = 'nom-choix'; l.htmlFor = i.id; i.maxLength = 22; i.autocomplete = 'off'; i.enterKeyHint = 'done'; i.placeholder = 'Le Studio'; i.value = suite && save.deco.nom === 'Le Studio' ? '' : save.deco.nom;
  const idees = () => { const l = IDEES.map(t => t.replace('{nom}', n => save.perso?.nom || 'toi').replace(/ de (?=[AEIOUYHÉÈÊÀÂÎÏÔŒaeiouyhéèêàâîïôœ])/, ' d\'')).filter(t => t.length <= 22 && t !== i.value); r.replaceChildren(...[0, 1, 2].map(() => l.splice(Math.random() * l.length | 0, 1)[0]).map(t => { const b = el('button', 'btn doux petit', t); b.type = 'button'; b.onclick = () => { play('pop'); i.value = t; idees(); }; return b; })); }; idees();
  f.append(l, i, r, ok); const fini = () => { busy = false; suite ? suite() : hud(true); }, fermer = modal(suite ? 'Comment s\'appelle ton salon ?' : 'Le nom du salon', f, fini, !!suite);
  f.onsubmit = e => { e.preventDefault(); i.blur(); save.deco.nom = i.value.trim() || 'Le Studio'; room.style(); store(); if (!suite) toast(`Bienvenue chez « ${save.deco.nom} » !`, 'bien'); fermer(); };
}
function openDeco(back) {
  if (busy || mode !== 'salon') return; mode = 'deco'; goal = target = null; hud(false); me.group.visible = false; equipe.montrer(false); village.montrer(false); clients.forEach(c => { c.actor.group.visible = false; c.mark.hidden = true; });
  deco.open(() => { mode = 'salon'; me.group.visible = true; equipe.montrer(true); equipe.replacer(); const p = me.group.position, q = room.path(p.x, p.z, p.x, p.z)[0]; if (!dehors && !room.free(p.x, p.z)) p.set(q[0], 0, q[1]); clients.slice().forEach(c => { c.actor.group.visible = true; c.refresh(); }); hud(true); tickets(); back?.(); });
}

// ---- Interface
function hud(v) { $('b-courir').hidden = !v; $('h-salon').firstChild.textContent = save.deco.nom || 'Le Studio'; $('h-salon').setAttribute('aria-label', `Salon « ${save.deco.nom || 'Le Studio'} » : changer le nom`); $('b-soir').hidden = !v || !soir; $('hud').hidden = !v; $('tickets').hidden = !v; $('h-jour').textContent = `Jour ${save.day - (fini ? 1 : 0)}`; $('h-jour').prepend(icon(phase || 'soleil')); $('h-pieces').textContent = save.coins; const m = save.marks.length ? save.marks.reduce((a, b) => a + b, 0) / save.marks.length : 0; $('h-note').textContent = m ? m.toFixed(1).replace('.', ',') : 'Nouveau'; }
function tickets() {
  $('tickets').replaceChildren(...clients.filter(c => ['marche', 'pret', 'bloque', 'caisse', 'fini'].includes(c.state)).map(c => { const t = el('li'), n = el('b', '', c.c.name), r = el('span', 'svc'); n.style.setProperty('--c', c.c.top); c.o.services.forEach((k, i) => { const s = icon(i < c.step ? 'ok' : SERVICES[k].icon, 'ico' + (i < c.step ? ' fait' : i === c.step ? ' actif' : '')); s.title = SERVICES[k].name; r.append(s); }); t.append(n, r); return t; }));
}
const visages = {};
function visage(d) { // petit portrait de la personne à recruter
  if (visages[d.id]) return visages[d.id]; decorAtelier(); const a = creer({ nom: d.nom, ...d.look }); scene.add(a.group); atelier.enter(a, false); visages[d.id] = atelier.photo(.3, 128, 3.3, -.15).toDataURL('image/jpeg', .85); atelier.leave(); a.dispose(); return visages[d.id];
}
function openShop(back) {
  const list = el('ul', 'boutique'), prix = (b, p) => { b.textContent = p; b.append(icon('piece')); b.disabled = save.coins < p; return b; };
  const ligne = (nom, desc, img) => { const li = el('li'), d = el('div'), t = el('b', '', nom); d.append(t, el('span', '', desc)); if (img) { const i = el('img', 'portrait'); i.src = img; i.alt = ''; li.append(i); } li.append(d); return [li, t]; };
  const payer = p => { save.coins -= p; play('piece'); }, fin = () => { store(); hud(!$('hud').hidden); $('modale-titre').textContent = `Boutique : ${save.coins} pièces`; draw(); };
  const bouge = () => clients.slice().forEach(c => c.refresh());
  function draw() {
    const out = [], D = save.deco, titre = (a, b = '') => { const h = el('h3', '', a); h.append(el('small', '', b)); out.push(h); };
    titre('Le salon'); const ag = AGRANDIR[D.taille || 0];
    if (ag) { const [li] = ligne(ag.name, ag.desc), b = prix(el('button', 'btn petit'), ag.price); b.onclick = () => { payer(ag.price); room.agrandir(); bouge(); equipe.replacer(); play('bravo'); toast('Le salon est plus grand !', 'bien'); fin(); }; li.append(b); out.push(li); } else { const [li] = ligne('Salon géant', 'Impossible de pousser les murs plus loin.'), b = el('button', 'btn doux petit', 'Fait'); b.disabled = true; li.append(b); out.push(li); }
    for (const s of SHOP) {
      const [li] = ligne(s.name, s.desc), own = save.owned.includes(s.id), b = own ? el('button', 'btn doux petit', 'Installé') : prix(el('button', 'btn petit'), s.price); if (own || (s.taille || 0) > (D.taille || 0)) b.disabled = true;
      b.onclick = () => { payer(s.price); save.owned.push(s.id); const t = { fauteuil2: 'poste2', fauteuil3: 'poste3', cafe: 'cafe' }[s.id]; if (t) { if (!room.place(t, { cafe: [room.hx - .6, -1.75], poste2: [1.75, -2.5], poste3: [room.hx - 1.6, -2.5] }[t])) { D.stock[t] = 1; toast('Pas de place ! Il t\'attend dans le mode déco.'); } bouge(); equipe.replacer(); } fin(); }; li.append(b); out.push(li);
    }
    const max = places(D.taille || 0), n = equipe.gens.length; titre('L\'équipe', `${n} sur ${max}`);
    for (const d of EQUIPE) {
      const e = save.equipe[d.id], [li, t] = ligne(d.nom, `${d.desc} Salaire : ${d.paie} par jour.`, visage(d)); let b;
      if (!e) { b = prix(el('button', 'btn petit'), d.prix); if (n >= max) b.disabled = true; b.onclick = () => { payer(d.prix); save.equipe[d.id] = { n: 0, actif: true }; equipe.accorder(); play('bravo'); toast(`${d.nom} rejoint l'équipe !`, 'bien'); fin(); }; }
      else { b = el('button', e.actif ? 'btn petit actif' : 'btn doux petit', e.actif ? 'Au travail' : 'En repos'); b.setAttribute('aria-pressed', !!e.actif); b.disabled = !e.actif && n >= max; b.onclick = () => { e.actif = !e.actif; equipe.accorder(); play('tap'); fin(); }; }
      li.append(b); out.push(li);
    }
    titre('Améliorer les postes');
    for (const t of ['bac', ...POSTES, 'comptoir', 'banquette']) {
      const it = D.items.filter(i => i.t === t).sort((a, b) => (b.niv || 1) - (a.niv || 1))[0]; if (!it) continue; const a = AMELIO[t], v = it.niv || 1, [li, h] = ligne(t === 'comptoir' ? 'Caisse' : t === 'banquette' ? 'Canapé d\'attente' : M[t].name, a.effet), s = el('span', 'niveaux', '★★★'.slice(0, v) + '☆☆☆'.slice(v)), b = v > 2 ? el('button', 'btn doux petit', 'Maximum') : prix(el('button', 'btn petit'), a.prix[v - 1]);
      s.setAttribute('aria-label', `niveau ${v} sur 3`); h.append(s); if (v > 2) b.disabled = true; b.onclick = () => { payer(a.prix[v - 1]); it.niv = v + 1; room.show(it); play('bravo'); fin(); }; li.append(b); out.push(li);
    }
    list.replaceChildren(...out);
  }
  draw(); modal(`Boutique : ${save.coins} pièces`, list, back);
}
$('h-salon').onclick = () => { if (!busy && mode === 'salon') { unlock(); play('tap'); nommer(); } }; $('h-salon').append(icon('crayon'));
const allure = () => $('b-courir').setAttribute('aria-pressed', !!save.courir); $('b-courir').innerHTML = ICON.courir; $('b-courir').onclick = () => { unlock(); save.courir = !save.courir; store(); allure(); play('tap'); }; allure();
$('b-perso').onclick = () => { unlock(); play('tap'); openPerso(false); }; $('b-perso').insertAdjacentHTML('afterbegin', ICON.perso);
$('b-deco').onclick = () => { if (!busy) { unlock(); play('tap'); openDeco(); } };
$('b-boutique').onclick = () => { if (!busy) { play('tap'); openShop(); } };
installation();
$('b-album').onclick = () => { if (busy) return; play('tap'); const g = el('div', 'album'); if (!save.album.length) g.append(el('p', 'vide', 'Ton album est vide. Termine une coiffure pour y coller la première photo.')); save.album.forEach(p => { const f = el('figure'), i = el('img'), k = el('figcaption', '', p.nom); i.src = p.img; i.alt = `${p.nom}, ${p.coupe}`; k.append(el('span', '', `${p.coupe}, jour ${p.jour}`), stars(p.n)); f.append(i, k); g.append(f); }); modal('Album photo', g); };
const snd = () => { $('b-son').innerHTML = ICON[isMuted() ? 'muet' : 'son']; $('b-son').setAttribute('aria-label', isMuted() ? 'Activer le son' : 'Couper le son'); }; $('b-son').onclick = () => { unlock(); toggleMute(); snd(); }; snd();
$('b-boutique').insertAdjacentHTML('afterbegin', ICON.sac); $('b-deco').insertAdjacentHTML('afterbegin', ICON.rouleau); $('b-album').insertAdjacentHTML('afterbegin', ICON.album); $('h-piece').innerHTML = ICON.piece; $('h-etoile').innerHTML = ICON.etoile; $('tour-g').innerHTML = ICON.gauche; $('tour-d').innerHTML = ICON.droite; $('loupe').innerHTML = ICON.loupe; $('tour-h').innerHTML = ICON.haut; $('tour-b').innerHTML = ICON.bas; $('annuler').insertAdjacentHTML('afterbegin', ICON.annuler); $('aide').insertAdjacentHTML('afterbegin', ICON.aide);
$('bulle').onclick = () => nextDialog();
$('b-soir').onclick = () => { if (busy || !soir) return; play('tap'); goal = target = null; soir(); };

const start = $('jouer'); start.textContent = save.day > 1 ? `Continuer, jour ${save.day}` : 'Ouvrir le salon'; start.disabled = false; $('chargement').hidden = true;
start.onclick = async () => { unlock(); play('porte'); start.disabled = true; if (!save.perso) return openPerso(true); await iris(() => { $('titre').hidden = true; startDay(); }); };
if (save.day > 1) { const b = $('neuf'); b.hidden = false; let sure = 0; b.onclick = () => { if (!sure++) { b.textContent = 'Effacer la partie ? Touche encore pour confirmer'; return; } Object.assign(save, { day: 1, coins: 0, owned: [], album: [], marks: [], deco: DEPART(), perso: null, vu: {}, visites: {}, equipe: {}, balade: null, invites: [], affiche: 0, fleurs: 0 }); store(); equipe.vider(); room.deco = save.deco; room.rebuild(); monPerso(); b.hidden = true; start.textContent = 'Ouvrir le salon'; }; }

// ---- Déplacements : toucher le sol ou flèches / ZQSD
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), keys = {}; let hold = false;
function pointTo(e) { ray.setFromCamera(new THREE.Vector2(e.offsetX / innerWidth * 2 - 1, 1 - e.offsetY / innerHeight * 2), cam); const p = ray.ray.intersectPlane(plane, new THREE.Vector3()); if (!p) return; if (p.z < (dehors && Math.abs(p.x) > room.hx ? -99 : 4.3)) goal = chemin(clamp(p.x, .4 - room.hx, room.hx - .4), clamp(p.z, -3.4, 3.5)); else { const x = clamp(p.x, .6 - BORD, BORD - .6); goal = chemin(x, clamp(p.z, Math.abs(x) < 6 ? 4.7 : 6.3, 11.1)); } }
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
  me.course = !!(save.courir || keys.shift); const v = (me.course ? 6.6 : 3.7) * dt;
  if (dx || dz) { // au clavier : on glisse le long des meubles
    goal = target = null; const d = Math.hypot(dx, dz), nx = g.x + dx / d * v, nz = g.z + dz / d * v, coince = !passe(g.x, g.z), va = (x, z) => passe(x, z) || (coince && Math.abs(x) < room.hx - .3 && z > -3.4 && z < 3.6); if (va(nx, g.z)) g.x = nx; if (va(g.x, nz)) g.z = nz;
  } else if (goal) { // au doigt : on suit le chemin calculé
    if (!goal.length) { goal = null; if (target) target.agir ? visiter(target) : interact(target); return; } dx = goal[0][0] - g.x; dz = goal[0][1] - g.z; const d = Math.hypot(dx, dz); if (d <= v) { g.x = goal[0][0]; g.z = goal[0][1]; goal.shift(); } else { g.x += dx / d * v; g.z += dz / d * v; }
  } else return;
  me.walk = 1; if (dx || dz) face(me.group, dx, dz, dt);
  if (dehors && village.cueillir(g.x, g.z)) { save.fleurs = (save.fleurs || 0) + 1; play('pop'); if (save.fleurs < 5) toast(`Fleurs cueillies : ${save.fleurs} sur 5`); else { save.fleurs = 0; save.deco.stock.bouquet = (save.deco.stock.bouquet || 0) + 1; play('bravo'); toast('Un seau de fleurs pour ton salon !', 'bien'); } store(); }
}

// ---- Dehors : passer la porte, marcher dans la rue, s'arrêter dans les boutiques
function passe(x, z) { return z <= 3.6 ? Math.abs(x) <= room.hx - .3 && z >= -3.4 && room.free(x, z) : z < 4.6 ? Math.abs(x - 2.6) < .85 : village.libre(x, z); }
function chemin(x, z) {
  const g = me.group.position, de = g.z > 4.2, a = z > 4.2; if (!de && !a) return room.path(g.x, g.z, x, z);
  return !de ? [...room.path(g.x, g.z, ...PORTE), [2.6, 4.8], ...village.rue(2.6, 4.8, x, z)] : a ? village.rue(g.x, g.z, x, z) : [...village.rue(g.x, g.z, ...SEUIL), ...room.path(...PORTE, x, z)];
}
// Ce qu'on a fait dehors aujourd'hui (le soir, ça compte déjà pour demain).
function balade() { return save.balade?.j === save.day ? save.balade : save.balade = { j: save.day, invites: 0 }; }
const moi = () => ({ name: save.perso?.nom || 'Toi', pitch: save.perso?.voix || 1.2, tint: save.perso?.tablier || '#4fb6a8', actor: me });
function payer(p) { if (save.coins < p) { toast(`Il te manque ${p - save.coins} pièces`, 'mal'); play('bof'); return false; } save.coins -= p; play('piece'); hud(true); return true; }
const marchand = k => { const v = VENDEURS[k]; return { name: v.nom, pitch: v.voix, tint: v.look.tablier, actor: village.vendeurs[k] }; };
const lieux = [
  { id: 'porte', y: 1.6, icone: () => dehors ? 'maison' : 'porte', nom: () => dehors ? 'Rentrer au salon' : 'Sortir', pos: () => dehors ? [2.6, 4.6] : [2.6, 3.4], ou: () => dehors ? [2.6, 2.5] : [2.6, 6.8], vu: () => true },
  { id: 'colette', y: 2.3, icone: () => 'pain', nom: () => 'Boulangerie de Colette', pos: () => [VENDEURS.colette.x, 4.8], ou: () => [VENDEURS.colette.x, 6.25], async agir() {
    const b = balade(), w = marchand('colette'); if (b.croissants) return say(w, T.rue(save, 'colette2')); if (await say(w, T.rue(save, 'colette'), { choices: [['Un panier, 15 pièces', true], ['Non merci', false]] }) && payer(15)) { b.croissants = 1; toast('Pourboires +20 % aujourd\'hui', 'bien'); } } },
  { id: 'basile', y: 2.3, icone: () => 'affaire', nom: () => 'Brocante de Basile', pos: () => [VENDEURS.basile.x, 4.8], ou: () => [VENDEURS.basile.x, 6.25], async agir() {
    const b = balade(), w = marchand('basile'), a = village.affaire; if (b.affaire) return say(w, T.rue(save, 'basile2')); if (await say(w, T.rue(save, 'basile', { objet: a.nom.toLowerCase() }), { choices: [[`Acheter, ${a.prix} pièces`, true], ['Une autre fois', false]] }) && payer(a.prix)) { b.affaire = 1; save.deco.stock[a.id] = (save.deco.stock[a.id] || 0) + 1; toast('Rangé dans ton stock de déco', 'bien'); } } },
  { id: 'kiosque', y: 2.6, icone: () => 'affiche', nom: () => 'Panneau du kiosque', pos: () => [-24, 5], ou: () => [-24, 6.3], async agir() {
    const b = balade(); if (b.affiche) return say(moi(), T.rue(save, 'affiche2')); if (await say(moi(), 'Et si je collais une affiche pour le salon ? Un client de plus demain, ça ne se refuse pas.', { choices: [['Coller, 10 pièces', true], ['Pas maintenant', false]] }) && payer(10)) { b.affiche = 1; save.affiche = 1; await say(moi(), T.rue(save, 'affiche')); } } },
  { id: 'fontaine', y: 3, icone: () => 'goutte', nom: () => 'Fontaine aux vœux', pos: () => [24.5, 5], ou: () => [24.5, 6.25], async agir() {
    const b = balade(); if (b.voeu) return say(moi(), T.rue(save, 'voeu2')); if (await say(moi(), 'Une pièce, un vœu. Je tente ?', { choices: [['Lancer 1 pièce', true], ['Garder ma pièce', false]] }) && payer(1)) { b.voeu = 1; play('goutte'); await say(moi(), T.rue(save, 'voeu')); toast('Pourboires +10 % aujourd\'hui', 'bien'); } } },
];
const village = new Village(scene, W, SC, face); document.fonts?.load('700 40px "Baloo 2"').then(() => village.pancarter()).catch(() => {});
function passant(p) { // un passant est un « lieu » qui se promène
  return p.lieu ||= { p, y: 1.95, icone: () => 'parler', nom: () => `Parler à ${p.c.name}`, pos: () => [p.actor.group.position.x, p.actor.group.position.z], ou: () => { const g = p.actor.group.position, s = me.group.position.x < g.x ? -1 : 1; return [clamp(g.x + s * 1.05, .6 - BORD, BORD - .6), clamp(g.z + .2, 6.3, 11)]; }, async agir() {
    const w = { name: p.c.name, pitch: p.c.pitch, tint: p.c.top, actor: p.actor }, b = balade(), g = p.actor.group.position; if (p.parle) return say(w, T.rue(save, 'bavarde')); p.parle = 1; await say(w, T.rue(save, 'invite')); if (b.invites >= 2) return say(w, T.rue(save, 'complet'));
    if (!await say(moi(), T.rue(save, 'demande'), { choices: [['Inviter au salon', true], ['Juste dire bonjour', false]] })) return say(w, T.rue(save, 'bavarde'));
    b.invites++; if (fini) { (save.invites ||= []).push(p.c.id); return say(w, T.rue(save, 'soir')); } await say(w, T.rue(save, 'oui')); queue.unshift({ ...commande(p.c), place: [g.x, g.z] }); total++; spawnIn = 0; village.retirer(p); } };
}
const autour = () => [...lieux, ...(dehors ? village.passants.map(passant) : [])];
function allerVoir(l) { if (busy || dialogOpen()) return; unlock(); play('tap'); target = l.agir ? l : null; if (l.p) { l.p.but = null; l.p.pause = 12; } goal = chemin(...l.ou()); }
async function visiter(l) {
  goal = target = null; if (busy) return; const p = me.group.position, [x, z] = l.pos(); if (l.p && Math.hypot(x - p.x, z - p.z) > 2.4) return allerVoir(l); busy = true; me.walk = 0; me.group.rotation.y = Math.atan2(x - p.x, z - p.z); if (l.p) { l.p.actor.walk = 0; l.p.actor.group.rotation.y = Math.atan2(p.x - x, p.z - z); }
  try { await l.agir(); } finally { busy = false; if (l.p) l.p.pause = 3; store(); hud(true); }
}
// Au clavier : ce avec quoi on peut agir d'ici, du plus proche au plus lointain.
function cible() {
  const g = me.group.position, d = ([x, z]) => Math.hypot(x - g.x, z - g.z), l = autour().map(o => [d(o.pos()), o]).filter(([k, o]) => k < (o.id === 'porte' ? 1.5 : 2.8)); if (!dehors) clients.forEach(c => { if (['attend', 'pret', 'fini'].includes(c.state) && !(c.pris?.t >= 0)) l.push([d([c.actor.group.position.x, c.actor.group.position.z]), c]); });
  return l.sort((a, b) => a[0] - b[0])[0]?.[1];
}
const libelle = () => { const c = cible(); return !c ? '' : c.nom ? c.nom() : c.state === 'attend' ? `Parler à ${c.c.name}` : c.state === 'fini' ? `Encaisser ${c.c.name}` : `Coiffer ${c.c.name}`; };
function reperesDehors() {
  const on = mode === 'salon' && !busy && $('modale').hidden, l = autour(); for (const o of l) {
    if (!o.mark) { o.mark = el('button', 'repere petit'); o.mark.onclick = e => { e.stopPropagation(); allerVoir(o); }; markers.append(o.mark); } const [x, z] = o.pos(), m = o.mark, vu = on && (o.vu?.() || dehors) && Math.abs(x - me.group.position.x) < 13; m.hidden = !vu; if (!vu) continue;
    const k = o.icone(); if (m.dataset.k !== k) { m.dataset.k = k; m.innerHTML = ICON[k]; m.setAttribute('aria-label', o.nom()); } const p = V.set(x, o.y, z).project(cam); m.style.translate = `${(p.x * .5 + .5) * innerWidth}px ${(.5 - p.y * .5) * innerHeight}px`;
  }
  for (const m of markers.querySelectorAll('.petit')) if (!l.some(o => o.mark === m)) { if (dehors) m.remove(); else m.hidden = true; }
}
function seuil() { const o = mode === 'salon' && me.group.position.z > 4.2; if (o === dehors || (mode !== 'salon' && !dehors)) return; if (mode !== 'salon') return; dehors = o; village.ouvrir(o); if (o) play('porte'); }

const look = new THREE.Vector3(0, 1.2, 0); let camO = 0, camK = 0, camE = 0, camS = 0, panS = 0, tod = 0;
function camera(dt) {
  const a = innerWidth / innerHeight, tall = a < 1.05; cam.aspect = a; const intro = mode === 'titre' ? 1 : 0, edit = mode === 'deco' ? 1 : 0; camE = reduceMotion ? edit : lerp(camE, edit, 1 - Math.exp(-dt * 5)); camK = reduceMotion ? intro : lerp(camK, intro, 1 - Math.exp(-dt * 2.2));
  const wideNeed = tall ? 7.4 : room.hx * 2 + 1.6, vue = deco.vue = tall ? 12.8 : room.hx * 2 + 1.2, dist = clamp(Math.max(wideNeed / 2 / Math.tan(13 * Math.PI / 180) / a, 21), 21, 42), pan = edit ? $('deco-bas').offsetHeight : 0, out = dehors && !edit && !intro ? 1 : 0, room_ = Math.max(.35, 1 - (pan + 70) / innerHeight), far = clamp(Math.max(vue / 2 / Math.tan(13 * Math.PI / 180) / a, 8.6 / 2 / Math.tan(13 * Math.PI / 180) / room_), 21, 70); let z = lerp(lerp(lerp(dist, tall ? 25 : 23, camO = reduceMotion ? out : lerp(camO, out, 1 - Math.exp(-dt * 3))), dist * 1.25, camK), far, camE);
  const st = edit && deco.stand ? 1 : 0; camS = reduceMotion ? st : lerp(camS, st, 1 - Math.exp(-dt * 5)); z = lerp(z, tall ? 17 : 14, camS); // on s'approche du poste qu'on personnalise
  scene.fog.near = Math.max(38, z + 18); scene.fog.far = scene.fog.near + 40; cam.far = 160;
  const mx = room.hx - 2.9, fx = st ? deco.sel?.x ?? 0 : edit ? deco.panX : out ? clamp(me.group.position.x, -25.5, 25.5) : tall && !intro ? clamp(me.group.position.x, -mx, mx) : 0, fz = st ? deco.sel?.z ?? 0 : out ? me.group.position.z - 4 : tall && !intro && !edit ? me.group.position.z * .25 : 0; look.x = lerp(look.x, fx, 1 - Math.exp(-dt * 4)); look.z = lerp(look.z, fz, 1 - Math.exp(-dt * 4)); look.y = lerp(lerp(tall ? .3 : 1.0, tall ? 2.2 : 2.7, camK), 1.3, camS);
  const sway = reduceMotion ? 0 : Math.sin(performance.now() / 5200) * .9 * camK, el_ = lerp(lerp(.52, .3, camK), lerp(.68, .3, camS), camE); W.suivre(camO > .02 ? look.x : 0); cam.position.set(look.x + sway, look.y + Math.sin(el_) * z, look.z + Math.cos(el_) * z); cam.lookAt(look); panS = lerp(panS, pan / 2 - (edit ? 28 : 0), reduceMotion ? 1 : 1 - Math.exp(-dt * 6)); if (panS > .5) cam.setViewOffset(innerWidth, innerHeight, 0, panS, innerWidth, innerHeight); else cam.clearViewOffset(); cam.updateProjectionMatrix();
}

// La vie du salon continue pendant qu'on coiffe : l'équipe travaille.
function vivre(dt) { if ((mode !== 'salon' && mode !== 'atelier') || !$('modale').hidden) return; clients.slice().forEach(c => { if (!(mode === 'atelier' && c.enSoin)) c.update(dt); }); equipe.update(dt); }
let prev = performance.now(), speed = 1;
function loop(now) {
  const dt = Math.min(.05, (now - prev) / 1000); prev = now;
  if ((mode === 'atelier' || mode === 'perso') && atelier.active) { createur.update(); atelier.update(dt); if (mode === 'atelier') for (let k = 0; k < speed; k++) vivre(dt); }
  else {
    if (mode === 'salon' && $('modale').hidden && !busy) {
      spawnIn -= dt * speed; if (!clients.some(c => c.state !== 'part')) spawnIn = Math.min(spawnIn, 1.5); if (queue.length && spawnIn <= 0 && clients.filter(c => c.seat !== undefined).length < 3) { clients.push(new Client(queue.shift())); spawnIn = rand(14, 22) * (1 - .12 * equipe.gens.length); }
      const c = clients.find(c => !c.before && c.state === 'attend'); if (c) c.before = portrait(c);
      const s = clients.find(c => c.auto && c.state === 'pret' && !c.pris); if (s && !dehors && !dialogOpen()) interact(s);
    }
    if (mode === 'deco') deco.update(dt); else for (let k = 0; k < speed; k++) { movePlayer(dt); me.update(dt); vivre(dt); village.update(dt, look.x, busy || !$('modale').hidden); } seuil(); W.anim.forEach(f => f(dt, now / 1000)); if (total) { tod = lerp(tod, heure(), Math.min(1, dt * .5)); W.setTime(tod, camE, me.group.position); moment(); }
    camera(dt); reperesDehors(); renderer.render(scene, cam);
  }
  clavier.update(); requestAnimationFrame(loop);
}
const clavier = new Clavier(atelier, { mode: () => mode, occupe: () => busy, deco, libelle, agir() { unlock(); const c = cible(); if (c && !busy) c.nom ? allerVoir(c) : goTo(c); }, raccourcis: ['b-perso', 'b-deco', 'b-boutique', 'b-album', 'b-son', 'b-soir'].map($) });
requestAnimationFrame(loop);
// Accès pour les tests automatiques.
window.__studio = { set speed(v) { speed = v; }, get queue() { return queue; }, get busy() { return busy; }, atelier, save, get clients() { return clients; }, get mode() { return mode; }, set mode(v) { mode = v; }, goTo, interact, W, get me() { return me; }, createur, openPerso, openShop, equipe, room, deco, openDeco, village, clavier, get dehors() { return dehors; }, set heure(v) { tod = v; }, get heure() { return tod; }, finir() { queue.length = 0; clients.slice().forEach(c => c.remove()); results = Array.from({ length: total }, () => ({ n: 5, gain: 20 })); endDay(); }, allerVoir, lieux };
