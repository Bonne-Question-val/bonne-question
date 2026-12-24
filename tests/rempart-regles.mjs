/* Règles du tower defense, sans navigateur : le serveur et la page doivent calculer exactement la même partie, et aucun ordre ne doit permettre de tricher. */
import serveur from '../serveur/jeux/rempart.js';
import { contenu, empreinte, neuf, pas, plan, prixDe, prixEnvoi } from '../public/js/jeux/rempart/moteur.js';
import { CARTES, CONSTRUIRE, MODES } from '../public/js/jeux/rempart/donnees.js';
let ko = 0; const ok = (t, v, d = '') => { if (!v) ko++; console.log(v ? 'ok ' : 'KO ', t, v ? '' : d); };
const gens = (n, ia) => Array.from({ length: n }, (_, i) => ({ id: 'j' + i, nom: 'J' + i, ia })), copie = (x) => JSON.parse(JSON.stringify(x));

/* une partie sur le serveur, rejouée comme le fait la page, à partir des seuls messages */
for (const [mode, n] of [['marathon', 1], ['rempart', 3], ['envoyeur', 4], ['boss', 4], ['jour', 2]]) {
  const p = serveur.debut(), joueurs = gens(n).map(({ id, nom }) => ({ id, nom })), c = { maintenant: 1e12, hote: 'j0', joueurs, presents: joueurs.map((j) => j.id), essai: false };
  ok(`${mode} : seul l'hôte lance`, serveur.geste(p, 'j9', { t: 'lancer' }, c)); serveur.geste(p, 'j0', { t: 'choix', mode }, c); serveur.geste(p, 'j0', { t: 'lancer' }, c);
  const depart = copie(serveur.vue(p, 'j0', c)), m = depart.m; let s = depart.s, x = 7, ecart = 0, compares = 0; const hasard = (k) => (x = (x * 48271) % 2147483647) % k, file = [], vus = {};
  serveur.presence(p, { ...c, presents: ['j0'] });   // les absents deviennent des robots
  const libres = plan(p.m.terrains[0].k).libres;
  for (let t = 0; t < 2600; t++) {
    c.maintenant += 100; if (hasard(9) === 0) { const [a, b] = libres[hasard(libres.length)]; serveur.recoit(p, 'j0', { o: [['b', CONSTRUIRE[hasard(8)], a, b], ['u', hasard(60), hasard(2)], ['n'], ['w', a + .5, b, 1], ['c', p.m.joueurs[0].offre?.[0] || 'x'], ['l', 'bot'], ['r', 'spam', 1], ['z', 1 + hasard(3)]] }); }
    serveur.tic(p, c); if (t % 3 && t !== 2599) continue; const o = copie(serveur.instant(p)); for (const q of o.o) if (q.s > s && !file.some((y) => y.s === q.s)) file.push(q);
    for (;;) { const q = file[0]; if (q && q.n === m.n) { file.shift(); s = q.s; pas(m, q.l); } else if (m.n < o.n && !m.fin) pas(m, []); else break; if (m.n % 50 === 0) vus[m.n] = empreinte(m); }
    if (o.h && vus[o.h[0]] !== undefined) { compares++; if (vus[o.h[0]] !== o.h[1]) ecart++; }
  }
  ok(`${mode} : la page suit le serveur au bit près (${m.n} pas, vague ${m.vague})`, !ecart && compares > 20 && JSON.stringify(m.terrains) === JSON.stringify(copie(p.m.terrains)), `${ecart} écarts, page ${m.n}, serveur ${p.m.n}`);
}
/* chaque mode se termine tout seul, dans un temps raisonnable */
for (const mode of Object.keys(MODES)) for (const n of mode === 'envoyeur' ? [2, 8] : mode === 'boss' ? [3, 8] : [1, 4]) { const m = neuf({ mode, niveau: 'dur', graine: 11 + n, jour: 3, joueurs: gens(n, 1) }); while (!m.fin && m.n < 36000) pas(m); ok(`${mode} à ${n} : fini après ${Math.round(m.n / 600)} minutes`, m.fin && m.n > 3000 && m.fin.gagnants.length <= n && m.terrains.every((T) => T.ennemis.length < 400)); }

/* les ordres refusés */
{ const m = neuf({ mode: 'envoyeur', graine: 5, jour: 0, joueurs: gens(2) }), [j, k] = m.joueurs, T = m.terrains[j.t], [a, b] = plan(T.k).libres[3], [r1, r2] = [...plan(T.k).route][0].split(',').map(Number);
  pas(m, [[0, ['b', 'viseur', r1, r2]]]); ok('pas de tour sur le chemin', !T.tours.length); pas(m, [[0, ['b', 'canon', a, b]], [0, ['b', '__proto__', a, b]], [0, ['b', 'viseur', a + .5, b]], [0, ['b', 'viseur', 1e9, NaN]]]); ok('pas de tour inventée ni hors case', !T.tours.length);
  const avant = j.pieces, p = prixDe('viseur', j); pas(m, [[0, ['b', 'viseur', a, b]]]); ok('une tour se paie', T.tours.length === 1 && j.pieces === avant - p); pas(m, [[0, ['b', 'viseur', a, b]]]); ok('une seule tour par case', T.tours.length === 1);
  const t = T.tours[0]; k.pieces = 9999; pas(m, [[1, ['v', t.i]], [1, ['u', t.i]]]); ok('on ne touche pas aux tours des autres', T.tours.length === 1 && t.n === 1); j.pieces = 0; pas(m, [[0, ['u', t.i]], [0, ['b', 'neon', ...plan(T.k).libres[5]]]]); ok('rien sans pièces', t.n === 1 && T.tours.length === 1);
  j.stock = 6; pas(m, [[0, ['r', 'troll', 1]]]); ok('un ennemi non acheté ne s’envoie pas', j.stock === 6 && !j.envoyes); j.pieces = prixEnvoi(m, j, 'troll'); pas(m, [[0, ['l', 'troll']]]); ok('le droit de l’envoyer s’achète', j.envoi.troll === 1 && j.pieces === 0); pas(m, [[0, ['r', 'troll', 1]]]); ok('puis il part', j.stock < 6 && j.envoyes > 0);
  const f = j.stock; pas(m, [[0, ['r', 'troll', 0]]]); ok('pas chez soi', j.stock === f); pas(m, [[0, ['c', 'x']], [0, ['x', 1, 1]], [0, ['m']], [0, ['g', 'spam', 0]], [0, ['z', 9]], [0, ['d', 7]], [0, ['k']], [0, ['w', null, 'a', 2]]]); ok('les ordres d’un autre mode ne font rien', m.vitesse === 1); }
{ const m = neuf({ mode: 'marathon', graine: 5, jour: 0, joueurs: gens(2) }); pas(m, [[0, ['z', 0]]]); ok('pas de pause à plusieurs', m.vitesse === 1); pas(m, [[0, ['e']]]); ok('pas de fin avant la vague 20', !m.fin); }
{ const m = neuf({ mode: 'marathon', graine: 5, jour: 0, joueurs: gens(1) }); for (let i = 0; i < 300; i++) pas(m, [[0, ['n']]]); ok('appeler la suite en boucle ne gonfle pas le record', m.vague <= 3, m.vague); }
{ const p = serveur.debut(), c = { maintenant: 1e12, hote: 'a', joueurs: [{ id: 'a', nom: 'A' }], presents: ['a'] }; serveur.geste(p, 'a', { t: 'choix', mode: '__proto__', niveau: 'constructor' }, c); ok('mode inconnu refusé', p.choix.mode === 'marathon' && p.choix.niveau === 'moyen'); serveur.geste(p, 'a', { t: 'lancer' }, c); for (const o of [null, 5, ['a', 1], [['b']], ['zz'], ['b', { a: 1 }], ['b', 'viseur', Infinity, 1], ['b', 'x'.repeat(50)]]) serveur.recoit(p, 'a', { o: [o] }); serveur.recoit(p, 'a', null); serveur.recoit(p, 'z', { o: [['n']] }); ok('messages tordus ignorés', !p.file.length, JSON.stringify(p.file)); }
{ let mal = ''; for (const mode of ['marathon', 'rempart']) { const m = neuf({ mode, niveau: 'moyen', graine: 9, jour: 0, joueurs: gens(8).map((j, i) => ({ ...j, ia: i ? 1 : 0 })) }); while (m.n < 600) pas(m); const T = m.terrains[0], pris = new Set(T.tours.map((t) => t.x + ',' + t.y)), l = [...plan(T.k).notes].filter((c) => mode === 'marathon' || c.n[0] + c.n[1] > 1).sort((x, y) => mode === 'marathon' ? y.t - x.t : y.n[0] + y.n[1] - x.n[0] - x.n[1]).slice(0, 6), libres = l.filter((c) => !pris.has(c.x + ',' + c.y)).length; if (libres < 5) mal += `${mode} ${libres} `; } ok('sept robots laissent les meilleures cases à la personne qui joue', !mal, mal); }
ok('20 vagues et plus décrites', Array.from({ length: 60 }, (_, i) => contenu(i + 1)).every((l) => l?.length)); ok('chaque terrain a de la place', Object.keys(CARTES).every((k) => plan(k).libres.length > 20));
console.log('KO', ko); process.exit(ko ? 1 : 0);
