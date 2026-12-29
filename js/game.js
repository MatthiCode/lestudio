// Boucle du salon : arrivées, déplacements, services, paiement, boutique, sauvegarde.
import * as THREE from '../vendor/three.module.min.js';
const { PLACES, QUAI } = I;
import { preparerBarbe } from './barbe.js?v=19';
import { Character } from './character.js?v=19';
import { buildWorld } from './world.js?v=19';
import { Room, PORTE } from './piece.js?v=19';
import { DecoMode } from './deco.js?v=19';
import { Createur, creer } from './perso.js?v=19';
import { installation } from './installer.js?v=19';
import { EQUIPE, Equipe, places } from './equipe.js?v=19';
import { AMELIO, DEPART, M, MURS, SOLS, tile } from './meubles.js?v=19';
import { Atelier } from './atelier.js?v=19';
import { Village, VENDEURS, DEVANT, PANNEAU, RUE } from './village.js?v=19';
import { Carte } from './carte.js?v=19';
import { suivreQui } from './nature.js?v=19';
import * as I from './terrain.js?v=19';
import { Maison, MAISON0, TRAVAUX } from './maison.js?v=19';
import { accorder, nomEtage, nouveau, possede } from './niveaux.js?v=19';
import { ARTICLES, article, CONFORT } from './mobilier.js?v=19';
import { COMPTOIR, MAGASIN, VENDEUR } from './magasin.js?v=19';
import { ETAGES, TOILES, CIEL, dessinCiel, PECHE, INGREDIENTS, POTIONS, EFFETS, melange, niveaux } from './etages.js?v=19';
import { de, ecrire, extraire, Hote, identifiant, lien, relire } from './ile.js?v=19';
import { Manette } from './manette.js?v=19';
import { Clavier } from './clavier.js?v=19';
import { AGRANDIR, CLIENTS, CUTS, SERVICES, SHOP, commande, makeDay, verdict, BARBES, PIGMENTS, RESERVE, DOSES, manque, doses } from './data.js?v=19';
import * as T from './textes.js?v=19';
import { $, el, say, dialogOpen, nextDialog, toast, iris, modal, icon, stars, wait } from './ui.js?v=19';
import { ICON } from './icons.js?v=19';
import { unlock, play, toggleMute, isMuted } from './audio.js?v=19';
import { clamp, couche, lerp, rand, reduceMotion } from './util.js?v=19';

const KEY = 'lestudio.partie.v1', save = Object.assign({ day: 1, coins: 0, owned: [], album: [], marks: [] }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })());
// Anciennes parties : l'album dit qui est déjà venu.
if (!save.visites) { save.visites = {}; save.album.slice().reverse().forEach(p => { const c = CLIENTS.find(x => x.name === p.nom); if (c) T.noter(save, c.id, p.n); }); }
// Les pigments, faits avec les fleurs de l'île. Les parties d'avant reçoivent de quoi commencer.
if (!save.pigments) { save.pigments = RESERVE(); if (save.day > 1) for (const k in save.pigments) save.pigments[k] = 3; }
let visite = null; // en visite chez un ami, `save` contient sa partie : la nôtre attend dans `visite.a`
const store = () => { if (visite) return; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { try { save.album.length = Math.min(4, save.album.length); localStorage.setItem(KEY, JSON.stringify(save)); } catch {} } };

const canvas = $('jeu'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .1, 120), W = buildWorld(scene), atelier = new Atelier(renderer);
// Anciennes parties : les améliorations déjà achetées deviennent des objets de déco.
if (!save.deco) {
  const d = save.deco = DEPART(), has = k => save.owned.includes(k); if (has('fauteuil2')) d.items.push({ t: 'poste2', x: 1.7, z: -2.4, r: 0 }); if (has('cafe')) d.items.push({ t: 'cafe', x: 5.3, z: -1.75, r: 3 });
  if (has('plantes')) { d.stock.plante += 3; d.stock.suspension = 2; } if (has('tapis')) d.items.push({ t: 'tapisrond', x: .4, z: 1.3, r: 0 }); if (has('guirlande')) d.items.push({ t: 'guirlande', m: 'b', x: 0, y: 3.15 }); if (has('mur')) { d.acquis.push('peche'); d.mur = 'peche'; } if (has('sol')) { d.acquis.push('damier'); d.sol = 'damier'; }
}
save.etages ||= {}; accorder(save);
const room = new Room(scene, W, save.deco), deco = new DecoMode({ renderer, canvas, cam, room, save, store, resize: () => resize(), occupe: t => t === 'vip' ? !!vip : clients.some(c => c.station === t && c.state !== 'part') });
save.equipe ||= {}; W.setEtages(save.etages);
document.fonts?.load('700 40px "Baloo 2"').then(() => room.style()).catch(() => {});
const DEHORS = [9, 7.2];
const SC = .43;
function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); }
addEventListener('resize', resize); resize();

// Le personnage du joueur, recréé quand on change son apparence.
let me; const createur = new Createur(atelier);
function monPerso() { const ou = me?.group.parent || scene, p = me ? me.group.position.clone() : new THREE.Vector3(.4, 0, 1.4), r = me?.group.rotation.y || 0; me?.dispose(); me = creer(save.perso); me.group.scale.setScalar(SC); me.group.position.copy(p); me.group.rotation.y = r; ou.add(me.group); }
monPerso();

let mode = 'titre', clients = [], queue = [], spawnIn = 0, target = null, goal = null, results = [], total = 0, busy = false;
const caisse = () => room.niveau('comptoir') - 1, canape = () => room.niveau('banquette') - 1, patience = () => (save.owned.includes('cafe') ? 240 : 120) * (1 + .25 * caisse() + .5 * canape()) * (1 + .1 * (forme().feu || 0) + .05 * (forme().bain || 0) + .08 * (balade().the || 0) + (possede(save, 'bassin') ? .05 : 0) + effet('patience'));
const POSTES = ['poste1', 'poste2', 'poste3'], tarif = (k, niv) => SERVICES[k].price * (1 + (k === 'shampoing' ? .25 : .15) * (niv - 1)) * (k === 'shampoing' && possede(save, 'bassin') ? 1.2 : 1) * (1 + effet('prix'));
// Des étages bien garnis donnent envie : jusqu'à 3 % de pourboires chacun.
const charmeEtages = () => niveaux('salon').reduce((t, k) => t + (save.etages[k] ? Math.min(3, new Set(save.niveaux[k].items.filter(i => M[i.t].cat !== 'poste').map(i => i.t)).size / 3 | 0) : 0), 0) / 100;
// La lotion du jour, sortie du laboratoire.
function effet(genre) { const p = POTIONS[balade().potion]; return p?.[2] === genre ? p[3] : 0; }
const markers = $('reperes'); let dehors = false, soir = null, fini = false;

const nomSoin = (k, o) => k === 'coupe' ? CUTS[o.cut].name : k === 'barbe' ? BARBES[o.barbe].name : SERVICES[k].name;
// ---- Clients
class Client {
  constructor(order) {
    this.o = order; this.c = order.client; const a = this.actor = new Character(this.c), h = a.hair, cut = CUTS[order.cut];
    h.setTarget(cut); if (order.services.includes('coupe')) h.grow(); else h.finishCut(); if (order.services.includes('shampoing')) { h.dirt.fill(1); h.touchAll(); } preparerBarbe(a, order);
    a.group.scale.setScalar(SC); const ou = order.place || DEHORS; a.group.position.set(ou[0], I.sol(...ou), ou[1]); scene.add(a.group);
    this.who = { name: this.c.name, pitch: this.c.pitch, tint: this.c.top, actor: a }; this.step = 0; this.scores = []; this.tarifs = []; this.wait = 0; this.depuis = 0; this.state = 'arrive';
    this.seat = [0, 1, 2].find(i => !clients.some(c => c.seat === i)); this.goSeat();
    this.mark = el('button', 'repere'); this.mark.hidden = true; this.mark.onclick = e => { e.stopPropagation(); goTo(this); }; markers.append(this.mark);
  }
  walk(route, then) { this.route = route; this.then = then; this.vol = null; const a = this.actor, g = a.group.position; a.pose = 'debout'; g.y = dansSalon(g.x, g.z) ? 0 : I.sol(g.x, g.z); }
  // On s'assoit d'un petit bond, en se retournant dans les airs.
  bond(p, rot) { const g = this.actor.group; this.vol = { t: 0, a: g.position.clone(), p, rot, r: g.rotation.y, tour: demiTour(g.rotation.y, rot) }; this.actor.walk = 0; }
  voler(dt) { const v = this.vol, k = Math.min(1, (v.t += dt) / .52); if (k >= 1) { this.sit(v.p, v.rot); play('pop'); return; } bondir(this.actor, v.a, v.p, v.r, v.tour, k); }
  sit(p, rot) { this.vol = null; const g = this.actor.group; g.position.set(p[0], p[1], p[2]); g.rotation.y = rot; this.actor.pose = 'assis'; }
  // Chemin vers un point de la pièce, en passant par la porte si on vient de dehors.
  way([x, z]) { const g = this.actor.group.position, out = !dansSalon(g.x, g.z); return [...(out ? [...(Math.abs(g.x - 2.6) > .5 || g.z > 7 || g.z < 3 ? I.chemin(g.x, g.z, 2.6, 6.2) : []), [2.6, 3.9]] : []), ...room.path(...(out ? PORTE : [g.x, g.z]), x, z)]; }
  goSeat() { if (siege?.place === this.seat) lever(); this.walk(this.way(room.spot('banquette', this.seat)), () => { const s = room.seat('banquette', this.seat); this.state = 'attend'; this.bond(s.p, s.rot); if (dehors) toast(`${this.c.name} t'attend au salon`); }); }
  goStation() { if (siege?.place === this.station) lever(); this.state = 'marche'; this.walk(this.way(room.spot(this.station)), () => { const s = room.seat(this.station); this.bond(s.p, s.rot); this.state = 'pret'; }); }
  // Coiffure finie : on va payer au comptoir, chacun son rang dans la file.
  goCaisse() {
    const g = this.actor.group.position; if (this.actor.pose === 'assis' && this.station) { const p = room.spot(this.station); g.set(p[0], 0, p[1]); } this.station = this.seat = undefined; this.state = 'caisse';
    const pris = clients.filter(c => c !== this && ['caisse', 'fini'].includes(c.state)).map(c => c.rang); this.rang = [0, 1, 2, 3, 4].find(i => !pris.includes(i)) ?? 0; const k = room.caisse(this.rang);
    this.walk(room.path(g.x, g.z, ...k.client), () => { this.state = 'fini'; this.actor.group.rotation.y = Math.atan2(k.centre[0] - g.x, k.centre[1] - g.z); play('pop'); tickets(); }); tickets();
  }
  goOut() { this.state = 'part'; const g = this.actor.group.position; const d = dansSalon(g.x, g.z), but = [[-20.5, 8.2], [19.5, 8.9], [3.4, 17.6], [11.7, -6]][Math.random() * 4 | 0]; this.walk([...(d ? [...room.path(g.x, g.z, ...PORTE), [2.6, 3.9]] : []), ...I.chemin(...(d ? [2.6, 6.2] : [g.x, g.z]), ...but)], () => this.remove()); }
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
    const a = this.actor, g = a.group; if (this.vol) this.voler(dt); a.update(dt); if (this.vu !== this.state) { this.vu = this.state; this.depuis = 0; } this.depuis += dt;
    if (this.route?.length) {
      const [x, z] = this.route[0], dx = x - g.position.x, dz = z - g.position.z, d = Math.hypot(dx, dz), v = 2.5 * dt; a.walk = 1;
      if (d <= v) { g.position.x = x; g.position.z = z; this.route.shift(); if (!this.route.length) { a.walk = 0; const t = this.then; this.then = null; t?.(); } }
      else { g.position.x += dx / d * v; g.position.z += dz / d * v; face(g, dx, dz, dt); }
      g.position.y = dansSalon(g.position.x, g.position.z) ? 0 : I.sol(g.position.x, g.position.z);
      if (this.state === 'arrive' && !this.bell && dansSalon(g.position.x, g.position.z)) { this.bell = 1; play('porte'); }
    }
    if (this.state === 'attend' || this.state === 'bloque') { if (mode === 'salon') this.wait += dt; if (this.state === 'bloque') { this.retry = (this.retry || 0) + dt; if (this.retry > .5) { this.retry = 0; this.toStation(); } } }
    if (this.cueille && this.state === 'pret' && mode === 'salon') this.wait += dt; // il attend ses fleurs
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
  if (busy || dialogOpen() || c.pris?.t >= 0) return; unlock(); manette.lacher(); play('tap'); target = c;
  goal = chemin(...(c.state === 'attend' ? room.spot('banquette', c.seat) : c.state === 'fini' ? room.caisse().derriere : room.spot(c.station)));
}
async function interact(c) {
  if (busy || c.pris?.t >= 0) return target = goal = null; lever(); busy = true; c.enSoin = true; c.auto = false; goal = target = null; me.walk = 0; const mp = me.group.position, cp = c.actor.group.position; me.group.rotation.y = Math.atan2(cp.x - mp.x, cp.z - mp.z);
  try {
    if (c.state === 'attend') {
      const deja = c.commande; await say(c.who, deja ? T.relance(save) : T.bonjour(save, c.c)); await say(c.who, c.commande ||= T.demande(save, c.o));
      const l = aCueillir(c); if (await say(moi(), l.length ? T.manque(save, 'dire', c.o, { doses: doses(l), ou: coins(l) }) : T.reponse(save, c.o), { choices: T.choix(save) })) { if (!c.toStation()) toast('La place est prise, ton client patiente.'); }
      tickets();
    } else if (c.state === 'pret') await serve(c); else if (c.state === 'fini') await regler(c);
  } finally { busy = false; c.enSoin = false; }
}
// Photo « avant » ou « après » : prise dans l'atelier, sans que l'écran ne change.
function decorAtelier() { const nuit = tod > .84, k = room.paper.id + nuit; if (atelier.papier !== k) { atelier.papier = k; atelier.setDecor(tile(room.paper), room.paper.n, nuit); } }
function portrait(c) { decorAtelier(); const v = c.actor.mood; atelier.enter(c.actor); const u = atelier.photo().toDataURL('image/jpeg', .8); atelier.leave(); c.actor.setMood(v); return u; }
// ---- Les couleurs viennent des fleurs : on regarde sa réserve avant de commencer.
const aCueillir = c => c.o.services.includes('couleur', c.step) ? manque(save.pigments, c.o.shade.mix) : [], coins = l => l.map(([p]) => p.ou).join(', puis ');
// Vrai si on peut commencer les soins ; sinon, le client attend ses fleurs, ou s'en va.
async function teindre(c) {
  const l = aCueillir(c); c.cueille = false; if (!l.length) return true; const reste = PIGMENTS.some(p => save.pigments[p.id] > 0);
  const k = await say(moi(), T.manque(save, 'choix', c.o, { doses: doses(l) }), { choices: [['Je vais cueillir', 'fleurs'], ...(reste ? [['Avec ce que j\'ai', 'tant pis']] : []), ['Sans la couleur', 'sans']] });
  if (k === 'tant pis') return true;
  if (k === 'fleurs') { c.cueille = true; await say(c.who, T.manque(save, 'attend', c.o)); toast(l.map(([p]) => `${p.fleur} : ${p.ou}`).join('. ')); return false; }
  c.o.services = c.o.services.filter((s, i) => i < c.step || s !== 'couleur'); c.decu = true; tickets(); if (c.step < c.o.services.length) { await say(c.who, T.manque(save, 'sans', c.o)); return true; }
  if (c.step) { await finish(c); return false; }
  await say(c.who, T.manque(save, 'part', c.o)); T.noter(save, c.c.id, 2); results.push({ n: 2, gain: 0 }); store(); const p = room.spot(c.station), g = c.actor.group; g.position.set(p[0], 0, p[1]); auRevoir(c); return false;
}
// Tous les soins demandés s'enchaînent, sans repasser par le salon.
async function serve(c) {
  if (!await teindre(c)) return; bulle.hidden = true; hud(false); const n = c.o.services.length;
  for (let k = c.station; ;) {
    const key = c.o.services[c.step], niv = room.niveau(k); let soin;
    await iris(() => { atelier.leave(); if (k !== c.station) c.installer(k); mode = 'atelier'; decorAtelier(); c.before ||= portrait(c); soin = atelier.service(c.actor, c.o, key, { golden: save.owned.includes('or'), stock: save.pigments, niv, suite: c.step < n - 1 }); });
    c.scores.push(await soin); c.tarifs.push(tarif(key, niv)); c.step++; if (c.step >= n) break;
    k = c.poste(); if (k) { toast(`On enchaîne : ${SERVICES[c.o.services[c.step]].name}`); continue; }
    c.auto = true; await iris(() => { atelier.leave(); mode = 'salon'; hud(true); }); c.toStation(); tickets(); return; // poste occupé : on reprendra dès qu'il se libère
  }
  await finish(c);
}
// Un fauteuil ou un bac de créateur, ça se remarque : un petit pourboire en plus.
const confort = c => { const f = (c.vip ? maison.piece : room)?.find(c.vip ? 'vip' : c.station), b = room.find('bac'); return ((article('s', f?.s?.s) ? CONFORT.s : 0) + (article('v', b?.s?.v) && c.o.services.includes('shampoing') ? CONFORT.v : 0)) / 100; };
function compte(c) {
  const avg = Math.round(c.scores.reduce((a, b) => a + b, 0) / c.scores.length), n = avg >= 93 ? 5 : avg >= 80 ? 4 : avg >= 62 ? 3 : avg >= 40 ? 2 : 1, price = c.tarifs.reduce((a, b) => a + b, 0), calm = 1 - clamp(c.wait / patience());
  return { avg, n, pay: Math.round(price * (.35 + .65 * avg / 100)), tip: Math.round(price * .22 * calm * (c.decu ? .3 : 1) * (avg / 100) * (1 + room.charm() * .02) * (1 + .2 * caisse()) * (1 + .1 * canape()) * (1 + (balade().croissants ? .2 : 0) + (balade().voeu ? .1 : 0) + (balade().miel ? .05 : 0) + charmeEtages() + confort(c) + effet('pourboire') + .05 * (forme().lit || 0) + .04 * (forme().repas || 0))) };
}
function encaisser(c, { n, pay, tip }, img) {
  save.coins += pay + tip; T.noter(save, c.c.id, n); results.push({ n, gain: pay + tip }); save.marks = [...save.marks, n].slice(-30);
  save.album.unshift({ nom: c.c.name, coupe: c.o.services.includes('coupe') ? CUTS[c.o.cut].name : c.o.services.map(k => nomSoin(k, c.o)).join(', '), n, jour: save.day, img }); save.album.length = Math.min(24, save.album.length); store();
}
function auRevoir(c) { c.station = undefined; c.goOut(); tickets(); if (!queue.length && !clients.some(x => x.state !== 'part')) setTimeout(endDay, 1800); }
const calme = k => { if (mode === 'salon') play(k); }; // pas de bruit de fond pendant qu'on coiffe
const equipe = new Equipe({
  scene, room, save, SC, face, vitesse: () => 1 + effet('equipe'), clients: () => clients, cible: () => target,
  installer(c) { c.commande ||= T.demande(save, c.o); if (!c.toStation()) c.state = 'bloque'; tickets(); },
  fini(c, note, k, niv) { c.scores.push(note); c.tarifs.push(tarif(k, niv)); c.step++; c.avance = 0; calme('etape'); if (c.step < c.o.services.length) c.toStation(); else c.goCaisse(); tickets(); },
  encaisser(c) { if (mode !== 'salon' || busy) return false; const f = compte(c); encaisser(c, f, c.photo || portrait(c)); c.actor.setMood('joie'); play('piece'); toast(`${c.c.name} : +${f.pay + f.tip} pièces`, 'bien'); hud(true); auRevoir(c); return true; },
});
async function finish(c, retour) {
  const { avg, n } = compte(c); hud(false);
  let after; await iris(() => { mode = 'atelier'; decorAtelier(); atelier.leave(); atelier.enter(c.actor); after = atelier.photo().toDataURL('image/jpeg', .8); atelier.leave(); atelier.reveal(c.actor, n >= 4 ? 'joie' : n === 3 ? 'normal' : 'triste', n >= 4); });
  play(n >= 4 ? 'bravo' : n === 3 ? 'etape' : 'bof');
  await say(c.who, T.avis(save, c.c, c.o, avg));
  const card = $('bilan'); $('bilan-nom').textContent = c.c.name; $('bilan-mot').textContent = verdict(avg); $('bilan-avant').src = c.before; $('bilan-apres').src = after; $('bilan-etoiles').replaceChildren(stars(n));
  $('bilan-lignes').replaceChildren(...c.o.services.map((k, i) => { const li = el('li'); li.append(el('span', '', nomSoin(k, c.o)), el('b', '', c.scores[i] + ' %')); return li; }));
  card.hidden = false; play('flash'); await new Promise(r => { $('bilan-ok').onclick = r; $('bilan-ok').focus({ preventScroll: true }); }); card.hidden = true; play('tap'); c.photo = after;
  if (retour) return iris(() => { atelier.party = false; atelier.leave(); retour(n); });
  await iris(() => { atelier.party = false; atelier.leave(); mode = 'salon'; hud(true); const p = room.spot(c.station), g = c.actor.group; g.position.set(p[0], 0, p[1]); g.rotation.y = 0; c.actor.pose = 'debout'; c.actor.setMood(n >= 3 ? 'joie' : 'triste'); c.goCaisse(); });
  goal = chemin(...room.caisse().derriere); toast(`${c.c.name} t'attend à la caisse`);
}
// À la caisse : le client règle, puis s'en va.
async function regler(c) {
  const f = compte(c); await say(c.who, T.regler(save)); hud(true);
  const t = el('div', 'note-caisse'), l = el('ul'), somme = c.tarifs.reduce((a, b) => a + b, 0), li = (nom, v, cls = '') => { const x = el('li', cls), b = el('b', '', String(v)); b.append(icon('piece')); x.append(el('span', '', nom), b); l.append(x); };
  let reste = f.pay; c.o.services.forEach((k, i) => { const v = i === c.o.services.length - 1 ? reste : Math.round(f.pay * c.tarifs[i] / somme); reste -= v; li(nomSoin(k, c.o), v); }); if (f.tip) li('Pourboire', f.tip); li('Total', f.pay + f.tip, 'total');
  const ok = el('button', 'btn', 'Encaisser'); t.append(l, ok); await new Promise(r => { ok.onclick = modal(`La note de ${c.c.name}`, t, r, true); ok.focus({ preventScroll: true }); });
  play('piece'); encaisser(c, f, c.photo || portrait(c)); toast(`+${f.pay + f.tip} pièces`, 'bien'); hud(true); await say(c.who, T.adieu(save, c.c, f.n)); if (!c.vip) auRevoir(c); hud(true);
}

// ---- Journée
function startDay() {
  lever();   clients.slice().forEach(c => c.remove()); queue = makeDay(save.day, (save.deco.taille || 0) + (equipe.gens.length > 1 ? 1 : 0) + (save.affiche ? 1 : 0)); fini = false; soir = null; save.affiche = 0; if (save.perso && !save.perso.genre && !save.vuGenre) { save.vuGenre = 1; setTimeout(() => toast('Nouveau : choisis homme ou femme dans ton personnage', 'bien'), 7200); } if (!save.vuMobilier) { save.vuMobilier = 1; if (save.day > 1) setTimeout(() => toast('Nouveau : un magasin de fauteuils a ouvert au village', 'bien'), 11000); } if (!save.vuPigments) { save.vuPigments = 1; if (save.day > 1) setTimeout(() => toast('Nouveau : tes couleurs se font avec les fleurs de l\'île', 'bien'), 3200); }
  for (const id of save.invites || []) { const c = CLIENTS.find(x => x.id === id); if (c && !queue.some(o => o.client === c)) queue.push(commande(c)); } save.invites = []; store(); village.jour(save.day, queue.map(o => o.client), save.cueillies?.j === save.day ? save.cueillies.l : []); equipe.replacer(); total = queue.length; results = []; spawnIn = .3; mode = 'salon'; hud(true); tickets(); nommerIle();
  const [px, pz] = room.path(.4, 1.6, .4, 1.6).at(-1); me.group.position.set(px, 0, pz); me.group.rotation.y = 0; toast(`Jour ${save.day} : ${total} clients`);
}
// L'heure avance avec les clients : le dernier arrive au crépuscule, et la nuit tombe quand il repart.
let phase = '';
function heure() { const n = results.length, reste = total - n; return fini || reste <= 0 ? 1 : reste === 1 && total > 1 ? .87 : n / total * .85; }
function moment() { const p = tod > .84 ? 'lune' : tod > .42 ? 'couchant' : 'soleil'; if (p === phase) return; phase = p; const i = $('h-jour').querySelector('.ico'); if (i) i.replaceWith(icon(p)); $('h-jour').title = { lune: 'Nuit', couchant: 'Fin d\'après-midi', soleil: 'Matin' }[p]; }
async function endDay() {
  if (visite) return setTimeout(endDay, 1000);
  if (fini || queue.length || clients.some(x => x.state !== 'part')) return; if (mode !== 'salon' || busy) { setTimeout(endDay, 500); return; } busy = true; fini = true; const paie = Math.min(save.coins, equipe.paie()); save.coins -= paie; const b = el('div', 'fin-jour'), gain = results.reduce((t, r) => t + r.gain, 0), moy = results.reduce((t, r) => t + r.n, 0) / results.length;
  b.append(stars(Math.round(moy)), el('p', 'gros', `+${gain}`), el('p', '', T.bilanJour(save, moy))); b.querySelector('.gros').append(icon('piece')); if (paie) b.append(el('p', '', `Salaires de l'équipe : ${paie} pièces`));
  const row = el('div', 'rang'), shop = el('button', 'btn doux', 'Boutique'), dec = el('button', 'btn doux', 'Décorer'), tour = el('button', 'btn doux', 'Se promener'), nid = el('button', 'btn', 'Rentrer chez moi'), next = el('button', 'btn', 'Jour suivant'); row.append(shop, dec, tour, nid, next); b.append(row); save.day++; store();
  const show = () => { busy = true; soir = null; hud(true); next.onclick = modal('Fin de la journée', b, () => { busy = false; startDay(); }, true); }; show();
  shop.onclick = () => openShop(show); dec.onclick = () => { $('modale').hidden = true; busy = false; openDeco(show); };
  tour.onclick = () => { $('modale').hidden = true; play('tap'); busy = false; soir = show; hud(true); };
  nid.onclick = async () => { $('modale').hidden = true; play('tap'); soir = show; await chezMoi(); busy = false; hud(true); };
}
async function openPerso(premier) {
  if (busy || (!['salon', 'maison'].includes(mode) && !premier)) return; const retour = mode === 'maison' ? mode : 'salon'; lever(); busy = true; hud(false); let choix; goal = target = null;
  await iris(() => { mode = 'perso'; decorAtelier(); $('titre').hidden = true; clients.forEach(c => { c.mark.hidden = true; }); choix = createur.ouvrir(save.perso, premier); });
  const p = await choix; if (p) { save.perso = p; store(); }
  await iris(() => { createur.fermer(); if (p) monPerso(); mode = retour; busy = false; if (premier && attendu) embarquer(attendu.data, attendu.code); else if (premier) nommer(startDay); else { hud(true); tickets(); } });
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
  if (busy) return; if (mode === 'maison') return maison.E?.lieu === 'salon' ? decorerEtage() : undefined; if (mode !== 'salon') return; lever(); mode = 'deco'; goal = target = null; hud(false); me.group.visible = false; equipe.montrer(false); village.montrer(false); clients.forEach(c => { c.actor.group.visible = false; c.mark.hidden = true; });
  deco.open(() => { mode = 'salon'; me.group.visible = true; equipe.montrer(true); equipe.replacer(); const p = me.group.position, q = room.path(p.x, p.z, p.x, p.z)[0]; if (!dehors && !room.free(p.x, p.z)) p.set(q[0], 0, q[1]); clients.slice().forEach(c => { c.actor.group.visible = true; c.refresh(); }); hud(true); tickets(); back?.(); }, room);
}
// Le même mode déco, un étage plus haut (ou plus bas).
function decorerEtage() {
  const S = maison.piece; lever(); goal = target = null; mode = 'deco'; hud(false); me.group.visible = false; if (vip) vip.actor.group.visible = false; look.set(0, look.y, 0); camE = 0;
  deco.open(() => { mode = 'maison'; me.group.visible = true; const p = me.group.position, q = maison.pres(p.x, p.z); p.set(q[0], 0, q[1]); if (vip && !S.find('vip')) { vip.actor.dispose(); vip = null; } accueillirVip(); if (vip) asseoirVip(); hud(true); }, S, () => maison.eclairage());
}

// ---- Interface
function hud(v) { const nid = mode === 'maison'; document.body.dataset.lieu = nid ? 'maison' : ''; $('b-maison').hidden = !v || !nid || !!visite; $('b-courir').hidden = $('manette').hidden = !v; $('h-salon').firstChild.textContent = save.deco.nom || 'Le Studio'; $('h-salon').setAttribute('aria-label', `Salon « ${save.deco.nom || 'Le Studio'} » : changer le nom`); $('b-soir').hidden = !v || !soir || nid || !!visite; $('b-retour').hidden = !v || !visite; document.body.dataset.visite = visite ? 1 : ''; $('b-maison').lastChild.textContent = nid && maison.niv === 'magasin' ? 'Catalogue' : nid && maison.piece ? 'Décorer' : 'Améliorer'; $('hud').hidden = !v; $('tickets').hidden = !v || nid; $('h-jour').textContent = `Jour ${save.day - (fini ? 1 : 0)}`; $('h-jour').prepend(icon(phase || 'soleil')); $('h-pieces').textContent = save.coins; const m = save.marks.length ? save.marks.reduce((a, b) => a + b, 0) / save.marks.length : 0; $('h-note').textContent = m ? m.toFixed(1).replace('.', ',') : 'Nouveau'; }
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
      b.onclick = () => { payer(s.price); livrer(s); fin(); }; li.append(b); out.push(li);
    }
    if (!back && !visite && mode === 'salon') { const [li] = ligne('Fauteuils & Cie', 'Le magasin de mobilier du village : fauteuils, miroirs, bacs et matériel.'), b = el('button', 'btn doux petit', 'Y aller'); b.onclick = () => { $('modale').hidden = true; play('tap'); hud(true); auMagasin(); }; li.append(b); out.push(li); }
    titre('Étages et sous-sols', 'à aménager comme tu veux');
    for (const k of ['prive', 'terrasse', 'spa', 'labo']) {
      const e = ETAGES[k], own = save.etages[k], bloque = e.avant && !save.etages[e.avant], [li] = ligne(nomEtage(save, k), bloque ? `${e.desc} Il faut d'abord : ${ETAGES[e.avant].nom.toLowerCase()}.` : e.desc); let b;
      if (own) { b = el('button', 'btn doux petit', back || mode !== 'salon' ? 'Ouvert' : 'Y aller'); b.disabled = !!back || mode !== 'salon'; b.onclick = () => { $('modale').hidden = true; play('tap'); hud(true); prendreEscalier(k); }; }
      else { b = prix(el('button', 'btn petit'), e.prix); if (bloque) b.disabled = true; b.onclick = () => { payer(e.prix); ouvrirEtage(k); fin(); }; }
      li.append(b); out.push(li);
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
$('h-salon').onclick = () => { if (!busy && !visite && mode === 'salon') { unlock(); play('tap'); nommer(); } }; $('h-salon').append(icon('crayon'));
const allure = () => $('b-courir').setAttribute('aria-pressed', !!save.courir); $('b-courir').innerHTML = ICON.courir; $('b-courir').onclick = () => { unlock(); save.courir = !save.courir; store(); allure(); play('tap'); }; allure();
$('b-perso').onclick = () => { unlock(); play('tap'); openPerso(false); }; $('b-perso').insertAdjacentHTML('afterbegin', ICON.perso);
$('b-deco').onclick = () => { if (!busy) { unlock(); play('tap'); openDeco(); } };
$('b-boutique').onclick = () => { if (!busy) { play('tap'); openShop(); } };
installation();
$('b-album').onclick = () => { if (busy) return; play('tap'); const g = el('div', 'album'); if (!save.album.length) g.append(el('p', 'vide', 'Ton album est vide. Termine une coiffure pour y coller la première photo.')); save.album.forEach(p => { const f = el('figure'), i = el('img'), k = el('figcaption', '', p.nom); i.src = p.img; i.alt = `${p.nom}, ${p.coupe}`; k.append(el('span', '', `${p.coupe}, jour ${p.jour}`), ...(p.n ? [stars(p.n)] : [])); f.append(i, k); g.append(f); }); modal('Album photo', g); };
const snd = () => { $('b-son').innerHTML = ICON[isMuted() ? 'muet' : 'son']; $('b-son').setAttribute('aria-label', isMuted() ? 'Activer le son' : 'Couper le son'); }; $('b-son').onclick = () => { unlock(); toggleMute(); snd(); }; snd();
$('b-boutique').insertAdjacentHTML('afterbegin', ICON.sac); $('b-deco').insertAdjacentHTML('afterbegin', ICON.rouleau); $('b-album').insertAdjacentHTML('afterbegin', ICON.album); $('h-piece').innerHTML = ICON.piece; $('h-etoile').innerHTML = ICON.etoile; $('tour-g').innerHTML = ICON.gauche; $('tour-d').innerHTML = ICON.droite; $('loupe').innerHTML = ICON.loupe; $('tour-h').innerHTML = ICON.haut; $('tour-b').innerHTML = ICON.bas; $('annuler').insertAdjacentHTML('afterbegin', ICON.annuler); $('aide').insertAdjacentHTML('afterbegin', ICON.aide);
$('bulle').onclick = () => nextDialog();
$('b-soir').onclick = () => { if (busy || !soir) return; play('tap'); goal = target = null; soir(); };

const start = $('jouer'); start.textContent = save.day > 1 ? `Continuer, jour ${save.day}` : 'Ouvrir le salon'; start.disabled = false; $('chargement').hidden = true;
start.onclick = async () => { unlock(); play('porte'); start.disabled = true; if (!save.perso) return openPerso(true); await iris(() => { $('titre').hidden = true; startDay(); }); };
if (save.day > 1) { const b = $('neuf'); b.hidden = false; let sure = 0; b.onclick = () => { if (!sure++) { b.textContent = 'Effacer la partie ? Touche encore pour confirmer'; return; } Object.assign(save, { day: 1, coins: 0, owned: [], album: [], marks: [], deco: DEPART(), perso: null, vu: {}, visites: {}, equipe: {}, balade: null, invites: [], affiche: 0, fleurs: 0, pigments: RESERVE(), cueillies: null, vuPigments: 0, vuMobilier: 0, maison: MAISON0(), forme: null, vuMaison: 0, etages: {}, niveaux: {}, murs: {}, toiles: [], ciel: [], graine: null, bricole: 0, cristaux: 0, peche: {}, potions: [] }); village.maison(1, save.etages); W.setEtages(save.etages); store(); equipe.vider(); room.deco = save.deco; room.rebuild(); monPerso(); b.hidden = true; start.textContent = 'Ouvrir le salon'; }; }

// ---- Déplacements : joystick au doigt, toucher le sol, ou flèches / ZQSD
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), keys = {}, manette = new Manette($('manette')); let hold = false, doigt = null;
const visee = e => ray.setFromCamera(new THREE.Vector2(e.offsetX / innerWidth * 2 - 1, 1 - e.offsetY / innerHeight * 2), mode === 'maison' ? maison.cam : cam);
function pointTo(e) {
  visee(e); const p = ray.ray.intersectPlane(plane.set(plane.normal, 0), new THREE.Vector3()); if (!p) return; if (mode === 'maison') return goal = chemin(p.x, p.z);
  if (dehors ? dansSalon(p.x, p.z) : p.z < 4.3) return goal = chemin(clamp(p.x, .4 - room.hx, room.hx - .4), clamp(p.z, -3.4, 3.5));
  for (let i = 0; i < 3; i++) ray.ray.intersectPlane(plane.set(plane.normal, -I.sol(p.x, p.z)), p); goal = I.dCote(p.x, p.z) < 0 && p.x < I.PLAGE + .5 && Math.abs(p.z - QUAI) < 2 ? chemin(p.x, QUAI) : chemin(p.x, p.z); // on vise le sol, même sur la colline
}
const jouable = () => ['salon', 'maison'].includes(mode) && !busy;
// Au doigt : un appui bref désigne un endroit ou un objet, un glissé devient le joystick.
canvas.addEventListener('pointerdown', e => { if (!jouable()) return; if (e.pointerType !== 'touch') return appuyer(e); unlock(); doigt = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
addEventListener('pointermove', e => { if (doigt?.id !== e.pointerId || manette.actif || Math.hypot(e.clientX - doigt.x, e.clientY - doigt.y) < 10) return; if (jouable()) manette.prendre(e, doigt.x, doigt.y); doigt = null; });
addEventListener('pointerup', e => { if (doigt?.id !== e.pointerId) return; const d = doigt; doigt = null; if (jouable()) appuyer({ offsetX: d.x, offsetY: d.y }, true); }); addEventListener('pointercancel', () => { doigt = null; });
function appuyer(e, bref) {
  unlock(); target = null; const vers = () => { if (bref && manette.actif) return; pointTo(e); hold = !bref; };
  // Un objet touché : on va s'en servir. Sinon on marche vers le point touché.
  const chez = mode === 'maison', touche = () => { if (dehors && !chez) return; visee(e); const h = ray.intersectObjects(chez && !maison.piece ? Object.values(maison.meubles) : [...salle().groups.values()], true)[0]; return h && (chez && !maison.piece ? dedans.find(l => l.k === h.object.userData.k && maison.meubles[l.k] || (l.k === 'fauteuil' && h.object.userData.k === 'foyer')) : usage(h.object.userData.item)); };
  const pres = visite && ((x, z) => { const p = V.set(x, .8, z).project(chez ? maison.cam : cam); return Math.hypot((p.x * .5 + .5) * innerWidth - e.offsetX, (.5 - p.y * .5) * innerHeight - e.offsetY) < 55; }); if (pres && pres(...lieuHote.pos())) return allerVoir(lieuHote);
  if (chez) { const l = touche(); if (l) return allerVoir(adapter(l)); return vers(); }
  const c = clients.filter(c => !c.mark.hidden).map(c => { const p = V.copy(c.actor.group.position).setY(c.actor.group.position.y + .8).project(cam); return [Math.hypot((p.x * .5 + .5) * innerWidth - e.offsetX, (.5 - p.y * .5) * innerHeight - e.offsetY), c]; }).sort((a, b) => a[0] - b[0])[0]; if (c && c[0] < 60) return goTo(c[1]); const l = touche(); if (l) return allerVoir(l); vers();
}
canvas.addEventListener('pointermove', e => { if (hold && ['salon', 'maison'].includes(mode) && !busy) pointTo(e); }); addEventListener('pointerup', () => { hold = false; }); addEventListener('pointercancel', () => { hold = false; });
addEventListener('keydown', e => { keys[e.key.toLowerCase()] = 1; }); addEventListener('keyup', e => { keys[e.key.toLowerCase()] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
canvas.addEventListener('contextmenu', e => e.preventDefault());

function movePlayer(dt) {
  const g = me.group.position; let dx = 0, dz = 0; me.walk = 0; const chez = mode === 'maison', passe = chez ? (x, z) => maison.libre(x, z) : passage; if (busy || (mode !== 'salon' && !chez) || !$('modale').hidden) return manette.lacher(); if (saute) return;
  me.allure = 1; if (keys.arrowleft || keys.q || keys.a) dx--; if (keys.arrowright || keys.d) dx++; if (keys.arrowup || keys.z || keys.w) dz--; if (keys.arrowdown || keys.s) dz++;
  me.course = !!(save.courir || keys.shift); const v = (me.course ? 6.6 : 3.7) * dt;
  const pouce = !dx && !dz && manette.force; if (pouce) { dx = manette.x; dz = manette.z; me.allure = pouce; }
  if (dx || dz) { // au clavier ou au joystick : on glisse le long des meubles
    lever(); goal = target = null; const d = Math.hypot(dx, dz), w = v * me.allure, ax = g.x, az = g.z, nx = g.x + dx / d * w, nz = g.z + dz / d * w, coince = !passe(g.x, g.z), va = (x, z) => passe(x, z) || (coince && (chez ? Math.abs(x) < maison.hx - .3 && z > (maison.piece ? -3.4 : -2.8) && z < (maison.piece ? 3.5 : 2.9) : dehors ? I.dCote(x, z) > .3 && I.dRive(x, z) > .2 && !dansSalon(x, z) : Math.abs(x) < room.hx - .3 && z > -3.4 && z < 3.6)); if (va(nx, g.z)) g.x = nx; if (va(g.x, nz)) g.z = nz;
    if ((pouce || dehors) && Math.hypot(g.x - ax, g.z - az) < w * .4) contourner(dx, dz, w, va);
  } else if (goal) { // au doigt : on suit le chemin calculé
    if (!goal.length) { goal = null; if (target) target.agir ? visiter(target) : interact(target); return; } dx = goal[0][0] - g.x; dz = goal[0][1] - g.z; const d = Math.hypot(dx, dz); if (d <= v) { g.x = goal[0][0]; g.z = goal[0][1]; goal.shift(); } else { g.x += dx / d * v; g.z += dz / d * v; }
  } else return;
  me.walk = 1; if (dx || dz) face(me.group, dx, dz, dt);
}

// Le pouce vise moins bien qu'une touche : face à un coin de meuble ou à côté de la porte, on glisse vers le passage.
const PORTE_X = 2.6; let cote = 1;
function contourner(dx, dz, w, va) {
  const g = me.group.position, ecart = PORTE_X - g.x;
  if (mode === 'salon' && Math.abs(dz) > .7 && (dehors ? dz < 0 && g.z < 5.6 && g.z > 4 : dz > 0 && g.z > 2.6) && Math.abs(ecart) < 2.6 && Math.abs(ecart) > .1) { const x = g.x + clamp(ecart, -w, w); if (va(x, g.z)) { g.x = x; return; } }
  for (const a of [.5, .9]) for (const s of [cote, -cote]) { const c = Math.cos(a), n = Math.sin(a) * s, x = g.x + (dx * c - dz * n) * w, z = g.z + (dx * n + dz * c) * w; if (va(x, z) && va(g.x + (x - g.x) * 5, g.z + (z - g.z) * 5)) { g.x = x; g.z = z; cote = s; return; } }
}

// ---- Dehors : passer la porte, marcher dans la rue, s'arrêter dans les boutiques
const dansSalon = (x, z) => z <= 4.2 && z > -4 && Math.abs(x) <= room.hx + .3;
function passage(x, z) { return dansSalon(x, z) || (z < 4.6 && z > 0 && Math.abs(x - 2.6) < .85) ? z <= 3.6 ? Math.abs(x) <= room.hx - .3 && z >= -3.4 && room.free(x, z) : Math.abs(x - 2.6) < .85 : I.libre(x, z); }
function chemin(x, z) { lever(); return trajet(me.group.position, x, z); }
function trajet(g, x, z) {
  if (mode === 'maison') return maison.chemin(g.x, g.z, x, z); const de = !dansSalon(g.x, g.z), a = !dansSalon(x, z); if (!de && !a) return room.path(g.x, g.z, x, z);
  return !de ? [...room.path(g.x, g.z, ...PORTE), [2.6, 4.8], ...I.chemin(...I.SEUIL, x, z)] : a ? I.chemin(g.x, g.z, x, z) : [...I.chemin(g.x, g.z, ...I.SEUIL), ...room.path(...PORTE, x, z)];
}
// Les pieds suivent le terrain ; un petit rebond quand on se relève.
let rebond = 0; function poserPieds(dt) { const g = me.group.position; rebond = Math.max(0, rebond - dt / .3); if (busy || siege || saute) return; g.y = (dehors && mode === 'salon' ? I.sol(g.x, g.z) : 0) + Math.sin(rebond * Math.PI) * .3; }
// Ce qu'on a fait dehors aujourd'hui (le soir, ça compte déjà pour demain).
function balade() { return save.balade?.j === save.day ? save.balade : save.balade = { j: save.day, invites: 0 }; }
const moi = () => { const p = (visite?.a || save).perso; return { name: p?.nom || 'Toi', pitch: p?.voix || 1.2, tint: p?.tablier || '#4fb6a8', actor: me }; };
function payer(p) { if (save.coins < p) { toast(`Il te manque ${p - save.coins} pièces`, 'mal'); play('bof'); return false; } save.coins -= p; play('piece'); hud(true); return true; }
const marchand = k => { const v = VENDEURS[k]; return { name: v.nom, pitch: v.voix, tint: v.look.tablier, actor: village.vendeurs[k] }; };
const autourDe = ([x, z], r) => { const g = me.group.position, a = Math.atan2(g.z - z, g.x - x); return [x + Math.cos(a) * r, z + Math.sin(a) * r]; };
const lieux = [
  { id: 'porte', y: 1.6, icone: () => dehors ? 'ciseaux' : 'porte', nom: () => dehors ? 'Rentrer au salon' : 'Sortir', pos: () => dehors ? [2.6, 4.6] : [2.6, 3.4], ou: () => dehors ? [2.6, 2.5] : [2.6, 6.8], vu: () => true },
  { id: 'colette', y: 2.3, icone: () => 'pain', nom: () => 'Boulangerie de Colette', pos: () => [VENDEURS.colette.x, VENDEURS.colette.z], ou: () => [VENDEURS.colette.x, VENDEURS.colette.z + 1.5], async agir() {
    const b = balade(), w = marchand('colette'); if (b.croissants) return say(w, T.rue(save, 'colette2')); if (await say(w, T.rue(save, 'colette'), { choices: [['Un panier, 15 pièces', true], ['Non merci', false]] }) && payer(15)) { b.croissants = 1; toast('Pourboires +20 % aujourd\'hui', 'bien'); } } },
  { id: 'basile', y: 2.3, icone: () => 'affaire', nom: () => 'Brocante de Basile', pos: () => [VENDEURS.basile.x, VENDEURS.basile.z], ou: () => [VENDEURS.basile.x, VENDEURS.basile.z + 1.5], async agir() {
    const b = balade(), w = marchand('basile'), a = village.affaire; if (b.affaire) return say(w, T.rue(save, 'basile2')); if (await say(w, T.rue(save, 'basile', { objet: a.nom.toLowerCase() }), { choices: [[`Acheter, ${a.prix} pièces`, true], ['Une autre fois', false]] }) && payer(a.prix)) { b.affaire = 1; save.deco.stock[a.id] = (save.deco.stock[a.id] || 0) + 1; toast('Rangé dans ton stock de déco', 'bien'); } } },
  { id: 'mobilier', y: 2.9, icone: () => 'fauteuil', nom: () => 'Entrer chez Fauteuils & Cie', pos: () => [PLACES.mobilier[0] + 1.8, PLACES.mobilier[1] + 2.3], ou: () => DEVANT_M, agir: () => auMagasin() },
  { id: 'kiosque', y: 2.6, icone: () => 'affiche', nom: () => 'Panneau du kiosque', pos: () => PANNEAU, ou: () => [PANNEAU[0], PANNEAU[1] + 1.2], async agir() {
    const b = balade(); if (b.affiche) return say(moi(), T.rue(save, 'affiche2')); if (await say(moi(), 'Et si je collais une affiche pour le salon ? Un client de plus demain, ça ne se refuse pas.', { choices: [['Coller, 10 pièces', true], ['Pas maintenant', false]] }) && payer(10)) { b.affiche = 1; save.affiche = 1; await say(moi(), T.rue(save, 'affiche')); } } },
  { id: 'fontaine', y: 3, icone: () => 'goutte', nom: () => 'Fontaine aux vœux', pos: () => PLACES.fontaine, ou: () => autourDe(PLACES.fontaine, 2.95), async agir() {
    const b = balade(); if (b.voeu) return say(moi(), T.rue(save, 'voeu2')); if (await say(moi(), 'Une pièce, un vœu. Je tente ?', { choices: [['Lancer 1 pièce', true], ['Garder ma pièce', false]] }) && payer(1)) { b.voeu = 1; play('goutte'); await say(moi(), T.rue(save, 'voeu')); toast('Pourboires +10 % aujourd\'hui', 'bien'); } } },
];
identifiant(save); const village = new Village(scene, W, SC, face, save.ile); W.setSize(room.hx); save.maison ||= MAISON0(); village.maison(save.maison.n, save.etages); const maison = new Maison(save, SC); document.fonts?.load('700 40px "Baloo 2"').then(() => { village.pancarter(); nommerIle(); }).catch(() => {});
function passant(p) { // un passant est un « lieu » qui se promène
  return p.lieu ||= { p, y: 1.95, icone: () => 'parler', nom: () => `Parler à ${p.c.name}`, pos: () => [p.actor.group.position.x, p.actor.group.position.z], ou: () => { const g = p.actor.group.position, s = me.group.position.x < g.x ? -1 : 1; return [s, -s].map(s => [g.x + s * 1.05, g.z + .2]).find(q => I.libre(...q)) || [g.x, g.z + .9]; }, async agir() {
    const w = { name: p.c.name, pitch: p.c.pitch, tint: p.c.top, actor: p.actor }, b = balade(), g = p.actor.group.position; if (p.parle) return say(w, T.rue(save, 'bavarde')); p.parle = 1; await say(w, T.rue(save, 'invite')); if (b.invites >= 2) return say(w, T.rue(save, 'complet'));
    if (!await say(moi(), T.rue(save, 'demande'), { choices: [['Inviter au salon', true], ['Juste dire bonjour', false]] })) return say(w, T.rue(save, 'bavarde'));
    b.invites++; if (fini) { (save.invites ||= []).push(p.c.id); return say(w, T.rue(save, 'soir')); } await say(w, T.rue(save, 'oui')); queue.unshift({ ...commande(p.c), place: [g.x, g.z] }); total++; spawnIn = 0; village.retirer(p); } };
}
// ---- Gestes et objets : s'asseoir, sentir, cueillir… `animer` rend la main quand le geste est fini.
let anims = [], siege = null, bulleT = 0;
const animer = (d, f) => new Promise(r => anims.push({ t: 0, d: reduceMotion ? Math.min(d, .3) : d, f, r }));
function gestes(dt) {
  anims = anims.filter(a => { a.t += dt; a.f?.(Math.min(1, a.t / a.d)); if (a.t < a.d) return true; a.r(); return false; });
  if (siege && !busy && (siege.t += dt) > siege.pas) { siege.t = 0; siege.pas = rand(6, 9); siege.pense(); }
  if (bulleT > 0 && (bulleT -= dt) <= 0) bulle.hidden = true;
}
const bulle = el('div', 'pensee'); bulle.setAttribute('role', 'status'); bulle.hidden = true; markers.append(bulle);
function penser(texte, ic) { bulle.replaceChildren(...(ic ? [icon(ic)] : []), el('span', '', texte)); bulle.hidden = false; bulle.style.animation = 'none'; void bulle.offsetWidth; bulle.style.animation = ''; bulleT = 1.6 + texte.length * .045; }
async function geste(k, d, texte, ic, son) { me.geste = { k }; if (son) play(son); const g = me.group, r = g.rotation.y, v = ['danser', 'boire', 'lire'].includes(k) ? Math.atan2(Math.sin(-r), Math.cos(-r)) : 0; await animer(d, t => { g.rotation.y = r + v * Math.min(1, t * d * 3); }); if (me.geste) me.geste.fin = true; if (texte) penser(texte, ic); }
// S'asseoir : on prend son élan, on saute, on se retourne en l'air, et on rebondit un peu sur le coussin.
let saute = 0; const demiTour = (a, b) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return Math.abs(d) < .8 ? d + (d < 0 ? -1 : 1) * Math.PI * 2 : d; };
function bondir(a, d, p, r, tour, k) { const e = k * k * (3 - 2 * k), g = a.group; g.position.set(lerp(d.x, p[0], e), lerp(d.y, p[1], e) + Math.sin(k * Math.PI) * .62, lerp(d.z, p[2], e)); g.rotation.y = r + tour * Math.min(1, e * 1.08); a.pose = k > .55 ? 'assis' : 'debout'; }
async function asseoir(p, rot, ou, cle, place) {
  const g = me.group, n = ++sauts, bon = () => saute === n, S = k => g.scale.set(SC * (1 + k * .5), SC * (1 - k), SC * (1 + k * .5)); saute = n; me.walk = 0; goal = target = null;
  await animer(.2, k => bon() && S(Math.sin(k * Math.PI) * .16)); if (bon()) { play('bond'); const d = g.position.clone(), r = g.rotation.y, tour = demiTour(r, rot); await animer(.56, k => bon() && bondir(me, d, p, r, tour, k)); } if (!bon()) return S(0);
  g.position.set(...p); g.rotation.y = rot; me.pose = 'assis'; play('pop'); siege = { ou, place, t: 0, pas: 1.2, pense: typeof cle === 'function' ? cle : () => penser(T.pensee(save, cle)) }; saute = 0;
  animer(.34, k => S(Math.sin(k * Math.PI * 2) * .13 * (1 - k))).then(() => S(0));
}
let sauts = 0; function lever() { if (saute) { saute = 0; me.pose = 'debout'; me.group.scale.setScalar(SC); } if (!siege) return; const [x, z] = siege.ou; siege = null; me.pose = 'debout'; me.geste = null; me.group.position.set(x, 0, z); rebond = 1; }
// La cueillette : on s'accroupit, on tire sur la tige, et on brandit son bouquet.
const grain = new THREE.SphereGeometry(.05, 6, 5);
function petales(p, c, S) { const m = new THREE.MeshBasicMaterial({ color: c }), l = Array.from({ length: 10 }, () => { const o = new THREE.Mesh(grain, m); o.position.copy(p); S.add(o); return [o, rand(-1, 1), rand(1.4, 2.6), rand(-.7, .9)]; }), y = p.y; animer(.9, k => l.forEach(([o, x, v, z]) => { o.position.set(p.x + x * k, y + v * k - 3 * k * k, p.z + z * k); o.scale.setScalar(1 - k); })).then(() => { l.forEach(([o]) => o.removeFromParent()); m.dispose(); }); }
async function cueillir(f) {
  const m = f.g, g = me.group, a = m.position.clone(), r0 = m.rotation.z; f.prise = 1; me.geste = { k: 'cueillir', tire: 0 }; await animer(.45);
  if (me.geste) me.geste.tire = 1; play('tire'); await animer(.75, k => { m.rotation.z = r0 + Math.sin(k * 26) * .2; m.position.y = a.y + k * k * .07; });
  play('pop'); petales(a.clone().setY(a.y + .45), f.c, scene); me.geste = { k: 'brandir' }; const r = g.rotation.y, tour = Math.atan2(Math.sin(-r), Math.cos(-r)), b = [g.position.x + .5, g.position.y + .72, g.position.z + .12];
  await animer(.4, k => { const e = k * (2 - k); g.rotation.y = r + tour * e; m.position.set(lerp(a.x, b[0], e), lerp(a.y + .07, b[1], e), lerp(a.z, b[2], e)); m.scale.setScalar(1 - .25 * e); m.rotation.z = -.25 * e; });
  save.fleurs = (save.fleurs || 0) + 1; penser(T.pensee(save, 'cueillie'), 'fleur'); await animer(.9, k => { m.position.y = b[1] + Math.abs(Math.sin(k * 9)) * .05; }); await animer(.25, k => m.scale.setScalar(.75 * (1 - k) + .001)); village.cueillir(f); if (me.geste) me.geste.fin = true; if (save.cueillies?.j !== village.n) save.cueillies = { j: village.n, l: [] }; save.cueillies.l.push(f.i); bouquet(f.k);
}
function bouquet(k, n = DOSES, nom) {
  const p = PIGMENTS.find(p => p.id === k); save.pigments[k] = (save.pigments[k] || 0) + n; toast(`${nom || p.fleur} : +${n} ${p.name.toLowerCase()}`, 'bien'); store();
  if (save.fleurs >= 5) { save.fleurs = 0; save.deco.stock.bouquet = (save.deco.stock.bouquet || 0) + 1; play('bravo'); toast('Un seau de fleurs pour ton salon !', 'bien'); }
}
const fleurie = f => f.lieu ||= { petit: 1, y: 1.1, loin: 6, teinte: f.c, icone: () => 'fleur', nom: () => `Cueillir ${PIGMENTS.find(p => p.id === f.k).des}`, pos: () => [f.x, f.z], ou: () => aCote(f), agir: () => cueillir(f) };
const aCote = f => { const s = me.group.position.x < f.x ? -.55 : .55; return [[s, -.12], [-s, -.12], [0, .6], [0, -.6]].map(([x, z]) => [f.x + x, f.z + z]).find(q => I.libre(...q)) || [f.x, f.z]; };
// Les coquillages de la plage, et la bouteille du jour.
const ramassable = f => f.lieu ||= { petit: 1, y: .85, loin: 6, icone: () => f.lettre ? 'livre' : 'coquillage', nom: () => f.lettre ? 'Ouvrir la bouteille' : 'Ramasser le coquillage', pos: () => [f.x, f.z], ou: () => aCote(f), agir: () => ramasser(f) };
async function ramasser(f) {
  const m = f.g, g = me.group, a = m.position.clone(); f.prise = 1; me.geste = { k: 'cueillir', tire: 0 }; await animer(.5); play('pop'); me.geste = { k: 'brandir' }; const r = g.rotation.y, tour = Math.atan2(Math.sin(-r), Math.cos(-r)), b = [g.position.x + .5, g.position.y + .95, g.position.z + .12];
  await animer(.4, k => { const e = k * (2 - k); g.rotation.y = r + tour * e; m.position.set(lerp(a.x, b[0], e), lerp(a.y, b[1], e), lerp(a.z, b[2], e)); m.rotation.y += .08; }); if (!f.lettre) penser(T.pensee(save, 'coquillage'), 'coquillage'); await animer(1, () => { m.rotation.y += .05; }); await animer(.2, k => m.scale.setScalar(1.001 - k)); village.cueillir(f); if (me.geste) me.geste.fin = true;
  if (f.lettre) { const d = el('div', 'lettre'); d.append(el('p', '', T.bouteille(save))); return new Promise(r => modal('Un message dans la bouteille', d, r)); }
  save.coquillages = (save.coquillages || 0) + 1; if (save.coquillages % 8) return toast(`Coquillages : ${save.coquillages % 8} sur 8`); save.deco.stock.bocal = (save.deco.stock.bocal || 0) + 1; play('bravo'); toast('Un bocal de coquillages pour ton salon !', 'bien');
}
const sentir = () => geste('sentir', 1.7, T.pensee(save, 'sentir'), 'fleur', 'renifle');
const rue = RUE.map(o => ({ petit: 1, y: o.y, loin: 4.5, icone: () => o.k === 'bac' ? 'fleur' : 'assis', nom: () => o.k === 'banc' ? 'S\'asseoir sur le banc' : o.k === 'souche' ? 'S\'asseoir sur la souche' : 'Sentir les fleurs', pos: () => [o.x, o.z], ou: () => o.ou, async agir() { if (o.k === 'bac') return sentir(); const [x, y, z] = o.siege; await asseoir([x, y + I.sol(o.x, o.z), z], 0, o.ou, o.k === 'souche' ? 'foret' : 'repos'); } }));
// La réserve de pigments, et le coin de l'île où pousse chaque fleur.
function reserves() {
  const l = el('ul', 'boutique'); PIGMENTS.forEach(p => { const li = el('li'), i = el('i', 'fiole'), d = el('div'); i.style.setProperty('--c', p.hex); d.append(el('b', '', `${p.name} : ${p.fleur.toLowerCase()}`), el('span', '', p.ou[0].toUpperCase() + p.ou.slice(1) + '.')); li.append(i, d, el('b', 'compte', String(save.pigments[p.id] || 0))); l.append(li); });
  return new Promise(r => modal('Mes pigments', l, r));
}
// La pièce du salon où l'on est : le rez-de-chaussée, ou l'étage affiché.
const salle = () => (mode === 'maison' || mode === 'atelier') && maison.piece || room;
// S'installer sur un grand meuble : décalage par rapport à son centre (x, hauteur, z), et de quoi on parle.
const prendrePlace = (x, y, z, cle, son) => (it, l) => { const [a, b] = salle().world(it, x, z); if (son) play(son); return asseoir([a, y, b], it.r * Math.PI / 2, l.ou(), cle); };
// Ce qu'on peut faire avec les meubles du salon.
const USAGES = {
  assis: ['assis', 'S\'asseoir'], sentir: ['fleur', 'Sentir les fleurs', sentir],
  cafe: ['tasse', 'Prendre un café', () => geste('boire', 2.4, T.pensee(save, 'cafe'), 'tasse', 'goutte')], bonbons: ['coeur', 'Prendre un bonbon', () => geste('boire', 1.6, T.pensee(save, 'bonbons'), 'coeur', 'pop')], jukebox: ['note', 'Danser', () => geste('danser', 3.4, T.pensee(save, 'jukebox'), 'note', 'musique')],
  teintes: ['fleur', 'Voir mes pigments', () => reserves()],
  expo: ['fauteuil', it => { const a = article(it.s.k, it.s.v); return it.niv > 1 && a.k !== 'e' ? `${a.nom} : à toi` : `${a.nom} : ${a.prix} pièces`; }, it => proposer(article(it.s.k, it.s.v))],
  ascenseur: ['ascenseur', 'Prendre l\'ascenseur', it => prendreAscenseur(it)],
  sofa: ['assis', 'S\'asseoir sur le canapé', prendrePlace(0, .13, .08, 'repos')], transat: ['soleil', 'S\'allonger sur le transat', prendrePlace(0, .15, .1, 'transat')], hamac: ['assis', 'S\'allonger dans le hamac', prendrePlace(0, .16, .05, 'hamac')], hammam: ['assis', 'S\'asseoir au hammam', prendrePlace(-.2, .16, .1, 'vapeur')], bassin: ['bain', 'Entrer dans l\'eau chaude', prendrePlace(0, 0, .15, 'source', 'plouf')],
  piano: ['note', 'Jouer du piano', () => pianoter()], piste: ['note', 'Danser sur la piste', () => geste('danser', 3.6, T.pensee(save, 'piste'), 'note', 'musique')], tonneau: ['tasse', 'Goûter le sirop', () => geste('boire', 2.2, T.pensee(save, 'sirop'), 'tasse', 'goutte')], deformant: ['etoile', 'Se regarder', () => geste('admirer', 2.2, T.pensee(save, 'deformant'), 'etoile')], gong: ['note', 'Faire sonner le gong', () => geste('sentir', 2.6, T.pensee(save, 'gong'), 'note', 'gong')],
  vip: [() => vip ? 'ciseaux' : 'fleur', () => vip ? `Coiffer ${vip.c.name}` : 'Regarder le fauteuil', () => coifferVip()], paillasse: ['fiole', 'Mélanger une lotion', () => melanger()], grimoire: ['livre', 'Lire le carnet de recettes', () => carnet()],
  samovar: ['tasse', 'Préparer du thé', async () => { await geste('boire', 2.2, T.pensee(save, 'the'), 'tasse', 'goutte'); if (!balade().the) toast('Thé pour tout le monde : clients plus patients', 'bien'); balade().the = 1; }],
  lavande: ['fleur', 'Cueillir de la lavande', async () => { if (balade().lavande) return sentir(); await geste('cueillir', 1.3, T.pensee(save, 'lavande'), 'fleur', 'tire'); balade().lavande = 1; save.fleurs = (save.fleurs || 0) + 1; bouquet('bleu', 1, 'Lavande'); }],
  ruche: ['pot', 'Récolter du miel', async () => { if (balade().miel) return penser(T.pensee(save, 'miel2'), 'pot'); await geste('cuire', 2, T.pensee(save, 'miel'), 'pot', 'bulle'); balade().miel = 1; toast(`Du miel sur le comptoir : pourboires +5 % ${quand()}`, 'bien'); }],
  aquarium: ['poisson', 'Regarder les poissons', () => geste('sentir', 2.2, T.pensee(save, 'aquarium'), 'poisson', 'bulle')], table: ['livre', 'Lire un magazine', () => geste('lire', 2.4, T.pensee(save, 'table'), 'livre')], perruque: ['ciseaux', 'Coiffer le buste', () => geste('cuire', 1.8, T.pensee(save, 'perruque'), 'ciseaux', 'snip')], miroir: ['etoile', 'Se regarder', () => geste('admirer', 2, T.pensee(save, 'miroir'), 'etoile')],
};
const pianoter = () => geste('piano', 3.4, T.pensee(save, 'piano'), 'note', ['valse', 'boogie', 'berceuse'][(save.airs = (save.airs || 0) + 1) % 3]);
const SERT = { expos: 'expo', expom: 'expo', expov: 'expo', expoe: 'expo', ...Object.fromEntries(['ascenseur', 'sofa', 'transat', 'hamac', 'hammam', 'bassin', 'piano', 'piste', 'tonneau', 'deformant', 'gong', 'vip', 'paillasse', 'grimoire', 'samovar', 'lavande', 'ruche'].map(k => [k, k])), bambou: 'sentir', teintes: 'teintes', cristal: 'miroir', pouf: 'assis', banquette: 'assis', poste1: 'assis', poste2: 'assis', poste3: 'assis', plante: 'sentir', palmier: 'sentir', bouquet: 'sentir', cafe: 'cafe', bonbons: 'bonbons', jukebox: 'jukebox', aquarium: 'aquarium', table: 'table', perruque: 'perruque', miroir: 'miroir' };
const usages = new WeakMap(), libreSur = () => [2, 1, 0].find(i => !clients.some(c => c.seat === i));
function usage(it) {
  if (!it || !SERT[it.t] || (it.t.startsWith('poste') && clients.some(c => c.station === it.t)) || (it.t === 'banquette' && libreSur() === undefined)) return; let l = usages.get(it); if (l) return l; const d = M[it.t], [ic, nom, f] = USAGES[SERT[it.t]], proche = l => { const g = me.group.position, R = salle(), ok = l.filter(R.reach).sort((a, b) => Math.hypot(a[0] - g.x, a[1] - g.z) - Math.hypot(b[0] - g.x, b[1] - g.z))[0]; return ok || R.path(g.x, g.z, ...l[0]).at(-1); };
  l = { petit: 1, objet: 1, k: it.t, ...(it.t === 'ascenseur' ? { vu: () => true } : {}), y: it.m ? it.y : d.haut || (it.t === 'ascenseur' ? 2.4 : d.cat === 'tapis' ? .8 : 1.25), icone: typeof ic === 'function' ? ic : () => ic, nom: typeof nom === 'function' ? () => nom(it) : () => nom, pos: () => it.t === 'banquette' ? room.world(it, d.seats[libreSur() ?? 0][0], .2) : it.m ? it.m === 'b' ? [it.x, -3.4] : [(it.m === 'l' ? -1 : 1) * salle().hx, it.x] : [it.x, it.z],
    ou: () => it.t === 'banquette' ? room.spot('banquette', libreSur() ?? 0) : d.seats ? salle().spot(it.t) : proche(it.m ? [it.m === 'b' ? [it.x, -2.9] : [(it.m === 'l' ? -1 : 1) * (salle().hx - .7), it.x]] : (d.ou || [[0, d.d / 2 + .42], [d.w / 2 + .42, 0], [-d.w / 2 - .42, 0], [0, -d.d / 2 - .42]]).map(p => salle().world(it, ...p))),
    async agir() { if (f) return f(it, l); if (!usage(it)) return; const ou = l.ou(); if (it.t === 'pouf') return await asseoir([it.x, .13, it.z], 0, ou, 'repos'); const i = it.t === 'banquette' ? libreSur() : 0, s = room.seat(it.t, i); await asseoir(s.p, s.rot, ou, it.t === 'banquette' ? 'repos' : 'siege', it.t === 'banquette' ? i : it.t); } }; usages.set(it, l); return l;
}
// ---- La maison du joueur
function forme() { return save.forme?.j === save.day ? save.forme : save.forme = { j: save.day }; }
function entrer(niv, [x, z] = [0, 2.2]) { suivreHote = 1; lever(); goal = target = null; mode = 'maison'; $('b-carte').hidden = true; if (vendeurM) vendeurM.group.visible = false; maison.aller(niv); maison.scene.add(me.group); me.group.position.set(x, 0, z); me.group.rotation.y = niv === 'rdc' && !x ? Math.PI : -.6; if (fini) tod = 1; accueillirVip(); hud(true); }
function chezMoi() { return iris(() => { save.vuMaison = 1; entrer('rdc'); }); }
// ---- Le magasin de mobilier : on se promène entre les modèles, on achète, et c'est installé au salon.
const DEVANT_M = [PLACES.mobilier[0] + 1.8, PLACES.mobilier[1] + 4.5], sortieM = { k: 'sortieM', y: .55, icone: () => 'porte', nom: () => 'Sortir', pos: () => [2.6, 3.5], ou: () => [2.6, 3.1], vu: () => true, agir: () => quitter(DEVANT_M) };
const comptoirM = { k: 'anatole', y: 2.3, icone: () => 'parler', nom: () => 'Parler à Anatole', pos: () => COMPTOIR, ou: () => [4.15, COMPTOIR[1]], async agir() { if (await say(anatole(), T.rue(save, 'anatole'), { choices: [['Voir le catalogue', true], ['Je me promène', false]] })) await catalogue(); } };
let vendeurM = null; const anatole = () => ({ name: VENDEUR.nom, pitch: VENDEUR.voix, tint: '#8d6bc4', actor: vendeurM });
function auMagasin() { return iris(() => { entrer('magasin', [2.6, 2.7]); me.group.rotation.y = Math.PI; if (!vendeurM) { vendeurM = creer({ nom: VENDEUR.nom, ...VENDEUR.look }); vendeurM.group.scale.setScalar(SC); vendeurM.group.position.set(COMPTOIR[0], 0, COMPTOIR[1]); vendeurM.group.rotation.y = -1.2; maison.scene.add(vendeurM.group); } vendeurM.group.visible = true; toast(MAGASIN.nom); }); }
const modeles = () => save.deco.modeles ||= [], aMoi = a => modeles().includes(a.k + ':' + a.v);
async function proposer(a) {
  const w = anatole(); if (a.k !== 'e' && aMoi(a)) { await say(w, T.rue(save, 'anatole2')); return installer(a); }
  const bonus = CONFORT[a.k] ? ` (pourboires +${CONFORT[a.k]} %)` : ''; if (!await say(w, `${a.nom}${bonus}. ${a.mot}`, { choices: [[`Acheter, ${a.prix} pièces`, true], ['Je réfléchis', false]] })) return say(w, T.rue(save, 'anatoleNon'));
  if (!payer(a.prix)) return; await acquerir(a, w);
}
async function acquerir(a, w = anatole()) { // déjà payé
  if (a.k === 'e') { save.deco.stock[a.v] = (save.deco.stock[a.v] || 0) + 1; toast('Rangé dans ton stock de déco', 'bien'); store(); return say(w, T.rue(save, 'anatoleOui')); }
  modeles().push(a.k + ':' + a.v); const S = maison.piece, it = S?.deco.items.find(i => i.s?.k === a.k && i.s.v === a.v); if (it) { it.niv = 2; S.show(it); } store(); await say(w, T.rue(save, 'anatoleOui')); return installer(a);
}
// Où l'installer ? Un seul bac ; pour un fauteuil ou un miroir, on choisit le poste.
async function installer(a) {
  const l = a.k === 'v' ? room.deco.items.filter(i => i.t === 'bac').map(i => [i, room.deco, 'Au salon']) : [...room.deco.items.filter(i => POSTES.includes(i.t)).map(i => [i, room.deco, `Poste ${i.t.slice(-1)}`]), ...niveaux('salon').filter(k => save.etages[k]).flatMap(k => save.niveaux[k].items.filter(i => i.t === 'vip').map(i => [i, save.niveaux[k], 'Fauteuil privé']))];
  const n = l.length ? await say(anatole(), a.k === 'v' ? 'Je le pose à la place de l\'ancien ?' : 'Je l\'installe sur quel poste ?', { choices: [...l.map(([, , t], i) => [t, i + 1]), ...(l.length > 1 ? [['Partout', -1]] : []), ['Plus tard', 0]] }) : 0; if (!n) return toast('Il t\'attend dans le mode déco : « Personnaliser »');
  for (const [i, D] of n > 0 ? [l[n - 1]] : l) { i.s = { ...i.s, [a.k]: a.v }; if (D === room.deco) room.show(i); } play('bravo'); toast(`${a.nom} : c'est installé !`, 'bien'); store();
}
function catalogue() {
  return new Promise(fini_ => {
    const l = el('ul', 'boutique'), prix = (b, p) => { b.textContent = p; b.append(icon('piece')); b.disabled = save.coins < p; }; let fermer, suite = null; const apres = f => { suite = f; fermer(); };
    const titre = t => l.append(el('h3', '', t)), ligne = (nom, desc, img, regler) => { const li = el('li'), d = el('div'), b = el('button', 'btn petit'); if (img) { const i = el('img', 'vignette'); i.src = img; i.alt = ''; li.append(i); } d.append(el('b', '', nom), el('span', '', desc)); regler(b); li.append(d, b); l.append(li); };
    for (const [k, t, desc] of [['s', 'Fauteuils', `Pourboires +${CONFORT.s} % sur ce poste.`], ['m', 'Miroirs', 'Pour changer de reflet.'], ['v', 'Bacs à shampoing', `Pourboires +${CONFORT.v} % après un shampoing.`], ['e', 'Matériel', 'À poser où tu veux.']]) {
      titre(t); for (const a of ARTICLES.filter(a => a.k === k)) ligne(a.nom, desc, deco.vignette(a.k, a.v), b => { if (k !== 'e' && aMoi(a)) { b.className = 'btn doux petit'; b.textContent = 'Installer'; b.onclick = () => apres(() => installer(a)); } else { prix(b, a.prix); b.onclick = () => { payer(a.prix); apres(() => acquerir(a)); }; } });
      if (k === 's') for (const s of SHOP.filter(s => s.id.startsWith('fauteuil') && !save.owned.includes(s.id))) ligne(s.name, s.desc, deco.thumb(M[s.id.replace('fauteuil', 'poste')]), b => { prix(b, s.price); if ((s.taille || 0) > (save.deco.taille || 0)) b.disabled = true; b.onclick = () => { payer(s.price); livrer(s); apres(() => toast(`${s.name} : il est livré au salon`, 'bien')); }; });
    }
    fermer = modal(`Catalogue : ${save.coins} pièces`, l, async () => { await suite?.(); store(); fini_(); });
  });
}
// Un achat de la boutique, livré au salon.
function livrer(s) { save.owned.push(s.id); const t = { fauteuil2: 'poste2', fauteuil3: 'poste3', cafe: 'cafe' }[s.id]; if (!t) return; if (!room.place(t, { cafe: [room.hx - .6, -1.75], poste2: [1.75, -2.5], poste3: [room.hx - 1.6, -2.5] }[t])) { save.deco.stock[t] = 1; toast('Pas de place ! Il t\'attend dans le mode déco.'); } clients.slice().forEach(c => c.refresh()); equipe.replacer(); }
// ---- Changer d'étage : `k` est un étage, 'rdc' (chez soi) ou 'salon'. À la maison, un escalier ; au salon, un ascenseur.
const cabine = () => { const it = salle().find('ascenseur'); return it && { it, portes: salle().groups.get(it).userData.portes, dedans: salle().world(it, 0, .05), devant: usage(it).ou(), r: it.r * Math.PI / 2 }; };
function arriver(k) { // on apparaît devant l'escalier ou l'ascenseur
  suivreHote = 1; if (k !== 'salon') { entrer(k); const p = maison.P.escalier, c = maison.piece && cabine(); if (c) { me.group.position.set(c.devant[0], 0, c.devant[1]); me.group.rotation.y = c.r; } else if (p) me.group.position.set(p.ou[0], 0, p.ou[1]); return; }
  lever(); goal = target = null; mode = 'salon'; scene.add(me.group); const c = cabine(), [x, z] = c ? c.devant : room.path(.4, 1.6, .4, 1.6).at(-1); me.group.position.set(x, 0, z); me.group.rotation.y = c ? c.r : 0; hud(true); tickets();
}
function annoncer(k) {
  if (k === 'salon') return; toast(ETAGES[k]?.lieu === 'salon' ? nomEtage(save, k) : ETAGES[k]?.nom || (visite ? `Chez ${visite.hote.nom}` : 'Chez moi'));
  if (maison.piece && !visite && maison.piece.deco.items.length < 2) setTimeout(() => toast('Tout est à inventer ici ! Touche « Décorer »', 'bien'), 1500);
}
const prendreEscalier = k => iris(() => { arriver(k); annoncer(k); });
async function choisirEtage() { // l'escalier de la maison
  const ouverts = niveaux('maison').filter(k => save.etages[k]).map(k => [k, ETAGES[k].court, ETAGES[k].rang]), l = [...ouverts.filter(e => e[2] > 0), ['rdc', 'Rez-de-chaussée'], ...ouverts.filter(e => e[2] < 0)].filter(([k]) => k !== maison.niv);
  const k = l.length === 1 ? l[0][0] : await say(moi(), T.pensee(save, 'escalier'), { choices: [...l.map(([k, n]) => [n, k]), ['Rester ici', '']] }); if (k) { play('tap'); await prendreEscalier(k); }
}
// L'ascenseur : la grille s'ouvre, on choisit un bouton, on entre, et on ressort à l'étage.
async function prendreAscenseur() {
  const g = me.group, c = cabine(), marcher = async (a, b, d) => { const r = Math.atan2(b[0] - a[0], b[1] - a[1]); await animer(d, k => { g.position.set(lerp(a[0], b[0], k), 0, lerp(a[1], b[1], k)); g.rotation.y = r; me.walk = k < 1 ? 1 : 0; }); };
  play('tire'); animer(.35, c.portes); const k = await boutons(); if (!k) { play('tire'); return animer(.3, k => c.portes(1 - k)); }
  hud(false); await marcher([g.position.x, g.position.z], c.dedans, .45); const r = g.rotation.y, tour = Math.atan2(Math.sin(c.r - r), Math.cos(c.r - r)); await animer(.25, k => { g.rotation.y = r + tour * k; }); play('tire'); await animer(.3, k => c.portes(1 - k)); play('monte');
  let d; await iris(() => { arriver(k); hud(false); d = cabine(); if (d) { g.position.set(d.dedans[0], 0, d.dedans[1]); g.rotation.y = d.r; } }); play('ding'); annoncer(k); if (!d) return; await animer(.3, d.portes); await marcher(d.dedans, d.devant, .45); play('tire'); animer(.3, k => d.portes(1 - k));
}
// Le tableau de boutons : tous les étages, de haut en bas ; ceux qui manquent peuvent être construits d'ici.
function boutons() {
  return new Promise(fini_ => {
    const ici = mode === 'maison' ? maison.niv : 'salon', l = el('ul', 'boutique etages'); let choix = '', fermer;
    const tracer = () => l.replaceChildren(...[...niveaux('salon').filter(k => ETAGES[k].rang > 0), 'salon', ...niveaux('salon').filter(k => ETAGES[k].rang < 0)].filter(k => k === 'salon' || save.etages[k] || !visite).map(k => {
      const E = ETAGES[k], own = k === 'salon' || save.etages[k], li = el('li', own ? '' : 'secret'), d = el('div'), bloque = !own && E.avant && !save.etages[E.avant], b = el('button', own ? 'btn petit' : 'btn doux petit'); li.append(el('i', 'bouton-etage' + (k === ici ? ' present' : ''), k === 'salon' ? '0' : E.bouton)); d.append(el('b', '', k === 'salon' ? 'Le salon' : own ? nomEtage(save, k) : E.nom)); if (!own) d.append(el('span', '', bloque ? `Après le ${ETAGES[E.avant].nom.toLowerCase()}` : 'À construire')); li.append(d, b);
      if (own) { b.textContent = k === ici ? 'Tu es ici' : 'Y aller'; b.disabled = k === ici; b.onclick = () => { choix = k; fermer(); }; } else { b.textContent = E.prix; b.setAttribute('aria-label', `Construire : ${E.prix} pièces`); b.append(icon('piece')); b.disabled = bloque || save.coins < E.prix; b.onclick = () => { play('piece'); save.coins -= E.prix; ouvrirEtage(k); store(); tracer(); }; } return li;
    })); tracer(); fermer = modal('Quel étage ?', l, () => fini_(choix)); l.querySelector('.btn:not(.doux):not(:disabled)')?.focus({ preventScroll: true });
  });
}
function ouvrirEtage(k) { // déjà payé
  save.etages[k] = 1; save.niveaux[k] ||= nouveau(k); W.setEtages(save.etages); poserAscenseur(); clients.slice().forEach(c => c.refresh()); if (mode === 'salon') equipe.replacer(); play('bravo'); toast(`${ETAGES[k].nom} : c'est vide, et c'est à toi !`, 'bien');
}
function poserAscenseur() { const D = save.deco; if (D.items.some(i => i.t === 'ascenseur') || D.stock.ascenseur) return; if (!room.place('ascenseur', [room.hx - 1.2, -1.2])) { D.stock.ascenseur = 1; toast('Pas de place pour l\'ascenseur ! Il t\'attend dans le mode déco.'); } }
// L'escalier d'une ancienne partie est devenu un ascenseur : il lui faut de la place devant la grille.
function verifierAscenseur() { const it = room.find('ascenseur'); if (!it && niveaux('salon').some(k => save.etages[k])) return poserAscenseur(); if (!it || !room.refuse(it)) return; const r = it.r; for (let k = 1; k < 4; k++) { it.r = (r + k) % 4; if (!room.refuse(it)) { room.pose(it); room.map(); return; } } room.remove(it); poserAscenseur(); }
verifierAscenseur();
function quitter([x, z] = DEVANT) { return iris(() => { suivreHote = 1; lever(); mode = 'salon'; scene.add(me.group); me.group.position.set(x, 0, z + .2); me.group.rotation.y = 0; seuil(); look.set(x, look.y, z - 3.6); camO = 1; hud(true); }); }
lieux.push({ id: 'chezmoi', y: 2.6, icone: () => 'maison', nom: () => 'Entrer chez moi', pos: () => [DEVANT[0], DEVANT[1] - .9], ou: () => DEVANT, agir: () => chezMoi() });
// ---- Les petits bonheurs de l'île
const secoue = new WeakMap(), pres = (o, d) => { const [x, z] = o.pos(), g = me.group.position; return Math.hypot(x - g.x, z - g.z) < d; };
const fruitier = a => { let l = secoue.get(a); if (!l) secoue.set(a, l = { petit: 1, y: 2.4, loin: 4.5, icone: () => 'pomme', nom: () => 'Secouer l\'arbre', pos: () => [a.x, a.z], ou: () => autourDe([a.x, a.z], .85), async agir() {
  const y = I.sol(a.x, a.z), g = me.group.position; me.geste = { k: 'secouer' }; play('tire'); petales(new THREE.Vector3(a.x, y + 1.7, a.z + .4), '#7dc962', scene); await animer(.9); const f = new THREE.Mesh(grain, new THREE.MeshLambertMaterial({ color: '#ff7a4c' })); f.scale.setScalar(3.2); scene.add(f); const p = [a.x + (g.x - a.x) * .5, a.z + .7]; await animer(.55, k => f.position.set(p[0], y + .14 + 1.6 * (1 - k * k), p[1])); play('pop'); await animer(.25, k => { f.position.y = y + .14 + Math.sin(k * Math.PI) * .22; });
  f.removeFromParent(); f.material.dispose(); if (me.geste) me.geste.fin = true; await geste('boire', 1.9, T.pensee(save, 'fruit'), 'pomme', 'pop'); } }); return l; };
lieux.push({ id: 'phare', y: 3, loin: 9, icone: () => 'lunette', nom: () => 'Monter au phare', pos: () => PLACES.phare, ou: () => [PLACES.phare[0], PLACES.phare[1] + 2.4], agir: () => panorama() });
lieux.push({ id: 'etang', petit: 1, y: 1, loin: 5, icone: () => 'goutte', nom: () => 'Faire des ricochets', pos: () => [1.2, -12.7], ou: () => [1.2, -12], async agir() {
  const g = me.group; g.rotation.y = Math.PI; me.geste = { k: 'lancer' }; await animer(.55); const n = 1 + (Math.random() * 6 | 0), c = new THREE.Mesh(grain, new THREE.MeshLambertMaterial({ color: '#8d8794' })); c.scale.set(1.8, .8, 1.8); scene.add(c); let x = g.position.x + .3, z = g.position.z - .4;
  for (let i = 0; i < n; i++) { const l = Math.min(2.1, 3.4 / n), h = .55 - i * .07, z0 = z, y0 = i ? I.MER + .05 : .7; await animer(.3 - i * .02, k => c.position.set(x + (i + k) * .12 * (n % 2 ? 1 : -1), lerp(y0, I.MER + .05, k) + Math.sin(k * Math.PI) * h, z0 - l * k)); z -= l; play(i === n - 1 ? 'plouf' : 'goutte'); petales(new THREE.Vector3(c.position.x, I.MER, z), '#e8fbff', scene); }
  c.removeFromParent(); c.material.dispose(); if (me.geste) me.geste.fin = true; const neuf = n > (save.ricochets || 0); if (neuf) save.ricochets = n; penser(T.pensee(save, n > 3 ? 'ricochetB' : 'ricochet'), 'goutte'); toast(`${n} ricochet${n > 1 ? 's' : ''}${neuf && n > 1 ? ' : ton record !' : ''}`, neuf && n > 1 ? 'bien' : ''); await animer(.6); } });
lieux.push({ id: 'feucamp', petit: 1, y: 1.3, loin: 5, icone: () => 'feu', nom: () => 'Se réchauffer', pos: () => PLACES.clairiere, ou: () => autourDe(PLACES.clairiere, 1.35), agir: () => geste('admirer', 2.2, T.pensee(save, 'foret'), 'feu') });
lieux.push({ id: 'chateau', petit: 1, y: 1.4, loin: 5, icone: () => 'etoile', nom: () => 'Admirer le château de sable', pos: () => [PLACES.crique[0] + 1.8, PLACES.crique[1] - .7], ou: () => autourDe([PLACES.crique[0] + 1.8, PLACES.crique[1] - .7], 1), agir: () => geste('sentir', 1.8, T.pensee(save, 'plage'), 'etoile') });
// En haut du phare, la caméra s'envole et fait le tour de l'île.
let survol = null; async function panorama() {
  const g = me.group, [x, z] = PLACES.phare, y = I.sol(x, z); await iris(() => { g.position.set(x, y + 6.27, z + .85); g.rotation.y = 0; hud(false); document.body.classList.add('cine'); survol = { x, z, y: y + 6, d: 13 }; look.set(x, y + 6.5, z); }); me.geste = { k: 'admirer' }; penser(T.pensee(save, 'phare'), 'lunette'); await animer(1.6);
  const T_ = [[20, -14, 34], [0, -2, 40], [-22, 0, 38], [-14, 12, 36], [14, 12, 36], [x, z + 4, 26]]; let a = [x, z, 13]; for (const b of T_) { await animer(1.7, k => { const e = k * k * (3 - 2 * k); survol.x = lerp(a[0], b[0], e); survol.z = lerp(a[1], b[1], e); survol.d = lerp(a[2], b[2], e); survol.y = lerp(survol.y, 1, k * .1); }); a = b; }
  await iris(() => { survol = null; g.position.set(x, I.sol(x, z + 2.4), z + 2.4); look.set(x, y + 1, z); document.body.classList.remove('cine'); hud(true); }); if (me.geste) me.geste.fin = true;
}
// Le carnet d'exploration : chaque lieu trouvé est noté, et le dernier vaut une récompense.
const TROUVER = { boulangerie: 'La boulangerie', brocante: 'La brocante', mobilier: 'Fauteuils & Cie', maison: 'Ta maison', kiosque: 'Le kiosque', fontaine: 'La place de la fontaine', phare: 'Le phare', clairiere: 'La clairière', source: 'La source', etang: 'L\'étang aux nénuphars', verger: 'Le verger', prairie: 'La prairie', crique: 'La crique', nord: 'La pointe du nord' };
function explorer() {
  if (!dehors || busy || visite || mode !== 'salon') return; const g = me.group.position, L = save.lieux ||= []; for (const k in TROUVER) if (!L.includes(k) && Math.hypot(PLACES[k][0] - g.x, PLACES[k][1] - g.z) < 6.4) {
    L.push(k); const t = Object.keys(TROUVER).length; play('etape'); toast(`${TROUVER[k]} : ${L.length} ${L.length > 1 ? 'lieux' : 'lieu'} sur ${t}`, 'bien'); if (L.length === t) { save.deco.stock.pharo = (save.deco.stock.pharo || 0) + 1; setTimeout(() => { play('bravo'); toast('Toute l\'île explorée ! Un petit phare pour ton salon', 'bien'); }, 2600); } store(); return; }
}
const carte = new Carte({ reserve: () => visite ? null : save.pigments, libre: () => mode === 'salon' && dehors && !busy, lieux: TROUVER, moi: () => me.group.position, connu: k => !!visite || (save.lieux || []).includes(k), titre: () => $('h-salon').textContent, ile: () => `L'île ${de(save.perso?.nom || 'du village')}`.replace('de du', 'du'), clients: () => clients.filter(c => ['attend', 'pret', 'fini'].includes(c.state)).length,
  aller(k) { const p = PLACES[k]; manette.lacher(); target = null; goal = k === 'salon' ? chemin(2.6, 5.6) : chemin(...({ boulangerie: [p[0], p[1] + 5], brocante: [p[0], p[1] + 5], mobilier: DEVANT_M, maison: DEVANT, kiosque: [PANNEAU[0], PANNEAU[1] + 1.2], phare: [p[0], p[1] + 2.6], fontaine: [2.6, 11.6], clairiere: [p[0], p[1] + 1.6], source: [p[0] - 3.4, p[1] + 1], etang: [1.2, -12], ponton: [I.PLAGE + 1.6, QUAI] }[k] || p)); } });
$('b-carte').onclick = () => { if (!busy) { unlock(); play('tap'); carte.ouvrir(); } }; $('b-carte').innerHTML = ICON.carte;
async function dormir() {
  if (!fini) return penser(T.pensee(save, 'jour'), 'soleil'); if (!await say(moi(), 'Je tombe de sommeil. Une bonne nuit, et demain, on recommence !', { choices: [['Dormir', true], ['Pas encore', false]] })) return;
  const g = me.group, p = maison.plan().lit; forme().lit = save.maison.lit; hud(false); document.body.classList.add('cine'); goal = target = null;
  // La caméra s'approche, on s'étire, on bâille, puis on saute au lit en se retournant.
  maison.cine = { x: p.x + .5, y: .75, z: p.z + .3, d: .5 }; g.rotation.y = .3; me.geste = { k: 'etirer' }; play('baille'); await animer(1.5); if (me.geste) me.geste.fin = true; const S = k => g.scale.set(SC * (1 + k * .5), SC * (1 - k), SC * (1 + k * .5)); g.rotation.y = Math.atan2(p.x - g.position.x, p.z + .4 - g.position.z);
  await animer(.22, k => S(Math.sin(k * Math.PI) * .2)); play('bond'); const d = g.position.clone(), r = g.rotation.y, tour = demiTour(r, 0), b = [p.x, .6, p.z + .45]; maison.cine = { x: p.x, y: .85, z: p.z + .2, d: .42 }; await animer(.62, k => bondir(me, d, b, r, tour, k)); g.rotation.y = 0; play('pop');
  await animer(.6, k => { S(Math.sin(k * Math.PI * 3) * .14 * (1 - k)); g.position.y = b[1] + Math.abs(Math.sin(k * Math.PI * 2)) * .16 * (1 - k); }); S(0); await animer(.5);
  await animer(.9, k => { const e = k * k * (3 - 2 * k); g.rotation.x = -Math.PI / 2 * e; g.position.set(p.x, lerp(b[1], .74, e) + Math.sin(e * Math.PI) * .1, lerp(b[2], p.z + .55, e)); if (k > .35) me.pose = 'debout'; });
  me.dort = true; play('dodo'); penser('Zzz…', 'lune'); maison.cine = { x: p.x + .2, y: 1.15, z: p.z, d: .7 }; const zz = zzz(p); await animer(3.4);
  await iris(() => { zz(); maison.cine = null; document.body.classList.remove('cine'); me.dort = false; bulle.hidden = true; g.rotation.set(0, 0, 0); mode = 'salon'; scene.add(g); g.position.set(0, 0, 1.6); busy = false; tod = 0; startDay(); }); toast(`Bien reposé : pourboires +${5 * save.maison.lit} %`, 'bien');
  me.geste = { k: 'etirer' }; setTimeout(() => { if (me.geste?.k === 'etirer') me.geste.fin = true; }, 1300);
}
// Des petits « z » montent au-dessus de l'oreiller.
function zzz(p) {
  const c = el('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#fff7ea'; x.strokeStyle = '#7d8fe0'; x.lineWidth = 7; x.lineJoin = 'round'; x.font = '800 58px "Baloo 2", Nunito, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeText('z', 32, 32); x.fillText('z', 32, 32); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace;
  const l = [0, 1, 2].map(i => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: m, transparent: true, opacity: 0, depthTest: false })); maison.scene.add(o); return o; }); let vivant = true, t0 = performance.now(); const f = () => { if (!vivant) return; const t = (performance.now() - t0) / 1000; l.forEach((o, i) => { const k = (t * .42 + i / 3) % 1; o.position.set(p.x + .3 + k * .45 + Math.sin(k * 7) * .08, 1.05 + k * 1.1, p.z - .5); o.scale.setScalar(.14 + k * .22); o.material.opacity = Math.sin(k * Math.PI); }); requestAnimationFrame(f); }; f();
  return () => { vivant = false; l.forEach(o => { o.removeFromParent(); o.material.dispose(); }); m.dispose(); };
}
function recueillir() {
  const p = maison.plan().fauteuil, d = maison.meubles.fauteuil.rotation.y; forme().feu = save.maison.feu; let n = 0;
  return asseoir([p.x + Math.sin(d) * .08, .13, p.z + Math.cos(d) * .08], d, p.ou, () => { const a = save.album[Math.random() * Math.min(5, save.album.length) | 0]; penser(n++ % 3 === 1 && a ? T.pensee(save, 'souvenir', { nom: a.nom }) : T.pensee(save, 'calme'), n % 2 ? 'feu' : 'coeur'); }, 'feu');
}
const dedans = [
  { k: 'sortie', y: .55, icone: () => 'porte', nom: () => 'Sortir', pos: () => [0, 3.05], ou: () => [0, 2.6], agir: () => quitter() },
  { k: 'lit', y: 1.5, icone: () => 'lit', nom: () => 'Dormir', agir: dormir }, { k: 'fauteuil', y: 1.5, icone: () => 'feu', nom: () => 'Se recueillir au coin du feu', agir: () => recueillir() },
  { k: 'cuisine', y: 1.75, icone: () => 'tasse', nom: () => 'Préparer un bon repas', async agir() { await geste('cuire', 1.8, '', '', 'tire'); await geste('boire', 2.2, T.pensee(save, 'soupe'), 'tasse', 'goutte'); if (!forme().repas) toast(`Pourboires +${4 * save.maison.cuisine} %`, 'bien'); forme().repas = save.maison.cuisine; } },
  { k: 'escalier', y: 2.3, icone: () => 'escalier', nom: () => 'Prendre l\'escalier', agir: () => choisirEtage() },
  // L'atelier d'artiste
  { k: 'piano', y: 1.8, icone: () => 'note', nom: () => 'Jouer du piano', agir: () => pianoter() },
  { k: 'chevalet', y: 2, icone: () => 'pinceau', nom: () => 'Peindre une toile', async agir() {
    if (forme().toile) return penser(T.pensee(save, 'toile2'), 'pinceau'); await geste('cuire', 3, T.pensee(save, 'toile'), 'pinceau', 'bulle'); const L = save.toiles ||= [], n = TOILES.findIndex((_, i) => !L.includes(i)), k = n < 0 ? Math.random() * TOILES.length | 0 : n; save.toiles = [...L.filter(i => i !== k), k]; forme().toile = 1; play('etape'); toast(`« ${TOILES[k][0]} » : ${save.toiles.length} toile${save.toiles.length > 1 ? 's' : ''} sur ${TOILES.length}`, 'bien'); } },
  { k: 'coiffeuse', y: 1.9, icone: () => 'perso', nom: () => 'Changer de tête', async agir() { busy = false; await openPerso(false); } }, { k: 'portant', y: 1.9, icone: () => 'etoile', nom: () => 'Regarder mes tenues', agir: () => geste('admirer', 2, T.pensee(save, 'portant'), 'etoile') },
  // La terrasse aux étoiles
  { k: 'telescope', y: 2, icone: () => 'lunette', nom: () => 'Regarder dans le télescope', async agir() {
    const L = save.ciel ||= [], n = CIEL.findIndex((_, i) => !L.includes(i)); await geste('sentir', 1.8, '', ''); if (tod < .72) return penser(T.pensee(save, 'lunette'), 'lunette'); if (forme().ciel && n >= 0) return penser(T.pensee(save, 'ciel2'), 'lune');
    const k = n < 0 ? Math.random() * CIEL.length | 0 : n; if (n >= 0) { L.push(k); forme().ciel = 1; } play('bravo'); const d = el('div', 'carte-ciel'); d.innerHTML = dessinCiel(k); d.append(el('p', '', CIEL[k][1]), el('small', '', `${L.length} constellation${L.length > 1 ? 's' : ''} sur ${CIEL.length}`)); await new Promise(r => modal(CIEL[k][0], d, r)); } },
  { k: 'hamac', y: 1.6, icone: () => 'assis', nom: () => 'S\'allonger dans le hamac', async agir() { const p = maison.P.hamac; await asseoir([p.x, .16, p.z + .05], 0, p.ou, 'hamac'); } }, { k: 'bac1', y: 1.5, icone: () => 'fleur', nom: () => 'Sentir la lavande', agir: () => sentir() },
  { k: 'mystere', y: 2.2, icone: () => save.graine?.n >= 4 ? 'fleur' : 'arrosoir', nom: () => save.graine?.n >= 4 ? 'Cueillir la fleur mystère' : 'Arroser la graine mystère', async agir() {
    const g = save.graine ||= { n: 0 }; if (g.n >= 4) { await geste('cueillir', 1.2, '', '', 'tire'); g.n = 0; g.j = save.day; save.deco.stock.bouquet = (save.deco.stock.bouquet || 0) + 1; play('bravo'); return toast('Un seau de fleurs pour ton salon !', 'bien'); }
    if (g.j === save.day) return penser(T.pensee(save, 'graine2'), 'arrosoir'); await geste('cuire', 1.8, T.pensee(save, 'graine'), 'arrosoir', 'goutte'); g.n++; g.j = save.day; play('pop'); } },
  // La cave
  { k: 'etabli', y: 2.2, icone: () => 'marteau', nom: () => 'Bricoler', async agir() {
    if (forme().bricole) return penser(T.pensee(save, 'bricole2'), 'marteau'); await geste('piocher', 1.5, T.pensee(save, 'bricole'), 'marteau', 'marteau'); forme().bricole = 1; save.bricole = (save.bricole || 0) + 1; if (save.bricole < 3) return toast(`Ton meuble avance : ${save.bricole} sur 3`);
    save.bricole = 0; const l = Object.values(M).filter(m => m.price && m.price <= 60), m = l[Math.random() * l.length | 0]; save.deco.stock[m.id] = (save.deco.stock[m.id] || 0) + 1; play('bravo'); toast(`Fait maison : ${m.name.toLowerCase()} pour le salon !`, 'bien'); } },
  { k: 'tonneau', y: 2.1, icone: () => 'tasse', nom: () => 'Goûter le sirop', agir: () => geste('boire', 2.2, T.pensee(save, 'sirop'), 'tasse', 'goutte') }, { k: 'piste', y: .9, icone: () => 'note', nom: () => 'Danser sur la piste', agir: () => geste('danser', 3.6, T.pensee(save, 'piste'), 'note', 'musique') },
  { k: 'coffre', y: 1.4, icone: () => 'coffre', nom: () => 'Ouvrir le coffre', async agir() { await geste('cueillir', 1, '', '', 'tire'); if (forme().coffre) return penser(T.pensee(save, 'coffre2'), 'coffre'); const n = 2 + (Math.random() * 4 | 0); forme().coffre = 1; save.coins += n; play('piece'); penser(T.pensee(save, 'coffre'), 'coffre'); toast(`+${n} pièces`, 'bien'); } },
  // La grotte
  { k: 'source', y: 1.4, icone: () => 'bain', nom: () => 'Entrer dans l\'eau chaude', async agir() { const p = maison.P.source; if (maison.niv === 'grotte' && (forme().bain || 0) < 3) { forme().bain = 3; toast('Bien détendu : clients plus patients', 'bien'); } play('plouf'); await asseoir([p.x, 0, p.z + .15], 0, p.ou, 'source'); } },
  { k: 'cristaux', y: 1.9, icone: () => 'cristal', nom: () => 'Cueillir un cristal', async agir() {
    if (forme().cristal) return penser(T.pensee(save, 'cristal2'), 'cristal'); await geste('piocher', 1.6, T.pensee(save, 'cristal'), 'cristal', 'pioche'); forme().cristal = 1; save.cristaux = (save.cristaux || 0) + 1; if (save.cristaux < 4) return toast(`Cristaux : ${save.cristaux} sur 4`); save.cristaux = 0; save.deco.stock.cristal = (save.deco.stock.cristal || 0) + 1; play('bravo'); toast('Une lampe de cristal pour ton salon !', 'bien'); } },
  { k: 'lac', y: 1.3, icone: () => 'poisson', nom: () => 'Pêcher', async agir() {
    await geste('pecher', 2.6, T.pensee(save, 'peche'), 'poisson', 'plouf'); let r = Math.random() * PECHE.reduce((t, p) => t + p[2], 0); const [nom] = PECHE.find(p => (r -= p[2]) < 0) || PECHE[0], P = save.peche ||= {}, neuf = !P[nom]; P[nom] = (P[nom] || 0) + 1; play(neuf ? 'bravo' : 'plouf'); toast(neuf ? `Nouvelle prise : ${nom} ! ${Object.keys(P).length} sur ${PECHE.length}` : `${nom}. Hop, on le remet à l'eau.`, neuf ? 'bien' : ''); } },
  { k: 'biblio', y: 2, icone: () => 'livre', nom: () => 'Lire un livre', agir: () => geste('lire', 2.4, T.pensee(save, 'lecture'), 'livre') }, { k: 'vase', y: 1.7, icone: () => 'fleur', nom: () => 'Sentir tes fleurs', agir: sentir },
  { k: 'bain', y: 1.6, icone: () => 'bain', nom: () => 'Prendre un bain', async agir() { const p = maison.plan().bain; forme().bain = save.maison.bain; await asseoir([p.x, p.n > 1 ? .3 : .16, p.z - .4], 0, p.ou, 'bain'); play('bulle'); } },
].map(l => ({ petit: 1, pos: () => { const p = maison.P[l.k]; return [p.x, p.z]; }, ou: () => maison.P[l.k].ou, ...l }));
const quand = () => fini ? 'demain' : 'aujourd\'hui';
// ---- Le salon privé : une réservation par jour, avec tous ses soins et un tarif d'exception.
let vip = null;
function accueillirVip() {
  if (visite) { if (vip) vip.actor.group.visible = false; return; }
  if (vip && (vip.jour !== save.day || fini)) { vip.actor.dispose(); vip = null; } if (vip) vip.actor.group.visible = !!maison.piece?.find('vip'); if (vip || !maison.piece?.find('vip') || fini || balade().vip) return;
  const pris = [...clients.map(c => c.c.id), ...queue.map(o => o.client.id)], l = CLIENTS.filter(c => !pris.includes(c.id)), o = commande((l.length ? l : CLIENTS)[Math.random() * (l.length || CLIENTS.length) | 0]); o.services = o.services.filter(k => k !== 'shampoing'); if (!o.services.includes('coupe')) o.services.unshift('coupe');
  const actor = new Character(o.client), h = actor.hair; h.setTarget(CUTS[o.cut]); h.grow(); preparerBarbe(actor, o); actor.group.scale.setScalar(SC); maison.scene.add(actor.group); vip = { vip: 1, jour: save.day, o, c: o.client, actor, who: { name: o.client.name, pitch: o.client.pitch, tint: o.client.top, actor }, step: 0, scores: [], tarifs: [], wait: 0 }; asseoirVip();
}
function asseoirVip() { const S = maison.piece; if (!S?.find('vip')) return; const s = S.seat('vip'), g = vip.actor.group; g.position.set(...s.p); g.rotation.y = s.rot; vip.actor.pose = 'assis'; }
async function coifferVip() {
  const v = vip; if (!v) return penser(T.pensee(save, 'personne'), 'ciseaux'); if (!v.dit) { v.dit = T.demande(save, v.o); await say(v.who, T.bonjour(save, v.c)); }
  await say(v.who, v.dit); if (!await say(moi(), T.reponse(save, v.o), { choices: T.choix(save) })) return; if (!await teindre(v)) return; bulle.hidden = true; hud(false); const n = v.o.services.length;
  while (v.step < n) { const k = v.o.services[v.step]; let soin; await iris(() => { atelier.leave(); mode = 'atelier'; decorAtelier(); v.before ||= portrait(v); soin = atelier.service(v.actor, v.o, k, { golden: save.owned.includes('or'), stock: save.pigments, niv: 3, suite: v.step < n - 1 }); }); v.scores.push(await soin); v.tarifs.push(tarif(k, 1) * 1.3); v.step++; if (v.step < n) toast(`On enchaîne : ${SERVICES[v.o.services[v.step]].name}`); }
  await finish(v, note => { mode = 'maison'; hud(true); const m = me.group.position, S = maison.piece, g = v.actor.group, [x, z] = [[.9, 0], [-.9, 0], [0, .9], [.7, .7], [-.7, .7]].map(([a, b]) => [m.x + a, m.z + b]).find(([x, z]) => maison.libre(x, z)) || S.path(m.x, m.z, m.x, m.z + 1).at(-1); g.position.set(x, 0, z); g.rotation.y = Math.atan2(m.x - x, m.z - z) * .6; v.actor.pose = 'debout'; v.actor.setMood(note >= 3 ? 'joie' : 'triste'); me.group.rotation.y = Math.atan2(x - m.x, z - m.z) * .6; });
  balade().vip = 1; total++; await regler(v); await iris(() => { v.actor.dispose(); vip = null; }); hud(true);
}
// ---- Le laboratoire
function melanger() {
  if (balade().potion) { const p = POTIONS[balade().potion]; return penser(`« ${p[0]} » est déjà prêt. Une lotion par jour !`, 'fiole'); }
  return new Promise(fini_ => {
    const choix = [], d = el('div', 'labo'), rang = el('div', 'ingredients'), mot = el('p', '', 'Choisis deux ingrédients.'), ok = el('button', 'btn', 'Mélanger, 6 pièces'); ok.disabled = true; let fait = null;
    INGREDIENTS.forEach(([k, nom, c]) => { const b = el('button', 'pigment-l'); b.style.setProperty('--c', c); b.append(el('i'), el('span', '', nom)); b.setAttribute('aria-pressed', false); b.onclick = () => { const i = choix.indexOf(k); if (i >= 0) choix.splice(i, 1); else { if (choix.length > 1) choix.shift(); choix.push(k); } play('goutte'); [...rang.children].forEach((x, n) => x.setAttribute('aria-pressed', choix.includes(INGREDIENTS[n][0]))); const r = choix.length === 2 && melange(...choix), su = r && (save.potions || []).includes(r); mot.textContent = !r ? 'Choisis deux ingrédients.' : su ? `« ${POTIONS[r][0]} ». ${EFFETS[POTIONS[r][2]](POTIONS[r][3])}`.replace('aujourd\'hui', quand()) : 'Un mélange jamais essayé…'; ok.disabled = !r || save.coins < 6; }; rang.append(b); });
    d.append(rang, mot, ok); const fermer = modal('Le laboratoire', d, async () => {
      if (fait) { await geste('cuire', 1.8, '', '', 'bulle'); const p = POTIONS[fait], neuf = !(save.potions ||= []).includes(fait); if (neuf) save.potions.push(fait); play(p[2] ? 'bravo' : 'bof'); penser(p[1], 'fiole'); toast(`« ${p[0]} » : ${EFFETS[p[2]](p[3])}`.replace('aujourd\'hui', quand()), p[2] ? 'bien' : ''); } fini_(); });
    ok.onclick = () => { fait = melange(...choix); save.coins -= 6; balade().potion = fait; store(); fermer(); };
  });
}
function carnet() {
  const L = save.potions || [], l = el('ul', 'boutique'), nom = k => INGREDIENTS.find(i => i[0] === k)[1]; for (const [k, p] of Object.entries(POTIONS)) { const su = L.includes(k), li = el('li', su ? '' : 'secret'), d = el('div'); d.append(el('b', '', su ? p[0] : 'Recette inconnue'), el('span', '', su ? `${k.split('+').map(nom).join(' et ')}. ${EFFETS[p[2]](p[3]).replace(' aujourd\'hui', '')}` : 'À découvrir au laboratoire.')); li.append(icon(su ? 'fiole' : 'aide'), d); l.append(li); }
  return new Promise(r => modal(`Carnet de recettes : ${L.length} sur ${Object.keys(POTIONS).length}`, l, r));
}
function travaux() {
  const m = save.maison, nomme = () => `${maison.E?.nom || 'Ma maison'} : ${save.coins} pièces`, list = el('ul', 'boutique'), fin = () => { store(); hud(true); lever(); maison.batir(); const g = me.group.position, q = maison.pres(g.x, g.z); g.set(q[0], 0, q[1]); $('modale-titre').textContent = nomme(); draw(); };
  function draw() {
    const out = [], titre = t => { out.push(el('h3', '', t)); };
    titre('Étages et sous-sols'); for (const k of ['atelier', 'observatoire', 'cave', 'grotte']) { const e = ETAGES[k], own = save.etages[k], bloque = e.avant && !save.etages[e.avant], li = el('li'), d = el('div'), b = el('button', own ? 'btn doux petit' : 'btn petit', own ? 'Ouvert' : String(e.prix)); d.append(el('b', '', e.nom), el('span', '', bloque ? `${e.desc} Il faut d'abord « ${ETAGES[e.avant].court} ».` : e.desc)); if (!own) b.append(icon('piece')); b.disabled = own || bloque || save.coins < e.prix; b.onclick = () => { save.coins -= e.prix; save.etages[k] = 1; village.maison(m.n, save.etages); play('bravo'); toast(`${e.nom} : c'est ouvert ! Prends l'escalier.`, 'bien'); fin(); }; li.append(d, b); out.push(li); }
    if (!maison.E) titre('La maison');
    for (const t of maison.E ? [] : TRAVAUX) { const v = m[t.k], prix = t.prix[v - t.de], li = el('li'), d = el('div'), h = el('b', '', prix ? t.nom[v + 1] : t.nom[v]), s = el('span', 'niveaux', '★★★'.slice(0, v) + '☆☆☆'.slice(v)), b = el('button', prix ? 'btn petit' : 'btn doux petit', prix ? String(prix) : 'Maximum'); s.setAttribute('aria-label', `niveau ${v} sur 3`); h.append(s); d.append(h, el('span', '', t.effet)); if (prix) b.append(icon('piece')); b.disabled = !prix || save.coins < prix; b.onclick = () => { save.coins -= prix; m[t.k]++; if (t.k === 'n') village.maison(m.n, save.etages); play('bravo'); fin(); }; li.append(d, b); out.push(li); }
    for (const [k, nom, L] of [['mur', 'Papier peint', MURS], ['sol', 'Sol', SOLS]].slice(maison.E?.dehors ? 1 : 0)) { titre(nom); const r = el('li', 'motifs'); L.forEach(p => { const own = !p.price || save.deco.acquis.includes(p.id), b = el('button', 'carte'), c = tile(p), e = el('span', 'prix', own ? 'À toi' : String(p.price)); c.className = 'motif'; if (!own) e.append(icon('piece')); b.append(c, el('span', 'nom', p.name), e); b.setAttribute('aria-pressed', maison.look0[k] === p.id); b.disabled = !own && save.coins < p.price; b.onclick = () => { if (!own) { save.coins -= p.price; save.deco.acquis.push(p.id); play('piece'); } else play('pop'); maison.peindre(k, p.id); const x = r.scrollLeft; fin(); const n = [...list.querySelectorAll('.motifs')].at(k === 'mur' ? 0 : -1); if (n) n.scrollLeft = x; }; r.append(b); }); out.push(r); }
    list.replaceChildren(...out);
  }
  draw(); modal(nomme(), list, () => hud(true));
}
$('b-maison').onclick = () => { if (busy || mode !== 'maison') return; unlock(); play('tap'); maison.niv === 'magasin' ? parCatalogue() : maison.piece ? openDeco() : travaux(); };
async function parCatalogue() { busy = true; try { await catalogue(); } finally { busy = false; hud(true); } } $('b-maison').prepend(icon('rouleau'));

// ---- Les îles des amis : un code à envoyer, un bateau pour y aller, et l'ami qui fait visiter.
let suivreHote = 0, attendu = null; // `attendu` : l'île du lien avec lequel on a ouvert le jeu
const nommerIle = () => village.quai.nommer(`L'île ${de(save.perso?.nom || 'du village')}`.replace('de du', 'du'));
function changer(a) { // remplace toute la partie affichée par une autre, sans rien écrire
  for (const k of Object.keys(save)) delete save[k]; Object.assign(save, a); save.equipe ||= {}; save.etages ||= {}; save.maison ||= MAISON0(); accorder(save);
  maison.niv = 'rdc'; equipe.vider(); village.maison(save.maison.n, save.etages); W.setEtages(save.etages); room.deco = save.deco; room.rebuild(); verifierAscenseur(); equipe.accorder(); village.terrain(save.ile); W.setSize(room.hx); room.style(); nommerIle();
}
const quaiX = I.PLAGE - 4.4, bord = [quaiX, QUAI];
// La traversée : on s'assoit dans le bateau, et le ponton s'éloigne (ou se rapproche).
async function voguer(k0, k1) {
  const q = village.quai, g = me.group; lever(); me.pose = 'assis'; me.walk = 0; g.rotation.y = k0 < k1 ? -Math.PI / 2 : Math.PI / 2; if (k0 < k1) play('plouf');
  await animer(2.2, k => { const e = k * k * (3 - 2 * k), x = q.x - 7 * lerp(k0, k1, e); q.g.position.x = x; g.position.set(x + .3, .42 + q.g.position.y, QUAI); }); if (k1 === 0) { me.pose = 'debout'; g.position.set(quaiX, 0, QUAI); }
}
function deposer() { mode = 'salon'; scene.add(me.group); me.group.rotation.set(0, 0, 0); dehors = false; village.ouvrir(false); village.quai.g.position.x = village.quai.x - 7; me.group.position.set(village.quai.x - 6.7, .4, QUAI); seuil(); look.set(I.PLAGE - 3.6, look.y, 3.4); camO = 1; hud(false); }
async function embarquer(data, code) {
  busy = true; goal = target = null; const jeu = mode === 'salon'; if (jeu && dehors) await voguer(0, 1);
  await iris(() => {
    $('titre').hidden = true; attendu = null; lever(); const a = { ...save }, v = { a, code, jeu, clients, queue, total, results, rue: jeu ? village.ranger() : null, tod, fini }; clients.forEach(c => { c.mark.hidden = true; c.actor.group.visible = false; });
    visite = v; clients = []; queue = []; results = []; total = 0; changer(data); save.courir = a.courir; village.jour(save.day, []); v.hote = new Hote(data.perso, { SC, face, trajet, sol: (x, z) => mode === 'salon' && !dansSalon(x, z) ? I.sol(x, z) : 0 }); tickets(); deposer(); v.hote.placer(scene, I.PLAGE + 1.1, QUAI, -Math.PI / 2); W.setTime(tod, 0, me.group.position);
  });
  visite.a.vuBateau = 1; const L = visite.a.amis ||= [], h = visite.hote; let ami = L.find(x => x.id === data.ile); const neuf = !ami; if (neuf) L.unshift(ami = { id: data.ile }); Object.assign(ami, { nom: h.nom, salon: data.deco.nom, code }); L.length = Math.min(L.length, 16);
  await voguer(1, 0); const g = me.group.position; me.group.rotation.y = Math.PI / 2; me.walk = 1; await animer(.8, k => { g.x = lerp(quaiX, I.PLAGE - .5, k); }); me.walk = 0;
  play('bravo'); await say(h.who, T.hote(save, 'accueil')); if (ami.jour !== visite.a.day) { ami.jour = visite.a.day; await offrir(neuf, data); } garder(); busy = false; hud(true); toast(`Bienvenue sur l'île ${de(h.nom)}`, 'bien');
}
// Un petit cadeau : un objet la première fois, puis une fleur par jour de visite.
async function offrir(neuf, data) {
  const h = visite.hote, a = visite.a; await say(h.who, T.hote(save, neuf ? 'cadeau' : 'fleur')); if (!neuf) { visite.fleur = 1; play('pop'); return; }
  const l = Object.values(M).filter(m => m.price && m.price <= 35), m = l[[...data.ile].reduce((s, c) => s * 7 + c.charCodeAt(0), 0) % l.length]; a.deco.stock[m.id] = (a.deco.stock[m.id] || 0) + 1; play('bravo'); toast(`Cadeau : ${m.name.toLowerCase()}, dans ton stock de déco`, 'bien');
}
const garder = () => { const a = visite.a; try { localStorage.setItem(KEY, JSON.stringify(a)); } catch {} };
async function rentrer() {
  if (busy || !visite || dialogOpen()) return; busy = true; goal = target = null; hud(false); manette.lacher(); const v = visite; if (v.hote.actor.group.parent === me.group.parent) await say(v.hote.who, T.hote(save, 'adieu')); if (mode === 'salon' && me.group.position.x < I.PLAGE) await voguer(0, 1);
  await iris(() => {
    lever(); const courir = save.courir; v.hote.partir(); visite = null; village.passants.slice().forEach(p => village.retirer(p)); changer(v.a); save.courir = courir; tod = v.tod; fini = v.fini;
    if (v.jeu) { clients = v.clients; queue = v.queue; total = v.total; results = v.results; clients.forEach(c => { c.actor.group.visible = true; }); village.rendre(v.rue); } else village.jour(save.day, []); store(); tickets(); deposer();
  });
  await voguer(1, 0); if (v.fleur) { save.fleurs = (save.fleurs || 0) + 1; bouquet(PIGMENTS[save.day % 5].id); } busy = false; hud(true);
  if (!v.jeu) await iris(() => (save.deco.nom === 'Le Studio' && save.day === 1 ? nommer(startDay) : startDay()));
}
// Une photo côte à côte, collée dans notre album.
async function photographier() {
  const h = visite.hote, p = me.group, q = h.actor.group, S = p.parent, a = visite.a; await say(h.who, T.hote(save, 'photo')); const s = q.position.x < p.position.x ? -1 : 1, x0 = q.position.clone(); q.position.set(p.position.x + s * .85, 0, p.position.z); p.rotation.y = q.rotation.y = 0; me.setMood('joie'); h.actor.setMood('joie'); me.update(0); h.actor.update(0);
  bulle.hidden = true; const c = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, .1, 120), k = Math.min(1, innerWidth / innerHeight), x = p.position.x + s * .42, z = p.position.z; c.position.set(x, 1.15, z + 3.9 / k); c.lookAt(x, .82, z); renderer.render(S, c);
  const t = el('canvas'), n = Math.min(canvas.width, canvas.height); t.width = t.height = 320; t.getContext('2d').drawImage(canvas, (canvas.width - n) / 2, (canvas.height - n) / 2, n, n, 0, 0, 320, 320); const img = t.toDataURL('image/jpeg', .82);
  play('flash'); a.album.unshift({ nom: h.nom, coupe: `Visite à « ${save.deco.nom} »`, n: 0, jour: a.day, img }); a.album.length = Math.min(24, a.album.length); garder();
  const d = el('div', 'souvenir'), i = el('img'); i.src = img; i.alt = `Toi et ${h.nom}`; d.append(i, el('p', '', 'Collée dans ton album.')); await new Promise(r => modal(`Avec ${h.nom}`, d, r)); if (!passe2(q.position)) q.position.copy(x0); me.setMood('normal'); h.actor.setMood('normal');
}
const passe2 = p => mode === 'maison' ? maison.libre(p.x, p.z) : passage(p.x, p.z);
const lieuHote = { y: 1.95, icone: () => 'parler', nom: () => `Parler à ${visite.hote.nom}`, pos: () => { const p = visite.hote.actor.group.position; return [p.x, p.z]; }, ou: () => { const p = visite.hote.actor.group.position, g = me.group.position, d = Math.hypot(p.x - g.x, p.z - g.z) || 1, k = Math.min(1, 1.1 / d), q = { x: p.x + (g.x - p.x) * k, z: p.z + (g.z - p.z) * k }; return d < 1.8 ? [g.x, g.z] : passe2(q) ? [q.x, q.z] : [p.x, p.z]; }, async agir() {
  const h = visite.hote, ou = mode === 'maison' ? maison.niv === 'rdc' ? 'maison' : 'etage' : dehors ? 'rue' : 'salon'; let k = 1; while (k === 1) { await say(h.who, T.hote(save, ou, { salon: save.deco.nom, jour: save.day })); k = await say(moi(), 'Alors…', { choices: [['Raconte encore', 1], ['Une photo ensemble !', 2], ['À tout à l\'heure', 0]] }); } if (k === 2) await photographier();
} };
// Chez un ami, on profite, mais on ne récolte rien : ces gestes-là remplacent ceux de la maison.
const admirer = () => geste('sentir', 1.5, T.pensee(save, 'visite', { hote: visite.hote.nom }), 'coeur'), gouter = () => geste('boire', 2.2, T.pensee(save, 'gouter'), 'tasse', 'goutte'), parler = (k, cle) => say(marchand(k), T.rue(save, cle, { hote: visite.hote.nom }));
const INVITE = {
  chezmoi: [() => `Entrer chez ${visite.hote.nom}`], sentirF: ['Sentir les fleurs', () => sentir()], colette: [null, () => parler('colette', 'coletteV')], basile: [null, () => parler('basile', 'basileV')], fontaine: ['Regarder la fontaine', admirer], mobilier: ['Regarder la vitrine', admirer], kiosque: ['Lire le panneau', admirer],
  cuisine: ['Goûter un petit plat', gouter], samovar: ['Prendre un thé', gouter], vase: ['Sentir les fleurs', () => sentir()], lavande: ['Sentir la lavande', () => sentir()], telescope: ['Regarder dans le télescope', () => geste('sentir', 2, T.pensee(save, 'visite', { hote: visite.hote.nom }), 'lunette')], lac: ['Pêcher', () => geste('pecher', 2.6, T.pensee(save, 'peche'), 'poisson', 'plouf')],
  source: [null, async () => { const p = maison.P.source; play('plouf'); await asseoir([p.x, 0, p.z + .15], 0, p.ou, 'source'); }], ...Object.fromEntries(['lit', 'bain', 'chevalet', 'coiffeuse', 'mystere', 'etabli', 'coffre', 'cristaux', 'ruche', 'paillasse', 'grimoire', 'vip'].map(k => [k, ['Regarder', admirer]])),
};
const invites = new WeakMap();
function adapter(l, cle = l.id || l.k) { // le même lieu, vu par un visiteur
  if (!visite) return l; const r = INVITE[cle]; if (!r) return l; let o = invites.get(l); if (!o) { const [nom, agir] = r; invites.set(l, o = { ...l, mark: null, ...(nom ? { nom: typeof nom === 'function' ? nom : () => nom } : {}), ...(agir ? { agir } : {}), ...(agir === admirer ? { icone: () => 'aide' } : {}) }); } return o;
}
const touriste = p => p.visiteur ||= { ...passant(p), mark: null, async agir() { await say({ name: p.c.name, pitch: p.c.pitch, tint: p.c.top, actor: p.actor }, T.rue(save, 'touriste', { hote: visite.hote.nom })); } };
// L'embarcadère : mon code d'un côté, les îles des amis de l'autre.
const ouvrirCode = async t => { const l = extraire(t); if (!l.length) throw Error('absent'); let c, data; for (c of l) if (data = await relire(c).catch(() => null)) break; if (!data) throw Error('abime'); if (data.ile === (visite?.a || save).ile) throw Error('moi'); return { data, code: c }; };
async function embarcadere(depuis) {
  if (visite) return; const code = await ecrire(save); store(); const url = lien(code), d = el('div', 'quai'), carte = (t, ...l) => { const s = el('section'); s.append(el('h3', '', t), ...l); d.append(s); }, rang = (...l) => { const r = el('div', 'rang'); r.append(...l); return r; }, bouton = (t, f, doux) => { const b = el('button', doux ? 'btn doux petit' : 'btn petit', t); b.type = 'button'; b.onclick = f; return b; };
  return new Promise(fin => {
    let choix = null; const mot = el('p', 'mot'), champ = el('input'), aller = el('button', 'btn petit', 'Y aller'), f = el('form', 'champ'); mot.setAttribute('role', 'status'); champ.placeholder = 'Colle le code ou le lien ici'; champ.setAttribute('aria-label', 'Code de l\'île d\'un ami'); champ.autocomplete = 'off'; champ.spellcheck = false; champ.autocapitalize = 'off'; f.append(champ, aller);
    const tenter = async t => { try { choix = await ouvrirCode(t); fermer(); } catch (e) { play('bof'); mot.textContent = e.message === 'moi' ? 'C\'est ta propre île ! Ce code est pour tes amis.' : e.message === 'absent' ? 'Il n\'y a pas de code là-dedans. Demande à ton ami de te le renvoyer.' : 'Ce code est abîmé ou incomplet. Demande à ton ami de te le renvoyer en entier.'; } };
    f.onsubmit = e => { e.preventDefault(); champ.blur(); tenter(champ.value); };
    const copier = async (t, b) => { let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch { const x = el('textarea'); x.value = t; x.style.cssText = 'position:fixed;left:0;top:0;opacity:0;font-size:16px'; d.append(x); x.select(); try { ok = document.execCommand('copy'); } catch {} x.remove(); } const nom = b.textContent; if (ok) { play('pop'); b.textContent = 'Copié !'; setTimeout(() => { b.textContent = nom; }, 1600); } else { long.hidden = false; long.value = t; long.focus(); long.select(); } }, long = el('input', 'long'); long.readOnly = true; long.hidden = true; long.setAttribute('aria-label', 'Mon code');
    const partager = bouton('Envoyer mon île', async () => { if (navigator.share) try { return await navigator.share({ title: 'Le Studio', text: `Viens visiter l'île ${de(save.perso.nom)} dans Le Studio !`, url }); } catch (e) { if (e.name === 'AbortError') return; } copier(url, partager); });
    carte('Inviter un ami', el('p', '', 'Envoie ton île : ton ami se promènera dans ton salon et ta maison, tels qu\'ils sont aujourd\'hui. Après des travaux, renvoie-la !'), rang(partager, bouton('Copier le code', e => copier(code, e.currentTarget), true)), long);
    carte('Visiter un ami', el('p', '', 'Tu as reçu un code ou un lien ? Colle-le ici.'), f, mot);
    if (save.amis?.length) { const l = el('ul', 'boutique'), tracer = () => l.replaceChildren(...save.amis.map(a => { const li = el('li'), t = el('div'), non = bouton('Oublier', () => { if (non.dataset.sur) { save.amis = save.amis.filter(x => x !== a); store(); tracer(); } else { non.dataset.sur = 1; non.textContent = 'Vraiment ?'; } play('tap'); }, true); t.append(el('b', '', `L'île ${de(a.nom)}`), el('span', '', a.salon)); li.append(t, non, bouton('Y aller', () => tenter(a.code))); return li; })); tracer(); carte('Mes amis', l); }
    const fermer = modal('L\'embarcadère', d, async () => { fin(); if (choix) { await 0; await new Promise(r => setTimeout(r)); embarquer(choix.data, choix.code); } }); if (depuis === 'titre') champ.focus({ preventScroll: true });
  });
}
lieux.push({ id: 'bateau', y: 1.7, icone: () => 'bateau', nom: () => visite ? 'Reprendre le bateau' : 'Prendre le bateau', pos: () => [I.PLAGE - 5.4, QUAI], ou: () => bord, async agir() { if (!visite) return embarcadere(); if (await say(visite.hote.who, 'Tu repars déjà ?', { choices: [['Rentrer chez moi', true], ['Rester encore', false]] })) setTimeout(rentrer); } });
$('b-retour').onclick = () => { unlock(); rentrer(); };

// Ce qu'il y a dans la pièce : les meubles posés par le joueur, ou les lieux fixes de la maison.
const interieur = () => maison.niv === 'magasin' && mode === 'maison' ? [comptoirM, sortieM, ...salle().deco.items.map(usage).filter(Boolean)] : mode === 'maison' && !maison.piece ? dedans.filter(l => l.k === 'sortie' ? maison.niv === 'rdc' : maison.meubles[l.k]) : salle().deco.items.map(usage).filter(Boolean);
const autour = () => visite ? [lieuHote, ...(mode === 'maison' ? interieur().map(l => adapter(l)) : [...lieux.map(l => adapter(l)), ...(dehors ? [...village.passants.map(touriste), ...village.fleurs.map(f => adapter(fleurie(f), 'sentirF')), ...village.nature.fruitiers.map(fruitier), ...rue] : interieur().map(l => adapter(l)))])] : mode === 'maison' ? interieur() : [...lieux, ...(dehors ? [...village.passants.map(passant), ...village.fleurs.filter(f => !f.prise).map(fleurie), ...village.coquilles.filter(f => !f.prise).map(ramassable), ...village.nature.fruitiers.map(fruitier), ...rue] : interieur())];
function allerVoir(l) { if (busy || dialogOpen()) return; manette.lacher(); unlock(); play('tap'); target = l.agir ? l : null; if (l.p) { l.p.but = null; l.p.pause = 12; } goal = chemin(...l.ou()); }
async function visiter(l) {
  goal = target = null; if (busy) return; const p = me.group.position, [x, z] = l.pos(); if (l.p && Math.hypot(x - p.x, z - p.z) > 2.4) return allerVoir(l); busy = true; me.walk = 0; me.group.rotation.y = Math.atan2(x - p.x, z - p.z); if (l.p) { l.p.actor.walk = 0; l.p.actor.group.rotation.y = Math.atan2(p.x - x, p.z - z); }
  try { await l.agir(); } finally { busy = false; if (l.p) l.p.pause = 3; store(); hud(true); }
}
// Au clavier : ce avec quoi on peut agir d'ici, du plus proche au plus lointain.
function cible() {
  if (siege) return;  const g = me.group.position, d = ([x, z]) => Math.hypot(x - g.x, z - g.z), l = autour().map(o => [d(o.pos()), o]).filter(([k, o]) => k < (o.id === 'porte' ? 1.5 : o.objet ? 1.9 : 2.8)).map(([k, o]) => [k + (!o.objet ? 0 : clients.some(c => c.state === 'fini' || c.state === 'pret') ? 9 : 1), o]); if (!dehors && mode === 'salon') clients.forEach(c => { if (['attend', 'pret', 'fini'].includes(c.state) && !(c.pris?.t >= 0)) l.push([d([c.actor.group.position.x, c.actor.group.position.z]), c]); });
  return l.sort((a, b) => a[0] - b[0])[0]?.[1];
}
const libelle = () => { const c = cible(); return !c ? '' : c.nom ? c.nom() : c.state === 'attend' ? `Parler à ${c.c.name}` : c.state === 'fini' ? `Encaisser ${c.c.name}` : `Coiffer ${c.c.name}`; };
function reperesDehors() {
  const chez = mode === 'maison', C = chez ? maison.cam : cam, on = (mode === 'salon' || chez) && !busy && $('modale').hidden, l = autour(), G = me.group.position, ecart = o => { const [x, z] = o.pos(); return Math.hypot(x - G.x, z - G.z); };
  if (!bulle.hidden) { const p = V.set(G.x, G.y + (siege ? 1.6 : 1.85), G.z).project(C), w = bulle.offsetWidth / 2 + 8; bulle.style.translate = `${clamp((p.x * .5 + .5) * innerWidth, w, innerWidth - w)}px ${Math.max(bulle.offsetHeight + 62, (.5 - p.y * .5) * innerHeight)}px`; }
  const objets = on && !siege ? l.filter(o => o.objet).map(o => [ecart(o), o]).sort((a, b) => a[0] - b[0]) : [], sous = objets[0]?.[0] < 1.9 ? objets[0][1] : null; // un seul objet du salon à la fois
  for (const o of l) {
    if (o.objet && o !== sous && !o.vu) { if (o.mark) o.mark.hidden = true; continue; }
    if (!o.mark) { o.mark = el('button', 'repere petit' + (o.petit ? ' mini' : '')); o.mark.onclick = e => { e.stopPropagation(); allerVoir(o); }; if (o.teinte) { o.mark.classList.add('teint'); o.mark.style.setProperty('--c', o.teinte); } markers.append(o.mark); } const [x, z] = o.pos(), m = o.mark, vu = on && (o.vu?.() || dehors || chez || o === sous) && Math.abs(x - G.x) < 13 && Math.abs(z - G.z) < 15 && !(o.loin && ecart(o) > o.loin) && !(siege && ecart(o) < 1.3); m.hidden = !vu; if (!vu) continue;
    const k = o.icone(); if (m.dataset.k !== k) { m.dataset.k = k; m.innerHTML = ICON[k]; m.setAttribute('aria-label', o.nom()); } const p = V.set(x, o.y + (dehors && !chez ? I.sol(x, z) : 0), z).project(C); m.style.translate = `${(p.x * .5 + .5) * innerWidth}px ${(.5 - p.y * .5) * innerHeight}px`;
  }
  for (const m of markers.querySelectorAll('.petit')) if (!l.some(o => o.mark === m)) m.hidden = true;
}
function seuil() { const g = me.group.position, o = mode === 'salon' && !dansSalon(g.x, g.z); if (o === dehors || (mode !== 'salon' && !dehors)) return; if (mode !== 'salon') return; dehors = o; village.ouvrir(o); if (o) { play('porte'); if (!save.vuMaison) { save.vuMaison = 1; toast('Ta maison t\'attend à l\'est. L\'île est à toi, explore !'); } else if (!save.vuBateau) { save.vuBateau = 1; toast('Un bateau est arrivé au ponton, à l\'ouest'); } } }

const look = new THREE.Vector3(0, 1.2, 0); let camA = 0, camY = 0, camH = 0, camO = 0, camK = 0, camE = 0, camS = 0, camD = 0, panS = 0, tod = 0;
function camera(dt) {
  const a = innerWidth / innerHeight, tall = a < 1.05, bas_ = couche(); cam.aspect = a; const intro = mode === 'titre' ? 1 : 0, edit = mode === 'deco' ? 1 : 0; camE = reduceMotion ? edit : lerp(camE, edit, 1 - Math.exp(-dt * 5)); camK = reduceMotion ? intro : lerp(camK, intro, 1 - Math.exp(-dt * 2.2));
  const R = edit ? deco.room : room, wideNeed = tall ? 7.4 : R.hx * 2 + 1.6, bord = edit && bas_ ? $('deco-bas').offsetWidth : 0, libre = innerWidth / (innerWidth - bord), vue = deco.vue = (tall ? 12.8 : R.hx * 2 + 1.2) * libre, dist = bas_ ? 16 : clamp(Math.max(wideNeed / 2 / Math.tan(13 * Math.PI / 180) / a, 21), 21, 42), pan = edit && !bas_ ? $('deco-bas').offsetHeight : 0, out = dehors && !edit && !intro ? 1 : 0, room_ = Math.max(.35, 1 - (pan + 70) / innerHeight), far = clamp(Math.max(vue / 2 / Math.tan(13 * Math.PI / 180) / a, 8.6 / 2 / Math.tan(13 * Math.PI / 180) / room_), 21, 70); let z = lerp(lerp(lerp(dist, bas_ ? 17 : tall ? 25 : 23, camO = reduceMotion ? out : lerp(camO, out, 1 - Math.exp(-dt * 3))), dist * 1.25, camK), far, camE);
  const st = edit && deco.stand ? 1 : 0; camS = reduceMotion ? st : lerp(camS, st, 1 - Math.exp(-dt * 5)); z = lerp(z, tall ? 17 : 14, camS); // on s'approche du poste qu'on personnalise
  scene.fog.near = Math.max(38, z + 18); scene.fog.far = scene.fog.near + 40; cam.far = 180;
  const mx = bas_ ? Math.max(0, room.hx + .7 - dist * Math.tan(13 * Math.PI / 180) * a) : room.hx - 2.9, suit = (tall || bas_) && !intro, fx = st ? deco.sel?.x ?? 0 : edit ? deco.panX : survol ? survol.x : out ? me.group.position.x : suit ? clamp(me.group.position.x, -mx, mx) : 0, fz = st ? deco.sel?.z ?? 0 : survol ? survol.z : out ? me.group.position.z - (bas_ ? 1.8 : 2.9) : suit && !edit ? me.group.position.z * (bas_ ? .42 : .25) : 0; look.x = lerp(look.x, fx, 1 - Math.exp(-dt * 4)); look.z = lerp(look.z, fz, 1 - Math.exp(-dt * 4)); camA = lerp(camA, siege || saute ? 1 : 0, 1 - Math.exp(-dt * 3)); camY = lerp(camY, survol ? survol.y : out ? me.group.position.y - (siege ? .2 : 0) : 0, 1 - Math.exp(-dt * 4)); if (survol) z = survol.d; else z *= 1 - camA * .2; look.y = lerp(lerp(tall ? .3 : 1.0, tall ? 2.2 : 2.7, camK), 1.3, camS) + camY;
  const cache = out && !survol && Math.abs(me.group.position.x) < room.hx + 1.5 && me.group.position.z < -4 ? save.etages.prive ? 2.1 : 1 : 0; camH = lerp(camH, cache, 1 - Math.exp(-dt * 2.5)); const sway = reduceMotion ? 0 : Math.sin(performance.now() / 5200) * .9 * camK, el_ = lerp(lerp(lerp(.52, .3, camK), lerp(.68, .3, camS), camE), .6 + camH * .22, camO * (1 - camK)); W.suivre(camO > .02 ? look.x : 0, camO > .02 ? look.z + 1.6 * camO : 0); cam.position.set(look.x + sway, look.y + Math.sin(el_) * z, look.z + Math.cos(el_) * z); cam.lookAt(look); panS = lerp(panS, pan / 2 - (edit && !bas_ ? 28 : 0), reduceMotion ? 1 : 1 - Math.exp(-dt * 6)); camD = lerp(camD, bord / 2, reduceMotion ? 1 : 1 - Math.exp(-dt * 6)); if (panS > .5 || camD > .5) cam.setViewOffset(innerWidth, innerHeight, camD, Math.max(0, panS), innerWidth, innerHeight); else cam.clearViewOffset(); cam.updateProjectionMatrix();
}

// La vie du salon continue pendant qu'on coiffe : l'équipe travaille.
function vivre(dt) { if ((mode !== 'salon' && mode !== 'atelier') || !$('modale').hidden) return; clients.slice().forEach(c => { if (!(mode === 'atelier' && c.enSoin)) c.update(dt); }); equipe.update(dt); }
// L'ami nous suit ; quand on change d'étage, il arrive juste derrière nous.
function accompagner(dt) {
  if (!visite) return; const h = visite.hote, g = me.group.position; if (suivreHote || h.actor.group.parent !== me.group.parent) { if (busy && h.actor.group.parent === me.group.parent && !suivreHote) return; suivreHote = 0; const q = [[-1.1, .3], [1.1, .3], [-.8, .9], [.8, .9], [0, 1.2]].map(([x, z]) => ({ x: g.x + x, z: g.z + z })).find(passe2) || g; h.placer(me.group.parent, q.x, q.z); }
  h.update(dt, g, !busy && !me.dort && me.pose !== 'assis');
}
let prev = performance.now(), speed = 1;
function loop(now) {
  const dt = Math.min(.05, (now - prev) / 1000); prev = now;
  if ((mode === 'atelier' || mode === 'perso') && atelier.active) { createur.update(); atelier.update(dt); if (mode === 'atelier') for (let k = 0; k < speed; k++) vivre(dt); }
  else if (mode === 'maison') { // le temps s'arrête au salon pendant qu'on est chez soi
    maison.batir(); for (let k = 0; k < speed; k++) { movePlayer(dt); gestes(dt); me.update(dt); accompagner(dt); poserPieds(dt); if (vip) vip.actor.update(dt); if (vendeurM?.group.visible) vendeurM.update(dt); } maison.update(dt, now / 1000, me.group.position, tod > .72 ? clamp((tod - .72) / .28) : 0, siege?.place === 'feu', me.dort, !!siege || !!saute); moment(); reperesDehors(); renderer.render(maison.scene, maison.cam);
  } else if (mode === 'deco' && deco.room.etage) { // on aménage un étage
    const n = tod > .72 ? clamp((tod - .72) / .28) * .4 : 0; deco.update(dt); maison.lumiere(dt, now / 1000, n); camera(dt); reperesDehors(); renderer.render(maison.scene, cam);
  } else {
    if (mode === 'salon' && $('modale').hidden && !busy) {
      spawnIn -= dt * speed; if (!clients.some(c => c.state !== 'part')) spawnIn = Math.min(spawnIn, 1.5); if (queue.length && spawnIn <= 0 && clients.filter(c => c.seat !== undefined).length < 3) { clients.push(new Client(queue.shift())); spawnIn = rand(14, 22) * (1 - .12 * equipe.gens.length); }
      const c = clients.find(c => !c.before && !c.vol && c.state === 'attend'); if (c) c.before = portrait(c);
      const s = clients.find(c => c.auto && c.state === 'pret' && !c.pris); if (s && !dehors && !dialogOpen()) interact(s);
    }
    if (mode === 'deco') deco.update(dt); else for (let k = 0; k < speed; k++) { movePlayer(dt); gestes(dt); me.update(dt); accompagner(dt); vivre(dt); poserPieds(dt); village.update(dt, survol ? [survol.x, survol.z] : [me.group.position.x, me.group.position.z], !survol && (busy || !$('modale').hidden)); } seuil(); suivreQui(me.group.position); explorer(); $('b-carte').hidden = !dehors || $('hud').hidden || mode !== 'salon'; W.anim.forEach(f => f(dt, now / 1000)); room.vivre(now / 1000, dt, W.nuit); if (total) { tod = lerp(tod, heure(), Math.min(1, dt * .5)); W.setTime(tod, camE, me.group.position); moment(); } else if (visite) { W.setTime(tod, 0, me.group.position); moment(); }
    camera(dt); reperesDehors(); renderer.render(scene, cam);
  }
  clavier.update(); requestAnimationFrame(loop);
}
const clavier = new Clavier(atelier, { mode: () => mode === 'maison' ? 'salon' : mode, occupe: () => busy, deco, libelle, agir() { unlock(); const c = cible(); if (c && !busy) c.nom ? allerVoir(c) : goTo(c); }, raccourcis: ['b-perso', 'b-deco', 'b-boutique', 'b-album', 'b-son', 'b-soir', 'b-maison', 'b-retour', 'b-carte'].map($) });
// Un lien d'invitation : on propose la visite dès l'écran titre, ou tout de suite si on joue déjà.
async function invitation() {
  const t = location.hash; if (!t.includes('visite=')) return; history.replaceState(null, '', location.pathname + location.search);
  try { attendu = await ouvrirCode(t); } catch (e) { return toast(e.message === 'moi' ? 'C\'est le lien de ta propre île !' : 'Ce lien d\'île est incomplet', 'mal'); }
  if (mode !== 'titre') { const { data, code } = attendu; attendu = null; if (!busy && !visite && mode === 'salon' && !clients.some(c => c.enSoin)) { if (await say(moi(), `Une invitation de ${data.perso.nom} ! On y va ?`, { choices: [['En bateau !', true], ['Plus tard', false]] })) embarquer(data, code); } else toast('Termine ce que tu fais, puis rouvre le lien', 'mal'); return; }
  const b = $('visiter'); b.textContent = `Visiter l'île ${de(attendu.data.perso.nom)}`; b.hidden = false; b.className = 'btn grand'; start.className = 'btn doux'; $('titre').insertBefore(b, start);
}
$('visiter').hidden = !save.perso; $('visiter').onclick = () => { unlock(); play('tap'); if (!attendu) return embarcadere('titre'); if (!save.perso) return openPerso(true); embarquer(attendu.data, attendu.code); };
addEventListener('hashchange', invitation); invitation();
requestAnimationFrame(loop);
// Accès pour les tests automatiques.
window.__studio = { manette, set speed(v) { speed = v; }, get queue() { return queue; }, get busy() { return busy; }, atelier, save, get clients() { return clients; }, get mode() { return mode; }, set mode(v) { mode = v; }, goTo, interact, W, get me() { return me; }, createur, openPerso, openShop, equipe, room, deco, openDeco, village, clavier, get dehors() { return dehors; }, set heure(v) { tod = v; }, get heure() { return tod; }, finir() { queue.length = 0; clients.slice().forEach(c => c.remove()); results = Array.from({ length: total }, () => ({ n: 5, gain: 20 })); endDay(); }, allerVoir, lieux, maison, dedans, chezMoi, travaux, prendreEscalier, prendreAscenseur, ouvrirEtage, auMagasin, proposer, catalogue, choisirEtage, embarcadere, embarquer, rentrer, get visite() { return visite; }, lieuHote, ecrire, relire, extraire, autour, photographier, get vip() { return vip; }, melanger, carnet, compte, tarif, patience, usage, rue, forme, get siege() { return siege; }, get anims() { return anims; }, fleurie, ramassable, soiree() { fini = true; tod = 1; entrer('rdc'); }, carte, ile: I, panorama };
