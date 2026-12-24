/* Tous les dessins de « Prout qui peut », vus de dessus, en mètres. Chacun est peint une fois dans une image, puis seulement posé.
   Dessins originaux, à plat, sans contour noir. */
import { COIN, COTE, TOUR, contour } from './moteur.js';
import { NUAGES } from './tenues.js';
const pi = Math.PI;
export const THEMES = {
  bain: { sol: '#f1e7ea', sol2: '#e2d2d7', rive: '#ffffff', mur: '#b9a4ab', eau: '#58b4cf', eau2: '#4aa5c1', ecume: '#d8f1f7' },
  riviere: { sol: '#3e7a4c', sol2: '#356b42', rive: '#dcbf85', mur: '#8a6a3c', eau: '#2f98aa', eau2: '#28889a', ecume: '#bfe6e6' },
  egouts: { sol: '#33272f', sol2: '#2a1f27', rive: '#655560', mur: '#1a1118', eau: '#7b9a37', eau2: '#6c892d', ecume: '#c9dd86' },
  banquise: { sol: '#eef4f8', sol2: '#dce8ef', rive: '#ffffff', mur: '#8fb4cb', eau: '#1f6394', eau2: '#1a5684', ecume: '#bfdcee' },
  port: { sol: '#2b2733', sol2: '#24202b', rive: '#5a5466', mur: '#100d15', eau: '#17335a', eau2: '#122a4c', ecume: '#6f8fc0' },
  volcan: { sol: '#2b0d12', sol2: '#220a0e', rive: '#6b2320', mur: '#160507', eau: '#ea4a1c', eau2: '#d13a12', ecume: '#ffc15a' },
};
/* ---- petits outils */
const rond = (x, a, b, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(a, b, r, 0, 2 * pi); x.fill(); };
const ovale = (x, a, b, rx, ry, c, t = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(a, b, rx, ry, t, 0, 2 * pi); x.fill(); };
const forme = (x, c, l) => { x.fillStyle = c; x.beginPath(); x.moveTo(l[0], l[1]); for (let i = 2; i < l.length; i += 2) x.lineTo(l[i], l[i + 1]); x.closePath(); x.fill(); };
const bloc = (x, a, b, l, h, r, c) => { x.fillStyle = c; x.beginPath(); x.roundRect(a, b, l, h, r); x.fill(); };
const trait = (x, c, e, ...l) => { x.strokeStyle = c; x.lineWidth = e; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(l[0], l[1]); for (let i = 2; i < l.length; i += 2) x.lineTo(l[i], l[i + 1]); x.stroke(); };
export const hasard = (a, b, k = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };

/* une image prête : l sur h mètres, le zéro au centre, e pixels par mètre */
export function image(l, h, e, dessine) { const c = document.createElement('canvas'); c.width = Math.ceil(l * e); c.height = Math.ceil(h * e); const x = c.getContext('2d'); x.translate(c.width / 2, c.height / 2); x.scale(e, e); dessine(x); c.l = c.width / e; c.h = c.height / e; return c; }
export const colle = (x, c, a, b, k = 1) => x.drawImage(c, a - c.l / 2 * k, b - c.h / 2 * k, c.l * k, c.h * k);

/* ---- le lamantin : tête vers le haut, queue vers le bas. Le zéro est le bord du radeau. etat : '', 'pousse', 'ko' */
export function lamantin(x, { bouee = '#ff2140', chapeau = 'rien', etat = '' } = {}) {
  const peau = etat === 'ko' ? '#c98d97' : '#9a9eb0', ombre = etat === 'ko' ? '#a56b76' : '#767a8d', clair = etat === 'ko' ? '#e8b5bd' : '#c3c6d2', noir = '#0a0507';
  x.fillStyle = ombre; x.beginPath(); x.moveTo(-.16, .1); x.bezierCurveTo(-.16, .4, -.44, .42, -.42, .68); x.bezierCurveTo(-.38, .9, .38, .9, .42, .68); x.bezierCurveTo(.44, .42, .16, .4, .16, .1); x.fill();   // la queue en pagaie
  trait(x, peau, .05, -.2, .62, -.17, .74); trait(x, peau, .05, .2, .62, .17, .74); trait(x, peau, .05, 0, .6, 0, .76);
  ovale(x, -.5, -.5, .13, .27, ombre, .7); ovale(x, .5, -.5, .13, .27, ombre, -.7);
  ovale(x, 0, -.28, etat === 'pousse' ? .54 : .48, .6, peau); ovale(x, 0, -.05, .33, .3, ombre); ovale(x, 0, -.1, .34, .3, peau);
  x.save(); x.beginPath(); x.ellipse(0, -.2, .66, .33, 0, 0, 2 * pi); x.ellipse(0, -.24, .43, .19, 0, 0, 2 * pi, true); x.clip(); x.fillStyle = bouee; x.fillRect(-1, -1, 2, 2); x.fillStyle = bouee === '#ffffff' ? '#ff2140' : '#ffffff'; for (const a of [-2.5, -.65, .65, 2.5]) { x.save(); x.translate(0, -.2); x.rotate(a); x.fillRect(.2, -.09, .8, .18); x.restore(); } x.restore();   // la bouée
  ovale(x, 0, -.86, .37, .33, peau); ovale(x, 0, -1.1, .3, .19, clair); ovale(x, -.1, -1.17, .035, .045, noir); ovale(x, .1, -1.17, .035, .045, noir);
  for (const s of [-1, 1]) { trait(x, ombre, .02, s * .2, -1.07, s * .34, -1.06); trait(x, ombre, .02, s * .19, -1.12, s * .33, -1.16); }
  if (etat === 'ko') for (const s of [-1, 1]) { trait(x, noir, .05, s * .24 - .06, -.98, s * .24 + .06, -.88); trait(x, noir, .05, s * .24 + .06, -.98, s * .24 - .06, -.88); }
  else if (etat === 'pousse') { for (const s of [-1, 1]) { trait(x, noir, .05, s * .32, -.99, s * .2, -.93, s * .32, -.87); ovale(x, s * .29, -.79, .09, .07, '#ff8b9a'); } }
  else for (const s of [-1, 1]) { rond(x, s * .24, -.93, .065, noir); rond(x, s * .24 + .02, -.95, .024, '#ffffff'); }
  x.save(); x.translate(0, chapeau === 'masque' ? -.72 : -.66); if (chapeau !== 'masque') x.scale(.8, .8); CHAPEAU[chapeau]?.(x); x.restore();
}
const CHAPEAU = {
  bonnet(x) { ovale(x, 0, 0, .3, .26, '#cf1a34'); x.save(); x.beginPath(); x.ellipse(0, 0, .3, .26, 0, 0, 2 * pi); x.clip(); for (const i of [-.16, .02]) { x.fillStyle = '#ffffff'; x.fillRect(-.4, i, .8, .07); } x.restore(); rond(x, 0, .06, .12, '#ffffff'); },
  paille(x) { ovale(x, 0, 0, .46, .42, '#e6c274'); ovale(x, 0, 0, .38, .34, '#d9b160'); ovale(x, 0, 0, .24, .22, '#cf1a34'); ovale(x, 0, 0, .2, .18, '#f0d493'); },
  casquette(x) { ovale(x, 0, -.2, .23, .17, '#94112a'); ovale(x, 0, .02, .28, .25, '#ff2140'); trait(x, '#cf1a34', .03, 0, -.2, 0, .24); trait(x, '#cf1a34', .03, -.26, .02, .26, .02); rond(x, 0, .02, .045, '#ffffff'); },
  couronne(x) { for (let i = 0; i < 8; i++) { x.save(); x.rotate(i * pi / 4); forme(x, '#f2c27a', [-.1, -.2, 0, -.38, .1, -.2]); rond(x, 0, -.35, .035, '#ff2140'); x.restore(); } rond(x, 0, 0, .25, '#f2c27a'); rond(x, 0, 0, .17, '#94112a'); },
  canard(x) { ovale(x, 0, .06, .2, .24, '#f7cf3d'); forme(x, '#f7cf3d', [-.08, .24, 0, .38, .08, .24]); ovale(x, -.17, .08, .07, .14, '#e3b523', .2); ovale(x, .17, .08, .07, .14, '#e3b523', -.2); rond(x, 0, -.14, .14, '#f7cf3d'); ovale(x, 0, -.28, .08, .06, '#ff7a2f'); rond(x, -.07, -.17, .025, '#0a0507'); rond(x, .07, -.17, .025, '#0a0507'); },
  masque(x) { bloc(x, -.36, -.34, .72, .22, .09, '#0a0507'); bloc(x, -.3, -.3, .27, .14, .05, '#8fd0e8'); bloc(x, .03, -.3, .27, .14, .05, '#8fd0e8'); trait(x, '#ff2140', .08, .4, -.42, .42, -.1, .4, .3); trait(x, '#ffffff', .08, .4, .22, .4, .32); trait(x, '#2b2e3b', .06, -.34, -.18, -.22, .16, .22, .16, .34, -.18); },
  helice(x) { ovale(x, 0, 0, .28, .26, '#2f55c8'); x.save(); x.beginPath(); x.ellipse(0, 0, .28, .26, 0, 0, 2 * pi); x.clip(); forme(x, '#f2c27a', [0, 0, -.4, -.4, .4, -.4]); forme(x, '#ff2140', [0, 0, -.4, .4, .4, .4]); x.restore(); x.save(); x.rotate(.6); ovale(x, -.2, 0, .2, .055, '#ffffff'); ovale(x, .2, 0, .2, .055, '#dfe2ea'); x.restore(); rond(x, 0, 0, .05, '#0a0507'); },
  pirate(x) { x.fillStyle = '#1d0c12'; x.beginPath(); x.moveTo(-.48, .16); x.quadraticCurveTo(-.2, -.2, 0, -.42); x.quadraticCurveTo(.2, -.2, .48, .16); x.quadraticCurveTo(0, .4, -.48, .16); x.fill(); trait(x, '#f2c27a', .035, -.42, .16, -.16, -.16, 0, -.34, .16, -.16, .42, .16); rond(x, 0, 0, .1, '#ffffff'); rond(x, -.04, -.01, .025, '#0a0507'); rond(x, .04, -.01, .025, '#0a0507'); trait(x, '#ffffff', .035, -.14, .1, .14, .18); trait(x, '#ffffff', .035, .14, .1, -.14, .18); },
};
/* ---- le radeau. casse : 0 (neuf) à 3 (il ne tient plus). Pas de gris ni de rouge : les places des joueurs doivent ressortir */
export function radeau(x, casse = 0, volcan = false) {
  const bois = volcan ? ['#8d8f9b', '#7d7f8c'] : ['#c99a63', '#ba8a55'], fonce = volcan ? '#54565f' : '#8d6238';
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { bloc(x, a * 1.2 - .42, b * 1.2 - .42, .84, .84, .28, '#7a4a2a'); }
  x.save(); x.beginPath(); x.roundRect(-COTE, -COTE, 2 * COTE, 2 * COTE, COIN); x.clip(); x.fillStyle = fonce; x.fillRect(-2, -2, 4, 4);
  for (let i = 0; i < 6; i++) { if (casse > 2 && i === 4) continue; x.save(); if (casse > 1 && i === 1) { x.translate(.1, .05); x.rotate(.03); } x.fillStyle = bois[i % 2]; x.fillRect(-1.5 + i * .5 + .025, -1.6, .45, 3.2); x.strokeStyle = fonce; x.lineWidth = .02; x.globalAlpha = .5; x.beginPath(); for (const k of [.13, .28]) { x.moveTo(-1.5 + i * .5 + k, -1.5); x.lineTo(-1.5 + i * .5 + k + .03 * Math.sin(i), 1.5); } x.stroke(); x.globalAlpha = 1; for (const y of [-1.12, 1.12]) rond(x, -1.25 + i * .5, y, .04, fonce); x.restore(); }
  x.restore(); trait(x, '#efe0c0', .1, -1.42, -.98, 1.42, -.98); trait(x, '#efe0c0', .1, -1.42, .98, 1.42, .98); for (let i = 0; i < 12; i++) for (const y of [-.98, .98]) trait(x, '#cbb78e', .025, -1.35 + i * .245, y - .04, -1.29 + i * .245, y + .04);
  if (casse > 0) { trait(x, '#4a2d18', .05, .3, -1.45, .45, -1.1, .28, -.85, .42, -.6); trait(x, '#4a2d18', .05, .28, -.85, .12, -.75); } if (casse > 1) { trait(x, '#4a2d18', .05, -1.4, .5, -1, .42, -.8, .6, -.5, .5); forme(x, fonce, [-1.55, .62, -1.1, .72, -1.55, 1]); } if (casse > 2) { trait(x, '#4a2d18', .06, 1.4, .2, .95, .3, .8, 0); }
}
/* la part de chacun sur le contour, en tracés : [début, fin] en mètres */
export function arc(a, b, ecart = .1) { const p = new Path2D(), n = Math.max(6, Math.ceil((b - a) / .12)); for (let i = 0; i <= n; i++) { const q = contour(a + (b - a) * i / n), X = q.x + q.nx * ecart, Y = q.y + q.ny * ecart; if (i) p.lineTo(X, Y); else p.moveTo(X, Y); } if (b - a >= TOUR - .01) p.closePath(); return p; }
export function nuage(x, k, i) { const [, c, f] = NUAGES[k], l = [[0, 0, .34], [.26, .06, .25], [-.25, .1, .26], [.08, -.22, .24], [-.12, .24, .22]]; for (const [a, b, r] of l) rond(x, a + .03, b + .06, r, f || TEINTES[i % 6][1]); for (const [a, b, r] of l) rond(x, a, b, r * .92, c || TEINTES[i % 6][0]); }
const TEINTES = [['#ff5a70', '#c91f38'], ['#f2a04a', '#c97a28'], ['#f2d04a', '#c9a628'], ['#8fc95a', '#6aa03a'], ['#6fb0ec', '#4a86c4'], ['#b083e0', '#865cb8']];

/* ---- les obstacles. l : demi-longueur, r : rayon, dessinés à plat, en long */
export const PEAUX = {
  rocher(x, { r }) { const p = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * pi, k = r * (.93 + hasard(i, r) * .14); p.push(Math.cos(a) * k, Math.sin(a) * k); } forme(x, '#5c6272', p); x.save(); x.scale(.72, .66); x.translate(-r * .14, -r * .22); forme(x, '#7e8496', p); x.restore(); x.save(); x.scale(.34, .28); x.translate(-r * .7, -r * 1.1); forme(x, '#a5aabb', p); x.restore(); },
  glacon(x, { r }) { const p = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * pi + .3, k = r * (.94 + hasard(i, r * 3) * .12); p.push(Math.cos(a) * k, Math.sin(a) * k); } forme(x, '#9fcbe2', p); x.save(); x.scale(.76, .72); x.translate(-r * .12, -r * .18); forme(x, '#e4f3fa', p); x.restore(); trait(x, '#bfe0ef', .06, -r * .2, -r * .4, r * .1, 0, -r * .05, r * .35); },
  lave(x, o) { const p = []; for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * pi, k = o.r * (.92 + hasard(i, 5) * .16); p.push(Math.cos(a) * k, Math.sin(a) * k); } forme(x, '#2b1013', p); x.save(); x.scale(.7, .65); x.translate(0, -o.r * .15); forme(x, '#4a2023', p); x.restore(); trait(x, '#ffb347', .07, -o.r * .5, o.r * .1, -o.r * .1, -o.r * .1, o.r * .15, o.r * .3, o.r * .5, o.r * .15); },
  savon(x, { r }) { x.save(); x.rotate(.4); bloc(x, -r * .98, -r * .8, r * 1.96, r * 1.6, r * .5, '#e58a9b'); bloc(x, -r * .88, -r * .78, r * 1.76, r * 1.32, r * .42, '#ffb3c0'); x.strokeStyle = '#e58a9b'; x.lineWidth = .06; x.beginPath(); x.roundRect(-r * .6, -r * .52, r * 1.2, r * .8, r * .25); x.stroke(); x.restore(); for (const [a, b, k] of [[-.8, -.7, .16], [.75, .6, .2], [.95, .2, .11], [-.6, .8, .13]]) { rond(x, a * r, b * r, k, '#ffffff'); rond(x, a * r + .02, b * r + .02, k * .7, '#d8f1f7'); } },
  canard(x, { r }) { ovale(x, 0, .12, r * .86, r * .98, '#f7cf3d'); forme(x, '#e3b523', [-.24, r * .9, 0, r * 1.35, .24, r * .9]); ovale(x, -r * .62, .16, r * .27, r * .58, '#e3b523', .25); ovale(x, r * .62, .16, r * .27, r * .58, '#e3b523', -.25); rond(x, 0, -r * .5, r * .5, '#ffdf5e'); ovale(x, 0, -r * 1, r * .27, r * .17, '#ff7a2f'); rond(x, -r * .25, -r * .66, r * .09, '#0a0507'); rond(x, r * .25, -r * .66, r * .09, '#0a0507'); },
  tronc(x, { l, r }) { bloc(x, -l - r, -r, 2 * l + 2 * r, 2 * r, r * .7, '#6e4423'); bloc(x, -l - r, -r, 2 * l + 2 * r, r * 1.3, r * .6, '#8f5c33'); for (let i = -l + .4; i < l; i += .85) trait(x, '#6e4423', .05, i, -r * .4, i + .45, -r * .35); for (let i = -l + .9; i < l; i += 2.1) { rond(x, i, -r * .1, .11, '#6e4423'); ovale(x, i + .5, -r * .9, .16, .1, '#5f9a52'); } },
  brosse(x, { l, r }) { bloc(x, -l - r, -r, 2 * l + 2 * r, 2 * r, r, '#cf1a34'); bloc(x, -l - r + .05, -r, 2 * l + 2 * r - .1, r, r * .5, '#ff5a70'); for (let i = -l; i < l; i += .3) { bloc(x, i, -r * .75, .16, r * 1.5, .05, '#ffffff'); } },
  tuyau(x, { l, r }) { bloc(x, -l - r, -r, 2 * l + 2 * r, 2 * r, .08, '#5f6472'); bloc(x, -l - r, -r, 2 * l + 2 * r, r * .8, .08, '#8e92a3'); for (let i = -l + .5; i < l; i += 1.6) { bloc(x, i, -r * 1.12, .3, r * 2.24, .06, '#474b57'); } },
  chaine(x, { l, r }) { for (let i = -l; i <= l; i += .62) { x.strokeStyle = '#9a9eb0'; x.lineWidth = .13; x.beginPath(); x.ellipse(i, 0, .36, r * .62, 0, 0, 2 * pi); x.stroke(); } for (let i = -l + .31; i < l; i += 1.24) bloc(x, i - .15, -r, .42, r * 2, .2, i % 2 > 1 ? '#ffffff' : '#ff2140'); },
  glace(x, { l, r }) { bloc(x, -l - r, -r, 2 * l + 2 * r, 2 * r, r * .5, '#8fc0da'); bloc(x, -l - r, -r, 2 * l + 2 * r, r * 1.25, r * .4, '#dff1f9'); for (let i = -l; i < l; i += 1.1) trait(x, '#aed4e6', .05, i, -r * .6, i + .35, -.02); },
  os(x, { l, r }) { bloc(x, -l, -r * .72, 2 * l, r * 1.44, .1, '#d9c7b8'); bloc(x, -l, -r * .72, 2 * l, r * .8, .1, '#f4e8dc'); for (const s of [-1, 1]) { rond(x, s * l, -r * .55, r * .75, '#f4e8dc'); rond(x, s * l, r * .55, r * .75, '#d9c7b8'); } },
  helice(x, { l, r }) { for (const s of [-1, 1]) { x.save(); x.scale(s, 1); forme(x, '#6b7080', [.2, -r * .6, l + r, -r, l + r, r, .2, r * .6]); forme(x, '#a9adbb', [.2, -r * .6, l + r, -r, l + r, 0, .2, 0]); bloc(x, l - .3, -r, .3, 2 * r, 0, '#ff2140'); x.restore(); } rond(x, 0, 0, .5, '#474b57'); rond(x, 0, 0, .3, '#c3c6d2'); },
  grue(x, { l, r }) { bloc(x, -l - r, -r, 2 * l + 2 * r, 2 * r, .06, '#94112a'); for (let i = -l; i < l; i += .6) trait(x, '#ff5a70', .08, i, r * .7, i + .3, -r * .7, i + .6, r * .7); rond(x, 0, 0, .55, '#2b2e3b'); rond(x, 0, 0, .34, '#f2b632'); },
  porte(x, { l, r }) { bloc(x, -l - r, -r, 2 * l + 2 * r, 2 * r, .1, '#1a1118'); bloc(x, -l - r, -r, 2 * l + 2 * r, r * 1.7, .1, '#7d8291'); x.save(); x.beginPath(); x.rect(-l - r + .06, -r * .7, 2 * l + 2 * r - .12, r * 1.05); x.clip(); x.fillStyle = '#f2b632'; x.fillRect(-9, -9, 18, 18); for (let i = -l - 2; i < l + 2; i += .8) forme(x, '#1d0c12', [i, r, i + .4, r, i + .9, -r, i + .5, -r]); x.restore(); },
  baril(x, { r }) { rond(x, 0, 0, r, '#94112a'); rond(x, 0, 0, r * .84, '#cf1a34'); rond(x, 0, 0, r * .6, '#94112a'); rond(x, 0, 0, r * .52, '#e2283f'); rond(x, r * .25, -r * .2, r * .12, '#1d0c12'); trait(x, '#ffffff', .06, -r * .3, r * .25, 0, -r * .05, r * .1, r * .3); },
  crocodile(x, { l, r }) { const L = l + r; x.save(); x.scale(1, 1); forme(x, '#3f7a3c', [-L * 1.15, 0, -L * .4, -r * .5, -L * .4, r * .5]); bloc(x, -L * .6, -r * .62, L * 1.05, r * 1.24, r * .5, '#4f9148'); bloc(x, L * .2, -r * .42, L * .85, r * .84, r * .3, '#5fa556'); for (let i = -4; i < 3; i++) forme(x, '#2f6430', [i * .22 - .08, .1, i * .22, -.14, i * .22 + .08, .1]); for (const s of [-1, 1]) { ovale(x, -L * .3, s * r * .72, .2, .12, '#3f7a3c', s * .5); ovale(x, L * .18, s * r * .7, .2, .12, '#3f7a3c', -s * .5); rond(x, L * .32, s * r * .34, .13, '#f7f3d8'); rond(x, L * .35, s * r * .34, .06, '#0a0507'); rond(x, L * .98, s * .1, .04, '#0a0507'); for (let i = 0; i < 4; i++) forme(x, '#ffffff', [L * .55 + i * .16, s * r * .4, L * .55 + i * .16 + .1, s * r * .4, L * .55 + i * .16 + .05, s * r * .56]); } x.restore(); },
  morse(x, { l, r }) { const L = l + r; forme(x, '#6d4436', [-L * 1.12, -.34, -L * .7, 0, -L * 1.12, .34]); ovale(x, -L * .1, 0, L * .86, r * .86, '#8a5a48'); ovale(x, -L * .12, -r * .16, L * .7, r * .56, '#a06e59'); rond(x, L * .62, 0, r * .56, '#a06e59'); ovale(x, L * .9, 0, r * .3, r * .42, '#d3a18c'); for (const s of [-1, 1]) { forme(x, '#ffffff', [L * .95, s * .1, L * 1.4, s * .2, L * .95, s * .28]); rond(x, L * .72, s * r * .34, .06, '#0a0507'); ovale(x, 0, s * r * .82, .26, .14, '#6d4436', s * .4); } },
  bateau(x, { l, r }) { const L = l + r; x.fillStyle = '#94112a'; x.beginPath(); x.moveTo(-L, -r * .8); x.lineTo(L * .35, -r); x.quadraticCurveTo(L * .9, -r * .7, L, 0); x.quadraticCurveTo(L * .9, r * .7, L * .35, r); x.lineTo(-L, r * .8); x.closePath(); x.fill(); x.save(); x.scale(.86, .74); x.fillStyle = '#d9b98c'; x.fill(); x.restore(); bloc(x, -L * .72, -r * .5, L * .75, r, .08, '#ffffff'); bloc(x, -L * .66, -r * .36, L * .5, r * .72, .05, '#dfe2ea'); bloc(x, -L * .08, -r * .4, .12, r * .8, .03, '#17335a'); rond(x, -L * .5, 0, .2, '#ff2140'); rond(x, -L * .5, 0, .1, '#1d0c12'); rond(x, L * .72, 0, .1, '#ffe9a8'); },
  mine(x, { r }) { for (let i = 0; i < 8; i++) { x.save(); x.rotate(i * pi / 4); forme(x, '#565a68', [-.12, -r * .7, 0, -r * 1.22, .12, -r * .7]); x.restore(); } rond(x, 0, 0, r * .88, '#30323e'); rond(x, -.05, -.07, r * .68, '#454855'); rond(x, 0, 0, r * .28, '#ff2140'); rond(x, -.05, -.05, r * .11, '#ffd6db'); },
  braise(x, { r }) { for (let i = 0; i < 9; i++) { x.save(); x.rotate(i * 2 * pi / 9); forme(x, '#ffb347', [-.2, -r * .6, .05, -r * 1.25, .2, -r * .6]); x.restore(); } rond(x, 0, 0, r * .86, '#3a1216'); rond(x, 0, 0, r * .62, '#5a1a1c'); for (const s of [-1, 1]) { forme(x, '#ffe08a', [s * .32, -.2, s * .08, -.04, s * .3, .04]); } trait(x, '#ffe08a', .07, -.24, .22, -.1, .14, 0, .24, .1, .14, .24, .22); },
};
export function haricots(x) { bloc(x, -.5, -.62, 1, 1.24, .18, '#94112a'); bloc(x, -.5, -.62, 1, 1.1, .18, '#ff2140'); bloc(x, -.5, -.3, 1, .62, 0, '#fff3e0'); ovale(x, 0, -.56, .5, .15, '#c3c6d2'); ovale(x, 0, -.56, .36, .09, '#8e92a3'); for (const [a, b, t] of [[-.2, -.08, .5], [.16, -.1, -.4], [-.02, .13, .1]]) ovale(x, a, b, .15, .09, '#8f5c33', t); }
export function drapeau(x, c) { trait(x, '#ece7ea', .12, 0, 1, 0, -1); forme(x, c, [.05, -1, 1.1, -.62, .05, -.24]); ovale(x, 0, 1, .42, .24, c); ovale(x, 0, .95, .26, .13, '#ffffff'); }

/* ---- ce qui pousse à terre. h : tirage de 0 à 1 */
export const DECOR = {
  bain(x, h) {
    if (h < .22) { ovale(x, .1, .16, .75, .7, '#d6c4ca'); bloc(x, -.62, -.66, 1.24, 1.24, .3, '#ff5a70'); bloc(x, -.4, -.44, .8, .8, .4, '#ffffff'); rond(x, 0, -.04, .24, '#ff2140'); }
    else if (h < .4) { x.save(); x.rotate(h * 9); bloc(x, -.98, -.4, 2, 1.04, .3, '#d6c4ca'); bloc(x, -1, -.5, 2, 1, .3, '#f2c27a'); for (let i = 0; i < 9; i++) rond(x, -.75 + (i * .37) % 1.6, -.3 + (i * .53) % .6, .08, '#cf9646'); x.restore(); }
    else if (h < .62) for (let i = 0; i < 6; i++) { const a = hasard(i, h) * 1.8 - .9, b = hasard(h, i) * 1.8 - .9, r = .12 + hasard(i, i, h) * .28; rond(x, a, b, r, '#cfe9f1'); rond(x, a - r * .1, b - r * .1, r * .8, '#f3fbfd'); }
    else if (h < .74) { x.save(); x.rotate(h * 20); bloc(x, -1.2, -.12, 2.4, .3, .15, '#d6c4ca'); bloc(x, -1.2, -.2, 2.4, .3, .15, '#3f7be0'); bloc(x, .5, -.4, .7, .34, .06, '#ffffff'); x.restore(); }
  },
  riviere(x, h) {
    if (h < .45) { const r = .9 + h; rond(x, .15, .28, r, '#2c5a37'); for (let i = 0; i < 6; i++) rond(x, Math.cos(i * 1.05 + h * 9) * r * .55, Math.sin(i * 1.05 + h * 9) * r * .55, r * .5, '#4f9a55'); rond(x, -.12, -.16, r * .55, '#6bb565'); }
    else if (h < .62) { for (let i = 0; i < 7; i++) { x.save(); x.rotate(i * .9 + h); ovale(x, 0, -.55, .2, .56, i % 2 ? '#6bb565' : '#57a354'); x.restore(); } rond(x, 0, 0, .16, '#ff8b9a'); }
    else if (h < .82) for (let i = 0; i < 4; i++) { const a = hasard(i, h) * 1.8 - .9, b = hasard(h, i) * 1.8 - .9; for (let k = 0; k < 5; k++) rond(x, a + Math.cos(k * 1.26) * .13, b + Math.sin(k * 1.26) * .13, .09, i % 2 ? '#ffffff' : '#ff8b9a'); rond(x, a, b, .08, '#f2c27a'); }
  },
  egouts(x, h) {
    if (h < .2) { rond(x, .06, .1, .85, '#1a1118'); rond(x, 0, 0, .82, '#5a5160'); x.save(); x.beginPath(); x.arc(0, 0, .64, 0, 2 * pi); x.clip(); x.fillStyle = '#241a22'; x.fillRect(-1, -1, 2, 2); for (let i = -3; i < 4; i++) { x.fillStyle = '#5a5160'; x.fillRect(i * .22 - .04, -1, .09, 2); } x.restore(); }
    else if (h < .36) { x.save(); x.rotate(h > .28 ? 0 : pi / 2); bloc(x, -1.6, -.22, 3.2, .62, .1, '#1a1118'); bloc(x, -1.6, -.3, 3.2, .56, .1, '#7a4a3a'); bloc(x, -1.6, -.3, 3.2, .2, .1, '#9a6450'); for (const a of [-1.2, 0, 1.2]) bloc(x, a - .14, -.38, .28, .72, .06, '#5e372b'); x.restore(); }
    else if (h < .46) { ovale(x, 0, .1, .3, .42, '#6b6270'); rond(x, 0, -.32, .2, '#7d7484'); rond(x, -.15, -.44, .1, '#ff8b9a'); rond(x, .15, -.44, .1, '#ff8b9a'); trait(x, '#ff8b9a', .06, 0, .5, .2, .75, -.1, .95); rond(x, -.07, -.4, .03, '#0a0507'); rond(x, .07, -.4, .03, '#0a0507'); }
    else if (h < .62) { ovale(x, 0, 0, .9, .6, '#4c5f22'); ovale(x, -.1, -.08, .6, .36, '#6c892d'); }
  },
  banquise(x, h) {
    if (h < .3) { ovale(x, .14, .22, 1, .9, '#c4d6e2'); for (let i = 3; i > 0; i--) { const p = []; for (let k = 0; k < 14; k++) { const a = k / 14 * 2 * pi, r = i * (k % 2 ? .24 : .34); p.push(Math.cos(a) * r, Math.sin(a) * r); } forme(x, i % 2 ? '#3a7a66' : '#ffffff', p); } }
    else if (h < .37) { ovale(x, .1, .2, 1.2, 1.1, '#c4d6e2'); rond(x, 0, 0, 1.1, '#ffffff'); x.strokeStyle = '#bcd3e1'; x.lineWidth = .06; for (const r of [.4, .75]) { x.beginPath(); x.arc(0, 0, r, 0, 2 * pi); x.stroke(); } for (let i = 0; i < 7; i++) trait(x, '#bcd3e1', .06, Math.cos(i * .9) * .4, Math.sin(i * .9) * .4, Math.cos(i * .9) * 1.05, Math.sin(i * .9) * 1.05); bloc(x, -.35, .8, .7, .7, .3, '#ffffff'); bloc(x, -.2, 1.1, .4, .4, .15, '#28506e'); }
    else if (h < .47) { ovale(x, .1, .16, .62, .56, '#c4d6e2'); rond(x, 0, 0, .56, '#ffffff'); rond(x, 0, -.1, .36, '#f3f8fb'); rond(x, 0, -.14, .27, '#0a0507'); rond(x, 0, -.14, .17, '#2b2e3b'); forme(x, '#ff7a2f', [-.06, .2, .06, .2, 0, .52]); trait(x, '#7a4a2a', .06, -.5, 0, -.9, -.2); trait(x, '#7a4a2a', .06, .5, 0, .9, -.2); }
    else if (h < .7) { ovale(x, 0, 0, 1, .55, '#dce8ef', h * 5); ovale(x, -.05, -.08, .8, .4, '#ffffff', h * 5); }
  },
  port(x, h) {
    if (h < .36) { x.save(); x.rotate(h > .18 ? 0 : pi / 2); const c = [['#94112a', '#b91d3a'], ['#2a4f8c', '#3a65ab'], ['#a8792c', '#c99440'], ['#5a5466', '#746d82']][Math.floor(h * 97) % 4]; bloc(x, -1.4, -.5, 2.95, 1.35, .06, '#15121b'); bloc(x, -1.45, -.65, 2.9, 1.3, .06, c[0]); for (let i = 0; i < 9; i++) bloc(x, -1.32 + i * .3, -.58, .14, 1.16, 0, c[1]); x.restore(); }
    else if (h < .46) { rond(x, 0, 0, 1.5, 'rgba(255,226,150,.10)'); rond(x, 0, 0, .9, 'rgba(255,226,150,.16)'); rond(x, 0, 0, .28, '#5a5466'); rond(x, 0, 0, .18, '#ffe9a8'); }
    else if (h < .58) for (const [a, b] of [[-.4, -.3], [.4, -.25], [0, .4]]) { rond(x, a + .06, b + .1, .38, '#15121b'); rond(x, a, b, .36, '#a8792c'); rond(x, a, b, .24, '#8a6120'); }
  },
  volcan(x, h) {
    if (h < .42) { const r = .8 + h, p = []; for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * pi + h * 8, k = r * (.8 + hasard(i, h) * .35); p.push(Math.cos(a) * k, Math.sin(a) * k); } forme(x, '#3f171b', p); x.save(); x.scale(.6, .55); x.translate(-.1, -.25); forme(x, '#5a2528', p); x.restore(); x.save(); x.scale(.25, .22); x.translate(-.2, -.8); forme(x, '#7a3a38', p); x.restore(); }
    else if (h < .62) { const t = []; for (let i = 0; i < 5; i++) t.push(-1.1 + i * .55, (hasard(i, h) - .5) * 1.1); trait(x, '#7a1f12', .2, ...t); trait(x, '#ff7a2f', .08, ...t); }
    else if (h < .69) { ovale(x, 0, 0, .42, .38, '#e9dccf'); bloc(x, -.22, .22, .44, .3, .08, '#e9dccf'); for (const s of [-1, 1]) rond(x, s * .16, .02, .12, '#2b0d12'); forme(x, '#2b0d12', [-.05, .22, .05, .22, 0, .12]); trait(x, '#2b0d12', .03, -.08, .36, -.08, .5); trait(x, '#2b0d12', .03, .08, .36, .08, .5); }
  },
};
