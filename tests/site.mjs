/* Essai complet du site : vrai serveur local, base neuve, faux Discord, navigateurs. « npm run essai » */
import { spawn, spawnSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { chromium, devices } from 'playwright'; import { choixVocal } from '../serveur/vocal.js'; import { JEUX, SOLO } from '../public/js/catalogue.js'; import { coiffe, decor, feteDu } from '../public/js/fetes.js';
const R = path.join(import.meta.dirname, '..'), PORT = 8950, FAUX = 8951, U = `http://localhost:${PORT}`, D = R + '/tests/captures/', B = fs.mkdtempSync(os.tmpdir() + '/bq-'), env = { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' }, W = R + '/node_modules/wrangler/bin/wrangler.js';
fs.mkdirSync(D, { recursive: true });
let ko = 0; const ok = (nom, v, x) => { if (!v) ko++; console.log(v ? 'ok ' : 'KO ', nom, v || x === undefined ? '' : JSON.stringify(x)); };
spawnSync('node', [R + '/outils/construire.mjs'], { stdio: 'inherit' });
/* base vide exprès : c'est le serveur qui crée ses tables */
const journal = fs.openSync(B + '/dev.log', 'w');
const enfants = [spawn('node', [R + '/tests/faux.mjs'], { env: { ...env, FAUX, SITE: U } }), spawn('node', [W, 'dev', '--local', '--persist-to', B, '--port', PORT, '--inspector-port', '9050', '--var', `DISCORD:http://localhost:${FAUX}`, '--var', 'DISCORD_ID:42', '--var', 'SERVEUR_ID:777', '--var', 'ESSAI:oui', '--var', 'JEU_ESSAI:cable', '--var', `LIEN_PAGE:http://localhost:${FAUX}/ami.html`, '--var', `LIEN_BASE:http://localhost:${FAUX}`, '--var', 'LIEN_CLE:cle'], { cwd: R, env, stdio: ['ignore', journal, journal] })];
process.on('exit', () => enfants.forEach((p) => p.kill()));
const dort = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; ; i++) { try { if ((await fetch(U)).ok) break; } catch (e) { /* pas encore prêt */ } if (i > 60) { console.log(fs.readFileSync(B + '/dev.log', 'utf8')); process.exit(1); } await dort(1000); }

const b = await chromium.launch(), erreurs = [];
/* On attend la fin des échanges avec le serveur, pas une durée fixe : la machine de GitHub est parfois lente. LENT=800 imite ce cas (réponses retardées, en millisecondes). */
const LENT = Number(process.env.LENT) || 0, enCours = new Map(), suit = (p) => { const s = new Set(); enCours.set(p, s); p.on('request', (q) => q.url().startsWith(U + '/api/') && s.add(q)); for (const n of ['requestfinished', 'requestfailed']) p.on(n, (q) => s.delete(q)); };
const calme = async (p) => { for (let i = 0, vide = 0; i < 400 && vide < 4; i++) { vide = enCours.get(p).size ? 0 : vide + 1; await dort(50); } };
const neuf = async (qui, vue = { width: 1440, height: 1000 }) => { const c = await b.newContext({ viewport: vue }); if (qui) await c.addCookies([{ name: 'faux', value: qui, domain: 'localhost', path: '/' }]); if (LENT) await c.route(U + '/api/**', async (x) => { await dort(LENT); await x.continue().catch(() => {}); }); const p = await c.newPage(); suit(p); await p.addInitScript(() => { window.avisVus = []; new MutationObserver(() => { const t = document.getElementById('avis')?.textContent; if (t && t !== window.avisVus.at(-1)) window.avisVus.push(t); }).observe(document, { subtree: true, childList: true, characterData: true }); }); p.on('pageerror', (e) => erreurs.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load|navigator\.vibrate/.test(m.text()) && erreurs.push(m.text())); return p; };
const va = async (p, h) => { const u = `${U}/${h}`; if (p.url() === u) await p.reload(); else await p.goto(u); await p.waitForTimeout(500); await calme(p); };
const api = (p, m, r, c) => p.evaluate(async ([m, r, c]) => { const x = await fetch('/api/' + r, { method: m, body: c && JSON.stringify(c) }); return { code: x.status, ...(await x.json()) }; }, [m, r, c]);
const entre = async (p, h = '') => { await va(p, h); await p.click('.entete [data-act=connexion]'); await p.waitForSelector('.moi'); await p.waitForTimeout(500); await calme(p); if (await p.locator('#ancien').count() && await p.locator('dialog[open]').count()) await p.click('dialog .lien'); };
const texte = (p, s = 'body') => p.locator(s).first().innerText();
const attend = async (p, s, re) => { for (let i = 0; i < 150; i++) { if (re.test(await texte(p, s).catch(() => ''))) return true; await dort(100); } return false; };

/* un avis s'efface au bout de 5 secondes : on regarde tous ceux qui ont été montrés sur la page */
const averti = async (p, re) => { for (let i = 0; i < 150; i++) { if ((await p.evaluate(() => window.avisVus).catch(() => [])).some((t) => re.test(t))) return true; await dort(100); } return false; };

const a = await neuf('1'), c = await neuf('2');
await va(a, ''); ok('accueil sans compte', /Aucune partie ouverte/.test(await texte(a)) && await a.locator('.borne').count() === JEUX.length + SOLO.length); ok('présence Discord', /7 en ligne, 2 en vocal/.test(await texte(a, '.entete')), await texte(a, '.entete'));
await va(a, '#borne-quiz'); ok('borne sans compte : invite à se connecter', /Connecte-toi/.test(await texte(a, '#volet')));
await va(a, '#borne-aim'); ok('aim training : un lien, même sans compte', await a.locator('#volet a.rouge').getAttribute('href') === 'https://bq-aim-trainer.aimtrainer-fr.workers.dev/'); await a.screenshot({ path: D + 'aim.png' });
ok('page protégée sans compte', (await api(a, 'GET', 'classement')).code === 401);
await entre(a, '#classements'); ok('retour sur la page demandée', /#classements$/.test(a.url()) && /Personne n’a encore joué/.test(await texte(a, '#page')), a.url());
ok('pseudo échappé', (await texte(a, '.moi')).includes('<b>Zoé</b> & co')); ok('témoin invisible aux scripts', !(await a.evaluate(() => document.cookie)).includes('bq_s'));

ok('bouton vocal : le seul salon occupé', (await a.locator('.entete .bouton, .vocal a').count(), await va(a, ''), await a.locator('.entete .droite a.bouton').getAttribute('href')) === 'https://discord.com/channels/777/11');
{ const s = [{ id: '1', name: 'chill' }, { id: '2', name: 'gaming' }, { id: '3', name: 'travail' }, { id: '4', name: 'Alpha' }, { id: '5', name: 'Omega' }], v = (...m) => choixVocal({ channels: s, members: m.map((id) => ({ channel_id: id })) })?.nom; ok('choix du salon vocal', [v(), v('3'), v('1', '3'), v('4', '5'), v('4', '1')].join() === 'gaming,travail,gaming,gaming,chill' && choixVocal(null) === null, [v(), v('3'), v('1', '3'), v('4', '5'), v('4', '1')]); }

{ const vues = [], q = await a.context().newCDPSession(a); await q.send('Page.enable'); for (const n of ['Page.frameRequestedNavigation', 'Page.navigatedWithinDocument']) q.on(n, (x) => vues.push(x.url)); await a.click('.entete .droite a.bouton'); await a.waitForTimeout(400); ok('bouton vocal : ouvre l’application', vues.includes('discord://-/channels/777/11') && a.url().startsWith(U) && await a.locator('#avis a').getAttribute('href') === 'https://discord.com/channels/777/11', vues); }

/* salons */
await va(a, '#borne-quiz'); await a.click('[data-act=nouvelle]'); await a.click('[data-act=moins]'); await a.check('input[value=""]'); await a.click('#volet .rouge'); await a.waitForSelector('.code');
const code = await texte(a, '.code'); ok('partie privée créée', /^[A-Z2-9]{4}$/.test(code) && await attend(a, '#combien', /1 joueur, 7 au maximum/), code);
await entre(c); ok('partie privée pas dans la liste', (await api(c, 'GET', 'borne?jeu=quiz')).salles.length === 0);
await va(c, '#borne-quiz'); await c.fill('#code', 'ZZZZ'); await c.click('[data-form=code] .bouton'); ok('mauvais code refusé', await attend(c, '#faute', /Aucune partie/));
await c.fill('#code', code.toLowerCase()); await c.click('[data-form=code] .bouton'); ok('entrée avec le code', await attend(c, '#combien', /2 joueurs/)); ok('les deux se voient', await attend(a, '#places', /Joueur 2/));
ok('l’hôte attend les autres', await a.locator('[data-act=lancer]').isDisabled()); await c.click('[data-act=pret]'); ok('« prêt » reçu', await attend(a, '#lancer', /Tout le monde est prêt/));
await a.click('[data-act=lancer]'); ok('jeu pas construit : c’est dit', await averti(a, /pas encore construit/));
await c.fill('#texte', '<img src=x onerror=alert(1)>'); await c.press('#texte', 'Enter'); ok('message reçu et échappé', await attend(a, '#messages', /<img src=x/) && !await a.locator('#messages img').count());
await a.screenshot({ path: D + 'salon.png' });
await c.reload(); ok('page rechargée : on revient dans le salon', await attend(c, '#combien', /2 joueurs/) && await attend(c, '#messages', /<img src=x/));
await va(a, '#accueil'); await a.waitForTimeout(400); ok('départ vu par l’autre', await attend(c, '#combien', /1 joueur,/));
ok('l’hôte parti est remplacé', await c.waitForSelector('[data-act=lancer]', { timeout: 25_000 }).then(() => true, () => false));
/* un faux jeu, posé avant le premier salon : le code d'un jeu est demandé dès qu'on attend au salon */
{ const src = "export function monte(z,o){z.innerHTML='<output id=vu></output>';window.joue=(n)=>o.envoie({nombre:n});return{vue(v){if(v.complet)window.complets=(window.complets||0)+1;z.firstChild.textContent=JSON.stringify(v)},quitte(){window.quitte=(window.quitte||0)+1}}}"; for (const q of [a, c]) { await q.route('**/js/jeux/cable.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: src })); await q.route('**/js/jeux/cable.css*', (r) => r.fulfill({ contentType: 'text/css', body: '' })); } }
const pub = await api(a, 'POST', 'salles', { jeu: 'cable', publique: true, maximum: 2 }); await va(a, '#salle-' + pub.code); await attend(a, '#combien', /1 joueur/); await va(c, ''); ok('partie publique à l’accueil', await attend(c, '#ouverte', /Câble rouge/) && /il reste 1 place\./.test(await texte(c, '#ouverte')), await texte(c, '#ouverte'));
await c.screenshot({ path: D + 'accueil.png', fullPage: true }); await c.click('#rejoindre a'); await attend(c, '#combien', /2 joueurs/);
const d = await neuf('4'); await entre(d, '#salle-' + pub.code); ok('partie complète refusée', await attend(d, '#page', /complète/));
ok('réglages impossibles refusés', (await api(a, 'POST', 'salles', { jeu: 'cable', publique: true, maximum: 9 })).code === 400 && (await api(a, 'POST', 'salles', { jeu: 'aim', publique: true, maximum: 1 })).code === 400);
const ws = await fetch(U + '/api/salle?code=' + pub.code, { headers: { origin: 'https://mechant.example' } }); ok('sans compte, pas de salon', ws.status === 401);

/* moteur de parties : lancement, secret, coupure, retour, minuteur, fin, points, relance */
const pj = await api(a, 'POST', 'salles', { jeu: 'cable', publique: true, maximum: 2 }); await va(a, '#salle-' + pj.code); await attend(a, '#combien', /1 joueur/); await va(c, '#salle-' + pj.code); await attend(c, '#combien', /2 joueurs/); await c.click('[data-act=pret]'); await attend(a, '#lancer', /Tout le monde est prêt/); await a.click('[data-act=lancer]');
ok('partie lancée chez les deux', await attend(a, '#vu', /"faits":0/) && await attend(c, '#vu', /"faits":0/)); ok('partie commencée : plus dans la liste', !(await api(a, 'GET', 'borne?jeu=cable')).salles.some((s) => s.code === pj.code));
await a.evaluate(() => joue(7)); ok('choix secret : compté, pas montré', await attend(c, '#vu', /"mien":null,"faits":1/) && !/7/.test(await texte(c, '#vu')));
await c.reload(); ok('page rechargée : on retrouve la partie', await attend(c, '#vu', /"mien":null,"faits":1,"presents":2/)); await c.evaluate(() => joue('x')); ok('geste refusé : expliqué', await averti(c, /Un nombre/)); await va(d, '#salle-' + pj.code); ok('un inconnu n’entre pas en cours de partie', await attend(d, '#page', /déjà commencé/));
ok('minuteur : la partie finit seule', await attend(c, '#vu', /"tous"/), await texte(c, '#vu'));
ok('contexte du jeu : hôte et vue complète', /"hote":true/.test(await texte(a, '#vu')) && await a.evaluate(() => window.complets) === 1, await a.evaluate(() => window.complets));
ok('points donnés une fois', await (async () => { const l = (await api(a, 'GET', 'classement?jeu=cable')).lignes.map((x) => x.points).join(); return l === '25,10'; })(), (await api(a, 'GET', 'classement?jeu=cable')).lignes);
ok('badge annoncé', await averti(a, /Première victoire/)); ok('l’hôte relance, chacun retourne au salon', await (async () => { await a.click('[data-act=rejouer]'); return await attend(a, '#combien', /2 joueurs/) && await attend(c, '#combien', /2 joueurs/) && await a.evaluate(() => window.quitte) === 1; })());
for (const t of ['mois', 'badges', 'soirees']) spawnSync('node', [W, 'd1', 'execute', 'bonne-question', '--local', '--persist-to', B, '--command', `DELETE FROM ${t}`], { cwd: R, env });
spawnSync('node', [W, 'd1', 'execute', 'bonne-question', '--local', '--persist-to', B, '--command', 'UPDATE joueurs SET points = 0, defaites = 0'], { cwd: R, env });

/* anciens classements de NEON GAMES */
spawnSync('node', [W, 'd1', 'execute', 'bonne-question', '--local', '--persist-to', B, '--command', "INSERT INTO anciens VALUES ('ligne', 'Copie', 777, 1)"], { cwd: R, env });
await va(a, '#classements-gelee'); ok('ancien classement repris, pseudo échappé', /1\s*<i>Gelatine<\/i>\s*4.096\s*2\s*Zed/.test(await texte(a, '#page .suite')), await texte(a, '#page .suite')); await a.screenshot({ path: D + 'ancien.png' });
ok('aucun identifiant ne sort', !/secret/.test(JSON.stringify(await api(a, 'GET', 'ancien?jeu=gelee'))) && (await api(a, 'GET', 'ancien?jeu=toString')).code === 400);
await va(a, '#classements-ligne'); ok('base de NEON GAMES en panne : notre copie prend le relais', /1\s*Copie\s*777/.test(await texte(a, '#page')), await texte(a, '#page'));
{ const l = spawnSync('node', [W, 'd1', 'execute', 'bonne-question', '--local', '--persist-to', B, '--json', '--command', "SELECT pseudo, score FROM anciens WHERE jeu = 'gelee' ORDER BY score DESC"], { cwd: R, env, encoding: 'utf8' }).stdout; ok('classement copié chez nous', /Gelatine[^]*4096[^]*Zed[^]*512/.test(l), l); }
await va(a, '#borne-gelee'); ok('ancien classement sur la borne', await attend(a, '#records', /Gelatine/)); await a.screenshot({ path: D + 'ancien-borne.png' });
/* le même, dans le jeu : le trophée de Bubble Merge et l'écran Classement de Ligne (dessiné, donc lu dans ses variables) */
const trophee = async (p) => { await va(p, '#jeu-gelee'); const f = p.frameLocator('#ecran'); await f.locator('#lbb').click(); let t = ''; for (let i = 0; i < 50 && !/NEON GAMES/.test(t); i++) { await dort(100); t = await f.locator('#ll').innerText(); } return t; };
{ const t = await trophee(a); ok('classement dans Bubble Merge, pseudo échappé', /1\s*<i>Gelatine<\/i>\s*4.096\s*2\s*Zed\s*512/.test(t), t); await a.screenshot({ path: D + 'trophee.png' }); }
{ await va(a, '#jeu-ligne'); const f = await (await a.locator('#ecran').elementHandle()).contentFrame(); await f.waitForFunction(() => typeof lbLoad === 'function'); await f.evaluate(() => { scr = 'lb'; lbLoad(); }); const l = await f.waitForFunction(() => lb.st !== 'load' && JSON.stringify(lb)).then((x) => x.jsonValue()); ok('classement dans Ligne', /"pseudo":"Copie","score":777/.test(l), l); await dort(300); await a.screenshot({ path: D + 'ligne-classement.png' }); }
/* nouveaux scores : le record du navigateur entre dans le classement, à côté des anciens, sans jamais baisser */
{ await a.evaluate(() => { localStorage.setItem('gelee_best', '2000'); localStorage.setItem('gelee_save', JSON.stringify({ s: 1500, m: 1, r: 1, c: 1, n: 1, u: 1, b: [] })); });
  await va(a, '#jeu-gelee'); const nouvelle = a.frameLocator('#ecran').locator('#nw'); await nouvelle.click(); await nouvelle.click(); let l = []; for (let i = 0; i < 50 && l.length < 3; i++) { await dort(100); l = (await api(a, 'GET', 'ancien?jeu=gelee')).lignes; }
  ok('nouveau score rangé entre les anciens', l.map((x) => `${x.score}${x.id ? '+' : ''}`).join() === '4096,2000+,512', l);
  await api(a, 'POST', 'score', { jeu: 'gelee', score: 10 }); ok('un moins bon score ne remplace pas', (await api(a, 'GET', 'ancien?jeu=gelee')).lignes[1].score === 2000);
  ok('scores impossibles refusés', (await Promise.all([{ jeu: 'gelee', score: -1 }, { jeu: 'gelee', score: 2e9 }, { jeu: 'gelee', score: '9' }, { jeu: 'quiz', score: 5 }, null].map((o) => api(a, 'POST', 'score', o)))).every((r) => r.code === 400));
  await trophee(a); ok('anciens et nouveaux distingués dans le jeu', await a.frameLocator('#ecran').locator('#ll .row.vieux').count() === 2 && await a.frameLocator('#ecran').locator('#ll .row.me').count() === 1); await a.screenshot({ path: D + 'trophee.png' });
  await va(a, '#classements-gelee'); ok('anciens et nouveaux distingués sur le site', await a.locator('.suite .vieux').count() === 2 && await a.locator('.suite a').count() === 1); await a.screenshot({ path: D + 'ancien.png' });
  await api(a, 'POST', 'score', { jeu: 'ligne', score: 900 }); await va(a, '#jeu-ligne'); const g = await (await a.locator('#ecran').elementHandle()).contentFrame(); await g.waitForFunction(() => typeof lbLoad === 'function'); await dort(4500); await g.evaluate(() => { scr = 'lb'; lbLoad(); }); await dort(700); await a.screenshot({ path: D + 'ligne-classement.png' }); }
{ const p = await neuf(), t = await trophee(p); ok('trophée sans compte : on dit de se connecter', /Connecte-toi avec Discord/.test(t), t); }

/* hors du serveur, panne de Discord */
const x = await neuf('3'); await entre(x); ok('hors serveur : prévenu', await averti(x, /pas sur le serveur/)); await va(x, '#classements'); ok('hors serveur : classement fermé', /Réservé au serveur/.test(await texte(x, '#page'))); ok('hors serveur : pas de partie', (await api(x, 'POST', 'salles', { jeu: 'quiz', publique: true, maximum: 4 })).code === 403);
const y = await neuf('9'); await va(y, ''); await y.click('[data-act=connexion]'); ok('panne Discord : pas de connexion', await averti(y, /Réessaie/) && !await y.locator('.moi').count());

/* fins de partie : points, niveau, badges */
const Z = '100000000000000001', J2 = '100000000000000002', fin = (jeu, t, ...resultats) => api(a, 'POST', 'essai/fin', { jeu, t: Date.parse(t), resultats });
const T = new Date().toISOString().slice(0, 10);
let r = await fin('mutinerie', T + 'T14:00:00Z', { joueur: Z, gagne: true, badges: ['mutin', 'picasso'], records: { eliminations: 4, inconnu: 9 } }, { joueur: J2, gagne: false, records: { votes: 2 } });
ok('première victoire et mutin parfait, pas Picasso', JSON.stringify(r[Z]) === '["premiere","mutin"]' && !r[J2], r);
await fin('mutinerie', T + 'T14:10:00Z', { joueur: Z, gagne: false, records: { eliminations: 2 } });
let p = await api(a, 'GET', 'profil'); ok('points : 25 + 10', p.points === 35 && p.place.rang === 1 && p.place.points === 35, p); { const m = p.records.filter((x) => x.jeu === 'mutinerie'); ok('record gardé', m.length === 1 && m[0].valeur === 4, p.records); };
for (let i = 0; i < 3; i++) await fin('quiz', T + 'T15:00:00Z', { joueur: J2, gagne: false });
r = await fin('quiz', T + 'T15:00:00Z', { joueur: J2, gagne: false }); ok('Bonne question à la 5e défaite d’affilée', r[J2]?.[0] === 'question', r);
r = await fin('cable', T + 'T02:30:00Z', { joueur: J2, gagne: false, records: { temps: 80 } }); const ete = new Date(T + 'T02:30:00Z').toLocaleString('en', { timeZone: 'Europe/Paris', hour: 'numeric', hour12: false }); ok(`Couche-tard à ${ete} h`, r[J2]?.[0] === 'tard', r);
for (let i = 0; i < 10; i++) r = await fin('rempart', `${T.slice(0, 8)}${String(i + 10)}T20:00:00Z`, { joueur: J2, gagne: true });
ok('10 soirées et première victoire', (await api(c, 'GET', 'profil')).badges.includes('soirees'), r);
await fin('radeau', T + 'T15:00:00Z', { joueur: J2, gagne: true, records: { bain: 90 } });
r = await fin('gribouille', T + 'T15:00:00Z', { joueur: J2, gagne: true, badges: ['picasso'] }); ok('Picasso et tous les jeux', JSON.stringify(r[J2]) === '["tous","picasso"]', r);
ok('joueur inconnu ignoré', JSON.stringify(await fin('quiz', T + 'T15:00:00Z', { joueur: '5', gagne: true })) === '{"code":200}');
await va(a, '#classements'); ok('classement général', (await texte(a, '.podium .p1')).includes('Joueur 2')); await a.screenshot({ path: D + 'classement.png' });
await va(a, '#classements-mutinerie'); ok('classement d’un jeu', (await texte(a, '.podium .p1')).includes('Zoé')); await va(a, '#borne-mutinerie'); ok('records de la borne', await attend(a, '#records', /Meilleur mutin\s*<b>Zoé<\/b> & co, 4 éliminations/), await texte(a, '#records'));
await a.keyboard.press('Escape'); await a.waitForTimeout(200); ok('Échap ferme la borne', /#accueil$/.test(a.url()) && !await a.locator('dialog[open]').count(), a.url());
await va(a, '#profil-' + J2); ok('profil d’un autre', /Joueur 2/.test(await texte(a, '.bande')) && !await a.locator('.tenue').count());
await va(c, '#profil'); await c.screenshot({ path: D + 'profil.png', fullPage: true }); ok('tenue de niveau 10 refusée', (await api(c, 'PUT', 'tenue', { tenue: 'echarpe' })).code === 400);
for (let i = 0; i < 50; i++) await fin('quiz', T + 'T15:00:00Z', { joueur: J2, gagne: true });
await va(c, '#profil'); await c.click('[data-tenue=echarpe]'); await c.waitForTimeout(200); await calme(c); await va(c, ''); ok('écharpe portée à l’accueil', await c.locator('.beku img[src*=echarpe]').count() === 1);

/* ancien pseudo : le navigateur qui a joué est reconnu, un autre se fait envoyer balader */
const lie = async (p, pseudo) => { await va(p, '#profil'); await p.fill('#ancien', pseudo); await p.click('[data-form=lien] .bouton'); };
await lie(a, 'Gelatine'); ok('navigateur inconnu : refus', await attend(a, '#avis, #faute-lien', /pas le bon navigateur/), a.url());
const range = async (p, id) => { await p.goto(`http://localhost:${FAUX}/ami.html`); ok('page de l’ami ouverte seule : ne renvoie rien', /Ouvre cette page/.test(await texte(p))); await p.evaluate((i) => localStorage.setItem('gelee_id', i), id); };
await range(a, '11111111-2222-4333-8444-555555555555'); await lie(a, 'Autre'); ok('mauvais pseudo : refus', await attend(a, '#avis, #faute-lien', /pas le bon navigateur/));
await lie(a, 'gelatine'); ok('bon navigateur : validé', await attend(a, '#page', /Bubble Merge : Gelatine, record 4\s?096/)); ok('identifiant effacé de l’adresse', a.url() === U + '/#profil', a.url());
ok('pseudo déjà lié refusé', (await api(c, 'POST', 'lien', { pseudo: 'Gelatine', id: '11111111-2222-4333-8444-555555555555' })).code === 409); ok('retour forgé sans demande : ignoré', await (async () => { await va(c, '#lien-12345678-11111111-2222-4333-8444-555555555555'); return !/Gelatine/.test(await texte(c, '#page')) && c.url() === U + '/#profil'; })());

/* jeux solo et salle Soirée, avec les vraies protections du site */
/* petite connexion : la salle est dans la page elle-même. Le code du site arrive 2,5 s plus tard, puis « qui suis-je » encore 2,5 s après */
{ const p = await neuf(null, { width: 390, height: 844 }), tard = (u, ms) => p.route(u, async (r) => { await dort(ms); await r.continue().catch(() => {}); }); await tard('**/js/app.js*', 2500); await tard('**/api/moi', 5000);
  await p.goto(U, { waitUntil: 'commit' }); await p.waitForSelector('.borne', { timeout: 2000 }).catch(() => {}); ok('petite connexion : les bornes sont là avant le code', await p.locator('.borne').count() === JEUX.length + SOLO.length && !await p.locator('.bulle').count());
  const repere = await p.evaluateHandle(() => document.querySelector('.borne')); await p.click('[href="#borne-gelee"]'); ok('borne touchée trop tôt : elle s’ouvre dès que le code est là', await p.waitForSelector('#volet a.rouge', { timeout: 6000 }).then(() => true, () => false) && !await p.locator('.entete [data-act=connexion]').count()); await p.click('[data-act=ferme]');
  await p.click('[href="#borne-quiz"]'); ok('puis le compte, sans refaire les bornes', await attend(p, '#volet', /Connecte-toi/) && await repere.evaluate((x) => x.isConnected)); ok('les images des bornes finissent par arriver', await p.waitForFunction(() => !document.querySelector('image[data-src]'), null, { timeout: 8000 }).then(() => true, () => false));
  const garde = async (u) => (await fetch(U + u)).headers.get('cache-control'), page = await (await fetch(U)).text(), v = /js\/catalogue\.js\?v=\w+/.exec(page)[0]; ok('un fichier avec sa version se garde un an, les autres se vérifient', /immutable/.test(await garde('/' + v)) && await garde('/js/catalogue.js?v=autre') === 'no-cache' && await garde('/') === 'no-cache');
  await p.context().close(); }

const solo = await neuf(), dehors = []; await solo.route((u) => u.hostname !== 'localhost', (r) => { dehors.push(r.request().url()); return r.abort(); });
for (const [id, attendu] of Object.entries({ gelee: 'Gelée', genesis: 'Laboratoire', ligne: '', slime: 'Boutique', ruban: 'Jouer', brasier: 'SOUFFLER', particules: 'Sable', nuance: 'Mémorise', appel: 'Caisse', decharge: 'Vider', zoo: 'Récolte le foin' })) {
  await va(solo, '#borne-' + id); await solo.click('#volet a'); const f = solo.frameLocator('#ecran'); let t = ''; for (let i = 0; i < 40 && !(t && t.includes(attendu)); i++) { await dort(100); t = await f.locator('body').innerText().catch(() => '') || (id === 'ligne' && await f.locator('canvas').count() ? 'dessin' : ''); } ok('jeu solo ' + id, t.includes(attendu) && t, t.slice(0, 80)); await dort(500);
}
ok('jeux solo : rien ne sort, sauf les polices', dehors.every((u) => u.startsWith('https://fonts.googleapis.com/')), dehors);
await va(solo, ''); await solo.click('.porte'); await attend(solo, '#page', /Casino Duel/); ok('salle Soirée : deux jeux', await solo.locator('.neons > li').count() === 2 && !/Gribouille|Traître/.test(await texte(solo, '#page')));
ok('Mutinerie absente du site', (await fetch(U + '/jeux/mutinerie/index.html')).status === 404); ok('cadre refusé aux autres sites', /frame-ancestors 'self'/.test((await fetch(U + '/jeux/gelee/index.html')).headers.get('content-security-policy')));

/* sécurité, compte, téléphone */
ok('autre site refusé', (await fetch(U + '/api/salles', { method: 'POST', headers: { origin: 'https://mechant.example' }, body: '{}' })).status === 403);
ok('retour Discord forgé refusé', /connexion=erreur/.test((await fetch(U + '/api/retour?code=x&state=y', { redirect: 'manual' })).headers.get('location')));
ok('essai.js absent du site', (await fetch(U + '/js/essai.js')).status === 404);
await va(c, '#profil'); await c.click('[data-act=supprimer]'); await c.click('[data-act=supprimer]'); ok('compte supprimé', await averti(c, /effacés/) && !(await api(a, 'GET', 'classement')).lignes.some((l) => l.id === J2));
await va(a, '#profil'); await a.click('[data-act=deconnexion]'); ok('déconnexion', await attend(a, '#page', /Connecte-toi d’abord/));
const m = await neuf('4', { width: 390, height: 800 }); await entre(m); for (const h of ['', '#classements', '#profil', '#borne-mutinerie', '#soiree', '#jeu-slime', '#salle-' + pub.code]) { await va(m, h); const l = await m.evaluate(() => document.documentElement.scrollWidth); ok('téléphone sans débordement ' + h, l <= 390, l); }
/* toutes les tailles d'écran : rien ne sort sur le côté, et sur un grand écran tout grandit, jeux solo compris */
{ const etroit = [], tailles = [[390, 780], [820, 1100], [1366, 650], [1920, 950], [2560, 1310], [3840, 2030]], p = await neuf('2'); await entre(p); const corps = [];
  for (const [width, height] of tailles) { await p.setViewportSize({ width, height }); for (const h of ['#accueil', '#classements', '#profil', '#soiree', '#borne-gribouille', '#jeu-gelee']) { await va(p, h); const l = await p.evaluate(() => Math.max(document.documentElement.scrollWidth, ...[...document.querySelectorAll('.entete *, dialog[open], main, h1')].map((x) => x.getBoundingClientRect().right)) - innerWidth); if (l > 1) etroit.push([width, h, l]); } corps.push(await p.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize))); }
  ok('aucune page ne dépasse, du téléphone à la 4K', !etroit.length, etroit); ok('le texte grandit sur les grands écrans seulement', corps.slice(0, 4).every((x) => x === 18) && corps[4] > 23 && corps[5] > 35, corps);
  const c4 = await p.locator('#ecran').evaluate((x) => { const r = x.getBoundingClientRect(), q = x.parentElement.getBoundingClientRect(); return { echelle: r.width / x.offsetWidth, bord: Math.abs(r.right - q.right) + Math.abs(r.bottom - q.bottom) }; }); ok('jeu solo agrandi, bord à bord', c4.echelle > 1.9 && c4.bord < 2, c4);
  await p.click('[data-act=grand]'); await p.waitForTimeout(400); ok('plein écran : le jeu reste agrandi', await p.evaluate(() => document.fullscreenElement?.className === 'ecran' && document.getElementById('ecran').getBoundingClientRect().width > innerWidth - 1)); await p.close(); }

/* les fêtes : bons jours, heure de Paris, page restée ouverte à minuit */
{ const mot = (j) => feteDu(j)?.mot; ok('fêtes à date fixe', mot('2026-12-24') === 'Joyeux Noël' && mot('2026-12-25') === 'Joyeux Noël' && !mot('2026-12-26') && mot('2027-01-01') === 'Bonne année 2027' && mot('2027-01-02') === 'Bonne Question a 2 ans');
  ok('fêtes qui bougent', ['2027-03-28', '2027-03-29', '2028-04-16', '2029-04-01', '2030-04-21', '2038-04-25'].every((j) => mot(j) === 'Joyeuses Pâques') && mot('2027-02-09') === 'Joyeux Mardi gras' && mot('2028-02-29') === 'Joyeux Mardi gras' && mot('2027-01-03') === 'Bonne galette');
  let n = 0; for (let t = Date.UTC(2027, 0, 1); t < Date.UTC(2032, 0, 1); t += 864e5) { const f = feteDu(new Date(t).toISOString().slice(0, 10)); if (f) { n++; if (/undefined/.test(decor(f) + coiffe(f)) || !f.vannes.length) ko++; } } ok('chaque fête a son décor et sa coiffe', n > 70, n);
  const p = await neuf(null, { width: 390, height: 800 }); await p.clock.install({ time: new Date('2026-12-23T22:59:30Z') }); await va(p, ''); ok('jour ordinaire : aucun décor', !await p.locator('.ciel, .coiffe, .fete').count());
  await p.clock.runFor(60_000); ok('minuit à Paris : Noël arrive sans recharger', await attend(p, '.enseigne', /Joyeux Noël/) && await p.locator('.deguise .coiffe').count() === 1); ok('le décor ne gêne ni les clics ni la largeur', await p.evaluate(() => getComputedStyle(document.querySelector('.ciel')).pointerEvents === 'none' && document.documentElement.scrollWidth <= innerWidth)); await p.screenshot({ path: D + 'noel.png' }); await p.close(); }

/* un téléphone : écran d'accueil, borne de l'aim training, jeux qui se jouent debout */
{ const { defaultBrowserType, ...iphone } = devices['iPhone 13'], c = await b.newContext(iphone), p = await c.newPage(); suit(p); p.on('pageerror', (e) => erreurs.push(e.message)); p.setDefaultTimeout(8000); await va(p, '');
  const m = await p.evaluate(async () => { const m = await (await fetch(document.querySelector('[rel=manifest]').href)).json(), tailles = []; for (const s of [document.querySelector('[rel=apple-touch-icon]').href, ...m.icons.map((i) => i.src)]) { const i = new Image(); i.src = s; await i.decode(); tailles.push(i.naturalWidth); } return { mode: m.display, tailles }; }); ok('écran d’accueil : réglages et icônes', m.mode === 'standalone' && m.tailles.join() === '180,192,512,512', m);
  await p.locator('.appli button').tap(); ok('marche à suivre pour l’iPhone', await attend(p, 'dialog', /Safari[^]*Partager[^]*Sur l’écran d’accueil[^]*Ajouter/)); await p.screenshot({ path: D + 'tel-appli.png' }); await p.locator('.ferme').tap(); await p.waitForTimeout(300);
  await va(p, '#borne-aim'); const un = await texte(p, '.pouce .bulle'); await p.locator('.pouce .bulle').tap(); ok('aim training au téléphone : Bé-Ku charrie, sans bouton Jouer', un !== await texte(p, '.pouce .bulle') && !await p.locator('#volet a').count()); ok('la vanne se voit sans descendre', await p.evaluate(() => { const r = document.querySelector('.pouce img').getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight; })); await p.screenshot({ path: D + 'tel-aim.png' });
  await va(p, '#jeu-gelee'); ok('debout : rien ne cache le jeu', !await p.locator('.tourne').isVisible()); await p.setViewportSize({ width: 750, height: 342 }); ok('couché : on propose de tourner le téléphone', await p.locator('.tourne').isVisible()); await p.screenshot({ path: D + 'tel-tourne.png' }); await p.locator('.tourne button').tap(); ok('on peut jouer quand même', !await p.locator('.tourne').count()); await c.close(); }

console.log('erreurs de page', erreurs, 'KO', ko); if (ko) console.log(fs.readFileSync(B + '/dev.log', 'utf8').split('\n').filter((l) => /rror/.test(l)).slice(0, 10).join('\n'));
await b.close(); process.exit(ko || erreurs.length ? 1 : 0);
