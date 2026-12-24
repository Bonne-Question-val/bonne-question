/* Les robots de « Prout qui peut », pour la version d'essai et les essais automatiques. Pas en ligne.
   Un pilote par radeau : il imagine 1,6 seconde de trajet dans plusieurs directions et garde la meilleure ; chaque robot pousse ensuite de sa place. */
import { NIVEAUX, bord, carte, avancee, pose, souffle } from './cartes.js';
import { DEPART, contour, part } from './moteur.js';
const Q = [0, 0, 0, 0], DIRS = [[0, 0], ...Array.from({ length: 12 }, (_, i) => [Math.cos(i * Math.PI / 6), Math.sin(i * Math.PI / 6)])];
export const loin = (x, y, q) => { const dx = q[2] - q[0], dy = q[3] - q[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - q[0]) * dx + (y - q[1]) * dy) / l)) : 0; return Math.hypot(x - q[0] - dx * t, y - q[1] - dy * t); };
export function pilote(m, R, memo = {}) {
  const C = carte(m.carte), k = NIVEAUX[m.niveau].vite, pres = C.solides.filter((o) => Math.hypot(o.x - R.x, o.y - R.y) < 16 + o.l && !(o.bas && R.z)), zones = C.zones.filter((z) => z.genre !== 'haricots' && Math.hypot(z.x - R.x, z.y - R.y) < 14), pas = 6, dt = pas / 60, F = 3.6 * C.force, freine = C.frein;
  /* un tronc devant : prêt à sauter quand on va l'atteindre */
  let saute = false, colle = null; const v = Math.hypot(R.vx, R.vy); for (const o of pres) if (o.bas) { const q = pose(o, m.n * k, Q), d = loin(R.x, R.y, q), d2 = loin(R.x + R.vx * .3, R.y + R.vy * .3, q); if (d2 < d - .3 && d < 2.3 + v * .2 && v > 1.6) saute = true; else if (d < 2.6 && v < 1 && o.s > R.s) colle = C.aS(o.s); }
  if (colle) memo.recule = [m.n + 55, -colle.ux, -colle.uy]; if (memo.recule?.[0] > m.n) return { dir: memo.recule.slice(1), saute: false };
  if (R.s > (memo.s ?? -9) + 1.5 || R.s < memo.s - 5) { memo.s = R.s; memo.n = m.n; } const peur = m.n - memo.n > 240 ? .35 : 1;   // bloqué : il ose davantage
  if (m.n - memo.n > 420 && m.n % 240 < 70) return { dir: DIRS[1 + Math.floor(m.n / 240) * 5 % 12], saute: false };   // vraiment coincé : il essaie ailleurs
  const bas = pres.filter((o) => !o.bas), essai = (d1, d2) => {
    let x = R.x, y = R.y, vx = R.vx, vy = R.vy, note = 0;
    for (let i = 0; i < 17; i++) {
      const d = i < 6 ? d1 : d2, b = bord(C, x, y), g = b.g, f = g.f + g.df * b.t; let ax = d[0] * F, ay = d[1] * F;
      for (const z of zones) { const dx = z.x - x, dy = z.y - y, h = Math.hypot(dx, dy); if (z.genre === 'geyser') { if (h < z.r + 1.8 && souffle(z, (m.n + i * pas) * k) + souffle(z, (m.n + i * pas + 20) * k) > .1) note -= 6; } else if (h < z.r) { const e = z.genre === 'tourbillon' ? 1.6 : z.f * souffle(z, (m.n + i * pas) * k); ax += z.genre === 'tourbillon' ? dx / h * e : z.ux * e; ay += z.genre === 'tourbillon' ? dy / h * e : z.uy * e; } }
      vx += (ax - freine * (vx - g.ux * f)) * dt; vy += (ay - freine * (vy - g.uy * f)) * dt; x += vx * dt; y += vy * dt;
      const e = bord(C, x, y).d + 1.75; if (e > 0) note -= peur * e * (4 + Math.hypot(vx, vy)); const V = 1 + Math.hypot(vx, vy);
      for (const o of bas) { const h = loin(x, y, pose(o, (m.n + (i + 1) * pas) * k, Q)) - o.r - 1.9; if (h < 0) note += peur * Math.max(-1.5, h) * (o.mal ? 14 : 4) * V; }
    }
    return note + (avancee(C, x, y, R.s) - R.s) * 2.4;
  };
  let mieux = -1e9, dir = DIRS[0]; for (const a of DIRS) for (const b of a === DIRS[0] ? DIRS : [a, DIRS[0], [-a[0], -a[1]]]) { const s = essai(a, b); if (s > mieux) { mieux = s; dir = a; } }
  return { dir, saute };
}
/* ce que fait un robot : [marche, pète, saute]. humains : il attend leur signal pour sauter */
export function robot(m, j, { dir, saute }, humains) {
  const R = m.radeaux[j.r]; if (m.n < DEPART || R.fini || R.coule || j.ko) return [0, 0, 0];
  const c = Math.cos(R.a), s = Math.sin(R.a), dx = dir[0] * c + dir[1] * s, dy = -dir[0] * s + dir[1] * c, [a, b] = part(j); let mieux = -9, ou = j.u; for (let i = 0; i <= 14; i++) { const u = a + .43 + (b - a - .86) * i / 14, q = contour(u), k = -(q.nx * dx + q.ny * dy); if (k > mieux + 1e-6) { mieux = k; ou = u; } }
  const q = contour(j.u), k = -(q.nx * dx + q.ny * dy); let e = ou - j.u; if (j.nb < 2) { const T = b - a; e = ((e + T / 2) % T + T) % T - T / 2; }
  const pousse = (dir[0] || dir[1]) && k > .72 && j.gaz > (j.f ? 6 : 22), appel = humains.length ? humains.some((h) => m.n - h.sa < 20) : saute;
  return [mieux > .35 && Math.abs(e) > .12 ? Math.sign(e) : 0, pousse ? 1 : 0, appel && m.n - j.sa > 30 && !R.z ? 1 : 0];
}
