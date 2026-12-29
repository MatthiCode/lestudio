// La permanente : enrouler sur les bigoudis, mettre la lotion, laisser poser sous le casque,
// rincer, puis dérouler. Ces méthodes s'ajoutent à l'atelier.
import * as THREE from '../vendor/three.module.min.js';
import { PERMS, BIGOUDIS } from './data.js?v=15';
import { clamp, lerp, rand, lin, reduceMotion } from './util.js?v=15';
import { $, el, icon } from './ui.js?v=15';
import { play, loop } from './audio.js?v=15';

const M4 = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), P = new THREE.Vector3();
const COURT = .24; // en dessous, la mèche est trop courte pour un bigoudi
// Une mèche dessinée, de lisse (0) à très serrée (1).
const meche = (u, trop) => { let d = 'M0 0'; const n = 60, w = lerp(.5, 7.5, u), a = u < .04 ? 0 : lerp(5, 9, Math.min(1, u * 2)); for (let i = 1; i <= n; i++) { const t = i / n; d += `L${(Math.sin(t * w * 6.283) * a * Math.min(1, t * 5) + (trop ? Math.sin(i * 7.7) * 3 : 0)).toFixed(1)} ${(t * 54).toFixed(1)}`; } return d; };

export const permanente = {
  // Un bigoudi pour un petit groupe de mèches voisines.
  poserRouleaux() {
    const H = this.hair, A = this.groupes = []; this.groupe = new Int16Array(H.n).fill(-1);
    for (let i = 0; i < H.n; i++) { if (H.len[i] < COURT) continue; const r = H.root(i).n; if (!A.some(g => Math.hypot(g.n[0] - r[0], g.n[1] - r[1], g.n[2] - r[2]) < .33)) A.push({ n: r, l: [], pop: 0 }); }
    for (let i = 0; i < H.n; i++) { if (H.len[i] < COURT) continue; const r = H.root(i).n; let b = 0, m = 9; A.forEach((g, k) => { const d = Math.hypot(g.n[0] - r[0], g.n[1] - r[1], g.n[2] - r[2]); if (d < m) { m = d; b = k; } }); this.groupe[i] = b; A[b].l.push(i); }
    if (!this.rouleaux) { const g = new THREE.CapsuleGeometry(1, 1.6, 4, 12).rotateZ(Math.PI / 2); this.rouleaux = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: '#fff', roughness: .55 }), 240); this.rouleaux.frustumCulled = false; this.scene.add(this.rouleaux); const c = new THREE.Color(1, 1, 1); for (let i = 0; i < 240; i++) this.rouleaux.setColorAt(i, c); }
    this.rouleaux.visible = true; this.rouleaux.count = Math.min(240, A.length); this.drawRouleaux(0);
  },
  drawRouleaux(dt) {
    const H = this.hair, m = this.rouleaux, c = this._cr ||= new THREE.Color(); if (!this.groupes) return;
    this.groupes.slice(0, 240).forEach((g, k) => {
      let q = 0; const t = [0, 0, 0]; for (const i of g.l) { q += H.roule[i]; if (H.roule[i] > .2) t[H.taille[i] | 0]++; } q /= g.l.length; const s = t.indexOf(Math.max(...t)), B = BIGOUDIS[s]; g.pop += ((q > .35 ? 1 : 0) - g.pop) * (reduceMotion ? 1 : Math.min(1, dt * 14)); const f = g.pop * (1 + Math.sin(g.pop * 3.14) * .25);
      Z.set(g.n[0], g.n[1] * .9, g.n[2]).normalize(); X.set(g.n[2], 0, -g.n[0]); if (X.lengthSq() < .02) X.set(1, 0, 0); X.normalize(); Y.crossVectors(Z, X).normalize(); X.crossVectors(Y, Z).normalize(); const r = B.r * f, d = 1.1 + B.r * .8;
      P.set(g.n[0], g.n[1], g.n[2]).multiplyScalar(d); M4.makeBasis(X.clone().multiplyScalar(.095 * f + r * .35), Y.clone().multiplyScalar(r), Z.clone().multiplyScalar(r)).setPosition(P); m.setMatrixAt(k, M4); m.setColorAt(k, c.set(B.color));
    });
    m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true;
  },
  // Le casque qui chauffe pendant la pose.
  casque(oui) {
    if (!this.cloche && oui) { const g = this.cloche = new THREE.Group(), v = new THREE.MeshStandardMaterial({ color: '#ffc7d2', transparent: true, opacity: .34, roughness: .2, side: 2, depthWrite: false }); const d = new THREE.Mesh(new THREE.SphereGeometry(1.62, 32, 16, 0, 6.2832, 0, Math.PI * .5), v), t = new THREE.Mesh(new THREE.TorusGeometry(1.62, .09, 10, 48).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#ef7d8e', roughness: .5 })), b = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 10), t.material); b.position.y = 1.66; d.renderOrder = 3; g.add(d, t, b); this.scene.add(g); }
    if (this.cloche) { this.cloche.visible = oui; this.cloche.position.y = 2.6; }
  },

  async permanente(order) {
    const H = this.hair, sorte = PERMS[order.perm] || PERMS.volume, bon = sorte.bigoudi, title = sorte.name, steps = ['Enrouler', 'Lotion', 'Pose', 'Rincer', 'Dérouler']; H.guide = false; H.roule.fill(0); H.taille.fill(0); this.poserRouleaux(); H.touchAll();
    const prises = [...Array(H.n).keys()].filter(i => this.groupe[i] >= 0), prise = i => this.groupe[i] >= 0, moy = f => { let t = 0; for (const i of prises) t += f(i); return prises.length ? t / prises.length : 1; }, viser = (i, p) => H.at(i, H.len[i] * .5 * H.shrink(i), p), B = BIGOUDIS[bon];
    // 1. Les bigoudis : la bonne taille donne la bonne boucle.
    this.ui({ title, tip: `Pour une permanente ${sorte.nom}, prends les ${B.dit}. Passe sur les mèches pour les enrouler.`, steps, step: 0 });
    let main = 1; const tray = $('plateau'), sel = k => { main = k; this.setTool('bigoudi', { '--bigoudi': BIGOUDIS[k].color }); [...tray.children].forEach((b, n) => b.setAttribute('aria-pressed', n === k)); };
    BIGOUDIS.forEach((b, k) => { const o = el('button', 'outil-btn'); o.style.setProperty('--c', b.color); o.append(icon('bigoudi'), el('span', 'lib', b.name)); o.onclick = () => { play('tap'); sel(k); }; tray.append(o); }); sel(1);
    const part = i => prise(i) ? H.roule[i] * (H.taille[i] === bon ? 1 : .4) : undefined, rouler = (i, q) => { if (!prise(i)) return; if (H.taille[i] !== main) { H.taille[i] = main; H.roule[i] = Math.min(H.roule[i], .5); } if (H.roule[i] < 1) { const avant = H.roule[i]; H.roule[i] = Math.min(1, avant + q); if (avant < .9 && H.roule[i] >= .9 && Math.random() < .2) play('pop'); H.touch(i); } };
    const tour = await this.run({ atEnd: .985, tool: 'bigoudi', vars: { '--bigoudi': BIGOUDIS[main].color }, part, fondre: rouler, pour: 'enrouler les mèches', value: () => moy(part) / .97, manque: (i, p) => { if (!prise(i) || part(i) > .85) return; viser(i, p); return -1; }, end: () => this.finGuide(),
      tick: dt => this.brush(this.doigt ? .4 : .32, -.3, i => { rouler(i, dt * 7); return false; }) });
    // 2. La lotion
    H.foam.fill(0); this.makeFoam(); this.foam.material.color.set('#c9f0e4');
    this.ui({ title, tip: 'Mouille bien chaque bigoudi avec la lotion. Une mèche oubliée resterait raide !', steps, step: 1 }); const f = i => prise(i) ? Math.min(1, H.foam[i] / .7) : undefined, mouiller = (i, q) => { if (prise(i)) H.foam[i] = Math.min(.75, H.foam[i] + q); };
    const lotion = await this.run({ tool: 'flacon', atEnd: .985, part: f, fondre: mouiller, pour: 'verser la lotion', value: () => moy(f) / .97, manque: (i, p) => { if (!prise(i) || f(i) > .8) return; viser(i, p); return -1; }, end: () => this.finGuide(),
      tick: dt => { this.brush(this.doigt ? .42 : .34, -.35, i => { mouiller(i, dt * 5); return false; }); const p = this.hit(); this.drops.add({ x: p[0], y: p[1] + .15, z: p[2], c: [.55, .9, .8], s: rand(.5, .9), vy: -.6, life: .6 }); if (Math.random() < dt * 8) play('goutte'); } });
    // 3. La pose, sous le casque
    const juste = await this.minuterie(sorte, title, steps);
    // 4. Rincer
    const f0 = Float32Array.from(H.foam); let n0 = 0; for (const v of f0) n0 += v; this.foam.material.color.set('#fff'); this.ui({ title, tip: 'Rince la lotion sans enlever les bigoudis.', steps, step: 3 });
    const rince = await this.run({ tool: 'douche', atEnd: .995, value: () => { if (!n0) return 1; let t = 0; for (const v of H.foam) t += v; return (1 - t / n0) / .98; }, part: i => f0[i] > .05 ? 1 - H.foam[i] / f0[i] : undefined, manque: (i, p) => { if (H.foam[i] < .1) return; viser(i, p); return -1; }, tick: dt => this.arroser(dt), end: () => { H.foam.fill(0); this.drawFoam(); this.finGuide(); } });
    // 5. Dérouler : la boucle apparaît, plus ou moins réussie.
    const force = clamp(juste.u / sorte.pose), trop = clamp((juste.u - sorte.pose - .06) * 2.2), c0 = Float32Array.from(H.curl), k0 = Float32Array.from(H.coil), r0 = Float32Array.from(H.roule), but = i => { const q = r0[i] * (.35 + .65 * Math.min(1, f0[i] / .7)) * force, t = PERMS[['souple', 'volume', 'serree'][H.taille[i] | 0]]; return [lerp(c0[i], t.curl, q), lerp(k0[i], Math.min(1, t.coil + trop * .5), q)]; };
    const fin = prises.map(but), cible = new Map(prises.map((i, k) => [i, fin[k]])), derouler = (i, q) => { if (!prise(i) || H.roule[i] <= 0) return; const r = H.roule[i] = Math.max(0, H.roule[i] - q), k = r0[i] ? 1 - r / r0[i] : 1, [c, o] = cible.get(i); H.curl[i] = lerp(c0[i], c, k); H.coil[i] = lerp(k0[i], o, k); H.wet[i] = 0; if (!r) { H.burn[i] = Math.max(H.burn[i], trop * .5); if (Math.random() < .12) play('pop'); } H.touch(i); };
    this.ui({ title, tip: 'Le grand moment : déroule les bigoudis, et regarde les boucles rebondir !', steps, step: 4 }); const d = i => prise(i) && r0[i] > .02 ? 1 - H.roule[i] / r0[i] : undefined;
    const libre = await this.run({ tool: 'derouler', atEnd: .99, part: d, fondre: derouler, pour: 'dérouler', value: () => { let t = 0, n = 0; for (const i of prises) { const q = d(i); if (q !== undefined) { t += q; n++; } } return n ? t / n / .97 : 1; }, manque: (i, p) => { const q = d(i); if (q === undefined || q > .8) return; viser(i, p); return -1; }, bravo: 'Quelles boucles ! Tourne autour pour admirer, puis touche « Terminer ».',
      tick: dt => this.brush(this.doigt ? .42 : .34, -.35, i => { derouler(i, dt * 7); return false; }), end: () => { for (const i of prises) derouler(i, 1); this.finGuide(); } });
    H.roule.fill(0); H.foam.fill(0); this.rouleaux.visible = false; this.groupes = null; H.touchAll();
    return clamp(tour * .35 + lotion * .15 + juste.note * .35 + rince * .07 + libre * .08);
  },

  // Le temps de pose : la boucle se resserre toute seule, c'est au joueur de l'arrêter.
  async minuterie(sorte, title, steps) {
    const but = sorte.pose, large = .06, pc = v => clamp(v) * 100; let u = 0, dit = 0; this.ui({ title, tip: 'La boucle se resserre sous la chaleur. Rince quand le curseur entre dans le cadre vert.', steps, step: 2 }); this.setTool(null); this.casque(true); $('jauge').hidden = true; $('at-fin').textContent = 'Rincer';
    const box = el('div', 'montee pose'), duo = el('div', 'duo'), svg = nom => { const d = el('div', 'boucle-t'); d.innerHTML = '<svg viewBox="-14 -4 28 62" aria-hidden="true"><path fill="none" stroke="#8a5a3c" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>'; d.append(el('span', '', nom)); duo.append(d); return d.querySelector('path'); }, a = svg('Son envie'), b = svg('Maintenant'), txt = el('p', 'accord'), barre = el('div', 'nuancier'), cadre = el('i', 'cadre'), cur = el('i', 'curseur');
    txt.setAttribute('role', 'status'); a.setAttribute('d', meche(but)); barre.style.background = 'linear-gradient(90deg,#fff1dc,#f7c9a8 45%,#ef8f7e 78%,#a34a52)'; cadre.style.left = pc(but - large) + '%'; cadre.style.width = large * 200 + '%'; barre.append(cadre, cur); box.append(duo, txt, barre); $('plateau').append(box);
    const montrer = () => { b.setAttribute('d', meche(u, u > but + large * 1.6)); cur.style.left = pc(u) + '%'; const t = u > but + large ? 'Trop serré, rince vite !' : u >= but - large ? 'La boucle est parfaite : rince !' : u < .12 ? 'La lotion agit…' : u < .45 ? 'Ça ondule…' : 'Ça se resserre…'; if (txt.textContent !== t) txt.textContent = t; }, note = () => clamp(1 - Math.max(0, Math.abs(u - but) - large) * 3);
    montrer(); await this.run({ value: note, atEnd: 1, bravo: 'C\'est la bonne boucle. Touche « Rincer » maintenant !', frame: dt => { const y = .16; this.cloche.position.y += (y - this.cloche.position.y) * (reduceMotion ? 1 : Math.min(1, dt * 4)); loop('sechoir', true); u = Math.min(1, u + dt * .062); montrer(); if ((dit += dt) > .7) { dit = 0; this.drops.add({ x: rand(-.7, .7), y: 1.5, z: rand(-.4, .8), c: [1, 1, 1], g: -1, s: rand(2, 4), vx: rand(-.2, .2), life: 1.1 }); } } });
    this.casque(false); return { u, note: note() };
  },
};
