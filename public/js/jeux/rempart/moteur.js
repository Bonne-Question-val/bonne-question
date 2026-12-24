/* Le moteur du tower defense. Le serveur et chaque navigateur le font tourner à l'identique : même départ, mêmes ordres au même pas, donc même partie.
   Seuls les ordres voyagent, c'est ce qui rend le jeu fluide et léger. Pour que ça reste vrai : pas d'heure, pas de Math.random, pas de sinus ni de puissances
   (leurs dernières décimales changent d'un navigateur à l'autre), et rien d'autre que du JSON dans l'état m. */
import { BEKU, BONUS, CARTES, CONSTRUIRE, COTES, DEFIS, ENERGIE, ELITES, ENNEMIS, ENTRE, FORCE, HAUSSE, JEU_BOSS, LISTE, MANCHE, NIVEAUX, PALIERS, PANNE, PRIORITES, RAGE, RENVOIS, SURPRISES, TOURS, VAGUES, force } from './donnees.js';

/* ---- hasard partagé */
const alea = (m) => { m.g = (m.g + 0x6D2B79F5) | 0; let t = Math.imul(m.g ^ (m.g >>> 15), 1 | m.g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const tire = (m, l) => l[Math.floor(alea(m) * l.length)];

/* ---- les chemins, calculés une fois par terrain */
const FAITS = {};
export function plan(k) {
  if (FAITS[k]) return FAITS[k];
  const c = CARTES[k], route = new Set(), chemins = c.chemins.map((pts) => {
    const seg = []; let long = 0;
    for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [x, y] = pts[i], l = Math.abs(x - a) + Math.abs(y - b); seg.push({ a, b, dx: Math.sign(x - a), dy: Math.sign(y - b), de: long, l }); for (let j = 0; j <= l; j++) route.add((a + Math.sign(x - a) * j) + ',' + (b + Math.sign(y - b) * j)); long += l; }
    return { seg, long, pts };
  });
  const hors = new Set((c.hors || []).map((x) => x.join())), libres = [];
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) if (!route.has(x + ',' + y) && !hors.has(x + ',' + y)) libres.push([x, y]);
  /* pour les robots : les cases d'où l'on voit le plus de chemin, par chemin */
  const notes = libres.map(([x, y]) => { const n = chemins.map((ch) => { let v = 0; for (let d = 0; d < ch.long; d += .5) { const [a, b] = ou(ch, d); if ((a - x) * (a - x) + (b - y) * (b - y) < 4.5) v++; } return v; }); return { x, y, n, t: n.reduce((a, b) => a + b, 0) }; });
  return FAITS[k] = { ...c, chemins, route, hors, libres, permis: new Set(libres.map((x) => x.join())), notes, fin: c.fort ? null : c.chemins[0].at(-1) };
}
function ou(ch, d) { let s = ch.seg[0]; for (const x of ch.seg) if (d >= x.de) s = x; const f = Math.max(0, Math.min(s.l, d - s.de)); return [s.a + s.dx * f, s.b + s.dy * f]; }

/* ---- le début */
export function neuf({ mode, joueurs, graine, jour = 0, niveau = 'moyen' }) {
  const m = { mode, g: graine | 0, n: 0, ids: 1, vague: 0, tv: 150, vitesse: 1, solo: joueurs.filter((j) => !j.ia).length === 1, joueurs: [], terrains: [], fin: null, defi: mode === 'jour' ? DEFIS[jour % DEFIS.length] : null, manche: 0, brume: 0, surprise: null };
  m.niv = mode === 'marathon' || mode === 'rempart' ? niveau : mode === 'jour' ? 'moyen' : null; const vie = NIVEAUX[m.niv]?.vies || 1;
  const l = joueurs.map((j) => ({ id: j.id, nom: j.nom, ia: j.ia ? 1 : 0, robot: j.ia ? 1 : 0 }));
  const robots = ['Robot Pixel', 'Robot Bidule', 'Robot Gadget'], veut = { envoyeur: 4, boss: 3 }[mode] || 0;
  if (l.length === 1) for (let i = 0; l.length < veut; i++) l.push({ id: 'robot' + i, nom: robots[i], ia: 1, robot: 1 });
  m.joueurs = l.map((j, i) => ({ ...j, i, vivant: 1, battus: 0, degats: 0, score: 0, envoyes: 0, ...base(m) }));
  if (mode === 'envoyeur') { const k = tire(m, ['zigzag', 'peigne']); m.joueurs.forEach((j, i) => { j.t = i; m.terrains.push(terrain(k, 20)); }); }
  else if (mode === 'rempart') { m.terrains.push(terrain('fort', Math.round(100 * vie))); m.cotes = Math.min(4, l.length + 1); m.joueurs.forEach((j, i) => { j.t = 0; j.cote = i % 4; j.vise = [0, 0, 0]; bastion(m, j); }); }
  else if (mode === 'boss') { m.manches = Math.min(3, l.length); m.ordre = l.map((_, i) => i); for (let i = m.ordre.length - 1; i > 0; i--) { const k = Math.floor(alea(m) * (i + 1)); [m.ordre[i], m.ordre[k]] = [m.ordre[k], m.ordre[i]]; } if (m.solo) { const h = l.findIndex((j) => !j.ia); m.ordre = [h, ...m.ordre.filter((x) => x !== h)]; m.manches = 2; } manche(m); }
  else { m.terrains.push(terrain(mode === 'jour' ? ['zigzag', 'peigne', 'escargot'][jour % 3] : tire(m, ['zigzag', 'peigne', 'escargot']), m.defi?.vies || Math.round(20 * vie))); m.joueurs.forEach((j) => { j.t = 0; }); }
  return m;
}
const base = (m) => ({ pieces: m.defi?.pieces || (m.mode === 'boss' ? 170 : 150), jauge: 0, stock: 0, revenu: 0, offre: null, cartes: [], beku: 300, cad: 1, deg: 1, por: 0, prix: 1, gain: 0, paie: 0, gros: 1, crit: 0, froid: 0, bek: 1, par: {}, envoi: m.mode === 'boss' ? { spam: 1, bot: 1 } : { spam: 1 } });
const terrain = (k, vies) => ({ k, vies, max: vies, ennemis: [], tours: [], file: [], fx: [] });
function bastion(m, j) { const T = m.terrains[0]; let t = T.tours.find((x) => x.k === 'canon' && x.j === j.i); if (!t) { t = { i: m.ids++, k: 'canon', j: j.i, n: 1, b: -1, p: 'premier', tir: 0, bloc: 0, mis: 0 }; T.tours.push(t); } const c = COTES[j.cote], d = m.joueurs.filter((x) => x.i < j.i && x.cote === j.cote).length * .9; t.x = c.x + (j.cote % 2 ? 0 : d); t.y = c.y + (j.cote % 2 ? d : 0); calcule(m, T); }
function manche(m) {
  m.debut = m.n; m.boss = m.ordre[m.manche % m.ordre.length]; m.energie = 4; m.rage = 1; m.pose = 100;   // dix secondes pour s'installer
  m.terrains = [terrain('fourche', 20)]; m.joueurs.forEach((j) => { Object.assign(j, base(m), { t: 0 }); if (j.i === m.boss) j.pieces = 60; });
}

/* ---- les nombres d'une tour, refaits quand quelque chose change */
export function nombres(t, j, aide = 1) {
  const b = TOURS[t.k], s = t.b >= 0 ? b.branches[t.b] : {};
  return {
    portee: b.portee + (t.n - 1) * .15 + (s.plus || 0) + (t.k === 'relais' ? 0 : j.por), mini: b.mini || 0,
    cadence: Math.max(1, b.cadence * (s.cadence || 1) * j.cad * aide), degats: b.degats * FORCE[t.n] * (s.degats || 1) * j.deg * (j.par[t.k] || 1),
    lent: s.lent || (b.lent ? b.lent - (t.n - 1) * .04 : 0), zone: (s.zone || b.zone || 0) * (s.large || 1), sauts: (s.sauts || (b.sauts ? b.sauts + (t.n > 2 ? 1 : 0) : 0)), aide: s.aide || (b.aide ? b.aide - (t.n - 1) * .03 : 0),
    sonne: s.sonne || 0, souffle: s.souffle || 0, marque: s.marque || 0, brule: s.brule || 0, nombre: s.nombre || 1, efface: s.efface ? 1 : 0, paie: s.paie || 0, costaud: s.costaud || 1, perce: s.perce ? 1 : 0,
  };
}
function calcule(m, T) {
  const rel = T.tours.filter((t) => t.k === 'relais').map((t) => ({ t, s: nombres(t, m.joueurs[t.j]) }));
  for (const t of T.tours) { let a = 1; if (t.k !== 'relais') for (const r of rel) if (dist2(r.t, t) <= r.s.portee * r.s.portee) a = Math.min(a, r.s.aide); t.aide = a < 1 ? 1 : 0; t.s = nombres(t, m.joueurs[t.j], a); }
}
const dist2 = (a, b) => (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y);
export const prixDe = (k, j) => Math.round(TOURS[k].prix * j.prix);
export const prixHausse = (t, j) => t.n >= 4 ? 0 : Math.round(TOURS[t.k].prix * HAUSSE[t.n + 1] * j.prix);
export const seuil = (m) => 7 + Math.floor(m.vague * .8);   // ennemis à battre pour gagner un renvoi
/* les ennemis à envoyer : la liste du mode, le prix du prochain palier (0 : plus rien à acheter), le nombre envoyé */
export const envois = (m) => m.mode === 'boss' ? JEU_BOSS : RENVOIS;
export const prixEnvoi = (m, j, k) => { const n = (j.envoi[k] || 0) + 1; return PALIERS[n] ? Math.round((envois(m)[k].achat || (m.mode === 'boss' ? 40 : 45)) * PALIERS[n].achat) : 0; };
export const combien = (m, j, k) => Math.round(envois(m)[k].n * (PALIERS[j.envoi[k] || 1].nombre || 1) + (k === 'lundi' && j.envoi[k] > 1 ? .1 : 0));
export const interdit = (m, k) => !!m.defi?.sans?.includes(k);

/* ---- les ordres des joueurs. Un ordre impossible est ignoré, des deux côtés pareil */
function ordonne(m, i, o) {
  const j = m.joueurs[i]; if (!j || !Array.isArray(o)) return;
  const [q, a, b, c] = o, T = m.terrains[j.t], tour = () => T.tours.find((t) => t.i === a && t.j === i), bossOui = m.mode === 'boss' && m.boss === i;
  if (q === 'a') { j.ia = a || j.robot ? 1 : 0; return; }
  if (q === 'z') { if (m.solo && [0, 1, 2, 3].includes(a)) m.vitesse = a; return; }
  if (q === 'e') { if (m.vague > VAGUES && !m.fin) { j.assez = 1; if (m.joueurs.every((x) => x.ia || x.assez)) finit(m); } return; }
  if (!j.vivant || m.fin) return;
  if (q === 'l' && (bossOui || m.mode === 'envoyeur')) { if (!Object.hasOwn(envois(m), a)) return; const p = prixEnvoi(m, j, a); if (!p || j.pieces < p) return; j.pieces -= p; j.envoi[a] = (j.envoi[a] || 0) + 1; T.fx.push(['achat', i, 0, a]); return; }
  if (q === 'g' && bossOui) { const k = j.envoi[a] && JEU_BOSS[a], n = k && combien(m, j, a); if (!k || m.energie < k.prix || m.n - m.debut <= m.pose) return; m.energie -= k.prix; for (let x = 0; x < n; x++) T.file.push({ k: a, c: b ? 1 : 0, q: m.n + 5 + x * 6, fort: PALIERS[j.envoi[a]].pv }); j.envoyes += n; return; }
  if (q === 'm' && bossOui) { if (m.energie < RAGE) return; m.energie -= RAGE; m.rage *= 1.22; T.fx.push(['rage', 0, 0]); return; }
  if (q === 'x' && bossOui) { if (m.energie < PANNE || !Number.isFinite(a) || !Number.isFinite(b)) return; m.energie -= PANNE; for (const t of T.tours) if (dist2(t, { x: a, y: b }) < 3.3) t.bloc = m.n + 45; T.fx.push(['panne', a, b, 1.8]); return; }
  if (bossOui) return;
  if (q === 'b') {
    if (!CONSTRUIRE.includes(a) || interdit(m, a) || !plan(T.k).permis.has(b + ',' + c) || T.tours.some((t) => t.x === b && t.y === c) || (m.defi?.tours && T.tours.length >= m.defi.tours)) return;
    const p = prixDe(a, j); if (j.pieces < p) return;
    j.pieces -= p; T.tours.push({ i: m.ids++, k: a, j: i, x: b, y: c, n: 1, b: -1, p: 'premier', tir: m.n + 3, bloc: 0, mis: p }); calcule(m, T); T.fx.push(['pose', b, c]);
  } else if (q === 'u') {
    const t = tour(); if (!t || t.n >= 4) return; if (t.n === 3 && b !== 0 && b !== 1) return;
    const p = prixHausse(t, j); if (j.pieces < p) return;
    j.pieces -= p; t.mis += p; t.n++; if (t.n === 4) t.b = b; calcule(m, T); T.fx.push(['hausse', t.x, t.y]);
  } else if (q === 'v') { const t = tour(); if (!t || t.k === 'canon') return; j.pieces += Math.floor(t.mis * .7); T.tours.splice(T.tours.indexOf(t), 1); calcule(m, T); T.fx.push(['vend', t.x, t.y]); }
  else if (q === 'p') { const t = tour(); if (t && Object.hasOwn(PRIORITES, b)) t.p = b; }
  else if (q === 'c') { if (j.offre?.includes(a)) ajoute(m, j, a); }
  else if (q === 'r' && m.mode === 'envoyeur') {
    const r = Object.hasOwn(j.envoi, a) && RENVOIS[a], v = m.joueurs[b]; if (!r || !v || v === j || !v.vivant || j.stock < r.prix) return;
    const n = combien(m, j, a); j.stock -= r.prix; j.envoyes += n; j.revenu += 4 * r.prix; const V = m.terrains[v.t]; for (let x = 0; x < n; x++) V.file.push({ k: a, c: 0, q: m.n + 20 + x * 6, de: i, fort: PALIERS[j.envoi[a]].pv }); V.fx.push(['renvoi', i, 0, a]);
  } else if (q === 'k') {
    if (j.beku > m.n || !Number.isFinite(a) || !Number.isFinite(b)) return; j.beku = m.n + Math.round(BEKU.attente * j.bek); T.fx.push(['beku', a, b, BEKU.rayon]);
    for (const e of [...T.ennemis]) if (dist2(e, { x: a, y: b }) < BEKU.rayon * BEKU.rayon) { e.fige = Math.max(e.fige, m.n + BEKU.sonne); frappe(m, T, e, BEKU.degats * force(Math.max(1, m.vague)) * .8, j); }
  } else if (q === 'n') { if (peutSuite(m)) { j.pret = m.vague + 1; if (m.joueurs.every((x) => x.ia || x.pret === m.vague + 1)) { const bonus = Math.floor((m.tv - m.n) / 12); for (const x of m.joueurs) x.pieces += bonus; m.tv = m.n + 1; } } }
  else if (q === 'w' && j.vise && Number.isFinite(a) && Number.isFinite(b)) j.vise = [a, b, c ? 1 : 0];
  else if (q === 'd' && j.vise && [0, 1, 2, 3].includes(a) && a !== j.cote) { j.cote = a; bastion(m, j); const t = T.tours.find((x) => x.k === 'canon' && x.j === i); t.bloc = m.n + 8; }
  else if (q === 'h' && m.mode === 'rempart') { if (j.pieces < 60 || T.vies >= T.max) return; j.pieces -= 60; T.vies = Math.min(T.max, T.vies + 8); T.fx.push(['soin', 9, 7]); }
}
function ajoute(m, j, k) {
  const c = BONUS[k]; j.offre = null; j.cartes.push(k); const T = m.terrains[j.t];
  if (c.cad) j.cad *= c.cad; if (c.deg) j.deg *= c.deg; if (c.por) j.por += c.por; if (c.prix) j.prix *= c.prix; if (c.gain) j.gain += c.gain; if (c.paie) j.paie += c.paie; if (c.cash) j.pieces += c.cash;
  if (c.tour) j.par[c.tour[0]] = (j.par[c.tour[0]] || 1) * c.tour[1]; if (c.gros) j.gros *= c.gros; if (c.crit) j.crit += c.crit; if (c.froid) j.froid = 1; if (c.beku) j.bek *= c.beku; if (c.soin) T.vies = Math.min(T.max, T.vies + c.soin * (T.max / 20));
  calcule(m, T);
}
function propose(m, j) {
  if (j.offre) ajoute(m, j, j.offre[0]);   // pas choisi à temps : la première
  const T = m.terrains[j.t], ok = Object.keys(BONUS).filter((k) => { const c = BONUS[k]; if (c.tour && (interdit(m, c.tour[0]) || !T.tours.some((t) => t.j === j.i && t.k === c.tour[0]))) return false; if (c.soin && T.vies >= T.max) return false; return !(['froid', 'beku'].includes(k) && j.cartes.includes(k)); });
  j.offre = []; while (j.offre.length < 3) j.offre.push(ok.splice(Math.floor(alea(m) * ok.length), 1)[0]);
}

/* ---- les ennemis */
const N = (m) => NIVEAUX[m.niv] || NIVEAUX.moyen;
function arrive(m, T, k, c, plus = {}) {
  const b = ENNEMIS[k], n = m.mode === 'boss' ? 1 + (m.n - m.debut) / 190 : Math.max(1, m.vague), gens = m.mode === 'envoyeur' ? 1 : m.joueurs.length - (m.mode === 'boss' ? 1 : 0);
  let pv = b.pv * force(n) * (m.mode === 'boss' ? m.rage : 1) * (m.defi?.pv || 1) * N(m).pv * (gens > 1 ? .55 + .45 * Math.min(gens, 4) + (m.niv && m.mode !== 'rempart' || m.mode === 'jour' ? .22 : .45) * Math.max(0, gens - 4) : 1);
  if (m.mode === 'envoyeur' && n > 11) pv *= 1 + .16 * (n - 11);
  if (m.mode === 'rempart') pv *= [0, .28, .8, 1.03, 1.3][m.joueurs.length] || 1.3; if (T.k === 'escargot') pv *= 1.25;
  const d = plus.d || 0, [x, y] = ou(plan(T.k).chemins[c], d);
  const el = plus.elite; if (el === 'increvable') pv *= .7; if (plus.fort) pv *= plus.fort;
  T.ennemis.push({ i: m.ids++, k, v: m.vague, c, d, x, y, px: x, py: y, pv, pm: pv, lent: 1, lf: 0, fige: 0, marque: 0, feu: 0, fd: 0, fj: 0, h: 25 + m.ids % 7, vu: 1, de: plus.de ?? -1, b: b.bouclier || 0, el: el || '', pr: el ? 1 : 0 });
}
function frappe(m, T, e, v, j, s) {
  if (e.pv <= 0) return; const b = ENNEMIS[e.k];
  if (e.b > 0 && s) { e.b--; T.fx.push(['bloque', e.x, e.y]); return; } if (e.el === 'blinde' && e.pv > e.pm / 2) v *= .5;
  if (e.marque > m.n) v *= 1.3; if (b.gros) v *= j.gros * (s?.costaud || 1); if (j.crit && alea(m) < j.crit) v *= 3; if (j.froid && s && e.lf < m.n) { e.lent = .85; e.lf = m.n + 8; }
  j.degats += Math.min(v, e.pv); e.pv -= v; if (e.pv > 0) return;
  if (e.el === 'increvable') { e.el = ''; e.pv = e.pm * .6; e.fige = m.n + 8; T.fx.push(['releve', e.x, e.y]); return; }
  T.ennemis.splice(T.ennemis.indexOf(e), 1); j.battus++; T.fx.push(['mort', e.x, e.y, e.k]);
  const gain = b.gain * (m.defi?.gain || 1) * N(m).gain * (e.pr ? 1.6 : 1);
  for (const x of m.joueurs) if (x.t === j.t && x.vivant && !(m.mode === 'boss' && m.boss === x.i)) x.pieces += Math.max(1, Math.round((gain + x.gain) * (1 + m.vague * .02)));
  if (m.mode === 'envoyeur') { j.jauge += b.boss ? 8 : b.gros ? 3 : b.petit ? .5 : 1; while (j.jauge >= seuil(m)) { j.jauge -= seuil(m); if (j.stock < 6) j.stock++; } }
  if (e.k === 'cheval') for (let x = 0; x < 5; x++) arrive(m, T, 'spam', e.c, { d: Math.max(0, e.d - .7 + x * .35), de: e.de });
  if (e.k === 'pub') for (const x of [-.25, .25]) arrive(m, T, 'mini', e.c, { d: Math.max(0, e.d + x), de: e.de });
}
function avance(m, T) {
  const P = plan(T.k), voit = T.tours.filter((t) => t.k === 'viseur' && t.bloc <= m.n);
  for (const e of [...T.ennemis]) {
    if (e.pv <= 0) continue; const b = ENNEMIS[e.k], ch = P.chemins[e.c]; e.px = e.x; e.py = e.y;
    if (e.feu > m.n && m.n % 5 === 0) { frappe(m, T, e, e.fd, m.joueurs[e.fj]); if (e.pv <= 0) continue; }
    if (e.k === 'maj' && m.n % 10 === 0) { for (const x of T.ennemis) if (dist2(x, e) < 2.6) x.pv = Math.min(x.pm, x.pv + x.pm * (x === e ? .012 : .03)); T.fx.push(['soigne', e.x, e.y, 1.6]); }
    if (e.k === 'lundi' && --e.h <= 0) { e.h = 85; for (const t of T.tours) if (dist2(t, e) < 5.8) t.bloc = Math.max(t.bloc, m.n + 18); T.fx.push(['sonne', e.x, e.y, 2.4]); }
    if (e.k === 'pirate' && --e.h <= 0) { e.h = 30; let q = null, n = 4.5; for (const t of T.tours) if (dist2(t, e) < n && t.k !== 'canon') { n = dist2(t, e); q = t; } if (q) { q.bloc = Math.max(q.bloc, m.n + 28); T.fx.push(['pirate', e.x, e.y, q.x, q.y]); } }
    if (e.fige > m.n) continue;
    let v = b.vitesse / 10 * (m.defi?.vitesse || 1) * N(m).vitesse * (e.el === 'presse' ? 1.5 : 1); if (e.lf > m.n) v *= b.boss ? 1 - (1 - e.lent) * .5 : e.lent;
    if (e.k === 'lag') { if (--e.h > 0) v *= .55; else { e.h = 25; v = 1.15; T.fx.push(['saut', e.x, e.y]); } }
    e.d += v; [e.x, e.y] = ou(ch, e.d);
    if (e.k === 'invisible') e.vu = voit.some((t) => dist2(t, e) < (t.s.portee + .4) * (t.s.portee + .4)) ? 1 : 0;
    if (e.d >= ch.long - .4) { if (m.mode === 'boss') m.joueurs[m.boss].pieces += 12; T.ennemis.splice(T.ennemis.indexOf(e), 1); T.vies = Math.max(0, T.vies - (m.mode === 'boss' ? Math.ceil(b.cout / 2) : b.cout * (m.mode === 'rempart' ? 1.6 : 1))); T.fx.push(['touche', e.x, e.y, b.cout]); }
  }
}
/* ---- les tours */
function choisit(m, t, l) {
  let r = null, n = -1e9; const troll = l.some((e) => e.k === 'troll');
  for (const e of l) { if (troll && e.k !== 'troll') continue; const v = t.p === 'costaud' ? e.pv : t.p === 'proche' ? -dist2(t, e) : e.d - plan(m.terrains[m.joueurs[t.j].t].k).chemins[e.c].long; if (v > n) { n = v; r = e; } }
  return r;
}
const surLigne = (l, x, y, a, b, long, large) => { const dx = a - x, dy = b - y, n = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / n, uy = dy / n; return l.map((e) => { const ex = e.x - x, ey = e.y - y, d = ex * ux + ey * uy, c = Math.abs(ex * uy - ey * ux); return { e, d, ok: d > 0 && d < long && c < large + (ENNEMIS[e.k].boss ? .35 : 0) }; }).filter((q) => q.ok).sort((p, q) => p.d - q.d); };
function tirent(m, T) {
  for (const t of T.tours) {
    if (t.tir > m.n || t.bloc > m.n) continue; const s = t.s, j = m.joueurs[t.j];
    if (t.k === 'relais') { t.tir = m.n + 50; if (s.paie) { j.pieces += s.paie; T.fx.push(['paie', t.x, t.y, s.paie]); } continue; }
    if (t.k === 'canon') {
      if (!j.vise[2]) continue; const l = surLigne(T.ennemis.filter((e) => e.vu || dist2(e, t) < 9), t.x, t.y, j.vise[0], j.vise[1], s.portee, .42); if (!l.length) continue; t.tir = m.n + s.cadence; const n = Math.sqrt(dist2(t, { x: j.vise[0], y: j.vise[1] })) || 1;
      const but = !s.perce ? { x: l[0].e.x, y: l[0].e.y } : { x: t.x + (j.vise[0] - t.x) / n * s.portee, y: t.y + (j.vise[1] - t.y) / n * s.portee }; T.fx.push(['balle', t.x, t.y, but.x, but.y, t.i]);
      if (s.perce) for (const q of l) frappe(m, T, q.e, s.degats, j, s); else { if (s.zone) { T.fx.push(['boum', but.x, but.y, s.zone]); for (const e of [...T.ennemis]) if (dist2(e, but) < s.zone * s.zone) frappe(m, T, e, s.degats, j, s); } else frappe(m, T, l[0].e, s.degats, j, s); }
      continue;
    }
    const r2 = s.portee * s.portee * (m.brume ? .6 : 1), l = T.ennemis.filter((e) => { const d = dist2(t, e); return d <= r2 && d >= s.mini * s.mini && (e.vu || t.k === 'viseur' || t.k === 'enceinte' || t.k === 'ventilo'); });
    if (!l.length) continue; t.tir = m.n + s.cadence; t.coups = (t.coups || 0) + 1;
    if (t.k === 'enceinte') { T.fx.push(['onde', t.x, t.y, s.portee]); for (const e of l) { if (s.sonne && t.coups % 4 === 0 && !ENNEMIS[e.k].boss) e.fige = m.n + s.sonne; frappe(m, T, e, s.degats, j, s); } continue; }
    if (t.k === 'ventilo') { T.fx.push(['vent', t.x, t.y, s.portee]); const pousse = s.souffle && (t.dernier || 0) + s.souffle < m.n; if (pousse) t.dernier = m.n; for (const e of l) { if (e.lf <= m.n || s.lent <= e.lent) { e.lent = s.lent; e.lf = m.n + 9; } if (pousse && !ENNEMIS[e.k].boss) e.d = Math.max(0, e.d - 1.3); frappe(m, T, e, s.degats, j); } continue; }
    if (t.k === 'modo') { for (let x = 0; x < s.nombre; x++) { const q = l.filter((e) => !ENNEMIS[e.k].boss && e.pv > 0), e = choisit(m, t, q); if (!e) break; l.splice(l.indexOf(e), 1); T.fx.push(['ban', t.x, t.y, e.x, e.y]); if (s.efface) frappe(m, T, e, e.pv * 2, j); else { e.d = 0; [e.x, e.y] = ou(plan(T.k).chemins[e.c], 0); e.px = e.x; e.py = e.y; frappe(m, T, e, s.degats, j, s); } } continue; }
    const e = choisit(m, t, l);
    if (t.k === 'viseur') { T.fx.push(['tir', t.x, t.y, e.x, e.y, t.i]); frappe(m, T, e, s.degats, j, s); }
    if (t.k === 'neon') { const n = Math.sqrt(dist2(t, e)) || 1; T.fx.push(['rayon', t.x, t.y, t.x + (e.x - t.x) / n * s.portee, t.y + (e.y - t.y) / n * s.portee]); for (const q of surLigne(T.ennemis.filter((x) => x.vu), t.x, t.y, e.x, e.y, s.portee + .2, .4)) { if (s.marque) q.e.marque = m.n + s.marque; frappe(m, T, q.e, s.degats, j, s); } }
    if (t.k === 'colis') { const x = e.x, y = e.y; T.fx.push(['colis', t.x, t.y, x, y, s.zone]); for (const q of [...T.ennemis]) if (dist2(q, { x, y }) < s.zone * s.zone) { if (s.brule) { q.feu = m.n + s.brule; q.fd = s.degats * .12; q.fj = j.i; } frappe(m, T, q, s.degats, j, s); } }
    if (t.k === 'rallonge') { let de = e, v = s.degats; const vus = [], pts = [t.x, t.y]; for (let x = 0; de && x < s.sauts; x++) { vus.push(de); pts.push(de.x, de.y); const ici = de; frappe(m, T, ici, v, j, s); v *= .88; de = null; let n = 2.6; for (const q of T.ennemis) if (q.vu && !vus.includes(q) && dist2(q, ici) < n) { n = dist2(q, ici); de = q; } } T.fx.push(['eclair', ...pts]); }
  }
}

/* ---- les vagues */
/* on n'appelle la suivante que si celle d'avant est battue et la dernière entrée en entier : sinon il suffirait de tout appeler d'un coup pour battre le record */
export const peutSuite = (m) => m.mode !== 'envoyeur' && m.mode !== 'boss' && m.tv - m.n > 20 && m.terrains.every((T) => !T.file.length && T.ennemis.every((e) => e.v >= m.vague));
export const contenu = (n) => LISTE[n <= LISTE.length ? n - 1 : 10 + (n - 11) % 10];
function lance(m) {
  m.vague++; m.tv = m.n + ENTRE + (m.vague % 3 === 0 ? 40 : 0); const n = m.vague, foule = (m.defi?.foule || 1) * (n > VAGUES ? 1.3 : 1);
  for (const j of m.joueurs) if (j.vivant) j.pieces += Math.round((20 + 4 * n + j.revenu + j.paie) * (n > 1 ? 1 : 0) * N(m).gain * (m.defi?.gain || 1));
  const niv = N(m), solo = m.niv && m.terrains[0]; m.brume = 0; m.surprise = null; let plus = 1;
  if (solo && niv.surprises && n > 3 && n % niv.surprises === 0) {
    m.surprise = tire(m, Object.keys(SURPRISES).filter((k) => k !== m.avant)); m.avant = m.surprise;
    if (m.surprise === 'coupure') for (const t of solo.tours) if (t.k !== 'canon' && alea(m) < .34) t.bloc = m.n + 90;
    if (m.surprise === 'brouillard') m.brume = 1; if (m.surprise === 'foule') plus = 1.34; if (m.surprise === 'cadeau') for (const j of m.joueurs) j.pieces += 80;
  }
  for (const T of m.terrains) {
    if (T.vies <= 0) continue; let q = m.n + 1, x = 0;
    const cotes = m.mode === 'rempart' ? [0, 1, 2, 3].slice(0, m.cotes) : [0], sup = plus * (m.mode === 'rempart' ? .4 + .25 * m.cotes : 1);
    for (const [k, combien, pas] of contenu(n)) { const nb = Math.max(1, Math.round(combien * (ENNEMIS[k].boss ? 1 : foule * sup))); let t = q; for (let i = 0; i < nb; i++, x++) { T.file.push({ k, elite: solo && niv.elite && n >= niv.des && !ENNEMIS[k].boss && alea(m) * niv.elite < 1 ? tire(m, Object.keys(ELITES)) : '', c: m.mode === 'rempart' ? cotes[(x + n) % cotes.length] * 2 + (Math.floor(x / cotes.length) % 2) : 0, q: t }); t += Math.max(2, Math.round(pas / foule / sup)); } q += 25; }
    T.fx.push(['vague', n, 0]);
  }
  if (n % 3 === 0) for (const j of m.joueurs) if (j.vivant) propose(m, j);
}

/* ---- les robots : ils jouent avec les mêmes ordres que tout le monde */
const ENVIES = ['viseur', 'enceinte', 'viseur', 'ventilo', 'neon', 'rallonge', 'colis', 'viseur', 'neon', 'relais', 'rallonge', 'colis', 'modo', 'enceinte', 'neon'];
function pense(m, j) {
  const T = m.terrains[j.t], P = plan(T.k), fait = (...o) => ordonne(m, j.i, o);
  if (j.vise && m.n % 3 === 0) { const c = COTES[j.cote]; let r = null, n = 60; for (const e of T.ennemis) { const d = dist2(e, c); if (e.vu && d < n) { n = d; r = e; } } j.vise = r ? [r.x, r.y, 1] : [c.x, c.y, 0]; }
  if ((m.n + j.i * 5) % 14) return;
  if (j.offre && alea(m) < .3) return fait('c', tire(m, j.offre));
  if (m.mode === 'boss' && m.boss === j.i) { const s = (m.n - m.debut) / 10, l = Object.keys(j.envoi); { const k = tire(m, Object.keys(JEU_BOSS)); if (s > 15 && alea(m) < .3 && prixEnvoi(m, j, k) && j.pieces >= prixEnvoi(m, j, k)) return fait('l', k); } if (m.energie < 5 + alea(m) * 5) return; if (alea(m) < .14) return fait('m'); if (alea(m) < .12 && T.tours.length) { const t = tire(m, T.tours); return fait('x', t.x, t.y); } return fait('g', tire(m, l.slice(-5)), alea(m) < .5 ? 1 : 0); }
  if (m.mode === 'envoyeur' && m.vague > 2 && alea(m) < .04 + (Object.keys(j.envoi).length < m.vague / 2 ? .1 : 0)) { const k = tire(m, Object.keys(RENVOIS)), p = prixEnvoi(m, j, k); if (p && j.pieces >= p) return fait('l', k); }
  if (j.stock && alea(m) < .25) { const v = m.joueurs.filter((x) => x.vivant && x !== j), k = Object.keys(j.envoi).filter((x) => RENVOIS[x].prix <= j.stock); if (v.length && k.length) return fait('r', tire(m, k), tire(m, v).i); }
  if (m.mode === 'rempart' && T.vies < 60 && j.pieces >= 60 && alea(m) < .3) return fait('h');
  if (j.beku <= m.n && T.ennemis.length > 7) { const e = T.ennemis[0]; return fait('k', e.x, e.y); }
  /* à côté d'une vraie personne, un robot reste poli : il attend un peu, garde peu de tours et lui laisse les six meilleures cases libres */
  const la = m.joueurs.filter((x) => x.vivant && x.t === j.t && !(m.mode === 'boss' && x.i === m.boss)), poli = la.some((x) => !x.ia), voisin = la.some((x) => !x.ia && (m.mode !== 'rempart' || x.cote === j.cote)), limite = poli ? Math.max(2, Math.floor(14 / la.filter((x) => x.ia).length)) : 22;
  if (poli && !m.vague && m.n < 90) return;
  const miennes = T.tours.filter((t) => t.j === j.i && t.k !== 'canon'), envie = miennes.length < limite ? ENVIES.filter((k) => !interdit(m, k))[miennes.length % ENVIES.filter((k) => !interdit(m, k)).length] : null;
  const haut = miennes.filter((t) => t.n < 4 && t.k !== 'relais').sort((a, b) => b.s.degats / b.s.cadence - a.s.degats / a.s.cadence || a.i - b.i)[Math.floor(alea(m) * 3)];
  if (haut && (!envie || miennes.length > 3 && miennes.length > m.vague * .7 + 3)) { if (j.pieces >= prixHausse(haut, j)) fait('u', haut.i, alea(m) < .5 ? 0 : 1); return; }
  if (!envie || j.pieces < prixDe(envie, j)) return;
  const pris = new Set(T.tours.map((t) => t.x + ',' + t.y)), note = (c) => m.mode === 'rempart' ? c.n[j.cote * 2] + c.n[j.cote * 2 + 1] : c.t, l = P.notes.filter((c) => !pris.has(c.x + ',' + c.y) && note(c) > 1).sort((a, b) => note(b) - note(a) || a.x - b.x || a.y - b.y).slice(voisin ? 6 : 0, voisin ? 12 : 4);
  if (l.length) { const c = tire(m, l); fait('b', envie, c.x, c.y); }
}

/* ---- un pas. ordres : [[joueur, ordre], …], dans l'ordre reçu par le serveur */
export function pas(m, ordres = []) {
  for (const T of m.terrains) if (T.fx.length) T.fx = [];
  for (const [i, o] of ordres) ordonne(m, i, o);
  if (m.fin || m.vitesse === 0) return m;
  m.n++;
  if (m.mode === 'boss') tourBoss(m); else if (m.n >= m.tv || (m.vague && m.tv - m.n > 160 && m.terrains.every((T) => !T.file.length && !T.ennemis.length || T.vies <= 0))) { if (m.n >= m.tv) lance(m); else m.tv = m.n + 160; }
  for (const j of m.joueurs) if (j.ia && j.vivant) pense(m, j);
  for (const T of m.terrains) {
    if (T.vies <= 0) { if (T.ennemis.length) { T.ennemis = []; T.file = []; } continue; }
    if (T.file.length) { const l = T.file.filter((f) => f.q <= m.n); if (l.length) { T.file = T.file.filter((f) => f.q > m.n); for (const f of l) arrive(m, T, f.k, f.c, { de: f.de, elite: f.elite, fort: f.fort }); } }
    avance(m, T); tirent(m, T);
  }
  juge(m); return m;
}
function tourBoss(m) {
  const T = m.terrains[0], s = m.n - m.debut; if (s <= m.pose) return;
  if (m.energie < ENERGIE) m.energie = Math.min(ENERGIE, m.energie + (.055 + s / 90000) * (.62 + .1 * (m.joueurs.length - 1)));
  if (s % 50 === 0) m.joueurs[m.boss].pieces += 11;
  if (s % 90 === 0) { m.vague = Math.floor(s / 190); for (let i = 0; i < 4 + s / 500; i++) T.file.push({ k: s % 180 ? 'spam' : 'bot', c: (s / 90 + i) % 2, q: m.n + i * 8 }); for (const j of m.joueurs) if (j.i !== m.boss) j.pieces += 18 + j.paie * .4; }
  if (s % 600 === 0) for (const j of m.joueurs) if (j.i !== m.boss) propose(m, j);
}
function juge(m) {
  if (m.mode === 'envoyeur') {
    const tombe = m.joueurs.filter((j) => j.vivant && m.terrains[j.t].vies <= 0), reste = m.joueurs.filter((j) => j.vivant).length;
    for (const j of tombe) { j.vivant = 0; j.rang = reste - tombe.length + 1; j.vague = m.vague; j.offre = null; }
    const la = m.joueurs.filter((j) => j.vivant); if (la.length <= 1 || (tombe.length && la.every((j) => j.robot))) { la.sort((a, b) => m.terrains[b.t].vies - m.terrains[a.t].vies || a.i - b.i).forEach((j, i) => { j.rang = i + 1; j.vague = m.vague; }); finit(m); }
  } else if (m.mode === 'boss') {
    const T = m.terrains[0], s = m.n - m.debut; if (s < MANCHE && T.vies > 0) return;
    const B = m.joueurs[m.boss], perdu = T.max - T.vies, tot = T.vies <= 0 ? Math.floor((MANCHE - s) / 60) : 0; B.score += perdu * 5 + tot; B.casse = perdu; for (const j of m.joueurs) if (j !== B) j.score += T.vies * 2 + (T.vies ? 10 : 0);
    m.bilan = { boss: m.boss, vies: T.vies, tot, n: m.n }; m.manche++; if (m.manche >= m.manches) finit(m); else manche(m);
  } else if (m.terrains[0].vies <= 0) finit(m);
}
function finit(m) {
  if (m.mode === 'boss') [...m.joueurs].sort((a, b) => b.score - a.score || a.i - b.i).forEach((j, i, l) => { j.rang = i && l[i - 1].score === j.score ? l[i - 1].rang : i + 1; });
  m.fin = { vague: m.vague, tenu: m.vague > VAGUES, gagnants: m.mode === 'envoyeur' || m.mode === 'boss' ? m.joueurs.filter((j) => j.rang === 1).map((j) => j.i) : m.vague > VAGUES ? m.joueurs.map((j) => j.i) : [] };
}
/* un nombre qui résume l'état : s'il diffère entre le serveur et un navigateur, le navigateur redemande tout */
export function empreinte(m) { let h = m.n * 31 + m.g; for (const j of m.joueurs) h = (h * 33 + j.pieces * 7 + j.stock) | 0; for (const T of m.terrains) { h = (h * 33 + T.vies * 10 + T.tours.length) | 0; for (const e of T.ennemis) h = (h * 33 + Math.round(e.d * 100) + Math.round(e.pv)) | 0; } return h; }
