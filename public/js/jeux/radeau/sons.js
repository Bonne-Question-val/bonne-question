/* Les sons de « Prout qui peut », fabriqués sur place : aucun fichier à charger. Un pet tient tant qu'on appuie, sa hauteur suit sa force. */
export const son = { volume: .8 };
let a = null, sortie = null, souffle = null; const tenus = new Map(), DERNIER = {};
function pret() { if (!son.volume) return null; try { a ||= new AudioContext(); if (!sortie) { sortie = a.createGain(); sortie.connect(a.destination); const b = a.createBuffer(1, a.sampleRate, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; souffle = b; } sortie.gain.value = .3 * son.volume; if (a.state !== 'running') a.resume(); return a; } catch (x) { return null; } }
function note(f, F, d, { t = 0, type = 'square', v = 1 } = {}) { const c = pret(); if (!c) return; const o = c.createOscillator(), g = c.createGain(), q = c.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, q); o.frequency.exponentialRampToValueAtTime(Math.max(20, F), q + d); g.gain.setValueAtTime(v, q); g.gain.exponentialRampToValueAtTime(.001, q + d); o.connect(g); g.connect(sortie); o.start(q); o.stop(q + d); }
function bruit(d, f, v, t = 0) { const c = pret(); if (!c) return; const s = c.createBufferSource(), F = c.createBiquadFilter(), g = c.createGain(), q = c.currentTime + t; s.buffer = souffle; s.loop = true; F.type = 'bandpass'; F.frequency.value = f; F.Q.value = .8; g.gain.setValueAtTime(v, q); g.gain.exponentialRampToValueAtTime(.001, q + d); s.connect(F); F.connect(g); g.connect(sortie); s.start(q, Math.random()); s.stop(q + d); }
/* le pet : un bourdonnement grave dont le volume claque de façon irrégulière, plus un peu d'air */
export function pete(qui, f, fort) {
  let p = tenus.get(qui);
  if (!f) { if (p) { tenus.delete(qui); const q = a.currentTime; p.g.gain.cancelScheduledValues(q); p.g.gain.setTargetAtTime(0, q, .025); p.o.frequency.setTargetAtTime(p.base * .6, q, .05); for (const n of [p.o, p.l, p.s]) n.stop(q + .2); } return; }
  const c = pret(); if (!c) return;
  if (!p) {
    const base = 62 + (qui * 37 % 5) * 13 + Math.random() * 14, o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), vca = c.createGain(), F = c.createBiquadFilter(), g = c.createGain(), s = c.createBufferSource(), sg = c.createGain(); o.type = 'sawtooth'; o.frequency.value = base; l.type = 'sawtooth'; l.frequency.value = 17 + Math.random() * 14; lg.gain.value = .5; vca.gain.value = .5; F.type = 'lowpass'; F.frequency.value = 520; F.Q.value = 5; s.buffer = souffle; s.loop = true; sg.gain.value = .1;
    l.connect(lg); lg.connect(vca.gain); o.connect(vca); s.connect(sg); sg.connect(vca); vca.connect(F); F.connect(g); g.connect(sortie); g.gain.value = 0; o.start(); l.start(); s.start(0, Math.random()); p = { o, l, s, F, g, base, t: 0 }; tenus.set(qui, p);
  }
  const q = c.currentTime; if (q - p.t < .06) return; p.t = q; p.g.gain.setTargetAtTime(fort, q, .02); p.o.frequency.setTargetAtTime(p.base * (.75 + f * .8 + Math.random() * .22), q, .03); p.l.frequency.setTargetAtTime(14 + f * 16 + Math.random() * 9, q, .04); p.F.frequency.setTargetAtTime(330 + f * 620, q, .04);
}
const SONS = {
  accident: () => { note(150, 34, .75, { type: 'sawtooth', v: .7 }); bruit(.8, 300, .9); note(90, 28, .5, { t: .35, type: 'square', v: .3 }); }, elan: () => note(130, 240, .12, { type: 'triangle', v: .5 }), saut: () => { bruit(.35, 700, .8); note(90, 420, .32, { type: 'sawtooth', v: .4 }); }, rate: () => { note(170, 70, .16, { type: 'sawtooth', v: .35 }); note(120, 50, .22, { t: .15, type: 'sawtooth', v: .3 }); }, plouf: () => bruit(.4, 480, 1),
  choc: () => { note(130, 60, .1, { type: 'triangle', v: .8 }); bruit(.07, 900, .3); }, casse: () => { bruit(.22, 1500, 1); note(220, 45, .25, { type: 'square', v: .4 }); }, coule: () => { for (let i = 0; i < 7; i++) note(320 - i * 25, 620 - i * 45, .09, { t: i * .13, type: 'sine', v: .6 }); }, retour: () => note(300, 600, .16, { type: 'triangle', v: .4 }), haricots: () => { [330, 415, 520].forEach((f, i) => note(f, f * 1.05, .1, { t: i * .07, v: .22 })); }, etape: () => [523, 784].forEach((f, i) => note(f, f, .14, { t: i * .1, v: .25 })),
  compte: () => note(440, 440, .12, { v: .25 }), partez: () => note(880, 880, .35, { v: .28 }), arrivee: () => { [392, 523, 659, 784, 1047].forEach((f, i) => note(f, f, .2, { t: i * .11, v: .25 })); note(120, 50, .6, { t: .62, type: 'sawtooth', v: .5 }); },
};
export function joue(k) { if (!SONS[k] || !son.volume) return; const t = performance.now(); if (t - (DERNIER[k] || 0) < 90) return; DERNIER[k] = t; SONS[k](); }
export function silence() { for (const q of [...tenus.keys()]) pete(q, 0); }
export function eteint() { silence(); if (a?.state === 'running') setTimeout(() => a.suspend().catch(() => {}), 300); }
