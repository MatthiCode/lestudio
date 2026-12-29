// Données du jeu : coupes, couleurs, clients, boutique.
import { lin, pick, shuffle, clamp } from './util.js?v=18';

const g = guard => ({ guard });
export const CUTS = {
  carre: { name: 'Carré droit', tip: 'Une ligne bien nette au niveau du menton.', style: { part: .22 }, zone: () => ({ y: -.72 }) },
  plongeant: { name: 'Carré plongeant', tip: 'Court dans la nuque, plus long devant.', style: { part: 0 }, zone: () => ({ y: -.68, tilt: -.38 }) },
  frange: { name: 'Carré à frange', tip: 'Une frange au-dessus des yeux, le reste au menton.', style: { part: 0, fringe: true }, zone: (x, y, z, fr) => fr ? { y: .2 } : { y: -.74 } },
  long: { name: 'Pointes rafraîchies', tip: 'On garde la longueur, on enlève juste les pointes.', style: { part: -.2 }, zone: () => ({ y: -1.5 }) },
  longfrange: { name: 'Long à frange', tip: 'Frange droite, longueurs sous les épaules.', style: { part: 0, fringe: true }, zone: (x, y, z, fr) => fr ? { y: .2 } : { y: -1.4 } },
  bol: { name: 'Coupe au bol', tip: 'La même hauteur tout autour de la tête.', style: { part: 0, fringe: true }, zone: (x, y, z, fr) => fr ? { y: .24 } : y < .02 ? g(1) : { y: .08 } },
  fade: { name: 'Dégradé américain', tip: 'À blanc en bas, puis on remonte sabot par sabot.', style: { back: true, up: .5 }, zone: (x, y) => y < 0 ? g(0) : y < .28 ? g(1) : y < .52 ? g(2) : g(4) },
  pixie: { name: 'Pixie', tip: 'Très court sur les côtés, du volume sur le dessus.', style: { part: .3, fringe: true, up: .2 }, zone: (x, y, z, fr) => fr ? g(4) : y < .15 ? g(1) : y < .5 ? g(3) : g(4) },
  brosse: { name: 'Coupe en brosse', tip: 'Court partout, un peu plus sur le dessus.', style: { up: 1 }, zone: (x, y) => y < .4 ? g(1) : g(3) },
  ras: { name: 'Coupe rase', tip: 'Un seul sabot, partout pareil.', style: {}, zone: () => g(1) },
  mulet: { name: 'Mulet', tip: 'Court devant et sur les côtés, long dans la nuque.', style: { part: 0, fringe: true, up: .3 }, zone: (x, y, z, fr) => fr ? g(4) : z < -.25 && y < .55 ? { y: -1.25 } : y < .3 ? g(2) : g(4) },
  texture: { name: 'Texturé décoiffé', tip: 'De la matière dessus, une frange souple, les oreilles dégagées et la nuque un peu plus longue.', style: { part: .1, fringe: true, up: .1, fou: 1 }, zone: (x, y, z, fr) => fr ? { len: .6 } : z < -.38 && y < .36 ? (y < -.3 ? g(3) : { len: .46 }) : y < .12 ? g(1) : y < .36 ? g(2) : y < .6 ? { len: .44 } : { len: .66 } },
  boucledessus: { name: 'Dessus long, côtés courts', tip: 'Les côtés en dégradé, et de la longueur dessus : idéal avant une permanente.', style: { part: .1, fringe: true, up: .2 }, zone: (x, y, z, fr) => fr ? { len: .62 } : y < 0 ? g(0) : y < .28 ? g(1) : y < .46 ? g(2) : { len: .82 } },
  criniere: { name: 'Crinière en étages', tip: 'Court et léger au-dessus, plus long dessous. Parfait pour une permanente pleine de volume.', style: { part: .12, fringe: true }, zone: (x, y, z, fr) => fr ? { y: .16 } : y > .45 ? { y: -.42 } : y > .1 ? { y: -.78 } : { y: -1.12 } },
  afro: { name: 'Afro dégradée', tip: 'Tempes et nuque courtes, une belle boule au-dessus.', coil: true, style: {}, zone: (x, y) => y < .02 ? g(1) : y < .3 ? g(2) : y < .5 ? g(3) : g(4) },
  taper: { name: 'Dégradé afro court', tip: 'À blanc sur les bords, court sur le dessus.', coil: true, style: {}, zone: (x, y) => y < .02 ? g(0) : y < .32 ? g(1) : y < .6 ? g(2) : g(3) },
};
export const usesClipper = id => /^(bol|fade|pixie|brosse|ras|mulet|texture|boucledessus|afro|taper)$/.test(id);
export const usesScissors = id => /^(carre|plongeant|frange|long|longfrange|bol|mulet|texture|boucledessus|criniere)$/.test(id);

// Les barbes et les moustaches : pour chaque zone du visage, un sabot (0 = au rasoir) ou une
// longueur aux ciseaux. `envie` complète « je voudrais… ».
export const BARBES = {
  courte: { name: 'Barbe courte', nom: 'courte', envie: 'la barbe courte, avec des contours bien nets', zones: { moustache: 1, bouc: 2, joues: 2, favoris: 1 } },
  trois: { name: 'Barbe de trois jours', nom: 'de trois jours', envie: 'une barbe de trois jours bien propre', zones: { moustache: 1, bouc: 1, joues: 1, favoris: 1 } },
  degradee: { name: 'Barbe en dégradé', nom: 'en dégradé', envie: 'la barbe en dégradé', zones: { moustache: 2, bouc: 3, joues: 2, favoris: 1 } },
  longue: { name: 'Grande barbe', nom: 'longue', envie: 'ma grande barbe bien taillée', zones: { moustache: { len: .2 }, bouc: { len: .66 }, joues: 3, favoris: 2 } },
  collier: { name: 'Collier', nom: 'en collier', envie: 'un collier, sans moustache', zones: { bouc: 2, joues: 2, favoris: 1 } },
  bouc: { name: 'Bouc', nom: 'en bouc', envie: 'un bouc bien dessiné', zones: { moustache: 2, bouc: 3 } },
  moustache: { name: 'Moustache', nom: 'en moustache', envie: 'juste la moustache, et le reste rasé', zones: { moustache: { len: .26 } } },
  guidon: { name: 'Moustache en guidon', nom: 'en guidon', envie: 'une moustache en guidon, avec les pointes qui remontent', guidon: true, zones: { moustache: { len: .46 } } },
  rase: { name: 'Rasage de près', nom: 'rasée', envie: 'un rasage de près', zones: {} },
};

// Chaque pigment vient d'une fleur, et chaque fleur a son coin de l'île.
export const PIGMENTS = [
  { id: 'clair', name: 'Clair', hex: '#fff0d2', fleur: 'Marguerite', des: 'des marguerites', ou: 'dans la prairie, au sud-est' },
  { id: 'or', name: 'Doré', hex: '#f3b32c', fleur: 'Tournesol', des: 'des tournesols', ou: 'autour du verger, à l\'est' },
  { id: 'rouge', name: 'Rouge', hex: '#d3283a', fleur: 'Coquelicot', des: 'des coquelicots', ou: 'autour de la fontaine' },
  { id: 'bleu', name: 'Bleu', hex: '#2f55cf', fleur: 'Bleuet', des: 'des bleuets', ou: 'au bord de la rivière' },
  { id: 'brun', name: 'Brun', hex: '#3b2216', fleur: 'Cosmos chocolat', des: 'des cosmos chocolat', ou: 'dans la forêt, près de la clairière' },
].map(p => ({ ...p, lin: lin(p.hex) }));
export const RESERVE = () => ({ clair: 2, or: 2, rouge: 1, bleu: 1, brun: 1 }), DOSES = 2; // au premier jour, et par bouquet cueilli
// Ce qu'il manque en réserve pour une recette : [[pigment, doses], …]
export const manque = (stock, mix) => PIGMENTS.map(p => [p, (mix[p.id] || 0) - (stock[p.id] || 0)]).filter(([, n]) => n > 0);
export const doses = l => l.map(([p, n]) => `${n} dose${n > 1 ? 's' : ''} de ${p.name.toLowerCase()}`).join(' et ');
export const SHADES = [
  { name: 'cuivre', mix: { or: 2, rouge: 1 } },
  { name: 'blond miel', mix: { clair: 2, or: 2 } },
  { name: 'auburn', mix: { rouge: 2, or: 1, brun: 1 } },
  { name: 'chocolat', mix: { brun: 2, or: 1 } },
  { name: 'rose poudré', mix: { clair: 3, rouge: 1 } },
  { name: 'bleu nuit', mix: { bleu: 2, brun: 1 } },
  { name: 'bleu ciel', mix: { clair: 2, bleu: 1 } },
  { name: 'violet prune', mix: { bleu: 1, rouge: 2 } },
  { name: 'vert sauge', mix: { clair: 1, or: 2, bleu: 1 } },
];
// Mélange soustractif (moyenne géométrique), proche de vrais pigments.
export function mixColor(mix) {
  let w = 0; const s = [0, 0, 0];
  for (const p of PIGMENTS) { const n = mix[p.id] || 0; w += n; for (let k = 0; k < 3; k++) s[k] += n * Math.log(p.lin[k] + .008); }
  return w ? s.map(v => Math.max(0, Math.exp(v / w) - .008)) : [.9, .88, .84];
}
export function colorMatch(a, b) {
  const q = c => c.map(v => Math.cbrt(v)), x = q(a), y = q(b);
  return clamp(1 - Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) * 1.6);
}

// Le balayage éclaircit : sous le décolorant, les cheveux passent par le rouge, l'orange, le
// jaune, puis le blanc. `ton` va de 0 (noir) à 1 (blanc).
export const TONS = [
  { name: 'rouge acajou', ton: .24 }, { name: 'orange cuivré', ton: .43 }, { name: 'blond doré', ton: .64 }, { name: 'blond clair', ton: .82 }, { name: 'blanc polaire', ton: 1 },
];
const FONDS = [[0, '#2a1610', 'Encore foncé'], [.22, '#93260f', 'Fond rouge'], [.42, '#d4581a', 'Fond orange'], [.62, '#eca033', 'Fond jaune orangé'], [.82, '#f6d67c', 'Fond jaune'], [1, '#fbf6ea', 'Blanc']].map(([u, hex, nom]) => ({ u, c: lin(hex), nom }));
const clarte = c => Math.cbrt(.2126 * c[0] + .7152 * c[1] + .0722 * c[2]);
export function tonNaturel(base) { const v = clarte(base); for (let k = 1; k < FONDS.length; k++) { const a = FONDS[k - 1], b = FONDS[k], x = clarte(a.c), y = clarte(b.c); if (v <= y) return a.u + (b.u - a.u) * clamp((v - x) / (y - x)); } return 1; }
export function eclaircir(base, u) {
  const k = Math.max(1, FONDS.findIndex(f => f.u >= u)), a = FONDS[k - 1], b = FONDS[k], t = clamp((u - a.u) / (b.u - a.u)), q = clamp((u - tonNaturel(base)) / .1);
  return a.c.map((v, i) => { const f = Math.cbrt(v) + (Math.cbrt(b.c[i]) - Math.cbrt(v)) * t; return (Math.cbrt(base[i]) * (1 - q) + f * q) ** 3; });
}
export const fond = u => FONDS.reduce((m, f) => Math.abs(f.u - u) < Math.abs(m.u - u) ? f : m).nom;
const envieClaire = c => { const n = tonNaturel(lin(c.hair)); return pick(TONS.filter(t => t.ton > n + .13)) || TONS.at(-1); };

export const SERVICES = {
  shampoing: { name: 'Shampoing', icon: 'mousse', price: 13, place: 'bac' },
  coupe: { name: 'Coupe', icon: 'ciseaux', price: 25, place: 'fauteuil' },
  barbe: { name: 'Barbe et moustache', icon: 'rasoir', price: 11, place: 'fauteuil' },
  couleur: { name: 'Couleur', icon: 'pinceau', price: 36, place: 'fauteuil' },
  balayage: { name: 'Balayage', icon: 'balayage', price: 49, place: 'fauteuil' },
  lissage: { name: 'Lissage', icon: 'lisseur', price: 28, place: 'fauteuil' },
  boucles: { name: 'Boucles', icon: 'boucle', price: 28, place: 'fauteuil' },
  permanente: { name: 'Permanente', icon: 'bigoudi', price: 44, place: 'fauteuil' },
};

// Les permanentes : quel bigoudi, combien de temps de pose (0 = lisse, 1 = très serré), et le résultat.
export const PERMS = {
  souple: { name: 'Permanente souple', nom: 'souple', bigoudi: 0, pose: .42, curl: .62, coil: 0 },
  volume: { name: 'Permanente volume', nom: 'années 80', bigoudi: 1, pose: .62, curl: .95, coil: .14 },
  serree: { name: 'Permanente serrée', nom: 'bien serrée', bigoudi: 2, pose: .82, curl: 1, coil: .42 },
};
export const BIGOUDIS = [{ name: 'Gros', dit: 'gros bigoudis roses', color: '#ef8fa6', r: .17 }, { name: 'Moyens', dit: 'bigoudis moyens, les jaunes', color: '#f2b632', r: .13 }, { name: 'Petits', dit: 'petits bigoudis bleus', color: '#5aa9d6', r: .095 }];

export const CLIENTS = [
  { id: 'rose', genre: 'f', name: 'Rose', skin: '#f7cfb2', hair: '#6b3f26', curl: 0, eyes: '#5b8a4a', lashes: 1, robe: 1, top: '#f08a9b', bottom: '#fff4e0', shoes: '#b5485e', pitch: 1.25, cuts: ['carre', 'frange', 'plongeant', 'long', 'criniere'],
    hello: 'Coucou ! J\'ouvre une petite librairie demain, il me faut une tête de libraire chic.', bye: 'Je file ranger mes romans. À bientôt !' },
  { id: 'malik', genre: 'm', name: 'Malik', skin: '#8a5636', hair: '#1d1512', curl: .3, coil: 1, eyes: '#3a2418', top: '#ffce54', bottom: '#3f6ea8', shoes: '#ffffff', pitch: .8, cuts: ['taper', 'afro'],
    hello: 'Salut chef ! J\'ai un match ce soir. Si je perds, je veux au moins perdre bien coiffé.', bye: 'Trop frais ! Je te garde une place dans les gradins.' },
  { id: 'ines', genre: 'f', name: 'Inès', skin: '#dba479', hair: '#2c1a14', curl: .95, eyes: '#4b2e1c', lashes: 1, top: '#4fb6a8', bottom: '#e9eef2', shoes: '#ef7d57', pitch: 1.1, cuts: ['long', 'plongeant', 'longfrange', 'criniere'],
    hello: 'Bonjour ! Ma sœur se marie et j\'ai promis d\'être « raisonnable ». On change tout ?', bye: 'Ma sœur va être jalouse. Merci, merci !' },
  { id: 'theo', genre: 'm', name: 'Théo', skin: '#fbdcc4', hair: '#c98a3c', curl: .35, eyes: '#4a7fb5', top: '#7aa95c', bottom: '#7a5a43', shoes: '#4b3a2e', glasses: '#3b3b46', pitch: .95, cuts: ['texture', 'fade', 'mulet', 'boucledessus', 'brosse', 'bol'],
    hello: 'Euh, bonjour. J\'ai essayé de me couper les cheveux tout seul. On n\'en parle pas.', bye: 'Promis, je ne touche plus jamais à une paire de ciseaux.' },
  { id: 'mei', genre: 'f', name: 'Mei', skin: '#f6d2ac', hair: '#17141a', curl: 0, eyes: '#2f2320', lashes: 1, robe: 1, top: '#7d6bc4', bottom: '#ffffff', shoes: '#3d3560', pitch: 1.3, cuts: ['frange', 'longfrange', 'plongeant', 'pixie', 'criniere'],
    hello: 'Hello ! Je dessine des BD et mon héroïne a une plus belle coupe que moi. C\'est injuste.', bye: 'Je vais la redessiner avec cette coupe !' },
  { id: 'gerard', genre: 'm', name: 'Papi Gérard', skin: '#f2c3a5', hair: '#dcd8d2', curl: .15, eyes: '#5d7f9c', top: '#b2553f', bottom: '#5c6470', shoes: '#3a2c24', barbe: 'moustache', barbes: ['moustache', 'guidon', 'rase', 'bouc'], glasses: '#a8823a', pitch: .62, cuts: ['brosse', 'ras', 'bol'],
    hello: 'Bonjour mon petit. Comme d\'habitude ! Ah, c\'est la première fois que je viens ? Comme d\'habitude quand même.', bye: 'Ça me rajeunit de vingt ans. Il en reste encore soixante.' },
  { id: 'awa', genre: 'f', name: 'Awa', skin: '#6b4129', hair: '#241713', curl: .5, coil: 1, eyes: '#2b1a12', lashes: 1, robe: 1, top: '#ff8c42', bottom: '#2f8f83', shoes: '#ffd166', pitch: 1.05, cuts: ['afro', 'taper'],
    hello: 'Coucou ! Je chante au kiosque samedi. Ma coiffure doit s\'entendre jusqu\'au dernier rang !', bye: 'Tu viens samedi, hein ? Je te dédie une chanson.' },
  { id: 'bruno', genre: 'm', name: 'Bruno', skin: '#e8b48e', hair: '#4a2c1c', curl: .2, eyes: '#4d5a36', top: '#5a7fb0', bottom: '#2f3a4c', shoes: '#6b4a33', barbe: 'courte', barbes: ['courte', 'degradee', 'collier', 'trois', 'bouc'], pitch: .58, cuts: ['texture', 'fade', 'ras', 'mulet', 'boucledessus'],
    hello: 'Bonjour. Je suis boulanger. J\'ai de la farine dans les cheveux depuis 2009.', bye: 'Demain, je t\'apporte des croissants. Sans cheveux dedans.' },
  { id: 'lina', name: 'Lina', skin: '#f3c8a0', hair: '#a4552c', curl: .6, eyes: '#6a8f3f', lashes: 1, top: '#f5e05e', bottom: '#5f86c9', shoes: '#e4574c', pitch: 1.45, cuts: ['carre', 'long', 'frange', 'pixie', 'criniere'],
    hello: 'Bonjour bonjour ! J\'ai fait la sieste dans un tas de feuilles. Ça se voit beaucoup ?', bye: 'Plus une seule feuille ! Enfin, je crois.' },
  { id: 'camille', genre: 'f', name: 'Camille', skin: '#fce0cf', hair: '#e3c07a', curl: 0, eyes: '#4f93a8', lashes: 1, top: '#e8eef5', bottom: '#d9667b', shoes: '#3f4a63', pitch: 1, cuts: ['plongeant', 'pixie', 'carre', 'mulet', 'criniere'],
    hello: 'Bonjour ! Nouveau travail, nouvel appartement, même tête depuis dix ans. Aide-moi.', bye: 'Je me reconnais à peine, et c\'est parfait.' },
  { id: 'samir', genre: 'm', name: 'Samir', skin: '#b87a50', hair: '#1d1512', curl: .6, eyes: '#3a2418', top: '#c8643c', bottom: '#5c6470', shoes: '#8a5a3c', barbe: 'longue', barbes: ['longue', 'degradee', 'courte', 'trois'], pitch: .66, cuts: ['fade', 'texture', 'boucledessus', 'brosse'],
    hello: 'Bonjour ! Je suis potier. Il y a sûrement un peu d\'argile dans ma barbe. Et une petite cuillère.', bye: 'Je te ferai un bol. Un vrai, pas la coupe.' },
  { id: 'anton', genre: 'm', name: 'Anton', skin: '#f9d8c4', hair: '#c4572a', curl: .1, eyes: '#4f93a8', top: '#3f6ea8', bottom: '#2f3a4c', shoes: '#3b3b46', barbe: 'guidon', barbes: ['guidon', 'moustache', 'collier', 'rase'], pitch: .74, cuts: ['brosse', 'fade', 'mulet', 'ras'],
    hello: 'Bonjour ! Le facteur, c\'est moi. Par grand vent, ma moustache arrive avant le courrier.', bye: 'Je note ton adresse : tu auras ton courrier en premier !' },
];

// Une teinte qui se voit : assez différente des cheveux du client.
const teinte = c => pick(SHADES.filter(s => colorMatch(mixColor(s.mix), lin(c.hair)) < .8)) || pick(SHADES);

// La première journée présente chaque outil ; ensuite, les demandes varient.
export function commande(client) {
  const cut = pick(client.cuts), long = /carre|plongeant|frange|long|criniere/.test(cut), services = [], permable = !client.coil && client.curl < .7 && (long || /boucledessus|mulet|texture/.test(cut)), perm = permable && Math.random() < (/boucledessus|criniere/.test(cut) ? .75 : .28);
  if (Math.random() < .55) services.push('shampoing');
  if (Math.random() < .8) services.push('coupe');
  if (client.barbes && Math.random() < .6) services.push('barbe');
  if (Math.random() < .5) services.push(long && Math.random() < .45 ? 'balayage' : 'couleur');
  if (perm) { services.length = Math.min(2, services.length); services.push('permanente'); } else if (long && Math.random() < .55) services.push(client.curl > .3 ? 'lissage' : 'boucles');
  if (!services.length) services.push('coupe');
  return { client, cut, services: services.slice(0, 3), barbe: client.barbes && pick(client.barbes), shade: services.includes('balayage') ? envieClaire(client) : teinte(client), dye: long && Math.random() < .45 ? 'pointes' : 'tout', perm: pick(long ? ['souple', 'volume', 'serree'] : ['souple', 'volume']) };
}
export function makeDay(day, plus = 0) {
  const by = id => CLIENTS.find(c => c.id === id), shade = n => SHADES.find(s => s.name === n);
  if (day === 1) return [
    { client: by('rose'), cut: 'carre', services: ['shampoing', 'coupe'] },
    { client: by('malik'), cut: 'taper', services: ['coupe'] },
    { client: by('ines'), cut: 'long', services: ['lissage', 'couleur'], shade: shade('cuivre'), dye: 'tout' },
  ];
  const l = shuffle(CLIENTS).slice(0, Math.min(CLIENTS.length, Math.min(6, 2 + Math.ceil(day / 2)) + plus)).map(commande);
  // Le deuxième jour, on découvre le balayage.
  if (day === 2 && !l.some(o => o.services.includes('balayage'))) { const c = by('rose'), k = l.findIndex(o => o.client === c), o = { client: c, cut: 'long', services: ['coupe', 'balayage'], shade: TONS[2], dye: 'tout' }; l[k < 0 ? 0 : k] = o; }
  // Et Théo vient essayer la coupe texturée.
  if (day === 2) { const c = by('theo'), i = l.findIndex(o => o.client === c), k = i < 0 ? l.findIndex(o => !o.services.includes('balayage')) : i; if (k >= 0) l[k] = { client: c, cut: 'texture', services: ['shampoing', 'coupe'], shade: shade('chocolat'), dye: 'tout' }; }
  // Le troisième jour, la première permanente.
  if (day === 3 && !l.some(o => o.services.includes('permanente'))) { const c = by('camille'), i = l.findIndex(o => o.client === c); l[i < 0 ? 0 : i] = { client: c, cut: 'criniere', services: ['coupe', 'permanente'], shade: shade('chocolat'), dye: 'tout', perm: 'volume' }; }
  // Le quatrième jour, la première barbe.
  if (day === 4 && !l.some(o => o.services.includes('barbe'))) { const c = by('bruno'), i = l.findIndex(o => o.client === c); l[i < 0 ? 0 : i] = { client: c, cut: 'fade', services: ['coupe', 'barbe'], barbe: 'courte', shade: shade('chocolat'), dye: 'tout' }; }
  return l;
}

export const SHOP = [
  { id: 'fauteuil2', name: 'Deuxième fauteuil', desc: 'Pour préparer deux clients en même temps.', price: 120 },
  { id: 'fauteuil3', name: 'Troisième fauteuil', desc: 'Encore plus de monde ! Il faut un salon agrandi.', price: 200, taille: 1 },
  { id: 'cafe', name: 'Machine à café', desc: 'Les clients patientent deux fois plus longtemps.', price: 90 },
  { id: 'or', name: 'Ciseaux dorés', desc: 'Une coupe plus précise, qui pardonne les petits écarts.', price: 150 },
];
export const verdict = s => s >= 95 ? 'Parfait !' : s >= 82 ? 'Superbe !' : s >= 65 ? 'Pas mal !' : s >= 40 ? 'Hum…' : 'Aïe !';
export const AGRANDIR = [{ name: 'Agrandir le salon', desc: 'Presque 3 mètres de plus et une place en équipe.', price: 350 }, { name: 'Agrandir encore', desc: 'Le plus grand salon du village !', price: 800 }];
