/* Les règles de Mutinerie. Tout se décide ici : qui est mutin, qui voit qui, qui peut éliminer. Le navigateur n'apprend que ce que son joueur a le droit de savoir.
   Jeu « direct » (voir README) : les déplacements arrivent par recoit(), tic() fait avancer le temps dix fois par seconde, instant() dit ce que chacun voit bouger.
   p : phase (prepa, annonce, jeu, reunion, exil, fin), fin (heure de fin de la phase), j (les joueurs, par identifiant), corps (les épaves), sab (le sabotage en cours). */
import { ACCUEIL, CHANCES, MAPS, PORTEE, PORTEE_VOIX, PRES, REGLES, ROLES, TRAPPE, VISION, VITESSE, avance, carte, dedans, maxMutins, passe, regleValable, salleDe, trajet, voit } from '../../public/js/jeux/mutinerie/commun.js';
import { COULEURS, tenueValable } from '../../public/js/jeux/mutinerie/tenues.js';

const S = 1000, ANNONCE = 6.5 * S, CRITIQUE = 45 * S, REPOS_SABOTAGE = 25 * S, REPOS_PORTES = 30 * S, ABSENCE = 20 * S, DEPOUILLE = 6 * S, EXIL = 6.5 * S, CACHE = 200 * S, FINALE = 45 * S;
const hasard = (n) => Math.floor(Math.random() * n), melange = (l) => { const o = [...l]; for (let i = o.length - 1; i > 0; i--) { const k = hasard(i + 1); [o[i], o[k]] = [o[k], o[i]]; } return o; };
const loin = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), cle = () => 1 + hasard(1e6), arrondi = (v) => Math.round(v * 100) / 100;
const liste = (p) => p.ordre.map((id) => p.j[id]), vivants = (p) => liste(p).filter((x) => x.vivant), fermees = (p) => Object.keys(p.portes);
const laCarte = (p) => carte(p.phase === 'prepa' ? ACCUEIL[p.carte] : p.carte), poste = (c, id) => c.postes.find((x) => x.id === id), pres = (j, x) => !!x && loin(j, x) <= PRES;
const cache = (p) => p.regles.mode === 'cache', critique = (p) => p.sab && (p.sab.type === 'tenir' || p.sab.type === 'codes'), radio = (p) => p.sab?.type === 'radio';
const camp = (j) => j.mutin ? 'mutins' : 'equipage';

function place(p, c) { const d = carte(p.phase === 'prepa' ? ACCUEIL[p.carte] : p.carte).departs; melange(liste(p)).forEach((j, i) => { [j.x, j.z] = d[i % d.length]; Object.assign(j, { f: j.f + 1, m: 0, marge: 1, vu: c.maintenant, trappe: null, ecran: '' }); }); }
const neuf = (x, i) => ({ id: x.id, i, nom: x.nom, tenue: tenueValable({ couleur: COULEURS[i % COULEURS.length][0] }), niveau: 1 + (x.parties || 0), x: 0, z: 0, d: 0, m: 0, k: cle(), f: 0, marge: 1, vu: 0, vivant: true, absent: 0, ecran: '', trappe: null });

function commence(p, c) {
  p.ordre = p.ordre.filter((id) => c.presents.includes(id)); for (const id in p.j) if (!p.ordre.includes(id)) delete p.j[id];
  liste(p).forEach((j, i) => { j.i = i; });
  const r = p.regles, n = p.ordre.length, m = carte(p.carte), nb = Math.min(r.mutins, maxMutins(n)), voeux = c.essai ? p.voeux : {}, tous = melange(p.ordre);
  tous.sort((a, b) => { const v = (id) => { const w = voeux[id]; return !w ? 1 : w === 'mutins' || ROLES[w]?.camp === 'mutins' ? 0 : 2; }; return v(a) - v(b); });
  tous.forEach((id, i) => Object.assign(p.j[id], { mutin: i < nb, role: null, vivant: true, connu: false, parti: false, taches: [], faites: 0, tue: 0, pret: 0, actif: 0, cible: null, protege: 0, deguise: null, urgences: r.urgences, elims: 0, votes: 0, soupcon: 0, scan: 0, dernier: 0, k: cle() }));
  if (r.mode === 'classique') for (const cote of ['equipage', 'mutins']) {
    const eux = melange(liste(p).filter((j) => camp(j) === cote)), roles = melange(Object.keys(ROLES).filter((k) => k !== 'ange' && ROLES[k].camp === cote && (k !== 'mecano' || r.trappes)));
    for (const j of eux) if (ROLES[voeux[j.id]]?.camp === cote && voeux[j.id] !== 'ange') { j.role = voeux[j.id]; roles.splice(roles.indexOf(j.role), 1); }
    for (const k of roles) if (hasard(100) < r.roles[k]) { const j = eux.find((x) => !x.role); if (j) j.role = k; }
  }
  /* les missions : les mêmes communes pour tous, le reste au hasard. Un mutin reçoit une fausse liste */
  const par = (l) => melange(m.taches.filter((t) => t.l === l)), donne = (t) => ({ t: t.id, e: t.hasard ? melange(t.e.map((_, i) => i)).slice(0, t.hasard) : t.e.map((_, i) => i), n: 0 });
  const communes = par('commune').slice(0, r.communes), nbT = r.communes + r.longues + r.courtes;
  for (const j of liste(p)) j.taches = [...communes, ...par('longue').slice(0, r.longues), ...par('courte').slice(0, nbT ? r.courtes : 1)].map(donne);
  Object.assign(p, { phase: 'annonce', fin: c.maintenant + ANNONCE, corps: [], sab: null, portes: {}, pretSab: 0, pretPortes: {}, messages: [], reunion: null, exil: null, alerte: null, depart: c.maintenant });
  place(p, c);
}
function joue(p, c, premiere) {
  const t = c.maintenant, r = p.regles; Object.assign(p, { phase: 'jeu', fin: 0, corps: [], reunion: null, exil: null, alerte: null, repos: t + r.repos * S, pretSab: t + 15 * S, portes: {}, pretPortes: {} });
  if (cache(p)) { p.fin = t + CACHE; p.finale = false; }
  for (const j of liste(p)) { j.tue = t + (premiere ? Math.min(12, r.attente) : r.attente) * S; j.pret = t + 10 * S; j.actif = 0; j.cible = null; j.protege = 0; if (j.deguise) { j.deguise = null; j.k = cle(); } }
  place(p, c);
}

/* ---- fin de partie */
function bilan(p, c) {
  if (p.phase === 'fin') return; const v = vivants(p), m = v.filter((j) => j.mutin).length, e = v.length - m, fini = avancement(p);
  if (!m) return termine(p, c, 'equipage', 'Tous les mutins sont hors jeu.');
  const aTrois = p.ordre.length < 4;   // à trois, pour essayer : la première élimination ne finit pas la partie, il faut avoir tout le monde
  if (cache(p) || aTrois ? !e : m >= e) return termine(p, c, 'mutins', cache(p) ? 'Tout le monde a été trouvé.' : aTrois ? 'Il ne reste plus personne dans l’équipage.' : 'Les mutins sont aussi nombreux que l’équipage.');
  if (!cache(p) && fini[1] && fini[0] >= fini[1]) termine(p, c, 'equipage', 'Toutes les missions sont faites.');
}
function termine(p, c, qui, raison) {
  Object.assign(p, { phase: 'fin', fin: 0, sab: null, portes: {}, gagnants: qui, raison });
  p.resultats = liste(p).map((j) => { const gagne = camp(j) === qui && !j.parti; return { joueur: j.id, gagne, records: { ...(j.mutin ? { eliminations: j.elims } : { votes: j.votes }) }, badges: gagne && j.mutin && !j.soupcon && j.vivant && !cache(p) ? ['mutin'] : [] }; });
}
const etapes = (j) => j.taches.reduce((a, t) => a + t.e.length, 0), avancement = (p) => liste(p).filter((j) => !j.mutin && !j.parti).reduce(([a, b], j) => [a + j.taches.reduce((s, t) => s + t.n, 0), b + etapes(j)], [0, 0]);

/* ---- réunions */
function reunit(p, c, j, corps) {
  const t = c.maintenant; for (const x of liste(p)) if (!x.vivant) x.connu = true;
  p.reunion = { par: j.i, corps: corps ? corps.i : null, etape: 'debat', votes: {}, morts: p.corps.filter((x) => !x.dit).map((x) => x.i), indices: {} };
  if (corps && j.role === 'enqueteur' && j.vivant) { const q = p.j[corps.par], claire = ['blanc', 'jaune', 'cyan', 'rose', 'menthe', 'orange'].includes(q?.tenue.couleur); p.reunion.indices[j.id] = `Éliminé il y a ${Math.round((t - corps.t) / S)} secondes, par un robot de couleur ${claire ? 'claire (blanc, jaune, orange, cyan, rose, menthe)' : 'foncée (rouge, bleu, vert, violet, gris, marron)'}.`; }
  p.phase = 'reunion'; p.fin = t + (4 + p.regles.debat) * S; if (critique(p)) p.sab = null; p.portes = {}; p.corps = []; p.alerte = null;
  for (const x of liste(p)) { x.scan = 0; x.actif = 0; x.cible = null; x.protege = 0; if (x.deguise) { x.deguise = null; x.k = cle(); } } place(p, c);
}
function depouille(p, c) {
  const n = {}, r = p.reunion; for (const v of Object.values(r.votes)) n[v] = (n[v] || 0) + 1;
  for (const [id, v] of Object.entries(r.votes)) if (v !== 'passe') { const x = liste(p)[v]; x.soupcon++; if (x.mutin && !p.j[id].mutin) p.j[id].votes++; }
  const max = Math.max(0, ...Object.values(n)), tete = Object.keys(n).filter((k) => n[k] === max); r.sorti = max && tete.length === 1 && tete[0] !== 'passe' ? +tete[0] : null; r.egalite = tete.length > 1; r.etape = 'resultat'; p.fin = c.maintenant + DEPOUILLE;
}
const tousVote = (p, c) => vivants(p).every((j) => p.reunion.votes[j.id] !== undefined || !c.presents.includes(j.id));
function expulse(p, c) { const r = p.reunion, j = r.sorti === null ? null : liste(p)[r.sorti]; if (j) { j.vivant = false; j.connu = true; j.mortLe = c.maintenant; } p.exil = { i: r.sorti, egalite: r.egalite, mutin: j && p.regles.confirme ? j.mutin : null, restent: p.regles.confirme ? vivants(p).filter((x) => x.mutin).length : null }; p.phase = 'exil'; p.fin = c.maintenant + EXIL; }

/* ---- dans la map */
const peutPasser = (p, j) => p.regles.trappes && (j.mutin && !cache(p) || j.role === 'mecano' && j.vivant);
function elimine(p, c, j, v) {
  const t = c.maintenant; v.vivant = false; v.mortLe = t; v.par = j.i; v.scan = 0; v.actif = 0; v.ecran = ''; v.trappe = null; j.elims++;
  j.tue = t + (cache(p) ? Math.max(4, p.regles.attente / 4) : p.regles.attente) * S;
  p.corps.push({ i: v.i, a: v.i, x: v.x, z: v.z, t, par: j.id, fond: 0 }); if (cache(p)) v.connu = true;
  j.x = v.x; j.z = v.z; j.f++; j.marge = 1;
  if (v.role === 'vigie') p.alerte = { x: arrondi(v.x), z: arrondi(v.z), fin: t + 8 * S };
  if (!v.mutin && p.regles.mode === 'classique' && !liste(p).some((x) => x.role === 'ange') && (c.essai && p.voeux[v.id] === 'ange' || hasard(100) < p.regles.roles.ange)) { v.role = 'ange'; v.pret = t + 8 * S; }
  bilan(p, c);
}
const portee = (p) => PORTEE[p.regles.portee];
export const vitesse = (p, j) => VITESSE * p.regles.vitesse * (cache(p) && j.mutin && p.finale ? 1.15 : 1);
function vision(p, j) { const b = VISION * (j.mutin ? p.regles.visionM * (cache(p) ? .55 : 1) : p.regles.visionE * (cache(p) ? 1.3 : 1)); return !j.mutin && p.sab?.type === 'lumieres' ? Math.min(b, VISION * .3) : b; }
/* ce que j a sous les yeux */
function apercoit(p, c, j, v) { if (!j.vivant) return true; const d = loin(j, v); return d < 1 || d <= vision(p, j) + .6 && voit(c, j.x, j.z, v.x, v.z, fermees(p)); }
const invisible = (j, t) => j.trappe || j.role === 'ombre' && j.actif > t;

/* à quel point a entend b : 0 pas du tout, 1 à 5, plus 10 à travers un mur. Vivants et morts ne s'entendent jamais, et une trappe ou l'invisibilité rend muet */
function entend(p, l, a, b, t) {
  if (a === b || !a.voix || !b.voix || p.regles.voix === 'discord' || a.absent || b.absent || p.phase === 'annonce') return 0; if (['prepa', 'fin'].includes(p.phase)) return 5; if (a.vivant !== b.vivant) return 0;
  if (!a.vivant || p.phase !== 'jeu' || p.regles.voix === 'partout') return 5; if (invisible(a, t) || invisible(b, t)) return 0;
  const mur = !voit(l, a.x, a.z, b.x, b.z, fermees(p)), n = Math.ceil(5 * (1 - loin(a, b) * (mur ? 1.8 : 1) / PORTEE_VOIX)); return n > 0 ? n + (mur ? 10 : 0) : 0;
}

const GESTES = {
  /* vocal du jeu : n est le numéro de sa prise, 0 pour partir */
  voix(p, j, m) { j.voix = Number.isInteger(m.n) && m.n > 0 && m.n < 2 ** 32 && p.regles.voix !== 'discord' ? m.n : 0; },
  /* avant la partie */
  tenue(p, j, m, c) { if (p.phase !== 'prepa') return; const o = tenueValable(m.tenue, c.essai ? Infinity : j.niveau || 1); if (liste(p).some((x) => x !== j && x.tenue.couleur === o.couleur)) o.couleur = j.tenue.couleur; j.tenue = o; },
  carte(p, j, m, c) { if (p.phase !== 'prepa' || !MAPS.includes(m.v)) return; if (j.id !== c.hote) return 'Seul l’hôte choisit la carte.'; if (p.carte !== m.v) { p.carte = m.v; for (const x of liste(p)) x.f++; } },
  regle(p, j, m, c) {
    if (p.phase !== 'prepa') return; if (j.id !== c.hote) return 'Seul l’hôte change les règles.';
    if (m.role) { if (Object.hasOwn(ROLES, m.role) && CHANCES.includes(m.v)) p.regles.roles[m.role] = m.v; return; }
    if (m.toutes) { for (const [k, v] of Object.entries(m.toutes)) if (k !== 'roles' && regleValable(k, v)) p.regles[k] = v; for (const [k, v] of Object.entries(m.toutes.roles || {})) if (Object.hasOwn(ROLES, k) && CHANCES.includes(v)) p.regles.roles[k] = v; return; }
    if (regleValable(m.k, m.v)) p.regles[m.k] = m.v;
  },
  voeu(p, j, m, c) { if (p.phase !== 'prepa') return; if (!c.essai) return 'Le rôle est tiré au sort.'; if (['mutins', 'equipage'].includes(m.v) || Object.hasOwn(ROLES, m.v)) p.voeux[j.id] = m.v; else delete p.voeux[j.id]; },
  lance(p, j, m, c) { if (p.phase !== 'prepa') return; if (j.id !== c.hote) return 'Seul l’hôte peut lancer.'; if (p.ordre.filter((id) => c.presents.includes(id)).length < 3) return 'Il faut au moins 3 joueurs.'; commence(p, c); },
  /* on se parle : tout le monde avant et après la partie, les vivants en réunion, les fantômes entre eux */
  dit(p, j, m, c) {
    const texte = String(m.texte || '').replace(/\s+/g, ' ').trim().slice(0, 140); if (!texte) return; if (c.maintenant - (j.dit || 0) < 900) return 'Doucement, un message à la fois.';
    const libre = p.phase === 'prepa' || p.phase === 'fin', mort = !libre && !j.vivant; if (!libre && !mort && p.phase !== 'reunion') return 'On ne se parle qu’en réunion.';
    j.dit = c.maintenant; p.messages = [...p.messages, { n: p.n = (p.n || 0) + 1, i: j.i, texte, ...(mort ? { mort: true } : {}) }].slice(-60);
  },
  /* pendant le jeu */
  tache(p, j, m, c) {
    const t = j.taches?.find((x) => x.t === m.t), d = t && laCarte(p).taches.find((x) => x.id === t.t); if (!d || j.mutin || t.n >= t.e.length || radio(p)) return;
    const [, x, z] = d.e[t.e[t.n]]; if (!pres(j, { x, z })) return 'Tu es trop loin.'; if (c.maintenant - j.dernier < 900) return;
    if (d.j === 'scan' && !(j.scan && c.maintenant - j.scan > 6500)) return 'Reste sur le scanner jusqu’au bout.';
    j.dernier = c.maintenant; j.scan = 0; t.n++; if (cache(p) && j.vivant) p.fin -= 5 * S; bilan(p, c);
  },
  scan(p, j, m, c) { const d = laCarte(p).taches.find((x) => x.j === 'scan'); if (!m.v) { j.scan = 0; return; } if (d && !j.mutin && j.taches.some((t) => t.t === d.id && t.n < 1) && loin(j, { x: d.e[0][1], z: d.e[0][2] }) <= PRES) j.scan = c.maintenant; },
  tue(p, j, m, c) {
    const t = c.maintenant, l = laCarte(p); if (!j.mutin || !j.vivant || j.trappe) return; if (t < j.tue - 80 || cache(p) && t < p.fin - CACHE + 10 * S) return 'Pas encore prêt.'; if (invisible(j, t)) return 'Redeviens visible d’abord.';
    const v = vivants(p).find((x) => x.k === m.k && !x.mutin); if (!v || invisible(v, t) || loin(j, v) > portee(p) + .5 || !voit(l, j.x, j.z, v.x, v.z, fermees(p))) return 'Trop loin.';
    if (v.protege > t) { v.protege = 0; j.tue = t + p.regles.attente * S / 2; p.eclat = { i: v.i, t }; return; }
    elimine(p, c, j, v);
  },
  signale(p, j, m, c) { if (!j.vivant || cache(p)) return; const x = p.corps.find((q) => q.i === m.i && loin(j, q) <= 3.4); if (x) reunit(p, c, j, x); },
  urgence(p, j, m, c) {
    if (!j.vivant || cache(p)) return; if (!pres(j, poste(laCarte(p), 'bouton'))) return 'Tu es trop loin du bouton.'; if (critique(p)) return 'Pas pendant une alerte : il faut d’abord réparer.';
    if (c.maintenant < p.repos) return 'Le bouton n’est pas encore prêt.'; if (j.urgences < 1) return 'Tu as déjà utilisé toutes tes réunions.'; j.urgences--; reunit(p, c, j, null);
  },
  trappe(p, j, m, c) {
    const l = laCarte(p); if (!peutPasser(p, j)) return;
    if (j.trappe) { if (m.sort) { j.trappe = null; if (j.role === 'mecano') { j.actif = 0; j.pret = c.maintenant + 15 * S; } j.f++; return; } const v = l.trappes[j.trappe[0]][m.vers]; if (v) { j.trappe = [j.trappe[0], m.vers]; [j.x, j.z] = v; j.f++; } return; }
    if (j.role === 'mecano' && c.maintenant < j.pret) return 'La trappe n’est pas encore prête.'; if (invisible(j, c.maintenant)) return;
    for (let a = 0; a < l.trappes.length; a++) for (let b = 0; b < l.trappes[a].length; b++) { const [x, z] = l.trappes[a][b]; if (loin(j, { x, z }) <= TRAPPE + .4) { j.trappe = [a, b]; j.x = x; j.z = z; j.f++; j.scan = 0; if (j.role === 'mecano') j.actif = c.maintenant + 15 * S; return; } }
  },
  sabote(p, j, m, c) {
    const t = c.maintenant, l = laCarte(p); if (!j.mutin || cache(p)) return;
    if (m.quoi === 'portes') { if (!l.portes.some((x) => x.s === m.salle)) return; if (critique(p)) return 'Pas de portes pendant une alerte.'; if ((p.pretPortes[m.salle] || 0) > t) return 'Ces portes ne sont pas prêtes.'; { const d = (p.regles.portes || 10) * S; p.portes[m.salle] = t + d; p.pretPortes[m.salle] = t + d + REPOS_PORTES - 10 * S; } return; }
    if (!Object.hasOwn(l.sabotages, m.quoi)) return; if (p.sab) return 'Un sabotage est déjà en cours.'; if (t < p.pretSab) return 'Le sabotage n’est pas encore prêt.';
    p.sab = { type: m.quoi, debut: t, ...(m.quoi === 'tenir' || m.quoi === 'codes' ? { limite: t + CRITIQUE } : {}), ...(m.quoi === 'lumieres' ? { inter: Array.from({ length: 5 }, (_, i) => i > 2 ? false : hasard(2) > 0).sort(() => Math.random() - .5) } : {}), ...(m.quoi === 'codes' ? { code: String(10000 + hasard(90000)), faits: [] } : {}), ...(m.quoi === 'tenir' ? { mains: {} } : {}), ...(m.quoi === 'radio' ? { but: 10 + hasard(80) } : {}) };
    p.portes = {};
  },
  repare(p, j, m, c) {
    const s = p.sab, l = laCarte(p); if (!s || !j.vivant) return; const fini = () => { p.sab = null; p.pretSab = c.maintenant + REPOS_SABOTAGE; };
    if (s.type === 'lumieres' && pres(j, poste(l, 'lumieres')) && m.n >= 0 && m.n < 5) { s.inter[m.n | 0] = !s.inter[m.n | 0]; if (s.inter.every(Boolean)) fini(); }
    else if (s.type === 'radio' && pres(j, poste(l, 'radio'))) { if (Math.abs(m.v - s.but) <= 2) fini(); }
    else if (s.type === 'codes' && ['codes1', 'codes2'].includes(m.poste) && pres(j, poste(l, m.poste))) { if (m.code !== s.code) return 'Mauvais code.'; if (!s.faits.includes(m.poste)) s.faits.push(m.poste); if (s.faits.length > 1) fini(); }
    else if (s.type === 'tenir' && ['tenir1', 'tenir2'].includes(m.poste)) { if (m.v && pres(j, poste(l, m.poste))) { for (const k in s.mains) if (s.mains[k] === j.id) delete s.mains[k]; s.mains[m.poste] ??= j.id; if (s.mains.tenir1 && s.mains.tenir2) fini(); } else if (!m.v && s.mains[m.poste] === j.id) delete s.mains[m.poste]; }
  },
  pouvoir(p, j, m, c) {
    const t = c.maintenant, r = ROLES[j.role]; if (!r?.duree || j.trappe) return; const ange = j.role === 'ange'; if (ange ? j.vivant : !j.vivant) return;
    if (j.actif > t && ['ombre', 'usurpateur', 'infirmier'].includes(j.role)) { j.actif = 0; j.pret = t + r.attente * S; if (j.deguise !== null) { j.deguise = null; j.k = cle(); } return; }
    if (t < j.pret || j.actif > t) return 'Pas encore prêt.'; const v = m.k ? vivants(p).find((x) => x.k === m.k && x !== j) : m.i !== undefined ? liste(p)[m.i] : null;
    if (j.role === 'pisteur') { if (!v || loin(j, v) > 4.5) return 'Approche-toi d’un joueur.'; j.cible = v.i; }
    if (ange) { if (!v || loin(j, v) > 5) return 'Approche-toi d’un joueur.'; v.protege = t + r.duree * S; j.cible = v.i; }
    if (j.role === 'usurpateur') { if (!v || v === j || v.parti) return 'Choisis à qui ressembler.'; j.deguise = v.i; j.k = cle(); }
    if (j.role === 'chimiste') { const x = p.corps.find((q) => !q.fond && loin(j, q) <= 3.4); if (!x) return 'Approche-toi d’une épave.'; x.fond = t + r.duree * S; }
    j.actif = t + r.duree * S; j.pret = j.actif + r.attente * S;
  },
  vote(p, j, m, c) { const r = p.reunion; if (r?.etape !== 'vote' || !j.vivant || r.votes[j.id] !== undefined) return; if (m.pour !== 'passe' && !liste(p)[m.pour]?.vivant) return; r.votes[j.id] = m.pour; if (tousVote(p, c)) depouille(p, c); },
};
const EN_JEU = new Set(['tache', 'scan', 'tue', 'signale', 'urgence', 'trappe', 'sabote', 'repare', 'pouvoir']);

export default {
  direct: true,
  experience: true,   // la salle donne à chaque joueur son nombre de parties déjà finies
  debut(c) { const p = { phase: 'prepa', carte: 'lycee', regles: structuredClone(REGLES), voeux: {}, ordre: c.joueurs.map((x) => x.id), j: Object.fromEntries(c.joueurs.map((x, i) => [x.id, neuf(x, i)])), portes: {}, corps: [], messages: [], echeance: 0 }; p.regles.mutins = Math.min(2, maxMutins(p.ordre.length)); place(p, c); return p; },
  geste(p, id, m, c) { const j = p.j[id]; if (!j || !Object.hasOwn(GESTES, m.g)) return; if (EN_JEU.has(m.g) && (p.phase !== 'jeu' || j.parti)) return; return GESTES[m.g](p, j, m, c); },
  minuteur() {},
  /* deux joueurs du vocal se mettent en relation : rend l'identifiant du destinataire et le numéro de l'expéditeur */
  signal(p, id, vers) { const j = p.j[id], x = liste(p)[vers]; return j?.voix && x?.voix && x !== j && p.regles.voix !== 'discord' ? [x.id, j.i] : null; },
  presence(p, c) { for (const j of liste(p)) { const la = c.presents.includes(j.id); if (la) j.absent = 0; else j.absent ||= c.maintenant; } if (p.phase === 'reunion' && p.reunion.etape === 'vote' && tousVote(p, c)) depouille(p, c); },

  /* un message du joueur qui ne se garde pas : sa position, ou l'écran qu'il regarde */
  recoit(p, id, m, c) {
    const j = p.j[id], t = c.maintenant; if (!j || !m || !['prepa', 'jeu'].includes(p.phase)) return;
    if (typeof m.e === 'string') { j.ecran = m.e.slice(0, 12); return; }
    if (!Number.isFinite(m.x) || !Number.isFinite(m.z) || j.trappe || m.f !== j.f) return;
    if (cache(p) && j.mutin && p.phase === 'jeu' && t < p.fin - CACHE + 10 * S && !p.finale) { j.f++; return; }
    const l = laCarte(p), v = vitesse(p, j), f = p.phase === 'jeu' ? fermees(p) : [], fantome = p.phase === 'jeu' && !j.vivant, d = Math.hypot(m.x - j.x, m.z - j.z);
    j.marge = Math.min(3, j.marge + v * 1.15 * Math.min(2, (t - j.vu) / S)); j.vu = t; if (Number.isFinite(m.t)) { const q = t - m.t; j.ecart = j.ecart === undefined || q < j.ecart || q - j.ecart > 3000 ? q : j.ecart + Math.min(.5, q - j.ecart); j.quand = m.t + j.ecart; } else j.quand = t; /* l'heure où il était là, d'après sa propre horloge : sa connexion irrégulière ne le fait pas trembler */ j.d = (m.d | 0) & 7; j.m = m.p ? 1 : 0;
    if (d < .005) return; if (d > j.marge + .1 || !dedans(l, m.x, m.z)) { j.f++; return; }
    if (!fantome && !trajet(l, j.x, j.z, m.x, m.z, f)) { const [x, z] = avance(l, j.x, j.z, m.x - j.x, m.z - j.z, f); if (!passe(l, m.x, m.z, f) || Math.hypot(x - m.x, z - m.z) > .5) { j.x = x; j.z = z; j.f++; return; } }
    j.marge -= d; j.x = m.x; j.z = m.z; if (j.scan && d > .05) j.scan = 0;
  },

  /* le temps qui passe. Rend vrai si la vue des joueurs a changé */
  tic(p, c) {
    const t = c.maintenant; let neuf = false; const l = laCarte(p);
    if (['jeu', 'reunion', 'annonce'].includes(p.phase)) for (const j of liste(p)) if (j.absent && !j.parti && t - j.absent > ABSENCE) { j.parti = true; j.vivant = false; j.connu = true; if (p.sab?.mains) for (const k in p.sab.mains) if (p.sab.mains[k] === j.id) delete p.sab.mains[k]; neuf = true; if (p.phase !== 'annonce') bilan(p, c); }
    if (p.phase === 'fin') return neuf;
    if (p.phase === 'annonce' && t >= p.fin) { joue(p, c, true); bilan(p, c); return true; }
    if (p.phase === 'reunion' && t >= p.fin) { if (p.reunion.etape === 'debat') { p.reunion.etape = 'vote'; p.fin = t + p.regles.vote * S; } else if (p.reunion.etape === 'vote') depouille(p, c); else expulse(p, c); return true; }
    if (p.phase === 'exil' && t >= p.fin) { bilan(p, c); if (p.phase !== 'fin') joue(p, c); return true; }
    if (p.phase !== 'jeu') return neuf;
    for (const s in p.portes) if (p.portes[s] <= t) { delete p.portes[s]; neuf = true; }
    if (critique(p) && t >= p.sab.limite) { termine(p, c, 'mutins', l.sabotages[p.sab.type] + ' : personne n’a réparé à temps.'); return true; }
    if (p.sab?.mains) for (const k in p.sab.mains) { const j = p.j[p.sab.mains[k]]; if (!j?.vivant || !pres(j, poste(l, k))) { delete p.sab.mains[k]; neuf = true; } }
    if (cache(p)) { if (!p.finale && t >= p.fin - FINALE) { p.finale = true; neuf = true; } if (t >= p.fin) { termine(p, c, 'equipage', 'L’équipage a tenu jusqu’au bout.'); return true; } }
    if (p.alerte && p.alerte.fin <= t) { p.alerte = null; neuf = true; }
    const reste = p.corps.length; p.corps = p.corps.filter((x) => !x.fond || x.fond > t); if (p.corps.length !== reste) neuf = true;
    for (const j of liste(p)) if (j.actif && j.actif <= t) { if (j.role === 'mecano' && j.trappe) { j.trappe = null; j.f++; j.pret = t + 15 * S; } if (j.deguise !== null) { j.deguise = null; j.k = cle(); } j.cible = null; j.actif = 0; neuf = true; }
    return neuf;
  },

  /* ce qui bouge sous les yeux de ce joueur. v : [clé, apparence, x, z, direction, marche + 2 fantôme + 4 scanner + 8 presque invisible] ; b : les épaves */
  instant(p, id, c) {
    const j = p.j[id], t = c.maintenant; if (!j) return null; const l = laCarte(p), prepa = p.phase === 'prepa', o = { c: [arrondi(j.x), arrondi(j.z), j.f] };
    if (j.voix) { o.h = liste(p).map((x) => [x.i, entend(p, l, j, x, t)]).filter((x) => x[1]); o.q = liste(p).filter((x) => entend(p, l, x, j, t)).map((x) => x.i); }
    if (!prepa && p.phase !== 'jeu') return o;
    const montre = (x) => [x.k, x.deguise ?? x.i, arrondi(x.x), arrondi(x.z), x.d, x.m | (!prepa && !x.vivant ? 2 : 0) | (x.scan && p.regles.visibles ? 4 : 0) | (x.role === 'ombre' && x.actif > t ? 8 : 0) | (x.protege > t && (!j.vivant || x === j) ? 16 : 0), x.m ? Math.min(400, Math.max(0, Math.round(t - (x.quand || x.vu)))) : 0];   // le dernier : âge de la position, en ms
    o.v = liste(p).filter((x) => x !== j && !(prepa ? x.absent : x.parti) && (prepa || (x.vivant ? !x.trappe && (!invisible(x, t) || j.mutin || !j.vivant) && apercoit(p, l, j, x) : !j.vivant))).map(montre);
    if (prepa) return o;
    o.b = p.corps.filter((x) => apercoit(p, l, j, x)).map((x) => [x.i, arrondi(x.x), arrondi(x.z), x.fond ? Math.max(0, Math.round((x.fond - t) / 100)) : -1]);
    if (j.protege > t) o.p = 1;
    const pist = j.role === 'pisteur' && j.actif > t && j.cible !== null && liste(p)[j.cible]; if (pist) o.g = [pist.i, arrondi(pist.x), arrondi(pist.z)];
    if (cache(p) && p.finale && j.mutin) o.r = vivants(p).filter((x) => !x.mutin).map((x) => [Math.round(x.x / 4) * 4, Math.round(x.z / 4) * 4]);
    if (liste(p).some((x) => x.ecran === 'cameras' && x.vivant && pres(x, poste(l, 'cameras')))) o.o = 1;
    if (j.ecran && !radio(p)) {
      if (j.ecran === 'cameras' && pres(j, poste(l, 'cameras'))) o.k = l.cameras.map((q) => ({ v: vivants(p).filter((x) => !invisible(x, t) && Math.abs(x.x - q.x) < 8 && Math.abs(x.z - q.z) < 5 && voit(l, q.x, q.z, x.x, x.z)).map(montre), b: p.corps.filter((x) => Math.abs(x.x - q.x) < 8 && Math.abs(x.z - q.z) < 5 && voit(l, q.x, q.z, x.x, x.z)).map((x) => [x.i, arrondi(x.x), arrondi(x.z), -1]) }));
      if (j.ecran === 'registre' && pres(j, poste(l, 'registre'))) { const n = {}; for (const x of [...vivants(p).filter((y) => !y.trappe), ...p.corps]) { const s = salleDe(l, x.x, x.z); if (s) n[s.id] = (n[s.id] || 0) + 1; } o.s = n; }
      if (j.ecran === 'constantes' && (pres(j, poste(l, 'constantes')) || j.role === 'infirmier' && j.actif > t)) o.e = liste(p).map((x) => x.vivant ? 1 : 0);
    }
    return o;
  },

  /* ce que ce joueur sait. Un vivant n'apprend une élimination qu'en réunion */
  vue(p, id, c) {
    const j = p.j[id], jeu = !['prepa', 'fin'].includes(p.phase), fini = p.phase === 'fin', mort = !!j && !j.vivant && jeu, r = p.reunion, t = c.maintenant;
    const o = { phase: p.phase, fin: p.fin || 0, carte: p.carte, regles: p.regles, hote: c.hote === id, moi: j ? j.i : -1, essai: !!c.essai, niveau: (j?.niveau || 1) + (fini && !c.essai ? 1 : 0), presents: p.ordre.filter((x) => c.presents.includes(x)).length,
      joueurs: liste(p).map((x) => ({ i: x.i, nom: x.nom, tenue: x.tenue, ...(x.id === c.hote ? { hote: 1 } : {}), ...(x.absent ? { absent: 1 } : {}), ...(x.voix ? { voix: x.voix } : {}), ...(jeu && !x.vivant && (x.connu || mort) ? { mort: 1 } : {}), ...(x.parti ? { parti: 1 } : {}), ...(jeu && (j?.mutin || cache(p) || mort) && x.mutin ? { mutin: 1 } : {}), ...(fini ? { mutin: x.mutin ? 1 : 0, role: x.role, mort: x.vivant ? 0 : 1, elims: x.elims, faites: x.taches.reduce((s, k) => s + k.n, 0), sur: x.mutin ? 0 : etapes(x) } : {}) })),
      messages: p.messages.filter((m) => !m.mort || !j?.vivant || fini) };
    if (p.phase === 'prepa') { if (c.essai) o.voeu = p.voeux[id] || ''; return o; }
    if (fini) return { ...o, gagnants: p.gagnants, raison: p.raison, gagne: !!p.resultats.find((x) => x.joueur === id)?.gagne };
    if (!j) return o;
    const [a, b] = avancement(p), barre = p.regles.barre === 'toujours' || p.regles.barre === 'reunions' && r;
    Object.assign(o, { mutin: j.mutin, vivant: j.vivant, par: j.vivant || j.par === undefined ? undefined : j.par, role: j.role, taches: j.taches, barre: barre && b ? Math.round(100 * a / b) / 100 : null, fermees: fermees(p), sab: p.sab && { type: p.sab.type, limite: p.sab.limite, inter: p.sab.inter, code: p.sab.code, faits: p.sab.faits, mains: p.sab.mains && Object.keys(p.sab.mains), but: p.sab.but }, tue: j.mutin ? j.tue : 0, pret: j.pret, actif: j.actif, cible: j.cible, deguise: j.deguise, trappe: j.trappe, peutTrappe: peutPasser(p, j), urgences: j.urgences, repos: p.repos || 0, alerte: p.alerte, vitesse: vitesse(p, j), vision: vision(p, j), finale: p.finale || undefined, cacheDebut: cache(p) && p.phase === 'jeu' ? p.fin - CACHE + 10 * S : undefined });
    if (j.mutin) Object.assign(o, { pretSab: p.pretSab, pretPortes: p.pretPortes });
    if (p.eclat && t - p.eclat.t < 1500 && (p.eclat.i === j.i || j.mutin)) o.eclat = p.eclat;
    if (r) { const res = r.etape === 'resultat' || p.phase === 'exil', anon = p.regles.anonyme && j.vivant; o.reunion = { par: r.par, corps: r.corps, etape: r.etape, morts: r.morts, ontVote: Object.keys(r.votes).map((x) => p.j[x].i), mien: r.votes[id], indice: r.indices[id], ...(res ? { sorti: r.sorti, egalite: r.egalite, votes: Object.entries(r.votes).map(([x, v]) => [anon ? -1 : p.j[x].i, v]) } : {}) }; }
    if (p.exil) o.exil = p.exil;
    return o;
  },
};
