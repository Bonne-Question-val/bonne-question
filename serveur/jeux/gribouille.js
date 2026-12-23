/* Gribouille : une phrase, un dessin, une phrase... Chaque histoire passe une fois chez chaque joueur, puis on les relit ensemble et on vote.
   p.pages[histoire][etape] : { par, quoi, texte ou traits, vide }. Les joueurs sont désignés par leur rang dans p.joueurs. */
import { PHRASES, TEMPS, dessinPropre, genre, memeIdee, propre } from '../../public/js/jeux/gribouille-commun.js';
const RETARD = 3000, PRESSE = 15_000, LECTURE = 90_000, VOTE = 60_000;   // RETARD : le temps que les feuilles pas finies arrivent
const rang = (p, id) => p.joueurs.findIndex((j) => j.id === id);
const histoireDe = (p, i) => (i - p.etape + p.joueurs.length) % p.joueurs.length;
const change = (p) => { p.version++; };

function debut(c) {
  const la = c.joueurs.map(({ id, nom, avatar }) => ({ id, nom, avatar }));
  for (let i = la.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [la[i], la[k]] = [la[k], la[i]]; }
  const p = { id: Math.random().toString(36).slice(2, 10), joueurs: la, rythme: Object.hasOwn(TEMPS, c.reglage || '') ? c.reglage : 'normal', phase: 'tour', etape: 0, version: 0, pages: la.map(() => []), faits: la.map(() => 0), histoire: 0, page: 0, votes: la.map(() => null), echeance: 0 };
  ouvreTour(p, c); return p;
}
function ouvreTour(p, c) { p.rendus = p.joueurs.map(() => null); p.fin = c.maintenant + TEMPS[p.rythme][genre(p.etape)] * 1000; p.echeance = p.fin + RETARD; change(p); }

function geste(p, id, m, c) {
  const i = rang(p, id); if (i < 0) return;
  if (m.g === 'rend' && p.phase === 'tour') {
    if (m.etape !== p.etape) return;   // arrivé après la fermeture de l'étape
    const quoi = genre(p.etape), page = { par: i, quoi };
    if (quoi === 'dessiner') { page.traits = dessinPropre(m.traits); if (!page.traits) return 'Dessin illisible.'; } else page.texte = propre(m.texte);
    if (!(page.traits || page.texte).length) { if (c.maintenant < p.fin - 1500) return quoi === 'dessiner' ? 'Ta feuille est vide.' : 'Écris quelque chose.'; page.vide = true; }
    p.rendus[i] = page; return avance(p, c);
  }
  if (m.g === 'reprend' && p.phase === 'tour' && c.maintenant < p.fin) { p.rendus[i] = null; return; }
  if (m.g === 'suite' && p.phase === 'lecture') {
    if (id !== c.hote) return 'C’est l’hôte qui tourne les pages.';
    if (m.histoire === p.histoire && m.page === p.page) tourne(p, c);   // sinon : double clic
    return;
  }
  if (m.g === 'vote' && p.phase === 'vote') {
    const page = Object.hasOwn(p.pages, m.histoire) && Object.hasOwn(p.pages[m.histoire], m.etape) && p.pages[m.histoire][m.etape];
    if (page?.quoi !== 'dessiner' || page.vide) return 'Ce dessin n’existe pas.';
    if (page.par === i) return 'Voter pour toi ? Bien tenté.';
    p.votes[i] = [+m.histoire, +m.etape]; return avance(p, c);
  }
}
/* passe à la suite si plus personne n'est attendu */
function avance(p, c) {
  const la = new Set(c.presents), absent = (j) => !la.has(j.id);
  if (p.phase === 'tour') {
    const attendus = p.joueurs.filter((j, i) => !p.rendus[i]);
    if (!attendus.length) fermeTour(p, c);
    else if (attendus.every(absent) && p.fin > c.maintenant + PRESSE) { p.fin = c.maintenant + PRESSE; p.echeance = p.fin + RETARD; }
  } else if (p.phase === 'vote' && p.joueurs.every((j, i) => p.votes[i] || absent(j))) compte(p);
}
function minuteur(p, c) { if (p.phase === 'tour') fermeTour(p, c); else if (p.phase === 'lecture') tourne(p, c); else if (p.phase === 'vote') compte(p); }

function fermeTour(p, c) {
  const quoi = genre(p.etape);
  p.joueurs.forEach((j, i) => {
    const pages = p.pages[histoireDe(p, i)], faite = p.rendus[i];
    if (faite && !faite.vide) { pages.push(faite); p.faits[i]++; return; }
    pages.push({ par: i, quoi, vide: true, ...(quoi === 'dessiner' ? { traits: [] } : { texte: quoi === 'ecrire' ? PHRASES[Math.floor(Math.random() * PHRASES.length)] : pages[p.etape - 2].texte }) });   // rien rendu : l'histoire continue quand même
  });
  p.rendus = [];
  if (++p.etape < p.joueurs.length) return ouvreTour(p, c);
  p.phase = 'lecture'; p.echeance = c.maintenant + LECTURE; change(p);
}
function tourne(p, c) {
  const n = p.joueurs.length; change(p); p.echeance = c.maintenant + LECTURE;
  if (++p.page < n) return;
  p.page = 0; if (++p.histoire < n) return;
  p.histoire = p.page = n - 1; p.phase = 'vote'; p.fin = p.echeance = c.maintenant + VOTE;
  if (!p.pages.flat().some((x) => x.quoi === 'dessiner' && !x.vide)) compte(p);   // rien à départager
}
/* « Picasso » : le joueur suivant a retrouvé la phrase en voyant le dessin */
const reconnu = (pages, k) => !!pages[k + 1] && !pages[k].vide && !pages[k + 1].vide && memeIdee(pages[k - 1].texte, pages[k + 1].texte);
function compte(p) {
  const voix = {}, badges = p.joueurs.map(() => []); p.gagnants = [];
  for (const v of p.votes) if (v) voix[v.join('-')] = (voix[v.join('-')] || 0) + 1;
  const max = Math.max(0, ...Object.values(voix));
  p.pages.forEach((pages, h) => pages.forEach((x, k) => {
    if (x.quoi !== 'dessiner') return;
    if (max && voix[h + '-' + k] === max) p.gagnants.push({ histoire: h, etape: k, par: x.par });
    if (reconnu(pages, k) && !badges[x.par].length) badges[x.par].push('picasso');
  }));
  p.phase = 'fin'; p.voix = voix; p.echeance = 0; change(p);
  p.resultats = p.joueurs.map((j, i) => ({ joueur: j.id, gagne: p.gagnants.some((g) => g.par === i), badges: badges[i], records: {} })).filter((r, i) => p.faits[i]);   // qui n'a rien fait de la partie ne marque rien
}

/* Les dessins sont lourds : chacun ne reçoit que la page qui vient de se tourner, ou tout ce qui est déjà lu s'il revient (c.complet).
   Le numéro de version dit à la page si l'étape a changé depuis la dernière vue. */
function vue(p, id, c) {
  const i = rang(p, id), la = new Set(c.presents), n = p.joueurs.length;
  const v = { id: p.id, phase: p.phase, version: p.version, moi: i, hote: id === c.hote, nomHote: p.joueurs.find((j) => j.id === c.hote)?.nom || '', etape: p.etape, fin: p.fin, maintenant: c.maintenant, rythme: p.rythme, histoire: p.histoire, page: p.page,
    joueurs: p.joueurs.map((j, k) => ({ ...j, la: la.has(j.id), rendu: !!(p.phase === 'vote' ? p.votes[k] : p.rendus[k]) })) };
  if (p.phase === 'tour') { if (p.etape && i >= 0 && (c.complet || !p.rendus.some(Boolean))) { const { texte, traits, vide } = p.pages[histoireDe(p, i)][p.etape - 1]; v.sujet = { texte, traits, vide }; } return v; }
  v.pages = [];
  if (c.complet || p.phase === 'lecture') for (let h = c.complet ? 0 : p.histoire; h <= p.histoire; h++) for (let k = c.complet ? 0 : p.page; k < (h < p.histoire ? n : p.page + 1); k++) v.pages.push({ histoire: h, etape: k, ...p.pages[h][k], reconnu: k > 1 && k % 2 === 0 && reconnu(p.pages[h], k - 1) });
  if (p.phase === 'vote') v.vote = p.votes[i];
  if (p.phase === 'fin') Object.assign(v, { gagnants: p.gagnants, voix: p.voix });
  return v;
}
export default { debut, geste, minuteur, presence: avance, vue };
