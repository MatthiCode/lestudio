// Mode décoration : poser, déplacer, tourner, recolorer ; murs, sols et enseigne.
import * as THREE from '../vendor/three.module.min.js';
import { AMELIO, reprise, MEUBLES, M, MURS, SOLS, TOITS, BOISERIES, STAND, CADRES, BOIS_POSTE, morceau, tile } from './meubles.js?v=19';
import { build } from './piece.js?v=19';
import { AMBIANCES, BORDS, LUMIERES } from './niveaux.js?v=19';
import { $, el, icon, toast } from './ui.js?v=19';
import { ICON } from './icons.js?v=19';
import { play } from './audio.js?v=19';
import { clamp } from './util.js?v=19';

const PIECES = [['m', 'Miroir'], ['f', 'Meuble'], ['s', 'Siège'], ['a', 'Tablette']], PIECES_BAC = [['v', 'Modèle']], estPoste = it => !!it && (it.t.startsWith('poste') || it.t === 'vip');
const TABS = [['meuble', 'Meubles'], ['special', 'Spécial'], ['tapis', 'Tapis'], ['mural', 'Au mur'], ['mur', 'Murs'], ['sol', 'Sol'], ['enseigne', 'Façade'], ['etage', 'Ambiance']];
export class DecoMode {
  constructor({ renderer, canvas, cam, room, save, store, resize, occupe }) {
    Object.assign(this, { renderer, canvas, cam, room, save, store, resize, occupe }); this.panX = 0; this.active = false; this.tab = 'meuble'; this.sel = null; this.thumbs = {}; this.ray = new THREE.Raycaster(); this.t = 0;
    this.mark = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#4fc26a', transparent: true, opacity: .45, depthWrite: false })); this.mark.renderOrder = 2; this.mark.visible = false; room.scene.add(this.mark);
    this.onglets();
    // Retour en arrière : chaque changement enregistré garde l'état d'avant.
    this.store = () => { store(); const e = this.etat(); if (this.hist && e !== this.hist.at(-1)) { this.hist.push(e); if (this.hist.length > 40) this.hist.shift(); this.retour(); } };
    $('deco-annuler').innerHTML = ICON.annuler; $('deco-annuler').onclick = () => this.annuler(); $('d-perso').onclick = () => { play('tap'); this.stand = this.sel?.t === 'bac' ? 'v' : 'm'; this.montrerStand(); };
    $('deco-fin').onclick = () => { play('etape'); this.close(); };
    $('deco-piece').innerHTML = ICON.piece; $('d-tourner').innerHTML = ICON.droite; $('d-ranger').innerHTML = ICON.ranger; $('d-ok').innerHTML = ICON.ok;
    $('d-tourner').onclick = () => this.rotate(); $('d-ranger').onclick = () => this.stow(); $('d-plus').onclick = () => this.ameliorer(); $('d-vendre').onclick = () => this.vendre(); $('d-ok').onclick = () => { play('tap'); this.select(null); };
    canvas.addEventListener('pointerdown', e => { if (!this.active) return; try { canvas.setPointerCapture(e.pointerId); } catch {} this.down(e); });
    canvas.addEventListener('pointermove', e => { if (this.active && this.drag) this.move(e); else if (this.active && this.pan) this.panX = this.borne(this.pan.x - (e.offsetX - this.pan.sx) / canvas.clientWidth * this.vue); });
    for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, () => { this.pan = null; if (this.active && this.drag) this.drop(); });
    addEventListener('keydown', e => {
      if (!this.active || e.target.tagName === 'INPUT') return; const it = this.sel, d = { ArrowLeft: [-.25, 0], ArrowRight: [.25, 0], ArrowUp: [0, -.25], ArrowDown: [0, .25] }[e.key];
      if (this.stand) { if (e.key === 'Escape') { e.preventDefault(); this.finStand(); } return; } if (e.key === 'Escape') { e.preventDefault(); return it ? this.select(null) : this.close(); } if (!it) return;
      if (d) { e.preventDefault(); const old = { ...it }; it.x += it.m && it.m !== 'b' ? (it.m === 'l' ? -d[0] : d[0]) : d[0]; it.m ? it.y -= d[1] : it.z += d[1]; this.settle(old); } else if (e.key.toLowerCase() === 'r') this.rotate(); else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); this.stow(); }
    });
  }
  // Au clavier : passer d'un objet posé à l'autre, changer de couleur.
  suivant(d) { const l = this.room.deco.items, i = l.indexOf(this.sel); if (l.length) { play('tap'); const it = l[(i + d + l.length) % l.length]; this.select(it); this.panX = this.borne(it.m && it.m !== 'b' ? (it.m === 'l' ? -9 : 9) : it.x); } }
  teinte() { const l = [...$('d-teintes').children]; if (l.length) l[(l.findIndex(b => b.getAttribute('aria-pressed') === 'true') + 1) % l.length].click(); }
  borne(x) { const m = Math.max(0, this.room.hx + .6 - this.vue / 2); return clamp(x, -m, m); }
  // Au rez-de-chaussée, une façade ; en étage, un nom et une ambiance ; sur le toit, pas de murs.
  get tabs() { const E = this.room.etage; return TABS.filter(([k]) => E ? k !== 'enseigne' && !(E.dehors && (k === 'mur' || k === 'mural')) : k !== 'etage'); }
  onglets() { $('deco-onglets').replaceChildren(...this.tabs.map(([k, n]) => { const b = el('button', 'onglet', n); b.dataset.k = k; b.onclick = () => { play('tap'); this.show(k); }; return b; })); }
  etat() { const { coins, owned, deco, niveaux } = this.save; return JSON.stringify({ coins, owned, deco, niveaux }); }
  retour() { $('deco-annuler').disabled = !(this.hist?.length > 1); }
  annuler() {
    if (this.trying) { this.revert(); this.show(this.tab); play('tap'); return; } if (!(this.hist?.length > 1)) return; const garde = this.sel?.t, stand = this.stand; this.select(null); this.hist.pop(); const e = JSON.parse(this.hist.at(-1)), E = this.room.etage, D = this.room.deco, S = this.save.deco, avant = E ? e.niveaux[E.k] : e.deco; if (E) { S.stock = e.deco.stock; S.acquis = e.deco.acquis; } this.save.coins = e.coins; this.save.owned = e.owned;
    for (const k in D) if (!(k in avant)) delete D[k]; Object.assign(D, avant); this.room.rebuild(); this.allumer?.(); play('tap'); this.store(); this.retour(); this.info(); const it = garde && D.items.find(i => i.t === garde); if (stand && it) { this.select(it); this.stand = stand; this.montrerStand(); } else this.show(this.tab);
  }

  // ---- Le poste de coiffure sur mesure
  montrerStand() {
    const it = this.sel, bac = it?.t === 'bac'; if (!estPoste(it) && !bac) return this.finStand(); if ((this.stand === 'v') !== bac) this.stand = bac ? 'v' : 'm'; const k = this.stand; const S = it.s || {}, box = $('deco-cartes'), at = box.dataset.k === 'stand' + k ? box.scrollLeft : 0; box.dataset.k = 'stand' + k; this.panX = this.borne(it.x); $('deco').classList.add('stand');
    const change = (cle, v) => { it.s = { ...it.s, [cle]: v }; play('pop'); this.room.show(it); this.store(); this.montrerStand(); };
    const cartes = cle => STAND[cle][1].map(([id, nom, vendu]) => { const on = (S[cle] || STAND[cle][1][0][0]) === id, manque = vendu && !on && !(this.save.deco.modeles || []).includes(cle + ':' + id), b = el('button', 'carte'), i = el('img', 'vignette'); i.src = this.vignette(cle, id); i.alt = ''; b.append(i, el('span', 'nom', nom)); b.setAttribute('aria-pressed', on); if (manque) { b.classList.add('vendu'); b.append(el('span', 'effet', 'Au magasin')); } b.onclick = () => manque ? (toast('En vente chez Fauteuils & Cie, au village'), play('bof')) : change(cle, id); return b; });
    const teintes = (nom, l, actif, act) => { const g = el('div', 'reglage'), r = el('div', 'teintes'); g.append(el('b', '', nom), r); l.forEach((c, n) => { const b = el('button', 'teinte'); b.style.setProperty('--c', c); b.setAttribute('aria-label', `${nom} ${n + 1}`); b.setAttribute('aria-pressed', actif === n); b.onclick = () => act(n); r.append(b); }); return g; };
    const autres = this.room.deco.items.filter(i => estPoste(i) && i !== it), copie = el('button', 'btn doux petit', 'Copier sur tous les postes'); copie.onclick = () => { autres.forEach(i => { i.s = { ...it.s }; i.c = it.c; this.room.show(i); }); play('bravo'); toast('Tous les postes sont assortis !', 'bien'); this.store(); };
    const l = { m: () => [...cartes('m'), teintes('Cadre', CADRES, S.k || 0, n => change('k', n)), ...cartes('l')], f: () => [...cartes('f'), teintes('Bois', BOIS_POSTE, S.b || 0, n => change('b', n))], s: () => [...cartes('s'), teintes('Couleur', M[it.t].cols, it.c || 0, n => { it.c = n; play('pop'); this.room.show(it); this.store(); this.montrerStand(); })], a: () => cartes('a'), v: () => cartes('v') }[k](); if (autres.length && !bac) { const g = el('div', 'reglage'); g.append(copie); l.push(g); }
    box.replaceChildren(...l); box.scrollLeft = at;
    const fini = el('button', 'onglet fini', 'Retour'); fini.onclick = () => { play('tap'); this.finStand(); }; $('deco-onglets').replaceChildren(fini, ...(bac ? PIECES_BAC : PIECES).map(([c, n]) => { const b = el('button', 'onglet', n); b.setAttribute('aria-pressed', c === k); b.onclick = () => { play('tap'); this.stand = c; this.montrerStand(); }; return b; }));
  }
  finStand() { if (!this.stand) return; this.stand = null; $('deco').classList.remove('stand'); this.onglets(); this.show(this.tab); }
  vignette(cle, v) { if (cle === 'e') return this.thumb(M[v]); return this.thumb({ ...morceau(cle, { ...(cle === 'm' ? { l: 'non' } : {}), [cle]: v }), id: `stand-${cle}-${v}` }); }
  open(done, room, allumer) { if (room !== this.room) { this.mark.removeFromParent(); room.scene.add(this.mark); } this.room = room; this.allumer = allumer; if (!this.tabs.some(([k]) => k === this.tab)) this.tab = 'meuble'; this.onglets(); this.active = true; this.hist = [this.etat()]; this.retour(); this.panX = 0; this.done = done; $('deco').hidden = false; this.show(this.tab); this.info(); }
  close() { this.finStand(); this.select(null); this.revert(); this.active = false; this.mark.visible = false; $('deco').hidden = true; this.keep(); this.done?.(); }
  keep() { this.room.map(); this.store(); }
  info() { const c = this.room.charm(); $('deco-pieces').textContent = this.save.coins; $('deco-charme').textContent = `Charme ${c} : pourboires +${this.room.bonus()} %`; }
  pay(price) { if (this.save.coins < price) { toast(`Il te manque ${price - this.save.coins} pièces`, 'mal'); play('bof'); return false; } this.save.coins -= price; play('piece'); return true; }

  // ---- Catalogue
  show(k, essai = false) {
    if (!essai) this.revert(); if (['mur', 'sol', 'enseigne', 'etage'].includes(k)) this.select(null); this.tab = k; [...$('deco-onglets').children].forEach(b => { b.setAttribute('aria-pressed', b.dataset.k === k); if (b.dataset.k === k) b.scrollIntoView({ block: 'nearest', inline: 'center' }); });
    const box = $('deco-cartes'), D = this.room.deco, S = this.save.deco, at = box.dataset.k === k ? box.scrollLeft : 0; box.dataset.k = k;
    const card = (name, price, pic, on, act) => { const b = el('button', 'carte'), t = el('span', 'prix', typeof price === 'number' ? String(price) : price); if (typeof price === 'number') t.append(icon('piece')); b.append(pic, el('span', 'nom', name), t); b.setAttribute('aria-pressed', on); b.onclick = act; return b; };
    if (k === 'mur' || k === 'sol') {
      box.replaceChildren(...(k === 'mur' ? MURS : SOLS).map(p => { const own = !p.price || S.acquis.includes(p.id), on = D[k] === p.id, c = tile(p); c.className = 'motif';
        return card(p.name, on ? 'Posé' : own ? 'À toi' : this.trying === p.id ? 'Acheter ' + p.price : p.price, c, on || this.trying === p.id, () => {
          if (own) { this.trying = null; D[k] = p.id; play('pop'); } else if (this.trying === p.id) { if (!this.pay(p.price)) return; S.acquis.push(p.id); D[k] = p.id; this.trying = null; }
          else { this.trying = p.id; const real = D[k]; D[k] = p.id; this.room.style(); D[k] = real; play('tap'); this.show(k, true); return; }
          this.room.style(); this.store(); this.info(); this.show(k); }); }));
    } else if (k === 'enseigne' || k === 'etage') {
      const E = k === 'etage', sw = (label, list, key) => { const g = el('div', 'reglage'), r = el('div', 'teintes'); g.append(el('b', '', label), r); list.forEach(c => { const b = el('button', 'teinte'); b.style.setProperty('--c', c); b.setAttribute('aria-label', `${label} ${list.indexOf(c) + 1}`); b.setAttribute('aria-pressed', D[key] === c); b.onclick = () => { D[key] = c; play('pop'); this.room.style(); this.store(); [...r.children].forEach((x, i) => x.setAttribute('aria-pressed', list[i] === c)); }; r.append(b); }); return g; };
      const n = el('div', 'reglage'), l = el('label', '', E ? 'Nom de l\'étage' : 'Nom du salon'), i = el('input'); i.id = 'nom-salon'; l.htmlFor = 'nom-salon'; i.maxLength = 22; i.value = D.nom; i.autocomplete = 'off'; i.enterKeyHint = 'done'; i.oninput = () => { D.nom = i.value.trim() || (E ? this.room.etage.nom : 'Le Studio'); this.room.style(); this.store(); }; i.onkeydown = e => { if (e.key === 'Enter') i.blur(); }; n.append(l, i);
      if (E) {
        const lum = el('div', 'reglage'), r = el('div', 'teintes'), amb = el('div', 'reglage'), q = el('div', 'puces'), choix = (b, cle, v, rang) => { b.setAttribute('aria-pressed', (D[cle] || 0) === v); b.onclick = () => { D[cle] = v; play('pop'); this.allumer?.(); this.store(); [...rang.children].forEach((x, i) => x.setAttribute('aria-pressed', i === v)); }; rang.append(b); };
        LUMIERES.forEach((c, i) => { const b = el('button', 'teinte'); b.style.setProperty('--c', c); b.setAttribute('aria-label', `Lumière ${i + 1}`); choix(b, 'lum', i, r); }); AMBIANCES.forEach((t, i) => choix(el('button', 'puce', t), 'amb', i, q)); lum.append(el('b', '', 'Couleur de la lumière'), r); amb.append(el('b', '', 'Lumière'), q);
        box.replaceChildren(n, amb, lum, sw(this.room.etage.dehors ? 'Balustrade' : 'Corniche', BORDS, 'bord'), ...(this.room.etage.dehors ? [] : [sw('Boiseries', BOISERIES, 'bois')]));
      } else box.replaceChildren(n, sw('Toit et enseigne', TOITS, 'toit'), sw('Boiseries', BOISERIES, 'bois'));
    } else {
      box.replaceChildren(...MEUBLES.filter(m => (m.cat === k && (!m.trouve || S.stock[m.id]) && (!m.etage || this.room.etage)) || (k === 'meuble' && m.cat === 'poste' && S.stock[m.id] && !this.room.etage)).map(m => { const s = S.stock[m.id] || 0, i = el('img', 'vignette'); i.src = this.thumb(m); i.alt = ''; const b = card(m.name, s ? `En stock : ${s}` : m.price, i, false, () => this.buy(m)); if (m.effet) { b.classList.add('large'); b.lastChild.before(el('span', 'effet', m.effet)); } return b; }));
    }
    box.scrollLeft = at;
  }
  revert() { if (this.trying) { this.trying = null; this.room.style(); } }
  buy(m) {
    const S = this.save.deco, free = S.stock[m.id] > 0; if (!free && this.save.coins < m.price) return this.pay(m.price);
    const it = this.room.place(m.id, m.cat === 'mural' ? null : [this.panX + (m.cat === 'tapis' ? .4 : -1), m.cat === 'tapis' ? 1.4 : 1.6]); if (!it) { toast('Plus de place ! Range d\'abord un meuble.', 'mal'); play('bof'); return; }
    if (free) { S.stock[m.id]--; play('pop'); } else this.pay(m.price); this.show(this.tab); this.select(it); if (it.m !== 'l' && it.m !== 'r' && Math.abs(it.x - this.panX) > this.vue / 2 - 1) this.panX = this.borne(it.x); this.store(); this.info();
  }
  thumb(m) { // petite photo 3D de chaque objet
    if (this.thumbs[m.id]) return this.thumbs[m.id]; const R = this.renderer, s = this.ts ||= (() => { const s = new THREE.Scene(); s.background = new THREE.Color('#fbeed8'); s.add(new THREE.HemisphereLight('#fff', '#e8d3b0', 2.6)); const d = new THREE.DirectionalLight('#fff4e0', 1.9); d.position.set(-2, 4, 5); s.add(d); return s; })();
    const g = build(m, m.cols[0]); m.vie?.(g)?.(1.5, 0, 0); s.add(g); const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()), r = b.getSize(new THREE.Vector3()).length() / 2, cam = new THREE.PerspectiveCamera(24, 1, .1, 60), k = r / Math.sin(12 * Math.PI / 180) * .98, v = m.cat === 'mural' ? [.25, .1, 1] : m.cat === 'tapis' || m.id === 'bassin' ? [0, 1.5, 1] : [.55, .5, 1], l = Math.hypot(...v);
    cam.position.set(c.x + v[0] / l * k, c.y + v[1] / l * k, c.z + v[2] / l * k); cam.lookAt(c); R.setPixelRatio(1); R.setSize(168, 168, false); R.render(s, cam); const o = el('canvas'); o.width = o.height = 168; o.getContext('2d').drawImage(R.domElement, 0, 0); this.resize(); g.removeFromParent(); g.traverse(o => o.geometry?.dispose());
    return this.thumbs[m.id] = o.toDataURL('image/png');
  }

  // ---- Manipulation dans la pièce
  select(it) {
    if (this.sel && this.sel !== it && this.room.groups.has(this.sel)) this.room.pose(this.sel); this.sel = it; $('deco-outils').hidden = !it; $('deco-astuce').hidden = !!it; if (!it) { this.mark.visible = false; this.finStand(); return; }
    $('d-perso').hidden = !estPoste(it) && it.t !== 'bac'; if (this.stand) this.montrerStand();
    const d = M[it.t]; $('d-nom').textContent = d.name; $('d-tourner').hidden = !!it.m; $('d-ranger').hidden = !this.rangeable(it); this.boutons();
    $('d-teintes').replaceChildren(...d.cols.map((c, i) => { const b = el('button', 'teinte'); b.style.setProperty('--c', c); b.setAttribute('aria-label', `Couleur ${i + 1}`); b.setAttribute('aria-pressed', (it.c || 0) === i); b.onclick = () => { it.c = i; play('pop'); this.room.show(it); this.store(); [...$('d-teintes').children].forEach((x, k) => x.setAttribute('aria-pressed', k === i)); }; return b; }));
    $('d-teintes').scrollLeft = 0; this.bad = null; this.outline();
  }
  rangeable(it) { return !(M[it.t].cat === 'poste' && it.t !== 'cafe') && !(it.t === 'comptoir' && !this.room.etage && ((it.niv || 1) > 1 || this.room.deco.items.filter(i => i.t === 'comptoir').length < 2)); }
  // Boutons « améliorer » et « vendre » de l'objet choisi.
  boutons() {
    const it = this.sel, a = !this.room.etage && AMELIO[it.t], n = it.niv || 1, p = $('d-plus'), v = $('d-vendre'), gain = this.prixDe(it); this.sur = false;
    p.hidden = !a; if (a) { const s = el('span', 'niveaux', '★★★'.slice(0, n) + '☆☆☆'.slice(n)); s.setAttribute('aria-label', `Niveau ${n} sur 3`); p.disabled = n > 2; p.replaceChildren(s, document.createTextNode(n > 2 ? 'Au maximum' : `Améliorer ${a.prix[n - 1]}`)); if (n < 3) p.append(icon('piece')); p.title = a.effet; }
    v.hidden = !gain; if (gain) { v.replaceChildren(document.createTextNode(`Vendre +${gain}`), icon('piece')); }
  }
  prixDe(it) { return reprise(it, this.room.etage ? [it, it] : this.room.deco.items); } // le dernier comptoir du rez-de-chaussée ne se vend pas
  ameliorer() {
    const it = this.sel, a = AMELIO[it?.t], n = it?.niv || 1; if (!a || n > 2 || !this.pay(a.prix[n - 1])) return; it.niv = n + 1; this.room.show(it); play('bravo'); toast(`Niveau ${n + 1} !`, 'bien'); this.boutons(); this.store(); this.info();
  }
  vendre() { // deux appuis, pour ne rien vendre par erreur
    const it = this.sel, gain = it && this.prixDe(it); if (!gain) return; if (this.occupe(it.t)) { toast('Un client est installé ici. Attends qu\'il ait fini.', 'mal'); play('bof'); return; }
    if (!this.sur) { this.sur = true; $('d-vendre').textContent = 'Vraiment vendre ?'; play('tap'); return; }
    this.select(null); this.room.remove(it); this.save.coins += gain; const o = { poste2: 'fauteuil2', poste3: 'fauteuil3', cafe: 'cafe' }[it.t]; if (o) this.save.owned = this.save.owned.filter(x => x !== o); play('piece'); toast(`Vendu ! +${gain} pièces`, 'bien'); this.store(); this.info(); this.show(this.tab);
  }
  hitRay(e) { this.ray.setFromCamera(new THREE.Vector2(e.offsetX / this.canvas.clientWidth * 2 - 1, 1 - e.offsetY / this.canvas.clientHeight * 2), this.cam); return this.ray.ray; }
  floorAt(e) { return this.hitRay(e).intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3()); }
  wallAt(e) { // le premier mur touché, dans ses limites
    const r = this.hitRay(e), hx = this.room.hx, all = [['b', new THREE.Plane(new THREE.Vector3(0, 0, 1), 3.56), 'x', hx], ['l', new THREE.Plane(new THREE.Vector3(1, 0, 0), hx - .05), 'z', 3.7], ['r', new THREE.Plane(new THREE.Vector3(-1, 0, 0), hx - .05), 'z', 3.7]]; let best = null, m = 1e9;
    for (const [k, p, ax, lim] of all) { const q = r.intersectPlane(p, new THREE.Vector3()); if (!q) continue; const out = Math.max(0, Math.abs(q[ax]) - lim) + Math.max(0, q.y - 3.6) + Math.max(0, .4 - q.y); if (out < m - .01) { m = out; best = { m: k, x: q[ax], y: q.y }; } } return best;
  }
  down(e) {
    if (document.activeElement?.tagName === 'INPUT') document.activeElement.blur(); this.hitRay(e); const h = this.ray.intersectObjects([...this.room.groups.values()], true)[0], it = h?.object.userData.item; if (!it) { this.pan = { sx: e.offsetX, x: this.panX }; return this.select(null); }
    if (it !== this.sel) { play('tap'); this.select(it); } const p = it.m ? this.wallAt(e) : this.floorAt(e); if (!p) return; this.drag = { old: { ...it }, dx: it.x - p.x, dy: it.m ? it.y - p.y : 0, dz: it.m ? 0 : it.z - p.z, m: it.m, sx: e.offsetX, sy: e.offsetY };
  }
  move(e) {
    const it = this.sel, d = this.drag; if (!it || (!d.on && Math.hypot(e.offsetX - d.sx, e.offsetY - d.sy) < 6)) return; d.on = true; const q = v => Math.round(v * 4) / 4;
    if (it.m) { const p = this.wallAt(e); if (!p) return; if (p.m !== d.m) { d.m = p.m; d.dx = d.dy = 0; } it.m = p.m; it.x = q(p.x + d.dx); it.y = Math.round((p.y + d.dy) * 10) / 10; } else { const p = this.floorAt(e); if (!p) return; it.x = q(p.x + d.dx); it.z = q(p.z + d.dz); }
    this.room.clampItem(it); const key = [it.m, it.x, it.y, it.z].join(); if (key !== d.key) { d.key = key; this.bad = this.room.refuse(it); this.outline(); }
  }
  drop() { const d = this.drag; this.drag = null; if (d.on) this.settle(d.old); }
  settle(old) { const it = this.sel; this.room.clampItem(it); const why = this.room.refuse(it); if (why) { Object.assign(it, old); toast(why, 'mal'); play('bof'); } else play('tap'); this.bad = null; this.room.pose(it); this.outline(); this.keep(); }
  rotate() { // essaie les quatre sens ; décale un peu si le meuble touche un mur
    const it = this.sel; if (!it || it.m) return; const old = { ...it }; for (let k = 1; k < 4; k++) { Object.assign(it, old); it.r = (old.r + k) % 4; this.room.clampItem(it); if (!this.room.refuse(it)) { play('pop'); this.room.pose(it); this.outline(); this.keep(); return; } } Object.assign(it, old); toast('Pas assez de place pour tourner', 'mal'); play('bof');
  }
  stow() { const it = this.sel; if (!it || !this.rangeable(it)) return; if (this.occupe(it.t)) { toast('Un client est installé ici. Attends qu\'il ait fini.', 'mal'); play('bof'); return; } const S = this.save.deco; this.select(null); this.room.remove(it); S.stock[it.t] = (S.stock[it.t] || 0) + 1; play('pop'); toast('Rangé dans ton stock'); this.store(); this.info(); this.show(this.tab); }
  outline() {
    const it = this.sel, d = M[it.t], m = this.mark; m.visible = true; m.material.color.set(this.bad ? '#ef4d5e' : '#4fc26a');
    if (it.m) { m.scale.set(d.w + .16, d.h + .16, 1); m.rotation.set(0, it.m === 'b' ? 0 : it.m === 'l' ? Math.PI / 2 : -Math.PI / 2, 0); it.m === 'b' ? m.position.set(it.x, it.y, -3.555) : m.position.set((it.m === 'l' ? -1 : 1) * (this.room.hx - .06), it.y, it.x); }
    else { const r = this.room.rect(it); m.scale.set(r[2] - r[0] + .12, r[3] - r[1] + .12, 1); m.rotation.set(-Math.PI / 2, 0, 0); m.position.set(it.x, .05, it.z); }
  }
  update(dt) { this.t += dt; const it = this.sel; if (it) this.room.pose(it, it.m ? .03 : this.drag?.on ? .16 : .04 + Math.abs(Math.sin(this.t * 3)) * .04); }
}
