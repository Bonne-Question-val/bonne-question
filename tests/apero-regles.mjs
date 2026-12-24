/* Les règles d'Apéro Party : le compte des questions, le hasard sans répétition, les tours de chacun, les cartes. Quelques secondes. */
import { QUESTIONS } from '../public/js/jeux/apero-questions.js';
import { GESTES as G, PAR_ID, neuve, noms, paquet, relue } from '../public/js/jeux/apero-regles.js';
let ko = 0; const ok = (nom, v, x) => { if (!v) ko++; console.log(v ? 'ok ' : 'KO ', nom, v || x === undefined ? '' : JSON.stringify(x)); };
const partie = (...l) => { const p = neuve(); G.joueurs(p, l); return p; }, CINQ = ['Léa', 'Tom', 'Sam', 'Zoé', 'Max'];

const comptes = Object.values(QUESTIONS).map((n) => Object.entries(n).map(([k, l]) => k + l.length).join()), toutes = Object.entries(QUESTIONS).flatMap(([t, n]) => Object.values(n).flat().map((x) => t + x));
ok('autant de questions dans chaque jeu, à chaque niveau', new Set(comptes).size === 1, comptes); ok('aucune question en double, aucune clé partagée', new Set(toutes).size === toutes.length && Object.keys(PAR_ID).length === toutes.length);
ok('« Tu préfères » : toujours deux choix', Object.values(QUESTIONS.prefer).flat().every((t) => t.split(' | ').length === 2)); ok('questions courtes', toutes.every((t) => t.length < 160));

{ const p = partie(...CINQ), n = paquet('mix', p.reg.niv, []).length, vus = [], types = []; G.lance(p, 'mix'); for (let i = 0; i < n; i++) { vus.push(p.x.q); types.push(PAR_ID[p.x.q].type); G.suivant(p); }
  ok(`${n} questions sans une seule répétition`, new Set(vus).size === n); ok('Méli-mélo : jamais deux fois le même jeu de suite, tant qu’il reste du choix', types.slice(0, n / 2).every((t, i) => !i || t !== types[i - 1])); ok('niveaux respectés', vus.every((q) => ['soft', 'epice'].includes(PAR_ID[q].niv)));
  ok('tout vu : la plus ancienne revient d’abord', p.x.q === vus[0]);
  G.niveau(p, 'hard'); G.suivant(p); ok('niveau ajouté en pleine partie : les nouvelles d’abord', PAR_ID[p.x.q].niv === 'hard'); G.niveau(p, 'hard'); G.niveau(p, 'epice'); ok('au moins un niveau', !!G.niveau(p, 'soft') && p.reg.niv.join() === 'soft');
  const q = relue(JSON.parse(JSON.stringify(p))); G.niveau(q, 'gaming'); G.lance(q, 'mix'); ok('autre soirée : les questions déjà vues attendent leur tour', !p.vues.includes(q.x.q)); }
{ const suites = new Set(Array.from({ length: 20 }, () => paquet('never', ['soft'], []).join())); ok('l’ordre change à chaque partie', suites.size === 20); }
{ const p = partie(...CINQ), qui = []; G.lance(p, 'truth'); for (let i = 0; i < 50; i++) { qui.push(p.x.qui); G.suivant(p); } ok('Vérité : chacun son tour, jamais deux fois de suite', CINQ.every((n) => qui.filter((x) => x === n).length === 10) && qui.every((x, i) => !i || x !== qui[i - 1]), qui); }
{ const p = partie('Léa', 'Tom'); p.reg.cul = 0; G.regle(p, 'min', 4); G.regle(p, 'max', 2); ok('gorgées : le minimum suit le maximum', p.reg.min === 2 && p.reg.max === 2); G.lance(p, 'likely'); let bon = true; for (let i = 0; i < 60; i++) { bon &&= p.x.pen === 2; G.suivant(p); } ok('gorgées dans les réglages', bon); p.reg.cul = 100; G.suivant(p); ok('cul sec', p.x.pen === 0); G.regle(p, 'cul', 900); ok('réglage borné', p.reg.cul === 50); }
{ const p = partie('Léa', 'Tom'); p.reg.n = 20; G.lance(p, 'bus'); let juste = true; while (!p.x.fini) { const a = p.x.paquet[p.x.i - 1] % 13, b = p.x.paquet[p.x.i] % 13, plus = a < 6; G.parie(p, plus); juste &&= p.x.dernier.juste === (plus ? b > a : b < a); } ok('autoroute : pari juste ou faux', juste && p.x.bon + p.x.faux === 19); const avant = p.x.qui; G.depart(p); ok('autoroute : on change de conducteur', p.x.qui !== avant && p.x.i === 1);
  p.reg.reprise = true; let retours = 0; for (let i = 0; i < 200 && !retours; i++) { G.parie(p, true); if (p.x.rate) { G.depart(p); retours = p.x.i === 1 && !p.x.rate; } else if (p.x.fini) G.depart(p); } ok('autoroute : repart du début', retours); }
{ const p = partie(...CINQ), par = []; G.lance(p, 'rois'); for (let i = 0; i < 52; i++) { G.tire(p); par.push(p.x.par); } ok('cercle : 4 rois en 52 cartes, dans l’ordre de la table', p.x.rois === 4 && par.every((n, i) => !i || CINQ.indexOf(n) === (CINQ.indexOf(par[i - 1]) + 1) % 5)); G.tire(p); ok('cercle : paquet vide, on remélange', p.x.i === 1 && p.x.rois <= 1); }
{ const p = partie(...CINQ), sortis = {}; G.lance(p, 'roulette'); for (let i = 0; i < 5000; i++) { G.tourne(p); sortis[p.x.qui] = (sortis[p.x.qui] || 0) + 1; } ok('roulette : tout le monde a sa chance', CINQ.every((n) => sortis[n] > 800 && sortis[n] < 1200), sortis); }
ok('noms : vides et doublons enlevés, 16 lettres, 20 joueurs', noms([' Léa ', '', 'léa', 'x'.repeat(40)]).join() === 'Léa,' + 'x'.repeat(16) && noms(Array.from({ length: 30 }, (_, i) => 'j' + i)).length === 20);
ok('sauvegarde abîmée : on repart de zéro', [null, 3, { noms: 'x', reg: { niv: ['?'], min: 'a', cul: -5 }, vues: [1, '__proto__'] }].every((o) => JSON.stringify(relue(o)) === JSON.stringify(neuve())));
console.log('KO', ko); process.exit(ko ? 1 : 0);
