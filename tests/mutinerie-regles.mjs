/* Les règles de Mutinerie, sans navigateur : des centaines de parties entre robots en temps accéléré, et les secrets que le serveur doit garder. */
import regles from '../serveur/jeux/mutinerie.js'; import { cerveau } from '../public/js/jeux/mutinerie.essai.js'; import { MAPS, carte, passe, dedans } from '../public/js/jeux/mutinerie/commun.js';
let ko = 0; const ok = (nom, v, x) => { if (!v) ko++; console.log(v ? 'ok ' : 'KO ', nom, v || x === undefined ? '' : JSON.stringify(x)); };
const N = +process.argv[2] || 24, bilan = { equipage: 0, mutins: 0, raisons: {}, durees: [], elims: 0, reunions: 0, taches: 0 }, fuites = [], hors = [], refus = {}; let lentes = 0;
function partie(n, map, mode, graine) {
  const joueurs = Array.from({ length: n }, (_, i) => ({ id: 'j' + i, nom: 'Joueur ' + i })), c = { joueurs, hote: 'j0', essai: true, presents: joueurs.map((j) => j.id), maintenant: 1e6 };
  const p = regles.debut(c), t = Object.fromEntries(joueurs.map((j) => [j.id, cerveau()])), fait = (id, m) => { const r = regles.geste(p, id, m, c); if (r) refus[m.g + ' : ' + r] = (refus[m.g + ' : ' + r] || 0) + 1; version++; return r; }; let version = 0, vues = {}, dernier = '';
  const pas = () => { c.maintenant += 100; if (regles.tic(p, c)) version++; for (const { id } of joueurs) { if (p.resultats) return; if (vues[id]?.n !== version) vues[id] = { n: version, v: JSON.parse(JSON.stringify(regles.vue(p, id, c))) }; const o = regles.instant(p, id, c); verifie(p, id, vues[id].v, o); for (const m of t[id].pense(vues[id].v, o, c.maintenant)) if (m.vif) regles.recoit(p, id, m.vif, c); else fait(id, m); } if (p.phase !== dernier) { if (p.phase === 'reunion') bilan.reunions++; dernier = p.phase; } };
  for (let i = 0; i < 30; i++) pas();
  fait('j0', { g: 'carte', v: map }); fait('j0', { g: 'regle', k: 'mode', v: mode }); fait('j0', { g: 'regle', k: 'mutins', v: n > 6 ? 2 : 1 }); fait('j0', { g: 'lance' }); if (p.phase !== 'annonce') throw new Error('pas lancée');
  const debut = c.maintenant; while (!p.resultats && c.maintenant - debut < 30 * 60e3) { pas(); if (graine && c.maintenant - debut === 60e3) { c.presents = c.presents.filter((x) => x !== 'j1'); regles.presence(p, c); } }
  if (!p.resultats) { lentes++; return p; } bilan[p.gagnants]++; const r = p.raison.replace(/^.* : /, ''); bilan.raisons[r] = (bilan.raisons[r] || 0) + 1; bilan.durees.push((c.maintenant - debut) / 60e3); bilan.elims += Object.values(p.j).reduce((a, j) => a + j.elims, 0); return p;
}
/* un membre d'équipage vivant ne doit rien apprendre des rôles, ni d'une élimination qu'il n'a pas vue ; personne ne traverse un mur */
function verifie(p, id, v, o) {
  const j = p.j[id]; if (p.phase === 'jeu' && j.vivant && !j.trappe && !passe(carte(p.carte), j.x, j.z)) hors.push([id, j.x, j.z]); if (!dedans(carte(p.carte), j.x, j.z) && p.phase !== 'prepa') hors.push([id, j.x, j.z]);
  if (!['annonce', 'jeu', 'reunion', 'exil'].includes(p.phase) || j.mutin || !j.vivant || p.regles.mode === 'cache') return;
  if (v.joueurs.some((x) => 'mutin' in x || 'role' in x) || v.pretSab !== undefined || v.eclat && v.eclat.i !== v.moi) fuites.push('rôle'); if (p.phase === 'jeu') for (const x of v.joueurs) if (x.mort && !Object.values(p.j)[x.i].connu) fuites.push('élimination');
  if (p.phase === 'jeu') for (const [k] of o.v) { const q = Object.values(p.j).find((y) => y.k === k); if (Math.hypot(q.x - j.x, q.z - j.z) > v.vision + 1.1) fuites.push('position'); }
}
const t0 = Date.now(); for (let i = 0; i < N; i++) partie([4, 6, 8, 10][i % 4], MAPS[(i >> 2) % 3], 'classique', i % 3 === 0);
const cl = { ...bilan, durees: bilan.durees.map((d) => +d.toFixed(1)) }; console.log(JSON.stringify(cl)); console.log('refus', JSON.stringify(refus));
ok(`${N} parties classiques vont au bout`, !lentes, lentes); ok('les deux camps gagnent parfois', bilan.equipage && bilan.mutins); ok('des éliminations et des réunions', bilan.elims > N && bilan.reunions > N);
for (let i = 0; i < 4; i++) partie(8, MAPS[i % 3], 'cache'); ok('cache-cache va au bout', !lentes); ok('aucun secret ne sort', !fuites.length, [...new Set(fuites)]); ok('personne ne traverse les murs', !hors.length, hors.slice(0, 3));
/* à trois : la première élimination ne finit pas la partie, la seconde oui, et exiler le mutin fait gagner l'équipage */
{ const trois = () => { const joueurs = [0, 1, 2].map((i) => ({ id: 'j' + i, nom: 'Joueur ' + i })), c = { joueurs, hote: 'j0', presents: ['j0', 'j1', 'j2'], maintenant: 1e6 }, p = regles.debut(c), avance = (ms) => { for (let i = 0; i < ms; i += 100) { c.maintenant += 100; regles.tic(p, c); } }, r = regles.geste(p, 'j0', { g: 'lance' }, c); avance(60e3); return { p, c, avance, r, mutin: Object.values(p.j).find((j) => j.mutin), eux: Object.values(p.j).filter((j) => !j.mutin) }; };
  const a = trois(); ok('à trois : la partie se lance et dure', !a.r && a.p.phase === 'jeu' && a.eux.length === 2, [a.r, a.p.phase]);
  const vise = (x) => { x.j.trappe = null; x.v.role = null; Object.assign(x.j, { x: x.v.x, z: x.v.z, tue: 0, vu: a.c.maintenant }); return regles.geste(a.p, x.j.id, { g: 'tue', k: x.v.k }, a.c); };
  const r1 = vise({ j: a.mutin, v: a.eux[0] }); a.avance(1000); ok('à trois : la première élimination ne finit pas la partie', !a.eux[0].vivant && a.p.phase === 'jeu', [r1, a.p.phase]);
  a.avance(40e3); vise({ j: a.mutin, v: a.eux[1] }); ok('à trois : la seconde la finit', a.p.phase === 'fin' && a.p.gagnants === 'mutins', a.p.phase);
}
for (let i = 0; i < 9; i++) partie(3, MAPS[i % 3], 'classique'); ok('à trois, les parties vont au bout', !lentes, lentes);
/* le vocal : qui entend qui, décidé par le serveur */
{ const joueurs = [0, 1, 2, 3, 4].map((i) => ({ id: 'j' + i, nom: 'Joueur ' + i })), c = { joueurs, hote: 'j0', essai: true, presents: joueurs.map((j) => j.id), maintenant: 1e6 }, p = regles.debut(c), g = (id, m) => regles.geste(p, id, m, c), vu = (i) => regles.instant(p, 'j' + i, c), avance = (ms) => { for (let i = 0; i < ms; i += 100) { c.maintenant += 100; regles.tic(p, c); } }, l = p.j;
  g('j0', { g: 'carte', v: 'vaisseau' }); g('j0', { g: 'regle', k: 'voix', v: 'proche' }); for (const { id } of joueurs.slice(0, 4)) g(id, { g: 'voix', n: 1234 + +id[1] }); ok('avant-salle : tous ceux du vocal s’entendent, pas les autres', vu(0).h.length === 3 && !vu(4).h, vu(0).h);
  g('j0', { g: 'lance' }); ok('silence pendant l’annonce', !vu(0).h.length && !vu(0).q.length); avance(7000); const r = carte('vaisseau').postes.find((x) => x.id === 'registre'); for (const j of Object.values(l)) Object.assign(j, { x: r.x, z: r.z, vivant: true, ecran: '', trappe: null, role: null, mutin: j.id === 'j3' });
  ok('au même endroit, on s’entend', p.phase === 'jeu' && vu(0).h.length === 3, [p.phase, vu(0).h]); g('j0', { g: 'ecran', v: 'registre' }); l.j0.ecran = 'registre'; const o = vu(0); ok('la table des présences ne gêne pas le vocal', Array.isArray(o.q) && o.q.length === 3 && o.s && !Array.isArray(o.s), [o.q, o.s]);
  l.j1.x += 40; ok('trop loin : silence dans les deux sens', !vu(0).h.some((x) => x[0] === l.j1.i) && !vu(1).h.length && !vu(1).q.length); l.j2.vivant = false; ok('un fantôme et un vivant ne s’entendent pas', !vu(0).h.some((x) => x[0] === l.j2.i) && !vu(2).h.length); l.j1.vivant = false; l.j1.x = l.j2.x; ok('deux fantômes s’entendent', vu(1).h.length === 1 && vu(1).h[0][0] === l.j2.i, vu(1).h); l.j3.trappe = [0, 0]; ok('dans une trappe, on est muet', !vu(0).h.length, vu(0).h);
  ok('celui qui entend est bien dans la liste de celui qui parle', [0, 1, 2, 3].every((a) => [0, 1, 2, 3].every((b) => a === b || vu(a).h.some((x) => x[0] === l['j' + b].i) === vu(b).q.includes(l['j' + a].i)))); }
console.log(((Date.now() - t0) / 1000).toFixed(1) + ' s', 'KO', ko); process.exit(ko ? 1 : 0);
