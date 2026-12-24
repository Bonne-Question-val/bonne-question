/* Les règles de Câble rouge, sans navigateur : 400 parties jouées avec la notice, erreurs, absences et secrets. « node tests/cable-regles.mjs » */
import regles from '../serveur/jeux/cable.js';
import { CHIFFRES, CONDITIONS, COUPES, SENS, aiguille, vaut, voisine, zone } from '../public/js/jeux/cable-commun.js';
let ko = 0; const ok = (nom, v, x) => { if (!v) ko++; console.log(v ? 'ok ' : 'KO ', nom, v || x === undefined ? '' : JSON.stringify(x)); };
const J = [{ id: 'a', nom: 'A' }, { id: 'b', nom: 'B' }], neuf = (o) => ({ joueurs: J, hote: 'a', presents: ['a', 'b'], maintenant: 1e12, reglage: 'normal', ...o });
/* joue comme deux vrais joueurs : seulement avec la vue de l'un et celle de l'autre */
export function solution(m, n, i, maintenant) {
  const x = m.epreuves[i], f = { serie: m.serie, voyants: m.voyants, nombre: m.epreuves.length, cables: x.cables };
  switch (x.q) {
    case 'cables': return vaut(COUPES, n.cables.find((r) => !r.si || vaut(CONDITIONS, r.si, f)).coupe, f);
    case 'symboles': { const o = vaut(CONDITIONS, [n.symboles.envers], f) ? [...n.symboles.ordre].reverse() : n.symboles.ordre; return o.find((s) => x.touches.includes(s) && !x.appuis.includes(s)); }
    case 'jauge': for (let t = maintenant - 2000; ; t += 20) if (zone(aiguille(t, x.depart)) === n.jauge[x.couleur][x.signe]) return t;
    case 'leviers': return n.leviers.map((c) => vaut(CONDITIONS, c, f));
    case 'mots': return n.mots.table[x.mot];
    case 'cadenas': return n.cadenas.map((c) => vaut(CHIFFRES, c, f));
    case 'sol': { const plan = n.sol.find((y) => y.plante === x.plante), d = { [x.sortie]: 0 }, file = [x.sortie]; for (const k of file) for (const s of SENS) { const v = voisine(k, s); if (v >= 0 && !(v in d) && v !== plan.plante && !plan.pieges.includes(v)) { d[v] = d[k] + 1; file.push(v); } } return SENS.find((s) => d[voisine(x.moi, s)] === d[x.moi] - 1); }
  }
}
if (import.meta.main ?? process.argv[1].endsWith('cable-regles.mjs')) {
  const roles = (p, c) => { const v = Object.fromEntries(J.map((j) => [j.id, regles.vue(p, j.id, c)])), op = v.a.role === 'machine' ? 'a' : 'b', le = op === 'a' ? 'b' : 'a'; return { op, le, m: v[op].machine, n: v[le].notice, v }; };
  const pret = (p, c) => { for (const j of J) regles.geste(p, j.id, { g: 'pret', k: p.m.k }, c); };
  let gagnees = 0, fuites = 0, mauvais = []; const utiles = {}, vues = {}, tours = { a: 0, b: 0 }, N = 400;
  for (let g = 0; g < N; g++) {
    const c = neuf(), p = regles.debut(c); let garde = 0;
    while (p.phase !== 'fin' && garde++ < 400) {
      if (p.phase === 'avant') { pret(p, c); tours[roles(p, c).op]++; for (const x of p.m.epreuves) vues[x.q] = (vues[x.q] || 0) + 1; const l = p.m.epreuves.find((x) => x.q === 'cables'); if (l) { const r = p.notice.cables.findIndex((y) => !y.si || vaut(CONDITIONS, y.si, { serie: p.m.serie, voyants: p.m.voyants, cables: l.cables })); utiles[r] = (utiles[r] || 0) + 1; } }
      const { op, le, m, n, v } = roles(p, c); if (v[op].notice || v[le].machine || /_plan/.test(JSON.stringify(v))) fuites++;
      const i = m.epreuves.findIndex((x) => !x.fait); c.maintenant += 2500; const q = m.epreuves[i].q, e = p.erreurs, k = p.m.k; const s = solution(m, n, i, c.maintenant); if (q === 'jauge') c.maintenant = Math.max(c.maintenant, s); const non = regles.geste(p, op, { g: 'joue', k, i, v: s }, c); if (non || (p.m.k === k && p.erreurs > e)) mauvais.push([q, non]);
    }
    if (p.gagne && p.resultats.length === 2 && p.resultats.every((r) => r.gagne && r.records.temps > 0)) gagnees++;
  }
  ok(`${N} parties gagnées en suivant la notice`, gagnees === N && !mauvais.length, { gagnees, mauvais: mauvais.slice(0, 5) }); ok('chacun ne voit que sa moitié', !fuites, fuites); ok('les rôles alternent', tours.a > N * 2 && tours.b > N * 2, tours); ok('toutes les épreuves sortent', Object.keys(vues).length === 7, vues); ok('toutes les règles des câbles servent', [0, 1, 2, 3, 4].every((r) => utiles[r] > 40), utiles);
  /* erreurs, machine de rechange, explosion */
  { const c = neuf(), p = regles.debut(c); pret(p, c); const rate = () => { for (let e = 0; e < 3; e++) { const { op, m, n } = roles(p, c), bon = solution(m, n, 0, c.maintenant), v = m.epreuves[0].cables.findIndex((_, i) => i !== bon && !m.epreuves[0].coupes.includes(i)); regles.geste(p, op, { g: 'joue', k: p.m.k, i: 0, v }, c); } };
    ok('le lecteur ne peut pas couper', /l’autre/.test(regles.geste(p, roles(p, c).le, { g: 'joue', k: p.m.k, i: 0, v: 0 }, c)) && !p.erreurs); rate(); ok('trois erreurs : une machine de rechange', p.phase === 'avant' && p.secours === 0 && p.n === 0 && p.avant.quoi === 'explose', p.phase);
    pret(p, c); ok('le temps écoulé fait exploser', (() => { c.maintenant = p.fin; regles.minuteur(p, c); return p.phase === 'fin' && !p.gagne && p.resultats.every((r) => !r.gagne && !Object.keys(r.records).length); })(), p.phase); }
  { const c = neuf({ reglage: 'expert' }), p = regles.debut(c); pret(p, c); c.maintenant = p.fin; regles.minuteur(p, c); ok('expert : pas de rechange', p.phase === 'fin'); }
  /* absence : le temps s'arrête, puis reprend, puis la partie finit */
  { const c = neuf(), p = regles.debut(c); pret(p, c); const fin = p.fin; c.maintenant += 5000; c.presents = ['a']; regles.presence(p, c); c.maintenant += 20_000; ok('un absent : pause, aucun geste', p.pause && (regles.geste(p, roles(p, c).op, { g: 'joue', k: p.m.k, i: 0, v: 0 }, c), !p.m.epreuves[0].coupes.length)); c.presents = ['a', 'b']; regles.presence(p, c); ok('retour : le temps perdu est rendu', !p.pause && p.fin === fin + 20_000 && p.echeance === p.fin);
    c.presents = ['b']; regles.presence(p, c); c.maintenant = p.echeance; regles.minuteur(p, c); ok('parti pour de bon : fini, sans points pour lui', p.phase === 'fin' && p.resultats.length === 1 && p.resultats[0].joueur === 'b'); }
  { const c = neuf({ presents: ['a'] }), p = regles.debut(c); c.maintenant = p.echeance; regles.minuteur(p, c); ok('absent avant le départ : fini', p.phase === 'fin'); }
  /* gestes tordus */
  { const c = neuf(), p = regles.debut(c); pret(p, c); const { op } = roles(p, c); let casse = 0; for (const q of Object.keys({ cables: 1, symboles: 1, jauge: 1, leviers: 1, mots: 1, cadenas: 1, sol: 1 })) { p.m.quoi = [q]; p.phase = 'avant'; p.prets = []; p.erreurs = 0; pret(p, c); for (const v of [null, undefined, -1, 99, 1.5, 'constructor', '__proto__', [], {}, [1, 2, 3, 4, 5, 6]]) for (const i of [0, 5, -1, 'x', null]) try { p.erreurs = 0; regles.geste(p, op, { g: 'joue', k: p.m.k, i, v }, c); } catch (e) { casse++; console.log(q, v, e.message); } } ok('gestes tordus sans effet', !casse && p.phase === 'jeu', p.phase); }
  process.exit(ko ? 1 : 0);
}
