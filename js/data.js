// Données du jeu : coupes, couleurs, clients, boutique.
import { lin, pick, shuffle, clamp } from './util.js';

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
  afro: { name: 'Afro dégradée', tip: 'Tempes et nuque courtes, une belle boule au-dessus.', coil: true, style: {}, zone: (x, y) => y < .02 ? g(1) : y < .3 ? g(2) : y < .5 ? g(3) : g(4) },
  taper: { name: 'Dégradé afro court', tip: 'À blanc sur les bords, court sur le dessus.', coil: true, style: {}, zone: (x, y) => y < .02 ? g(0) : y < .32 ? g(1) : y < .6 ? g(2) : g(3) },
};
export const usesClipper = id => /^(bol|fade|pixie|brosse|ras|mulet|afro|taper)$/.test(id);
export const usesScissors = id => /^(carre|plongeant|frange|long|longfrange|bol|mulet)$/.test(id);

export const PIGMENTS = [
  { id: 'clair', name: 'Clair', hex: '#fff0d2' },
  { id: 'or', name: 'Doré', hex: '#f3b32c' },
  { id: 'rouge', name: 'Rouge', hex: '#d3283a' },
  { id: 'bleu', name: 'Bleu', hex: '#2f55cf' },
  { id: 'brun', name: 'Brun', hex: '#3b2216' },
].map(p => ({ ...p, lin: lin(p.hex) }));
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

export const SERVICES = {
  shampoing: { name: 'Shampoing', icon: 'mousse', price: 15, place: 'bac' },
  coupe: { name: 'Coupe', icon: 'ciseaux', price: 30, place: 'fauteuil' },
  couleur: { name: 'Couleur', icon: 'pinceau', price: 45, place: 'fauteuil' },
  lissage: { name: 'Lissage', icon: 'lisseur', price: 35, place: 'fauteuil' },
  boucles: { name: 'Boucles', icon: 'boucle', price: 35, place: 'fauteuil' },
};

export const CLIENTS = [
  { id: 'rose', name: 'Rose', skin: '#f7cfb2', hair: '#6b3f26', curl: 0, eyes: '#5b8a4a', lashes: 1, robe: 1, top: '#f08a9b', bottom: '#fff4e0', shoes: '#b5485e', pitch: 1.25, cuts: ['carre', 'frange', 'plongeant', 'long'],
    hello: 'Coucou ! J\'ouvre une petite librairie demain, il me faut une tête de libraire chic.', bye: 'Je file ranger mes romans. À bientôt !' },
  { id: 'malik', name: 'Malik', skin: '#8a5636', hair: '#1d1512', curl: .3, coil: 1, eyes: '#3a2418', top: '#ffce54', bottom: '#3f6ea8', shoes: '#ffffff', pitch: .8, cuts: ['taper', 'afro'],
    hello: 'Salut chef ! J\'ai un match ce soir. Si je perds, je veux au moins perdre bien coiffé.', bye: 'Trop frais ! Je te garde une place dans les gradins.' },
  { id: 'ines', name: 'Inès', skin: '#dba479', hair: '#2c1a14', curl: .95, eyes: '#4b2e1c', lashes: 1, top: '#4fb6a8', bottom: '#e9eef2', shoes: '#ef7d57', pitch: 1.1, cuts: ['long', 'plongeant', 'longfrange'],
    hello: 'Bonjour ! Ma sœur se marie et j\'ai promis d\'être « raisonnable ». On change tout ?', bye: 'Ma sœur va être jalouse. Merci, merci !' },
  { id: 'theo', name: 'Théo', skin: '#fbdcc4', hair: '#c98a3c', curl: .35, eyes: '#4a7fb5', top: '#7aa95c', bottom: '#7a5a43', shoes: '#4b3a2e', glasses: '#3b3b46', pitch: .95, cuts: ['fade', 'mulet', 'brosse', 'bol'],
    hello: 'Euh, bonjour. J\'ai essayé de me couper les cheveux tout seul. On n\'en parle pas.', bye: 'Promis, je ne touche plus jamais à une paire de ciseaux.' },
  { id: 'mei', name: 'Mei', skin: '#f6d2ac', hair: '#17141a', curl: 0, eyes: '#2f2320', lashes: 1, robe: 1, top: '#7d6bc4', bottom: '#ffffff', shoes: '#3d3560', pitch: 1.3, cuts: ['frange', 'longfrange', 'plongeant', 'pixie'],
    hello: 'Hello ! Je dessine des BD et mon héroïne a une plus belle coupe que moi. C\'est injuste.', bye: 'Je vais la redessiner avec cette coupe !' },
  { id: 'gerard', name: 'Papi Gérard', skin: '#f2c3a5', hair: '#dcd8d2', curl: .15, eyes: '#5d7f9c', top: '#b2553f', bottom: '#5c6470', shoes: '#3a2c24', moustache: 1, glasses: '#a8823a', pitch: .62, cuts: ['brosse', 'ras', 'bol'],
    hello: 'Bonjour mon petit. Comme d\'habitude ! Ah, c\'est la première fois que je viens ? Comme d\'habitude quand même.', bye: 'Ça me rajeunit de vingt ans. Il en reste encore soixante.' },
  { id: 'awa', name: 'Awa', skin: '#6b4129', hair: '#241713', curl: .5, coil: 1, eyes: '#2b1a12', lashes: 1, robe: 1, top: '#ff8c42', bottom: '#2f8f83', shoes: '#ffd166', pitch: 1.05, cuts: ['afro', 'taper'],
    hello: 'Coucou ! Je chante au kiosque samedi. Ma coiffure doit s\'entendre jusqu\'au dernier rang !', bye: 'Tu viens samedi, hein ? Je te dédie une chanson.' },
  { id: 'bruno', name: 'Bruno', skin: '#e8b48e', hair: '#4a2c1c', curl: .2, eyes: '#4d5a36', top: '#5a7fb0', bottom: '#2f3a4c', shoes: '#6b4a33', beard: 1, pitch: .58, cuts: ['fade', 'ras', 'mulet', 'brosse'],
    hello: 'Bonjour. Je suis boulanger. J\'ai de la farine dans les cheveux depuis 2009.', bye: 'Demain, je t\'apporte des croissants. Sans cheveux dedans.' },
  { id: 'lina', name: 'Lina', skin: '#f3c8a0', hair: '#a4552c', curl: .6, eyes: '#6a8f3f', lashes: 1, top: '#f5e05e', bottom: '#5f86c9', shoes: '#e4574c', pitch: 1.45, cuts: ['carre', 'long', 'frange', 'pixie'],
    hello: 'Bonjour bonjour ! J\'ai fait la sieste dans un tas de feuilles. Ça se voit beaucoup ?', bye: 'Plus une seule feuille ! Enfin, je crois.' },
  { id: 'camille', name: 'Camille', skin: '#fce0cf', hair: '#e3c07a', curl: 0, eyes: '#4f93a8', lashes: 1, top: '#e8eef5', bottom: '#d9667b', shoes: '#3f4a63', pitch: 1, cuts: ['plongeant', 'pixie', 'carre', 'mulet'],
    hello: 'Bonjour ! Nouveau travail, nouvel appartement, même tête depuis dix ans. Aide-moi.', bye: 'Je me reconnais à peine, et c\'est parfait.' },
];

// La première journée présente chaque outil ; ensuite, les demandes varient.
export function makeDay(day) {
  const by = id => CLIENTS.find(c => c.id === id), shade = n => SHADES.find(s => s.name === n);
  if (day === 1) return [
    { client: by('rose'), cut: 'carre', services: ['shampoing', 'coupe'] },
    { client: by('malik'), cut: 'taper', services: ['coupe'] },
    { client: by('ines'), cut: 'long', services: ['lissage', 'couleur'], shade: shade('cuivre'), dye: 'tout' },
  ];
  return shuffle(CLIENTS).slice(0, Math.min(6, 2 + Math.ceil(day / 2))).map(client => {
    const cut = pick(client.cuts), long = /carre|plongeant|frange|long/.test(cut), services = [];
    if (Math.random() < .55) services.push('shampoing');
    if (Math.random() < .8) services.push('coupe');
    if (Math.random() < .5) services.push('couleur');
    if (long && Math.random() < .55) services.push(client.curl > .3 ? 'lissage' : 'boucles');
    if (!services.length) services.push('coupe');
    return { client, cut, services: services.slice(0, 3), shade: pick(SHADES), dye: long && Math.random() < .45 ? 'pointes' : 'tout' };
  });
}

export const wish = o => {
  const s = o.services.map(k => k === 'coupe' ? `une coupe « ${CUTS[o.cut].name} »` : k === 'couleur' ? (o.dye === 'pointes' ? `les pointes en ${o.shade.name}` : `une couleur ${o.shade.name}`) : k === 'lissage' ? 'un lissage bien brillant' : k === 'boucles' ? 'de jolies boucles' : 'un bon shampoing');
  return 'Je voudrais ' + (s.length > 1 ? s.slice(0, -1).join(', ') + ' et ' + s[s.length - 1] : s[0]) + ', s\'il te plaît !';
};

export const SHOP = [
  { id: 'fauteuil2', name: 'Deuxième fauteuil', desc: 'Pour préparer deux clients en même temps.', price: 120 },
  { id: 'cafe', name: 'Machine à café', desc: 'Les clients patientent deux fois plus longtemps.', price: 90 },
  { id: 'or', name: 'Ciseaux dorés', desc: 'Une coupe plus précise, qui pardonne les petits écarts.', price: 150 },
  { id: 'plantes', name: 'Coin jungle', desc: 'De grandes plantes. Pourboires +10 %.', price: 70 },
  { id: 'tapis', name: 'Tapis marguerite', desc: 'Un tapis tout rond au milieu du salon.', price: 50 },
  { id: 'guirlande', name: 'Guirlande lumineuse', desc: 'Des ampoules colorées le long du mur.', price: 60 },
  { id: 'mur', name: 'Papier peint pêche', desc: 'Des murs tout doux, à rayures.', price: 80 },
  { id: 'sol', name: 'Carrelage damier', desc: 'Un vrai sol de barbier rétro.', price: 110 },
];
export const verdict = s => s >= 95 ? 'Parfait !' : s >= 82 ? 'Superbe !' : s >= 65 ? 'Pas mal !' : s >= 40 ? 'Hum…' : 'Aïe !';
export const reaction = s => pick(s >= 90 ? ['Oh là là ! C\'est exactement ce que je voulais, en mieux !', 'Je ne vais plus jamais mettre de chapeau !', 'Attends… c\'est moi, ça ? Je suis sublime !']
  : s >= 72 ? ['J\'adore ! Tu as des doigts de fée.', 'Très joli ! Ça me va bien, non ?', 'Voilà une belle tête. Merci !']
  : s >= 50 ? ['C\'est… original. Je crois que je m\'y ferai.', 'Bon. Sous un certain angle, c\'est réussi.', 'Ma mère va me demander ce qui s\'est passé.']
  : ['Est-ce que… c\'est terminé ? Vraiment ?', 'Je vais acheter un bonnet. Un grand.', 'Ça repousse, hein ? Dis-moi que ça repousse.']);
