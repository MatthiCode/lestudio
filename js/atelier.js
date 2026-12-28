// Gros plans : shampoing, coupe, couleur, lissage, boucles et photo finale.
import * as THREE from '../vendor/three.module.min.js';
import { BINS, GUARDS, MAXL } from './hair.js?v=10';
import { CUTS, PIGMENTS, mixColor, colorMatch, usesClipper, usesScissors, verdict } from './data.js?v=10';
import { clamp, lerp, rand, linToHex, reduceMotion } from './util.js?v=10';
import { Techniques } from './techniques.js?v=10';
import { $, el, icon, toast, wait } from './ui.js?v=10';
import { toolSvg } from './icons.js?v=10';
import { play, loop, stopLoops } from './audio.js?v=10';

const HEAD = 2.28, DIST = 9;
const tmp = new THREE.Vector3(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S3 = new THREE.Vector3(), EUL = new THREE.Euler();

class Pool { // particules instanciées (mèches coupées, eau, mousse, confettis)
  constructor(geo, n, scene) {
    this.im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: '#fff' }), n); this.im.frustumCulled = false; this.n = n; this.k = 0; this.p = Array.from({ length: n }, () => null);
    const c = new THREE.Color(1, 1, 1); M4.makeScale(0, 0, 0); for (let i = 0; i < n; i++) { this.im.setMatrixAt(i, M4); this.im.setColorAt(i, c); } scene.add(this.im);
  }
  add(o) { const i = this.k = (this.k + 1) % this.n; this.p[i] = { g: 9, life: 1.3, s: 1, rx: rand(6), ry: rand(6), rz: rand(6), sp: rand(-5, 5), vx: 0, vy: 0, vz: 0, ...o }; this.p[i].max = this.p[i].life; tmp.set(0, 0, 0); this.im.setColorAt(i, new THREE.Color(...o.c)); this.im.instanceColor.needsUpdate = true; }
  update(dt) {
    let any = false;
    for (let i = 0; i < this.n; i++) {
      const p = this.p[i]; if (!p) continue; any = true; p.life -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += p.sp * dt; p.rz += p.sp * .7 * dt;
      const s = p.life <= 0 ? 0 : p.s * Math.min(1, p.life / p.max * 3); M4.compose(tmp.set(p.x, p.y, p.z), Q.setFromEuler(EUL.set(p.rx, p.ry, p.rz)), S3.set(s * (p.sx || 1), s * (p.sy || 1), s * (p.sz || 1))); this.im.setMatrixAt(i, M4); if (p.life <= 0) this.p[i] = null;
    }
    if (any) this.im.instanceMatrix.needsUpdate = true;
  }
  clear() { this.p.forEach((p, i) => { if (p) p.life = 0; }); this.update(0); }
}

function decor(motif, n = 1) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#bfe5d6'; g.fillRect(0, 0, 2048, 512); g.fillStyle = '#cdeee1'; for (let x = 0; x < 2048; x += 64) g.fillRect(x, 0, 32, 512);
  if (motif) { const k = Math.max(1, Math.round(1.6 / n / .8)) * 64 / motif.width; g.save(); g.scale(k, k); g.fillStyle = g.createPattern(motif, 'repeat'); g.fillRect(0, 0, 2048 / k, 512 / k); g.restore(); }
  g.fillStyle = '#fff7ea'; g.fillRect(0, 360, 2048, 152); g.fillStyle = '#f0c892'; g.fillRect(0, 348, 2048, 16);
  const cols = ['#ef7d8e', '#ffd166', '#6fc3df', '#8fcf63', '#b48bf0', '#ff9d5c'];
  for (let k = 0; k < 4; k++) {
    const x = k * 512 + 60;
    g.fillStyle = '#fff7ea'; g.beginPath(); g.roundRect(x, 70, 170, 210, 50); g.fill(); g.fillStyle = k % 2 ? '#d6f3fb' : '#c3e9f4'; g.beginPath(); g.roundRect(x + 14, 84, 142, 182, 38); g.fill(); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 12; g.beginPath(); g.moveTo(x + 45, 170); g.lineTo(x + 95, 110); g.stroke();
    for (let r = 0; r < 2; r++) { g.fillStyle = '#c98b58'; g.fillRect(x + 220, 170 + r * 100, 190, 12); for (let i = 0; i < 6; i++) { g.fillStyle = cols[(i + r * 2 + k) % 6]; const h = 34 + (i * 13 + r * 7) % 24; g.beginPath(); g.roundRect(x + 228 + i * 30, 170 + r * 100 - h, 22, h, 6); g.fill(); } }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; return t;
}

const PAS = .42, HAUT = PAS * 3, BAS = -PAS * 1.5, ZOOM = 2.6; // inclinaison de la vue, en radians
export class Atelier {
  constructor(renderer) {
    this.renderer = renderer; this.canvas = renderer.domElement; this.active = false;
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color('#bfe5d6');
    s.add(new THREE.HemisphereLight('#fffaf0', '#e8c9b0', 2.1));
    this.cam = new THREE.PerspectiveCamera(30, 1, .1, 60); this.sun = new THREE.DirectionalLight('#fff1dc', 2.2); s.add(this.sun, this.sun.target);
    this.wall = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 17, 48, 1, true), new THREE.MeshBasicMaterial({ map: decor(), side: THREE.BackSide })); s.add(this.wall);
    const fl = new THREE.Mesh(new THREE.CircleGeometry(15, 48), new THREE.MeshBasicMaterial({ color: '#e6b27a' })); fl.rotation.x = -Math.PI / 2; fl.position.y = -8; s.add(fl);
    this.bits = new Pool(new THREE.CapsuleGeometry(.07, .26, 3, 6), 280, s); this.drops = new Pool(new THREE.SphereGeometry(.05, 8, 6), 220, s);
    this.foam = null; this.yaw = this.yawT = this.pitch = this.pitchT = 0; this.doigts = new Map(); this.ptr = { x: 0, y: 0, down: false };
    const c = this.canvas;
    c.addEventListener('pointerdown', e => {
      if (!this.active || this.creation || this.wide || !this.tool || this.locked) return; e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch {} this.doigts.set(e.pointerId, [e.offsetX, e.offsetY]);
      if (this.doigts.size > 1) { // deuxième doigt : on tourne, et on annule le petit coup de ciseaux parti trop tôt
        if (this.ptr.down && performance.now() - this.pose0 < 350 && this.undo?.length) { this.hair.len.set(this.undo.pop()); this.hair.touchAll(); }
        this.ptr.down = false; this.pid = null; stopLoops(); $('outil').hidden = true; return;
      }
      this.pose0 = performance.now(); this.dernier = [e.offsetX, e.offsetY]; this.pid = e.pointerId; this.ptr.down = true; this.ptr.lx = this.ptr.ly = undefined; this.move(e, true); this.phase?.down?.();
    });
    c.addEventListener('pointermove', e => {
      if (!this.active) return; const d = this.doigts.get(e.pointerId);
      if (d) { const ecart = () => { const [a, b] = [...this.doigts.values()]; return b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0; }, avant = ecart(), dx = (e.offsetX - d[0]) / this.doigts.size, dy = (e.offsetY - d[1]) / this.doigts.size; d[0] = e.offsetX; d[1] = e.offsetY;
        if (this.doigts.size > 1) { if (this.locked) return; const apres = ecart(), [a, b] = [...this.doigts.values()]; if (avant > 20 && apres > 20 && (this.pince || Math.abs(apres - (this.ecart0 ||= avant)) > 18)) { this.pince = true; this.zoomer(this.zoomT * apres / avant, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, true); } if (!this.pince || this.zoomT > 1.04) this.libre(dx, dy); return; } if (e.pointerId !== this.pid) return; }
      this.move(e);
    });
    c.addEventListener('wheel', e => { if (!this.active || this.creation || this.wide) return; e.preventDefault(); this.zoomer(this.zoomT * Math.exp(-e.deltaY * .0016), e.offsetX, e.offsetY); }, { passive: false });
    $('loupe').onclick = () => this.loupe();
    const up = e => { this.doigts.delete(e.pointerId); if (this.doigts.size < 2) { this.pince = false; this.ecart0 = 0; } if (!this.active || e.pointerId !== this.pid) return; this.ptr.down = false; stopLoops(); this.phase?.up?.(); };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    $('tour-g').onclick = () => this.turn(-1); $('tour-d').onclick = () => this.turn(1); $('tour-h').onclick = () => this.tilt(1); $('tour-b').onclick = () => this.tilt(-1);
    this.tech = new Techniques(this);
    $('annuler').onclick = () => { const u = this.undo?.pop(); if (u) { this.hair.len.set(u); this.hair.touchAll(); play('tap'); this.progress(); } };
    $('aide').onclick = () => { this.hair.guide = !this.hair.guide; $('aide').setAttribute('aria-pressed', this.hair.guide); this.hair.touchAll(); play('tap'); };
  }
  // Le papier peint choisi se retrouve derrière les clients.
  setDecor(motif, n) { this.wall.material.map.dispose(); this.wall.material.map = decor(motif, n); }
  turn(d) { if (this.locked) return; this.yawT += d * Math.PI / 4; play('tap'); if (this.models) this.showModel(); }
  tourne() { if (this.models) this.showModel(); }
  // Monter ou descendre autour de la tête.
  tilt(d) { if (this.locked) return; this.pitchT = clamp((Math.round(this.pitchT / PAS) + d) * PAS, BAS, HAUT); play('tap'); this.bornes(); if (this.models) this.showModel(); }
  bornes() { $('tour-h').disabled = this.pitchT > HAUT - .01; $('tour-b').disabled = this.pitchT < BAS + .01; }
  // Se rapprocher en gardant sous le doigt le point (x, y) de l'écran.
  zoomer(z, x, y, direct) {
    const f = this.smoothFit; if (this.locked || this.wide || !f) return; const z0 = this.zoomT; z = z < 1.04 ? 1 : Math.min(ZOOM, z); const k = z / z0;
    this.panT = [x - (x - f[2] - this.panT[0]) * k - f[2], y - (y - f[1] - this.panT[1]) * k - f[1]]; this.zoomT = z; this.cadrer(); if (direct) { this.zoom = z; this.pan = [...this.panT]; }
  }
  cadrer() { const m = (this.zoomT - 1) * 2.4 / (this.smoothFit?.[0] || .01), f = v => clamp(v, -m, m); this.panT = this.panT.map(f); $('loupe').setAttribute('aria-pressed', this.zoomT > 1); $('loupe').setAttribute('aria-label', this.zoomT > 2 ? 'Vue normale' : 'Se rapprocher'); }
  // La loupe centre la vue sur le dernier geste, sinon sur les mèches qui restent à couper.
  loupe() {
    const f = this.smoothFit; if (this.locked || !f) return; play('tap'); const z = this.zoomT < 1.3 ? 1.6 : this.zoomT < 2 ? 2.3 : 1, k = z / this.zoom, [x, y] = this.cible();
    this.zoomT = z; this.panT = z > 1 ? [-(x - f[2] - this.pan[0]) * k, -(y - f[1] - this.pan[1]) * k] : [0, 0]; this.cadrer();
  }
  cible() {
    const d = this.dernier; if (d && Math.hypot(d[0] - this.cx, d[1] - this.cy) < this.unit * 2.2) return d;
    const H = this.hair, p = [0, 0, 0], g = [[0, 0, 0], [0, 0, 0]]; if (/ciseaux|tondeuse/.test(this.tool)) for (let i = 0; i < H.n; i++) { if (H.len[i] < H.tLen[i] + .05) continue; H.at(i, H.tLen[i] * H.shrink(i), p); const q = this.proj(p); if (q[2] < 0) continue; const c = g[q[0] < this.cx ? 0 : 1]; c[0] += q[0]; c[1] += q[1]; c[2]++; }
    const c = g[0][2] > g[1][2] ? g[0] : g[1]; return c[2] ? [c[0] / c[2], c[1] / c[2]] : [this.cx, this.cy + this.unit * .4];
  }
  // Deux doigts posés : on tourne librement dans tous les sens (ou on déplace la vue si on a zoomé).
  libre(dx, dy) {
    if (this.zoomT > 1.04) { this.panT = [this.panT[0] + dx, this.panT[1] + dy]; this.cadrer(); this.pan = [...this.panT]; return; } this.yawT -= dx * .009; this.pitchT = clamp(this.pitchT + dy * .008, BAS, HAUT); this.bornes(); if (this.models) this.showModel(); }
  showModel() { const k = ((Math.round(this.yawT / (Math.PI / 4)) % 8) + 8) % 8 + 8 * (this.pitchT > PAS * .9 ? 1 : this.pitchT < -PAS * .4 ? 2 : 0); const c = $('modele-img'), x = c.getContext('2d'); x.drawImage(this.models[k], 0, 0, c.width, c.height); }

  frame(cam, yaw, high = 4.9, wide = 3.5, look = -.42, elev = 1.5, pitch = 0) {
    const a = this.canvas.clientWidth / this.canvas.clientHeight; cam.aspect = a; cam.fov = 2 * Math.atan(Math.max(high / 2, wide / 2 / a) / DIST) * 180 / Math.PI;
    const f = Math.atan(elev / DIST) + pitch, c = Math.cos(f) * DIST, y = lerp(look, 0, Math.min(1, Math.abs(pitch) * 1.2)); cam.position.set(Math.sin(yaw) * c, y + Math.sin(f) * DIST, Math.cos(yaw) * c); cam.lookAt(0, y, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  light(yaw) { this.sun.position.set(Math.sin(yaw - .6) * 8, 7, Math.cos(yaw - .6) * 8); }

  // Photo carrée : on dessine la scène puis on recadre le canevas.
  photo(yaw = .4, size = 200, high = 4.1, look = -.45, pitch = 0) {
    const cam = this.pcam ||= new THREE.PerspectiveCamera(), W = this.canvas.width, H = this.canvas.height, m = Math.min(W, H);
    this.frame(cam, yaw, high * Math.max(1, H / m), high * W / m, look, 1.5, pitch); this.light(yaw); this.actor.hair.update(0);
    this.renderer.render(this.scene, cam);
    const c = el('canvas'); c.width = c.height = size; c.getContext('2d').drawImage(this.canvas, (W - m) / 2, (H - m) / 2, m, m, 0, 0, size, size); this.light(this.yaw); return c;
  }

  enter(actor, cape = true) {
    this.actor = actor; this.hair = actor.hair; this.home = { parent: actor.group.parent, p: actor.group.position.clone(), r: actor.group.rotation.y, s: actor.group.scale.x, pose: actor.pose };
    actor.group.position.set(0, -HEAD, 0); actor.group.rotation.y = 0; actor.group.scale.setScalar(1); this.scene.add(actor.group); actor.pose = 'debout'; actor.walk = 0; actor.setCape(cape);
    actor.body.position.y = 0; actor.head.rotation.z = 0; actor.body.scale.y = 1; this.yaw = this.yawT = this.pitch = this.pitchT = 0; this.zoom = this.zoomT = 1; this.pan = [0, 0]; this.panT = [0, 0]; this.dernier = null; this.bornes(); this.cadrer(); this.active = true; this.locked = false; this.wide = false; this.fit = this.smoothFit = null; this.bits.clear(); this.drops.clear();
  }
  leave() {
    const a = this.actor, h = this.home; stopLoops(); if (!h) return; a.setCape(false); h.parent.add(a.group); a.group.position.copy(h.p); a.group.rotation.y = h.r; a.group.scale.setScalar(h.s); a.pose = h.pose; a.setMood('normal');
    this.tech.fin(); this.home = null; this.active = false; this.tool = null; $('outil').hidden = true; $('atelier').hidden = true; this.phase = null; this.models = null;
  }

  move(e, first) {
    const px = this.ptr.x, py = this.ptr.y; this.ptr.x = e.offsetX; this.ptr.y = e.offsetY; const o = $('outil'); o.style.translate = `${e.offsetX}px ${e.offsetY}px`;
    o.hidden = !this.tool || this.locked || (e.pointerType !== 'mouse' && !this.ptr.down);
    if (this.ptr.down && !first && this.phase?.drag) this.phase.drag(px, py, e.offsetX, e.offsetY);
  }
  setTool(k, vars = {}) { this.tool = k; const o = $('outil'); o.innerHTML = k ? toolSvg(k) : ''; o.className = k || ''; for (const v in vars) o.style.setProperty(v, vars[v]); if (!k) o.hidden = true; }

  proj(p) { // -> [x écran, y écran, orientation vers la caméra]
    const e = this.vp.elements, x = p[0], y = p[1], z = p[2], w = e[3] * x + e[7] * y + e[11] * z + e[15];
    const l = Math.hypot(x, y < -.5 ? 0 : y, z) || 1;
    return [((e[0] * x + e[4] * y + e[8] * z + e[12]) / w * .5 + .5) * this.vw, (.5 - (e[1] * x + e[5] * y + e[9] * z + e[13]) / w * .5) * this.vh, (x * this.dir.x + (y < -.5 ? 0 : y) * this.dir.y + z * this.dir.z) / l];
  }
  // Applique l'outil à toutes les mèches sous le doigt.
  brush(radius, facing, cb, rootOnly) {
    const R = radius * this.unit * (1 + .15 * ((this.opts?.niv || 1) - 1)), H = this.hair, p = [0, 0, 0], { x, y } = this.ptr;
    for (let i = 0; i < H.n; i++) {
      const sh = H.shrink(i), end = H.len[i] * sh, n = rootOnly ? 1 : Math.max(2, Math.ceil(end / .16)); let hit = false;
      for (let k = 0; k < n; k++) { const s = n > 1 ? end * k / (n - 1) : .05; H.at(i, s, p); const q = this.proj(p); if (q[2] < facing) continue; const d = Math.hypot(q[0] - x, q[1] - y); if (d < R) { hit = true; if (cb(i, s / sh, 1 - d / R) === false) break; } }
    }
  }
  hit() { // point 3D sous le doigt, sur une sphère autour de la tête
    const o = this.cam.position, d = tmp.set(this.ptr.x / this.vw * 2 - 1, 1 - this.ptr.y / this.vh * 2, .5).unproject(this.cam).sub(o).normalize(), b = o.dot(d), c = o.lengthSq() - 1.6; const q = b * b - c, t = q > 0 ? -b - Math.sqrt(q) : -b;
    return [o.x + d.x * t, o.y + d.y * t, o.z + d.z * t];
  }

  ui({ title, tip, steps, step }) {
    $('atelier').hidden = false; $('at-titre').textContent = title; $('at-conseil').textContent = tip; $('plateau').replaceChildren(); $('modele').hidden = true; $('annuler').hidden = $('aide').hidden = true; $('at-fin').hidden = false; $('at-fin').disabled = false;
    $('at-etapes').replaceChildren(...(steps || []).map((s, i) => el('li', i < step ? 'fait' : i === step ? 'actif' : '', s))); $('jauge').style.setProperty('--p', 0); $('jauge').hidden = false; $('tour-g').hidden = $('tour-d').hidden = $('tour-h').hidden = $('tour-b').hidden = $('loupe').hidden = false; $('at-fin').textContent = 'Terminer';
  }
  progress() { const v = clamp(this.phase?.value() ?? 0); $('jauge').style.setProperty('--p', v); $('jauge').setAttribute('aria-valuenow', Math.round(v * 100)); return v; }

  // Objectif atteint : on le signale sans rien arrêter, pour laisser faire les finitions.
  pret(oui) {
    const f = this.phase; if (!!f.pret === oui) return; f.pret = oui; $('at-fin').classList.toggle('pret', oui);
    if (oui) { f.conseil ??= $('at-conseil').textContent; $('at-conseil').textContent = 'C\'est réussi ! Fais tes finitions, puis touche «\u00a0Terminer\u00a0».'; if (!f.sonne) { f.sonne = true; play('etape'); } } else $('at-conseil').textContent = f.conseil;
  }

  // Lance une étape et attend que le joueur touche « Terminer ».
  run(phase) {
    this.phase = phase; this.locked = false; this.undo = []; let finished = false; if (phase.tool) this.setTool(phase.tool, phase.vars); this.tech.debut(phase);
    return new Promise(done => {
      const end = async () => { if (finished) return; finished = true; const v = this.progress(); this.locked = true; this.ptr.down = false; this.tech.fin(); stopLoops(); $('outil').hidden = true; $('at-fin').disabled = true; $('at-fin').classList.remove('pret'); phase.end?.(); play('etape'); await wait(reduceMotion ? 100 : 450); this.phase = null; done(v); };
      const born = performance.now(); // évite qu'un double appui saute l'étape suivante
      $('at-fin').classList.remove('pret'); $('at-fin').onclick = () => { if (performance.now() - born < 700) return; play('tap'); end(); };
    });
  }

  async service(actor, order, key, opts) {
    this.enter(actor); this.opts = opts; const v = await this[key](order); const score = Math.round(clamp(v) * 100);
    actor.setMood(score >= 80 ? 'joie' : score >= 50 ? 'normal' : 'triste'); this.yawT = Math.round(this.yaw / 6.2832) * 6.2832; toast(`${verdict(score)} ${score} %`, score >= 65 ? 'bien' : 'mal'); play(score >= 82 ? 'bravo' : score >= 50 ? 'etape' : 'bof'); $('atelier').hidden = true; await wait(opts.suite ? 850 : 1500); return score;
  }

  // --- Shampoing : mousser, rincer, sécher
  async shampoing() {
    const H = this.hair, steps = ['Mousser', 'Rincer', 'Sécher'], say = (tip, step) => this.ui({ title: 'Shampoing', tip, steps, step }); H.wet.fill(.9); H.touchAll(); this.makeFoam(); this.actor.setMood('detente');
    say('Masse toute la tête en faisant de petits ronds.', 0);
    const a = await this.run({ tool: 'mains', value: () => H.avg('foam') / .93, tick: dt => { this.brush(.42, -2, (i, s, w) => { H.foam[i] = Math.min(1, H.foam[i] + dt * 2.6 * (.4 + w)); if (H.dirt[i] > 0) { H.dirt[i] = Math.max(0, H.dirt[i] - dt * 2.5); H.touch(i); } return false; }); if (Math.random() < dt * 9) play('bulle'); if (Math.random() < dt * 14) { const p = this.hit(); this.drops.add({ x: p[0], y: p[1], z: p[2], c: [1, 1, 1], g: -1.2, s: rand(.8, 2), vx: rand(-.6, .6), vy: rand(.3), vz: rand(-.3, .3), life: 1.6 }); } }, atEnd: .99 });
    say('Passe la douchette partout pour enlever la mousse.', 1);
    const b = await this.run({ tool: 'douche', value: () => (1 - H.avg('foam')) / .985, tick: dt => { loop('eau', true); this.brush(.44, -2, (i, s, w) => { H.foam[i] = Math.max(0, H.foam[i] - dt * 3.4 * (.4 + w)); return false; }); const p = this.hit(); for (let k = 0; k < 3; k++) this.drops.add({ x: p[0] + rand(-.3, .3), y: p[1] + .1, z: p[2] + rand(-.2, .2), c: [.45, .8, 1], s: rand(.6, 1.1), sy: 2.2, sp: 0, rx: 0, rz: 0, vy: -1.5, life: .7 }); }, atEnd: .995 });
    H.foam.fill(0); this.drawFoam(); say('Sèche les mèches. Attention, ça décoiffe !', 2);
    const c = await this.run({ tool: 'sechoir', value: () => (1 - H.avg('wet')) / .97, tick: dt => {
      loop('sechoir', true); const r = this.right, nx = clamp((this.ptr.x - this.cx) / this.unit / 1.5, -1, 1), ny = clamp((this.cy - this.ptr.y) / this.unit / 1.5, -1, 1), u = -nx || .3;
      H.windDir = [r.x * u - this.dir.x * .35, -ny * .7, r.z * u - this.dir.z * .35]; this.brush(.55, -2, (i, s, w) => { H.wind[i] = Math.min(1, H.wind[i] + dt * 7); H.wet[i] = Math.max(0, H.wet[i] - dt * 1.5 * (.4 + w)); return false; });
    }, atEnd: .99 });
    H.wet.fill(0); H.dirt.fill(0); H.touchAll(); return Math.min(1, (a + b + c) / 3);
  }
  makeFoam() {
    if (!this.foam) { this.foam = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), new THREE.MeshStandardMaterial({ color: '#fff', roughness: .35, emissive: '#dff1fa', emissiveIntensity: .25 }), this.hair.n * 2); this.foam.frustumCulled = false; this.scene.add(this.foam); }
    this.drawFoam();
  }
  drawFoam() {
    const H = this.hair, p = [0, 0, 0]; if (!this.foam) return;
    for (let i = 0; i < H.n; i++) for (let k = 0; k < 2; k++) { const R = H.root(i), f = H.foam[i]; H.at(i, k ? .3 + R.r3 * .9 * Math.min(1, H.len[i]) : .06, p); const s = f * (k ? .1 + R.r1 * .09 : .13 + R.r2 * .13), l = Math.hypot(...p) || 1, o = 1 + .1 * f / l; M4.makeScale(s, s, s).setPosition(p[0] * o, p[1] * o, p[2] * o); this.foam.setMatrixAt(i * 2 + k, M4); }
    this.foam.instanceMatrix.needsUpdate = true;
  }

  // --- Coupe : ciseaux pour les lignes, tondeuse et sabots pour les courts
  async coupe(order) {
    const H = this.hair, cut = CUTS[order.cut]; H.guide = false;
    const before = new Float32Array(H.len); H.finishCut(); this.models = []; for (const v of [0, PAS * 2, -PAS]) for (let k = 0; k < 8; k++) this.models.push(this.photo(k * Math.PI / 4, 180, 4.1, -.45, v)); H.len.set(before); H.guide = true; H.touchAll();
    const clip = usesClipper(order.cut), sc = usesScissors(order.cut);
    this.ui({ title: cut.name, tip: (clip && sc ? 'Aux ciseaux, enlève le rose. À la tondeuse, prends le sabot de la même couleur.' : clip ? 'Prends le sabot de la même couleur que la zone, puis passe la tondeuse.' : 'Glisse les ciseaux pour enlever tout le rose. Tourne autour de la tête !') });
    $('modele').hidden = $('annuler').hidden = $('aide').hidden = false; $('aide').setAttribute('aria-pressed', 'true'); $('modele-nom').textContent = 'Modèle'; this.showModel();
    let guard = -1; const tray = $('plateau'), list = [[-1, 'ciseaux', 'Ciseaux', '#ef7d8e'], ...GUARDS.map((g, i) => [i, 'tondeuse', g.name, g.color])];
    const sel = g => { guard = g; this.tech.suite = null; this.tech.dessineSuite(); this.setTool(g < 0 ? 'ciseaux' : 'tondeuse', g < 0 ? {} : { '--sabot': GUARDS[g].color }); [...tray.children].forEach((b, k) => b.setAttribute('aria-pressed', list[k][0] === g)); };
    list.forEach(([g, ic, label, c]) => { const b = el('button', 'outil-btn'); b.style.setProperty('--c', c); b.append(icon(ic), el('span', 'lib', label)); b.onclick = () => { play('tap'); sel(g); }; tray.append(b); });
    sel(sc && !(order.cut === 'bol' || order.cut === 'mulet') ? -1 : sc ? -1 : 0);
    const start = H.similarity(), snap = (this.opts.golden ? .3 : .2) + .04 * ((this.opts.niv || 1) - 1); let last = 0;
    const scrap = (i, from) => { const p = [0, 0, 0], sh = H.shrink(i), n = clamp(Math.ceil((H.len[i] - from) / .35), 1, 3), c = this.lockColor(i); for (let k = 0; k < n; k++) { H.at(i, lerp(from, H.len[i], (k + .5) / n) * sh, p); this.bits.add({ x: p[0], y: p[1], z: p[2], c, vx: p[0] * .4 + rand(-.3, .3), vy: rand(.4), vz: p[2] * .4 + rand(-.3, .3), s: rand(.8, 1.15), sy: clamp((H.len[i] - from) * 1.6, .3, 1.2), sp: rand(-3, 3) }); } };
    const v = await this.run({ coupe: { guard: () => guard, scrap },
      value: () => start > .97 ? 1 : Math.pow(clamp((H.similarity() - start) / (.985 - start)), 1.15),
      down: () => { this.undo.push(new Float32Array(H.len)); if (this.undo.length > 30) this.undo.shift(); },
      up: () => this.progress(),
      drag: (x0, y0, x1, y1) => {
        if (guard >= 0 || Math.hypot(x1 - x0, y1 - y0) < 1) return; let cutAny = 0; const p = [0, 0, 0];
        for (let i = 0; i < H.n; i++) {
          const sh = H.shrink(i), end = H.len[i] * sh; if (end < .12) continue; const n = Math.max(4, Math.ceil(end / .1)); let A = null, B, s0 = 0;
          for (let k = 0; k <= n; k++) {
            const s1 = end * k / n; H.at(i, s1, p); B = this.proj(p);
            if (A && (A[2] > -.18 || B[2] > -.18)) {
              const rx = x1 - x0, ry = y1 - y0, sx = B[0] - A[0], sy = B[1] - A[1], d = rx * sy - ry * sx;
              if (Math.abs(d) > 1e-4) { const t = ((A[0] - x0) * sy - (A[1] - y0) * sx) / d, u = ((A[0] - x0) * ry - (A[1] - y0) * rx) / d; if (t >= 0 && t <= 1 && u >= 0 && u <= 1) { let L = lerp(s0, s1, u) / sh; if (Math.abs(L - H.tLen[i]) < snap) L = H.tLen[i]; if (H.len[i] - L > .03) { scrap(i, L); H.len[i] = Math.max(.06, L); H.touch(i); cutAny++; } break; } }
            }
            A = B; s0 = s1;
          }
        }
        const now = performance.now(); if (now - last > 95) { last = now; $('outil').classList.toggle('clac'); if (cutAny) play('snip'); }
      },
      tick: () => { if (guard < 0) return; loop('tondeuse', true); const g = GUARDS[guard].len; this.brush(.3, .02, i => { if (H.len[i] > g + .02) { scrap(i, g); H.len[i] = g; H.touch(i); } return false; }, true); },
      atEnd: .995,
      end: () => { H.guide = false; H.touchAll(); },
    });
    this.hair.guide = false; return v;
  }
  lockColor(i) { const H = this.hair, d = H.dye[i * BINS + 3]; return H.base.map((b, k) => lerp(b, H.dyeColor?.[k] ?? b, d) * 1.05); }

  // --- Couleur : mélanger, puis appliquer
  async couleur(order) {
    const H = this.hair, goal = mixColor(order.shade.mix), mix = {}, steps = ['Mélanger', 'Appliquer']; let n = 0, order_ = [];
    this.ui({ title: `Couleur : ${order.shade.name}`, tip: 'Dose les pigments pour retrouver la teinte demandée (6 doses maximum).', steps, step: 0 }); this.setTool(null); $('tour-g').hidden = $('tour-d').hidden = $('tour-h').hidden = $('tour-b').hidden = $('loupe').hidden = true; this.zoomT = 1; this.panT = [0, 0]; this.cadrer(); $('jauge').hidden = true;
    const box = el('div', 'melange'), a = el('div', 'pastille'), b = el('div', 'pastille bol'), txt = el('p', 'accord'), row = el('div', 'pigments'), act = el('div', 'rang'); a.append(el('span', '', 'Demandée')); b.append(el('span', '', 'Ton mélange')); a.style.setProperty('--c', linToHex(goal));
    const duo = el('div', 'duo'); duo.append(a, b); const draw = () => { const c = mixColor(mix); b.style.setProperty('--c', n ? linToHex(c) : '#fffaf0'); txt.textContent = n ? `Ressemblance : ${Math.round(colorMatch(c, goal) * 100)} %` : 'Le bol est vide'; $('at-fin').disabled = !n; [...row.children].forEach((x, i) => { x.querySelector('.dose').textContent = mix[PIGMENTS[i].id] || ''; x.disabled = n >= 6; }); };
    PIGMENTS.forEach(p => { const t = el('button', 'pigment'); t.style.setProperty('--c', p.hex); t.append(el('span', 'tube'), el('span', 'lib', p.name), el('span', 'dose')); t.onclick = () => { if (n >= 6) return; mix[p.id] = (mix[p.id] || 0) + 1; order_.push(p.id); n++; play('goutte'); draw(); }; row.append(t); });
    const undo = el('button', 'btn doux petit', 'Retirer une dose'), empty = el('button', 'btn doux petit', 'Vider'), rec = el('button', 'btn doux petit', 'Voir la recette');
    undo.onclick = () => { const k = order_.pop(); if (k) { mix[k]--; n--; play('tap'); draw(); } }; empty.onclick = () => { for (const k in mix) mix[k] = 0; n = 0; order_ = []; play('tap'); draw(); };
    rec.onclick = () => { play('tap'); $('at-conseil').textContent = 'Recette : ' + Object.entries(order.shade.mix).map(([k, q]) => `${q} × ${PIGMENTS.find(p => p.id === k).name.toLowerCase()}`).join(' + ') + '.'; };
    act.append(undo, empty, rec); box.append(duo, txt, row, act); $('plateau').append(box); draw(); $('at-fin').textContent = 'Appliquer';
    await this.run({ value: () => 1 }); const color = mixColor(mix), match = colorMatch(color, goal);
    // Application
    H.dyeColor = color; H.dye.fill(0); H.setDyeTarget(order.dye); H.dyeGuide = true; H.touchAll(); const tips = order.dye === 'pointes';
    this.ui({ title: `Couleur : ${order.shade.name}`, tip: tips ? 'Colore seulement les pointes blanchies, sans toucher aux racines.' : 'Peins toutes les mèches, des racines aux pointes. Tourne autour de la tête !', steps, step: 1 });
    let res; await this.run({ tool: 'pinceau', vars: { '--teinte': linToHex(color) }, value: () => { res = H.dyeScore(); return res.fill / .97 - res.spill * .3; }, atEnd: .995,
      tick: dt => { this.brush(tips ? .2 : .27, -.12, (i, s) => { const c = Math.min(BINS - 1, s / MAXL * BINS | 0), k = i * BINS + c; if (H.dye[k] < 1) { H.dye[k] = Math.min(1, H.dye[k] + dt * 9); if (s > H.len[i] - .25) for (let q = c + 1; q < BINS; q++) H.dye[i * BINS + q] = H.dye[k]; H.touch(i); } }); if (Math.random() < dt * 6) play('bulle'); },
      end: () => { H.dyeGuide = false; H.touchAll(); } });
    return clamp(match * .5 + clamp(res.fill / .97) * .5 - res.spill * .35);
  }

  // --- Lissage et boucles : passer l'outil sans s'attarder
  async lissage() { return this.iron(0); }
  async boucles() { return this.iron(1); }
  async iron(goal) {
    const H = this.hair, c0 = Float32Array.from(H.curl), k0 = Float32Array.from(H.coil);
    this.ui({ title: goal ? 'Boucles' : 'Lissage', tip: (goal ? 'Passe le fer sur les mèches pour les boucler.' : 'Passe le lisseur sur les mèches bouclées.') + ' Bouge sans arrêt : trop de chaleur, ça brûle !' });
    const v = await this.run({ tool: goal ? 'boucle' : 'lisseur', atEnd: .99,
      value: () => { let t = 0; for (let i = 0; i < H.n; i++) t += goal ? (H.curl[i] - c0[i]) / (.95 - c0[i]) : 1 - (H.curl[i] + H.coil[i]) / (c0[i] + k0[i]); return t / H.n / .97; },
      tick: dt => {
        loop('fer', true); let smoke = 0;
        this.brush(.27, -.3, i => { const r = dt * 2.4; if (goal) H.curl[i] = Math.min(.95, H.curl[i] + r); else { H.curl[i] = Math.max(0, H.curl[i] - r); H.coil[i] = Math.max(0, H.coil[i] - r); } H.heat[i] += dt * 1.25; if (H.heat[i] > 1.35) { H.burn[i] = Math.min(1, H.burn[i] + dt * .9); smoke++; } H.touch(i); return false; });
        if (smoke > 3 && Math.random() < dt * 25) { const p = this.hit(); this.drops.add({ x: p[0], y: p[1], z: p[2], c: [.4, .38, .4], g: -1.5, s: rand(2.5, 5), vx: rand(-.3, .3), life: 1.2 }); this.actor.setMood('surprise'); if (Math.random() < .12) play('aie'); } else if (!smoke && this.actor.mood === 'surprise') this.actor.setMood('normal');
      } });
    return clamp(v - H.avg('burn') * 1.4);
  }

  // --- Écran de création du personnage : aperçu qu'on fait tourner au doigt
  pose(actor, pres) { this.actor = actor; this.hair = actor.hair; actor.group.position.set(0, -HEAD, 0); this.scene.add(actor.group); this.pres = pres; if (!this.creation) { this.creation = this.wide = this.active = true; this.locked = this.party = false; this.yaw = this.yawT = 0; this.cadre = null; this.setTool(null); this.bits.clear(); this.drops.clear(); if (this.foam) this.foam.visible = false; } }
  finPose() { this.creation = this.wide = this.active = false; this.cadre = null; this.actor.group.removeFromParent(); }

  // --- Photo finale
  async reveal(actor, mood, good) { this.enter(actor, false); this.setTool(null); this.wide = true; actor.setMood(mood); this.party = good && !reduceMotion; $('atelier').hidden = true; }

  update(dt) {
    if (!this.active) return; const a = this.actor, H = this.hair, turn = reduceMotion ? 1 : 1 - Math.exp(-dt * 9);
    if (this.wide && !this.creation && !reduceMotion) this.yawT = Math.sin((this.tt = (this.tt || 0) + dt) * .8) * .55;
    this.yaw += (this.yawT - this.yaw) * turn; this.pitch += (this.pitchT - this.pitch) * turn; if (this.zoomT) { this.zoom += (this.zoomT - this.zoom) * turn; this.pan = this.pan.map((v, i) => v + (this.panT[i] - v) * turn); } this.vw = this.canvas.clientWidth; this.vh = this.canvas.clientHeight;
    // On cadre la coiffure dans l'espace laissé libre par les panneaux.
    const land = this.vw > this.vh * 1.15, vw = this.vw, vh = this.vh;
    const sum = this.wide && !land && !$('bilan').hidden;
    if (this.creation) {
      const r = $('perso-panneau').getBoundingClientRect(), cote = r.left > 40, zone = cote ? [70, vh - 16, r.left] : [64, r.top - 6, vw], vise = [Math.max((this.pres ? 3.2 : 4.3) / (zone[1] - zone[0]), (this.pres ? 3.2 : 2.9) / zone[2]), (zone[0] + zone[1]) / 2, zone[2] / 2, this.pres ? -.1 : -.55], f = this.cadre ||= [...vise], k = reduceMotion ? 1 : 1 - Math.exp(-dt * 7);
      vise.forEach((v, i) => { f[i] += (v - f[i]) * k; }); this.frame(this.cam, this.yaw, f[0] * vh, .1, f[3], .7); this.cam.setViewOffset(vw, vh, vw / 2 - f[2], vh / 2 - f[1], vw, vh);
    } else if (this.wide && !sum) { this.frame(this.cam, this.yaw, land ? 5.6 : 8.6, 4.2, -.65); this.cam.setViewOffset(vw, vh, land ? vw * .2 : 0, land ? 0 : vh * .16, vw, vh); }
    else {
      const mix = document.querySelector('.melange'), side = mix && land, bas = mix ? mix.getBoundingClientRect() : $('plateau').getBoundingClientRect(), open = !$('atelier').hidden;
      if (open) { const top = vw > 900 ? 24 : $('jauge').parentElement.getBoundingClientRect().bottom + 14, bot = side ? vh - 24 : (bas.height > 10 ? bas.top : $('at-fin').getBoundingClientRect().top) - 12; this.fit = [top, Math.max(bot, top + 120), side ? vw - bas.width - 30 : vw]; }
      if (sum) this.fit = [14, $('bilan').getBoundingClientRect().top - 8, vw];
      const [t, b, w] = this.fit || [20, vh - 20, vw], upp = Math.max((sum ? 2.9 : 3.25) / (b - t), 3.8 / w); this.smoothFit ||= [upp, (t + b) / 2, w / 2];
      const f = this.smoothFit, k = reduceMotion ? 1 : 1 - Math.exp(-dt * 7); [upp, (t + b) / 2, w / 2].forEach((v, i) => { f[i] += (v - f[i]) * k; });
      this.elev = lerp(this.elev ?? 1.5, this.tool === 'ciseaux' ? .1 : this.tool === 'tondeuse' ? 2.6 : 1.5, k);
      this.frame(this.cam, this.yaw, f[0] * vh / this.zoom, .1, -.22, this.elev, this.pitch); this.cam.setViewOffset(vw, vh, vw / 2 - f[2] - this.pan[0], vh / 2 - f[1] - this.pan[1], vw, vh);
    }
    this.cam.updateProjectionMatrix();
    this.light(this.yaw); this.vp = (this._vp ||= new THREE.Matrix4()).multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse); this.dir = (this._d ||= new THREE.Vector3()).copy(this.cam.position).normalize(); this.right = { x: Math.cos(this.yaw), z: -Math.sin(this.yaw) };
    const c = this.proj([0, 0, 0]); this.cx = c[0]; this.cy = c[1]; this.unit = Math.abs(this.proj([0, 1, 0])[1] - c[1]);
    if (this.phase && !this.locked) { if (this.ptr.down && this.phase.tick) { // on suit tout le trajet du doigt, même rapide
        const P = this.ptr, x = P.x, y = P.y, lx = P.lx ?? x, ly = P.ly ?? y, n = clamp(Math.ceil(Math.hypot(x - lx, y - ly) / (this.unit * .22)), 1, 8);
        for (let k = 1; k <= n; k++) { P.x = lerp(lx, x, k / n); P.y = lerp(ly, y, k / n); this.phase.tick(dt * Math.min(1, 2 / n)); }
        P.lx = P.x = x; P.ly = P.y = y;
      } this.tech.update(dt); this.pret(this.progress() >= (this.phase.atEnd ?? 9)); }
    for (let i = 0; i < H.n; i++) { if (H.wind[i] > .01) { H.wind[i] *= Math.exp(-dt * 3); if (H.wind[i] < .02) H.wind[i] = 0; H.touch(i); } if (H.heat[i] > 0) H.heat[i] = Math.max(0, H.heat[i] - dt * .45); }
    if (this.foam) { this.foam.visible = H.avg('foam') > .001; if (this.foam.visible) this.drawFoam(); }
    if (this.party && Math.random() < dt * 30) this.bits.add({ x: rand(-3, 3), y: 2.8, z: rand(-1, 2), c: [[1, .3, .4], [1, .75, .2], [.25, .7, .9], [.4, .8, .35]][Math.random() * 4 | 0], g: 1.3, vy: -.6, s: .55, sz: .3, life: 3.5 });
    if (this.wide) a.update(dt); else { const t = a.t += dt, b = t % 3.7 < .13; if (b !== !!a.blinking || a.mouth) { a.blinking = b; a.mouth = 0; a.redraw(); } H.update(dt); a.arms.forEach(x => x.rotation.x = 0); }
    this.bits.update(dt); this.drops.update(dt);
    this.renderer.render(this.scene, this.cam);
  }
}
