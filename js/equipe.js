// Le personnel : qui on peut recruter, et comment chacun travaille dans le salon.
import { eclaircir, manque, mixColor, PERMS } from './data.js?v=17';
import { creer } from './perso.js?v=17';
import { rand } from './util.js?v=17';

export const EQUIPE = [
  { id: 'sacha', nom: 'Sacha', role: 'Shampoings', desc: 'Lave, rince et sèche.', fait: ['shampoing'], prix: 150, paie: 10, coin: [-2.6, -.4],
    look: { peau: '#e8b48e', coupe: 'pixie', texture: 'ondule', cheveux: '#3fa08f', cHaut: '#ffce54', tablier: '#6fc3df', cBas: '#46607d', cPieds: '#fff7ea', yeux: '#3a2418', oeil: 'amande', bouche: 'coin' } },
  { id: 'lena', nom: 'Léna', role: 'Coupes et barbes', desc: 'Coupe les cheveux, taille la barbe et la moustache.', fait: ['coupe', 'barbe'], prix: 260, paie: 18, coin: [.6, .2],
    look: { genre: 'f', peau: '#7d4c30', coupe: 'afro', texture: 'crepu', cheveux: '#17141a', cHaut: '#ef7d8e', tablier: '#fff7ea', cBas: '#8d6bc4', bas: 'jupe', cPieds: '#e4574c', yeux: '#3a2418', oeil: 'grand', bouche: 'dents', boucles: 1 } },
  { id: 'kofi', nom: 'Kofi', role: 'Couleurs et coiffage', desc: 'Couleurs, balayages, lissages, boucles et permanentes.', fait: ['couleur', 'balayage', 'lissage', 'boucles', 'permanente'], prix: 260, paie: 18, coin: [3.2, -.6],
    look: { genre: 'm', peau: '#5f3823', coupe: 'taper', texture: 'crepu', cheveux: '#e3c07a', cHaut: '#8d6bc4', tablier: '#3b3b46', cBas: '#7a5a43', cPieds: '#ffce54', yeux: '#7a4a24', cils: 0, sourcil: 1.6, barbe: 'barbe' } },
  { id: 'nadia', nom: 'Nadia', role: 'Accueil et caisse', desc: 'Installe les clients et encaisse.', fait: [], accueil: 1, prix: 180, paie: 12, coin: [-3, 1.9],
    look: { genre: 'f', peau: '#d69c70', coupe: 'longfrange', texture: 'lisse', cheveux: '#4a2c1c', cHaut: '#4fb6a8', tablier: null, bas: 'robe', cBas: '#4fb6a8', cPieds: '#3b3b46', yeux: '#5b8a4a', lunettes: 'rondes', cLunettes: '#e4574c', tete: 'bandeau', cTete: '#ffce54' } },
];
const DUREE = { shampoing: 14, coupe: 19, barbe: 14, couleur: 18, balayage: 20, lissage: 14, boucles: 14, permanente: 22 };
export const places = taille => 2 + taille;

// Le résultat du soin sur les vrais cheveux du client.
function coiffer(c, k) {
  if (k === 'barbe') { c.actor.barbe.style(c.o.barbe); c.actor.barbe.finishCut(); return; }
  const H = c.actor.hair; if (k === 'shampoing') { H.dirt.fill(0); H.wet.fill(0); } else if (k === 'coupe') H.finishCut();
  else if (k === 'couleur' || k === 'balayage') { H.dyeColor = k === 'balayage' ? eclaircir(H.base, c.o.shade.ton) : mixColor(c.o.shade.mix); H.setDyeTarget(k === 'balayage' ? k : c.o.dye); H.dye.set(H.dyeT); } else if (k === 'lissage') { H.curl.fill(0); H.coil.fill(0); } else if (k === 'permanente') { const p = PERMS[c.o.perm] || PERMS.volume; H.curl.fill(p.curl); H.coil.fill(p.coil); } else H.curl.fill(.95);
  H.touchAll();
}

class Employe {
  constructor(d, ctx) {
    this.d = d; this.ctx = ctx; const a = this.actor = creer({ nom: d.nom, ...d.look }); a.group.scale.setScalar(ctx.SC); ctx.scene.add(a.group); this.tache = null; this.t = 0; this.pause = rand(1);
    const [x, z] = this.maison(); a.group.position.set(x, 0, z);
  }
  maison() { const r = this.ctx.room, [x, z] = this.d.coin; return r.path(x, z, x, z).at(-1); }
  vers(p, then) { const g = this.actor.group.position; this.route = this.ctx.room.path(g.x, g.z, ...p); this.then = then; }
  point() { const c = this.tache, r = this.ctx.room; return c.state === 'fini' ? r.caisse().derriere : c.station ? r.spot(c.station) : r.spot('banquette', c.seat); }
  prendre(c) { this.tache = c; c.pris = this; this.t = -1; this.vers(this.point(), () => { this.t = 0; }); }
  lacher() { if (this.tache?.pris === this) this.tache.pris = null; this.tache = null; this.t = -1; this.vers(this.maison()); }
  // Après un changement de décoration.
  replacer() { const g = this.actor.group.position, r = this.ctx.room; if (!r.free(g.x, g.z)) { const q = r.path(g.x, g.z, g.x, g.z).at(-1); g.set(q[0], 0, q[1]); } if (this.tache) this.vers(this.point(), () => { this.t = Math.max(0, this.t); }); else this.vers(this.maison()); }
  duree() { const c = this.tache; return this.d.accueil ? 1.2 : DUREE[c.o.services[c.step]] / (1 + .15 * (this.ctx.room.niveau(c.station) - 1)) / (this.ctx.vitesse?.() || 1); }
  update(dt) {
    const { room, save } = this.ctx, a = this.actor, g = a.group; a.update(dt); a.walk = 0;
    if (this.route?.length) {
      const [x, z] = this.route[0], dx = x - g.position.x, dz = z - g.position.z, d = Math.hypot(dx, dz), v = 2.7 * dt; a.walk = 1;
      if (d <= v) { g.position.x = x; g.position.z = z; this.route.shift(); if (!this.route.length) { a.walk = 0; const t = this.then; this.then = null; t?.(); } } else { g.position.x += dx / d * v; g.position.z += dz / d * v; this.ctx.face(g, dx, dz, dt); }
    }
    const c = this.tache;
    if (!c) { if ((this.pause -= dt) < 0) { this.pause = .5; const n = this.ctx.clients().find(x => this.peut(x)); if (n) this.prendre(n); else if (!this.route?.length && !this.then) { g.rotation.y += (0 - g.rotation.y) * .3; } } return; }
    if (c.parti || c.enSoin || !['attend', 'pret', 'fini'].includes(c.state)) return this.lacher();
    if (this.t < 0) return; const p = c.actor.group.position; this.ctx.face(g, p.x - g.position.x, p.z - g.position.z, dt); this.t += dt; c.avance = Math.min(1, this.t / this.duree()); if (!this.d.accueil) a.arms.forEach((b, i) => { b.rotation.x = -1.25 + Math.sin(this.t * 9 + i * 2) * .3; });
    if (this.t < this.duree()) return;
    if (this.d.accueil) { if (c.state === 'attend') { this.lacher(); this.ctx.installer(c); } else if (this.ctx.encaisser(c)) this.lacher(); return; }
    const k = c.o.services[c.step]; if (!this.fleuri(c)) return this.lacher(); if (k === 'couleur') for (const p in c.o.shade.mix) save.pigments[p] -= c.o.shade.mix[p];
    const e = save.equipe[this.d.id], niv = room.niveau(c.station); e.n = (e.n || 0) + 1; // la main s'améliore avec l'expérience
    const note = Math.round(Math.min(98, 76 + Math.min(12, e.n / 3) + rand(6) + 2 * (niv - 1))); coiffer(c, k); this.lacher(); this.ctx.fini(c, note, k, niv);
  }
  peut(c) {
    if (c.pris || c.enSoin || c.auto || c.parti || !c.before || this.ctx.cible() === c) return false;
    if (this.d.accueil) return (c.state === 'attend' || c.state === 'fini') && c.depuis > 2.5;
    return c.state === 'pret' && c.depuis > 3 && this.d.fait.includes(c.o.services[c.step]) && this.fleuri(c);
  }
  // Une couleur demande les bonnes fleurs : sans elles, on laisse le client au joueur.
  fleuri(c) { return c.o.services[c.step] !== 'couleur' || !manque(this.ctx.save.pigments, c.o.shade.mix).length; }
  retirer() { if (this.tache) this.tache.pris = null; this.actor.dispose(); }
}

export class Equipe {
  constructor(ctx) { this.ctx = ctx; this.gens = []; this.accorder(); }
  actifs() { return EQUIPE.filter(d => this.ctx.save.equipe[d.id]?.actif); }
  accorder() { // crée ou retire les personnages selon la sauvegarde
    const on = this.actifs(); this.gens = this.gens.filter(e => on.includes(e.d) || (e.retirer(), false)); on.forEach(d => { if (!this.gens.some(e => e.d === d)) this.gens.push(new Employe(d, this.ctx)); });
  }
  vider() { this.gens.forEach(e => e.retirer()); this.gens = []; }
  paie() { return this.actifs().reduce((t, d) => t + d.paie, 0); }
  montrer(v) { this.gens.forEach(e => { e.actor.group.visible = v; }); }
  replacer() { this.gens.forEach(e => e.replacer()); }
  update(dt) { this.gens.forEach(e => e.update(dt)); }
}
