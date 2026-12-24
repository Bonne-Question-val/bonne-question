/* Le moteur de « Prout qui peut » : soixante pas par seconde. Le même fichier tourne sur le serveur, qui fait foi, et dans chaque navigateur, qui devine la suite pour répondre tout de suite.
   Ni heure, ni hasard ici : un état et les gestes des joueurs donnent toujours la même suite.
   Radeau : x, y, a (angle), vx, vy, w (rotation), z (pas de saut restants), pv, abri (pas sans dégât), coule, etape, s (mètres parcourus), fini (pas d'arrivée).
   Joueur : r (son radeau), k (sa part du contour, sur nb), u (sa place sur le contour, en mètres), g (sens de marche), p (il pète), gaz, f (force), ko, sa (pas de son saut demandé). */
import { NIVEAUX, avancee, bord, carte, pose, souffle } from './cartes.js';

export const COTE = 1.5, COIN = .6, DROIT = COTE - COIN, ARC = COIN * Math.PI / 2, TOUR = 8 * DROIT + 4 * ARC, MARGE = .42;
export const DEPART = 180, SAUT = 44, PRIX_SAUT = 25, HARICOTS = 720;
const POUSSEE = 4.7, INERTIE = 2.3, FREIN_TOUR = 1.7, MARCHE = 4.4 / 60, DT = 1 / 60, MONTEE = 1 / 26, VIDE = 33 / 60, PLEIN = 24 / 60;

/* un point du contour, à u mètres : place et direction vers l'extérieur, vus du radeau. u = 0 : au milieu du coin haut gauche, puis dans le sens des aiguilles d'une montre */
const PT = { x: 0, y: 0, nx: 0, ny: 0 };
export function contour(u, q = PT) {
  u = ((u - ARC / 2) % TOUR + TOUR) % TOUR; const c = 2 * DROIT + ARC, k = Math.floor(u / c), v = u - k * c; let x, y, nx, ny;
  if (v < 2 * DROIT) { x = v - DROIT; y = -COTE; nx = 0; ny = -1; } else { const t = (v - 2 * DROIT) / COIN; nx = Math.sin(t); ny = -Math.cos(t); x = DROIT + nx * COIN; y = -DROIT + ny * COIN; }
  if (k === 0) { q.x = x; q.y = y; q.nx = nx; q.ny = ny; } else if (k === 1) { q.x = -y; q.y = x; q.nx = -ny; q.ny = nx; } else if (k === 2) { q.x = -x; q.y = -y; q.nx = -nx; q.ny = -ny; } else { q.x = y; q.y = -x; q.nx = ny; q.ny = -nx; }
  return q;
}
/* la part d'un joueur : un tiers du contour à trois, la moitié à deux, tout le tour quand il est seul */
export const part = (j) => j.nb < 2 ? [0, TOUR] : [j.k * TOUR / j.nb, (j.k + 1) * TOUR / j.nb];
const milieu = (j) => { const [a, b] = part(j); return j.nb < 2 ? TOUR * .625 : (a + b) / 2; };

/* joueurs : [{ id, nom, r }] */
export function neuf({ carte: id, niveau, joueurs, radeaux = 1 }) {
  const C = carte(id), m = { n: 0, carte: id, niveau, joueurs: [], radeaux: [], haricots: C.zones.map(() => 0) };
  for (let r = 0; r < radeaux; r++) m.radeaux.push({ i: r, x: 0, y: 0, a: 0, vx: 0, vy: 0, w: 0, z: 0, pv: 0, abri: 0, coule: 0, etape: 0, s: 0, fini: 0, naufrages: 0 });
  joueurs.forEach((j, i) => m.joueurs.push({ i, id: j.id, nom: j.nom, r: j.r || 0, k: 0, nb: 1, u: 0, g: 0, p: 0, gaz: 100, f: 0, ko: 0, repos: 0, sa: -999, saute: 0, la: 1, seq: 0, pets: 0, litres: 0, rates: 0, accidents: 0 }));
  for (const R of m.radeaux) { partage(m, R.i); replace(m, R); R.abri = 0; } return m;
}
/* partage le contour entre ceux qui sont là. Quelqu'un part : les autres prennent sa part */
export function partage(m, r) {
  const l = m.joueurs.filter((j) => j.r === r && j.la); l.forEach((j, k) => { const change = j.k !== k || j.nb !== l.length; j.k = k; j.nb = l.length; if (change) j.u = milieu(j); }); for (const j of m.joueurs) if (j.r === r && !j.la) { j.g = j.p = 0; }
}
function replace(m, R) {
  const C = carte(m.carte), q = C.aS(C.etapes[R.etape]), n = m.radeaux.length, d = n < 2 ? 0 : (R.i % 2 ? 2.1 : -2.1), v = n > 2 && R.etape === 0 ? (R.i > 1 ? 0 : 4.2) : 0;
  Object.assign(R, { x: q.x - q.uy * d + q.ux * v, y: q.y + q.ux * d + q.uy * v, a: q.a, vx: 0, vy: 0, w: 0, z: 0, pv: NIVEAUX[m.niveau].vies, abri: 120, coule: 0, s: C.etapes[R.etape] });
}

/* distance d'un point (vu du radeau) au bord du radeau, négative dedans */
const boite = (x, y) => { const a = Math.abs(x) - DROIT, b = Math.abs(y) - DROIT; return (a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b)) - COIN; };
const COINS = [[DROIT, DROIT, COIN], [-DROIT, DROIT, COIN], [DROIT, -DROIT, COIN], [-DROIT, -DROIT, COIN], [1.1, 0, .4], [-1.1, 0, .4], [0, 1.1, .4], [0, -1.1, .4]];
const Q = [0, 0, 0, 0], Q2 = [0, 0, 0, 0];

/* un choc : le radeau est repoussé dans la direction (nx, ny), au point (rx, ry) compté depuis son centre. Rend la vitesse du choc */
function cogne(R, nx, ny, rx, ry, trop, ux = 0, uy = 0, rebond = .38) {
  R.x += nx * trop * .7; R.y += ny * trop * .7;
  const vn = (R.vx - R.w * ry - ux) * nx + (R.vy + R.w * rx - uy) * ny; if (vn >= 0) return 0;
  const b = rx * ny - ry * nx, J = -(1 + rebond) * vn / (1 + b * b / INERTIE); R.vx += nx * J; R.vy += ny * J; R.w += b * J / INERTIE; return -vn;
}

/* n compte les pas, h l'heure des obstacles, plus ou moins rapide selon la difficulté */
/* avance d'un pas. dit(quoi, radeau ou joueur, force) : prévient l'écran, pour les sons et les effets */
export function pas(m, dit = () => {}) {
  const C = carte(m.carte), N = NIVEAUX[m.niveau], n = ++m.n, h = n * N.vite; if (n <= DEPART) { for (const j of m.joueurs) marche(j); return; }
  for (const j of m.joueurs) {
    const R = m.radeaux[j.r]; if (!j.la) continue; marche(j);
    if (R.coule || R.fini) { j.f = 0; j.gaz = Math.min(100, j.gaz + PLEIN); continue; }
    if (j.ko) { j.f = 0; if (!--j.ko) j.gaz = 45; continue; }
    if (j.saute) { j.saute = 0; if (!R.z && n - j.sa > N.ensemble && j.gaz >= PRIX_SAUT * .5) { j.sa = n; dit('elan', j); } }
    if (j.p && j.gaz > 0) {
      if (!j.f) { j.pets++; dit('pet', j); } j.f = Math.min(1, Math.max(.4, j.f + MONTEE)); j.gaz -= VIDE * N.vide * (.5 + .5 * j.f); j.litres += j.f * DT; j.repos = 18; pousse(m, R, j, j.f * POUSSEE * C.force * (j.nb < 2 ? 1.12 : 1) * DT);
      if (j.gaz <= 0) { j.gaz = 0; j.ko = 100; j.f = 0; j.accidents++; const q = contour(j.u), c = Math.cos(R.a), s = Math.sin(R.a), t = n % 2 ? 1.7 : -1.7; pousse(m, R, j, 1.6); R.vx += (-q.ny * c - q.nx * s) * t; R.vy += (-q.ny * s + q.nx * c) * t; R.w += t * .7; dit('accident', j); }
    } else { j.f = 0; if (j.repos) j.repos--; else j.gaz = Math.min(100, j.gaz + PLEIN); }
  }
  for (const R of m.radeaux) {
    if (R.coule) { if (!--R.coule) { replace(m, R); for (const j of m.joueurs) if (j.r === R.i) { j.gaz = 100; j.ko = 0; j.sa = -999; } dit('retour', R); } continue; }
    if (R.abri) R.abri--; if (R.z) { if (!--R.z) { if (surTronc(C, R, h)) R.z = 1; else dit('plouf', R); } } else saut(m, R, n, N.ensemble, dit);
    eau(C, R, h); if (R.fini) continue;
    for (let i = 0; i < C.zones.length; i++) { const z = C.zones[i]; if (z.genre === 'haricots' && m.haricots[i] <= n && Math.abs(z.x - R.x) < 2.6 && Math.abs(z.y - R.y) < 2.6 && Math.hypot(z.x - R.x, z.y - R.y) < 2.5) { m.haricots[i] = n + HARICOTS; for (const j of m.joueurs) if (j.r === R.i) { j.gaz = 100; j.ko = 0; } dit('haricots', R); } }
    const c = chocs(C, R, h, N.vite); if ((c > N.choc || c === -1) && !R.abri) { R.pv--; R.abri = 75; dit('casse', R); if (R.pv <= 0) { R.coule = 100; R.naufrages++; R.z = 0; for (const j of m.joueurs) if (j.r === R.i) j.f = 0; dit('coule', R); continue; } } else if (c > .8) dit('choc', R, c);
    R.s = avancee(C, R.x, R.y, R.s); if (C.etapes[R.etape + 1] !== undefined && R.s >= C.etapes[R.etape + 1] && R.s < C.etapes[R.etape + 1] + 12) { R.etape++; R.pv = N.vies; dit('etape', R); }
    if (R.s >= C.arrivee) { R.fini = n; dit('arrivee', R); }
  }
  if (m.radeaux.length > 1) entreRadeaux(m, dit);
}
function marche(j) { if (!j.g || j.ko || !j.la) return; let u = j.u + j.g * MARCHE; if (j.nb < 2) j.u = (u + TOUR) % TOUR; else { const [a, b] = part(j); j.u = Math.max(a + MARGE, Math.min(b - MARGE, u)); } }
function pousse(m, R, j, f) {
  const q = contour(j.u), c = Math.cos(R.a), s = Math.sin(R.a), nx = q.nx * c - q.ny * s, ny = q.nx * s + q.ny * c, rx = q.x * c - q.y * s, ry = q.x * s + q.y * c;
  R.vx -= nx * f; R.vy -= ny * f; R.w += (ry * nx - rx * ny) * f / INERTIE;
  for (const A of m.radeaux) { if (A === R || A.coule || A.abri > 75) continue; const dx = A.x - R.x - rx, dy = A.y - R.y - ry, d = Math.hypot(dx, dy); if (d < 4.5 && (dx * nx + dy * ny) / d > .75) { const k = f * .7 * (1 - d / 4.5); A.vx += nx * k; A.vy += ny * k; } }   // le souffle pousse les voisins
}
/* le grand saut : il faut que tout le radeau appuie presque en même temps */
function saut(m, R, n, delai, dit) {
  let tous = 0, prets = 0, vieux = null; for (const j of m.joueurs) { if (j.r !== R.i || !j.la) continue; if (j.ko) continue; tous++; if (n - j.sa <= delai) { prets++; if (n - j.sa === delai) vieux = j; } }
  if (tous && prets === tous) { R.z = SAUT; const v = Math.hypot(R.vx, R.vy); if (v > .8) { const k = Math.max(5.2, Math.min(6.5, v * 1.2)) / v; if (k > 1) { R.vx *= k; R.vy *= k; } } for (const j of m.joueurs) if (j.r === R.i && j.la && !j.ko) { j.gaz = Math.max(1, j.gaz - PRIX_SAUT); j.sa = -999; j.repos = 18; } dit('saut', R); }
  else if (vieux) { vieux.sa = -999; vieux.rates++; vieux.gaz = Math.max(1, vieux.gaz - PRIX_SAUT / 2); pousse(m, R, vieux, 1.1); dit('rate', vieux); }
}
function eau(C, R, n) {
  const b = bord(C, R.x, R.y), g = b.g, f = R.fini ? 0 : g.f + g.df * b.t; let wx = g.ux * f, wy = g.uy * f, ax = 0, ay = 0;
  if (!R.z) for (const z of C.zones) {
    if (z.genre === 'haricots') continue; const dx = z.x - R.x, dy = z.y - R.y, d = Math.hypot(dx, dy); if (d > z.r + 1.4) continue;
    if (z.genre === 'tourbillon') { if (d < z.r) { const k = z.f * (1 - d / z.r) + .4; ax += (dx / (d + .3)) * k * .55 - (dy / (d + .3)) * k * .6; ay += (dy / (d + .3)) * k * .55 + (dx / (d + .3)) * k * .6; R.w += k * .35 * DT; } }
    else if (z.genre === 'geyser') { const k = souffle(z, n); if (k > .5 && d < z.r + .9 && !R.abri) { R.vx -= dx / (d + .01) * 4; R.vy -= dy / (d + .01) * 4; R.brule = 1; } }
    else if (d < z.r) { const k = z.f * souffle(z, n); ax += z.ux * k; ay += z.uy * k; }
  }
  const k = R.z ? .15 : R.fini ? 1.6 : C.frein; R.vx += (ax - k * (R.vx - wx)) * DT; R.vy += (ay - k * (R.vy - wy)) * DT; R.w -= FREIN_TOUR * R.w * DT * (R.z ? .4 : 1); R.x += R.vx * DT; R.y += R.vy * DT; R.a += R.w * DT;
}
/* pas d'atterrissage sur un tronc : on plane jusqu'à l'avoir passé */
function surTronc(C, R, n) { if (Math.hypot(R.vx, R.vy) < 1) return false; for (const o of C.solides) if (o.bas && Math.abs(o.s - R.s) < 12) { const q = pose(o, n, Q), dx = q[2] - q[0], dy = q[3] - q[1], t = Math.max(0, Math.min(1, ((R.x - q[0]) * dx + (R.y - q[1]) * dy) / (dx * dx + dy * dy))); if (Math.hypot(R.x - q[0] - dx * t, R.y - q[1] - dy * t) < 1.7) return true; } return false; }
/* les chocs contre les rives et les obstacles. Rend la vitesse du plus fort, ou -1 pour un obstacle qui casse à tous les coups */
function chocs(C, R, n, vite) {
  let fort = 0, mal = R.brule; R.brule = 0; let c = Math.cos(R.a), s = Math.sin(R.a);
  for (const [x, y, r] of COINS) { const rx = x * c - y * s, ry = x * s + y * c, b = bord(C, R.x + rx, R.y + ry); if (b.d + r > 0) fort = Math.max(fort, cogne(R, b.nx, b.ny, rx - b.nx * r, ry - b.ny * r, b.d + r)); }
  for (const o of C.solides) {
    if (o.s > R.s + 45 || o.s < R.s - 45 || (o.bas && R.z)) continue;
    const loin = o.l + o.r + 2.2, [ax, ay, bx, by] = pose(o, n, Q); if (Math.abs((ax + bx) / 2 - R.x) > loin || Math.abs((ay + by) / 2 - R.y) > loin) continue;
    /* vu du radeau : le point de l'obstacle le plus proche (la distance à une forme bombée n'a qu'un creux le long d'un trait) */
    const lx = ax - R.x, ly = ay - R.y, X = lx * c + ly * s, Y = -lx * s + ly * c, mx = bx - R.x, my = by - R.y, U = mx * c + my * s - X, V = -mx * s + my * c - Y; let a = 0, b = o.l ? 1 : 0;
    for (let i = 0; i < 14 && b > a; i++) { const p = a + (b - a) * .382, q = a + (b - a) * .618; if (boite(X + U * p, Y + V * p) < boite(X + U * q, Y + V * q)) b = q; else a = p; }
    const t = (a + b) / 2, px = X + U * t, py = Y + V * t, d = boite(px, py) - o.r; if (d >= 0) continue;
    const e = .01; let gx = boite(px + e, py) - boite(px - e, py), gy = boite(px, py + e) - boite(px, py - e); const g = Math.hypot(gx, gy) || 1; gx /= g; gy /= g;
    const nx = -(gx * c - gy * s), ny = -(gx * s + gy * c), P = pose(o, n - vite, Q2), hx = ax + (bx - ax) * t, hy = ay + (by - ay) * t, ux = (hx - P[0] - (P[2] - P[0]) * t) * 60, uy = (hy - P[1] - (P[3] - P[1]) * t) * 60;
    pose(o, n, Q); const v = cogne(R, nx, ny, hx - R.x + nx * o.r, hy - R.y + ny * o.r, Math.min(.5, -d), ux, uy, o.peau === 'savon' || o.peau === 'canard' ? .8 : .38); fort = Math.max(fort, v); if (o.mal) mal = 1;
  }
  const v = Math.hypot(R.vx, R.vy); if (v > 9) { R.vx *= 9 / v; R.vy *= 9 / v; } R.w = Math.max(-4, Math.min(4, R.w)); return mal ? -1 : fort;
}
function entreRadeaux(m, dit) {
  for (let i = 0; i < m.radeaux.length; i++) for (let j = i + 1; j < m.radeaux.length; j++) {
    const A = m.radeaux[i], B = m.radeaux[j]; if (A.coule || B.coule || A.abri > 75 || B.abri > 75 || A.fini || B.fini || !A.z !== !B.z) continue; const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || .01; if (d >= 3.4) continue;
    const nx = dx / d, ny = dy / d, t = (3.4 - d) * .4, v = (A.vx - B.vx) * nx + (A.vy - B.vy) * ny; A.x -= nx * t; A.y -= ny * t; B.x += nx * t; B.y += ny * t; if (v > 0) { const J = v * .85; A.vx -= nx * J; A.vy -= ny * J; B.vx += nx * J; B.vy += ny * J; if (v > 1) { dit('choc', A, v); } }
  }
}

/* ---- ce qui voyage entre le serveur et les navigateurs : des nombres arrondis, dans un ordre fixe */
const CR = ['x', 'y', 'a', 'vx', 'vy', 'w', 'z', 'pv', 'abri', 'coule', 'etape', 's', 'fini', 'naufrages'], CJ = ['u', 'g', 'p', 'gaz', 'f', 'ko', 'repos', 'sa', 'seq', 'k', 'nb', 'la', 'pets', 'litres', 'rates', 'accidents'];
const rond = (x) => Math.round(x * 1000) / 1000;
export const cliche = (m) => ({ n: m.n, r: m.radeaux.map((R) => CR.map((k) => rond(R[k]))), j: m.joueurs.map((j) => CJ.map((k) => rond(j[k]))), h: m.haricots });
export function remet(m, c) { m.n = c.n; c.r.forEach((l, i) => CR.forEach((k, x) => { m.radeaux[i][k] = l[x]; })); c.j.forEach((l, i) => CJ.forEach((k, x) => { m.joueurs[i][k] = l[x]; })); c.h.forEach((x, i) => { m.haricots[i] = x; }); }
/* un geste : [numéro, pas, marche, pète, saut] */
export function applique(j, [seq, , g, p, s]) { j.seq = seq; j.g = g; j.p = p; if (s) j.saute = 1; }
