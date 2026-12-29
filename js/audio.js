// Tous les sons sont synthétisés : aucun fichier audio.
let ac, master, music, noiseBuf, muted = false, loops = {}, timer;
try { muted = localStorage.getItem('lestudio.muet') === '1'; } catch {}
export const isMuted = () => muted;

export function unlock() {
  if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  try {
    ac = new AC(); master = ac.createGain(); master.gain.value = muted ? 0 : .8; master.connect(ac.destination);
    music = ac.createGain(); music.gain.value = .16; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1900; music.connect(f); f.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    startMusic();
  } catch { ac = null; }
}
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
export function toggleMute() { muted = !muted; if (master) master.gain.setTargetAtTime(muted ? 0 : .8, ac.currentTime, .03); try { localStorage.setItem('lestudio.muet', muted ? '1' : '0'); } catch {} return muted; }

function tone(f, t, d, { type = 'sine', v = .2, to, out = master, a = .008 } = {}) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .02);
}
function noise(t, d, f, v, q = 1, type = 'bandpass') {
  const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b); b.connect(g); g.connect(master); s.start(t, Math.random() * .5, d + .02);
}
const FX = {
  snip: t => { noise(t, .035, 5200, .5, 3); noise(t + .045, .05, 7400, .55, 4); tone(2600, t + .045, .05, { type: 'triangle', v: .05 }); },
  rasoir: t => noise(t, .13, 3300, .16, 1.4),
  pop: t => tone(420, t, .12, { v: .22, to: 900 }),
  bond: t => tone(260, t, .2, { v: .16, to: 720, type: 'triangle' }),
  baille: t => { tone(330, t, .55, { v: .1, to: 470 }); tone(460, t + .5, .7, { v: .1, to: 210 }); },
  tap: t => tone(620, t, .07, { v: .14, to: 480 }),
  bulle: t => tone(500 + Math.random() * 700, t, .08, { v: .07, to: 1500 }),
  goutte: t => tone(300, t, .16, { v: .2, to: 760 }),
  etape: t => [660, 880].forEach((f, i) => tone(f, t + i * .09, .25, { v: .15, type: 'triangle' })),
  piece: t => { tone(1180, t, .1, { type: 'square', v: .05 }); tone(1760, t + .08, .3, { type: 'square', v: .05 }); },
  bravo: t => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * .1, .5, { type: 'triangle', v: .17 })),
  bof: t => [392, 370, 349, 262].forEach((f, i) => tone(f, t + i * .2, .32, { type: 'triangle', v: .16 })),
  aie: t => { noise(t, .3, 900, .2); tone(300, t, .3, { v: .16, to: 130, type: 'triangle' }); },
  porte: t => [1568, 1319].forEach((f, i) => tone(f, t + i * .16, .8, { v: .11 })),
  renifle: t => { noise(t, .22, 1500, .12, .8); noise(t + .34, .3, 1900, .13, .8); },
  tire: t => { noise(t, .12, 700, .16); noise(t + .2, .14, 900, .18); },
  musique: t => [523, 659, 784, 659, 880, 784, 659, 587, 523, 659, 784, 1047].forEach((f, i) => { tone(f, t + i * .17, .2, { type: 'square', v: .05 }); if (i % 2 === 0) tone(f / 4, t + i * .17, .25, { type: 'triangle', v: .16 }); }),
  valse: t => [523, 659, 784, 587, 698, 880, 659, 784, 1047, 988, 784, 659, 523].forEach((f, i) => { tone(f, t + i * .26, .5, { type: 'triangle', v: .16 }); if (i % 3 === 0) tone(f / 4, t + i * .26, .7, { type: 'triangle', v: .14 }); }),
  berceuse: t => [659, 659, 784, 659, 659, 784, 659, 784, 1047, 988, 880, 880, 784].forEach((f, i) => tone(f, t + i * .27, .8, { type: 'sine', v: .17 })),
  boogie: t => [262, 330, 392, 440, 466, 440, 392, 330, 349, 440, 523, 587, 523, 440, 392, 330].forEach((f, i) => { tone(f, t + i * .19 + (i % 2) * .03, .2, { type: 'triangle', v: .18 }); if (i % 4 === 0) tone(f * 2, t + i * .19, .3, { type: 'triangle', v: .1 }); }),
  ding: t => [1319, 1047].forEach((f, i) => tone(f, t + i * .18, .7, { v: .14 })),
  monte: t => { tone(140, t, 1, { v: .1, to: 230, type: 'triangle' }); noise(t, .8, 300, .05); },
  gong: t => [196, 294, 415, 587].forEach((f, i) => tone(f, t + i * .02, 3 - i * .5, { type: 'sine', v: .16 / (1 + i * .6) })),
  pioche: t => [0, .5, 1].forEach(d => { noise(t + d + .3, .05, 3800, .35, 4); tone(1900, t + d + .3, .25, { type: 'triangle', v: .08 }); }),
  marteau: t => [0, .4, .8].forEach(d => { noise(t + d + .2, .06, 900, .35); tone(180, t + d + .2, .1, { v: .2 }); }),
  plouf: t => { noise(t, .25, 700, .3); tone(520, t, .3, { v: .16, to: 140 }); tone(300, t + .25, .16, { v: .12, to: 700 }); },
  dodo: t => [659, 587, 523, 440, 392].forEach((f, i) => tone(f, t + i * .34, .9, { type: 'sine', v: .13 })),
  flash: t => { noise(t, .06, 3000, .4); noise(t + .1, .12, 1800, .3); },
};
export function play(name) { if (ac && !muted) FX[name](ac.currentTime); }

// Voix babillée des personnages.
export function babble(ch, pitch = 1) {
  if (!ac || muted || !/[a-zà-ÿ]/i.test(ch)) return;
  const c = ch.toLowerCase().charCodeAt(0), f = 210 * pitch * (1 + ((c * 7) % 11) / 22), t = ac.currentTime;
  const o = ac.createOscillator(), b = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.09, t + .06);
  b.type = 'bandpass'; b.frequency.value = /[aàâ]/i.test(ch) ? 1000 : /[iyé]/i.test(ch) ? 2100 : /[ouô]/i.test(ch) ? 620 : 1400; b.Q.value = 2.4;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.24, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + .085); o.connect(b); b.connect(g); g.connect(master); o.start(t); o.stop(t + .1);
}

// Bruits continus : eau, séchoir, tondeuse, lisseur.
export function loop(name, on) {
  if (!ac) return;
  const L = loops[name];
  if (!on) { if (L) { L.g.gain.setTargetAtTime(0, ac.currentTime, .05); setTimeout(() => L.stop(), 300); delete loops[name]; } return; }
  if (L) return;
  const g = ac.createGain(); g.gain.value = 0; g.connect(master); const src = [];
  const n = (f, q, v, type = 'bandpass') => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), k = ac.createGain(); s.buffer = noiseBuf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; k.gain.value = v; s.connect(b); b.connect(k); k.connect(g); s.start(); src.push(s); };
  const o = (f, type, v) => { const s = ac.createOscillator(), k = ac.createGain(); s.type = type; s.frequency.value = f; k.gain.value = v; s.connect(k); k.connect(g); s.start(); src.push(s); };
  if (name === 'eau') { n(3400, .6, .35); n(900, .8, .2); } else if (name === 'sechoir') { n(700, .7, .5); o(182, 'sawtooth', .03); } else if (name === 'tondeuse') { o(112, 'sawtooth', .09); o(226, 'square', .03); n(4200, 2, .06); } else n(6200, 1.5, .1);
  g.gain.setTargetAtTime(.5, ac.currentTime, .05); loops[name] = { g, stop: () => src.forEach(s => s.stop()) };
}
export const stopLoops = () => Object.keys(loops).forEach(k => loop(k, false));

// Petite bossa tranquille, générée mesure par mesure.
function startMusic() {
  const chords = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [55, 59, 62, 65], [53, 57, 60, 64], [57, 60, 64, 67], [50, 53, 57, 60], [48, 52, 55, 59]], hz = m => 440 * 2 ** ((m - 69) / 12), beat = .33;
  let step = 0, next = ac.currentTime + .2, mel = 76;
  timer = setInterval(() => {
    if (ac.state !== 'running') return; if (next < ac.currentTime) next = ac.currentTime + .05;
    while (next < ac.currentTime + .5) {
      const c = chords[(step >> 3) % 8], b = step % 8;
      if ([0, 3, 6].includes(b)) c.forEach(m => tone(hz(m), next, .8, { type: 'triangle', v: .16, out: music, a: .015 }));
      if (b === 0 || b === 4) tone(hz(c[b ? 2 : 0] - 24 + (b ? 0 : 12)), next, .7, { v: .42, out: music, a: .02 });
      if (Math.random() < (b % 2 ? .28 : .5) && (step >> 5) % 3 !== 2) { const pool = c.flatMap(m => [m + 12, m + 24]).filter(m => m > 68 && m < 87).sort((x, y) => Math.abs(x - mel) - Math.abs(y - mel)); mel = pool[Math.min(pool.length - 1, 1 + (Math.random() * 2 | 0))]; tone(hz(mel), next, .55, { v: .3, out: music }); }
      step++; next += b % 2 ? beat * .88 : beat * 1.12;
    }
  }, 120);
}
