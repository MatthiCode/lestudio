// Tous les dialogues. Chaque liste est épuisée avant qu'une phrase ne revienne (voir `tirer`).
import { CUTS, PERMS, BARBES } from './data.js?v=19';

// À partir de la deuxième visite : la suite de la petite histoire de chacun.
const HISTOIRES = {
  rose: { retour: ['La librairie est ouverte ! Trois clients, dont mon chat en peluche. Je compte tout le monde.', 'J\'ai vendu un roman policier ce matin. J\'ai failli raconter la fin.', 'Je lance un club de lecture. Pour l\'instant, on parle surtout de gâteaux.', 'Un auteur vient dédicacer son livre demain. Il faut que je sois à la hauteur !', 'J\'ai rangé mes livres par couleur. C\'est très joli, et je ne retrouve plus rien.'],
    bye: ['Passe à la librairie, je te garde un bon roman.', 'Je vais relire mon chapitre préféré devant un miroir.', 'Allez, je retourne à mes étagères !'], ravi: ['On dirait la couverture d\'un beau roman !', 'Quel coup de théâtre ! J\'adore la fin.'] },
  malik: { retour: ['On a gagné trois à deux ! Le dernier but, c\'était de la tête. Merci la coupe.', 'Entraînement sous la pluie, hier. Mes cheveux ont mieux tenu que moi.', 'Le coach m\'a nommé capitaine ! Il me faut une tête de capitaine.', 'J\'apprends à jongler aux petits du quartier. Ils sont déjà meilleurs que moi.', 'Finale dimanche ! Je ne dors plus, je ne mange plus, je me coiffe.'],
    bye: ['Je file à l\'entraînement. Regarde-moi ce style !', 'Si je marque, je pointe mes cheveux du doigt. Ce sera pour toi.', 'Allez, à la prochaine mi-temps !'], ravi: ['But ! En pleine lucarne !', 'Avec ça, les autres vont oublier le ballon.'] },
  ines: { retour: ['Le mariage était magnifique. Sur les photos, on ne voit que mes cheveux. Oups.', 'Ma sœur veut la même coiffure que moi. J\'ai dit que c\'était un secret.', 'J\'ai adopté un cactus. Il pique, mais il m\'écoute.', 'J\'ai commencé la danse. Mes pieds ne sont pas au courant.', 'Repas de famille ce soir. Je veux que ma tante en lâche sa fourchette.'],
    bye: ['Je vais passer devant chez ma sœur. Lentement.', 'Je garde ton adresse pour moi toute seule !', 'Ce soir, je danse. Enfin, j\'essaie.'], ravi: ['« Raisonnable », c\'est terminé. Vive moi !', 'Vite, une photo pour ma sœur !'] },
  theo: { retour: ['J\'ai tenu parole : aucun ciseau. Par contre, j\'ai essayé la colle. Une petite mèche.', 'J\'ai planté des tomates. Elles poussent moins vite que mes cheveux.', 'Quelqu\'un m\'a dit bonjour dans la rue ! Je crois que c\'est grâce à la dernière coupe.', 'J\'ai un rendez-vous ce soir. Un vrai. Avec une vraie personne.', 'J\'ai cherché mes lunettes une heure. Elles étaient dans mes cheveux.'],
    bye: ['Bon, je vais essayer de ne rien casser d\'ici demain.', 'Merci. Je me sens presque sûr de moi. Presque.', 'Je rentre par la grande rue, pour une fois.'], ravi: ['Oh. Oh ! C\'est moi qui suis dans le miroir ?', 'Je vais éviter les bonnets, les casques et le vent.'] },
  mei: { retour: ['Mon héroïne a changé de coupe au chapitre quatre. C\'est la tienne, bien sûr.', 'J\'ai dessiné toute la nuit. Il y a de l\'encre jusque dans ma frange.', 'Une maison d\'édition m\'a répondu ! Ils ont écrit « peut-être ». C\'est presque « oui » !', 'Je cherche une tête de méchant. Tu connais quelqu\'un de très mal coiffé ?', 'J\'ai une page blanche depuis mardi. Une nouvelle tête, ça donne des idées.'],
    bye: ['Je file dessiner avant d\'oublier !', 'Tu apparais page douze. Je t\'ai fait de grands ciseaux.', 'Fin du chapitre. À suivre !'], ravi: ['Ça mérite une double page en couleurs !', 'Bam ! Wow ! Là, il faut des étoiles tout autour.'] },
  gerard: { retour: ['Comme d\'habitude ! Cette fois, j\'ai le droit de le dire.', 'J\'ai gagné aux boules. Marcel dit que j\'ai triché. Marcel a raison.', 'Mon petit-fils m\'a offert un téléphone. Je m\'en sers pour caler la table.', 'De mon temps, on se coiffait avec de l\'eau et du courage.', 'J\'ai pêché un poisson grand comme ça. Bon, comme ça. Bon, d\'accord, une botte.'],
    bye: ['Je vais montrer ça à Marcel. Il n\'a plus un cheveu, le pauvre.', 'Merci, mon petit chat. Garde la monnaie, si tu en trouves.', 'Allez, c\'est l\'heure de ma sieste.'], ravi: ['Ma parole, on dirait ma photo de mariage !', 'Attention, les dames du club de cartes vont se battre.'] },
  awa: { retour: ['Le concert ? On m\'a demandé deux rappels ! Et l\'adresse de mon salon.', 'J\'écris une chanson sur toi. Pour l\'instant, ça rime avec « peigne ».', 'J\'ai la voix fatiguée. Alors ce sont mes cheveux qui vont parler.', 'On répète dans mon garage. Les voisins chantent aussi, mais plus fort et moins contents.', 'Je passe à la radio demain ! Oui, je sais, on ne me verra pas. Et alors ?'],
    bye: ['La la la… Pardon, c\'est la joie qui sort.', 'Je t\'envoie une place au premier rang !', 'Je vais chanter tout le long du chemin.'], ravi: ['Ça, c\'est une coiffure qui chante juste !', 'Bravo, bravo ! Une autre, une autre !'] },
  bruno: { retour: ['Je t\'avais promis des croissants. Je les ai mangés en route. Pardon.', 'J\'ai inventé un pain au fromage et au miel. Je n\'en dors plus.', 'Debout à trois heures tous les matins. Mes cheveux, eux, se lèvent à midi.', 'Un client a trouvé que ma baguette était trop cuite. Je m\'en remets doucement.', 'J\'ai fait un gâteau en forme de salon de coiffure. Il s\'est un peu affaissé.'],
    bye: ['Passe demain, la première fournée est pour toi.', 'Je retourne à mon four. Avec style.', 'Merci. C\'est du travail soigné. Je m\'y connais.'], ravi: ['Doré comme il faut, croustillant sur les bords. Parfait.', 'C\'est beau comme une brioche qui sort du four.'] },
  samir: { retour: ['J\'ai fait un vase si beau que je n\'ose pas y mettre de fleurs.', 'J\'ai retrouvé la petite cuillère. Elle était bien dans la barbe.', 'Mon four a chauffé toute la nuit. Moi aussi, un peu.', 'Un chat dort dans mon plus grand bol. Je crois qu\'il est vendu avec.', 'J\'ai voulu faire une tasse. C\'est devenu une assiette. J\'assume.'],
    bye: ['Je retourne à mon tour. Il tourne, lui aussi.', 'Passe à l\'atelier, tu repartiras avec un bol.', 'Merci. C\'est du travail de la main, ça se voit.'], ravi: ['C\'est tourné comme un beau vase !', 'Une pièce unique ! Je la signe.'] },
  anton: { retour: ['J\'ai distribué cent trois lettres. Et une carte postale pour moi, de ma part.', 'Le chien du kiosque m\'aime bien, maintenant. Il ne mord plus que le sac.', 'J\'ai pédalé contre le vent. Ma moustache a freiné tout le long.', 'Quelqu\'un a écrit « au plus gentil du village ». J\'ai sonné partout.', 'J\'ai un timbre rare. Il était collé sur ma chaussure.'],
    bye: ['Je reprends ma tournée. Dring dring !', 'Tu n\'as pas de courrier aujourd\'hui, mais tu as mon sourire.', 'Avec ça, même les factures seront bien reçues.'], ravi: ['Affranchi, tamponné, parfait !', 'À livrer d\'urgence à tout le village !'] },
  lina: { retour: ['J\'ai grimpé au plus grand arbre du village ! Redescendre, c\'était moins rigolo.', 'J\'ai une collection de cailloux. Tu veux voir ? J\'en ai au moins un.', 'J\'ai fabriqué une cabane. Il manque les murs, et le toit aussi.', 'J\'ai couru après un papillon jusqu\'à la rivière. Devine qui est tombé dedans.', 'J\'ai mis du miel sur ma tartine. Et un petit peu ailleurs.'],
    bye: ['Je vais faire la roue pour voir si ça tient !', 'Le dernier arrivé à la rivière a perdu !', 'Je t\'ai laissé un caillou sur le comptoir. C\'est mon préféré.'], ravi: ['Wouah ! On dirait une princesse pirate !', 'C\'est trop trop trop trop bien !'] },
  camille: { retour: ['Mon nouveau travail se passe bien ! J\'ai déjà trouvé la machine à café.', 'J\'ai monté une étagère sans aucune aide. Il reste onze vis. C\'est normal ?', 'Mes collègues me demandent qui me coiffe. Je réponds « une légende ».', 'J\'ai une présentation demain. Si ma voix tremble, ils regarderont mes cheveux.', 'J\'ai fini de vider mes cartons. J\'ai retrouvé ma brosse, trois ans après.'],
    bye: ['Je rentre chez moi. Mon chez-moi ! J\'adore dire ça.', 'Demain, au bureau, j\'arrive au ralenti.', 'Encore un carton de réglé, et le plus important.'], ravi: ['Nouvelle tête, nouvelle vie. Je signe où ?', 'Dix ans de retard rattrapés en une séance !'] },
};

// Souvenir de la dernière visite.
const SOUVENIR = {
  bien: ['Salut {nom} ! J\'ai reçu des compliments toute la semaine grâce à toi.', 'Je suis de retour ! La dernière fois, c\'était tellement réussi.', '{nom} ! Je ne laisse plus personne d\'autre toucher à mes cheveux.', 'Tu te souviens de ma tête ? Moi, je me souviens de tes ciseaux. Quel talent !', 'La dernière coiffure a tenu jusqu\'à ce matin. Un record !'],
  moyen: ['Bonjour {nom} ! La dernière fois, c\'était pas mal. On vise encore mieux ?', 'Me revoilà ! Cette fois, on soigne les finitions, d\'accord ?', 'Salut ! J\'ai fini par m\'habituer à la dernière coiffure. Presque.'],
  rate: ['Je te laisse une deuxième chance, {nom}. Mes cheveux ont peur, mais pas moi.', 'Bonjour… J\'ai porté un chapeau pendant des jours. On fait la paix ?', 'Tu te rappelles la dernière fois ? Moi oui. Alors, doucement, hein.', 'Ça a repoussé ! Enfin, presque partout. On recommence ?'],
};
const RELANCE = ['Alors, c\'est à moi ?', 'Je suis toujours là ! Et mes cheveux aussi.', 'Ta banquette est très confortable, mais bon…', 'J\'ai compté les carreaux du sol. Deux fois.', 'Prends ton temps. Mais pas trop quand même !', 'On y va, maintenant ?'];

const DEMANDES = ['Je voudrais {soins}, s\'il te plaît !', 'Alors pour moi, ce sera {soins}.', 'J\'ai bien réfléchi : {soins} !', 'Tu peux me faire {soins} ?', 'Au programme aujourd\'hui : {soins}.', 'J\'hésitais, mais c\'est décidé : {soins} !', 'Il me faudrait {soins}. C\'est possible ?', 'Fais-moi {soins}. Je te fais confiance !', 'Tu devines ? Non ? {Soins} !', 'J\'en ai rêvé cette nuit : {soins}.', 'On m\'a dit le plus grand bien de « {salon} ». Je voudrais {soins} !', 'Tout le monde parle de « {salon} » ! Pour moi, {soins}, s\'il te plaît.'];
const SOINS = {
  shampoing: ['un bon shampoing', 'un shampoing tout doux', 'un shampoing plein de mousse'], coupe: ['{envie}'], tout: ['une couleur {teinte}', 'tous les cheveux en {teinte}'], pointes: ['les pointes en {teinte}', 'juste les pointes en {teinte}'],
  balayage: ['un balayage {teinte}', 'un joli balayage {teinte}', 'des mèches éclaircies en {teinte}', 'un balayage, éclairci jusqu\'à avoir un {teinte}'],
  barbe: ['{barbe}'],
  lissage: ['un lissage bien brillant', 'un lissage impeccable', 'des cheveux bien lisses'], boucles: ['de jolies boucles', 'des boucles bien rebondies', 'plein de boucles'],
  permanente: ['une permanente {perm}', 'une vraie permanente {perm}', 'une permanente {perm}, avec les bigoudis et tout'],
};

const ENVIES = { carre: 'un carré droit', plongeant: 'un carré plongeant', frange: 'un carré à frange', long: 'les pointes rafraîchies', longfrange: 'une coupe longue à frange', bol: 'une coupe au bol', fade: 'un dégradé américain', pixie: 'une coupe pixie', brosse: 'une coupe en brosse', ras: 'une coupe rase', mulet: 'un mulet', texture: 'une coupe texturée, un peu décoiffée', boucledessus: 'les côtés courts et de la longueur dessus', criniere: 'une crinière en étages', afro: 'une afro dégradée', taper: 'un dégradé afro court' };

const MOI = {
  coupe: ['Bonne idée, ça va bien t\'aller !', 'Je prépare mes ciseaux. Ne bouge plus !', 'J\'adore cette coupe. Installe-toi !', 'Je vois exactement ce qu\'il te faut.', 'On y va mèche par mèche, tranquillement.'],
  couleur: ['J\'ai tout ce qu\'il faut au bar à couleurs !', 'Je sors les pigments, ça va être beau.', 'Excellent choix. On mélange ça ensemble ?', 'Prépare-toi, ça va briller !'],
  balayage: ['Un balayage ? Mon préféré ! Une mèche sur deux, et on fond le tout.', 'Je prépare le décolorant. Rouge, orange, jaune… on s\'arrête pile où tu veux !', 'Tu vas voir, on dirait un retour de vacances.', 'Tout l\'art, c\'est qu\'on ne voie pas où ça commence.'],
  shampoing: ['Installe-toi, on va prendre soin de toi.', 'L\'eau est tiède, la mousse est prête.', 'Ferme les yeux et détends-toi.', 'Un bon massage de tête, ça te dit ?'],
  barbe: ['La barbe, c\'est de l\'architecture. On commence !', 'Serviette chaude, blaireau, rasoir : tout est prêt.', 'Lève un peu le menton. Et surtout, on ne rit pas !', 'On taille, on mousse, on rase. Du grand art.'],
  lissage: ['On va dompter tout ça en douceur.', 'Le lisseur chauffe, installe-toi !', 'Pas un cheveu ne dépassera.'], boucles: ['Des boucles ? J\'en rêvais aussi !', 'Le fer est chaud, c\'est parti pour les boucles.', 'Ça va rebondir dans tous les sens !'],
  permanente: ['Une permanente ? Je sors mes bigoudis !', 'Il faudra un peu de patience, mais ça tiendra des mois.', 'Rouler, poser, dérouler… et voilà la magie.', 'Attention, ça va prendre du volume !'],
};
const OUI = ['C\'est parti !', 'Suis-moi !', 'Allons-y !', 'Avec plaisir !'], NON = ['Un petit instant', 'J\'arrive bientôt', 'Patiente un peu'];

const AVIS = [
  [90, ['Oh là là ! C\'est exactement ce que je voulais, en mieux !', 'Je ne vais plus jamais mettre de chapeau !', 'Attends… c\'est vraiment moi, ça ?', 'Je crois que je vais pleurer. De joie, hein !', 'Tu as de la magie dans les mains !', 'Je vais marcher très lentement, pour que tout le monde me voie.', 'Tourne le miroir ! Encore ! Encore un peu !', 'Personne n\'est prêt pour cette tête-là.']],
  [72, ['J\'adore ! Tu as des doigts de fée.', 'Très joli ! Ça me va bien, non ?', 'Voilà une belle tête. Merci !', 'Ah oui, ça change ! En bien, je précise.', 'J\'ai la tête toute légère, tout à coup.', 'C\'est frais, c\'est net, c\'est chouette.', 'Je garde ! De toute façon, c\'est collé.']],
  [50, ['C\'est… original. Je crois que je m\'y ferai.', 'Bon. Sous un certain angle, c\'est réussi.', 'Ma mère va me demander ce qui s\'est passé.', 'De loin, dans le noir, c\'est superbe.', 'C\'est un style. Lequel, je ne sais pas.', 'Hum. On va dire que c\'est la mode de demain.']],
  [0, ['Est-ce que… c\'est terminé ? Vraiment ?', 'Je vais acheter un bonnet. Un grand.', 'Ça repousse, hein ? Dis-moi que ça repousse.', 'Je crois que mon miroir est cassé. Dis-moi qu\'il est cassé.', 'Tu avais les yeux ouverts, pendant la coiffure ?', 'C\'est audacieux. Beaucoup trop audacieux.']],
];
const AVIS_SOIN = {
  couleur: ['Ce {teinte}, je ne m\'en lasse pas !', 'Regarde comme ce {teinte} attrape la lumière !'], coupe: ['« {coupe} », hein ? Ça porte bien son nom !', 'Les bords sont si nets ! On dirait de la magie.'],
  balayage: ['On dirait que j\'ai passé l\'été à la plage !', 'C\'est tellement fondu ! On ne voit pas où ça commence.', 'Ces reflets {teinte}, c\'est du soleil en mèches !'],
  barbe: ['Touche ma joue ! Non, vraiment, touche !', 'Les contours sont si nets qu\'on dirait un dessin.', 'Mon menton est de sortie, et il est ravi.', 'J\'ai l\'air d\'un vieux loup de mer. Ou d\'un jeune premier. J\'hésite.'],
  lissage: ['C\'est si lisse que mes doigts glissent dedans !', 'On pourrait se voir dedans !'], boucles: ['Boing ! Regarde comme ça rebondit !', 'Ces boucles ont plus d\'énergie que moi !'], permanente: ['Quel volume ! Je vais devoir me baisser pour passer les portes.', 'On dirait une star de la chanson. Il me manque le micro.', 'Je secoue la tête et tout suit. C\'est magnifique !'], shampoing: ['Mmm, ça sent bon jusqu\'à la rivière !', 'Je n\'ai jamais eu la tête aussi légère.'],
};
const ADIEU_TRISTE = ['Bon… au revoir. Je passe par la ruelle.', 'Je vais rentrer très vite. Et sans me retourner.', 'Au revoir. Si on te demande, on ne se connaît pas.', 'Merci quand même. C\'est l\'intention qui compte.', 'Tu n\'aurais pas un sac en papier, par hasard ?'];
const FINS = [[4, ['Tout le quartier parle de ton salon !', 'Quelle journée ! Même les oiseaux ont l\'air mieux coiffés.', 'On fait déjà la queue pour demain.', 'Le village n\'a jamais été aussi beau.']], [3, ['Une bonne journée. Les clients reviendront.', 'Du bon travail. Demain, ce sera encore mieux.', 'Le balai peut se reposer, et toi aussi.']], [0, ['Demain, on fera mieux. Les cheveux, ça repousse.', 'Une journée compliquée. Ça arrive aux meilleurs.', 'Le marchand de chapeaux te remercie.']]];

// Pioche une phrase pas encore entendue. Quand tout est passé, on recommence en écartant la moitié la plus récente.
export function tirer(save, cle, liste) {
  const vus = save.vu ||= {}; let v = (vus[cle] || []).filter(i => i < liste.length); if (v.length >= liste.length) v = v.slice(-Math.floor(liste.length / 2) || liste.length);
  const libres = liste.map((_, i) => i).filter(i => !v.includes(i)), k = libres[Math.random() * libres.length | 0]; vus[cle] = [...v, k]; return liste[k];
}
const remplir = (t, m) => t.replace(/\{(\w+)\}/g, (_, k) => m[k] ?? '');
const mots = (save, o) => ({ nom: save.perso?.nom || 'toi', salon: save.deco?.nom || 'Le Studio', coupe: CUTS[o.cut]?.name, envie: ENVIES[o.cut], teinte: o.shade?.name, perm: PERMS[o.perm]?.nom, barbe: BARBES[o.barbe]?.envie });
const palier = (table, n) => { const i = table.findIndex(([min]) => n >= min); return [i, table[i][1]]; };

export function bonjour(save, c) {
  const v = save.visites?.[c.id]; if (!v) return c.hello;
  if (v.fois % 3 === 2 && v.note) { const k = v.note >= 4 ? 'bien' : v.note === 3 ? 'moyen' : 'rate'; return remplir(tirer(save, 'souvenir.' + k, SOUVENIR[k]), { nom: save.perso?.nom || 'toi' }); }
  const h = HISTOIRES[c.id].retour, cle = 'retour.' + c.id, vus = (save.vu ||= {})[cle] || [], suite = h.findIndex((_, i) => !vus.includes(i));
  if (suite < 0) return tirer(save, cle, h); save.vu[cle] = [...vus, suite]; return h[suite]; // l'histoire avance dans l'ordre
}
const REGLER = ['Combien je te dois ?', 'J\'ai préparé mes pièces !', 'Je règle tout de suite. Avec le sourire !', 'Voilà, j\'ai vidé la tirelire. Ça suffira ?', 'Je peux payer en boutons ? Non ? Bon, en pièces alors.', 'Ta caisse fait « ding » ? J\'adore quand ça fait « ding ».', 'Alors, la note ?'];
export const regler = save => tirer(save, 'regler', REGLER);
export const relance = save => tirer(save, 'relance', RELANCE);
export function demande(save, o) {
  const m = mots(save, o), s = o.services.map(k => { const q = k === 'couleur' ? (o.dye === 'pointes' ? 'pointes' : 'tout') : k; return remplir(tirer(save, 'soin.' + q, SOINS[q]), m); });
  const soins = s.length > 1 ? s.slice(0, -1).join(', ') + ' et ' + s.at(-1) : s[0]; return remplir(tirer(save, 'demande', DEMANDES), { soins, Soins: soins[0].toUpperCase() + soins.slice(1) });
}
// La première fois qu'on fait une coupe, on donne le conseil ; ensuite, on bavarde.
export function reponse(save, o) {
  const k = o.services[0]; if (o.services.includes('coupe')) { const vus = save.vu ||= {}, d = vus.conseils ||= []; if (!d.includes(o.cut)) { d.push(o.cut); return CUTS[o.cut].tip; } }
  return tirer(save, 'moi.' + k, MOI[k]);
}
// Quand il n'y a pas assez de fleurs pour la couleur demandée.
const MANQUE = {
  dire: ['Pour ce {teinte}, il me manque {doses}. Ça se cueille {ou}.', 'Mes tubes sont presque vides : {doses} à trouver. Je sais où : {ou}.', 'Il me faudrait encore {doses}. J\'irai voir {ou}.'],
  choix: ['Avant de mélanger, il me manque {doses}…', 'Aïe, plus assez de fleurs : il manque {doses}.', 'Le tube est vide ! Il me faut {doses}.'],
  attend: ['Va, je garde le fauteuil au chaud.', 'Des fleurs fraîches, rien que pour moi ? Prends ton temps. Enfin, pas trop.', 'Rapporte-moi aussi un peu de soleil !'],
  sans: ['Pas de couleur aujourd\'hui ? Bon. Tant pis, continue.', 'Oh. Je me voyais déjà en {teinte}. Une autre fois.', 'Dommage. J\'avais choisi mes chaussettes exprès.'],
  part: ['Rien d\'autre ? Alors je reviendrai quand ça aura fleuri.', 'Je venais juste pour ça… À une prochaine fois.', 'Je comprends. Les fleurs, ça ne se commande pas.'],
};
export const manque = (save, cle, o, m = {}) => remplir(tirer(save, 'manque.' + cle, MANQUE[cle]), { ...mots(save, o), ...m });
export const choix = save => [[tirer(save, 'oui', OUI), true], [tirer(save, 'non', NON), false]];
export function avis(save, c, o, score) {
  const [i, liste] = palier(AVIS, score), r = Math.random();
  if (i < 2 && r < .34) return tirer(save, 'ravi.' + c.id, HISTOIRES[c.id].ravi);
  if (i < 2 && r < .6) { const k = o.services.at(-1); return remplir(tirer(save, 'avis.' + k, AVIS_SOIN[k]), mots(save, o)); }
  return tirer(save, 'avis' + i, liste);
}
export const adieu = (save, c, note) => note >= 3 ? tirer(save, 'bye.' + c.id, [c.bye, ...HISTOIRES[c.id].bye]) : tirer(save, 'triste', ADIEU_TRISTE);
export const bilanJour = (save, moy) => { const [i, l] = palier(FINS, moy); return tirer(save, 'fin' + i, l); };
export const noter = (save, id, note) => { const v = (save.visites ||= {})[id] ||= { fois: 0 }; v.fois++; v.note = note; };

// ---- Dehors
const RUE = {
  invite: ['Oh, c\'est toi, le salon ? J\'ai justement un épi qui n\'écoute personne.', 'Bonjour ! Je me promène pour oublier ma frange.', 'Belle journée, hein ? Dommage pour ma tête.', 'Je cherchais un signe pour changer de coupe. Tu es un signe ?', 'On m\'a parlé de ton salon à la boulangerie. En bien, je précise.', 'Dis donc, tu fais aussi les rattrapages ? J\'ai essayé tout seul.'],
  demande: ['Passe au salon, je m\'occupe de toi !', 'J\'ai un fauteuil pour toi, si tu veux !', 'Et si on arrangeait ça tout de suite ?', 'Viens, c\'est ma tournée de ciseaux !'],
  oui: ['Vraiment ? J\'y vais tout de suite !', 'Oh oui ! Je cours. Enfin, je marche vite.', 'Tu me sauves la semaine !'],
  soir: ['Avec plaisir ! Je viens demain matin.', 'Demain, première heure. Promis !'],
  bavarde: ['Des coquelicots ? Il y en a plein autour de la fontaine.', 'Les bleuets ont toujours les pieds au bord de l\'eau. Suis la rivière.', 'Dans la forêt, il y a une fleur qui sent le chocolat. Je te jure !', 'Les tournesols du verger regardent tous vers la mer.', 'La prairie est blanche de marguerites, ces jours-ci.', 'Du haut du phare, on voit toute l\'île. Et le linge de Basile.', 'Il y a une bouteille sur la plage, chaque matin. Personne ne sait qui écrit.', 'À la clairière, assieds-toi sur une souche. Elles sont faites pour ça.', 'Mon record de ricochets ? Six. Bon, cinq.', 'Les fruits du verger sont à tout le monde. Secoue l\'arbre, il a l\'habitude.', 'Il paraît que Basile a trouvé un juke-box dans un grenier.', 'La fontaine exauce les vœux. Les petits, surtout.', 'J\'adore ce chemin. On y sent le pain et le shampoing.', 'Si tu colles une affiche au kiosque, tout le monde la lit. On n\'a que ça à faire.', 'Les fleurs du bord du chemin, tu peux les cueillir. Personne ne les compte.', 'Colette met trois œufs dans sa brioche. Ne dis pas que je te l\'ai dit.', 'Je ne fais rien. C\'est très occupant.'],
  complet: ['File, tu as déjà du monde qui t\'attend ! Une autre fois.', 'Ta journée est bien remplie, on dirait. Je passerai une autre fois.'],
  colette: ['Tout chaud, tout beau ! Des croissants pour ta banquette ? Un client qui mange est un client content.', 'Bonjour mon chou ! Je te mets un panier pour le salon ?', 'La fournée de l\'instant ! Tes clients vont t\'adorer. Et laisser plus de pourboire.', 'J\'ai fait trop de croissants. C\'est faux, on n\'en fait jamais trop. Tu en veux ?'],
  colette2: ['Tu as déjà ton panier ! Laisse-en pour les autres.', 'Encore ? Tu les manges toi-même, avoue.', 'Reviens demain, je tenterai le pain au chocolat géant.'],
  basile: ['Ah, l\'œil d\'expert ! Regarde ça : {objet}, à moitié prix.', 'Affaire du jour : {objet}. Presque jamais tombé par terre.', 'J\'ai déniché ça ce matin : {objet}. Ça t\'attendait, c\'est évident.', 'Pour toi : {objet}. Je n\'accepte pas les billets de Monopoly.'],
  basile2: ['Plus rien à cette heure-ci. Demain, j\'aurai autre chose !', 'Tu m\'as dévalisé ! Repasse demain.'],
  voeu: ['La pièce fait « plouf ». Tu te sens en veine.', 'Un poisson te regarde. Il a l\'air d\'accord.', 'Ton vœu est parti. Il devrait arriver avant ce soir.', 'Plouf ! L\'eau frétille. C\'est bon signe, enfin tu crois.'],
  voeu2: ['Un seul vœu par jour, c\'est la règle de la fontaine.', 'La fontaine réfléchit encore au premier.'],
  affiche: ['Tu colles ton affiche bien droite. Presque droite. Demain, il y aura du monde !', 'Ton affiche cache celle du concours de tartes. Tant pis pour les tartes.'],
  anatole: ['Bienvenue chez Fauteuils & Cie ! Assieds-toi. Enfin non, regarde d\'abord.', 'Ah, un coiffeur ! Enfin quelqu\'un qui comprend l\'importance d\'un bon dossier.', 'Entre, entre ! Tout ce qui brille est à vendre, sauf mes lunettes.', 'Un bon fauteuil, c\'est la moitié d\'une bonne coupe. L\'autre moitié, c\'est toi.'],
  anatole2: ['Il est déjà à toi, celui-là. Excellent goût, d\'ailleurs. Le tien, donc le mien.', 'Déjà acheté ! On le met où ?'],
  anatoleOui: ['Vendu ! Je te le livre tout de suite, le facteur me doit un service.', 'Excellent choix ! J\'en ai la larme à la moustache.', 'Emballé, c\'est pesé ! Enfin, pesé surtout.'],
  anatoleNon: ['Prends ton temps. Il ne va pas s\'enfuir, il est à roulettes mais poli.', 'Pas de souci ! Je le garde au chaud.'],
  touriste: ['Tu n\'es pas d\'ici, toi ! Bienvenue sur l\'île.', 'Une visite ? Ça tombe bien, il fait beau.', 'Ta coiffure a bien supporté le bateau, dis donc.', 'Chez {hote}, on ressort toujours avec le sourire. Et une frange.', 'Tu repars avant ce soir ? Le ponton grince, ne t\'inquiète pas.'],
  coletteV: ['Une tête nouvelle ! Tiens, goûte ça, c\'est pour les gens qui viennent par la mer.', 'Tu connais {hote} ? Tous les matins, un croissant et une histoire.'],
  basileV: ['Je garde mes affaires pour les gens de l\'île. Mais regarde, regarde !', '{hote} m\'a déjà pris la moitié du stock.'],
  affiche2: ['Ton affiche est toujours là. Un oiseau la lit.', 'L\'affiche tient bon ! Attends demain.'],
};
export const rue = (save, cle, m = {}) => remplir(tirer(save, 'rue.' + cle, RUE[cle]), m);

// ---- Avec les objets : de petites pensées, au-dessus de la tête du joueur
const PENSEES = {
  foret: ['Le bois craque. C\'est sa façon de dire bonjour.', 'Ça sent la résine et le champignon.', 'Un écureuil me regarde. Il a un meilleur brushing que moi.', 'On n\'entend plus que les feuilles.', 'Il ne manque que les guimauves.'],
  coquillage: ['On entend la mer. Et un peu mon cœur.', 'Celui-ci a une jolie frange.', 'Personne ne le réclame ? Hop.', 'Tout nacré. On dirait un balayage.'],
  fruit: ['Croc ! Bien sucré.', 'Le jus coule jusqu\'au coude.', 'Merci, l\'arbre. Et pardon.', 'Encore tiède de soleil.'],
  ricochet: ['Plouf. On dira que c\'était voulu.', 'Le caillou n\'avait pas envie.', 'Il faut le poignet. C\'est comme aux ciseaux.'],
  ricochetB: ['Oh ! Tu as vu ça ?', 'La grenouille applaudit.', 'Tout est dans le poignet !'],
  plage: ['Trois tours et un drapeau. Du beau travail.', 'La marée lui fera une nouvelle coupe.', 'Du sable plein les chaussures, tant pis.'],
  phare: ['Toute l\'île d\'un coup d\'œil…', 'Mon salon, vu d\'ici, on dirait un jouet.', 'Le vent me décoiffe. Je ne dirai rien.'],
  sentir: ['Mmm… ça sent le printemps.', 'Atchoum ! Pardon, les fleurs.', 'Une abeille est passée avant moi.', 'Ça sent meilleur que la laque.', 'Un parfum de miel et de pluie.', 'Il me faudrait ça en shampoing.'],
  cueillie: ['Oh, quelle merveille !', 'Ça fera une belle couleur.', 'Cette teinte-là, je la garde pour quelqu\'un.', 'J\'ai du pollen plein le tablier.', 'Celle-ci, elle m\'attendait.', 'Hop ! Dans le bouquet.', 'Pardon, la coccinelle.', 'Doucement, par la tige…'],
  repos: ['Ouf. Mes pieds me disent merci.', 'Cinq minutes. Peut-être dix.', 'On est bien, là.', 'Tiens, ce nuage a une frange.', 'J\'entends des ciseaux dans ma tête.', 'Je pourrais rester ici toute la journée.'],
  siege: ['Alors c\'est ça que voient mes clients.', 'Ce fauteuil est drôlement confortable.', 'Et pour moi, ce sera… rien du tout.', 'Bonjour, moi. Tu as une petite mèche, là.'],
  cafe: ['Un café, et c\'est reparti !', 'Aïe, chaud !', 'Bien serré, comme mes nattes.', 'Le meilleur moment de la journée.'],
  bonbons: ['À la fraise ! Mes préférés.', 'Un seul. Bon, deux.', 'Ça colle aux dents, mais ça vaut le coup.'],
  jukebox: ['Et un, deux, trois !', 'J\'adore cette chanson !', 'Mes ciseaux dansent tout seuls.'],
  aquarium: ['Le petit orange me fait un clin d\'œil.', 'Blub.', 'Eux au moins, ils n\'ont jamais d\'épis.'],
  table: ['« Dix coupes pour l\'été ». Je les connais toutes.', 'Ce magazine a trois ans. Les coupes aussi.', 'Oh, un article sur les franges !'],
  perruque: ['Toi, tu ne bouges jamais. Client idéal.', 'Un petit coup de peigne, et voilà.', 'Tu es superbe, comme toujours.'],
  miroir: ['Pas mal du tout.', 'Miroir, dis-moi : quelle est la plus belle coupe du village ?', 'Je me ferais bien une petite couleur.'],
  soupe: ['Une bonne soupe, et tout va mieux.', 'Trop de sel ? Non. Parfait.', 'Ça mijote, ça sent bon, je suis chez moi.', 'La recette de mamie. Presque.'],
  lecture: ['« Pour une frange droite, respire et coupe au ras du peigne. »', '« Une boucle ne se force pas, elle s\'apprivoise. »', '« Un bon coiffeur écoute avant de couper. »', '« Le balayage, c\'est le soleil avec un pinceau. »', '« Rincer tiède, toujours tiède. »', '« Il n\'y a pas de mauvais épi, seulement des épis pressés. »'],
  bain: ['Aaah… de la mousse jusqu\'au menton.', 'Je me fais un shampoing, pour changer.', 'Mes doigts vont ressembler à des pruneaux.'],
  escalier: ['On va où ?', 'Monter ? Descendre ? Les deux ?', 'Mes mollets me remercieront plus tard.'],
  piano: ['Les voisins applaudissent. Ou alors, ils frappent au mur.', 'Do, ré, mi, coupe, sol…', 'Il manque une note. Elle est tombée sous le tapis.', 'Je dédie ce morceau à ma brosse préférée.'],
  toile: ['Encore une touche de rose… Voilà !', 'Je signe en bas, avec une petite paire de ciseaux.', 'Un pinceau, c\'est comme un balayage.'], toile2: ['La peinture sèche. Une toile par jour, pas plus.', 'J\'ai encore du bleu sur le nez.'],
  portant: ['Rien à me mettre. Enfin, cinq choses.', 'Ce tablier irait bien avec des étoiles.'],
  lunette: ['Je vois mon salon d\'ici ! Et ma tasse, que j\'ai oubliée.', 'Il fait trop jour pour les étoiles. Je reviendrai ce soir.', 'Tiens, Colette goûte ses propres croissants.'], ciel2: ['Des nuages arrivent. La suite demain soir !', 'Une nouvelle étoile par nuit, ça suffit au bonheur.'],
  hamac: ['Ça balance, ça balance…', 'Une étoile filante ! Vite, un vœu.', 'D\'ici, le village tient dans ma main.', 'Encore cinq minutes, et je rentre.'],
  graine: ['Bois, petite graine.', 'Elle a bougé. Je te jure qu\'elle a bougé.', 'Je lui raconte ma journée, ça l\'aide à pousser.'], graine2: ['Elle a assez bu pour aujourd\'hui.', 'Patience. Ça ne pousse pas comme des cheveux.'],
  bricole: ['Un clou, deux clous, aïe, trois clous.', 'Le secret, c\'est de mesurer. Ensuite, on improvise.', 'Il reste une vis. C\'est toujours bon signe.'], bricole2: ['La colle sèche. Je continuerai demain.'],
  sirop: ['Fraise, pomme ou miel ? Les trois.', 'Glou.', 'Un sirop de cave, dix ans d\'âge. Enfin, dix jours.'], piste: ['Plus personne ne regarde ? Alors on y va !', 'Cette boule brille plus que mes ciseaux.', 'Un pas à gauche, un pas à droite, et… pardon, le tonneau.'],
  coffre: ['Des pièces ! C\'est moi qui les avais cachées. Merci, moi.', 'Sous une vieille brosse… quelques pièces.'], coffre2: ['Plus rien, à part un ticket de bus de 1998.', 'Vide. Il se remplira bien d\'ici demain.'],
  source: ['Aaah… on dirait un shampoing pour tout le corps.', 'L\'eau est juste à la bonne température.', 'Je ne sens plus mes épaules. C\'est merveilleux.', 'Bloup, bloup, bloup.'], cristal: ['Il chante quand on le touche !', 'On dirait une mèche de glace.'], cristal2: ['Les autres sont encore tout petits. Je reviendrai demain.'],
  peche: ['Ça mord ! Ça mord !', 'Chut… il ne faut pas les réveiller.', 'Le lac est plus profond qu\'il n\'en a l\'air.'],
  the: ['Un nuage de lait, deux sucres, zéro souci.', 'Mes clients vont fondre comme le sucre.'], transat: ['Le soleil, le vent, et personne qui demande une frange.', 'Le toit du monde. Enfin, du salon.', 'On entend les oiseaux. Ils papotent plus que mes clients.'],
  miel: ['Merci mesdames ! Un petit pot, c\'est tout.', 'Du miel de lavande, le meilleur.'], miel2: ['Laissons-les travailler. Elles ont un salon, elles aussi.'], lavande: ['Ça sent les vacances.', 'Un brin de lavande pour le bouquet.'],
  vapeur: ['On n\'y voit rien. C\'est très reposant.', 'Mes cheveux frisent tout seuls, ici.', 'Je vais ressembler à une nouille.'], gong: ['Booooong…', 'Je le sens jusque dans mes chaussettes.', 'Respire. Doooong. Souffle.'],
  deformant: ['Oh ! J\'ai enfin de grandes jambes.', 'Ma tête fait trois mètres. Quel shampoing !', 'Et là, je suis un bigoudi.'], personne: ['Personne pour l\'instant. Le fauteuil attend demain.', 'Le fauteuil est encore tiède.'],
  visite: ['C\'est joli, chez {hote}.', 'Je regarde avec les yeux, promis.', 'Tiens, ça me donne des idées pour chez moi.', 'Il faudra que je demande où ça s\'achète.', 'Je ne touche à rien. Enfin, juste un peu.'],
  gouter: ['Mmm ! Il faut que je demande la recette.', 'Un délice. J\'en reprends, par politesse.', 'C\'est encore meilleur chez les autres.'],
  jour: ['Il fait encore jour. Au travail !', 'Pas maintenant, on m\'attend au salon.'],
  calme: ['Le feu crépite. Tout est calme.', 'Une bonne journée se finit au chaud.', 'Demain, je ferai encore mieux.', 'Respire. Tu as bien travaillé.', 'Merci, la journée.', 'J\'ai de la chance de faire ce métier.', 'Dehors, les lucioles font la fête.'],
  souvenir: ['{nom} avait le sourire en repartant.', 'Je repense au sourire de {nom} devant le miroir.', '{nom}… quelle belle tête à coiffer !'],
};
// ---- L'ami chez qui l'on est en visite
const HOTE = {
  accueil: ['Te voilà ! J\'ai balayé tout le ponton. Bon, la moitié.', 'Oh, de la visite ! Viens, je te montre tout.', 'Bienvenue ! Attention, la troisième planche est farceuse.', 'Enfin toi ! Je guettais ta voile depuis ce matin.'],
  cadeau: ['Tiens, c\'est pour toi. Je n\'allais pas te laisser repartir les mains vides.', 'J\'ai mis ça de côté pour toi. Ne dis rien, ça me fait plaisir !'], fleur: ['Une fleur de mon jardin. Elle voyage bien.', 'Tiens, une fleur pour ton bouquet.'],
  rue: ['Le salon est au milieu, et ma maison à l\'est, derrière la brocante.', 'Monte au phare, un jour. On voit tout, même ce que je devrais ranger.', 'Suis la rivière : elle va de la source à la mer. Moi aussi, ça m\'arrive.', 'Ici, tout le monde se connaît. Surtout par les cheveux.', 'La fontaine ? J\'y ai laissé une fortune. Trois pièces.', 'J\'aime bien marcher ici le soir, quand les lucioles sortent.'],
  salon: ['Alors, « {salon} » ? J\'ai déplacé ce fauteuil au moins douze fois.', 'C\'est ici que tout se passe. {jour} jours que je coupe, et toujours dix doigts.', 'Assieds-toi où tu veux, c\'est jour de visite, je ne coiffe personne.', 'Dis-moi franchement : les murs, ça va avec les chaises ?'],
  maison: ['Fais comme chez toi ! Mais laisse-moi le dernier biscuit.', 'J\'ai rangé exprès. N\'ouvre aucun placard.', 'C\'est petit… ou c\'est grand ? Je ne sais plus, je m\'y sens bien.', 'Le meilleur endroit, c\'est près du feu.'],
  etage: ['Peu de gens montent jusqu\'ici. Ou descendent. Enfin, tu vois.', 'C\'est mon coin préféré. Ne le dis pas aux autres pièces.', 'J\'ai économisé longtemps pour cet endroit !', 'Alors, qu\'est-ce que tu en penses ?'],
  photo: ['Dis « bigoudi » !', 'Mon bon profil, c\'est les deux.', 'Attends, j\'ai une mèche… voilà !'],
  adieu: ['Déjà ? Reviens vite, le ponton est toujours ouvert.', 'Bon vent ! Et envoie-moi ton code, que je vienne aussi.', 'Merci pour la visite. Ça m\'a fait du bien.', 'File avant la marée ! Je blague, il n\'y en a pas.'],
};
export const hote = (save, cle, m = {}) => remplir(tirer(save, 'hote.' + cle, HOTE[cle]), m);
export const pensee = (save, cle, m = {}) => remplir(tirer(save, 'pense.' + cle, PENSEES[cle]), m);
// Les messages des bouteilles, échoués sur la plage.
const BOUTEILLES = ['« Si tu lis ceci, regarde derrière toi. Non, rien. C\'est juste que la mer est belle. »', '« Recette contre les gros chagrins : un bain chaud, une soupe, et quelqu\'un qui te coiffe. »', '« Je cherche mon peigne. Rouge, trois dents en moins. Le rendre au phare. »', '« J\'ai compté les nénuphars de l\'étang. Cinq. Je recompterai demain. »', '« Au nord de l\'île, il y a un endroit où l\'on n\'entend que le vent. »', '« Le gardien du phare avait une barbe si longue qu\'il s\'en servait d\'écharpe. »', '« Secoue les arbres du verger, mais poliment. »', '« J\'ai lancé cette bouteille pour voir où elle irait. Écris-moi si c\'est joli. »', '« Capitaine à terre depuis dix ans. Ma moustache, elle, sent encore le large. »', '« Il paraît qu\'à la clairière, le feu ne s\'éteint jamais. Quelqu\'un doit bien s\'en occuper. »', '« Bon pour une coupe gratuite. Ah non, tu es le coiffeur. Bon pour un sourire, alors. »', '« Ici, les gens disent bonjour. Même les goélands. »'];
export const bouteille = save => tirer(save, 'bouteille', BOUTEILLES);
