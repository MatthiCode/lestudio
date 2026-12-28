// Personnages humains tout ronds : grosse tête, petit corps, visage peint sur une texture.
import * as THREE from '../vendor/three.module.min.js';
import { Hair, E } from './hair.js?v=2';
import { lerp } from './util.js?v=2';

const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .85, ...o });
const HEAD_Y = 2.28;

function drawFace(ctx, o, mood, blink, talk) {
  const W = 512; ctx.clearRect(0, 0, W, W);
  const cx = 256, ey = 262, dx = 94;
  const dark = '#33211c';
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // Joues
  for (const s of [-1, 1]) {
    const g = ctx.createRadialGradient(cx + s * 142, 338, 4, cx + s * 142, 338, 44);
    g.addColorStop(0, 'rgba(238,96,92,.5)'); g.addColorStop(1, 'rgba(238,96,92,0)');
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
      const h = mood === 'surprise' ? 50 : 44, w = 27;
      ctx.fillStyle = '#fffdf8'; ctx.beginPath(); ctx.ellipse(x, ey, w + 5, h + 3, 0, 0, 7); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.ellipse(x, ey, w + 4, h + 2, 0, 0, 7); ctx.clip();
      ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(x - s * 2, ey + 2, w, h - 1, 0, 0, 7); ctx.fill();
      const g = ctx.createLinearGradient(0, ey - 10, 0, ey + h); g.addColorStop(0, dark); g.addColorStop(1, o.eyes);
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x - s * 2, ey + 8, w - 6, h - 12, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x - 8, ey - 17, 9, 12, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 9, ey + 17, 5, 0, 7); ctx.fill(); ctx.restore();
      ctx.strokeStyle = dark; ctx.lineWidth = 9; ctx.beginPath(); ctx.ellipse(x, ey, w + 5, h + 3, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      if (o.lashes) { ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x + s * 26, ey - 24); ctx.lineTo(x + s * 44, ey - 36); ctx.moveTo(x + s * 30, ey - 10); ctx.lineTo(x + s * 47, ey - 15); ctx.stroke(); }
    }
    // Sourcils
    const up = mood === 'surprise' ? -16 : 0, tilt = mood === 'triste' ? 14 : mood === 'surprise' ? 2 : -4;
    ctx.strokeStyle = o.brow; ctx.lineWidth = 11; ctx.beginPath();
    ctx.moveTo(x - s * 24, 188 + up - tilt); ctx.quadraticCurveTo(x, 176 + up, x + s * 26, 190 + up + tilt * .5); ctx.stroke();
  }
  // Bouche
  const my = 372; ctx.strokeStyle = '#7a2f2a'; ctx.fillStyle = '#9c3a3a'; ctx.lineWidth = 9;
  if (talk) { ctx.beginPath(); ctx.ellipse(cx, my + 4, 19, 8 + talk * 16, 0, 0, 7); ctx.fill(); }
  else if (mood === 'joie') { ctx.beginPath(); ctx.moveTo(cx - 36, my - 8); ctx.quadraticCurveTo(cx, my - 2, cx + 36, my - 8); ctx.quadraticCurveTo(cx + 26, my + 32, cx, my + 32); ctx.quadraticCurveTo(cx - 26, my + 32, cx - 36, my - 8); ctx.fill(); ctx.fillStyle = '#f08484'; ctx.beginPath(); ctx.ellipse(cx, my + 23, 17, 8, 0, 0, 7); ctx.fill(); }
  else if (mood === 'surprise') { ctx.beginPath(); ctx.ellipse(cx, my + 6, 14, 18, 0, 0, 7); ctx.fill(); }
  else if (mood === 'triste') { ctx.beginPath(); ctx.moveTo(cx - 24, my + 12); ctx.quadraticCurveTo(cx, my - 14, cx + 24, my + 12); ctx.stroke(); }
  else { ctx.beginPath(); ctx.moveTo(cx - 26, my - 4); ctx.quadraticCurveTo(cx, my + 18, cx + 26, my - 4); ctx.stroke(); }
}

export class Character {
  constructor(o) {
    this.o = o; this.group = new THREE.Group(); this.mood = 'normal'; this.t = Math.random() * 9; this.pose = 'debout'; this.talk = 0; this.walk = 0;
    const skin = mat(o.skin, { roughness: .7 }), top = mat(o.top), bottom = mat(o.bottom), shoes = mat(o.shoes);
    const add = (geo, m, p, parent, s) => { const x = new THREE.Mesh(geo, m); x.position.set(...p); if (s) x.scale.set(...s); x.castShadow = true; parent.add(x); return x; };
    const body = this.body = new THREE.Group(); this.group.add(body);

    // Jambes
    this.legs = [-1, 1].map(s => {
      const g = new THREE.Group(); g.position.set(s * .25, .62, 0); body.add(g);
      add(new THREE.CapsuleGeometry(.165, .34, 4, 12), o.robe ? skin : bottom, [0, -.24, 0], g);
      add(new THREE.SphereGeometry(.2, 16, 12), shoes, [0, -.5, .07], g, [.95, .68, 1.35]);
      return g;
    });
    // Buste
    const prof = o.robe ? [[.0, 0], [.7, .0], [.72, .06], [.56, .45], [.42, .8], [.34, .98], [.0, 1.02]] : [[0, 0], [.47, .02], [.52, .12], [.48, .5], [.41, .8], [.33, .97], [0, 1.02]];
    const curve = new THREE.CatmullRomCurve3(prof.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal').getPoints(24).map(p => new THREE.Vector2(Math.max(0, p.x), p.y));
    this.torso = new THREE.Group(); this.torso.position.y = .42; body.add(this.torso);
    add(new THREE.LatheGeometry(curve, 28), top, [0, 0, 0], this.torso, [1, 1, .88]);
    if (!o.robe) add(new THREE.CylinderGeometry(.49, .46, .24, 24), bottom, [0, .09, 0], this.torso, [1.04, 1, .92]);
    else add(new THREE.TorusGeometry(.7, .035, 8, 32), bottom, [0, .05, 0], this.torso, [1, .88, 1]).rotation.x = Math.PI / 2;
    if (o.apron) {
      const a = mat(o.apron);
      add(new THREE.CylinderGeometry(.4, .56, .78, 24, 1, true, -1.0, 2.0), a, [0, .42, .03], this.torso, [1, 1, .95]).material.side = THREE.DoubleSide;
      add(new THREE.BoxGeometry(.3, .16, .04), mat('#fff6e3'), [0, .3, .55], this.torso).rotation.x = -.18;
    }
    // Bras
    this.arms = [-1, 1].map(s => {
      const g = new THREE.Group(); g.position.set(s * .4, 1.24, 0); g.rotation.z = s * .42; body.add(g);
      add(new THREE.CapsuleGeometry(.125, .24, 4, 10), top, [0, -.16, 0], g);
      add(new THREE.CapsuleGeometry(.1, .2, 4, 10), skin, [0, -.4, 0], g);
      add(new THREE.SphereGeometry(.135, 14, 10), skin, [0, -.58, 0], g);
      return g;
    });

    // Tête
    const head = this.head = new THREE.Group(); head.position.y = HEAD_Y; body.add(head);
    this.neck = add(new THREE.CylinderGeometry(.19, .22, .3, 16), skin, [0, -.98, 0], head);
    add(new THREE.SphereGeometry(1, 48, 32), skin, [0, 0, 0], head, E);
    for (const s of [-1, 1]) { add(new THREE.SphereGeometry(.17, 16, 12), skin, [s * 1.06, -.1, -.02], head, [.55, 1.05, .9]); }
    add(new THREE.SphereGeometry(.085, 16, 12), skin, [0, -.17, 1.0], head, [1.1, .9, .9]);
    this.canvas = document.createElement('canvas'); this.canvas.width = this.canvas.height = 512; this.ctx = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    const patch = new THREE.SphereGeometry(1.006, 32, 32, Math.PI / 2 - 1.05, 2.1, Math.PI / 2 - .95, 1.9);
    this.face = new THREE.Mesh(patch, new THREE.MeshStandardMaterial({ map: this.tex, transparent: true, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 }));
    this.face.scale.set(...E); head.add(this.face);
    o.brow ||= new THREE.Color(o.hair).multiplyScalar(.7).getStyle();

    if (o.glasses) {
      const m = mat(o.glasses, { roughness: .4 });
      for (const s of [-1, 1]) {
        const r = add(new THREE.TorusGeometry(.225, .024, 8, 32), m, [s * .39, -.02, .99], head); r.rotation.y = s * .36;
        const b = add(new THREE.CylinderGeometry(.018, .018, .8, 6), m, [s * .86, .02, .5], head); b.rotation.set(Math.PI / 2, 0, s * -.62);
      }
      add(new THREE.CylinderGeometry(.02, .02, .34, 6), m, [0, 0, 1.07], head).rotation.z = Math.PI / 2;
    }
    const hm = mat(new THREE.Color(o.hair).multiplyScalar(.92));
    if (o.moustache) for (const s of [-1, 1]) { const m = add(new THREE.CapsuleGeometry(.075, .2, 6, 12), hm, [s * .14, -.32, .97], head); m.rotation.z = s * 1.2; }
    if (o.beard) {
      const g = new THREE.SphereGeometry(1, 40, 20, Math.PI / 2 - 1.5, 3.0, Math.PI / 2 + .5, .85), p = g.attributes.position, v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i); const y = v.y, side = Math.abs(v.x), edge = Math.min(1, Math.max(0, (-.5 - y + side * .55) * 5)) * Math.min(1, Math.max(0, (1.45 - Math.abs(Math.atan2(v.x, v.z))) * 3.5));
        const m = 1 + .1 * edge - .04 * (1 - edge) + Math.sin(v.x * 26) * .008; p.setXYZ(i, v.x * E[0] * m, v.y * E[1] * m, v.z * E[2] * m);
      }
      g.computeVertexNormals(); add(g, hm, [0, 0, 0], head);
    }

    this.hair = new Hair({ color: o.hair, skin: o.skin, curl: o.curl, coil: o.coil });
    head.add(this.hair.group);
    this.redraw();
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
    const b = (t % 3.7) < .13, m = this.talk > 0 ? Math.abs(Math.sin(t * 17)) > .45 ? 1 : .3 : 0; this.talk -= dt;
    if (b !== !!this.blinking || m !== (this.mouth || 0)) { this.blinking = b; this.mouth = m; this.redraw(); }
    const w = this.walk, s = Math.sin(t * 11);
    this.legs[0].rotation.x = sit ? -1.35 : s * .85 * w; this.legs[1].rotation.x = sit ? -1.35 : -s * .85 * w;
    const joy = this.mood === 'joie' && !sit && !w;
    this.arms[0].rotation.x = lerp(this.arms[0].rotation.x, sit ? -.6 : -s * .8 * w, .3); this.arms[1].rotation.x = lerp(this.arms[1].rotation.x, sit ? -.6 : s * .8 * w, .3);
    const az = joy ? 2.3 + Math.sin(t * 9) * .2 : .42 + Math.sin(t * 2) * .03;
    this.arms[0].rotation.z = lerp(this.arms[0].rotation.z, -az, .2); this.arms[1].rotation.z = lerp(this.arms[1].rotation.z, az, .2);
    this.body.position.y = w ? Math.abs(Math.cos(t * 11)) * .09 : joy ? Math.abs(Math.sin(t * 7)) * .22 : 0;
    this.body.scale.y = 1 + Math.sin(t * 2) * .008;
    this.head.rotation.z = w ? s * .05 : Math.sin(t * 1.3) * .02;
    this.hair.update(dt);
  }
  dispose() {
    this.group.removeFromParent();
    this.hair.dispose(); this.tex.dispose();
    this.group.traverse(o => { if (o.isMesh && !this.hair.group.children.includes(o)) { o.geometry.dispose(); o.material.dispose(); } });
  }
}
