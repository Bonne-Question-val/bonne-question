/* Les règles de Câble rouge. Un joueur a la machine, l'autre la notice, et l'on échange à chaque machine. La notice est tirée au hasard à chaque partie :
   l'apprendre par cœur ne sert à rien. Chacun ne reçoit que sa moitié, et les bonnes réponses ne quittent jamais le serveur.
   p : phase (avant, jeu, fin), n (rang de la machine), m (la machine), fin (heure où elle explose), passe (temps joué, en ms). */
import { CHIFFRES, CONDITIONS, COTE, COULEURS, COUPES, EPREUVES, ERREURS, FAMILLES, MACHINES, RYTHMES, SENS, SYMBOLES, VOYANTS, ZONES, aiguille, temps, vaut, voisine, zone } from '../../public/js/jeux/cable-commun.js';
const PRET = 60_000, ABSENT = 45_000;
const hasard = (n) => Math.floor(Math.random() * n), un = (l) => l[hasard(l.length)], suite = (n) => Array.from({ length: n }, (_, i) => i);
const melange = (l) => { const o = [...l]; for (let i = o.length - 1; i > 0; i--) { const k = hasard(i + 1); [o[i], o[k]] = [o[k], o[i]]; } return o; };

/* ---- la notice */
function regles() {
  const [a, b, c] = melange(COULEURS), rang = () => ['rang', hasard(4)];
  const l = [
    { si: ['deux', a], coupe: [un(['debutDe', 'finDe']), a] }, { si: ['rayes'], coupe: [un(['debutRaye', 'finRaye'])] }, { si: ['aucun', b], coupe: un([['fin'], rang()]) },
    { si: ['premier', c], coupe: un([['finDe', c], rang()]) }, { si: un([['impair'], ['pair'], ['voyant', hasard(3)], ['eteint', hasard(3)]]), coupe: un([['fin'], rang()]) }, { si: ['nombre', 4 + hasard(3)], coupe: rang() },
  ];
  return [...melange(l).slice(0, 4), { coupe: un([['fin'], rang()]) }];
}
/* les cases que l'on peut atteindre depuis k, avec leur distance */
function chemins(plan, k) { const d = { [k]: 0 }, file = [k]; for (const x of file) for (const s of SENS) { const v = voisine(x, s); if (v >= 0 && !(v in d) && v !== plan.plante && !plan.pieges.includes(v)) { d[v] = d[x] + 1; file.push(v); } } return d; }
const departs = (plan) => suite(COTE * COTE).filter((k) => k !== plan.plante && !plan.pieges.includes(k)).flatMap((k) => Object.entries(chemins(plan, k)).filter(([, d]) => d >= 5).map(([v]) => [k, +v]));
function plans() { return melange(suite(COTE * COTE)).slice(0, 3).map((plante) => { for (;;) { const plan = { plante, pieges: melange(suite(COTE * COTE).filter((k) => k !== plante)).slice(0, 9).sort((a, b) => a - b) }; if (departs(plan).length > 3) return plan; } }); }
function notice() {
  const familles = melange(FAMILLES).slice(0, 4), mots = {};
  const tous = familles.flat(), famille = (m) => familles.find((f) => f.includes(m)); let cibles; do cibles = melange(tous); while (tous.some((m, i) => famille(m) === famille(cibles[i]))); tous.forEach((m, i) => { mots[m] = cibles[i]; });
  const conditions = melange([['pair'], ['grand'], ['chiffre', hasard(10)], ['allumes'], ...suite(3).map((i) => [un(['voyant', 'eteint']), i])]).slice(0, 5);
  const code = melange([['allumes'], ['nombre'], ['serie', 0], ['serie', 1 + hasard(2)], ['serie', 3], ['max'], ['min'], ['fixe', hasard(10)]]).slice(0, 3);
  return { cables: regles(), symboles: { ordre: melange(suite(SYMBOLES)), envers: un(['pair', 'impair']) }, jauge: COULEURS.map(() => melange(suite(ZONES)).slice(0, VOYANTS.length).map((z) => z + 1)), leviers: conditions, mots: { familles, table: mots }, cadenas: code, sol: plans() };
}

/* ---- la machine. Ce qui commence par « _ » reste sur le serveur */
const cables = () => suite(4 + hasard(3)).map(() => ({ c: un(COULEURS), r: Math.random() < .35 }));
const bonneRegle = (l, f) => l.findIndex((r) => !r.si || vaut(CONDITIONS, r.si, f));
const FAIT = {
  cables(n, f) { const vise = hasard(n.cables.length); let l; for (let i = 0; i < 300; i++) { l = cables(); if (bonneRegle(n.cables, { ...f, cables: l }) === vise) break; } return { cables: l, coupes: [] }; },   // sinon les premières règles serviraient presque toujours
  symboles: () => ({ touches: melange(suite(SYMBOLES)).slice(0, 4), appuis: [] }),
  jauge: (n, f, t) => ({ couleur: hasard(4), signe: hasard(3), depart: t - hasard(8000) }),
  leviers(n, f) { const bon = n.leviers.map((c) => vaut(CONDITIONS, c, f)); let pos; do pos = bon.map(() => Math.random() < .5); while (pos.join() === bon.join()); return { pos }; },
  mots: (n) => ({ tour: 0, ...ecran(n) }),
  cadenas: () => ({}),
  sol(n) { const _plan = hasard(3), [moi, sortie] = un(departs(n.sol[_plan])); return { _plan, plante: n.sol[_plan].plante, moi, sortie }; },
};
function ecran(n, avant) { const mot = un(Object.keys(n.mots.table).filter((m) => m !== avant)), bon = n.mots.table[mot], f = n.mots.familles.find((x) => x.includes(bon)); return { mot, choix: melange([...f, ...melange(n.mots.familles.filter((x) => x !== f).flat()).slice(0, 6 - f.length)]) }; }
function pioche(p, nb) { const l = []; while (l.length < nb) { if (!p.sac.length) p.sac = melange(Object.keys(EPREUVES)); const i = p.sac.findIndex((x) => !l.includes(x)); if (i < 0) p.sac = melange(Object.keys(EPREUVES)); else l.push(...p.sac.splice(i, 1)); } return l; }
function construit(p, quoi) { p.m = { k: ++p.numero, serie: suite(4).map(() => hasard(10)).join(''), voyants: VOYANTS.map(() => Math.random() < .5), quoi, epreuves: [] }; p.erreurs = 0; }

const nouveau = (p, o) => { p.signal = { n: (p.signal?.n || 0) + 1, ...o }; };
function debut(c) {
  const p = { id: Math.random().toString(36).slice(2, 10), joueurs: c.joueurs.map(({ id, nom, avatar }) => ({ id, nom, avatar })), rythme: Object.hasOwn(RYTHMES, c.reglage || '') ? c.reglage : 'normal', notice: notice(), sac: melange(Object.keys(EPREUVES).filter((x) => x !== 'cables')), numero: 0, n: 0, premier: hasard(2), passe: 0, echeance: 0 };
  p.secours = p.rythme === 'expert' ? 0 : 1; avant(p, c, ['cables']); return p;
}
function avant(p, c, quoi) { construit(p, quoi || pioche(p, MACHINES[p.n])); Object.assign(p, { phase: 'avant', prets: [], pause: null, fin: 0, echeance: c.maintenant + PRET }); }
function commence(p, c) {
  const { m, notice: n } = p, f = faits(p); m.epreuves = m.quoi.map((q) => ({ q, fait: false, ...FAIT[q](n, f, c.maintenant) }));
  p.phase = 'jeu'; p.depart = c.maintenant; p.fin = p.echeance = c.maintenant + temps(m.quoi.length, p.rythme) * 1000; presence(p, c);
}
const faits = (p) => ({ serie: p.m.serie, voyants: p.m.voyants, nombre: p.m.quoi.length });
const operateur = (p) => p.joueurs[(p.premier + p.n) % 2].id;

/* ---- les épreuves : rend vrai (réussie), faux (erreur), ou rien (à suivre, ou geste sans effet) */
const entier = (v, n) => Number.isInteger(v) && v >= 0 && v < n;
const JOUE = {
  cables(x, m, n, f) { if (!entier(m.v, x.cables.length) || x.coupes.includes(m.v)) return; x.coupes.push(m.v); const g = { ...f, cables: x.cables }; return m.v === vaut(COUPES, n.cables[bonneRegle(n.cables, g)].coupe, g); },
  symboles(x, m, n, f) { if (!x.touches.includes(m.v) || x.appuis.includes(m.v)) return; const place = (s) => n.symboles.ordre.indexOf(s) * (vaut(CONDITIONS, [n.symboles.envers], f) ? -1 : 1), reste = x.touches.filter((s) => !x.appuis.includes(s)).sort((a, b) => place(a) - place(b)); if (reste[0] !== m.v) return false; x.appuis.push(m.v); return x.appuis.length === 4 || undefined; },
  /* la page dit à quelle heure on a appuyé : le trajet du message ne doit pas faire rater */
  jauge(x, m, n, f, t) { const h = Number.isFinite(m.v) ? Math.min(t + 500, Math.max(t - 2500, m.v)) : t; return zone(aiguille(h, x.depart)) === n.jauge[x.couleur][x.signe]; },
  leviers(x, m, n, f) { if (!Array.isArray(m.v) || m.v.length !== 5) return; x.pos = m.v.map(Boolean); return n.leviers.every((c, i) => vaut(CONDITIONS, c, f) === x.pos[i]); },
  mots(x, m, n) { if (!x.choix.includes(m.v)) return; if (n.mots.table[x.mot] !== m.v) return false; if (++x.tour === 2) return true; Object.assign(x, ecran(n, x.mot)); },
  cadenas(x, m, n, f) { if (!Array.isArray(m.v) || m.v.length !== 3) return; return n.cadenas.every((c, i) => vaut(CHIFFRES, c, f) === m.v[i]); },
  sol(x, m, n) { const v = voisine(x.moi, m.v); if (v < 0 || v === x.plante) return; if (n.sol[x._plan].pieges.includes(v)) return false; x.moi = v; return v === x.sortie || undefined; },
};
function geste(p, id, m, c) {
  if (m.k !== p.m.k || !p.joueurs.some((j) => j.id === id)) return;   // geste parti avant que la machine change
  if (m.g === 'pret' && p.phase === 'avant') { if (!p.prets.includes(id)) p.prets.push(id); if (c.essai || p.joueurs.every((j) => p.prets.includes(j.id))) commence(p, c); return; }
  if (m.g !== 'joue' || p.phase !== 'jeu' || p.pause || c.maintenant >= p.fin) return;
  if (id !== operateur(p) && !c.essai) return 'C’est l’autre qui a la machine.';
  const x = entier(m.i, p.m.epreuves.length) && p.m.epreuves[m.i]; if (!x || x.fait) return;
  const r = JOUE[x.q](x, m, p.notice, faits(p), c.maintenant);
  if (r) { x.fait = true; nouveau(p, { quoi: 'fait', i: m.i }); if (p.m.epreuves.every((y) => y.fait)) reussie(p, c); }
  if (r === false) { p.erreurs++; nouveau(p, { quoi: 'erreur', i: m.i }); if (p.erreurs >= ERREURS) explose(p, c, 'Trois erreurs, et boum.'); }
}
function compte(p, c) { const t = Math.min(c.maintenant, p.fin) - p.depart; p.passe += t; return t; }
function reussie(p, c) { const t = compte(p, c); p.avant = { quoi: 'reussie', temps: t }; nouveau(p, { quoi: 'reussie' }); if (++p.n === MACHINES.length) return finit(p, c, true); avant(p, c); }
function explose(p, c, raison) {
  compte(p, c); p.avant = { quoi: 'explose', raison }; nouveau(p, { quoi: 'explose' });
  if (!p.secours) return finit(p, c, false);
  p.secours--; avant(p, c, p.m.quoi);   // la machine de rechange : mêmes épreuves, tout le reste change
}
function finit(p, c, gagne) {
  Object.assign(p, { phase: 'fin', echeance: 0, pause: null, gagne });
  p.resultats = p.joueurs.filter((j) => c.presents.includes(j.id)).map((j) => ({ joueur: j.id, gagne, records: gagne ? { temps: Math.round(p.passe / 1000) } : {} }));
}
function minuteur(p, c) {
  if (p.phase === 'avant') { if (p.joueurs.every((j) => c.presents.includes(j.id))) return commence(p, c); p.avant = { quoi: 'parti' }; return finit(p, c, false); }
  if (p.phase !== 'jeu') return;
  if (p.pause) { p.avant = { quoi: 'parti' }; return finit(p, c, false); }
  explose(p, c, 'Le temps est écoulé.');
}
/* quelqu'un perd sa connexion : le temps s'arrête, et la partie finit s'il ne revient pas */
function presence(p, c) {
  if (p.phase !== 'jeu') return; const tous = p.joueurs.every((j) => c.presents.includes(j.id)), t = c.maintenant;
  if (!tous && !p.pause) { p.pause = { le: t }; p.echeance = t + ABSENT; }
  else if (tous && p.pause) { const d = t - p.pause.le; p.pause = null; p.fin += d; p.depart += d; for (const x of p.m.epreuves) if (x.depart) x.depart += d; p.echeance = p.fin; }
}

const montre = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => k[0] !== '_'));
function vue(p, id, c) {
  const op = operateur(p), role = id === op ? 'machine' : 'notice', enJeu = p.phase === 'jeu';
  return { id: p.id, phase: p.phase, role, essai: c.essai || undefined, k: p.m.k, n: Math.min(p.n, MACHINES.length - 1), nombre: p.m.quoi.length, faites: p.m.epreuves.filter((x) => x.fait).length, temps: temps(p.m.quoi.length, p.rythme), fin: p.fin, erreurs: p.erreurs, secours: p.secours, passe: p.passe, avant: p.avant, signal: p.signal, gagne: p.gagne,
    pause: p.pause ? { le: p.pause.le } : null, echeance: p.echeance, joueurs: p.joueurs.map((j) => ({ ...j, moi: j.id === id, op: j.id === op, la: c.presents.includes(j.id), pret: !!p.prets?.includes(j.id) })),
    machine: enJeu && (c.essai || role === 'machine') ? { serie: p.m.serie, voyants: p.m.voyants, epreuves: p.m.epreuves.map(montre) } : undefined, notice: enJeu && (c.essai || role === 'notice') ? p.notice : undefined };
}
export default { debut, geste, minuteur, presence, vue };
