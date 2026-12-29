// Personnages humains tout ronds : grosse tête, petit corps, visage peint sur une texture.
import * as THREE from '../vendor/three.module.min.js';
import { galber, Hair, E } from './hair.js?v=18';
import { Barbe } from './barbe.js?v=18';
import { lerp } from './util.js?v=18';

const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .85, ...o });
const HEAD_Y = 2.28;
function motif(k, c) {
  const e = document.createElement('canvas'); e.width = e.height = 128; const x = e.getContext('2d'), clair = new THREE.Color(c).getHSL({}).l > .75; x.fillStyle = c; x.fillRect(0, 0, 128, 128); x.fillStyle = clair ? '#e4574c' : '#fff7ea';
  if (k === 'rayures') { x.fillRect(0, 0, 128, 24); x.fillRect(0, 64, 128, 24); } else for (const [a, b] of [[32, 32], [96, 96]]) { x.beginPath(); x.ellipse(a, b, 13, 17, 0, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 4); return t;
}

const EYES = { rond: [27, 44], amande: [31, 34, 0, .2], grand: [32, 53], point: [15, 25], calme: [30, 42, .3] };
// Des lèvres dessinées : un trait plein et rosé, puis la ligne du sourire.
function levres(ctx, cx, my, k) {
  const p = new Path2D(); if (k === 'chat') { p.moveTo(cx - 30, my - 5); p.quadraticCurveTo(cx - 17, my + 14, cx, my); p.quadraticCurveTo(cx + 17, my + 14, cx + 30, my - 5); } else if (k === 'coin') { p.moveTo(cx - 20, my + 5); p.quadraticCurveTo(cx + 12, my + 14, cx + 28, my - 8); } else { p.moveTo(cx - 25, my - 3); p.quadraticCurveTo(cx, my + 16, cx + 25, my - 3); }
  ctx.fillStyle = '#d4596a'; const y = k === 'coin' ? my + 5 : my + 3; ctx.beginPath(); ctx.moveTo(cx - 27, my - 1); ctx.quadraticCurveTo(cx - 12, y - 12, cx, y - 5); ctx.quadraticCurveTo(cx + 12, y - 12, cx + 27, my - 1); ctx.quadraticCurveTo(cx, y + 34, cx - 27, my - 1); ctx.fill(); ctx.strokeStyle = '#7a2f2a'; ctx.lineWidth = 6; ctx.stroke(p);
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(cx, y + 13, 8, 2.6, 0, 0, 7); ctx.fill();
}
export function drawFace(ctx, o, mood, blink, talk) {
  const W = 512; ctx.clearRect(0, 0, W, W);
  const cx = 256, ey = 262, dx = 94;
  const dark = '#33211c';
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // Taches de rousseur, grain de beauté
  if (o.detail === 'taches') { ctx.fillStyle = 'rgba(150,80,45,.5)'; for (const s of [-1, 1]) for (const [x, y] of [[98, 318], [118, 330], [140, 316], [130, 346], [106, 348], [156, 336]]) { ctx.beginPath(); ctx.arc(cx + s * x, y, 4.5, 0, 7); ctx.fill(); } }
  if (o.detail === 'grain') { ctx.fillStyle = '#4a2a20'; ctx.beginPath(); ctx.arc(cx + 74, 356, 6, 0, 7); ctx.fill(); }
  // Joues
  for (const s of [-1, 1]) {
    const g = ctx.createRadialGradient(cx + s * 142, 338, 4, cx + s * 142, 338, 44);
    g.addColorStop(0, `rgba(238,96,92,${[.16, .5, .85][o.joues ?? 1]})`); g.addColorStop(1, 'rgba(238,96,92,0)');
    ctx.fillStyle = g; ctx.fillRect(cx + s * 142 - 50, 288, 100, 100);
  }
  const closed = blink || mood === 'joie' || mood === 'detente';
  for (const s of [-1, 1]) {
    const x = cx + s * dx;
    if (closed) {
      ctx.strokeStyle = dark; ctx.lineWidth = 11; ctx.beginPath();
      if (mood === 'joie') ctx.arc(x, ey + 20, 30, Math.PI * 1.12, Math.PI * 1.88);
      else ctx.arc(x, ey - 14, 32, Math.PI * .14, Math.PI * .86);
      ctx.stroke();
    } else {
      const [w, h0, lid = 0, rot = 0] = EYES[o.oeil] || EYES.rond, h = h0 * (mood === 'surprise' ? 1.14 : 1), top = ey - h + h * 2 * (mood === 'surprise' ? 0 : lid);
      if (o.oeil === 'point') { ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(x, ey, w, h, 0, 0, 7); ctx.fill(); const q = ctx.createLinearGradient(0, ey, 0, ey + h); q.addColorStop(0, dark); q.addColorStop(1, o.eyes); ctx.fillStyle = q; ctx.beginPath(); ctx.ellipse(x, ey + 7, w - 5, h - 10, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - 4, ey - 10, 5.5, 0, 7); ctx.fill(); }
      else {
      ctx.save(); ctx.translate(x, ey); ctx.rotate(-s * rot); ctx.translate(-x, -ey); ctx.save(); if (lid) { ctx.beginPath(); ctx.rect(x - 60, top, 120, 150); ctx.clip(); }
      ctx.fillStyle = '#fffdf8'; ctx.beginPath(); ctx.ellipse(x, ey, w + 5, h + 3, 0, 0, 7); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.ellipse(x, ey, w + 4, h + 2, 0, 0, 7); ctx.clip();
      ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(x - s * 2, ey + 2, w, h - 1, 0, 0, 7); ctx.fill();
      const g = ctx.createLinearGradient(0, ey - 10, 0, ey + h); g.addColorStop(0, dark); g.addColorStop(1, o.eyes);
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x - s * 2, ey + 8, w - 6, h - 12, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x - 8, ey - 17, 9, 12, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 9, ey + 17, 5, 0, 7); ctx.fill(); ctx.restore(); ctx.restore();
      ctx.strokeStyle = dark; ctx.lineWidth = 9; ctx.beginPath(); if (top > ey - h + 1) { ctx.moveTo(x - w - 5, top + 5); ctx.quadraticCurveTo(x, top - 7, x + w + 5, top + 5); } else ctx.ellipse(x, ey, w + 5, h + 3, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); ctx.restore();
      }
      if (o.lashes) { const k = o.oeil === 'point' ? -11 : w - 27; ctx.strokeStyle = dark; ctx.save(); ctx.translate(s * k, o.oeil === 'point' ? 8 : 0); ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x + s * 26, ey - 24); ctx.lineTo(x + s * 44, ey - 36); ctx.moveTo(x + s * 30, ey - 10); ctx.lineTo(x + s * 47, ey - 15); ctx.stroke(); ctx.restore(); }
    }
    // Sourcils
    const up = mood === 'surprise' ? -16 : 0, tilt = mood === 'triste' ? 14 : mood === 'surprise' ? 2 : -4;
    const m = o.genre === 'm', bas = m ? 9 : o.genre === 'f' ? -5 : 0; ctx.strokeStyle = o.brow; ctx.lineWidth = 11 * (o.sourcil || 1) * (m ? 1.25 : o.genre === 'f' ? .85 : 1); ctx.beginPath();
    ctx.moveTo(x - s * (m ? 30 : 24), 188 + up - tilt + bas); ctx.quadraticCurveTo(x, (m ? 182 : 174) + up + bas, x + s * (m ? 32 : 26), 190 + up + tilt * .5 + bas); ctx.stroke();
  }
  // Bouche
  const my = 372; ctx.strokeStyle = '#7a2f2a'; ctx.fillStyle = '#9c3a3a'; ctx.lineWidth = 9;
  if (talk) { ctx.beginPath(); ctx.ellipse(cx, my + 4, 19, 8 + talk * 16, 0, 0, 7); ctx.fill(); }
  else if (mood === 'joie') { ctx.beginPath(); ctx.moveTo(cx - 36, my - 8); ctx.quadraticCurveTo(cx, my - 2, cx + 36, my - 8); ctx.quadraticCurveTo(cx + 26, my + 32, cx, my + 32); ctx.quadraticCurveTo(cx - 26, my + 32, cx - 36, my - 8); ctx.fill(); ctx.fillStyle = '#f08484'; ctx.beginPath(); ctx.ellipse(cx, my + 23, 17, 8, 0, 0, 7); ctx.fill(); }
  else if (mood === 'surprise') { ctx.beginPath(); ctx.ellipse(cx, my + 6, 14, 18, 0, 0, 7); ctx.fill(); }
  else if (mood === 'triste') { ctx.beginPath(); ctx.moveTo(cx - 24, my + 12); ctx.quadraticCurveTo(cx, my - 14, cx + 24, my + 12); ctx.stroke(); }
  else if (o.genre === 'f' && o.bouche !== 'dents') levres(ctx, cx, my, o.bouche);
  else if (o.bouche === 'chat') { ctx.beginPath(); ctx.moveTo(cx - 32, my - 6); ctx.quadraticCurveTo(cx - 18, my + 16, cx, my - 2); ctx.quadraticCurveTo(cx + 18, my + 16, cx + 32, my - 6); ctx.stroke(); }
  else if (o.bouche === 'coin') { ctx.beginPath(); ctx.moveTo(cx - 20, my + 5); ctx.quadraticCurveTo(cx + 12, my + 14, cx + 30, my - 10); ctx.stroke(); }
  else if (o.bouche === 'dents') { ctx.beginPath(); ctx.moveTo(cx - 34, my - 8); ctx.quadraticCurveTo(cx, my, cx + 34, my - 8); ctx.quadraticCurveTo(cx + 20, my + 24, cx, my + 24); ctx.quadraticCurveTo(cx - 20, my + 24, cx - 34, my - 8); ctx.fillStyle = '#fffdf8'; ctx.fill(); ctx.lineWidth = 7; ctx.stroke(); }
  else { ctx.beginPath(); ctx.moveTo(cx - 26, my - 4); ctx.quadraticCurveTo(cx, my + 18, cx + 26, my - 4); ctx.stroke(); }
}

// Les morphologies. buste : profil du torse (rayon, hauteur) ; large : largeur du torse ; bras : écart des épaules ;
// haut : ce que les jambes gagnent en longueur ; le reste multiplie la taille des membres. Sans genre, tout est neutre.
const CORPS = {
  m: { buste: [[0, 0], [.42, .02], [.455, .12], [.45, .35], [.52, .62], [.535, .82], [.4, .98], [0, 1.03]], large: 1.12, bras: .57, haut: .22, bras_: 1.24, main: 1.2, jambe: 1.14, pied: 1.14, cou: 1.32, nez: 1.2 },
  f: { buste: [[0, 0], [.43, .0], [.5, .08], [.515, .17], [.43, .33], [.345, .49], [.385, .68], [.35, .85], [.25, .98], [0, 1.02]], large: 1, bras: .345, haut: .08, bras_: .84, main: .84, jambe: .9, pied: .88, cou: .8, nez: .8 },
}, NEUTRE = { buste: [[0, 0], [.47, .02], [.52, .12], [.48, .5], [.41, .8], [.33, .97], [0, 1.02]], large: 1, bras: .4, haut: 0, bras_: 1, main: 1, jambe: 1, pied: 1, cou: 1, nez: 1 };
export class Character {
  constructor(o) {
    this.o = o; this.group = new THREE.Group(); this.mood = 'normal'; this.t = Math.random() * 9; this.pose = 'debout'; this.talk = 0; this.walk = 0;
    const skin = mat(o.skin, { roughness: .7 }), top = mat(o.top), haut = o.motif && o.motif !== 'uni' ? mat('#ffffff', { map: motif(o.motif, o.top) }) : top, jambes = !o.robe && (!o.bas || o.bas === 'pantalon'), bottom = mat(o.bottom), shoes = mat(o.shoes);
    const add = (geo, m, p, parent, s) => { const x = new THREE.Mesh(geo, m); x.position.set(...p); if (s) x.scale.set(...s); x.castShadow = true; parent.add(x); return x; };
    const S = this.S = CORPS[o.genre] || NEUTRE, G = CORPS[o.genre] ? o.genre : null, dh = S.haut; this.tete = HEAD_Y + dh;
    const body = this.body = new THREE.Group(); this.group.add(body);

    // Jambes
    this.legs = [-1, 1].map(s => {
      const g = new THREE.Group(); g.position.set(s * (G === 'm' ? .27 : .25), .62 + dh, 0); body.add(g);
      add(new THREE.CapsuleGeometry(.165 * S.jambe, .34 + dh, 4, 12), jambes ? bottom : skin, [0, -.24 - dh / 2, 0], g);
      if (o.bas === 'short') add(new THREE.CylinderGeometry(.2 * S.jambe, .235 * S.jambe, .3, 16), bottom, [0, -.06, 0], g);
      add(new THREE.SphereGeometry(.2 * S.pied, 16, 12), shoes, [0, -.5 - dh + .136 * (S.pied - 1), .07 * S.pied], g, [.95, .68, 1.35]);
      return g;
    });
    // Buste
    const prof = o.robe ? [[.0, 0], [.7, .0], [.72, .06], [.6, .25], ...S.buste.filter(([, y]) => y > .4)] : S.buste;
    const curve = new THREE.CatmullRomCurve3(prof.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal').getPoints(24).map(p => new THREE.Vector2(Math.max(0, p.x), p.y));
    this.torso = new THREE.Group(); this.torso.position.y = .42 + dh; const L = S.large; body.add(this.torso);
    add(new THREE.LatheGeometry(curve, 28), haut, [0, 0, 0], this.torso, [L, 1, .88]);
    if (o.bas === 'jupe') add(new THREE.CylinderGeometry(.47, .74, .46, 28), bottom, [0, .1, 0], this.torso, [G === 'f' ? 1.08 : 1, 1, G === 'f' ? .98 : .9]);
    else if (!o.robe) add(new THREE.LatheGeometry(curve.filter(p => p.y < .24).map(p => new THREE.Vector2(p.x && p.x + (G === 'f' ? .012 : .022), p.y)), 28), bottom, [0, 0, 0], this.torso, [L, 1, .9]).material.side = THREE.DoubleSide;
    else add(new THREE.TorusGeometry(.7, .035, 8, 32), bottom, [0, .05, 0], this.torso, [L, .88, 1]).rotation.x = Math.PI / 2;
    if (o.apron) {
      const a = mat(o.apron);
      // Le tablier épouse le buste : il suit la taille, les hanches ou la jupe.
      const r = y => { let q = 0; for (let k = 1; k < curve.length; k++) if (curve[k].y >= y) { const p = curve[k - 1], n = curve[k]; q = p.x + (n.x - p.x) * (y - p.y) / (n.y - p.y || 1); break; } return Math.max(q, o.bas === 'jupe' && y < .33 ? .47 + .27 * (.33 - y) / .46 : 0) + .035; };
      add(new THREE.LatheGeometry(Array.from({ length: 13 }, (_, k) => new THREE.Vector2(r(.04 + k * .063), .04 + k * .063)), 24, -1, 2), a, [0, 0, .01], this.torso, [L, 1, o.bas === 'jupe' && G === 'f' ? .98 : .9]).material.side = THREE.DoubleSide;
      const y = .3, k = o.bas === 'jupe' && G === 'f' ? .98 : .9; add(new THREE.BoxGeometry(.3, .16, .04), mat('#fff6e3'), [0, y, r(y) * k + .02], this.torso).rotation.x = -Math.atan((r(y - .08) - r(y + .08)) * k / .16);
    }
    // Bras
    this.arms = [-1, 1].map(s => {
      const g = new THREE.Group(); g.position.set(s * S.bras, 1.24 + dh + (G === 'm' ? .03 : 0), 0); g.rotation.z = s * .42; body.add(g);
      add(new THREE.CapsuleGeometry(.125 * S.bras_, .24, 4, 10), top, [0, -.16, 0], g);
      add(new THREE.CapsuleGeometry(.1 * S.bras_, .2, 4, 10), skin, [0, -.4, 0], g);
      add(new THREE.SphereGeometry(.135 * S.main, 14, 10), skin, [0, -.58, 0], g);
      return g;
    });

    // Tête
    const head = this.head = new THREE.Group(); head.position.y = this.tete; body.add(head);
    this.neck = add(new THREE.CylinderGeometry(.19 * S.cou, .22 * S.cou, .3, 16), skin, [0, -.98, 0], head);
    if (G === 'm') add(new THREE.SphereGeometry(.06, 12, 10), skin, [0, -1.0, .25], head, [.9, 1.1, .8]); // la pomme d'Adam
    add(galber(new THREE.SphereGeometry(1, 48, 32), G), skin, [0, 0, 0], head, E);
    for (const s of [-1, 1]) { add(new THREE.SphereGeometry(.17, 16, 12), skin, [s * 1.06, -.1, -.02], head, [.55, 1.05, .9]); }
    add(new THREE.SphereGeometry(.085, 16, 12), skin, [0, -.17, 1.0], head, { petit: [.7, .65, .75], large: [1.65, 1.05, .95], long: [.95, 1.5, 1.15] }[o.nez] || [1.1, .9, .9]).scale.multiplyScalar(S.nez);
    if (o.perles) for (const s of [-1, 1]) add(new THREE.SphereGeometry(.07, 14, 10), mat('#ffc94d', { roughness: .3 }), [s * 1.13, -.32, .02], head);
    if (o.tete && o.tete !== 'rien') this.coiffe(o.tete, mat(o.teteC), add, head);
    this.canvas = document.createElement('canvas'); this.canvas.width = this.canvas.height = 512; this.ctx = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    const patch = galber(new THREE.SphereGeometry(1.006, 32, 32, Math.PI / 2 - 1.05, 2.1, Math.PI / 2 - .95, 1.9), G);
    this.face = new THREE.Mesh(patch, new THREE.MeshStandardMaterial({ map: this.tex, transparent: true, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 }));
    this.face.scale.set(...E); head.add(this.face);
    o.brow ||= new THREE.Color(o.hair).multiplyScalar(.7).getStyle();

    if (o.glasses) {
      const m = mat(o.glasses, { roughness: .4 });
      for (const s of [-1, 1]) {
        const carre = o.verres === 'carrees', soleil = o.verres === 'soleil', r = add(new THREE.TorusGeometry(carre ? .285 : .225, soleil ? .034 : .024, 8, carre ? 4 : 32), m, [s * .39, -.02, .99], head); r.rotation.set(0, s * .36, 0); if (carre) r.rotateZ(Math.PI / 4);
        if (soleil) { const v = add(new THREE.CircleGeometry(.22, 28), new THREE.MeshLambertMaterial({ color: '#1f1a28', transparent: true, opacity: .93 }), [s * .392, -.02, 1.0], head); v.rotation.y = s * .36; v.castShadow = false; }
        const b = add(new THREE.CylinderGeometry(.018, .018, .8, 6), m, [s * .85, 0, .45], head); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(s * .42, .02, -.8).normalize());
      }
      add(new THREE.CylinderGeometry(.02, .02, .34, 6), m, [0, 0, 1.07], head).rotation.z = Math.PI / 2;
    }
    this.hair = new Hair({ color: o.hair, skin: o.skin, curl: o.curl, coil: o.coil, genre: G });
    head.add(this.hair.group);
    if (o.barbe) this.poserBarbe(o.barbe);
    this.redraw();
  }
  poserBarbe(id) {
    if (!this.barbe) { this.barbe = new Barbe({ color: '#' + new THREE.Color(this.o.hair).multiplyScalar(.9).getHexString(), skin: this.o.skin, curl: (this.o.curl || 0) * .5, coil: (this.o.coil || 0) * .8, genre: this.S === NEUTRE ? null : this.o.genre }, id); this.head.add(this.barbe.group); }
    else { this.barbe.style(id); this.barbe.finishCut(); }
  }

  // Accessoires posés sur les cheveux.
  coiffe(k, m, add, head) {
    const g = new THREE.Group(); head.add(g); const creme = mat('#fff7ea');
    if (k === 'noeud') { g.position.set(.62, 1.02, .5); g.rotation.set(.35, .3, -.5); for (const s of [-1, 1]) { const b = add(new THREE.SphereGeometry(.24, 18, 12), m, [s * .24, .02, 0], g, [1.1, .85, .5]); b.rotation.z = s * .35; } add(new THREE.SphereGeometry(.12, 14, 10), creme, [0, 0, .06], g); }
    else if (k === 'fleur') { g.position.set(.98, .52, .72); g.rotation.set(-.2, .85, 0); for (let i = 0; i < 6; i++) add(new THREE.SphereGeometry(.14, 14, 10), m, [Math.sin(i * 1.047) * .17, Math.cos(i * 1.047) * .17, 0], g, [1, 1, .45]); add(new THREE.SphereGeometry(.1, 14, 10), mat('#ffce54'), [0, 0, .06], g, [1, 1, .6]); }
    else if (k === 'bandeau') { const t = add(new THREE.TorusGeometry(1.27, .085, 10, 48, Math.PI), m, [0, -.02, .12], g, [1.03, 1.0, 1.9]); t.rotation.x = -.12; if (this.o.coil) g.scale.set(1.13, 1.16, 1.1); }
    else { g.position.set(.08, .97, -.04); g.rotation.set(-.1, 0, -.16); add(new THREE.SphereGeometry(1.02, 32, 20), m, [0, .1, 0], g, [1.1, .42, 1.08]); add(new THREE.TorusGeometry(.9, .09, 10, 40), m, [0, -.12, 0], g).rotation.x = Math.PI / 2; add(new THREE.CapsuleGeometry(.045, .12, 4, 8), m, [0, .56, 0], g); }
  }

  // Peignoir du salon, pour les gros plans.
  setCape(on) {
    if (on && !this.cape) {
      const pts = [[.3, 0], [.36, -.04], [.62, -.2], [.98, -.62], [1.15, -1.5]].map(p => new THREE.Vector2(...p));
      this.cape = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(20), 40), mat('#fff7ea', { side: THREE.DoubleSide }));
      const band = new THREE.Mesh(new THREE.TorusGeometry(.33, .06, 10, 32), mat('#ef7d8e')); band.rotation.x = Math.PI / 2;
      this.cape.add(band); this.cape.position.y = -1.0; this.head.add(this.cape);
    }
    if (this.cape) this.cape.visible = on;
    this.torso.visible = this.arms[0].visible = this.arms[1].visible = this.legs[0].visible = this.legs[1].visible = !on;
  }
  setMood(m) { if (m !== this.mood) { this.mood = m; this.redraw(); } }
  redraw() { drawFace(this.ctx, this.o, this.mood, this.blinking, this.mouth); this.tex.needsUpdate = true; }

  update(dt) {
    const t = this.t += dt, sit = this.pose === 'assis';
    const b = this.dort || (t % 3.7) < .13, m = this.talk > 0 ? Math.abs(Math.sin(t * 17)) > .45 ? 1 : .3 : 0; this.talk -= dt;
    if (b !== !!this.blinking || m !== (this.mouth || 0)) { this.blinking = b; this.mouth = m; this.redraw(); }
    const w = this.walk, c = w && this.course ? 1 : 0; this.elan = lerp(this.elan || 0, c, Math.min(1, dt * 8)); this.pas = (this.pas || 0) + dt * (11 + 6 * this.elan) * (this.allure || 1); const s = Math.sin(this.pas); this.body.rotation.x = this.elan * .2; this.head.rotation.x = 0;
    const am = (.85 + .3 * this.elan) * w; this.legs[0].rotation.x = sit ? -1.35 : s * am; this.legs[1].rotation.x = sit ? -1.35 : -s * am;
    const joy = this.mood === 'joie' && !sit && !w;
    this.arms[0].rotation.x = lerp(this.arms[0].rotation.x, sit ? -.6 : -s * .8 * w, .3); this.arms[1].rotation.x = lerp(this.arms[1].rotation.x, sit ? -.6 : s * .8 * w, .3);
    const az = joy ? 2.3 + Math.sin(t * 9) * .2 : .42 + Math.sin(t * 2) * .03;
    this.arms[0].rotation.z = lerp(this.arms[0].rotation.z, -az, .2); this.arms[1].rotation.z = lerp(this.arms[1].rotation.z, az, .2);
    this.body.position.y = w ? Math.abs(Math.cos(this.pas)) * (.09 + .07 * this.elan) : joy ? Math.abs(Math.sin(t * 7)) * .22 : 0;
    if (sit) this.body.position.y -= this.S.haut; // assis, on garde les hanches sur le siège
    this.body.scale.y = 1 + Math.sin(t * 2) * .008;
    this.head.rotation.z = w ? s * .05 : Math.sin(t * 1.3) * .02;
    if (this.geste) this.gestuelle(dt);
    this.hair.update(dt); this.barbe?.update(dt);
  }
  // Gestes : cueillir, sentir, boire, danser, lire… `geste.fin` fait revenir le corps en douceur.
  gestuelle(dt) {
    const g = this.geste, t = g.t = (g.t || 0) + dt, e = g.e = lerp(g.e || 0, g.fin ? 0 : 1, Math.min(1, dt * 9)); if (g.fin && e < .04) { this.geste = null; this.body.rotation.y = this.head.rotation.y = 0; return; }
    const B = this.body, H = this.head, [l0, l1] = this.legs, bras = (i, x, z) => { const b = this.arms[i].rotation; b.x = lerp(b.x, x, e); b.z = lerp(b.z, (i ? 1 : -1) * z, e); };
    if (g.k === 'cueillir') { B.position.y -= .34 * e; B.rotation.x = .34 * e; l0.rotation.x = -1.45 * e; l1.rotation.x = 1.2 * e; bras(1, -1.15 + Math.sin(t * 26) * .12 * (g.tire || 0), .12); bras(0, -.5, .5); H.rotation.x = .16 * e; }
    else if (g.k === 'brandir') { bras(1, -.25, 2.25); bras(0, 0, .7); B.position.y += Math.abs(Math.sin(t * 6)) * .1 * e; H.rotation.z = -.1 * e; }
    else if (g.k === 'sentir') { const r = Math.sin(t * 5); B.rotation.x = .42 * e; H.rotation.x = (.1 + r * .05) * e; bras(0, .5, .35); bras(1, .5, .35); B.scale.y = 1 + r * .02 * e; }
    else if (g.k === 'boire') { const r = Math.max(0, Math.sin(t * 3 - .6)); bras(1, -1.5 - r * .6, -.15); H.rotation.x = -.16 * r * e; }
    else if (g.k === 'lire') { bras(0, -1.05, -.05); bras(1, -1.05, -.05); H.rotation.x = .2 * e; H.rotation.y = Math.sin(t * 1.6) * .1 * e; }
    else if (g.k === 'danser') { const s = Math.sin(t * 8), c = Math.sin(t * 4); B.position.y += Math.abs(s) * .16 * e; B.rotation.y = c * .45 * e; H.rotation.z = c * .14 * e; bras(0, -.3, 1.2 + s); bras(1, -.3, 1.2 - s); l0.rotation.x = s * .35 * e; l1.rotation.x = -s * .35 * e; }
    else if (g.k === 'admirer') { bras(1, -.7, 1.7); bras(0, 0, .8); H.rotation.z = Math.sin(t * 2.4) * .16 * e; }
    else if (g.k === 'etirer') { const r = Math.min(1, t * 1.4) * (.92 + Math.sin(t * 3) * .08); bras(0, -.1, 2.7 * r); bras(1, -.1, 2.5 * r); H.rotation.x = -.26 * e * r; B.scale.y = 1 + .045 * r * e; H.rotation.z = Math.sin(t * 1.5) * .1 * e; if (t > .3 && t < 1.2) this.talk = Math.max(this.talk, .05); }
    else if (g.k === 'secouer') { bras(0, -1.35 + Math.sin(t * 24) * .25, .05); bras(1, -1.35 - Math.sin(t * 24) * .25, .05); B.rotation.x = (.1 + Math.sin(t * 24) * .06) * e; }
    else if (g.k === 'lancer') { const r = Math.min(1, t / .5); bras(1, 1.1 * (1 - r) - 1.5 * r * r, .5 + .4 * (1 - r)); bras(0, -.3, .6); B.rotation.x = .16 * r * e; }
    else if (g.k === 'cuire') { bras(1, -1.2 + Math.sin(t * 7) * .15, .1 + Math.cos(t * 7) * .15); bras(0, -.7, .3); H.rotation.x = .12 * e; }
    else if (g.k === 'piano') { bras(0, -1.15 + Math.sin(t * 13) * .16, .05); bras(1, -1.15 + Math.sin(t * 11 + 2) * .16, .05); H.rotation.z = Math.sin(t * 3) * .1 * e; B.rotation.z = Math.sin(t * 3) * .04 * e; }
    else if (g.k === 'pecher') { bras(0, -1.0, .1); bras(1, -1.15 + Math.sin(t * 2) * .12, .05); B.rotation.x = .06 * Math.sin(t * 2) * e; H.rotation.x = .16 * e; }
    else if (g.k === 'piocher') { const r = Math.pow(Math.max(0, Math.sin(t * 6.28 * 2 / 2)), 2); bras(0, -2.5 + r * 1.9, .1); bras(1, -2.5 + r * 1.9, .1); B.rotation.x = r * .4 * e; }
    if (g.fin && g.k !== 'danser') H.rotation.y *= e; if (g.k === 'danser' && g.fin) B.rotation.y *= e;
  }
  dispose() {
    this.group.removeFromParent();
    this.hair.dispose(); this.barbe?.dispose(); this.tex.dispose();
    this.group.traverse(o => { if (o.isMesh && !this.hair.group.children.includes(o) && !this.barbe?.group.children.includes(o)) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } });
  }
}
