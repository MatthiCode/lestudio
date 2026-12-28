// Icônes et outils dessinés en SVG.
const svg = (vb, body) => `<svg viewBox="0 0 ${vb} ${vb}" aria-hidden="true">${body}</svg>`;
const S = 'fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';
export const ICON = {
  ciseaux: svg(24, `<g ${S}><circle cx="6" cy="18" r="3"/><circle cx="18" cy="18" r="3"/><path d="M8 15.8 16.5 3M16 15.8 7.5 3"/></g>`),
  tondeuse: svg(24, `<g ${S}><rect x="8" y="8" width="8" height="13" rx="3"/><path d="M7 8V5h10v3M9 5V3M12 5V3M15 5V3M12 13v2"/></g>`),
  mousse: svg(24, `<g ${S}><circle cx="9" cy="14" r="5.5"/><circle cx="17" cy="9" r="3.6"/><circle cx="8" cy="4.5" r="1.6"/><path d="M6.5 13a3 3 0 0 1 2-2"/></g>`),
  pinceau: svg(24, `<g ${S}><path d="M14 10 20.5 3.5M9 9l6 6-3 3c-2 2-5 3-8 3 0-3 1-6 3-8z"/></g>`),
  lisseur: svg(24, `<g ${S}><path d="M4 20 18 4M8 21 21 8M4 20c1 1.4 3 1.8 4 1M12 11l3 3"/></g>`),
  boucle: svg(24, `<g ${S}><path d="M8 3c9 1 10 6 4 7s-6 5 0 5.500 5 5.500-3 5.500"/></g>`),
  sac: svg(24, `<g ${S}><path d="M5 8h14l1 12.500H4zM8.500 10V6.500a3.500 3.500 0 0 1 7 0V10"/></g>`),
  haut: svg(24, `<g ${S}><path d="M5 14.500l7-7 7 7"/></g>`),
  bas: svg(24, `<g ${S}><path d="M5 9.500l7 7 7-7"/></g>`),
  loupe: svg(24, `<g ${S}><circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500 20.500 20.500M10.500 8v5M8 10.500h5"/></g>`),
  porte: svg(24, `<g ${S}><path d="M5 21V4.500A1.500 1.500 0 0 1 6.500 3h11A1.500 1.500 0 0 1 19 4.500V21M3 21h18"/><path d="M15 11.500v1.500"/></g>`),
  maison: svg(24, `<g ${S}><path d="M3.500 11.500 12 4l8.500 7.500M6 10v10h12V10M10 20v-5.500h4V20"/></g>`),
  pain: svg(24, `<g ${S}><path d="M4 15.500C4 9.500 8 6 12 6s8 3.500 8 9.500c0 1.500-1.500 2.500-3 1.500-1-2-3-3-5-3s-4 1-5 3c-1.500 1-3 0-3-1.500zM9 7l1.500 7M15 7l-1.500 7"/></g>`),
  affaire: svg(24, `<g ${S}><path d="M12.500 3.500H20V11l-9 9.500L3.500 13z"/><circle cx="16" cy="7.500" r="1"/></g>`),
  affiche: svg(24, `<g ${S}><path d="M5 4h14v16H5zM8.500 8.500h7M8.500 12h7M8.500 15.500h4"/></g>`),
  goutte: svg(24, `<g ${S}><path d="M12 3.500c4 5 6 7.500 6 10.500a6 6 0 0 1-12 0c0-3 2-5.500 6-10.500z"/></g>`),
  ranger: svg(24, `<g ${S}><path d="M4 12v7.500h16V12M12 3v11M8 10.500l4 4 4-4"/></g>`),
  de: svg(24, `<g ${S}><rect x="4" y="4" width="16" height="16" rx="4"/></g><g fill="currentColor"><circle cx="8.700" cy="8.700" r="1.600"/><circle cx="15.300" cy="15.300" r="1.600"/><circle cx="12" cy="12" r="1.600"/></g>`),
  perso: svg(24, `<g ${S}><circle cx="12" cy="8" r="4.500"/><path d="M4 20.500c.800-4.500 4-6 8-6s7.200 1.500 8 6"/></g>`),
  rouleau: svg(24, `<g ${S}><rect x="4" y="3" width="14" height="6" rx="2"/><path d="M18 6h2.500v6H12v3.500"/><rect x="10" y="15.500" width="4" height="6" rx="1.500"/></g>`),
  album: svg(24, `<g ${S}><rect x="3" y="4" width="18" height="16" rx="3"/><path d="m4 17 5-5 4 4 3-2.500 4 3.500"/><circle cx="15.500" cy="9" r="1.500"/></g>`),
  son: svg(24, `<g ${S}><path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18.500 6a8 8 0 0 1 0 12"/></g>`),
  muet: svg(24, `<g ${S}><path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/></g>`),
  gauche: svg(24, `<g ${S}><path d="M4 9h10a5.500 5.500 0 0 1 0 11h-3M8.500 4.500 4 9l4.500 4.500"/></g>`),
  droite: svg(24, `<g ${S}><path d="M20 9H10a5.500 5.500 0 0 0 0 11h3M15.500 4.500 20 9l-4.500 4.500"/></g>`),
  annuler: svg(24, `<g ${S}><path d="M5 5v5h5M5.500 10a7.500 7.500 0 1 1-1 5"/></g>`),
  aide: svg(24, `<g ${S}><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/></g>`),
  ok: svg(24, `<g ${S}><path d="m4.500 12.500 5 5 10-11"/></g>`),
  parler: svg(24, `<g fill="currentColor"><rect x="10.200" y="3" width="3.600" height="11.500" rx="1.800"/><circle cx="12" cy="19" r="2.200"/></g>`),
  piece: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.500" fill="#d98a1f"/><circle cx="12" cy="11.300" r="9.700" fill="#ffc94d"/><path d="M8.500 15.500 14 6.500M15.500 15.500 10 6.500" stroke="#c57a14" stroke-width="2" stroke-linecap="round"/><circle cx="8" cy="16" r="1.700" fill="none" stroke="#c57a14" stroke-width="1.600"/><circle cx="16" cy="16" r="1.700" fill="none" stroke="#c57a14" stroke-width="1.600"/></svg>`,
  etoile: svg(24, `<path d="M12 2.500c.6 0 1 .4 1.300 1l2.100 4.600 5 .6c1.300.2 1.700 1.500.8 2.400l-3.700 3.400 1 5c.2 1.200-1 2-2 1.400L12 18.400l-4.500 2.500c-1 .6-2.200-.2-2-1.400l1-5-3.700-3.400c-.9-.9-.5-2.200.8-2.400l5-.6 2.100-4.600c.3-.6.700-1 1.300-1z" fill="currentColor"/>`),
};
// Outils suivant le doigt ; la pointe active est au centre (0,0).
export const TOOL = {
  ciseaux: `<g class="lameA"><path d="M0-34 7 16-3 18z" fill="#e6edf2" stroke="#7b8b99" stroke-width="2"/><circle cx="-9" cy="34" r="11" fill="none" stroke="#ef7d8e" stroke-width="7"/><path d="m2 15-6 10" stroke="#ef7d8e" stroke-width="7"/></g><g class="lameB"><path d="M0-34-7 16 3 18z" fill="#fff" stroke="#7b8b99" stroke-width="2"/><circle cx="9" cy="34" r="11" fill="none" stroke="#ef7d8e" stroke-width="7"/><path d="m-2 15 6 10" stroke="#ef7d8e" stroke-width="7"/></g><circle cy="15" r="3" fill="#7b8b99"/>`,
  tondeuse: `<path d="M-17-8h34v10h-34z" fill="#d6dee4" stroke="#7b8b99" stroke-width="2"/><path d="M-14-8v-9M-7-8v-9M0-8v-9M7-8v-9M14-8v-9" stroke="var(--sabot,#7b8b99)" stroke-width="5" stroke-linecap="round"/><rect x="-15" y="1" width="30" height="62" rx="12" fill="#3f5a78"/><rect x="-5" y="16" width="10" height="17" rx="5" fill="#ffd166"/>`,
  mains: `<path d="M-30 30c-8-20-2-42 4-42s4 12 5 18c-1-14 0-30 6-30s5 14 5 24c1-12 3-27 9-26s3 16 2 28c3-9 7-19 12-16s1 20-3 32-10 22-20 22-16-3-20-10z" fill="#f6c9a6" stroke="#c98b63" stroke-width="2.500"/><circle cx="-26" cy="-14" r="8" fill="#fff"/><circle cx="22" cy="-6" r="10" fill="#fff"/><circle cx="4" cy="-28" r="7" fill="#fff"/>`,
  douche: `<path d="M8 6c26 2 34 24 34 62" fill="none" stroke="#9fb0bd" stroke-width="13" stroke-linecap="round"/><path d="M-22-8 18-14c5 14-2 26-14 28S-20 8-22-8z" fill="#d6dee4" stroke="#7b8b99" stroke-width="2.500"/><ellipse cx="-4" cy="-10" rx="21" ry="5" transform="rotate(-8)" fill="#6fc3df"/>`,
  sechoir: `<rect x="18" y="14" width="19" height="54" rx="9" fill="#e0697c"/><path d="M2-15h14c6-8 34-9 40 8s-6 32-24 30C20 22 14 15 2 15z" fill="#ef7d8e" stroke="#b5485e" stroke-width="2"/><rect x="-6" y="-13" width="12" height="26" rx="4" fill="#4a4a58"/><circle cx="36" cy="2" r="9" fill="#fff7ea"/>`,
  pinceau: `<path d="M-14-10h28v14h-28z" fill="#4a4a58"/><path d="M-14-10c0-10 2-15 3-18 4 4 7 4 11 0 4 4 7 4 11 0 1 3 3 8 3 18z" fill="var(--teinte,#888)"/><path d="M-6 4H6l5 58c0 9-22 9-22 0z" fill="#ffd166" stroke="#d99a2b" stroke-width="2"/>`,
  lisseur: `<g transform="rotate(28)"><rect x="-10" y="-34" width="9" height="102" rx="4.500" fill="#4a4a58"/><rect x="1" y="-34" width="9" height="102" rx="4.500" fill="#5e5e70"/><rect x="-6" y="-30" width="12" height="32" rx="2" fill="#ff9d5c"/><circle cy="60" r="6" fill="#ffd166"/></g>`,
  boucle: `<g transform="rotate(24)"><rect x="-7" y="-36" width="14" height="50" rx="7" fill="#ffb76b" stroke="#c97a2f" stroke-width="2"/><rect x="-9" y="12" width="18" height="56" rx="9" fill="#8d6bc4"/><circle cy="30" r="4" fill="#ffd166"/></g>`,
};
export const toolSvg = k => `<svg viewBox="-60 -60 120 140" width="120" height="140">${TOOL[k]}</svg>`;
