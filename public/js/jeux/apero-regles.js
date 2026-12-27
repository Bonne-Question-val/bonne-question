/* Les règles d'Apéro Party, un jeu à boire de NEON GAMES repris ici pour se jouer à plusieurs sur un seul téléphone. Rien ne passe par le serveur, ni compte ni points.
   p : noms, reg (réglages), vues (questions déjà passées, la plus ancienne d'abord), file (à qui le tour), jeu, x (l'état du jeu en cours). Tout est en JSON : la page le garde dans le navigateur. */
import { BORNES, JEUX_APERO, NIVEAUX, REGLAGES } from './apero-commun.js';
import { QUESTIONS } from './apero-questions.js';

const hasard = (n) => Math.floor(Math.random() * n), un = (l) => l[hasard(l.length)];
const melange = (l) => { const o = [...l]; for (let i = o.length - 1; i > 0; i--) { const j = hasard(i + 1); [o[i], o[j]] = [o[j], o[i]]; } return o; };
const cartes = () => melange(Array.from({ length: 52 }, (_, i) => i));

/* chaque question a une clé tirée de son texte : ajouter une question ne dérange pas celles déjà vues */
const cle = (s) => { let h = 5381; for (const x of s) h = (h * 33 ^ x.codePointAt(0)) >>> 0; return h.toString(36); };
const TOUTES = Object.entries(QUESTIONS).flatMap(([type, ns]) => Object.entries(ns).flatMap(([niv, l]) => l.map((t) => ({ type, niv, t, id: cle(type + t) }))));
export const PAR_ID = Object.fromEntries(TOUTES.map((q) => [q.id, q]));
/* le paquet : au hasard celles jamais vues, sans deux fois le même jeu de suite au Méli-mélo ; puis les autres, la plus ancienne d'abord */
export function paquet(jeu, niv, vues) {
  const bonne = (q) => q && (jeu === 'mix' || q.type === jeu) && niv.includes(q.niv), vu = new Set(vues), o = []; let avant = -1;
  const piles = Object.keys(QUESTIONS).map((t) => melange(TOUTES.filter((q) => q.type === t && bonne(q) && !vu.has(q.id)).map((q) => q.id)));
  while (piles.some((l) => l.length)) { const c = piles.map((_, i) => i).filter((i) => piles[i].length), i = un(c.length > 1 ? c.filter((x) => x !== avant) : c); o.push(piles[i].shift()); avant = i; }
  return [...o, ...vues.filter((id) => bonne(PAR_ID[id]))];
}

/* au hasard, mais chacun passe une fois avant que quelqu'un repasse, et jamais deux fois de suite */
function tour(p, dernier) {
  if (!p.file.length) { p.file = melange(p.noms); if (p.file[0] === dernier && p.file.length > 1) p.file.push(p.file.shift()); }
  return p.file.shift();
}
/* un nombre de gorgées ; 0 : cul sec */
const penalite = ({ min, max, cul }) => hasard(100) < cul ? 0 : min + hasard(max - min + 1);

function pioche(p) {
  const x = p.x; if (!x.paquet.length) x.paquet = paquet(p.jeu, p.reg.niv, p.vues);
  x.q = x.paquet.shift(); x.pen = penalite(p.reg); x.n++; if (PAR_ID[x.q].type === 'truth') x.qui = tour(p, x.qui);
  p.vues = [...p.vues.filter((id) => id !== x.q), x.q];
}
/* L'autoroute : une carte de départ, puis n cartes à deviner. Se tromper à la carte 3 coûte 3 gorgées. Au milieu, un péage : 1 gorgée pour tout le monde, erreur ou pas.
   i : la carte à deviner. peage : 'avant', 'ici' (il faut payer pour continuer) ou 'paye'. ratees : les cartes ratées depuis le départ. gorgees : le total, gardé même quand on repart du début */
const DEPART = () => ({ paquet: cartes(), i: 1, rate: false, fini: false, dernier: null, peage: 'avant', ratees: [] });
export const milieu = (n) => Math.floor(n / 2);
const autoroute = (p, qui) => ({ qui, n: p.reg.n, faux: 0, gorgees: 0, ...DEPART() });

export const neuve = () => ({ noms: [], reg: structuredClone(REGLAGES), vues: [], file: [], jeu: '', x: null });
/* une partie relue dans le navigateur : on ne garde que ce qui tient debout */
export function relue(o) {
  const p = neuve(); if (!o || typeof o !== 'object') return p; const r = o.reg || {};
  p.noms = noms(Array.isArray(o.noms) ? o.noms : []); if (Array.isArray(o.vues)) p.vues = [...new Set(o.vues)].filter((x) => typeof x === 'string' && Object.hasOwn(PAR_ID, x));
  const niv = Object.keys(NIVEAUX).filter((n) => r.niv?.includes?.(n)); if (niv.length) p.reg.niv = niv; p.reg.reprise = r.reprise === true;
  for (const [k, [mini, maxi]] of Object.entries(BORNES)) if (Number.isInteger(r[k]) && r[k] >= mini && r[k] <= maxi) p.reg[k] = r[k]; p.reg.max = Math.max(p.reg.min, p.reg.max);
  return p;
}
/* des noms propres : courts, sans vide ni doublon */
export const noms = (l) => { const vus = new Set(); return l.map((n) => String(n).trim().slice(0, 16)).filter((n) => n && !vus.has(n.toLowerCase()) && vus.add(n.toLowerCase())).slice(0, 20); };

export const GESTES = {
  joueurs(p, l) { p.noms = noms(l); p.file = []; p.jeu = ''; p.x = null; },
  niveau(p, n) {
    const l = p.reg.niv.includes(n) ? p.reg.niv.filter((x) => x !== n) : [...p.reg.niv, n]; if (!l.length) return 'Garde au moins un niveau.';
    p.reg.niv = l; if (p.x?.q) p.x.paquet = paquet(p.jeu, l, p.vues);   // en pleine partie : la question affichée reste, la suite change
  },
  regle(p, k, v) { const [mini, maxi] = BORNES[k], r = p.reg; r[k] = Math.min(maxi, Math.max(mini, v)); if (k === 'min') r.max = Math.max(r.max, r.min); if (k === 'max') r.min = Math.min(r.min, r.max); },
  reprise(p) { p.reg.reprise = !p.reg.reprise; },
  menu(p) { p.jeu = ''; p.x = null; },
  lance(p, jeu) {
    if (!Object.hasOwn(JEUX_APERO, jeu)) return; p.jeu = jeu;
    if (jeu === 'bus') p.x = autoroute(p, tour(p)); else if (jeu === 'rois') p.x = { paquet: cartes(), i: 0, rois: 0, par: null, qui: tour(p) }; else if (jeu === 'roulette') p.x = { n: 0, qui: null };
    else { p.x = { paquet: [], n: 0, qui: null }; pioche(p); }
  },
  suivant: pioche,
  parie(p, plus) {
    const x = p.x; if (x.fini || x.rate || x.peage === 'ici') return;
    const avant = x.paquet[x.i - 1] % 13, ici = x.paquet[x.i] % 13, juste = plus ? ici > avant : ici < avant;
    x.dernier = { juste, pen: juste ? 0 : x.i }; if (!juste) { x.faux++; x.gorgees += x.i; x.ratees.push(x.i); }
    x.rate = !juste && p.reg.reprise; if (!x.rate && x.i === milieu(x.n)) x.peage = 'ici'; x.i++; x.fini = x.i > x.n && !x.rate;
  },
  paye(p) { const x = p.x; if (x.peage !== 'ici') return; x.peage = 'paye'; x.gorgees++; x.dernier = null; },
  depart(p) { const x = p.x; if (x.fini) p.x = autoroute(p, tour(p, x.qui)); else if (x.rate) Object.assign(x, DEPART()); },
  tire(p) { const x = p.x; if (x.i >= 52) Object.assign(x, { paquet: cartes(), i: 0, rois: 0 }); if (x.paquet[x.i++] % 13 === 12) x.rois++; x.par = x.qui; x.qui = p.noms[(p.noms.indexOf(x.qui) + 1) % p.noms.length]; },
  tourne(p) { const x = p.x; x.qui = un(p.noms); x.pen = penalite(p.reg); x.n++; },
};
