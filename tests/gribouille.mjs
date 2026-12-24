/* Une vraie partie de Gribouille à quatre navigateurs, sur un serveur local. « node tests/gribouille.mjs », environ une minute et demie : on laisse exprès le temps s'écouler une fois. */
import { spawn, spawnSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { chromium } from 'playwright';
const R = path.join(import.meta.dirname, '..'), PORT = 8960, FAUX = 8961, U = `http://localhost:${PORT}`, D = R + '/tests/captures/', B = fs.mkdtempSync(os.tmpdir() + '/bqg-'), env = { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' }, W = R + '/node_modules/wrangler/bin/wrangler.js';
fs.mkdirSync(D, { recursive: true });
let ko = 0; const ok = (nom, v, x) => { if (!v) ko++; console.log(v ? 'ok ' : 'KO ', nom, v || x === undefined ? '' : JSON.stringify(x)); }, dort = (ms) => new Promise((r) => setTimeout(r, ms));
if (!process.env.DEJA) spawnSync('node', [R + '/outils/construire.mjs'], { stdio: 'inherit' });
const sql = spawnSync('node', [W, 'd1', 'execute', 'bonne-question', '--local', '--persist-to', B, '--file', R + '/serveur/schema.sql'], { cwd: R, env, encoding: 'utf8' }); if (sql.status) { console.log(sql.stdout, sql.stderr); process.exit(1); }
const journal = fs.openSync(B + '/dev.log', 'w');
const enfants = [spawn('node', [R + '/tests/faux.mjs'], { env: { ...env, FAUX, SITE: U } }), spawn('node', [W, 'dev', '--local', '--persist-to', B, '--port', PORT, '--inspector-port', '9060', '--var', `DISCORD:http://localhost:${FAUX}`, '--var', 'DISCORD_ID:42', '--var', 'SERVEUR_ID:777'], { cwd: R, env, stdio: ['ignore', journal, journal] })];
process.on('exit', () => enfants.forEach((p) => p.kill()));
for (let i = 0; ; i++) { try { if ((await fetch(U)).ok) break; } catch (e) { /* pas encore prêt */ } if (i > 60) { console.log(fs.readFileSync(B + '/dev.log', 'utf8')); process.exit(1); } await dort(500); }
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : {}), erreurs = [];
const neuf = async (qui) => { const c = await b.newContext({ viewport: { width: 1366, height: 768 } }); await c.addCookies([{ name: 'faux', value: qui, domain: 'localhost', path: '/' }]); const p = await c.newPage(); p.on('pageerror', (e) => erreurs.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/Failed to load/.test(m.text()) && erreurs.push(m.text())); p.setDefaultTimeout(20_000); await p.goto(U + '/#accueil'); await p.click('.entete [data-act=connexion]'); await p.waitForSelector('.moi'); return p; };
const texte = (p, s) => p.locator(s).first().innerText(), attend = async (p, s, re, n = 80) => { for (let i = 0; i < n; i++) { if (re.test(await texte(p, s).catch(() => ''))) return true; await dort(100); } return false; };
const api = (p, m, r, c) => p.evaluate(async ([m, r, c]) => { const x = await fetch('/api/' + r, { method: m, body: c && JSON.stringify(c) }); return x.json(); }, [m, r, c]);

const la = await Promise.all(['1', '2', '4', '5'].map(neuf)), [hote, deux, trois, quatre] = la;   // le joueur 3 du faux Discord n'est pas membre
const { code } = await api(hote, 'POST', 'salles', { jeu: 'gribouille', publique: false, maximum: 5 }); for (const p of la) { await p.goto(`${U}/#salle-${code}`); await attend(p, '#combien', /joueur/); }
await hote.selectOption('#lancer select, main select', 'vif'); ok('réglage vu par les autres', await attend(deux, 'main', /60 secondes/), await texte(deux, 'main'));
for (const p of la.slice(1)) await p.click('[data-act=pret]'); await attend(hote, '#lancer', /Tout le monde est prêt/); await hote.click('[data-act=lancer]');

/* 1. écrire. La page rechargée retrouve sa phrase, et ce qui n'est pas validé part à la fin du temps. */
await Promise.all(la.map((p) => p.waitForSelector('#g-texte')));
await quatre.fill('#g-texte', '<img src=x onerror=alert(1)> qui danse'); await quatre.reload(); await quatre.waitForSelector('#g-texte'); ok('page rechargée : la phrase est encore là', /<img/.test(await quatre.inputValue('#g-texte')));
await Promise.all([hote, deux, trois].map(async (p, i) => { await p.fill('#g-texte', 'Un cactus numéro ' + 'abc'[i] + 'zz'); await p.keyboard.press('Enter'); }));
ok('on attend le dernier', await attend(hote, '.g-attente', /On attend Joueur 5/), await texte(hote, '.g-attente').catch(() => ''));
await hote.click('[data-g=modifie]'); ok('modifier sa phrase', await hote.locator('.g-attente').count() === 0 && await deux.waitForFunction(() => document.querySelectorAll('.g-joueurs .rendu').length === 2, null, { timeout: 5000 }).then(() => true, () => false)); await hote.click('.g-valide .rouge');
/* un message parti du serveur avant « Modifier » arrive juste après : l'écran d'attente revient, mais ne doit pas rester */
ok('« Modifier » croisé avec un message du serveur : pas bloqué', await deux.evaluate(async () => {
  const { monte } = await import('/js/jeux/gribouille.js'), z = document.createElement('div'); document.body.append(z); const jeu = monte(z, { envoie: () => true });
  const vue = (rendu) => jeu.vue({ id: 'croise', version: 1, phase: 'tour', etape: 0, rythme: 'normal', moi: 0, hote: true, fin: Date.now() + 60_000, joueurs: [{ id: 1, nom: 'A', la: true, rendu }, { id: 2, nom: 'B', la: true, rendu: false }] }, 0);
  vue(false); vue(true); const attend = !!z.querySelector('.g-attente'); z.querySelector('[data-g=modifie]').click(); vue(true); vue(false);
  const libre = !z.querySelector('.g-attente') && !z.querySelector('.g-ecrit').inert; jeu.quitte(); z.remove(); return attend && libre;
}));
/* 2. dessiner */
await Promise.all(la.map((p) => p.waitForSelector('.g-feuille', { timeout: 40_000 }))); ok('le temps écoulé envoie la phrase en cours', true);
const sujets = await Promise.all(la.map((p) => texte(p, '.g-sujet strong'))); ok('quatre phrases différentes, texte échappé', new Set(sujets).size === 4 && sujets.some((s) => s.includes('<img')), sujets);
/* la phrase reçue est tirée au sort : on mesure avec les plus encombrantes, sur deux lignes */
const cadres = await hote.evaluate(() => { const s = document.querySelector('.g-sujet strong'), avant = [s.textContent, s.className]; const r = [avant[0], 'Une grand-mère championne du monde de skate en montagne', 'Un câble '.repeat(11)].map((x) => { s.textContent = x; s.className = x.length > 55 ? 'long' : ''; return document.documentElement.scrollHeight; }); [s.textContent, s.className] = avant; return { r, v: innerHeight }; }); ok('l’écran de dessin tient sans défiler (1366 x 768)', cadres.r.every((h) => h <= cadres.v + 1), cadres);
const trait = async (p, a, z) => { const r = await p.locator('.g-feuille').boundingBox(); await p.mouse.move(r.x + a[0] * r.width, r.y + a[1] * r.height); await p.mouse.down(); await p.mouse.move(r.x + z[0] * r.width, r.y + z[1] * r.height, { steps: 5 }); await p.mouse.up(); };
await deux.click('[data-g=fini]'); ok('feuille vide refusée', await attend(deux, '.g-dit', /vide/));
await trait(quatre, [.1, .1], [.5, .5]); await dort(600); await quatre.reload(); await quatre.waitForSelector('.g-feuille');
ok('page rechargée : le dessin est encore là', await quatre.locator('[data-fait=annule]').isEnabled() && await quatre.locator('.g-feuille canvas').first().evaluate((c) => [...c.getContext('2d').getImageData(0, 0, c.width, c.height).data].some((v, i) => i % 4 === 0 && v < 50)));
await hote.screenshot({ path: D + 'gribouille-dessin.png' });
await Promise.all(la.map(async (p, i) => { await p.click('[data-outil=rectangle]'); await trait(p, [.2, .2], [.6 + i / 20, .8]); await p.click('[data-outil=pot]'); await p.click('[data-couleur="#ff2140"]'); const r = await p.locator('.g-feuille').boundingBox(); await p.mouse.click(r.x + r.width * .4, r.y + r.height * .6); }));
const rouge = await hote.locator('.g-feuille canvas').first().evaluate((c) => { const x = c.getContext('2d'); return [...x.getImageData(480, 400, 1, 1).data, ...x.getImageData(1100, 700, 1, 1).data].join(); }); ok('le pot remplit dedans, pas dehors', rouge === '255,33,64,255,255,255,255,255', rouge);
/* un joueur s'en va : on ne l'attend pas tout le temps prévu */
await trois.goto(U + '/#accueil'); for (const p of [hote, deux, quatre]) await p.click('[data-g=fini]');
ok('un absent raccourcit l’attente', await attend(hote, '.g-temps', /^(1[0-5]|\d)$/), await texte(hote, '.g-temps')); await trois.goto(`${U}/#salle-${code}`);
await trois.waitForSelector('.g-feuille'); await trait(trois, [.2, .2], [.8, .8]); await trois.click('[data-g=fini]');
/* 3. décrire : tout le monde retrouve la phrase de départ */
await Promise.all(la.map((p) => p.waitForSelector('.g-devine')));
await Promise.all(la.map(async (p) => { const rang = await p.evaluate(() => [...document.querySelectorAll('.g-joueurs li span:nth-child(2)')].map((x) => x.textContent)), moi = ['<b>Zoé</b> & co', 'Joueur 2', 'Joueur 4', 'Joueur 5'][la.indexOf(p)], i = rang.indexOf(moi), dessinateur = rang[(i + 3) % 4]; await p.fill('#g-texte', sujets[['<b>Zoé</b> & co', 'Joueur 2', 'Joueur 4', 'Joueur 5'].indexOf(dessinateur)]); await p.keyboard.press('Enter'); }));
/* 4. dessiner */
await Promise.all(la.map(async (p) => { await p.waitForSelector('.g-feuille'); await trait(p, [.3, .5], [.7, .5]); await p.click('[data-g=fini]'); }));
/* relire */
await Promise.all(la.map((p) => p.waitForSelector('.g-relit'))); ok('seul l’hôte tourne les pages', await hote.locator('[data-g=suite]').count() === 1 && await deux.locator('[data-g=suite]').count() === 0);
const tourne = async (p) => { const avant = await p.locator('.g-page').last().getAttribute('data-page').catch(() => ''); await p.click('[data-g=suite]', { timeout: 3000 }).catch(() => {}); for (let i = 0; i < 50 && await p.locator('.g-page').last().getAttribute('data-page', { timeout: 200 }).catch(() => '') === avant; i++) await dort(60); };
for (let i = 0; i < 2; i++) await tourne(hote); ok('dessin reconnu', await attend(deux, '.g-rouleau', /Reconnu du premier coup/)); await dort(3000); await deux.screenshot({ path: D + 'gribouille-histoire.png' });
await deux.reload(); await deux.waitForSelector('.g-relit'); ok('retour pendant la relecture : les pages lues sont là', await deux.locator('.g-page').count() === 3);
await hote.goto(U + '/#accueil'); ok('l’hôte s’en va : le suivant tourne les pages', await (async () => { for (let i = 0; i < 150; i++) { for (const p of [deux, trois, quatre]) if (await p.locator('[data-g=suite]').count()) return true; await dort(100); } })());
let chef = quatre; for (const p of [deux, trois, quatre]) if (await p.locator('[data-g=suite]').count()) chef = p; await hote.goto(`${U}/#salle-${code}`); await hote.waitForSelector('.g-relit');
for (let i = 0; i < 40 && !await chef.locator('.g-vote').count(); i++) await tourne(chef);   // jusqu'au vote : sur une machine lente, un clic peut partir avant la nouvelle page, et le serveur l'ignore
ok('aucune balise injectée', !await deux.locator('.gribouille img[src=x]').count());
/* voter : tout le monde pour le même dessin, sauf son auteur */
await Promise.all(la.map((p) => p.waitForSelector('.g-vote'))); ok('huit dessins au vote chez chacun', (await Promise.all(la.map((p) => p.locator('[data-vote]').count()))).join() === '8,8,8,8');
const cible = await deux.locator('[data-vote]').first().getAttribute('data-vote'); for (const p of la) { const x = p.locator(`[data-vote="${cible}"]`); if (await x.isEnabled()) await x.click(); else await p.locator('[data-vote]:enabled').first().click(); }
await Promise.all(la.map((p) => p.waitForSelector('.g-fin'))); ok('résultat', /gagne/.test(await texte(hote, '.g-fin')) && /3 voix/.test(await texte(hote, '.g-fin')), await texte(hote, '.g-fin')); await hote.screenshot({ path: D + 'gribouille-fin.png' });
const cl = (await api(hote, 'GET', 'classement?jeu=gribouille')).lignes.map((x) => x.points).join(); ok('points : 25 pour un, 10 pour les autres', cl === '25,10,10,10', cl);
ok('badge Picasso', (await Promise.all(la.map((p) => api(p, 'GET', 'profil')))).filter((p) => p.badges.includes('picasso')).length === 4);
await chef.click('[data-act=rejouer]'); ok('rejouer : retour au salon', await attend(deux, '#combien', /4 joueurs/));
console.log('erreurs de page', erreurs, 'KO', ko); if (ko) console.log(fs.readFileSync(B + '/dev.log', 'utf8').split('\n').filter((l) => /rror/.test(l)).slice(0, 10).join('\n'));
await b.close(); process.exit(ko || erreurs.length ? 1 : 0);
