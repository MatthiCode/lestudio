// La carte de l'île : dessinée d'après le terrain, avec les lieux déjà trouvés. On touche un lieu pour s'y rendre.
import { CADRE, dCote, dRive, dSente, haut, PLACES, PLAGE, PONTS, QUAI, VOISINS } from './terrain.js?v=19';
import { PIGMENTS } from './data.js?v=19';
import { el, modal } from './ui.js?v=19';
import { ICON } from './icons.js?v=19';

const V = { x0: -45, x1: 48, z0: -40, z1: 27 }, L = V.x1 - V.x0, H = V.z1 - V.z0, E = 8; // la partie de l'île montrée, et les pixels par mètre
const IC = { salon: 'ciseaux', boulangerie: 'pain', brocante: 'affaire', mobilier: 'fauteuil', maison: 'maison', kiosque: 'affiche', fontaine: 'goutte', phare: 'lunette', clairiere: 'feu', source: 'bain', etang: 'nenuphar', verger: 'pomme', prairie: 'fleur', crique: 'coquillage', nord: 'etoile', ponton: 'bateau' };
const pc = (x, z) => [(x - V.x0) / L * 100, (z - V.z0) / H * 100];

export class Carte {
  constructor(jeu) { this.jeu = jeu; }
  dessin() {
    const c = el('canvas'), w = c.width = L * E, h = c.height = H * E, k = c.getContext('2d'), im = k.createImageData(w, h), d = im.data;
    for (let j = 0, i = 0; j < h; j++) for (let a = 0; a < w; a++, i += 4) {
      const x = V.x0 + a / E, z = V.z0 + j / E, D = dCote(x, z), R = dRive(x, z), P = dSente(x, z), eau = Math.max(-D, -R); let q;
      if (eau > 0) q = eau < .35 ? [240, 252, 250] : -D > 0 && D < -3.2 ? [118, 200, 219] : [146, 219, 232];
      else { const y = haut[Math.min(CADRE.nz - 1, Math.round((z - CADRE.z0) * 4)) * CADRE.nx + Math.min(CADRE.nx - 1, Math.round((x - CADRE.x0) * 4))], n = y > 2.1 ? 2 : y > .95 ? 1 : 0; q = P < 0 ? [246, 224, 170] : D < 2.5 ? [250, 233, 188] : [[160, 214, 116], [178, 224, 132], [196, 233, 150]][n]; }
      d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = 255;
    }
    k.putImageData(im, 0, 0); const pt = (x, z) => [(x - V.x0) * E, (z - V.z0) * E]; k.fillStyle = '#c98b58'; for (const p of PONTS) { const [x, y] = pt(p.x, p.z), l = p.a === 'x' ? p.l : p.w, m = p.a === 'x' ? p.w : p.l; k.fillRect(x - l * E, y - m * E, l * 2 * E, m * 2 * E); } { const [x, y] = pt(PLAGE - 5, QUAI - .75); k.fillRect(x, y, 5.8 * E, 1.5 * E); }
    for (const [x, z, m, t] of VOISINS) { const [a, b] = pt(x, z); k.fillStyle = m; k.fillRect(a - 16, b - 8, 32, 22); k.fillStyle = t; k.beginPath(); k.moveTo(a - 21, b - 6); k.lineTo(a, b - 24); k.lineTo(a + 21, b - 6); k.fill(); } return c;
  }
  ouvrir() {
    const J = this.jeu, boite = el('div', 'plan'), feuille = el('div', 'feuille'), mot = el('p', 'mot', 'Touche un lieu pour t\'y rendre.'), noms = { salon: J.titre(), ...J.lieux, ponton: 'Le ponton' }, posM = { ...PLACES, ponton: [PLAGE - 2, QUAI] }; let fermer = null, but = null; feuille.append(this.dessin());
    for (const k in noms) { const su = k === 'salon' || k === 'ponton' || k === 'maison' || J.connu(k), b = el('button', 'lieu' + (su ? '' : ' inconnu')); b.type = 'button'; const [x, y] = pc(...posM[k]); b.style.left = x + '%'; b.style.top = y + '%'; b.innerHTML = su ? ICON[IC[k]] : '<b>?</b>'; b.setAttribute('aria-label', su ? noms[k] : 'Un endroit à découvrir'); if (k === 'salon' && J.clients()) b.classList.add('attend'); b.onclick = () => { but = k; fermer(); }; b.onpointerenter = b.onfocus = () => { mot.textContent = su ? noms[k] : 'Un endroit à découvrir…'; }; feuille.append(b); }
    const p = J.moi(), i = el('i', 'ici'), [x, y] = pc(p.x, p.z); i.style.left = x + '%'; i.style.top = y + '%'; feuille.append(i); boite.append(feuille); const cote = el('div', 'legende'), S = J.reserve(); if (S) { const l = el('div', 'reserve'); PIGMENTS.forEach(p => { const b = el('button'); b.type = 'button'; b.style.setProperty('--c', p.hex); b.append(el('i', 'fiole'), el('b', '', String(S[p.id] || 0))); const t = `${p.fleur} (${p.name.toLowerCase()}) : ${p.ou}.`; b.setAttribute('aria-label', `${p.name}, ${S[p.id] || 0} en réserve. ${t}`); b.onclick = b.onpointerenter = b.onfocus = () => { mot.textContent = t; }; l.append(b); }); cote.append(l); } cote.append(mot); boite.append(cote); fermer = modal(J.ile(), boite, () => { if (but) J.aller(but); });
  }
}
