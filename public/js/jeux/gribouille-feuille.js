/* La feuille de Gribouille : peindre un dessin reçu, et dessiner. */
import { FEUILLE, PAPIER, POIDS, ouvre, serre } from './gribouille-commun.js';
const E = 1.5, LARGE = FEUILLE.l * E, HAUT = FEUILLE.h * E;   // même finesse chez tout le monde : le pot de peinture remplit pareil partout
const toile = () => { const c = document.createElement('canvas'); c.width = LARGE; c.height = HAUT; return c; };
const papier = (x) => { x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = PAPIER; x.fillRect(0, 0, LARGE, HAUT); };

function trace(x, g, p, jusqua = p.length) {
  x.setTransform(E, 0, 0, E, 0, 0); x.lineCap = x.lineJoin = 'round'; x.lineWidth = g.l; x.strokeStyle = g.c; x.beginPath(); x.moveTo(p[0], p[1]);
  const n = Math.min(p.length, jusqua) & ~1;
  if (n < 4) x.lineTo(p[0] + .01, p[1]);
  else if (g.d) for (let i = 2; i < n; i += 2) x.lineTo(p[i], p[i + 1]);
  else { for (let i = 2; i < n - 2; i += 2) x.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2); x.lineTo(p[n - 2], p[n - 1]); }
  x.stroke();
}
function remplit(x, g) {
  const im = x.getImageData(0, 0, LARGE, HAUT), d = new Uint32Array(im.data.buffer), o = im.data, n = LARGE * HAUT, X = Math.floor((g.x + .5) * E), Y = Math.floor((g.y + .5) * E);
  const r = parseInt(g.c.slice(1, 3), 16), v = parseInt(g.c.slice(3, 5), 16), b = parseInt(g.c.slice(5, 7), 16), neuf = (255 << 24 | b << 16 | v << 8 | r) >>> 0;
  const s = (Y * LARGE + X) * 4, R = o[s], V = o[s + 1], B = o[s + 2];
  const pareil = (i) => { const k = i * 4; return Math.abs(o[k] - R) + Math.abs(o[k + 1] - V) + Math.abs(o[k + 2] - B) < 90; };
  const vu = new Uint8Array(n), pile = [Y * LARGE + X]; vu[pile[0]] = 1;
  while (pile.length) {   // par lignes entières
    let i = pile.pop(); const debut = i - i % LARGE, fin = debut + LARGE - 1; let g0 = i, d0 = i;
    while (g0 > debut && !vu[g0 - 1] && pareil(g0 - 1)) vu[--g0] = 1;
    while (d0 < fin && !vu[d0 + 1] && pareil(d0 + 1)) vu[++d0] = 1;
    for (const saut of [-LARGE, LARGE]) for (let k = g0 + saut, m = d0 + saut; k <= m && k >= 0 && k < n; k++) if (!vu[k] && pareil(k)) { vu[k] = 1; pile.push(k); }
  }
  for (let i = 0; i < n; i++) if (vu[i] || i % LARGE && vu[i - 1] || (i + 1) % LARGE && vu[i + 1] || i >= LARGE && vu[i - LARGE] || i + LARGE < n && vu[i + LARGE]) d[i] = neuf;   // un point de plus, pour passer sous le bord du trait
  x.putImageData(im, 0, 0);
}
const applique = (x, g) => g.o === 'f' ? remplit(x, g) : trace(x, g, ouvre(g.p));

export function peint(traits) { const c = toile(), x = c.getContext('2d', { willReadFrequently: true }); papier(x); for (const g of traits) applique(x, g); return c; }
export function vignette(traits, l = 480) { const c = document.createElement('canvas'); c.width = l; c.height = Math.round(l * FEUILLE.h / FEUILLE.l); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(peint(traits), 0, 0, c.width, c.height); return c; }
/* refait le dessin sous les yeux de tout le monde, en deux secondes et demie */
export function rejoue(traits, duree = 2500) {
  const c = toile(), x = c.getContext('2d', { willReadFrequently: true }); papier(x);
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) { for (const g of traits) applique(x, g); return c; }
  const poids = traits.map((g) => g.o === 'f' ? 8 : Math.min(60, 4 + g.p.length / 8)), total = poids.reduce((a, b) => a + b, 0); let debut = 0, k = 0, fait = 0, base = null;
  const pas = (t) => {
    if (!c.isConnected && debut) return; debut ||= t; const but = total * Math.min(1, (t - debut) / duree);
    if (base) x.putImageData(base, 0, 0); base = null;
    while (k < traits.length && fait + poids[k] <= but + 1e-6) { applique(x, traits[k]); fait += poids[k++]; }
    if (k >= traits.length) return;
    if (traits[k].o === 't') { base = x.getImageData(0, 0, LARGE, HAUT); const p = ouvre(traits[k].p); trace(x, traits[k], p, Math.max(2, Math.floor(p.length * (but - fait) / poids[k]))); }
    requestAnimationFrame(pas);
  };
  requestAnimationFrame(pas); return c;
}

/* La feuille où l'on dessine. outil : crayon, gomme, pot, ligne, rectangle, rond. change() après chaque geste ; plein() quand le dessin est trop lourd. */
export function feuille(zone, depart, { change, plein }) {
  const fond = toile(), dessus = toile(), x = fond.getContext('2d', { willReadFrequently: true }), y = dessus.getContext('2d');
  dessus.className = 'dessus'; fond.setAttribute('role', 'img'); fond.setAttribute('aria-label', 'Ta feuille'); zone.replaceChildren(fond, dessus);
  let gestes = [], refaits = [], photos = [], encours = null, image = 0;
  const f = { outil: 'crayon', couleur: '#0a0507', taille: 6 };
  const poids = () => JSON.stringify(gestes).length;
  const pose = (g) => {
    if (poids() + JSON.stringify(g).length > POIDS - 50) return plein();
    photos.push(x.getImageData(0, 0, LARGE, HAUT)); if (photos.length > 12) photos.shift();
    if (g.o === 'v') papier(x); else applique(x, g); gestes.push(g); refaits = []; change();
  };
  const refait = () => { papier(x); for (const g of gestes) if (g.o === 'v') papier(x); else applique(x, g); };
  const ou = (ev) => { const r = dessus.getBoundingClientRect(); return [Math.round((ev.clientX - r.left) * FEUILLE.l / r.width), Math.round((ev.clientY - r.top) * FEUILLE.h / r.height)]; };
  const borne = ([a, b]) => [Math.min(1200, Math.max(-400, a)), Math.min(1200, Math.max(-400, b))];
  const forme = (a, b, droit) => {
    let [x1, y1] = a, [x2, y2] = b;
    if (f.outil === 'ligne') { if (droit) { const an = Math.round(Math.atan2(y2 - y1, x2 - x1) / (Math.PI / 4)) * Math.PI / 4, l = Math.hypot(x2 - x1, y2 - y1); x2 = x1 + Math.cos(an) * l; y2 = y1 + Math.sin(an) * l; } return [x1, y1, x2, y2]; }
    if (droit) { const c = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)); x2 = x1 + c * (Math.sign(x2 - x1) || 1); y2 = y1 + c * (Math.sign(y2 - y1) || 1); }
    if (f.outil === 'rectangle') return [x1, y1, x2, y1, x2, y2, x1, y2, x1, y1];
    const p = []; for (let i = 0; i <= 48; i++) { const an = i / 24 * Math.PI; p.push((x1 + x2) / 2 + Math.cos(an) * (x2 - x1) / 2, (y1 + y2) / 2 + Math.sin(an) * (y2 - y1) / 2); } return p;
  };
  const montre = () => { image = 0; y.setTransform(1, 0, 0, 1, 0, 0); y.clearRect(0, 0, LARGE, HAUT); if (encours) trace(y, encours.g, encours.p); };
  const demande = () => { image ||= requestAnimationFrame(montre); };
  dessus.addEventListener('pointerdown', (ev) => {
    if (ev.button || encours) return; ev.preventDefault(); const p = borne(ou(ev));
    if (f.outil === 'pot') { if (p[0] >= 0 && p[0] < FEUILLE.l && p[1] >= 0 && p[1] < FEUILLE.h) pose({ o: 'f', c: f.couleur, x: p[0], y: p[1] }); return; }
    try { dessus.setPointerCapture(ev.pointerId); } catch (e) { /* pointeur déjà levé */ }
    encours = { id: ev.pointerId, a: p, p: [...p], g: { o: 't', c: f.outil === 'gomme' ? PAPIER : f.couleur, l: f.taille, ...(['ligne', 'rectangle'].includes(f.outil) ? { d: 1 } : {}) } }; demande();
  });
  dessus.addEventListener('pointermove', (ev) => {
    if (!encours || ev.pointerId !== encours.id) return;
    if (!['crayon', 'gomme'].includes(f.outil)) encours.p = forme(encours.a, borne(ou(ev)), ev.shiftKey);
    else for (const m of ev.getCoalescedEvents?.().length ? ev.getCoalescedEvents() : [ev]) { const [a, b] = borne(ou(m)), p = encours.p, n = p.length; if (Math.hypot(a - p[n - 2], b - p[n - 1]) >= 2.5) p.push(a, b); }
    demande();
  });
  const leve = (ev) => { if (!encours || ev.pointerId !== encours.id) return; const { g, p } = encours; encours = null; montre(); pose({ ...g, p: serre(p) }); };
  dessus.addEventListener('pointerup', leve); dessus.addEventListener('pointercancel', leve);
  for (const g of depart || []) gestes.push(g); refait();
  return Object.defineProperties(f, Object.getOwnPropertyDescriptors({   // pas Object.assign, qui figerait vide, annulable et refaisable
    annule() { if (encours || !gestes.length) return; refaits.push(gestes.pop()); const ph = photos.pop(); if (ph) x.putImageData(ph, 0, 0); else refait(); change(); },
    refaire() { const g = refaits.pop(); if (!g) return; const garde = refaits; pose(g); refaits = garde; change(); },
    efface() { if (gestes.length && gestes.at(-1).o !== 'v') pose({ o: 'v' }); },
    /* ce qui part au serveur : seulement ce qui suit le dernier « tout effacer » */
    traits() { if (encours) leve({ pointerId: encours.id }); return gestes.slice(gestes.findLastIndex((g) => g.o === 'v') + 1); },
    get vide() { return !gestes.length || gestes.at(-1).o === 'v'; }, get annulable() { return !!gestes.length; }, get refaisable() { return !!refaits.length; },
  }));
}
