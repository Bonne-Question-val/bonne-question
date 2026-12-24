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
  const x = canvas.getContext('2d', { alpha: false }); let decor = null, cle = '', s = 40, M = TOURNE.droit, ox = 0, oy = 0, dpr = 1, W = 0, H = 0, effets = [], secousse = 0;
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
    taille: () => s, oublie() { cle = ''; },
    effet(l, t) { for (const f of l) { const d = DUREE[f[0]]; if (d && effets.length < 160) effets.push({ f, t, d }); if (f[0] === 'touche') secousse = t; } },
    vide() { effets = []; },
    image: peinsTout,
  };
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
  const pose = (k, X, Y, e) => { const i = image(k, e * dpr); x.drawImage(i.c, Math.round(X * dpr) - i.dx, Math.round(Y * dpr) - i.dy); };
  /* m : la partie, T : le terrain montré, f : où l'on en est entre deux pas (0 à 1), o : { moi, choisie, fantome, vise, temps } */
  function peinsTout(m, T, f, o) {
    const e = s / 84, t = o.temps; x.setTransform(1, 0, 0, 1, 0, 0); if (secousse && t - secousse < 220 && !o.calme) x.translate(Math.round((Math.random() - .5) * 7 * dpr), Math.round((Math.random() - .5) * 7 * dpr));
    x.drawImage(decor, 0, 0); const pixels = () => x.scale(dpr, dpr), l = [];
    if (o.fantome || o.choisie) { x.save(); pixels(); const q = o.choisie || o.fantome, [X, Y] = r.ecran(q.x, q.y); x.fillStyle = q.non ? '#0a050799' : '#ffffff1c'; x.strokeStyle = q.non ? '#ff8b9a' : '#ffffffaa'; x.lineWidth = 2; if (q.portee) { x.beginPath(); x.arc(X, Y, q.portee * s, 0, 7); x.fill(); x.stroke(); } x.strokeRect(X - s / 2 + 1, Y - s / 2 + 1, s - 2, s - 2); x.restore(); }
    for (const v of T.tours) { const [X, Y] = r.ecran(v.x, v.y); l.push([Y + s * .22, v, X, 1]); }
    for (const v of T.ennemis) { const [X, Y] = r.ecran(v.px + (v.x - v.px) * f, v.py + (v.y - v.py) * f); if (X > -s && Y > -s && X < W + s && Y < H + s) l.push([Y + s * .26, v, X, 0]); }
    if (o.fantome?.k && !o.fantome.non) { const [X, Y] = r.ecran(o.fantome.x, o.fantome.y); l.push([Y + s * .22, o.fantome, X, 2]); }
    const P = plan(T.k), S = P.fin ? r.ecran(...P.fin) : r.ecran(9, 7); l.push([S[1] + s * .4, null, S[0], 3]); l.sort((a, b) => a[0] - b[0]);
    for (const [Y, v, X, q] of l) {
      if (q === 3) { pose('serveur', X, Y, e); continue; }
      if (q === 2) { x.globalAlpha = .6; pose(v.k, X, Y, e); x.globalAlpha = 1; continue; }
      if (q === 1) tour(m, v, X, Y, e, o, t); else ennemi(m, v, X, Y, e, t);
    }
    x.save(); pixels(); x.lineCap = 'round'; effets = effets.filter((z) => t - z.t < z.d); for (const z of effets) EFFETS[z.f[0]](z.f, (t - z.t) / z.d); x.restore();
    if (m.brume) { x.fillStyle = '#d9dbe420'; x.fillRect(0, 0, canvas.width, canvas.height); }
  }
  function tour(m, v, X, Y, e, o, t) {
    const dort = v.bloc > m.n; if (dort) x.globalAlpha = .45;
    if (v.k === 'canon') { pose('canon', X, Y + s * .12, e * .9); const a = m.joueurs[v.j], w = v.j === o.moi && o.vise || a.vise; if (w?.[2]) { const [U, V] = r.ecran(w[0], w[1]), dx = U - X, dy = V - (Y - s * .1), n = Math.hypot(dx, dy) || 1; x.save(); x.scale(dpr, dpr); x.strokeStyle = '#0a0507'; x.lineWidth = s * .17; x.beginPath(); x.moveTo(X, Y - s * .1); x.lineTo(X + dx / n * s * .55, Y - s * .1 + dy / n * s * .55); x.stroke(); x.strokeStyle = '#ff2140'; x.lineWidth = s * .06; x.stroke(); x.restore(); } }
    else pose(v.k, X, Y, e * (.94 + v.n * .03));
    x.globalAlpha = 1; x.save(); x.scale(dpr, dpr);
    for (let i = 0; i < v.n; i++) { x.fillStyle = v.n === 4 ? '#ff2140' : '#ffffff'; const g = s * .1; x.fillRect(X - v.n * g * .75 + i * g * 1.5, Y - g * .9, g, g); }   // un petit carré par niveau, rouges au niveau 4
    if (m.terrains.length === 1 && m.joueurs.length > 1) { const g = s * .13, U = X + s * .33, V = Y - s * .02; x.fillStyle = couleur(v.j); x.beginPath(); x.moveTo(U - g * .5, V - g); x.lineTo(U + g, V - g); x.lineTo(U + g, V + g * .5); x.lineTo(U + g * .5, V + g); x.lineTo(U - g, V + g); x.lineTo(U - g, V - g * .5); x.fill(); x.fillStyle = encre(v.j); x.font = `700 ${g * 1.35}px Saira,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText((m.joueurs[v.j].nom[0] || '?').toUpperCase(), U, V + g * .08); }
    if (dort && v.k !== 'canon') { x.strokeStyle = '#ffd6db'; x.lineWidth = 2; const V = Y - s * .8; x.beginPath(); x.moveTo(X + 3, V - 8); x.lineTo(X - 3, V); x.lineTo(X + 3, V); x.lineTo(X - 3, V + 8); x.stroke(); }
    x.restore();
  }
  function ennemi(m, v, X, Y, e, t) {
    const b = ENNEMIS[v.k], saut = v.fige > m.n ? 0 : Math.abs(Math.sin(t / 130 + v.i)) * s * .04; if (!v.vu) x.globalAlpha = .45; pose(v.k, X, Y - saut, e * (b.boss ? 1.05 : 1)); x.globalAlpha = 1;
    const plein = v.pv >= v.pm, fait = v.el || v.b > 0 || v.lf > m.n || v.fige > m.n || v.feu > m.n || v.de >= 0; if (plein && !fait) return;
    x.save(); x.scale(dpr, dpr); const h = (b.boss ? 1.4 : v.k === 'troll' || v.k === 'cheval' || v.k === 'maj' || v.k === 'pirate' ? .84 : v.k === 'mini' ? .5 : .68) * s, l = s * (b.boss ? .9 : .52);
    if (!plein) { x.fillStyle = '#3a1822'; x.fillRect(X - l / 2, Y - h, l, Math.max(3, s * .08)); x.fillStyle = '#fff'; x.fillRect(X - l / 2, Y - h, l * Math.max(0, v.pv / v.pm), Math.max(3, s * .08)); }
    if (v.el) { x.fillStyle = '#ffd6db'; x.font = `900 ${Math.max(10, s * .2)}px Saira,sans-serif`; x.textAlign = 'center'; x.fillText(ELITES[v.el].nom, X, Y - h - 4); }
    if (v.b > 0) { x.strokeStyle = '#ffffffcc'; x.lineWidth = 2; x.beginPath(); x.arc(X, Y - s * .28, s * .42, -1.57, -1.57 + 6.28 * v.b / b.bouclier); x.stroke(); }
    if (v.fige > m.n || v.lf > m.n) { x.fillStyle = v.fige > m.n ? '#fff' : '#d9dbe4aa'; x.fillRect(X - s * .2, Y + 1, s * .4, 3); }
    if (v.feu > m.n) { x.fillStyle = '#ff2140'; x.fillRect(X - s * .2, Y + 5, s * .4, 3); }
    x.restore();
  }
  /* ---- les effets : [nom, …] envoyés par le moteur, a va de 0 à 1 */
  const trait = (c, l, ...p) => { x.strokeStyle = c; x.lineWidth = l; x.beginPath(); for (let i = 0; i < p.length; i += 2) { const [X, Y] = r.ecran(p[i], p[i + 1]); i ? x.lineTo(X, Y) : x.moveTo(X, Y - (i ? 0 : s * .4)); } x.stroke(); }, rond = (a, b, R, c, l, plein) => { const [X, Y] = r.ecran(a, b); x.beginPath(); x.arc(X, Y, Math.max(0, R * s), 0, 7); if (plein) { x.fillStyle = plein; x.fill(); } if (c) { x.strokeStyle = c; x.lineWidth = l; x.stroke(); } }, mot = (a, b, t, c, v) => { const [X, Y] = r.ecran(a, b); x.fillStyle = c; x.font = `700 ${Math.max(13, s * .26)}px Saira,sans-serif`; x.textAlign = 'center'; x.fillText(t, X, Y - s * .5 - v * s * .5); };
  const EFFETS = {
    tir: (f, a) => { x.globalAlpha = 1 - a; trait('#fff', s * .05, ...f.slice(1, 5)); x.globalAlpha = 1; }, balle: (f, a) => { x.globalAlpha = 1 - a; trait('#ffd6db', s * .07, ...f.slice(1, 5)); x.globalAlpha = 1; },
    rayon: (f, a) => { x.globalAlpha = 1 - a; trait('#ff2140', s * .2 * (1 - a), ...f.slice(1, 5)); trait('#ffd6db', s * .07, ...f.slice(1, 5)); x.globalAlpha = 1; },
    eclair: (f, a) => { x.globalAlpha = 1 - a; const p = f.slice(1), q = [p[0], p[1]]; for (let i = 2; i < p.length; i += 2) q.push((p[i] + p[i - 2]) / 2 + (Math.random() - .5) * .5, (p[i + 1] + p[i - 1]) / 2 + (Math.random() - .5) * .5, p[i], p[i + 1]); trait('#ff8b9a', s * .06, ...q); x.globalAlpha = 1; },
    onde: (f, a) => { x.globalAlpha = .6 * (1 - a); rond(f[1], f[2], f[3] * (.3 + .7 * a), '#fff', s * .06); x.globalAlpha = 1; }, vent: (f, a) => { x.globalAlpha = .3 * (1 - a); rond(f[1], f[2], f[3] * (.5 + .5 * a), '#d9dbe4', s * .04); x.globalAlpha = 1; },
    colis: (f, a) => { if (a < .35) { const q = a / .35, [X, Y] = r.ecran(f[1] + (f[3] - f[1]) * q, f[2] + (f[4] - f[2]) * q); x.fillStyle = '#b98a5e'; x.fillRect(X - s * .12, Y - s * .12 - Math.sin(q * 3.14) * s * .9, s * .24, s * .24); } else boum(f[3], f[4], f[5], (a - .35) / .65); }, boum: (f, a) => boum(f[1], f[2], f[3], a),
    mort: (f, a) => { x.fillStyle = f[3] === 'spam' || f[3] === 'pub' ? '#ece7ea' : '#0a0507'; const [X, Y] = r.ecran(f[1], f[2]); for (let i = 0; i < 5; i++) { const g = s * .12 * (1 - a), d = a * s * .5; x.fillRect(X + DIR[i][0] * d - g / 2, Y - s * .2 + DIR[i][1] * d - g / 2 + a * a * s * .3, g, g); } },
    ban: (f, a) => { x.globalAlpha = 1 - a; trait('#ff2140', s * .08, ...f.slice(1, 5)); rond(f[3], f[4], .3 + a * .3, '#fff', s * .05); x.globalAlpha = 1; }, pirate: (f, a) => { x.globalAlpha = 1 - a; trait('#ff2140', s * .06, ...f.slice(1, 5)); x.globalAlpha = 1; },
    pose: (f, a) => rond(f[1], f[2], .3 + a * .4, `rgba(255,255,255,${1 - a})`, 3), hausse: (f, a) => { rond(f[1], f[2], .3 + a * .6, `rgba(255,33,64,${1 - a})`, 4); }, vend: (f, a) => rond(f[1], f[2], .6 - a * .4, `rgba(255,255,255,${1 - a})`, 3), paie: (f, a) => mot(f[1], f[2], '+' + f[3], '#ffd6db', a),
    touche: (f, a) => { rond(f[1], f[2], .4 + a, `rgba(255,33,64,${1 - a})`, 6); mot(f[1], f[2], '-' + f[3], '#fff', a); }, sonne: (f, a) => { x.globalAlpha = 1 - a; rond(f[1], f[2], f[3] * a, '#ff2140', s * .1); x.globalAlpha = 1; }, soigne: (f, a) => { x.globalAlpha = .5 * (1 - a); rond(f[1], f[2], f[3] * a, '#ece7ea', 3); x.globalAlpha = 1; },
    bloque: (f, a) => mot(f[1], f[2], 'Bloqué', '#ece7ea', a), releve: (f, a) => mot(f[1], f[2], 'Même pas mal', '#ffd6db', a), saut: (f, a) => { x.globalAlpha = .4 * (1 - a); rond(f[1], f[2], .3, '#0a0507', 3); x.globalAlpha = 1; },
    beku: (f, a) => { const [X, Y] = r.ecran(f[1], f[2]); if (a < .25) { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); pose('beku', X, Y - (1 - a / .25) * s * 5, s / 84 * 1.3); x.restore(); } else { x.globalAlpha = 1 - (a - .25) / .75; rond(f[1], f[2], f[3] * Math.min(1, (a - .25) * 4), '#fff', s * .12, '#ff214055'); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); pose('beku', X, Y, s / 84 * 1.3); x.restore(); x.globalAlpha = 1; } },
    panne: (f, a) => { x.globalAlpha = 1 - a; rond(f[1], f[2], f[3], '#ffd6db', 4, '#0a050788'); x.globalAlpha = 1; }, soin: (f, a) => mot(f[1], f[2], 'Réparé', '#fff', a),
  };
  const boum = (a, b, R, q) => { x.globalAlpha = 1 - q; rond(a, b, R * (.4 + .6 * Math.min(1, q * 3)), '#ffd6db', s * .06, '#ff214066'); x.globalAlpha = 1; };
  return r;
}
const DIR = [[-1, -.6], [1, -.6], [-.5, .7], [.6, .6], [0, -1]], DUREE = { tir: 110, balle: 90, rayon: 220, eclair: 150, onde: 300, vent: 350, colis: 620, boum: 260, mort: 320, ban: 350, pirate: 400, pose: 250, hausse: 400, vend: 250, paie: 900, touche: 700, sonne: 700, soigne: 500, bloque: 450, releve: 900, saut: 200, beku: 1100, panne: 1200, soin: 800 };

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
