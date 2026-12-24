/* Les règles de « Prout qui peut », sans navigateur : le partage du bord, le gaz, le saut, les naufrages, la course, et des robots qui finissent les six parcours. */
import { CARTES, NIVEAUX, ORDRE, bord, carte } from '../public/js/jeux/radeau/cartes.js';
import { DEPART, TOUR, applique, cliche, contour, neuf, part, partage, pas, remet } from '../public/js/jeux/radeau/moteur.js';
import { pilote, robot } from '../public/js/jeux/radeau/ia.js';
import regles from '../serveur/jeux/radeau.js';
import { jeu } from '../public/js/catalogue.js';
let ko = 0; const ok = (nom, v, x) => { if (!v) ko++; console.log(v ? 'ok ' : 'KO ', nom, v || x === undefined ? '' : JSON.stringify(x)); };
const gens = (n, r = () => 0) => Array.from({ length: n }, (_, i) => ({ id: 'j' + i, nom: 'J' + i, r: r(i) })), partie = (n, o = {}) => neuf({ carte: 'bain', niveau: 'normal', joueurs: gens(n), ...o }), fais = (m, n, f = () => {}) => { for (let i = 0; i < n; i++) { f(m); pas(m); } };

/* chacun sa part */
for (const n of [2, 3, 4]) { const m = partie(n), l = m.joueurs.map(part); ok(`à ${n}, chacun a 1/${n} du bord, sans trou`, l.every(([a, b], i) => Math.abs(b - a - TOUR / n) < 1e-9 && Math.abs(a - i * TOUR / n) < 1e-9)); for (const g of [1, -1]) { m.joueurs.forEach((j) => { j.g = g; }); fais(m, 400); ok(`à ${n}, personne ne sort de sa part (${g})`, m.joueurs.every((j) => { const [a, b] = part(j); return j.u > a && j.u < b; })); } }
{ const m = partie(3); m.joueurs[1].la = 0; partage(m, 0); ok('quelqu’un part : les deux autres prennent chacun la moitié', m.joueurs[0].nb === 2 && m.joueurs[2].k === 1); }
{ let p = 0; for (let u = 0; u < TOUR; u += .01) { const a = { ...contour(u) }, b = contour(u + .01); p = Math.max(p, Math.hypot(a.x - b.x, a.y - b.y)); } ok('le contour est continu', p < .0101, p); }
/* le gaz et l'accident */
{ const m = partie(1); m.n = DEPART; m.joueurs[0].u = TOUR * 7 / 8; const q = contour(m.joueurs[0].u); m.joueurs[0].p = 1; fais(m, 60); ok('un pet pousse à l’opposé', m.radeaux[0].vx * q.nx + m.radeaux[0].vy * q.ny < -1, [m.radeaux[0].vx, q.nx]); fais(m, 200); ok('trop longtemps : accident', m.joueurs[0].accidents === 1); m.joueurs[0].p = 0; fais(m, 400); ok('la jauge remonte', m.joueurs[0].gaz === 100); }
/* le saut */
{ const m = partie(3); m.n = DEPART; m.joueurs[0].saute = 1; fais(m, 10); ok('un seul qui saute ne suffit pas', !m.radeaux[0].z); fais(m, 40); ok('il a raté', m.joueurs[0].rates === 1); m.joueurs[0].saute = 1; fais(m, 12); m.joueurs[1].saute = m.joueurs[2].saute = 1; fais(m, 2); ok('tous ensemble : le radeau saute', m.radeaux[0].z > 0); }
/* le naufrage */
{ const m = partie(2); m.n = DEPART; const R = m.radeaux[0]; R.etape = 1; R.pv = 1; const C = carte('bain'); R.x = C.aS(60).x; R.y = C.aS(60).y; R.vx = 9; R.vy = 9; let coule = 0; fais(m, 300, () => { if (R.coule) coule = 1; }); ok('au dernier choc, le radeau coule et repart de son étape', coule && R.naufrages === 1 && R.pv === 4 && Math.hypot(R.x - C.aS(C.etapes[1]).x, R.y - C.aS(C.etapes[1]).y) < 8, R); }
/* le cliché redonne le même état, et la même suite */
{ const a = partie(4, { radeaux: 2, joueurs: gens(4, (i) => i % 2) }); a.n = DEPART; a.joueurs.forEach((j, i) => { j.p = i % 3 ? 1 : 0; j.g = 1; }); fais(a, 200); const b = neuf({ carte: 'bain', niveau: 'normal', radeaux: 2, joueurs: gens(4, (i) => i % 2) }); remet(b, JSON.parse(JSON.stringify(cliche(a)))); remet(a, cliche(a)); fais(a, 60); fais(b, 60); ok('un cliché suffit pour rejouer la même suite', JSON.stringify(cliche(a)) === JSON.stringify(cliche(b))); }
/* les cartes */
ok('un record par parcours', ORDRE.every((k) => jeu('radeau').records.some((r) => r.cle === k)));
for (const id of ORDRE) { const C = carte(id); ok(`${id} : départ et étapes dans l'eau, haricots atteignables`, C.etapes.every((s) => { const q = C.aS(s); return bord(C, q.x, q.y).d < -3; }) && C.zones.filter((z) => z.genre === 'haricots').every((z) => bord(C, z.x, z.y).d < -1)); }
/* des robots au bout de chaque parcours, de 1 à 4 joueurs */
const temps = {};
for (const id of ORDRE) for (const nb of [1, 2, 3, 4]) { const m = partie(nb, { carte: id }), R = m.radeaux[0], memo = {}; let bloque = 0; while (!R.fini && m.n < 60 * 420) { if (m.n % 6 === 0) { const o = pilote(m, R, memo); for (const j of m.joueurs) applique(j, [1, 0, ...robot(m, j, o, [])]); } pas(m); if (!Number.isFinite(R.x) || bord(carte(id), R.x, R.y).d > 1) bloque = 1; } (temps[id] ||= []).push(R.fini ? Math.round((R.fini - DEPART) / 60) : null); ok(`${id} à ${nb} : arrivés`, R.fini && !bloque, { s: R.s, pv: R.pv, coule: R.naufrages }); }
/* les trois difficultés : le moyen ne bouge pas, le facile casse moins, le difficile casse plus et reste faisable */
ok('le moyen reste celui validé', JSON.stringify({ ...NIVEAUX.normal, nom: 0, texte: 0 }) === '{"nom":0,"texte":0,"vies":4,"choc":3.1,"vite":1,"vide":1,"ensemble":27}');
{ const casses = {}; for (const niveau of Object.keys(NIVEAUX)) { casses[niveau] = 0; for (const id of ORDRE) for (const nb of [1, 2, 3, 4]) { const m = partie(nb, { carte: id, niveau }), R = m.radeaux[0], memo = {}; while (!R.fini && m.n < 60 * 600) { if (m.n % 6 === 0) { const o = pilote(m, R, memo); for (const j of m.joueurs) applique(j, [1, 0, ...robot(m, j, o, [])]); } pas(m, (k) => { if (k === 'casse') casses[niveau]++; }); } if (!R.fini) ok(`${id} à ${nb}, ${niveau} : arrivés`, false); } } ok('casse : facile < moyen < difficile', casses.tranquille < casses.normal * .6 && casses.corse > casses.normal * 1.4, casses); console.log('planches cassées', JSON.stringify(casses)); }
console.log('temps des robots', JSON.stringify(temps), 'étoiles', JSON.stringify(Object.fromEntries(ORDRE.map((k) => [k, CARTES[k].medailles]))));
/* le serveur : choix, équipes, course, tournée */
{
  const joueurs = gens(5), c = { joueurs, presents: joueurs.map((j) => j.id), hote: 'j0', maintenant: 1000 }, p = regles.debut(c); ok('à cinq, c’est la course', p.choix.mode === 'course'); ok('un radeau ne porte pas cinq joueurs', !!regles.geste(p, 'j0', { t: 'choix', mode: 'ensemble' }, c)); ok('seul l’hôte choisit', !!regles.geste(p, 'j1', { t: 'choix', carte: 'port' }, c));
  regles.geste(p, 'j2', { t: 'equipe', r: 1 }, c); regles.geste(p, 'j1', { t: 'equipe', r: 0 }, c); ok('chacun choisit son radeau', regles.vue(p, 'j1', c).equipes.j1 === 0); regles.geste(p, 'j3', { t: 'equipe', r: 0 }, c); regles.geste(p, 'j1', { t: 'tenue', chapeau: '__proto__', nuage: 'vert' }, c); ok('une tenue inconnue est refusée', !p.tenues.j1); regles.geste(p, 'j1', { t: 'tenue', chapeau: 'canard', nuage: 'rose' }, c); ok('une vraie tenue est gardée', p.tenues.j1.chapeau === 'canard');
  for (const j of ['j0', 'j4']) regles.geste(p, j, { t: 'equipe', r: 0 }, c); ok('un radeau plein refuse un cinquième', !!regles.geste(p, 'j2', { t: 'equipe', r: 0 }, c)); regles.geste(p, 'j0', { t: 'lancer' }, c); ok('la course part', p.m?.radeaux.length === 2);
  for (const mal of [null, { num: 1 }, { num: 1, n: 'x', i: [] }, { num: 1, n: 5, i: [null, [1], ['a', 2, 3, 4, 5], [5, 1e99, 77, 1, 1]] }]) regles.recoit(p, 'j0', mal, c); for (let i = 0; i < 20; i++) { c.maintenant += 100; regles.tic(p, c); } ok('un message abîmé ne casse rien', Number.isFinite(p.m.radeaux[0].x) && p.m.n > 100);
  p.m.n = 900; p.m.radeaux[1].fini = 900; p.m.radeaux[1].s = 200; for (let i = 0; i < 700 && !p.resultats; i++) { c.maintenant += 100; regles.tic(p, c); } ok('les derniers ont 45 secondes, puis c’est fini', p.resultats?.find((r) => r.joueur === 'j2').gagne && !p.resultats.find((r) => r.joueur === 'j0').gagne, p.resultats); ok('pas de record en course', p.resultats.every((r) => !Object.keys(r.records).length)); ok('l’état tient dans la base', JSON.stringify(p).length < 100_000);
}
{
  const joueurs = gens(2), c = { joueurs, presents: ['j0', 'j1'], hote: 'j0', maintenant: 0 }, p = regles.debut(c); regles.geste(p, 'j0', { t: 'choix', carte: 'tournee' }, c); regles.geste(p, 'j0', { t: 'lancer' }, c); for (let k = 0; k < 6; k++) { p.m.radeaux[0].fini = p.m.n = DEPART + 60 * (70 + k); for (let i = 0; i < 90; i++) { c.maintenant += 100; regles.tic(p, c); } } ok('la tournée enchaîne les six parcours', p.bilan.map((b) => b.carte).join() === ORDRE.join() && p.resultats?.every((r) => r.gagne && Object.keys(r.records).length === 6 && r.records.bain === 70), p.resultats);
  const q = regles.debut(c); regles.geste(q, 'j0', { t: 'lancer' }, c); ok('seul l’hôte arrête', !!regles.geste(q, 'j1', { t: 'abandon' }, c)); regles.geste(q, 'j0', { t: 'abandon' }, c); ok('une partie arrêtée ne compte pas', q.resultats.length === 0);
}
console.log('KO', ko); process.exit(ko ? 1 : 0);
