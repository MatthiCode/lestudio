import * as THREE from '../vendor/three.module.min.js';

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = list => list[Math.floor(Math.random() * list.length)];
export const shuffle = list => { const l = [...list]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

// Générateur pseudo-aléatoire stable (les racines des cheveux sont toujours les mêmes).
export function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Couleur hexadécimale vers RGB linéaire, l'espace des couleurs de sommets.
export const lin = hex => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
export const linToHex = c => '#' + new THREE.Color(c[0], c[1], c[2]).getHexString();

// Téléphone tenu couché : peu de hauteur, beaucoup de largeur (même règle dans la feuille de style).
export const couche = () => innerHeight <= 520 && innerWidth > innerHeight * 1.3;
export const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
