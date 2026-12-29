// Les soins au clavier. Chaque outil a son propre geste : couper au bon moment, taper une
// suite de flèches, relâcher la tondeuse à la bonne hauteur, garder l'eau tiède…
// On travaille une section de la tête à la fois : il y en a huit, une tous les 45°.
import { GUARDS, BINS, MAXL } from './hair.js?v=19';
import { $, el } from './ui.js?v=19';
import { play, loop } from './audio.js?v=19';
import { clamp, lerp, rand, pick } from './util.js?v=19';

const Q = Math.PI / 4, FLECHES = { gauche: '←', droite: '→', haut: '↑', bas: '↓' }, SENS = { gauche: [-1, 0], droite: [1, 0], haut: [0, 1], bas: [0, -1] };
const arc = k => { const a = (k - .43) * Q, b = (k + .43) * Q, p = (t, r) => `${(Math.sin(t) * r).toFixed(1)} ${(Math.cos(t) * r).toFixed(1)}`; return `M${p(a, 40)}A40 40 0 0 0 ${p(b, 40)}L${p(b, 25)}A25 25 0 0 1 ${p(a, 25)}Z`; };

export class Techniques {
  constructor(at) {
    this.at = at; this.actif = false; this.phase = null; this.dir = {};
    const b = this.boite = el('div'); b.id = 'geste'; b.hidden = true;
    b.innerHTML = `<svg class="g-tour" viewBox="-46 -46 92 92" role="img" aria-label="Sections de la tête"><circle r="45" fill="#fffaf0"/><g>${[...Array(8)].map((_, k) => `<path d="${arc(k)}"/>`).join('')}<circle r="17" fill="#f6cba6"/><path class="g-nez" d="M-4 15 0 23 4 15Z"/></g></svg><div class="g-fil"></div><div class="g-jauge"><i class="g-bien"></i><i class="g-zone"></i><b></b></div><div class="g-suite"></div><p class="g-mot" role="status"></p>`;
    $('atelier').append(b); const q = s => b.querySelector(s); this.tour = q('g'); this.arcs = [...b.querySelectorAll('g path')].slice(0, 8); this.fil = q('.g-fil'); this.jauge = q('.g-jauge'); this.bien = q('.g-bien'); this.zone = q('.g-zone'); this.cur = q('.g-jauge b'); this.suiteEl = q('.g-suite'); this.motEl = q('.g-mot');
  }
  get H() { return this.at.hair; }
  // Quel geste pour l'outil en main ?
  get geste() {
    const f = this.phase; if (!f) return null; if (this.libre) return 'libre'; if (f.coupe) return f.coupe.guard() >= 0 ? 'tondeuse' : this.effile ? 'effiler' : 'moment';
    return { mains: 'masser', douche: 'rincer', sechoir: 'secher', pinceau: 'peindre', peigne: 'fondre', bigoudi: 'fondre', flacon: 'fondre', derouler: 'fondre', blaireau: 'fondre', rasoir: 'fondre', lisseur: 'fer', boucle: 'fer' }[f.tool] || null;
  }
  debut(phase) {
    this.phase = phase; this.libre = false; this.effile = false; this.tenu = false; this.dir = {}; this.t = 0; this.ph = 1.2; this.serie = 0; this.suite = null; this.temp = .7; this.derive = rand(6); this.chaud = 0; this.dernier = null; this.fait = Array(8).fill(1); this.vu = 0; this.sens = 1; this.avance = 0; this.sur = 0; this.mot('');
    if (!this.geste) return; this.secteurs(); if (phase.coupe) this.depart = this.surplus(); if (phase.tool === 'sechoir') this.nouvelleSuite(4);
    if (phase.tool === 'pinceau') this.pointes = !this.H.meches && this.H.dyeT.some(v => v < .5); if (this.geste === 'fer') { this.c0 = Float32Array.from(this.H.curl); this.k0 = Float32Array.from(this.H.coil); }
    this.bilan(true); this.suivant(.7);
  }
  // Rien à peindre dans cette section : on passe à la suivante.
  peindreDebut() { if (this.fait[this.k] > .985) { this.mot('Rien à faire ici'); this.suivant(.2); return false; } }
  fin() { this.lacher(); this.phase = null; this.boite.hidden = true; }
  montrer(oui) { this.actif = oui; if (!oui) { this.lacher(); this.libre = false; this.dir = {}; this.boite.hidden = true; } }
  lacher() { if (this.libre && this.tenu) { this.at.ptr.down = false; this.phase?.up?.(); } if (this.tenu) for (const k of ['tondeuse', 'eau', 'fer']) loop(k, false); this.tenu = false; }

  // ---- Sections : chaque mèche appartient à celle où on la voit pendre.
  secteurs() {
    const H = this.H, p = [0, 0, 0]; this.S = new Uint8Array(H.n); this.L = Array.from({ length: 8 }, () => []);
    for (let i = 0; i < H.n; i++) { const g = H.tGuard[i] >= 0 && this.phase.coupe; if (g) p.splice(0, 3, ...H.root(i).n); else H.at(i, Math.min(H.len[i], this.phase.coupe ? H.tLen[i] : 9) * H.shrink(i) * (this.phase.coupe ? 1 : .6), p); const k = ((Math.round(Math.atan2(p[0], p[2]) / Q) % 8) + 8) % 8; this.S[i] = k; this.L[k].push(i); }
  }
  get k() { return ((Math.round(this.at.yawT / Q) % 8) + 8) % 8; }
  get ici() { return this.L[this.k]; }
  get large() { const k = this.k; return [...this.L[(k + 7) % 8], ...this.L[k], ...this.L[(k + 1) % 8]]; } // la tondeuse couvre trois sections
  surplus() { const H = this.H, s = Array(8).fill(0); for (let i = 0; i < H.n; i++) s[this.S[i]] += Math.max(0, H.len[i] - H.tLen[i] - .015); return s; }
  bilan(force) { // avancement de chaque section
    const now = performance.now(); if (!force && now - this.vu < 160) return; this.vu = now; const H = this.H, f = this.phase; let v;
    if (f.coupe) { const s = this.surplus(); v = s.map((x, k) => this.depart[k] < .25 ? (x < .25 ? 1 : 0) : 1 - x / this.depart[k]); }
    else v = this.L.map(l => { if (!l.length) return 1; let t = 0, n = 0; for (const i of l) {
      if (f.part) { const q = f.part(i); if (q !== undefined) { t += q; n++; } } else if (f.tool === 'mains') { t += H.foam[i]; n++; } else if (f.tool === 'douche') { t += 1 - H.foam[i]; n++; } else if (f.tool === 'sechoir') { t += 1 - H.wet[i]; n++; }
      else if (f.tool === 'pinceau') { for (let b = 0; b < BINS; b++) { if (b * MAXL / BINS > H.len[i] - .02 && b > 0) break; if (H.dyeT[i * BINS + b] > .5) { n++; t += H.dye[i * BINS + b]; } } }
      else { n++; t += f.tool === 'boucle' ? (H.curl[i] - this.c0[i]) / (.95 - this.c0[i]) : this.c0[i] + this.k0[i] < .02 ? 1 : 1 - (H.curl[i] + H.coil[i]) / (this.c0[i] + this.k0[i]); } }
    return n ? t / n : 1; });
    this.fait = v.map(x => clamp(x)); const ici = this.k, tond = this.geste === 'tondeuse'; this.arcs.forEach((a, k) => { a.setAttribute('class', this.fait[k] > .93 ? 'ok' : k === ici || (tond && [1, 7].includes((k - ici + 8) % 8)) ? 'ici' : ''); });
    if (f.coupe) { const besoin = new Set((tond ? this.large : this.ici).filter(i => H.len[i] > H.tLen[i] + .05).map(i => H.tGuard[i])); [...$('plateau').children].forEach((b, n) => b.classList.toggle('besoin', besoin.has(n - 1))); }
  }
  // Section finie : on tourne vers la prochaine qui a encore besoin de nous.
  suivant(delai = .35) { this.bilan(true); if (this.fait[this.k] <= .93 || this.fait.every(v => v > .93)) return; this.avance = this.avance > 0 ? Math.min(this.avance, delai) : delai; }
  tourner() { for (let n = 1; n <= 4; n++) for (const s of [this.sens, -this.sens]) if (this.fait[((this.k + n * s) % 8 + 8) % 8] <= .93) { this.sens = s; this.at.yawT = (Math.round(this.at.yawT / Q) + n * s) * Q; this.at.tourne(); this.bilan(true); return; } }
  mot(t, cls = '') { this.motEl.textContent = t; this.motEl.className = 'g-mot ' + cls; if (t) { void this.motEl.offsetWidth; this.motEl.classList.add('pop'); } this.motT = 1.3; }
  bravo() { this.serie++; this.mot(this.serie > 2 ? `Parfait ! ×${this.serie}` : 'Parfait !', 'or'); play('etape'); }
  rate(t) { this.serie = 0; this.mot(t, 'non'); play('bof'); }
  tol() { return (this.at.opts?.golden ? .13 : .1) + .015 * ((this.at.opts?.niv || 1) - 1); }

  // ---- Touches : `t` vaut gauche, droite, haut, bas, action… Renvoie true si le geste s'en sert.
  touche(t, bas) {
    const g = this.geste, A = this.at; if (!g || A.locked) return false;
    if (g === 'libre') { if (t !== 'action') return false; if (bas && !this.tenu) { this.tenu = true; A.ptr.lx = A.ptr.ly = undefined; A.ptr.down = true; A.doigt = false; this.phase.down?.(); this.phase.touch?.(); } else if (!bas && this.tenu) this.lacher(); return true; }
    if (g === 'rincer' && (t === 'haut' || t === 'bas')) { this.dir[t] = bas; return true; }
    if (!bas) { if (t === 'action' && this.tenu) { this.tenu = false; this[g + 'Fin']?.(); } return t === 'action'; }
    if (this.tenu && FLECHES[t]) return true;
    if (g === 'masser' && (t === 'gauche' || t === 'droite')) { this.at.retenir(); this.masser(t); return true; }
    if (g === 'fondre' && (t === 'haut' || t === 'bas')) { this.at.retenir(); this.peigner(t); return true; }
    if (this.suite && FLECHES[t]) { if (g === 'secher') this.at.retenir(); this.fleche(t); return true; }
    if (t !== 'action') return false;
    if (g === 'masser') { this.mot('Alterne ← et →'); return true; } if (g === 'fondre') { this.mot('Alterne ↑ et ↓'); return true; } if (g === 'secher') { this.mot('Suis les flèches'); return true; }
    if (g === 'moment') this.couper(); else if (g === 'effiler') { if (!this.suite && this.reste(-1)) this.nouvelleSuite(4); } else { this.tenu = true; if (g !== 'tondeuse') this.at.retenir(); if (this[g + 'Debut']?.() === false) { this.tenu = false; if (g !== 'tondeuse') this.at.undo.pop(); } }
    return true;
  }
  // Y a-t-il de quoi faire ici avec les ciseaux ?
  reste() {
    const H = this.H, r = this.ici.filter(i => H.len[i] > H.tLen[i] + .03); if (r.some(i => H.tGuard[i] < 0)) return true;
    if (r.length) this.mot('Ici, prends la tondeuse'); else { this.mot('Rien à couper ici'); this.suivant(.2); } return false;
  }

  // Ciseaux : appuyer quand la ligne passe sur le trait à couper.
  couper() {
    if (!this.reste()) return; const H = this.H, e = this.ecart, t = this.tol(), a = Math.abs(e); this.phase.down(); $('outil').classList.add('clac'); setTimeout(() => $('outil').classList.remove('clac'), 170); let n = 0;
    for (const i of this.ici) { if (H.tGuard[i] >= 0) continue; const L = Math.max(.06, H.tLen[i] + (a < t ? 0 : a < t * 2 ? e * .35 : e)); if (H.len[i] > L + .015) { this.phase.coupe.scrap(i, L); H.len[i] = L; H.touch(i); n++; } }
    play('snip'); if (a < t) this.bravo(); else if (a < t * 2) { this.serie = 0; this.mot('Bien !', 'oui'); } else if (e < 0) { this.rate('Trop court !'); this.at.actor.setMood('surprise'); this.humeur = 1.2; } else { this.serie = 0; this.mot(n ? 'Encore un peu' : 'Trop long, attends la ligne'); }
    this.suivant();
  }
  // Effilage et séchage : suites de flèches.
  nouvelleSuite(n) { this.suite = Array.from({ length: n }, () => pick(Object.keys(FLECHES))); this.pas = 0; this.chrono = this.duree = 4 + .4 * ((this.at.opts?.niv || 1) - 1); if (this.geste === 'effiler') { this.phase.down(); this.faux = 0; } this.dessineSuite(); }
  dessineSuite(faux) { this.suiteEl.replaceChildren(...(this.suite || []).map((f, i) => el('kbd', i < this.pas ? 'fait' : i === this.pas ? faux ? 'ici faux' : 'ici' : '', FLECHES[f]))); }
  fleche(t) {
    const bon = t === this.suite[this.pas], H = this.H;
    if (this.geste === 'secher') {
      if (!bon) { this.serie = 0; this.dessineSuite(true); play('tap'); return; } const [x, y] = SENS[t], r = this.at.right, d = this.at.dir; H.windDir = [r.x * x - d.x * .35, y * .7, r.z * x - d.z * .35]; loop('sechoir', true); this.souffle = .45; this.vers = [x, y];
      for (const i of this.ici) { H.wind[i] = 1; H.wet[i] = Math.max(0, H.wet[i] - .5); H.touch(i); } this.serie++; if (this.serie % 5 === 0) this.mot(`×${this.serie}`, 'or'); play('pop'); this.suite.shift(); this.suite.push(pick(Object.keys(FLECHES))); this.dessineSuite(); this.suivant(.01); return;
    }
    const l = this.ici.filter(i => H.tGuard[i] < 0);
    if (!bon) { this.faux++; this.chrono -= .5; this.dessineSuite(true); play('aie'); for (const i of l) if (Math.random() < .07) { const L = Math.max(.06, H.tLen[i] - .13); if (H.len[i] > L) { this.phase.coupe.scrap(i, L); H.len[i] = L; H.touch(i); } } return; }
    const reste = this.suite.length - this.pas; this.pas++; for (const i of l) { const s = H.len[i] - H.tLen[i]; if (s < .015) continue; const L = reste === 1 ? H.tLen[i] : H.tLen[i] + s * (1 - 1 / reste) * rand(.75, 1.15); if (L < H.len[i]) { this.phase.coupe.scrap(i, L); H.len[i] = L; H.touch(i); } }
    play('snip'); $('outil').classList.toggle('clac'); this.dessineSuite(); if (this.pas === this.suite.length) { this.suite = null; if (this.faux) { this.serie = 0; this.mot('Bien !', 'oui'); } else this.bravo(); this.dessineSuite(); this.suivant(); }
  }
  // Tondeuse : elle monte tant qu'on appuie ; relâcher en haut de la zone.
  tondeuseDebut() {
    const H = this.H, g = this.len = H.sabot(this.phase.coupe.guard()); this.haut = Math.max(-9, ...this.large.filter(i => H.tLen[i] <= g + .02).map(i => H.root(i).n[1])); this.libreHaut = !this.large.some(i => H.tLen[i] > g + .02 && H.root(i).n[1] > this.haut);
    if (this.haut < -1) { this.rate('Ce sabot ne va pas ici'); return false; } if (!this.large.some(i => H.len[i] > g + .02 && H.tLen[i] <= g + .02)) { this.mot('Déjà fait ici'); this.suivant(.2); return false; }
    this.h = -.66; this.degats = 0; this.phase.down();
  }
  tondeuseFin() {
    loop('tondeuse', false); if (this.degats > 1) { this.rate('Trop haut !'); this.at.actor.setMood('surprise'); this.humeur = 1.2; } else if (this.h >= this.haut - .03) this.bravo(); else { this.serie = 0; this.mot('Un peu plus haut'); } this.suivant();
  }
  // Shampoing : alterner gauche et droite.
  masser(t) {
    if (t === this.dernier) { this.mot('Alterne ← et →'); return; } this.dernier = t; const H = this.H, A = this.at; for (let i = 0; i < H.n; i++) { const ici = this.S[i] === this.k; H.foam[i] = Math.min(1, H.foam[i] + (ici ? .36 : .03)); if (ici && H.dirt[i]) { H.dirt[i] = Math.max(0, H.dirt[i] - .4); H.touch(i); } }
    play('bulle'); const r = A.right; for (let n = 0; n < 3; n++) A.drops.add({ x: r.x * rand(-.8, .8) + A.dir.x, y: rand(-.1, .9), z: r.z * rand(-.8, .8) + A.dir.z, c: [1, 1, 1], g: -1.2, s: rand(.8, 2), vx: rand(-.6, .6), vy: rand(.3), life: 1.6 }); this.suivant(.01);
  }
  // Balayage : peigner de haut en bas pour fondre la couleur.
  peigner(t) { if (t === this.dernier) { this.mot('Alterne ↑ et ↓'); return; } this.dernier = t; for (const i of this.ici) this.phase.fondre(i, .5); play('pop'); this.suivant(.01); }
  // Fer : chauffer puis relâcher dans le vert.
  ferDebut() { if (this.fait[this.k] > .985) { this.mot('Déjà fait ici'); this.suivant(.2); return false; } this.chaud = 0; const H = this.H; this.c1 = Float32Array.from(H.curl); this.k1 = Float32Array.from(H.coil); }
  ferFin() {
    loop('fer', false); const h = this.chaud, [a, b] = this.vert(), H = this.H; this.chaud = 0; if (h < a) { this.serie = 0; this.mot('Pas assez chaud'); }
    else if (h > b) { for (const i of this.ici) { H.burn[i] = Math.min(1, H.burn[i] + (h - b) * 2.2); H.touch(i); } this.rate('Ça brûle !'); play('aie'); this.at.actor.setMood('surprise'); this.humeur = 1.2; } else this.bravo(); this.suivant();
  }
  vert() { return [.6, .8 + .03 * ((this.at.opts?.niv || 1) - 1)]; }

  // ---- Main libre : ZQSD déplace l'outil, Espace appuie.
  mainLibre(oui = !this.libre) { this.lacher(); this.libre = oui; this.suite = null; this.dessineSuite(); if (oui) { const A = this.at; A.ptr.x = A.cx + A.unit * .3; A.ptr.y = A.cy + A.unit * .5; this.curseur(0, 0); } else if (this.geste === 'secher') this.nouvelleSuite(4); }
  curseur(dx, dy) { const A = this.at; A.move({ offsetX: clamp(A.ptr.x + dx, 4, A.vw - 4), offsetY: clamp(A.ptr.y + dy, 4, A.vh - 4), pointerType: 'mouse' }); }
  technique() { if (!this.phase?.coupe) return; if (this.phase.coupe.guard() >= 0) $('plateau').children[0].click(); else this.effile = !this.effile; this.libre = false; this.suite = null; this.dessineSuite(); this.mot(this.effile ? 'Effilage' : 'Coupe nette'); }

  update(dt) {
    const A = this.at, H = this.H, g = this.geste; if (!g || !this.actif) return; this.boite.hidden = false; this.t += dt; this.bilan();
    if (this.motT > 0 && (this.motT -= dt) <= 0) this.motEl.className = 'g-mot'; if (this.humeur > 0 && (this.humeur -= dt) <= 0) A.actor.setMood('normal'); if (this.avance > 0 && !this.tenu && (this.avance -= dt) <= 0) this.tourner();
    if (this.souffle > 0 && (this.souffle -= dt) <= 0) loop('sechoir', false);
    const u = A.unit, yaw = A.yaw, face = h => { const y = clamp(h, -.99, .99), r = Math.sqrt(1 - y * y) * 1.12; return A.proj([Math.sin(yaw) * r, y, Math.cos(yaw) * r]); };
    let jauge = null, fil = null, outil = null; // jauge : [position, zone de, zone à] entre 0 (haut) et 1 (bas)
    if (g === 'libre') { const v = u * 1.9 * dt, d = this.dir; if (d.x1 || d.x2 || d.y1 || d.y2) this.curseur(((d.x2 ? 1 : 0) - (d.x1 ? 1 : 0)) * v, ((d.y2 ? 1 : 0) - (d.y1 ? 1 : 0)) * v); }
    else if (g === 'moment' || g === 'effiler') {
      if (g === 'moment') { this.ph += dt * 6.2832 / (2.3 + .25 * ((A.opts?.niv || 1) - 1)); this.ecart = .12 + .43 * Math.sin(this.ph); const t = this.tol(), f = v => (v + .31) / .86; jauge = [f(this.ecart), f(-t), f(t), f(-2 * t), f(2 * t)]; } else { this.ecart = .06; if (this.suite && (this.chrono -= dt) <= 0) { this.suite = null; this.serie = 0; this.dessineSuite(); this.mot('Trop lent !'); } if (this.suite) jauge = [1 - this.chrono / this.duree, 0, 0]; }
      const l = this.ici.filter(i => H.tGuard[i] < 0 && H.len[i] > H.tLen[i] + .03), P = [0, 0, 0], a = [0, 0], b = [0, 0]; let n = 0; for (const i of l) { const s = H.shrink(i); H.at(i, H.tLen[i] * s, P); const p = A.proj(P); H.at(i, (H.tLen[i] + .28) * s, P); const q = A.proj(P); a[0] += p[0]; a[1] += p[1]; b[0] += q[0]; b[1] += q[1]; n++; }
      if (n) { const x = a[0] / n, y = a[1] / n, dx = b[0] / n - x, dy = b[1] / n - y, e = this.ecart / .28; fil = [x + dx * e, y + dy * e, Math.atan2(dy, dx) - Math.PI / 2]; outil = [fil[0] + u * .55, fil[1]]; }
    } else if (g === 'tondeuse') {
      if (this.tenu) {
        loop('tondeuse', true); this.h += dt * .95; for (const i of this.large) { const y = H.root(i).n[1]; if (H.len[i] <= this.len + .02 || y > this.h) continue; const juste = H.tLen[i] <= this.len + .02; if (juste || (y > this.haut && this.h > y + .1)) { this.phase.coupe.scrap(i, this.len); H.len[i] = this.len; H.touch(i); if (!juste) this.degats++; } }
        const f = v => 1 - (v + .66) / 1.72; jauge = [f(this.h), this.libreHaut ? 0 : f(this.haut + .1), f(this.haut - .03)]; if (this.h > 1.06) { this.tenu = false; this.tondeuseFin(); }
      } else jauge = [1, 0, 0]; const p = face(this.tenu ? this.h : -.55); outil = [p[0], p[1]];
    } else if (g === 'masser') { const s = this.dernier === 'gauche' ? -1 : 1; this.sur += (s - this.sur) * Math.min(1, dt * 18); outil = [A.cx + this.sur * u * .5, A.cy - u * .35]; }
    else if (g === 'fondre') { const s = this.dernier === 'haut' ? -1 : 1; this.sur += (s - this.sur) * Math.min(1, dt * 18); outil = [A.cx + u * .1, A.cy + this.sur * u * .45]; }
    else if (g === 'rincer') {
      this.temp = clamp(this.temp + dt * ((Math.sin(this.t * .9 + this.derive) + Math.sin(this.t * 2.1 + this.derive * 2) * .6) * .5 + (this.dir.haut ? 1.3 : 0) - (this.dir.bas ? 1.3 : 0)), -1, 1); const bon = Math.abs(this.temp) < .34; jauge = [(1 - this.temp) / 2, .33, .67]; outil = [A.cx + Math.sin(this.t * 4) * u * .3, A.cy - u * .75];
      if (this.tenu) {
        loop('eau', true); for (let i = 0; i < H.n; i++) if (H.foam[i] > 0) H.foam[i] = Math.max(0, H.foam[i] - dt * (this.S[i] === this.k ? bon ? 2.4 : .5 : .12)); if (!bon && Math.abs(this.temp) > .62 && this.motT <= 0) { this.mot(this.temp > 0 ? 'Trop chaud !' : 'Trop froid !', 'non'); A.actor.setMood('surprise'); this.humeur = .8; }
        const r = A.right; for (let n = 0; n < 3; n++) { const x = rand(-.5, .5) + Math.sin(this.t * 4) * .3; A.drops.add({ x: r.x * x + A.dir.x * 1.1, y: rand(.5, .9), z: r.z * x + A.dir.z * 1.1, c: this.temp > .34 ? [1, .6, .5] : this.temp < -.34 ? [.35, .5, 1] : [.45, .8, 1], s: rand(.6, 1.1), sy: 2.2, sp: 0, rx: 0, rz: 0, vy: -1.5, life: .7 }); } this.finSection();
      }
    } else if (g === 'secher') { const [x, y] = this.vers || [0, 0]; outil = [A.cx - x * u * 1.1, A.cy + y * u * .9 + (x ? 0 : y ? 0 : u)]; }
    else if (g === 'peindre') {
      const P = [0, 0, 0]; if (this.kb !== this.k || this.basY === undefined) { this.kb = this.k; this.basY = 9; for (const i of this.ici) { H.at(i, H.len[i] * H.shrink(i), P); this.basY = Math.min(this.basY, P[1]); } this.basY = Math.min(.3, this.basY) - .05; }
      const top = 1.15, bas = this.basY, d = (top - bas); this.ph = (this.ph + dt / 1.5) % 2; const p = this.ph < 1 ? this.ph : 2 - this.ph, y = top - d * p; jauge = [p, this.pointes ? (top - .25) / d : 0, 1]; const q = A.proj([Math.sin(yaw) * 1.15, y, Math.cos(yaw) * 1.15]); fil = [A.cx, q[1], 0]; outil = [A.cx + u * .35, q[1]];
      if (this.tenu) {
        let bave = 0; for (const i of this.ici) { const sh = H.shrink(i); for (let b = 0; b < BINS; b++) { const s = (b + .5) * MAXL / BINS, k = i * BINS + b; if (b && b * MAXL / BINS > H.len[i]) break; if (H.dye[k] >= 1) continue; H.at(i, Math.min(s, H.len[i]) * sh, P); if (Math.abs(P[1] - y) > .2) continue; if (H.dyeT[k] > .5) H.dye[k] = 1; else if (P[1] > .42 && !H.meches) { H.dye[k] = 1; bave++; } else continue; if (s > H.len[i] - .25) for (let n = b + 1; n < BINS; n++) H.dye[i * BINS + n] = 1; H.touch(i); } }
        if (bave > 2 && this.motT <= 0) this.mot('Seulement les pointes !', 'non'); if (Math.random() < dt * 6) play('bulle'); this.finSection();
      }
    } else if (g === 'fer') {
      const [a, b] = this.vert(); jauge = [1 - this.chaud, 1 - b, 1 - a]; const p = face(lerp(.7, -.5, this.chaud)); outil = [p[0] + u * .2, p[1]];
      if (this.tenu) {
        loop('fer', true); this.chaud += dt / 1.7; const k = clamp(this.chaud / a), but = this.phase.tool === 'boucle'; for (const i of this.ici) { H.curl[i] = lerp(this.c1[i], but ? Math.max(.95, this.c1[i]) : 0, k); if (!but) H.coil[i] = lerp(this.k1[i], 0, k); H.touch(i); }
        if (this.chaud > b && Math.random() < dt * 25) A.drops.add({ x: A.dir.x * 1.2, y: rand(-.3, .5), z: A.dir.z * 1.2, c: [.4, .38, .4], g: -1.5, s: rand(2.5, 5), vx: rand(-.3, .3), life: 1.2 }); if (this.chaud >= 1) { this.tenu = false; this.ferFin(); }
      }
    }
    this.dessine(jauge, fil, outil, g);
  }
  finSection() { this.bilan(); if (this.fait[this.k] > .985 && this.avance <= 0) this.suivant(.01); if (this.avance > 0) { this.avance = 0; this.tourner(); } }
  dessine(j, fil, outil, g) {
    const A = this.at, u = A.unit, h = clamp(u * 2.1, 120, 330), st = (e, x, y) => { e.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`; };
    this.boite.style.setProperty('--h', h + 'px'); this.tour.setAttribute('transform', `rotate(${(A.yaw * 180 / Math.PI).toFixed(1)})`); st(this.boite.firstChild, clamp(A.cx - u * 2.2 - 60, 10, A.vw), Math.max($('jauge').parentElement.getBoundingClientRect().bottom + 12, A.cy - u * .9));
    this.jauge.hidden = !j; if (j) { st(this.jauge, Math.min(A.vw - 46, A.cx + u * 1.75), A.cy - h / 2); const z = (e, a, b) => { e.hidden = !(b > a); e.style.top = clamp(a) * 100 + '%'; e.style.height = (clamp(b) - clamp(a)) * 100 + '%'; }; z(this.zone, j[1], j[2]); z(this.bien, j[3], j[4]); this.cur.style.top = clamp(j[0]) * 100 + '%'; }
    this.fil.hidden = !fil; if (fil) { st(this.fil, fil[0], fil[1]); this.fil.style.width = u * 1.7 + 'px'; this.fil.style.rotate = `${fil[2]}rad`; this.fil.classList.toggle('vise', g === 'moment' && Math.abs(this.ecart) < this.tol()); }
    st(this.suiteEl, A.cx, A.cy - u * 1.05); st(this.motEl, A.cx, A.cy - u * .3); const o = $('outil'); if (g !== 'libre') { o.hidden = !outil; if (outil) st(o, outil[0], outil[1]); } else o.hidden = false;
  }

  conseil() {
    return { moment: 'Une ligne va et vient sur les mèches. Appuie sur Espace quand elle passe sur la limite du rose : elle devient verte.', effiler: 'Lance l\'effilage, puis tape les flèches dans l\'ordre. Chaque bonne touche allège les mèches.', tondeuse: 'Prends le sabot de la couleur des mèches. Maintiens Espace : la tondeuse monte. Relâche dans le vert !',
      masser: 'Appuie tour à tour sur ← et → pour faire mousser.', fondre: `Appuie tour à tour sur ↑ et ↓ pour ${this.phase?.pour || 'peigner et fondre la couleur'}.`, rincer: 'Maintiens Espace pour rincer, et corrige la température avec ↑ et ↓.', secher: 'Souffle dans le sens des flèches affichées.', peindre: this.pointes ? 'Le pinceau monte et descend. Maintiens Espace seulement sur les pointes.' : 'Le pinceau monte et descend. Maintiens Espace pour colorer la section.',
      fer: 'Maintiens Espace pour chauffer la mèche, relâche dans le vert. Trop tard, ça brûle !', libre: 'Déplace l\'outil avec Z, Q, S, D et maintiens Espace pour t\'en servir.' }[this.geste] || '';
  }
  // Ce qu'on affiche dans l'aide.
  aides() {
    const g = this.geste, tete = [['← → ↑ ↓'], 'Tourner autour'], fin = [[['Entrée'], 'Terminer']]; if (!g) return fin;
    const quoi = { libre: [[['Z Q S D'], 'Bouger l\'outil'], [['Espace'], 'Appuyer (maintenir)'], [['F'], 'Reprendre la technique']], moment: [[['Espace'], 'Couper quand la ligne est verte'], [['T'], 'Technique : effilage']], effiler: this.suite ? [[['← → ↑ ↓'], 'Suis la suite !']] : [[['Espace'], 'Lancer l\'effilage'], [['T'], 'Technique : coupe nette']],
      tondeuse: [[['Espace'], 'Maintenir, relâcher dans le vert'], [['T'], 'Reprendre les ciseaux']], masser: [[['←', '→'], 'Alterner pour mousser']], fondre: [[['↑', '↓'], `Alterner pour ${(this.phase.pour || 'peigner').split(' ')[0]}`]], rincer: [[['Espace'], 'Maintenir pour rincer'], [['↑', '↓'], 'Garder l\'eau tiède']], secher: [[['← → ↑ ↓'], 'Suivre les flèches']],
      peindre: [[['Espace'], this.pointes ? 'Maintenir dans la zone verte' : 'Maintenir pour peindre']], fer: [[['Espace'], 'Chauffer, relâcher dans le vert']] }[g] || [];
    return [...quoi, ...(this.phase.coupe && g !== 'libre' ? [[['1', `${[...$('plateau').children].filter(b => !b.hidden).length}`], 'Outils']] : []), ...(['masser', 'secher'].includes(g) || this.suite ? [] : g === 'rincer' ? [[['←', '→'], 'Tourner autour']] : [tete]), ...(g === 'libre' ? [] : [[['F'], 'Main libre']]), [['Retour'], 'Annuler le geste'], ...fin];
  }
}
