/* L'affichage de « Prout qui peut ». Le décor est peint une fois par carreau de 8 m, gardé, puis posé ; tout le reste est fait d'images prêtes. */
import { bord, carte, pose, souffle } from './cartes.js';
import { COTE, DEPART, SAUT, TOUR, contour, part } from './moteur.js';
import { DECOR, PEAUX, THEMES, arc, colle, drapeau, haricots, hasard, image, lamantin, nuage, radeau } from './dessins.js';
import { NOMS_RADEAUX, NUAGES, PLACES, RADEAUX } from './tenues.js';
const pi = Math.PI, T = 8, Q = [0, 0, 0, 0], PT = {}, CRIS = ['PROUT', 'PFFFT', 'BRRRAP', 'POUET', 'PRRRT'];

export function rendu(cv) {
  const x = cv.getContext('2d', { alpha: false }), calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let C = null, th = null, carreaux = new Map(), prets = {}, L = 0, H = 0, e = 40, finesse = matchMedia('(pointer: coarse)').matches ? .8 : 1, d = 1, camX = 0, camY = 0, camA = 0, colles = false, bouts = [], cris = [], ondes = [], filets = [], secousse = -1e9, force = 0, tenues = {}, arcs = {};
  const garde = (k, f) => prets[k] || (prets[k] = f()), px = () => Math.min(96, e * d);
  /* ---- le décor */
  function tubes(c, plus) { x2.fillStyle = c; x2.beginPath(); for (const g of C.segs) { const a = g.w + plus, b = g.w + g.dw + plus, X = g.x + g.dx, Y = g.y + g.dy, nx = -g.uy, ny = g.ux; if (Math.max(g.x, X) + 9 < bx || Math.min(g.x, X) - 9 > bx + T || Math.max(g.y, Y) + 9 < by || Math.min(g.y, Y) - 9 > by + T) continue; x2.moveTo(g.x - nx * a, g.y - ny * a); x2.lineTo(X - nx * b, Y - ny * b); x2.lineTo(X + nx * b, Y + ny * b); x2.lineTo(g.x + nx * a, g.y + ny * a); x2.closePath(); x2.moveTo(X + b, Y); x2.arc(X, Y, b, 0, 2 * pi); x2.moveTo(g.x + a, g.y); x2.arc(g.x, g.y, a, 0, 2 * pi); } x2.fill('nonzero'); }
  let x2 = null, bx = 0, by = 0;
  function carreau(i, j) {
    const c = document.createElement('canvas'); c.width = c.height = Math.round(T * e * d); x2 = c.getContext('2d', { alpha: false }); const k = c.width / T; bx = i * T; by = j * T; x2.setTransform(k, 0, 0, k, -bx * k, -by * k); x2.fillStyle = th.sol; x2.fillRect(bx, by, T, T);
    sol(); const m = bord(C, bx + T / 2, by + T / 2).d;
    if (m < T) { tubes(th.rive, .75); tubes(th.mur, .12); x2.save(); x2.translate(0, .42); tubes(th.eau2, 0); x2.restore(); x2.save(); decoupe(); x2.translate(0, .42); tubes(th.eau, -.55); reflets(); x2.restore(); chevrons(); }
    if (m > -T) for (let a = Math.floor(bx / 2.7) - 1; a <= Math.ceil((bx + T) / 2.7); a++) for (let b = Math.floor(by / 2.7) - 1; b <= Math.ceil((by + T) / 2.7); b++) { const X = (a + .5 + (hasard(a, b, 1) - .5) * .6) * 2.7, Y = (b + .5 + (hasard(a, b, 2) - .5) * .6) * 2.7, D = bord(C, X, Y).d; if (D < 2.3) continue; x2.save(); x2.translate(X, Y); DECOR[C.id](x2, hasard(a, b, 3)); x2.restore(); }
    return c;
  }
  function decoupe() { const p = new Path2D(); p.rect(bx - 1, by - 1, T + 2, T + 2); x2.clip(p); }
  function sol() {
    x2.fillStyle = th.sol2; const g = C.id;
    if (g === 'bain' || g === 'egouts' || g === 'port') { const n = g === 'bain' ? 1.6 : g === 'port' ? 4 : .8, l = g === 'bain' ? .1 : .06; for (let a = Math.floor(bx / n); a <= (bx + T) / n; a++) if (g !== 'egouts') x2.fillRect(a * n, by, l, T); for (let b = Math.floor(by / n); b <= (by + T) / n; b++) { x2.fillRect(bx, b * n, T, l); if (g === 'egouts') for (let a = Math.floor(bx / 1.6) - 1; a <= (bx + T) / 1.6; a++) x2.fillRect((a + (b & 1) / 2) * 1.6, b * n, l, n); } }
    else for (let a = Math.floor(bx / 2) - 1; a <= (bx + T) / 2 + 1; a++) for (let b = Math.floor(by / 2) - 1; b <= (by + T) / 2 + 1; b++) { const h = hasard(a, b, 7); x2.beginPath(); x2.ellipse((a + h) * 2, (b + hasard(b, a)) * 2, .5 + h * .9, .3 + h * .5, h * 3, 0, 2 * pi); x2.fill(); }
  }
  function reflets() { x2.strokeStyle = th.ecume; x2.lineCap = 'round'; x2.lineWidth = .07; x2.globalAlpha = .32; for (let a = Math.floor(bx / 2.4) - 1; a <= (bx + T) / 2.4 + 1; a++) for (let b = Math.floor(by / 2.4) - 1; b <= (by + T) / 2.4 + 1; b++) { const h = hasard(a, b, 11), X = (a + h) * 2.4, Y = (b + hasard(b, a, 5)) * 2.4; if (h > .6 || bord(C, X, Y).d > -1.2) continue; const l = .3 + h * .7; x2.beginPath(); x2.moveTo(X - l, Y); x2.quadraticCurveTo(X - l / 2, Y - .16, X, Y); x2.quadraticCurveTo(X + l / 2, Y + .16, X + l, Y); x2.stroke(); } x2.globalAlpha = 1; }
  function chevrons() { x2.strokeStyle = '#ffffff'; x2.lineWidth = .24; x2.lineCap = x2.lineJoin = 'round'; x2.globalAlpha = .2; for (let s = 9; s < C.arrivee - 4; s += 11) { const q = C.aS(s); if (Math.abs(q.x - bx - T / 2) > T / 2 + 2 || Math.abs(q.y - by - T / 2) > T / 2 + 2) continue; for (const k of [-.45, .45]) { const X = q.x + q.ux * k, Y = q.y + q.uy * k; x2.beginPath(); x2.moveTo(X - q.ux * .5 - q.uy * .7, Y - q.uy * .5 + q.ux * .7); x2.lineTo(X, Y); x2.lineTo(X - q.ux * .5 + q.uy * .7, Y - q.uy * .5 - q.ux * .7); x2.stroke(); } } x2.globalAlpha = 1; }
  /* les carreaux visibles, puis un d'avance par image. Caméra droite : posés point pour point, sans lissage, trois fois plus vite */
  function decor(rayon, ox, oy) {
    const k = e * d, a0 = Math.floor((camX - rayon[0]) / T), a1 = Math.floor((camX + rayon[0]) / T), b0 = Math.floor((camY - rayon[1]) / T), b1 = Math.floor((camY + rayon[1]) / T), droit = !camA, t = Math.round(T * k); let faits = 0;
    const un = (a, b, montre) => { const q = a + ',' + b; let c = carreaux.get(q); if (!c || (c.width !== t && !faits)) { if (!montre && faits) return; faits++; c = carreau(a, b); carreaux.set(q, c); } else if (montre) { carreaux.delete(q); carreaux.set(q, c); } if (!montre) return; if (droit) { const X = Math.round(a * T * k + ox), Y = Math.round(b * T * k + oy); x.drawImage(c, X, Y, c.width === t ? t : Math.round((a + 1) * T * k + ox) - X, c.width === t ? t : Math.round((b + 1) * T * k + oy) - Y); } else x.drawImage(c, a * T - .01, b * T - .01, T + .02, T + .02); };
    if (droit) { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.imageSmoothingEnabled = false; }
    for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) un(a, b, true); if (droit) x.restore(); if (!faits) for (let a = a0 - 1; a <= a1 + 1; a++) for (let b = b0 - 1; b <= b1 + 1; b++) un(a, b, false);
    const max = (a1 - a0 + 3) * (b1 - b0 + 3) + 8; for (const q of carreaux.keys()) { if (carreaux.size <= max) break; carreaux.delete(q); }
  }
  /* ---- les images prêtes */
  const lam = (coul, ch, etat) => garde(`l${coul}${ch}${etat}`, () => image(2, 2.7, px(), (q) => { q.translate(0, .22); lamantin(q, { bouee: coul, chapeau: ch, etat }); }));
  const bois = (k) => garde('r' + k, () => image(3.5, 3.5, px(), (q) => radeau(q, k, C.id === 'volcan'))), boisOmbre = () => garde('ro', () => image(3.5, 3.5, px() / 2, (q) => { q.fillStyle = '#000'; q.beginPath(); q.roundRect(-COTE - .12, -COTE - .12, 2 * COTE + .24, 2 * COTE + .24, .6); q.fill(); }));
  const objet = (o) => garde(`o${o.peau}${o.l.toFixed(1)}${o.r}`, () => image(2 * (o.l + o.r) * 1.35 + .5, o.r * 2.9 + .5, px(), (q) => (PEAUX[o.peau] || PEAUX.rocher)(q, o))), objetOmbre = (o) => garde(`p${o.l.toFixed(1)}${o.r}`, () => image(2 * (o.l + o.r), 2 * o.r, px() / 2, (q) => { q.fillStyle = '#000'; q.beginPath(); q.roundRect(-o.l - o.r, -o.r, 2 * (o.l + o.r), 2 * o.r, o.r); q.fill(); }));
  const pouf = (k, i) => garde(`n${k}${k === 'fete' ? i % 6 : 0}`, () => image(1.4, 1.4, px() * .8, (q) => nuage(q, k, i))), boite = () => garde('h', () => image(1.2, 1.5, px(), haricots)), fanion = (c) => garde('f' + c, () => image(2.4, 2.6, px(), (q) => drapeau(q, c)));
  /* ---- les effets : un nombre fixe au plus */
  const ajoute = (l, o, max) => { if (l.length < max) l.push(o); };
  const api = {
    carte(id) { if (C?.id === id) return; C = carte(id); th = THEMES[id]; carreaux.clear(); prets = {}; bouts = []; cris = []; ondes = []; filets = []; colles = false; },
    tenues(t) { tenues = t; },
    taille(l, h) { L = l; H = h; const E = Math.max(17, Math.min(62, Math.max(Math.min(l / 13, h / 13), Math.min(l / 27, h / 15.5)))); d = Math.min(2, devicePixelRatio || 1) * finesse; cv.width = Math.round(l * d); cv.height = Math.round(h * d); cv.style.width = l + 'px'; cv.style.height = h + 'px'; e = Math.round(E * d * T) / (d * T); carreaux.clear(); prets = {}; },
    finesse(f) { if (f !== undefined && f !== finesse) { finesse = f; d = Math.min(2, devicePixelRatio || 1) * f; e = Math.round(e * d * T) / (d * T); cv.width = Math.round(L * d); cv.height = Math.round(H * d); } return finesse; },
    vide() { bouts = []; cris = []; ondes = []; colles = false; },
    get angle() { return camA; }, get echelle() { return e; },
    ecran(X, Y) { const c = Math.cos(-camA), s = Math.sin(-camA), a = X - camX, b = Y - camY; return [L / 2 + (a * c - b * s) * e, H / 2 + (a * s + b * c) * e]; },
    pete(X, Y, nx, ny, f, k, t, vx = 0, vy = 0) { const a = (Math.random() - .5) * .7, c = Math.cos(a), s = Math.sin(a), v = 3 + f * 3.4; ajoute(bouts, { x: X, y: Y, vx: (nx * c - ny * s) * v + vx * .5, vy: (nx * s + ny * c) * v + vy * .5, t, d: 650 + Math.random() * 450, k, i: Math.floor(t / 90), g: .35 + f * .5, a: Math.random() * 6 }, L < 700 ? 60 : 120); },
    explose(X, Y, k, t, n = 16) { for (let i = 0; i < n; i++) { const a = i / n * 2 * pi; api.pete(X, Y, Math.cos(a), Math.sin(a), .4 + Math.random() * .8, k, t + i); } },
    eclats(X, Y, t, c = '#c99a63', n = 8) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = 3 + Math.random() * 4; ajoute(bouts, { x: X, y: Y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t, d: 500, c, a, g: .2 }, 140); } },
    cri(texte, X, Y, t, gros = 1) { ajoute(cris, { texte: texte || CRIS[Math.floor(Math.random() * CRIS.length)], x: X, y: Y, t, gros, a: (Math.random() - .5) * .3 }, 8); },
    onde(X, Y, t, r = 2.4) { ajoute(ondes, { x: X, y: Y, t, r }, 26); },
    secoue(t, f = 7) { if (!calme) { secousse = t; force = f; } },
    /* une image. S : { n (pas, avec la fraction), h (l'heure des obstacles), t, dt, radeaux, joueurs, moi, haricots, tourne, noms } */
    dessine(S) {
      const { n, h, t, dt } = S, moi = S.joueurs[S.moi], M = S.radeaux[moi?.r ?? 0], q = C.aS(M.s + 2.5), but = [M.x + M.vx * .35 + q.ux * 1.6, M.y + M.vy * .35 + q.uy * 1.6]; if (S.tourne) { const D = ((M.a - camA + pi) % (2 * pi) + 2 * pi) % (2 * pi) - pi; camA += D * (colles ? 1 - Math.exp(-dt / 260) : 1); } else camA = 0;
      if (!colles || Math.hypot(but[0] - camX, but[1] - camY) > 25) { camX = but[0]; camY = but[1]; colles = true; } else { const k = 1 - Math.exp(-dt / 230); camX += (but[0] - camX) * k; camY += (but[1] - camY) * k; }
      const u = t - secousse, S1 = u < 260 ? force * (1 - u / 260) : 0, ox = (Math.random() - .5) * S1, oy = (Math.random() - .5) * S1, k = e * d; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1;
      const c = Math.cos(-camA) * k, s = Math.sin(-camA) * k; const pose0 = camA ? (v) => v : Math.round, X0 = pose0((L / 2 + ox) * d - camX * c + camY * s), Y0 = pose0((H / 2 + oy) * d - camX * s - camY * c); x.setTransform(c, s, -s, c, X0, Y0);
      const demi = [L / 2 / e, H / 2 / e], rayon = camA ? [Math.abs(demi[0] * Math.cos(camA)) + Math.abs(demi[1] * Math.sin(camA)), Math.abs(demi[0] * Math.sin(camA)) + Math.abs(demi[1] * Math.cos(camA))] : demi, vu = (X, Y, r) => Math.abs(X - camX) < rayon[0] + r && Math.abs(Y - camY) < rayon[1] + r;
      decor([rayon[0] + .3, rayon[1] + .3], X0, Y0); courant(S, vu); zones(S, vu); lignes(S, vu);
      x.lineCap = 'round'; for (let i = ondes.length; i--;) { const o = ondes[i], a = (t - o.t) / 900; if (a >= 1) { ondes.splice(i, 1); continue; } x.globalAlpha = (1 - a) * .5; x.strokeStyle = th.ecume; x.lineWidth = .1; x.beginPath(); x.arc(o.x, o.y, o.r * (.7 + a * .6), 0, 2 * pi); x.stroke(); }
      const ordre = (o) => { if (!vu(o.x, o.y, o.l + 5)) return; const [ax, ay, bx, by] = pose(o, h, Q), X = (ax + bx) / 2, Y = (ay + by) / 2, a = o.l ? Math.atan2(by - ay, bx - ax) : 0, om = objetOmbre(o), im = objet(o); let A = a; if (o.mvt === 'va' && o.l) { if (Math.cos((h / o.duree + o.ph) * 2 * pi) < 0) A += pi; } else if (o.peau === 'canard') A = Math.atan2(o.dy, o.dx) + (Math.cos((h / o.duree + o.ph) * 2 * pi) < 0 ? -pi / 2 : pi / 2) + Math.sin(t / 300) * .12; else if (o.peau === 'mine' || o.peau === 'braise') A = t / 1600;
        x.save(); x.translate(X, Y + .24); x.rotate(a); x.globalAlpha = .26; colle(x, om, 0, 0); x.restore(); x.save(); x.translate(X, Y); x.rotate(A); if (!o.bas && !o.l && !calme) { const b = 1 + Math.sin(t / 500 + o.x) * .02; x.scale(b, b); } x.globalAlpha = 1; colle(x, im, 0, 0); x.restore(); };
      const saute = (R) => R.z > 0; for (const o of C.solides) if (o.bas) ordre(o); for (const R of S.radeaux) if (!saute(R) && R !== M) unRadeau(R, S, vu); if (!saute(M)) unRadeau(M, S, vu); for (const o of C.solides) if (!o.bas) ordre(o); for (const R of S.radeaux) if (saute(R)) unRadeau(R, S, vu);
      nuages(S, vu); geysers(S, vu); textes(S, k);
      /* les autres radeaux hors de l'écran : une flèche au bord */
      if (S.radeaux.length > 1) { x.setTransform(d, 0, 0, d, 0, 0); for (const R of S.radeaux) { if (R === M || vu(R.x, R.y, 0)) continue; const [a, b] = api.ecran(R.x, R.y), g = Math.atan2(b - H / 2, a - L / 2), r = Math.min((L / 2 - 26) / Math.abs(Math.cos(g) || 1e-6), (H / 2 - 26) / Math.abs(Math.sin(g) || 1e-6)); x.save(); x.translate(L / 2 + Math.cos(g) * r, H / 2 + Math.sin(g) * r); x.rotate(g); x.fillStyle = '#0a0507'; x.beginPath(); x.arc(0, 0, 17, 0, 2 * pi); x.fill(); x.fillStyle = RADEAUX[R.i]; x.beginPath(); x.moveTo(12, 0); x.lineTo(-7, -9); x.lineTo(-7, 9); x.closePath(); x.fill(); x.restore(); } }
    },
  };
  /* des traits d'écume qui suivent le courant et le vent */
  function courant(S, vu) {
    if (calme) return; const max = L < 700 ? 14 : 26; if (filets.length < max) filets.push({ x: camX + (Math.random() - .5) * L / e, y: camY + (Math.random() - .5) * H / e, v: 0 });
    x.strokeStyle = th.ecume; x.lineWidth = .07; x.lineCap = 'round'; x.globalAlpha = .5; x.beginPath(); for (const f of filets) { const b = bord(C, f.x, f.y), g = b.g, F = g.f + g.df * b.t; f.v += S.dt; if (b.d > -.5 || !vu(f.x, f.y, 1) || f.v > 3500) { f.x = camX + (Math.random() - .5) * L / e; f.y = camY + (Math.random() - .5) * H / e; f.v = 0; continue; } if (F < .15) continue; f.x += g.ux * F * S.dt / 600; f.y += g.uy * F * S.dt / 600; x.moveTo(f.x, f.y); x.lineTo(f.x - g.ux * F * .7, f.y - g.uy * F * .7); } x.stroke(); x.globalAlpha = 1;
  }
  function zones(S, vu) {
    C.zones.forEach((z, i) => {
      if (!vu(z.x, z.y, z.r + 2)) return; const { t, n, h } = S;
      if (z.genre === 'haricots') { const la = S.haricots[i] <= n; if (!la) return; const b = Math.sin(t / 380 + i) * .08; x.globalAlpha = .25; x.fillStyle = '#000'; x.beginPath(); x.ellipse(z.x, z.y + .55, .55, .22, 0, 0, 2 * pi); x.fill(); x.globalAlpha = .5; x.strokeStyle = '#ffffff'; x.lineWidth = .08; x.beginPath(); x.arc(z.x, z.y, .95 + b, 0, 2 * pi); x.stroke(); x.globalAlpha = 1; colle(x, boite(), z.x, z.y - .1 - b); }
      else if (z.genre === 'tourbillon') { x.lineCap = 'round'; const im = garde('t' + z.r, () => image(z.r * 2, z.r * 2, px() * .7, (q) => { q.fillStyle = th.eau2; q.globalAlpha = .7; q.beginPath(); q.arc(0, 0, z.r * .92, 0, 2 * pi); q.fill(); q.globalAlpha = .75; q.strokeStyle = th.ecume; q.lineCap = 'round'; for (let b = 0; b < 3; b++) { q.lineWidth = .13; q.beginPath(); for (let k = 0; k <= 30; k++) { const r = z.r * .9 * (1 - k / 34), a = b * 2.1 + k * .16; q.lineTo(Math.cos(a) * r, Math.sin(a) * r); } q.stroke(); } q.globalAlpha = 1; q.fillStyle = '#0a2230'; q.beginPath(); q.arc(0, 0, .5, 0, 2 * pi); q.fill(); })); x.save(); x.translate(z.x, z.y); x.rotate(t / 700); colle(x, im, 0, 0); x.restore(); }
      else if (z.genre === 'vent' || z.genre === 'jet') { const k = souffle(z, h); if (z.genre === 'jet') { x.save(); x.translate(z.x - z.ux * .9, z.y - z.uy * .9); x.rotate(Math.atan2(z.uy, z.ux)); x.fillStyle = '#1a1118'; x.beginPath(); x.roundRect(-1.4, -.75, 1.7, 1.5, .2); x.fill(); x.fillStyle = '#8e92a3'; x.beginPath(); x.roundRect(-1.4, -.65, 1.5, 1.3, .15); x.fill(); x.fillStyle = '#0a0507'; x.beginPath(); x.ellipse(.15, 0, .25, .55, 0, 0, 2 * pi); x.fill(); x.restore(); } if (k < .05) return;
        x.strokeStyle = z.genre === 'jet' ? th.ecume : '#ffffff'; x.lineCap = 'round'; x.lineWidth = z.genre === 'jet' ? .22 : .1; x.globalAlpha = .55 * k; x.beginPath(); const N = z.genre === 'jet' ? 5 : 11; for (let a = 0; a < N; a++) { const l = z.r * (z.genre === 'jet' ? 2 : 1.8), p = (t / (z.genre === 'jet' ? 520 : 900) + hasard(a, i) * 3) % 1, c = (hasard(i, a, 4) - .5) * (z.genre === 'jet' ? 1.3 : z.r * 1.7), o = z.genre === 'jet' ? 0 : -l / 2, X = z.x + z.ux * (o + p * l) - z.uy * c, Y = z.y + z.uy * (o + p * l) + z.ux * c; x.moveTo(X, Y); x.lineTo(X + z.ux * 1.1, Y + z.uy * 1.1); } x.stroke(); x.globalAlpha = 1; }
      else if (z.genre === 'geyser') { const p = ((h / z.duree + z.ph) % 1 + 1) % 1; x.fillStyle = '#ffc15a'; x.globalAlpha = .28; x.beginPath(); x.arc(z.x, z.y, z.r, 0, 2 * pi); x.fill(); x.globalAlpha = 1; x.strokeStyle = '#ffe08a'; x.lineWidth = .1; x.setLineDash([.5, .4]); x.beginPath(); x.arc(z.x, z.y, z.r, 0, 2 * pi); x.stroke(); x.setLineDash([]); if (p < .5) { x.fillStyle = '#7a1f12'; x.globalAlpha = .5; x.beginPath(); x.arc(z.x, z.y, z.r * p * 2, 0, 2 * pi); x.fill(); x.globalAlpha = 1; } }
    });
  }
  function geysers(S, vu) { for (const z of C.zones) { if (z.genre !== 'geyser' || !vu(z.x, z.y, z.r + 1)) continue; const k = souffle(z, S.h); if (k < .05) continue; for (let i = 0; i < 9; i++) { const p = (S.t / 420 + i / 9) % 1, a = i * 2.4, r = z.r * (.25 + p * .8); x.globalAlpha = k * (1 - p); x.fillStyle = i % 3 ? '#ffb347' : '#fff0c2'; x.beginPath(); x.arc(z.x + Math.cos(a) * r, z.y + Math.sin(a) * r, .35 + p * .5, 0, 2 * pi); x.fill(); } x.globalAlpha = 1; } }
  /* étapes et arrivée */
  function lignes(S, vu) {
    const R = S.radeaux[S.joueurs[S.moi]?.r ?? 0]; for (let i = 1; i < C.etapes.length; i++) { const q = C.aS(C.etapes[i]); if (!vu(q.x, q.y, q.w + 2)) continue; const pris = R.etape >= i, c = pris ? '#ffffff' : '#ff2140'; x.strokeStyle = c; x.globalAlpha = pris ? .35 : .75; x.lineWidth = .14; x.setLineDash([.6, .6]); x.lineCap = 'butt'; x.beginPath(); x.moveTo(q.x - q.uy * q.w, q.y + q.ux * q.w); x.lineTo(q.x + q.uy * q.w, q.y - q.ux * q.w); x.stroke(); x.setLineDash([]); x.globalAlpha = 1; for (const s of [-1, 1]) colle(x, fanion(c), q.x - q.uy * (q.w + .1) * s, q.y + q.ux * (q.w + .1) * s - .5); }
    const q = C.aS(C.arrivee); if (vu(q.x, q.y, q.w + 3)) { const im = garde('arrivee', () => image(1.8, q.w * 2, px() * .8, (g) => { for (let a = 0; a < 3; a++) for (let b = 0; b < q.w * 2 / .6; b++) { g.fillStyle = (a + b) % 2 ? '#ffffff' : '#1d0c12'; g.fillRect(-.9 + a * .6, -q.w + b * .6, .6, .6); } })); x.save(); x.translate(q.x, q.y); x.rotate(q.a); x.globalAlpha = .9; colle(x, im, 0, 0); x.restore(); x.globalAlpha = 1; }
  }
  const zone = (j) => { const k = j.nb + '-' + j.k; return arcs[k] ||= (([a, b]) => arc(a + (j.nb > 1 ? .09 : 0), b - (j.nb > 1 ? .09 : 0), .13))(part(j)); };
  function unRadeau(R, S, vu) {
    if (!vu(R.x, R.y, 3)) return; const { t } = S, la = S.joueurs.filter((j) => j.r === R.i && j.la), moi = S.joueurs[S.moi], h = R.z ? Math.sin(R.z / SAUT * pi) : 0, coule = R.coule ? Math.max(0, R.coule / 100) : 1, k = (1 + h * .3) * (R.coule ? .55 + coule * .45 : 1), ab = R.abri && !R.coule && R.abri < 119 && Math.floor(t / 90) % 2 ? .55 : 1;
    x.save(); x.translate(R.x, R.y + .28 + h * 1.5); x.rotate(R.a); x.globalAlpha = (h ? .2 : .3) * coule; colle(x, boisOmbre(), 0, 0); x.restore();
    x.save(); x.translate(R.x, R.y - h * .5); x.rotate(R.a + (R.coule ? (1 - coule) * 1.2 : 0)); x.scale(k, k); x.globalAlpha = ab * coule; const max = S.vies, casse = R.pv >= max ? 0 : R.pv >= max * .7 ? 1 : R.pv > 1 ? 2 : 3; colle(x, bois(casse), 0, 0);
    if (S.radeaux.length > 1) { x.fillStyle = RADEAUX[R.i]; x.beginPath(); x.arc(0, 0, .3, 0, 2 * pi); x.fill(); }
    x.lineCap = 'round'; for (const j of la) { const c = PLACES[j.k], p = zone(j); if (j === moi) { x.strokeStyle = '#0a0507'; x.lineWidth = .4; x.stroke(p); x.strokeStyle = c; x.lineWidth = .27; x.stroke(p); } else { x.strokeStyle = c; x.lineWidth = .15; x.stroke(p); } }
    for (const j of la) {
      const q = contour(j.u, PT), tn = tenues[j.id] || {}, etat = j.ko ? 'ko' : j.f ? 'pousse' : '', im = lam(PLACES[j.k], tn.chapeau || 'rien', etat); x.save(); x.translate(q.x - q.nx * .12, q.y - q.ny * .12); x.rotate(Math.atan2(q.ny, q.nx) - pi / 2 + (j.g && !calme ? Math.sin(t / 60) * .09 : 0)); if (j.f && !calme) x.translate(Math.sin(t / 17) * .02, 0); const b = j.f ? 1 + .05 * Math.sin(t / 40) : 1 + Math.sin(t / 600 + j.i) * .015; x.scale(.84 * b, .84 * b); colle(x, im, 0, -.22); x.restore();
    }
    /* mon gaz, tout près de moi */
    if (moi && moi.r === R.i && moi.la && !R.coule && (moi.gaz < 99 || moi.ko)) { const q = contour(moi.u, PT), X = q.x - q.nx * .4, Y = q.y - q.ny * .4; x.globalAlpha = 1; x.lineCap = 'butt'; x.lineWidth = .13; x.strokeStyle = 'rgba(10,5,7,.55)'; x.beginPath(); x.arc(X, Y, 1, 0, 2 * pi); x.stroke(); const g = moi.gaz / 100; x.strokeStyle = moi.ko ? '#ff8b9a' : g < .28 ? (Math.floor(t / 110) % 2 ? '#ff2140' : '#ffffff') : '#ffffff'; x.beginPath(); x.arc(X, Y, 1, -pi / 2 - R.a, -pi / 2 - R.a + g * 2 * pi); x.stroke(); }
    x.restore(); x.globalAlpha = 1;
  }
  function nuages(S, vu) {
    const { t, dt } = S, f = Math.exp(-dt / 330); for (let i = bouts.length; i--;) { const b = bouts[i], a = (t - b.t) / b.d; if (a >= 1) { bouts[i] = bouts.at(-1); bouts.pop(); continue; } if (a < 0) continue; b.x += b.vx * dt / 1000; b.y += b.vy * dt / 1000; b.vx *= f; b.vy *= f; if (!vu(b.x, b.y, 1)) continue;
      if (b.c) { x.globalAlpha = 1 - a; x.fillStyle = b.c; x.save(); x.translate(b.x, b.y); x.rotate(b.a + a * 5); x.fillRect(-.22, -.06, .44, .12); x.restore(); continue; } x.globalAlpha = a < .6 ? .88 : .88 * (1 - a) / .4; colle(x, pouf(b.k, b.i), b.x, b.y, b.g * (.5 + a * 1.3)); } x.globalAlpha = 1;
  }
  function textes(S, k) {
    x.setTransform(d, 0, 0, d, 0, 0); x.textAlign = 'center'; x.lineJoin = 'round'; const { t } = S;
    if (S.noms) for (const j of S.joueurs) { const R = S.radeaux[j.r]; if (j.i === S.moi || !j.la || R.coule) continue; const q = contour(j.u, PT), c = Math.cos(R.a), s = Math.sin(R.a), X = q.x + q.nx * 1.2, Y = q.y + q.ny * 1.2, [a, b] = api.ecran(R.x + X * c - Y * s, R.y + X * s + Y * c); if (a < -40 || b < -20 || a > L + 40 || b > H + 20) continue; x.font = `700 ${Math.max(14, e * .33).toFixed(0)}px Saira,sans-serif`; x.strokeStyle = '#0a0507'; x.lineWidth = 4; x.fillStyle = '#ffffff'; x.strokeText(j.nom, a, b + 5); x.fillText(j.nom, a, b + 5); }
    for (let i = cris.length; i--;) { const c = cris[i], a = (t - c.t) / 750; if (a >= 1) { cris.splice(i, 1); continue; } const [X, Y] = api.ecran(c.x, c.y), z = (calme ? 1 : a < .15 ? .5 + a / .3 : 1) * c.gros * Math.max(18, e * .62); x.save(); x.translate(X, Y - (calme ? 0 : a * 26)); x.rotate(c.a); x.globalAlpha = a < .6 ? 1 : (1 - a) / .4; x.font = `900 ${z}px "Big Shoulders Display",sans-serif`; x.strokeStyle = '#0a0507'; x.lineWidth = z * .16; x.fillStyle = '#ffffff'; x.strokeText(c.texte, 0, 0); x.fillText(c.texte, 0, 0); x.restore(); } x.globalAlpha = 1;
  }
  return api;
}
/* la vignette d'un parcours, en SVG */
export function vignette(id) {
  const C = carte(id), th = THEMES[id], xs = C.segs.flatMap((g) => [g.x, g.x + g.dx]), ys = C.segs.flatMap((g) => [g.y, g.y + g.dy]), a = Math.min(...xs) - 8, b = Math.min(...ys) - 8, l = Math.max(...xs) + 8 - a, h = Math.max(...ys) + 8 - b, tr = (f) => [C.pts, ...(C.bras || [])].map((p) => `<polyline points="${p.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ')}" fill="none" ${f}/>`).join(''), D = C.pts[0], A = C.aS(C.arrivee);
  return `<svg viewBox="${a} ${b} ${l} ${h}" aria-hidden="true" style="background:${th.sol}">${tr(`stroke="${th.rive}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"`)}${tr(`stroke="${th.eau}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"`)}<circle cx="${D[0]}" cy="${D[1]}" r="4" fill="#fff"/><path d="M${A.x} ${A.y + 5}V${A.y - 9}l11 4-11 4" fill="#ff2140" stroke="#ff2140" stroke-width="1.6"/></svg>`;
}
export const nomNuage = (k) => NUAGES[k][0];
