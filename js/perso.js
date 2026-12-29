// Création du personnage : réglages, aperçu en 3D et conversion vers un Character.
import { Character, drawFace } from './character.js?v=19';
import { CUTS } from './data.js?v=19';
import { $, el } from './ui.js?v=19';
import { ICON } from './icons.js?v=19';
import { play, babble } from './audio.js?v=19';
import { pick } from './util.js?v=19';

const PEAUX = ['#fde3d3', '#f9d3b8', '#f3c39d', '#e8b48e', '#d69c70', '#bd7f54', '#9c6440', '#7d4c30', '#5f3823', '#472a1c'];
const CHEVEUX = ['#17141a', '#2c1a14', '#4a2c1c', '#6b3f26', '#a4552c', '#c98a3c', '#e3c07a', '#f3e2b8', '#dcd8d2', '#e2604f', '#f08fb0', '#8d6bc4', '#3f7fc4', '#3fa08f'];
const YEUX = ['#3a2418', '#7a4a24', '#a8742c', '#5b8a4a', '#3f8f86', '#4a7fb5', '#7a8794', '#8a5bb0'];
const TISSUS = ['#fff7ea', '#ef7d8e', '#e4574c', '#ff8c42', '#ffce54', '#8fcf63', '#4fb6a8', '#6fc3df', '#3f6ea8', '#46607d', '#8d6bc4', '#7a5a43', '#3b3b46'];
const G = { // [identifiant, libellé]
  genre: [['f', 'Femme'], ['m', 'Homme']],
  nez: [['rond', 'Rond'], ['petit', 'Petit'], ['large', 'Large'], ['long', 'Long']],
  bouche: [['sourire', 'Sourire'], ['chat', 'Malicieuse'], ['coin', 'En coin'], ['dents', 'Grand sourire']],
  peauPlus: [['rien', 'Rien'], ['taches', 'Taches de rousseur'], ['grain', 'Grain de beauté']],
  joues: [[0, 'Discrètes'], [1, 'Roses'], [2, 'Très roses']],
  voix: [[1.4, 'Aiguë'], [1.05, 'Douce'], [.68, 'Grave']],
  oeil: [['rond', 'Ronds'], ['amande', 'En amande'], ['grand', 'Grands'], ['point', 'Tout simples'], ['calme', 'Rêveurs']],
  cils: [[0, 'Discrets'], [1, 'Longs']], sourcil: [[.65, 'Fins'], [1, 'Normaux'], [1.6, 'Épais']],
  texture: [['lisse', 'Lisse'], ['ondule', 'Ondulé'], ['boucle', 'Bouclé'], ['permanente', 'Permanente'], ['crepu', 'Crépu']],
  barbe: [['non', 'Aucune'], ['moustache', 'Moustache'], ['barbe', 'Collier'], ['tout', 'Barbe courte'], ['trois', 'Trois jours'], ['bouc', 'Bouc'], ['degradee', 'En dégradé'], ['longue', 'Grande barbe'], ['guidon', 'En guidon']],
  bas: [['pantalon', 'Pantalon'], ['short', 'Short'], ['jupe', 'Jupe'], ['robe', 'Robe']],
  motif: [['uni', 'Uni'], ['rayures', 'Rayures'], ['pois', 'Pois']],
  tete: [['rien', 'Rien'], ['noeud', 'Nœud'], ['fleur', 'Fleur'], ['bandeau', 'Serre-tête'], ['beret', 'Béret']],
  lunettes: [['non', 'Sans'], ['rondes', 'Rondes'], ['carrees', 'Carrées'], ['soleil', 'De soleil']],
  boucles: [[0, 'Sans'], [1, 'Perles dorées']],
};
const ONGLETS = {
  Visage: [['genre', 'Homme ou femme ?'], ['peau', 'Peau', PEAUX], ['bouche', 'Bouche', 'visage'], ['nez', 'Nez'], ['peauPlus', 'Détails'], ['joues', 'Joues'], ['voix', 'Voix']],
  Yeux: [['oeil', 'Forme', 'visage'], ['yeux', 'Couleur des yeux', YEUX], ['cils', 'Cils'], ['sourcil', 'Sourcils']],
  Cheveux: [['coupe', 'Coupe', 'coupe'], ['texture', 'Texture'], ['cheveux', 'Couleur des cheveux', CHEVEUX], ['barbe', 'Barbe et moustache']],
  Tenue: [['bas', 'Tenue'], ['motif', 'Motif'], ['cHaut', 'Couleur du haut', TISSUS], ['cBas', 'Couleur du bas', TISSUS], ['tablier', 'Tablier', [null, ...TISSUS]], ['cPieds', 'Chaussures', TISSUS]],
  Accessoires: [['tete', 'Sur la tête'], ['cTete', 'Couleur', TISSUS], ['lunettes', 'Lunettes'], ['cLunettes', 'Couleur des lunettes', ['#3b3b46', '#a8823a', '#e4574c', '#3f6ea8', '#4fb6a8', '#ef7d8e', '#fff7ea']], ['boucles', 'Boucles d\'oreilles']],
};
export const DEFAUT = { nom: '', genre: 'f', peau: '#f3c39d', bouche: 'sourire', nez: 'rond', peauPlus: 'rien', joues: 1, voix: 1.05, oeil: 'rond', yeux: '#3f8f86', cils: 1, sourcil: 1, coupe: 'carre', texture: 'ondule', cheveux: '#e2604f', barbe: 'non', bas: 'pantalon', motif: 'uni', cHaut: '#fff7ea', cBas: '#46607d', tablier: '#4fb6a8', cPieds: '#ff8c42', tete: 'rien', cTete: '#ef7d8e', lunettes: 'non', cLunettes: '#3b3b46', boucles: 0 };

// Changer de genre change la silhouette, et les réglages de départ qu'on n'a pas touchés. Tout reste permis ensuite.
const BASE = {
  f: { coupe: 'carre', texture: 'ondule', cils: 1, sourcil: 1, joues: 1, voix: 1.05, barbe: 'non' },
  m: { coupe: 'texture', texture: 'lisse', cils: 0, sourcil: 1.6, joues: 0, voix: .68, barbe: 'non' },
}, COUPES = { f: ['carre', 'plongeant', 'frange', 'long', 'longfrange', 'pixie', 'criniere', 'bol', 'mulet', 'afro'], m: ['texture', 'fade', 'brosse', 'ras', 'mulet', 'boucledessus', 'taper', 'afro', 'bol', 'longfrange'] };
// Un personnage venu d'ailleurs : on ne garde que des réglages qui existent vraiment.
const COUPE_OK = k => typeof k === 'string' && Object.hasOwn(CUTS, k), teintes = [...PEAUX, ...CHEVEUX, ...YEUX, ...TISSUS, ...ONGLETS.Accessoires.find(o => o[0] === 'cLunettes')[2]];
export function valide(p) {
  const q = p && typeof p === 'object' ? p : {}, o = { ...DEFAUT, nom: q.nom, genre: null }; if (COUPE_OK(q.coupe)) o.coupe = q.coupe; if (q.tablier === null) o.tablier = null;
  for (const k in DEFAUT) if (G[k] ? G[k].some(([v]) => v === q[k]) : teintes.includes(q[k])) o[k] = q[k];
  return o;
}

const look = p => ({
  genre: p.genre,  skin: p.peau, hair: p.cheveux, curl: { lisse: 0, ondule: .35, boucle: .95, permanente: 1, crepu: .3 }[p.texture], coil: p.texture === 'crepu' ? 1 : p.texture === 'permanente' ? .3 : 0, eyes: p.yeux, lashes: p.cils, oeil: p.oeil, bouche: p.bouche, nez: p.nez, detail: p.peauPlus, joues: p.joues, sourcil: p.sourcil,
  bas: p.bas, robe: p.bas === 'robe' ? 1 : 0, motif: p.motif, top: p.cHaut, bottom: p.cBas, shoes: p.cPieds, apron: p.tablier, tete: p.tete, teteC: p.cTete, glasses: p.lunettes === 'non' ? null : p.cLunettes, verres: p.lunettes, perles: p.boucles, barbe: { non: null, barbe: 'collier', tout: 'courte' }[p.barbe] === undefined ? p.barbe : { barbe: 'collier', tout: 'courte' }[p.barbe],
});
export function creer(perso) {
  const p = { ...DEFAUT, genre: null, ...perso }, c = new Character(look(p)), h = c.hair; h.setTarget(CUTS[p.coupe] || CUTS.carre);
  if (p.texture === 'crepu') for (let i = 0; i < h.n; i++) h.tLen[i] = Math.min(h.tLen[i], .85); // une belle boule plutôt que des mètres de cheveux
  h.finishCut(); return c;
}

export class Createur {
  constructor(atelier) {
    this.at = atelier; this.tab = 'Visage'; this.vues = {};
    $('perso-onglets').replaceChildren(...Object.keys(ONGLETS).map(k => { const b = el('button', 'onglet', k); b.onclick = () => { play('tap'); this.show(k); }; return b; }));
    $('perso-hasard').insertAdjacentHTML('afterbegin', ICON.de); $('perso-hasard').onclick = () => this.hasard();
    $('perso-ok').onclick = () => { play('bravo'); this.finir(this.p); }; $('perso-annuler').onclick = () => { play('tap'); this.finir(null); };
    const n = $('perso-nom'); n.oninput = () => { this.p.nom = n.value.trim(); }; n.onkeydown = e => { if (e.key === 'Enter') n.blur(); };
    const c = atelier.canvas; let last = null;
    c.addEventListener('pointerdown', e => { if (!this.ouvert) return; n.blur(); last = e.offsetX; try { c.setPointerCapture(e.pointerId); } catch {} });
    c.addEventListener('pointermove', e => { if (!this.ouvert || last === null) return; atelier.yawT -= (e.offsetX - last) * .012; last = e.offsetX; }); for (const k of ['pointerup', 'pointercancel']) c.addEventListener(k, () => { last = null; });
  }
  // Renvoie le personnage choisi, ou null si on annule.
  ouvrir(perso, premier) {
    this.p = { ...DEFAUT, ...perso, genre: perso ? perso.genre || null : 'f' }; this.corps = false; this.ouvert = true; $('perso').hidden = false; $('perso-annuler').hidden = premier; $('perso-nom').value = this.p.nom; $('perso-titre').textContent = 'Ton personnage';
    this.file = Object.keys(CUTS).filter(k => !this.vues[k]); this.refaire(); this.show('Visage'); return new Promise(r => { this.rendre = r; });
  }
  finir(p) { if (!this.ouvert) return; this.ouvert = false; if (p) p.nom = p.nom || 'Alex'; this.rendre(p); }
  fermer() { $('perso').hidden = true; this.at.finPose(); this.c?.dispose(); this.c = null; this.modele?.dispose(); this.modele = null; }
  refaire() { const old = this.c; this.c = creer(this.p); if (old) { this.c.t = old.t; old.dispose(); } this.at.pose(this.c, this.pres()); }
  pres() { return this.tab !== 'Tenue' && !this.corps; } // de près pour le visage, en entier pour la tenue et la silhouette

  show(k) {
    const box = $('perso-choix'), haut = this.tab === k ? box.scrollTop : 0; if (k !== this.tab) this.corps = false; this.tab = k; this.at.pose(this.c, this.pres());
    [...$('perso-onglets').children].forEach(b => { b.setAttribute('aria-pressed', b.textContent === k); if (b.textContent === k) b.scrollIntoView({ block: 'nearest', inline: 'center' }); });
    box.replaceChildren(...ONGLETS[k].filter(([c]) => (c !== 'cTete' || this.p.tete !== 'rien') && (c !== 'cLunettes' || this.p.lunettes !== 'non')).map(([cle, titre, genre]) => {
      const s = el('section'), r = el('div', 'options'); s.append(el('h3', '', titre), r); const p = this.p;
      const bouton = (v, nom, cls) => { const b = el('button', cls); b.setAttribute('aria-pressed', p[cle] === v); b.onclick = () => this.choisir(cle, v); if (nom) b.setAttribute('aria-label', nom); r.append(b); return b; };
      if (Array.isArray(genre)) genre.forEach((c, i) => { const b = bouton(c, c ? `${titre} ${i + 1}` : 'Sans tablier', c ? 'teinte' : 'teinte sans'); if (c) b.style.setProperty('--c', c); });
      else if (genre === 'coupe') Object.entries(CUTS).forEach(([id, c]) => { const b = bouton(id, c.name, 'carte'), i = el('img', 'vignette'); i.alt = ''; i.dataset.coupe = id; if (this.vues[id]) i.src = this.vues[id]; b.append(i, el('span', 'nom', c.name)); });
      else if (genre === 'visage') G[cle].forEach(([v, nom]) => { const b = bouton(v, nom, 'carte'), c = el('canvas', 'motif'); c.width = c.height = 148; const x = c.getContext('2d'); x.fillStyle = p.peau; x.fillRect(0, 0, 148, 148); const t = document.createElement('canvas'); t.width = t.height = 512; const o = look({ ...p, [cle]: v }); drawFace(t.getContext('2d'), { ...o, brow: this.c.o.brow }, 'normal'); cle === 'oeil' ? x.drawImage(t, 106, 150, 300, 200, 0, 24, 148, 99) : x.drawImage(t, 166, 316, 180, 110, 0, 29, 148, 90); b.append(c, el('span', 'nom', nom)); });
      else G[cle].forEach(([v, nom]) => { bouton(v, null, cle === 'genre' ? 'puce grande' : 'puce').textContent = nom; });
      return s;
    })); box.scrollTop = haut;
  }
  choisir(cle, v) {
    if (cle === 'genre' && v !== this.p.genre) { const b = BASE[v], a = BASE[this.p.genre] || BASE[v === 'm' ? 'f' : 'm']; for (const k in b) if (this.p[k] === a[k]) this.p[k] = b[k]; }
    this.p[cle] = v; this.corps = cle === 'genre'; play('pop'); if (cle === 'voix') { [...'bonjour'].forEach((c, i) => setTimeout(() => babble(c, v), i * 80)); this.c.talk = .6; } else this.refaire(); this.show(this.tab);
  }
  hasard() {
    const p = this.p; for (const s of Object.values(ONGLETS)) for (const [cle, , g] of s) if (cle !== 'voix' && cle !== 'genre') p[cle] = Array.isArray(g) ? pick(g) : g === 'coupe' ? pick(COUPES[p.genre] || Object.keys(CUTS)) : pick(G[cle])[0];
    if (Math.random() < .6) p.tete = 'rien'; if (Math.random() < .6) p.lunettes = 'non'; if (p.genre !== 'm' && p.genre || Math.random() < .5) p.barbe = 'non'; if (p.genre === 'm' && ['jupe', 'robe'].includes(p.bas)) p.bas = 'pantalon'; if (p.genre) p.cils = p.genre === 'f' ? 1 : 0; if (Math.random() < .5) p.cheveux = pick(CHEVEUX.slice(0, 9)); play('goutte'); this.refaire(); this.show(this.tab);
  }
  // Vignettes des coupes : une par image affichée, pour ne jamais bloquer l'écran.
  update() {
    if (!this.ouvert || !this.file?.length || this.tab !== 'Cheveux') return; const id = this.file.shift(), crepu = !!CUTS[id].coil, m = creer({ ...DEFAUT, coupe: id, peau: '#f3c9a8', cheveux: '#8a5030', texture: crepu ? 'crepu' : 'lisse', yeux: '#5a3d35' });
    m.setCape(true); this.at.scene.remove(this.c.group); m.group.position.y = -2.28; this.at.scene.add(m.group); const garde = [this.at.actor, this.at.yaw]; this.at.actor = m; this.vues[id] = this.at.photo(.5, 148, 3.5, -.2).toDataURL('image/jpeg', .85); [this.at.actor, this.at.yaw] = garde; m.dispose(); this.at.scene.add(this.c.group);
    document.querySelectorAll(`img[data-coupe="${id}"]`).forEach(i => { i.src = this.vues[id]; });
  }
}
