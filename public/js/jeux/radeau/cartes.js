/* Les cartes de « Prout qui peut ». Partagé par le serveur et les navigateurs.
   chemin : les points du milieu du parcours, du départ à l'arrivée, [x, y, demi-largeur, courant (m/s, 0 par défaut)]. Un mètre par unité ; le radeau fait 3 m de côté.
   bras : d'autres passages, de même forme, qui s'ajoutent au chemin. etapes : là où l'on repart après un naufrage, en numéro de point du chemin.
   objets : [genre, où, écart, réglages]. où : 3.5 = à mi-chemin entre les points 3 et 4. écart : mètres sur le côté du chemin (+ = à droite quand on avance).
   Les angles sont comptés par rapport au sens du chemin, en quarts de tour : 1 = en travers. Les durées sont en secondes. */
export const CARTES = {
  bain: {
    nom: 'La grande baignoire', phrase: 'Des canards, du savon et un siphon qui aspire. Parfait pour apprendre.', force: 1, frein: .8, medailles: [80, 130],
    chemin: [[0, 0, 7], [12, 0, 7], [24, 0, 5.5], [36, 5, 5], [44, 15, 5], [42, 28, 5], [31, 36, 5.5], [17, 37, 5], [4, 42, 5], [-2, 53, 5], [4, 65, 5.5], [17, 69, 6], [30, 67, 5], [43, 70, 5], [54, 78, 7.5], [66, 80, 7]],
    etapes: [4, 8, 12],
    objets: [
      ['rocher', 2.2, 2.6, { r: 1, peau: 'savon' }], ['rocher', 3.2, -2.6, { r: 1.1, peau: 'savon' }],
      ['navette', 4.6, 0, { r: .95, va: 2.8, duree: 6, peau: 'canard' }], ['haricots', 5, 1.5],
      ['tronc', 6.1, 0, { l: 5.6, peau: 'brosse' }], ['tourbillon', 7.3, 3.4, { r: 4.2, f: 3 }], ['rocher', 7.5, -3.2, { r: .9, peau: 'savon' }],
      ['navette', 8.6, 0, { r: .95, va: 3, duree: 5, peau: 'canard' }], ['navette', 9.4, 0, { r: .95, va: 3, duree: 5, avance: .5, peau: 'canard' }],
      ['haricots', 10.3, -2], ['tourniquet', 11.1, 0, { l: 2.8, tour: 7, peau: 'brosse' }], ['rocher', 12.4, 2.6, { r: 1.1, peau: 'savon' }], ['tourbillon', 13.9, -1, { r: 4.6, f: 3.2 }],
    ],
  },
  riviere: {
    nom: 'Rivière Haricot', phrase: 'Le courant pousse, les troncs barrent la route. Un raccourci étroit pour les courageux.', force: 1, frein: .8, medailles: [75, 125],
    chemin: [[0, 0, 7, 0], [13, 1, 6.5, .6], [26, -4, 5, 1.2], [38, -13, 4.6, 1.3], [52, -15, 5, 1.2], [64, -7, 4.8, 1.2], [71, 5, 4.6, 1.3], [84, 11, 5, 1], [98, 6, 5, 1.2], [107, -6, 4.4, 1.6], [119, -14, 4.2, 1.8], [133, -11, 5, 1.2], [143, 0, 4.8, 1.2], [156, 7, 5.5, .8], [170, 6, 7.5, .3], [181, 6, 7, 0]],
    bras: [[[64, -7, 3], [76, -11, 2.7, 1.6], [90, -7, 2.7, 1.6], [98, 6, 3]]],
    etapes: [4, 8, 12],
    objets: [
      ['rocher', 1.7, -3, { r: 1.1 }], ['rocher', 2.4, 1.6, { r: 1.2 }], ['rocher', 3.4, -1.8, { r: 1.1 }], ['tronc', 4.4, 0, { l: 5.4 }], ['haricots', 4.8, 0],
      ['rocher', 5.4, 2.2, { r: 1 }], ['rocher', 6.4, -2, { r: 1.1 }], ['tronc', 7.3, 0, { l: 5.4 }], ['navette', 7.8, 0, { r: .8, va: 2.6, duree: 5, peau: 'crocodile', l: .9 }],
      ['rocher', 8.6, 2.4, { r: 1.1 }], ['tourbillon', 9.4, -2.4, { r: 3.4, f: 3 }], ['rocher', 10.3, 1.9, { r: 1 }], ['tronc', 11.2, 0, { l: 5.4 }], ['haricots', 11.5, 1],
      ['navette', 12.4, 0, { r: .8, va: 2.8, duree: 4.5, peau: 'crocodile', l: .9 }], ['rocher', 13.3, -2.6, { r: 1.2 }], ['rocher', 13.6, 2.8, { r: 1.1 }],
    ],
  },
  egouts: {
    nom: 'Les égouts', phrase: 'Des angles droits, des vannes qui se ferment et des hélices. Ici, personne ne remarquera l’odeur.', force: 1, frein: .85, medailles: [110, 180], droit: 1,
    chemin: [[0, 0, 6.5], [16, 0, 4.5], [30, 0, 4], [30, 18, 4], [30, 30, 4], [48, 30, 4], [62, 30, 4.6], [62, 14, 4], [62, 2, 4], [80, 2, 4], [94, 2, 4.4], [94, 20, 4], [94, 36, 4.6], [78, 36, 4], [70, 48, 4], [70, 60, 5], [86, 60, 5.5], [100, 60, 6]],
    etapes: [4, 8, 12, 15],
    objets: [
      ['porte', 1.5, 0, { duree: 5 }], ['rocher', 2.5, 2, { r: .8, peau: 'baril' }], ['tourniquet', 3.5, 0, { l: 2.3, tour: 6, peau: 'helice' }], ['haricots', 4, 0],
      ['jet', 4.6, -4, { r: 3, f: 5, vers: 1, duree: 4 }], ['porte', 5.4, 0, { duree: 4.6 }], ['tronc', 6.5, 0, { l: 4.7, peau: 'tuyau' }], ['tourniquet', 7.5, 0, { l: 2.4, tour: -5.5, peau: 'helice' }],
      ['porte', 8.4, 0, { duree: 4.4 }], ['porte', 9.3, 0, { duree: 4.4, avance: .5 }], ['haricots', 10, 0], ['jet', 10.6, 4, { r: 3, f: 5, vers: -1, duree: 4 }], ['rocher', 11.3, -1.8, { r: .8, peau: 'baril' }],
      ['tourniquet', 12.5, 0, { l: 2.4, tour: 5, peau: 'helice' }], ['tronc', 13.6, 0, { l: 4.7, peau: 'tuyau' }], ['porte', 14.5, 0, { duree: 4 }], ['navette', 15.6, 0, { r: .8, va: 3, duree: 4, peau: 'baril' }],
    ],
  },
  banquise: {
    nom: 'La banquise', phrase: 'Ça glisse, le vent tourne et les glaçons se promènent. Freiner, c’est péter à l’envers.', force: .85, frein: .42, medailles: [80, 135],
    chemin: [[0, 0, 7], [14, -2, 6.5], [28, -9, 6], [36, -22, 5.5], [32, -36, 5.5], [20, -45, 6], [8, -55, 5.5], [8, -69, 5.5], [20, -78, 6], [35, -78, 5.5], [49, -72, 5.2], [63, -74, 5.5], [74, -84, 5.5], [76, -98, 6], [88, -108, 7], [100, -110, 7]],
    etapes: [4, 8, 12],
    objets: [
      ['rocher', 1.6, 3, { r: 1.2, peau: 'glacon' }], ['navette', 2.5, 0, { r: 1.1, va: 3, duree: 7, peau: 'glacon' }], ['vent', 3.4, 0, { r: 7, f: 2.4, vers: 1, duree: 7 }], ['haricots', 4, 0],
      ['navette', 4.7, 0, { r: 1, va: 3.2, duree: 6, peau: 'morse', l: .5 }], ['rocher', 5.6, -2.6, { r: 1.3, peau: 'glacon' }], ['tronc', 6.5, 0, { l: 6, peau: 'glace' }], ['vent', 7.5, 0, { r: 7, f: 2.6, vers: -1, duree: 6 }],
      ['navette', 8.6, 0, { r: 1.1, va: 3.2, duree: 6, peau: 'glacon' }], ['rocher', 9.4, 2.4, { r: 1.1, peau: 'glacon' }], ['haricots', 9.8, -1], ['tourniquet', 10.5, 0, { l: 2.6, tour: 8, peau: 'glace' }],
      ['tronc', 11.5, 0, { l: 5.9, peau: 'glace' }], ['navette', 12.5, 0, { r: 1, va: 3, duree: 5, peau: 'morse', l: .5 }], ['vent', 13.3, 0, { r: 6, f: 2.4, vers: 1, duree: 6 }], ['rocher', 13.6, -2.8, { r: 1.2, peau: 'glacon' }],
    ],
  },
  port: {
    nom: 'Le port de nuit', phrase: 'Des bateaux qui ne s’arrêtent pas et des mines oubliées. Regardez avant de traverser.', force: 1, frein: .8, medailles: [110, 180],
    chemin: [[0, 0, 7], [14, 0, 7], [28, 0, 7], [42, 4, 6], [52, 15, 5.5], [52, 30, 5.5], [44, 42, 6], [30, 47, 6.5], [16, 52, 6], [10, 64, 5.5], [16, 77, 5.5], [30, 83, 6], [45, 82, 6.5], [60, 80, 6], [72, 88, 6.5], [84, 94, 7], [96, 95, 7]],
    etapes: [4, 7, 10, 13],
    objets: [
      ['navette', 1.7, 0, { l: 1.7, r: .85, va: 6.5, duree: 9, peau: 'bateau', angle: 1 }], ['navette', 2.6, 0, { l: 1.7, r: .85, va: 6.5, duree: 8, avance: .4, peau: 'bateau', angle: 1 }], ['mine', 3.4, -2.6, {}], ['mine', 3.6, 2.6, {}],
      ['haricots', 4.2, 0], ['mine', 4.7, 0, { va: 3, duree: 6 }], ['tronc', 5.5, 0, { l: 6, peau: 'chaine' }], ['tourniquet', 6.5, 0, { l: 3, tour: 7, peau: 'grue' }], ['navette', 7.4, 0, { l: 1.7, r: .85, va: 6, duree: 7, peau: 'bateau', angle: 1 }],
      ['mine', 8.3, -2.4, {}], ['mine', 8.6, 2, {}], ['haricots', 9.2, 1], ['porte', 9.7, 0, { duree: 5 }], ['mine', 10.6, 0, { va: 3.2, duree: 5 }], ['navette', 11.5, 0, { l: 1.7, r: .85, va: 6, duree: 6.5, peau: 'bateau', angle: 1 }],
      ['navette', 12.4, 0, { l: 1.7, r: .85, va: 6.4, duree: 6.5, avance: .5, peau: 'bateau', angle: 1 }], ['tronc', 13.4, 0, { l: 6.6, peau: 'chaine' }], ['mine', 14.2, -2.8, {}], ['mine', 14.7, 2.6, {}],
    ],
  },
  volcan: {
    nom: 'Le volcan', phrase: 'Des geysers, des passages étroits et de la lave. Une étincelle et tout le monde saute.', force: 1.05, frein: .8, medailles: [115, 190],
    chemin: [[0, 0, 6.5], [13, 0, 6], [25, -6, 4.4], [32, -17, 4], [43, -24, 4.4], [57, -22, 4.2], [67, -12, 4], [66, 2, 4.6], [74, 14, 4.2], [88, 18, 4], [101, 12, 4.4], [106, -1, 4], [103, -15, 4.2], [111, -27, 4.6], [125, -31, 4], [139, -28, 4.4], [148, -17, 5.5], [160, -13, 7], [171, -13, 7]],
    etapes: [4, 7, 10, 13, 16],
    objets: [
      ['geyser', 1.5, -2.6, { r: 1.6, duree: 4 }], ['geyser', 1.9, 2.4, { r: 1.6, duree: 4, avance: .5 }], ['rocher', 2.6, -1.7, { r: .9, peau: 'lave' }], ['tourniquet', 3.5, 0, { l: 2.4, tour: 6, peau: 'os' }], ['haricots', 4, 0],
      ['geyser', 4.5, 0, { r: 2, duree: 4 }], ['porte', 5.3, 0, { duree: 4.4 }], ['geyser', 5.8, 0, { r: 2, duree: 3.6 }], ['tronc', 6.6, 0, { l: 5.2, peau: 'os' }], ['mine', 7.5, 0, { va: 2.6, duree: 4.5, peau: 'braise' }],
      ['tourniquet', 8.5, 0, { l: 2.5, tour: -5, peau: 'os' }], ['haricots', 9, 0], ['geyser', 9.5, -1.5, { r: 1.7, duree: 3.4 }], ['geyser', 9.9, 1.6, { r: 1.7, duree: 3.4, avance: .5 }], ['porte', 10.5, 0, { duree: 4 }],
      ['tronc', 11.5, 0, { l: 5, peau: 'os' }], ['mine', 12.4, 0, { va: 2.6, duree: 4, peau: 'braise' }], ['haricots', 13, 0], ['geyser', 13.6, 0, { r: 2, duree: 3.4 }], ['tourniquet', 14.5, 0, { l: 2.4, tour: 4.6, peau: 'os' }], ['porte', 15.3, 0, { duree: 3.8 }],
      ['mine', 16.4, -3.2, { peau: 'braise' }], ['mine', 16.5, 3.2, { peau: 'braise' }], ['geyser', 17, 0, { r: 2, duree: 3.8 }],
    ],
  },
};
export const ORDRE = Object.keys(CARTES);
/* vies : planches ; choc : vitesse d'un choc qui casse ; vite : allure des obstacles mobiles, des vents et des geysers ; vide : ce que coûte un pet ; ensemble : pas pour appuyer tous ensemble avant un saut */
export const NIVEAUX = {
  tranquille: { nom: 'Facile', texte: ['6 planches', 'Obstacles lents', 'Le gaz dure plus longtemps', 'Temps non classé'], vies: 6, choc: 4.2, vite: .7, vide: .75, ensemble: 42 },
  normal: { nom: 'Moyen', texte: ['4 planches', 'Obstacles à vitesse normale'], vies: 4, choc: 3.1, vite: 1, vide: 1, ensemble: 27 },
  corse: { nom: 'Difficile', texte: ['2 planches', 'Obstacles rapides', 'Le gaz part plus vite'], vies: 2, choc: 2.7, vite: 1.15, vide: 1.1, ensemble: 20 },
};
export const MODES = {
  ensemble: { nom: 'Tous sur le même radeau', texte: 'Un seul radeau, de 1 à 4 joueurs. Allez au bout, le plus vite possible.' },
  course: { nom: 'Course de radeaux', texte: 'De 2 à 4 radeaux sur le même parcours. On peut se pousser.' },
};

/* ---- la carte prête à jouer : courbes adoucies, objets placés, recherche rapide du bord */
const CASE = 5, gardees = {};
const melange = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
function adoucit(l, droit) {
  l = l.map((p) => [p[0], p[1], p[2], p[3] || 0]); if (droit) return { pts: l, debuts: l.map((_, i) => i) };
  const pts = [], debuts = [];
  for (let i = 0; i < l.length - 1; i++) { const a = l[i - 1] || l[i], b = l[i], c = l[i + 1], d = l[i + 2] || c, k = 8; debuts.push(pts.length); for (let j = 0; j < k; j++) pts.push([0, 1, 2, 3].map((x) => x > 1 ? b[x] + (c[x] - b[x]) * j / k : melange(a[x], b[x], c[x], d[x], j / k))); }
  debuts.push(pts.length); pts.push(l.at(-1)); return { pts, debuts };
}
export function carte(id) {
  if (gardees[id]) return gardees[id];
  const c = CARTES[id], { pts, debuts } = adoucit(c.chemin, c.droit), cumul = [0], segs = [];
  for (let i = 1; i < pts.length; i++) cumul.push(cumul[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const seg = (a, b, s) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); segs.push({ x: a[0], y: a[1], dx, dy, l2: l * l, ux: dx / l, uy: dy / l, w: a[2], dw: b[2] - a[2], f: a[3], df: b[3] - a[3], s, l }); };
  for (let i = 1; i < pts.length; i++) seg(pts[i - 1], pts[i], cumul[i - 1]);
  for (const b of c.bras || []) { const p = adoucit(b, c.droit).pts; for (let i = 1; i < p.length; i++) seg(p[i - 1], p[i], -1); }
  /* où : un point du chemin, sa direction, et la distance depuis le départ */
  const lieu = (ou) => { const i = Math.min(debuts.length - 2, Math.floor(ou)), a = cumul[debuts[i]], s = a + (cumul[debuts[i + 1]] - a) * (ou - i); return aS(s); };
  const aS = (s) => { let i = 1; while (i < pts.length - 1 && cumul[i] < s) i++; const g = segs[i - 1], t = Math.max(0, Math.min(1, (s - g.s) / g.l)); return { x: g.x + g.dx * t, y: g.y + g.dy * t, ux: g.ux, uy: g.uy, w: g.w + g.dw * t, a: Math.atan2(g.uy, g.ux), s }; };
  const solides = [], zones = [];
  for (const [genre, ou, ecart, o = {}] of c.objets) {
    const p = lieu(ou), x = p.x - p.uy * ecart, y = p.y + p.ux * ecart, q = Math.PI / 2, base = { x, y, a: p.a, l: 0, r: 1, peau: o.peau || genre, s: p.s };
    const va = (d) => ({ mvt: 'va', dx: -p.uy * d, dy: p.ux * d, duree: o.duree * 60, ph: o.avance || 0 });
    if (genre === 'rocher') solides.push({ ...base, r: o.r });
    else if (genre === 'tronc') solides.push({ ...base, a: p.a + q, l: o.l, r: .38, bas: 1 });
    else if (genre === 'navette') solides.push({ ...base, r: o.r, l: o.l || 0, a: p.a + q, ...va(o.va) });
    else if (genre === 'mine') solides.push({ ...base, r: .7, mal: 1, ...(o.va ? va(o.va) : {}) });
    else if (genre === 'tourniquet') solides.push({ ...base, l: o.l, r: .32, mvt: 'rot', v: Math.PI * 2 / (o.tour * 60) });
    else if (genre === 'porte') for (const k of [-1, 1]) { const d = (p.w + .6) / 2; solides.push({ ...base, x: p.x - p.uy * k * d, y: p.y + p.ux * k * d, a: p.a + q, l: d - .45, r: .45, mvt: 'porte', dx: -p.uy * k * d * 1.8, dy: p.ux * k * d * 1.8, duree: o.duree * 60, ph: o.avance || 0 }); }
    else zones.push({ genre, x, y, r: o.r || .8, f: o.f || 0, ux: -p.uy * (o.vers || 0), uy: p.ux * (o.vers || 0), duree: (o.duree || 0) * 60, ph: o.avance || 0, s: p.s });
  }
  const grille = new Map(); segs.forEach((g, i) => { const w = Math.max(g.w, g.w + g.dw) + 4; for (let a = Math.floor((Math.min(g.x, g.x + g.dx) - w) / CASE); a <= Math.floor((Math.max(g.x, g.x + g.dx) + w) / CASE); a++) for (let b = Math.floor((Math.min(g.y, g.y + g.dy) - w) / CASE); b <= Math.floor((Math.max(g.y, g.y + g.dy) + w) / CASE); b++) { const k = a * 4096 + b; if (!grille.has(k)) grille.set(k, []); grille.get(k).push(i); } });
  const longueur = cumul.at(-1), arrivee = longueur - 6;
  return gardees[id] = { id, ...c, pts, cumul, segs, grille, solides, zones, aS, longueur, arrivee, etapes: [2.5, ...c.etapes.map((i) => lieu(i).s)] };
}
/* le bord le plus proche : d > 0, on est à terre. Rend le même objet à chaque appel */
const B = { d: 0, nx: 0, ny: 0, g: null, t: 0 };
export function bord(C, x, y) {
  const l = C.grille.get(Math.floor(x / CASE) * 4096 + Math.floor(y / CASE)) || C.segs.keys(); let mieux = 1e9;
  for (const i of l) { const g = C.segs[i], t = Math.max(0, Math.min(1, ((x - g.x) * g.dx + (y - g.y) * g.dy) / g.l2)), px = x - g.x - g.dx * t, py = y - g.y - g.dy * t, h = Math.hypot(px, py), d = h - g.w - g.dw * t; if (d < mieux) { mieux = d; B.d = d; B.nx = h ? -px / h : 0; B.ny = h ? -py / h : 0; B.g = g; B.t = t; } }
  return B;
}
/* la distance parcourue sur le chemin principal, cherchée près de la dernière connue */
export function avancee(C, x, y, s0) {
  let mieux = 1e9, s = s0; for (const g of C.segs) { if (g.s < 0 || g.s > s0 + 30 || g.s + g.l < s0 - 30) continue; const t = Math.max(0, Math.min(1, ((x - g.x) * g.dx + (y - g.y) * g.dy) / g.l2)), d = Math.hypot(x - g.x - g.dx * t, y - g.y - g.dy * t); if (d < mieux) { mieux = d; s = g.s + g.l * t; } }
  return s;
}
/* où est un obstacle au pas n : [ax, ay, bx, by] */
export const ferme = (o, n) => { const t = ((n / o.duree + o.ph) % 1 + 1) % 1; return t < .42 ? 0 : t < .54 ? (t - .42) / .12 : t < .88 ? 1 : 1 - (t - .88) / .12; };
export function pose(o, n, q) {
  let x = o.x, y = o.y, a = o.a;
  if (o.mvt === 'va') { const k = Math.sin((n / o.duree + o.ph) * Math.PI * 2); x += o.dx * k; y += o.dy * k; }
  else if (o.mvt === 'porte') { const k = 1 - ferme(o, n); x += o.dx * k; y += o.dy * k; }
  else if (o.mvt === 'rot') a += o.v * n;
  const u = Math.cos(a) * o.l, v = Math.sin(a) * o.l; q[0] = x - u; q[1] = y - v; q[2] = x + u; q[3] = y + v; return q;
}
/* un souffle qui va et vient (vent, jet, geyser) : force de 0 à 1 */
export const souffle = (z, n) => { if (!z.duree) return 1; const t = ((n / z.duree + z.ph) % 1 + 1) % 1; return t < .5 ? 0 : t < .6 ? (t - .5) / .1 : t < .92 ? 1 : (1 - t) / .08; };
