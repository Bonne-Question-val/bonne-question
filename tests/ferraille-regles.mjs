/* Les règles de Ferraille, sans navigateur : récolte, fabrication, construction, tirs, butin, fin de partie. */
import regles from '../serveur/jeux/ferraille.js';
import { carte, emplacement, soutenue } from '../public/js/jeux/ferraille/commun.js';

let ko = 0; const ok = (nom, vrai) => { console.log(vrai ? 'ok ' : 'KO ', nom); if (!vrai) ko++; };
const c = { joueurs: [{ id: 'a', nom: 'A' }, { id: 'b', nom: 'B' }], presents: ['a', 'b'], reglage: 'courte', maintenant: 1e6 };
const p = regles.debut(c), a = p.j.a, b = p.j.b, noeuds = carte(p.graine);
const envoie = (id, m) => { regles.recoit(p, id, m, c); c.maintenant += 1000; };
const place = (j, x, z) => Object.assign(j, { x, y: 0, z, protege: 0, hist: [] });

const i = noeuds.findIndex((o) => o.type === 'arbre'), o = noeuds[i];
place(a, o.x, o.z + 1.5); place(b, -55, -55);
const vers = () => ({ a: 'frappe', o: [a.x, 1.55, a.z], d: [o.x - a.x, -0.3, o.z - a.z] });
envoie('a', vers()); ok('un coup donne du bois', a.inv.bois === 12);
for (let k = 0; k < 9; k++) envoie('a', vers()); ok('un arbre s’épuise', a.inv.bois === 96 && p.epuises[i] > 0);

/* une case libre, loin de tout arbre et de tout rocher */
let cx = 0, cz = 0;
while (noeuds.some((n) => n.x > cx * 3 - 4 && n.x < cx * 3 + 7 && n.z > cz * 3 - 4 && n.z < cz * 3 + 7)) if (++cx > 15) { cx = -15; cz++; }
place(a, cx * 3 + 1.5, cz * 3 + 1.5); a.inv = { bois: 1000, pierre: 500, metal: 500, balles: 0, cartouches: 0, bandage: 0 };
envoie('a', { a: 'arme', n: 'marteau' });
const pose = (t, o = 0, n = 0) => envoie('a', { a: 'pose', t, cx, cz, n, o });
pose('mur'); ok('pas de mur sans fondation', !Object.keys(p.pieces).length);
pose('fondation'); pose('mur'); pose('porte', 1); pose('plafond'); ok('une petite maison tient', Object.keys(p.pieces).length === 4 && Object.values(p.pieces).every((q) => soutenue(p.pieces, q)));
const mur = emplacement({ t: 'mur', cx, cz, n: 0, o: 0 });
envoie('a', { a: 'ameliore', cle: mur }); ok('mur renforcé en pierre', p.pieces[mur].m === 1 && a.inv.pierre === 420);

const avant = { x: a.x, z: a.z };
a.vu = c.maintenant - 1000; regles.recoit(p, 'a', { a: 'pos', x: a.x, y: 0.3, z: a.z - 3, r: 0, p: 0, cor: a.cor }, c); ok('on ne traverse pas un mur', a.x === avant.x && a.z === avant.z);

envoie('a', { a: 'demolit', cle: emplacement({ t: 'fondation', cx, cz }) }); ok('sans fondation, tout tombe', !Object.keys(p.pieces).length);

envoie('a', { a: 'fabrique', k: 'assaut' }); envoie('a', { a: 'fabrique', k: 'balles' }); envoie('a', { a: 'recharge' }); c.maintenant += 3000; regles.tic(p, c);
ok('arme fabriquée et chargée', a.armes.assaut && a.chargeur.assaut === 20);
place(a, 0, 50); place(b, 0, 45); b.inv.bois = 77;
for (const k of Object.keys(noeuds)) p.epuises[k] = Infinity;
for (let k = 0; k < 12; k++) envoie('a', { a: 'frappe', o: [a.x, 1.55, a.z], d: [0, -0.1, -1] });
ok('les balles tuent', b.mort > 0 && a.elim === 1);
const sac = Object.values(p.sacs)[0]; place(a, sac.x, sac.z); const bois = a.inv.bois; regles.tic(p, c); ok('le butin se ramasse', a.inv.bois === bois + 77);
c.maintenant += 6000; regles.tic(p, c); ok('on réapparaît les mains vides', !b.mort && b.pv === 100 && b.inv.bois === 0);

c.maintenant = p.echeance; regles.tic(p, c); ok('fin : le meilleur gagne', p.resultats.find((r) => r.joueur === 'a').gagne && !p.resultats.find((r) => r.joueur === 'b').gagne);
process.exit(ko ? 1 : 0);
