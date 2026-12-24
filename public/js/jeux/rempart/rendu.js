/* L'affichage du terrain, sur un canvas. Le décor est peint une fois dans une image ; à chaque image de l'écran on ne pose que des petites images déjà prêtes.
   Le même terrain se montre couché (ordinateur), debout (téléphone) ou, pour le fort, tourné et agrandi sur son propre côté : seule la fonction de passage change. */
import { CARTES, COTES, ELITES, ENNEMIS, TOURS } from './donnees.js';
import { image } from './dessins.js';
import { plan } from './moteur.js';

const SOL = ['#6b0f22', '#7a1328'], HERBE = ['#2a0a14', '#300d18'], BORD = '#16050b', JOUEURS = ['#ffffff', '#ff8b9a', '#b9bccb', '#cf1a34', '#ffd6db', '#8e92a3', '#94606d', '#64101f'];
export const couleur = (i) => JOUEURS[i % JOUEURS.length];
const encre = (i) => [3, 6, 7].includes(i % 8) ? '#ffffff' : '#0a0507';
const TOURNE = { droit: [1, 0, 0, 1], debout: [0, 1, 1, 0], 0: [1, 0, 0, 1], 1: [0, 1, -1, 0], 2: [-1, 0, 0, -1], 3: [0, -1, 1, 0] };   // [X par x, X par y, Y par x, Y par y]

export function rendu(canvas) {
  const x = canvas.getContext('2d', { alpha: false }); let decor = null, cle = '', s = 40, M = TOURNE.droit, ox = 0, oy = 0, dpr = 1, W = 0, H = 0, effets = [], secousse = 0, force = 7, avantImage = 0, pasImage = 0; const suivis = new Map(), reculs = new Map(), chiffres = []; let morts = [];
  const r = {
    /* règle la vue : terrain k, place disponible (l sur h, en px d'écran), sens, côté du fort à agrandir (ou null) */
    cadre(k, l, h, sens, cote) {
      dpr = Math.min(2, devicePixelRatio || 1); const n = [k, l | 0, h | 0, sens, cote, dpr].join(); if (n === cle) return; cle = n; const c = CARTES[k], zoom = c.fort && cote !== null;
      M = TOURNE[zoom ? cote : sens]; const cw = zoom ? 13 : M[0] ? c.w : c.h, ch = zoom ? 9 : M[0] ? c.h : c.w;
      s = Math.floor(Math.min(l / cw, h / (ch + (zoom ? 0 : .5))) * dpr) / dpr; W = zoom ? Math.min(l, s * 19) : cw * s; H = zoom ? Math.min(h, s * 11) : (ch + .5) * s;   // une demi-case de marge en haut, pour les tours du bord
      if (zoom) { const loin = cote % 2 ? 9 : 7; ox = W / 2 - s * (M[0] * 9 + M[1] * 7); oy = s * (loin + .5) - s * (M[2] * 9 + M[3] * 7); if (H > ch * s) oy += 0; }
      else { const a = (M[0] * (c.w - 1) + M[1] * (c.h - 1)), b = (M[2] * (c.w - 1) + M[3] * (c.h - 1)); ox = s / 2 - Math.min(0, a) * s; oy = s - Math.min(0, b) * s; }
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; decor = peinsDecor(k);
    },
    /* écran vers case, et l'inverse */
    vers(px, py) { const a = (px - ox) / s, b = (py - oy) / s; return [M[0] * a + M[2] * b, M[1] * a + M[3] * b]; },
    ecran(a, b) { return [ox + s * (M[0] * a + M[1] * b), oy + s * (M[2] * a + M[3] * b)]; },
    /* l'ennemi sous le curseur, d'après sa place à l'écran */
    sous(px, py) { let q = null, n = .5 * s; for (const [i, v] of suivis) { if (!v.X) continue; const b = ENNEMIS[v.e.k], d = Math.hypot(v.X - px, v.Y - s * (b.boss ? .6 : .28) - py) - (b.boss ? s * .4 : 0); if (d < n) { n = d; q = i; } } return q; },
    ou(i) { const q = suivis.get(i); return q?.X ? [q.X, q.Y - s * .3] : null; },
    taille: () => s, oublie() { cle = ''; },
    /* après chaque pas du moteur : l = ce qui vient de se passer, T = le terrain. Le moteur enlève la vie d'un coup ; ici on attend que la balle arrive pour le montrer. */
    effet(l, t, T) {
      const coups = [];
      for (const f of l) {
        const [k, a, b, c, d, z] = f; if (k === 'mort') continue; let quand = t, duree = DUREE[k]; if (!duree) continue;
        if (k === 'tir' || k === 'balle') { const n = Math.hypot(c - a, d - b) || 1; duree = Math.min(110, 30 + n * 22); coups.push({ k, x: c, y: d, r: .3, t: t + duree, dx: (c - a) / n, dy: (d - b) / n }); recule(a, b, (c - a) / n, (d - b) / n, t); }
        else if (k === 'rayon') { const n = Math.hypot(c - a, d - b) || 1; coups.push({ k, a, b, ux: (c - a) / n, uy: (d - b) / n, n, t }); recule(a, b, (c - a) / n, (d - b) / n, t); }
        else if (k === 'eclair') { for (let i = 3; i < f.length; i += 2) { const n = Math.hypot(f[i] - f[i - 2], f[i + 1] - f[i - 1]) || 1; coups.push({ k, x: f[i], y: f[i + 1], r: .3, t: t + i * 6, dx: (f[i] - f[i - 2]) / n, dy: (f[i + 1] - f[i - 1]) / n }); } recule(a, b, 0, 0, t); }
        else if (k === 'colis') { coups.push({ k, x: c, y: d, r: z + .05, t: t + VOL, zone: 1 }); recule(a, b, 0, -1, t); } else if (k === 'boum') { quand = t + 90; coups.push({ k, x: a, y: b, r: c + .05, t: quand, zone: 1 }); }
        else if (k === 'onde') { coups.push({ k, x: a, y: b, r: c + .05, t, zone: 1, onde: 200 }); recule(a, b, 0, 0, t); } else if (k === 'ban') coups.push({ k, x: c, y: d, r: .3, t: t + 80, dx: 0, dy: 0 }); else if (k === 'beku') coups.push({ k, x: a, y: b, r: c + .05, t: t + 275, zone: 1 });
        if (k === 'touche') { secousse = t; force = 7; } if (effets.length < 200) effets.push({ f, t: quand, d: duree, but: k === 'tir' || k === 'balle' ? cible(T, l, c, d) : null });
      }
      const la = new Set(); for (const e of T.ennemis) { la.add(e.i); let q = suivis.get(e.i); if (!q) { suivis.set(e.i, { e, pv: e.pv, montre: e.pv, traine: e.pv, attend: 0, choc: -1e4, dx: 0, dy: 0, fort: 0, cumul: 0, dit: 0, X: 0, Y: 0 }); continue; } q.e = e; if (e.pv < q.pv - .01) { const c = source(coups, e), d = q.pv - e.pv; q.cumul += d; if (c && !q.attend) { q.attend = c.t; q.dx = c.dx; q.dy = c.dy; q.fort = Math.min(1, d / e.pm * 2.2); q.par = c.k; } else if (!c) q.montre = e.pv; } else if (e.pv > q.pv) q.montre = q.traine = e.pv; q.pv = e.pv; }
      for (const [i, q] of suivis) if (!la.has(i)) { suivis.delete(i); const e = q.e; if (l.some((f) => f[0] === 'mort' && f[3] === e.k && f[1] === e.x && f[2] === e.y)) { const c = source(coups, e) || { t, dx: 0, dy: 0 }; q.t = c.t; q.dx = c.dx; q.dy = c.dy; q.cumul += Math.max(0, q.pv); if (morts.length < 60) morts.push(q); } }
    },
    vide() { effets = []; morts = []; chiffres.length = 0; suivis.clear(); reculs.clear(); },
    image: peinsTout,
  };
  const recule = (a, b, dx, dy, t) => reculs.set(a + ',' + b, { t, dx, dy });
  const cible = (T, l, a, b) => { for (const e of T.ennemis) if (e.x === a && e.y === b) return e.i; return null; };
  /* d'où vient le coup reçu par e : son instant et sa direction */
  function source(coups, e) {
    for (const c of coups) if (!c.zone && c.k !== 'rayon' && Math.abs(c.x - e.x) < c.r && Math.abs(c.y - e.y) < c.r) return c;
    for (const c of coups) { if (c.k === 'rayon') { const x = e.x - c.a, y = e.y - c.b, d = x * c.ux + y * c.uy; if (d > 0 && d < c.n + .3 && Math.abs(x * c.uy - y * c.ux) < .8) return { k: c.k, t: c.t, dx: c.ux, dy: c.uy }; } else if (c.zone) { const x = e.x - c.x, y = e.y - c.y, d = Math.hypot(x, y); if (d <= c.r) return { k: c.k, t: c.t + (c.onde || 0) * d / c.r, dx: x / (d || 1), dy: y / (d || 1) }; } }
    return null;
  }
  const sens = (dx, dy) => [M[0] * dx + M[1] * dy, M[2] * dx + M[3] * dy];   // une direction du terrain, sur l'écran
  function peinsDecor(k) {
    const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height; const g = c.getContext('2d'), P = plan(k); g.scale(dpr, dpr); g.fillStyle = CARTES[k].fort ? '#220810' : HERBE[0]; g.fillRect(0, 0, W, H);
    const est = (a, b) => { const q = a + ',' + b; return P.route.has(q) ? 1 : P.hors.has(q) ? 2 : P.permis.has(q) ? 3 : 0; }, bas = [M[2], M[3]], haut = s * .16, carre = (a, b, dy, h, f) => { const [X, Y] = r.ecran(a, b); g.fillStyle = f; g.fillRect(Math.floor(X - s / 2), Math.floor(Y - s / 2 + dy), Math.ceil(s) + (Number.isInteger(s) ? 0 : 1), Math.ceil(h)); };
    for (const q of P.route) { const [a, b] = q.split(',').map(Number); carre(a, b, 0, s, SOL[(a + b) % 2]); }
    P.chemins.forEach((ch) => ch.seg.forEach((v) => { for (let i = 1; i < v.l; i += 2) { const [X, Y] = r.ecran(v.a + v.dx * i, v.b + v.dy * i), dx = M[0] * v.dx + M[1] * v.dy, dy = M[2] * v.dx + M[3] * v.dy; g.save(); g.translate(X, Y); g.transform(dx, dy, -dy, dx, 0, 0); g.strokeStyle = '#b01e3a'; g.lineWidth = s * .05; g.beginPath(); g.moveTo(-s * .05, -s * .1); g.lineTo(s * .05, 0); g.lineTo(-s * .05, s * .1); g.stroke(); g.restore(); } }));
    /* les cases où l'on construit, en relief : la face avant se voit au-dessus d'un chemin */
    const l = P.libres.map(([a, b]) => ({ a, b, y: r.ecran(a, b)[1] })).sort((p, q) => p.y - q.y);
    for (const { a, b } of l) { const dessus = est(a - bas[0], b - bas[1]); carre(a, b, dessus === 3 || !dessus ? -haut : 0, s, HERBE[(a + b) % 2]); if (est(a + bas[0], b + bas[1]) !== 3) carre(a, b, s - haut, haut, BORD); }
    if (CARTES[k].fort) {
      const mur = (d, f, o) => { g.fillStyle = f; g.beginPath(); [[-o, -d], [o, -d], [d, -o], [d, o], [o, d], [-o, d], [-d, o], [-d, -o]].forEach(([p, q], i) => { const [X, Y] = r.ecran(9 + p, 7 + q); i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.fill(); };
      g.save(); g.translate(0, s * .28); mur(2.5, '#8e92a3', 1.3); g.restore(); mur(2.5, '#d9dbe4', 1.3); mur(1.85, '#2b2e3b', .9); mur(1.7, '#3a1822', .8);
    }
    return c;
  }
  /* la même, étirée en largeur (u) et en hauteur (v), pieds au sol */
  const etire = (k, X, Y, e, u, v, eclat) => { const i = image(k, e * dpr, eclat); x.drawImage(i.c, X * dpr - i.dx * u, Y * dpr - i.dy * v, i.c.width * u, i.c.height * v); };
  const pose = (k, X, Y, e) => { const i = image(k, e * dpr); x.drawImage(i.c, Math.round(X * dpr) - i.dx, Math.round(Y * dpr) - i.dy); };
  /* m : la partie, T : le terrain montré, f : où l'on en est entre deux pas (0 à 1), o : { moi, choisie, fantome, vise, temps } */
  function peinsTout(m, T, f, o) {
    const e = s / 84, t = o.temps; pasImage = Math.min(100, Math.max(0, t - avantImage)); avantImage = t; x.setTransform(1, 0, 0, 1, 0, 0); if (secousse && t - secousse < 220 && !o.calme) x.translate(Math.round((Math.random() - .5) * force * dpr), Math.round((Math.random() - .5) * force * dpr));
    x.drawImage(decor, 0, 0); const pixels = () => x.scale(dpr, dpr), l = [];
    if (o.fantome || o.choisie) { x.save(); pixels(); const q = o.choisie || o.fantome, [X, Y] = r.ecran(q.x, q.y); x.fillStyle = q.non ? '#0a050799' : '#ffffff1c'; x.strokeStyle = q.non ? '#ff8b9a' : '#ffffffaa'; x.lineWidth = 2; if (q.portee) { x.beginPath(); x.arc(X, Y, q.portee * s, 0, 7); x.fill(); x.stroke(); } x.strokeRect(X - s / 2 + 1, Y - s / 2 + 1, s - 2, s - 2); x.restore(); }
    for (const v of T.tours) { const [X, Y] = r.ecran(v.x, v.y); l.push([Y + s * .22, v, X, 1]); }
    for (const v of T.ennemis) { const [X, Y] = r.ecran(v.px + (v.x - v.px) * f, v.py + (v.y - v.py) * f); if (X > -s && Y > -s && X < W + s && Y < H + s) l.push([Y + s * .26, v, X, 0]); }
    if (o.fantome?.k && !o.fantome.non) { const [X, Y] = r.ecran(o.fantome.x, o.fantome.y); l.push([Y + s * .22, o.fantome, X, 2]); }
    const P = plan(T.k), S = P.fin ? r.ecran(...P.fin) : r.ecran(9, 7); l.push([S[1] + s * .4, null, S[0], 3]); l.sort((a, b) => a[0] - b[0]);
    for (const [Y, v, X, q] of l) {
      if (q === 3) { pose('serveur', X, Y, e); continue; }
      if (q === 2) { x.globalAlpha = .6; pose(v.k, X, Y, e); x.globalAlpha = 1; continue; }
      if (q === 1) tour(m, v, X, Y, e, o, t); else ennemi(m, v, X, Y, e, t, o.calme);
    }
    if (morts.length) morts = morts.filter((q) => mort(q, e, t, o.calme));
    x.save(); pixels(); x.lineCap = 'round'; effets = effets.filter((z) => t - z.t < z.d); for (const z of effets) if (t >= z.t) EFFETS[z.f[0]](z.f, (t - z.t) / z.d, z, t); compte(t); x.restore();
    if (m.brume) { x.fillStyle = '#d9dbe420'; x.fillRect(0, 0, canvas.width, canvas.height); }
  }
  function tour(m, v, X, Y, e, o, t) {
    const dort = v.bloc > m.n; if (dort) x.globalAlpha = .45;
    const q = reculs.get(v.x + ',' + v.y), a = q ? (t - q.t) / 150 : 1; let R = 0, D = [0, 0]; if (a >= 1) { if (q) reculs.delete(v.x + ',' + v.y); } else if (!o.calme) { R = (1 - a) * (1 - a); D = sens(q.dx, q.dy); }
    if (v.k === 'canon') { pose('canon', X, Y + s * .12, e * .9); const a = m.joueurs[v.j], w = v.j === o.moi && o.vise || a.vise; if (w?.[2]) { const [U, V] = r.ecran(w[0], w[1]), dx = U - X, dy = V - (Y - s * .1), n = Math.hypot(dx, dy) || 1; x.save(); x.scale(dpr, dpr); x.strokeStyle = '#0a0507'; x.lineWidth = s * .17; x.beginPath(); x.moveTo(X, Y - s * .1); x.lineTo(X + dx / n * s * (.55 - R * .2), Y - s * .1 + dy / n * s * (.55 - R * .2)); x.stroke(); x.strokeStyle = '#ff2140'; x.lineWidth = s * .06; x.stroke(); x.restore(); } }
    else if (R) etire(v.k, X - D[0] * R * s * .1, Y - D[1] * R * s * .1, e * (.94 + v.n * .03), 1 + R * .1, 1 - R * .1); else pose(v.k, X, Y, e * (.94 + v.n * .03));
    x.globalAlpha = 1; x.save(); x.scale(dpr, dpr);
    for (let i = 0; i < v.n; i++) { x.fillStyle = v.n === 4 ? '#ff2140' : '#ffffff'; const g = s * .1; x.fillRect(X - v.n * g * .75 + i * g * 1.5, Y - g * .9, g, g); }   // un petit carré par niveau, rouges au niveau 4
    if (m.terrains.length === 1 && m.joueurs.length > 1) { const g = s * .13, U = X + s * .33, V = Y - s * .02; x.fillStyle = couleur(v.j); x.beginPath(); x.moveTo(U - g * .5, V - g); x.lineTo(U + g, V - g); x.lineTo(U + g, V + g * .5); x.lineTo(U + g * .5, V + g); x.lineTo(U - g, V + g); x.lineTo(U - g, V - g * .5); x.fill(); x.fillStyle = encre(v.j); x.font = `700 ${g * 1.35}px Saira,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText((m.joueurs[v.j].nom[0] || '?').toUpperCase(), U, V + g * .08); }
    if (dort && v.k !== 'canon') { x.strokeStyle = '#ffd6db'; x.lineWidth = 2; const V = Y - s * .8; x.beginPath(); x.moveTo(X + 3, V - 8); x.lineTo(X - 3, V); x.lineTo(X + 3, V); x.lineTo(X - 3, V + 8); x.stroke(); }
    x.restore();
  }
  function ennemi(m, v, X, Y, e, t, calme) {
    const b = ENNEMIS[v.k], q = suivis.get(v.i), g = e * (b.boss ? 1.05 : 1), saut = v.fige > m.n || calme ? 0 : Math.abs(Math.sin(t / 130 + v.i)) * s * .04; let pv = v.pv, traine = v.pv, a = 1;
    if (q) {
      if (q.attend && t >= q.attend) { q.attend = 0; q.choc = t; eclats(q, X, Y, t); q.montre = v.pv; if (q.cumul >= 1 && t - q.dit > 420) { chiffre(q.cumul, v.k, v.pm, X, Y, t); q.cumul = 0; q.dit = t; } }
      q.traine = q.traine > q.montre ? Math.max(q.montre, q.montre + (q.traine - q.montre) * Math.exp(-pasImage / 230) - v.pm * pasImage / 8000) : q.montre; pv = q.montre; traine = q.traine; q.X = X; q.Y = Y; a = (t - q.choc) / 170;
    }
    if (!v.vu) x.globalAlpha = .45;
    if (a < 1 && !calme) {   // touché : il recule, s'écrase un peu et blanchit
      const R = (1 - a) * (1 - a), D = sens(q.dx, q.dy), l = b.gros ? .5 : 1, U = X + D[0] * R * s * .13 * l, V = Y - saut + D[1] * R * s * .13 * l, u = 1 + R * .16 * l, w = 1 - R * .14 * l; etire(v.k, U, V, g, u, w); x.globalAlpha = R * (.45 + .5 * q.fort) * (v.vu ? 1 : .5); etire(v.k, U, V, g, u, w, 1);
    } else pose(v.k, X, Y - saut, g);
    x.globalAlpha = 1;
    const plein = traine >= v.pm, fait = v.el || v.b > 0 || v.lf > m.n || v.fige > m.n || v.feu > m.n; if (plein && !fait) return;
    x.save(); x.scale(dpr, dpr); const h = (b.boss ? 1.4 : v.k === 'troll' || v.k === 'cheval' || v.k === 'maj' || v.k === 'pirate' ? .84 : v.k === 'mini' ? .5 : .68) * s, l = s * (b.boss ? .9 : .52), H2 = Math.max(4, s * .09);
    if (!plein) { const G = X - l / 2, B = Y - h; x.fillStyle = '#0a0507'; x.fillRect(G - 1, B - 1, l + 2, H2 + 2); x.fillStyle = '#ff2140'; x.fillRect(G, B, l * Math.max(0, traine / v.pm), H2); x.fillStyle = '#fff'; x.fillRect(G, B, l * Math.max(0, pv / v.pm), H2); }   // blanc : ce qui reste ; rouge : ce qui vient de partir
    if (v.el) { x.fillStyle = '#ffd6db'; x.font = `900 ${Math.max(10, s * .2)}px Saira,sans-serif`; x.textAlign = 'center'; x.fillText(ELITES[v.el].nom, X, Y - h - 4); }
    if (v.b > 0) { x.strokeStyle = '#ffffffcc'; x.lineWidth = 2; x.beginPath(); x.arc(X, Y - s * .28, s * .42, -1.57, -1.57 + 6.28 * v.b / b.bouclier); x.stroke(); }
    if (v.fige > m.n || v.lf > m.n) { x.fillStyle = v.fige > m.n ? '#fff' : '#d9dbe4aa'; x.fillRect(X - s * .2, Y + 1, s * .4, 3); }
    if (v.feu > m.n) for (let i = 0; i < 4; i++) { const z = calme ? .3 : (t / 420 + i * .27 + v.i * .13) % 1, c = s * .11 * (1 - z); x.fillStyle = i % 2 ? '#ff2140' : '#ffd6db'; x.fillRect(X + (i - 1.5) * s * .12 - c / 2, Y - s * .1 - z * s * .5, c, c); }
    x.restore();
  }
  /* il ne disparaît qu'à l'arrivée de la balle : projeté, il blanchit et éclate */
  function mort(q, e, t, calme) {
    const b = ENNEMIS[q.e.k], [X, Y] = q.X ? [q.X, q.Y] : r.ecran(q.e.x, q.e.y), g = e * (b.boss ? 1.05 : 1); if (t < q.t) { pose(q.e.k, X, Y, g); return true; }
    if (!q.fini) { q.fini = 1; const [a, c] = r.vers(X, Y); effets.push({ f: ['mort', a, c, q.e.k, q.dx, q.dy, b.boss ? 2.4 : b.gros ? 1.6 : b.petit ? .7 : 1], t, d: b.boss ? 700 : 420 }); if (b.boss) { secousse = t; force = 9; } if (q.cumul >= 1) chiffre(q.cumul, q.e.k, q.e.pm, X, Y, t); }
    const a = (t - q.t) / (b.boss ? 420 : 190); if (a >= 1 || calme) return false; const D = sens(q.dx, q.dy), U = X + D[0] * a * s * .3, V = Y + D[1] * a * s * .3 - Math.sin(a * 3.14) * s * .12; x.globalAlpha = 1 - a * a; etire(q.e.k, U, V, g, 1 + a * .25, 1 - a * .45); x.globalAlpha = (1 - a) * .95; etire(q.e.k, U, V, g, 1 + a * .25, 1 - a * .45, 1); x.globalAlpha = 1; return true;
  }
  const eclats = (q, X, Y, t) => { if (effets.length < 160 && q.par !== 'onde') effets.push({ f: ['eclat', X, Y - s * .28, ...sens(q.dx, q.dy), q.fort], t, d: 170 }); };
  /* les chiffres des dégâts, additionnés pour rester lisibles, seize à la fois au plus */
function chiffre(v, k, pm, X, Y, t) {
    if (chiffres.length >= 16) return; let h = Y - s * (ENNEMIS[k].boss ? 1.5 : ENNEMIS[k].gros ? .98 : .8); for (let i = 0; i < 4 && chiffres.some((c) => t - c.t < 350 && Math.abs(c.X - X) < s * .55 && Math.abs(c.Y - h) < s * .24); i++) h -= s * .26;   // au-dessus d'un autre plutôt que dessus
    chiffres.push({ n: String(Math.round(v)), X, Y: h, t, g: v > pm * .4 });
  }
  function compte(t) {
    if (!chiffres.length) return; x.textAlign = 'center'; x.lineJoin = 'round'; x.strokeStyle = '#0a0507'; x.lineWidth = Math.max(3, s * .07);
    for (const g of [false, true]) { let pret = 0; for (const c of chiffres) if (c.g === g) { const a = (t - c.t) / 620; if (a >= 1) continue; if (!pret) { pret = 1; x.font = `800 ${Math.max(g ? 15 : 12, s * (g ? .32 : .23))}px Saira,sans-serif`; x.fillStyle = g ? '#fff' : '#ffd6db'; } x.globalAlpha = a < .6 ? 1 : (1 - a) / .4; const Y = c.Y - s * .3 * (1 - (1 - a) * (1 - a)); x.strokeText(c.n, c.X, Y); x.fillText(c.n, c.X, Y); } }
    x.globalAlpha = 1; for (let i = chiffres.length - 1; i >= 0; i--) if (t - chiffres[i].t >= 620) chiffres.splice(i, 1);
  }
  /* ---- les effets : [nom, …] envoyés par le moteur, a va de 0 à 1 */
  const trait = (c, l, ...p) => { x.strokeStyle = c; x.lineWidth = l; x.beginPath(); for (let i = 0; i < p.length; i += 2) { const [X, Y] = r.ecran(p[i], p[i + 1]); i ? x.lineTo(X, Y) : x.moveTo(X, Y - (i ? 0 : s * .4)); } x.stroke(); }, rond = (a, b, R, c, l, plein) => { const [X, Y] = r.ecran(a, b); x.beginPath(); x.arc(X, Y, Math.max(0, R * s), 0, 7); if (plein) { x.fillStyle = plein; x.fill(); } if (c) { x.strokeStyle = c; x.lineWidth = l; x.stroke(); } }, mot = (a, b, t, c, v) => { const [X, Y] = r.ecran(a, b); x.fillStyle = c; x.font = `700 ${Math.max(13, s * .26)}px Saira,sans-serif`; x.textAlign = 'center'; x.fillText(t, X, Y - s * .5 - v * s * .5); };
  const EFFETS = {
    tir: (f, a, z) => balle(f, a, z, .05, '#fff', .55), balle: (f, a, z) => balle(f, a, z, .085, '#ffd6db', .7),
    eclat: (f, a) => { const [, X, Y, dx, dy, v] = f, n = 4 + Math.round(v * 3), l = s * (.16 + v * .16); x.globalAlpha = 1 - a; if (a < .4) { x.fillStyle = '#fff'; x.beginPath(); x.arc(X, Y, s * (.07 + v * .07) * (1 - a), 0, 7); x.fill(); } x.strokeStyle = '#ffd6db'; x.lineWidth = Math.max(1.5, s * .035); x.beginPath(); for (let i = 0; i < n; i++) { const g = (i / (n - 1) - .5) * 2.6, c = Math.cos(g), q = Math.sin(g), u = -(dx * c - dy * q) || (dx || dy ? 0 : Math.cos(i * 6.28 / n)), w = -(dx * q + dy * c) || (dx || dy ? 0 : Math.sin(i * 6.28 / n)), p = l * (.35 + a), k = l * (.75 + a * 1.1); x.moveTo(X + u * p, Y + w * p); x.lineTo(X + u * k, Y + w * k); } x.stroke(); x.globalAlpha = 1; },
    rayon: (f, a) => { const l = a < .15 ? a / .15 : 1 - (a - .15) / .85; x.globalAlpha = .35 * l; trait('#ff2140', s * .42 * l, ...f.slice(1, 5)); x.globalAlpha = l; trait('#ff2140', s * .18 * l, ...f.slice(1, 5)); trait('#fff', s * .08 * l, ...f.slice(1, 5)); x.globalAlpha = 1; },
    eclair: (f, a, z, t) => { x.globalAlpha = 1 - a * a; const p = f.slice(1), q = [p[0], p[1]], h = (i) => (((Math.floor(t / 45) * 7919 + i * 104729 + f.length) % 97) / 97 - .5) * .55; for (let i = 2; i < p.length; i += 2) for (const k of [1 / 3, 2 / 3, 1]) q.push(p[i - 2] + (p[i] - p[i - 2]) * k + (k < 1 ? h(i + k * 9 | 0) : 0), p[i - 1] + (p[i + 1] - p[i - 1]) * k + (k < 1 ? h(i * 3 + k * 9 | 0) : 0)); trait('#ff2140', s * .12, ...q); trait('#fff', s * .045, ...q); x.globalAlpha = 1; },
    onde: (f, a) => { x.globalAlpha = .75 * (1 - a); rond(f[1], f[2], f[3] * Math.min(1, .15 + a * 1.2), '#fff', s * .07 * (1.2 - a)); if (a > .18) rond(f[1], f[2], f[3] * (a - .18), '#ff8b9a', s * .04); x.globalAlpha = 1; }, vent: (f, a) => { x.globalAlpha = .3 * (1 - a); rond(f[1], f[2], f[3] * (.5 + .5 * a), '#d9dbe4', s * .04); x.globalAlpha = 1; },
    colis: (f, a) => { if (a < VOL / 620) { const q = a / (VOL / 620), [X, Y] = r.ecran(f[1] + (f[3] - f[1]) * q, f[2] + (f[4] - f[2]) * q); x.fillStyle = '#b98a5e'; x.fillRect(X - s * .12, Y - s * .12 - Math.sin(q * 3.14) * s * .9, s * .24, s * .24); } else boum(f[3], f[4], f[5], (a - VOL / 620) / (1 - VOL / 620)); }, boum: (f, a) => boum(f[1], f[2], f[3], a),
    mort: (f, a) => { const [X, Y] = r.ecran(f[1], f[2]), [dx, dy] = sens(f[4], f[5]), v = f[6], n = v > 2 ? 16 : v > 1 ? 11 : 8; if (a < .5) { x.globalAlpha = 1 - a * 2; x.strokeStyle = '#fff'; x.lineWidth = s * .06 * (1 - a); x.beginPath(); x.arc(X, Y - s * .25, s * v * (.15 + a * .8), 0, 7); x.stroke(); x.globalAlpha = 1; } for (let i = 0; i < n; i++) { const g = s * (.09 + i % 3 * .03) * v ** .5 * (1 - a), c = i * 6.28 / n + v, d = s * v * (.25 + i % 4 * .09) * (1 - (1 - a) * (1 - a)); x.fillStyle = i % 3 ? i % 3 > 1 ? '#0a0507' : '#ff2140' : '#ece7ea'; x.fillRect(X + (Math.cos(c) + dx * .9) * d - g / 2, Y - s * .25 + (Math.sin(c) * .8 + dy * .9) * d - g / 2 + a * a * s * .35, g, g); } },
    ban: (f, a) => { x.globalAlpha = 1 - a; trait('#ff2140', s * .08, ...f.slice(1, 5)); rond(f[3], f[4], .3 + a * .3, '#fff', s * .05); x.globalAlpha = 1; }, pirate: (f, a) => { x.globalAlpha = 1 - a; trait('#ff2140', s * .06, ...f.slice(1, 5)); x.globalAlpha = 1; },
    pose: (f, a) => rond(f[1], f[2], .3 + a * .4, `rgba(255,255,255,${1 - a})`, 3), hausse: (f, a) => { rond(f[1], f[2], .3 + a * .6, `rgba(255,33,64,${1 - a})`, 4); }, vend: (f, a) => rond(f[1], f[2], .6 - a * .4, `rgba(255,255,255,${1 - a})`, 3), paie: (f, a) => mot(f[1], f[2], '+' + f[3], '#ffd6db', a),
    touche: (f, a) => { rond(f[1], f[2], .4 + a, `rgba(255,33,64,${1 - a})`, 6); mot(f[1], f[2], '-' + f[3], '#fff', a); }, sonne: (f, a) => { x.globalAlpha = 1 - a; rond(f[1], f[2], f[3] * a, '#ff2140', s * .1); x.globalAlpha = 1; }, soigne: (f, a) => { x.globalAlpha = .5 * (1 - a); rond(f[1], f[2], f[3] * a, '#ece7ea', 3); x.globalAlpha = 1; },
    bloque: (f, a) => mot(f[1], f[2], 'Bloqué', '#ece7ea', a), releve: (f, a) => mot(f[1], f[2], 'Même pas mal', '#ffd6db', a), saut: (f, a) => { x.globalAlpha = .4 * (1 - a); rond(f[1], f[2], .3, '#0a0507', 3); x.globalAlpha = 1; },
    beku: (f, a) => { const [X, Y] = r.ecran(f[1], f[2]); if (a < .25) { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); pose('beku', X, Y - (1 - a / .25) * s * 5, s / 84 * 1.3); x.restore(); } else { x.globalAlpha = 1 - (a - .25) / .75; rond(f[1], f[2], f[3] * Math.min(1, (a - .25) * 4), '#fff', s * .12, '#ff214055'); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); pose('beku', X, Y, s / 84 * 1.3); x.restore(); x.globalAlpha = 1; } },
    panne: (f, a) => { x.globalAlpha = 1 - a; rond(f[1], f[2], f[3], '#ffd6db', 4, '#0a050788'); x.globalAlpha = 1; }, soin: (f, a) => mot(f[1], f[2], 'Réparé', '#fff', a),
  };
const boum = (a, b, R, q) => { const [X, Y] = r.ecran(a, b), g = 1 - (1 - q) * (1 - q); if (q < .3) rond(a, b, R * (.35 + q), null, 0, '#fff'); x.globalAlpha = 1 - q; rond(a, b, R * (.4 + .6 * g), '#ffd6db', s * .09 * (1 - q), '#ff214055'); for (let i = 0; i < 9; i++) { const c = i * .698 + R, d = R * s * (.5 + i % 3 * .22) * g, l = s * .13 * (1 - q); x.fillStyle = i % 2 ? '#ff2140' : '#ffd6db'; x.fillRect(X + Math.cos(c) * d - l / 2, Y + Math.sin(c) * d - l / 2 - Math.sin(q * 3.14) * s * .3, l, l); } x.globalAlpha = 1; };
  /* une vraie balle : éclair au départ, traînée, et elle suit l'ennemi visé */
  function balle(f, a, z, l, c, long) {
    const [U, V] = r.ecran(f[1], f[2]), q = z.but !== null && suivis.get(z.but), fin = q?.X ? [q.X, q.Y] : r.ecran(f[3], f[4]), A = V - s * .4, B = fin[1] - s * .25, dx = fin[0] - U, dy = B - A, n = Math.hypot(dx, dy) || 1, b = Math.max(0, a - long * s / n * .9);
    if (a < .45) { x.fillStyle = '#fff'; x.globalAlpha = 1 - a * 2; x.beginPath(); x.arc(U + dx / n * s * .24, A + dy / n * s * .24, s * .13 * (1 - a), 0, 7); x.fill(); }
    x.globalAlpha = .4; x.strokeStyle = '#ff2140'; x.lineWidth = s * l * 2.2; x.beginPath(); x.moveTo(U + dx * b, A + dy * b); x.lineTo(U + dx * a, A + dy * a); x.stroke(); x.globalAlpha = 1; x.strokeStyle = c; x.lineWidth = s * l * 1.4; const k = (a + b) / 2; x.beginPath(); x.moveTo(U + dx * k, A + dy * k); x.lineTo(U + dx * a, A + dy * a); x.stroke();
  }
  return r;
}
const DIR = [[-1, -.6], [1, -.6], [-.5, .7], [.6, .6], [0, -1]], VOL = 220, DUREE = { tir: 110, balle: 90, rayon: 220, eclair: 150, onde: 300, vent: 350, colis: 620, boum: 260, mort: 320, ban: 350, pirate: 400, pose: 250, hausse: 400, vend: 250, paie: 900, touche: 700, sonne: 700, soigne: 500, bloque: 450, releve: 900, saut: 200, beku: 1100, panne: 1200, soin: 800 };

/* le petit plan d'un terrain, pour surveiller les autres joueurs */
export function miniature(c, T) {
  const P = plan(T.k), s = 10, w = P.w * s, h = P.h * s; if (c.width !== w) { c.width = w; c.height = h; } const x = c.getContext('2d'); x.fillStyle = HERBE[0]; x.fillRect(0, 0, w, h); x.fillStyle = SOL[1]; for (const q of P.route) { const [a, b] = q.split(','); x.fillRect(a * s, b * s, s, s); }
  x.fillStyle = '#d9dbe4'; for (const t of T.tours) x.fillRect(t.x * s + 2, t.y * s + 2, s - 4, s - 4); if (P.fin) { x.fillStyle = '#fff'; x.fillRect(P.fin[0] * s, P.fin[1] * s - 4, s, s + 4); }
  for (const v of T.ennemis) { const g = ENNEMIS[v.k].gros ? 8 : 5; x.fillStyle = '#ff2140'; x.fillRect((v.x + .5) * s - g / 2, (v.y + .5) * s - g / 2, g, g); }
}
/* le radar du fort : où sont les ennemis, quel est mon côté */
export function radar(c, m, cote) {
  const T = m.terrains[0]; if (c.width !== 114) { c.width = 114; c.height = 90; } const x = c.getContext('2d'); x.fillStyle = '#0a0507'; x.fillRect(0, 0, 114, 90); x.fillStyle = '#3a1822'; const q = COTES[cote], a = [q.x * 6 + 3, q.y * 6 + 3]; x.beginPath(); x.moveTo(57, 45); x.lineTo(...(cote % 2 ? [a[0] > 57 ? 114 : 0, 0] : [0, a[1] > 45 ? 90 : 0])); x.lineTo(...(cote % 2 ? [a[0] > 57 ? 114 : 0, 90] : [114, a[1] > 45 ? 90 : 0])); x.fill();
  x.fillStyle = '#d9dbe4'; x.fillRect(43, 31, 28, 28); for (const t of T.tours) x.fillRect(t.x * 6 + 1, t.y * 6 + 1, 4, 4); x.fillStyle = '#ff2140'; for (const v of T.ennemis) { const g = ENNEMIS[v.k].gros ? 6 : 4; x.fillRect(v.x * 6 + 3 - g / 2, v.y * 6 + 3 - g / 2, g, g); }
}
export const nomTour = (t) => t.b >= 0 ? TOURS[t.k].branches[t.b].nom : TOURS[t.k].nom;
