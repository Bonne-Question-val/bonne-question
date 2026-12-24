/* Une vraie partie de Câble rouge à deux navigateurs, sur un serveur local : un ordinateur et un téléphone. « node tests/cable.mjs [dossier] », environ une minute ; avec un dossier, y range des images. */
import { spawn, spawnSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { chromium } from 'playwright';
import { solution } from './cable-regles.mjs';
const R = path.join(import.meta.dirname, '..'), PORT = 8980, FAUX = 8981, U = `http://localhost:${PORT}`, D = process.argv[2], B = fs.mkdtempSync(os.tmpdir() + '/bqc-'), env = { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' }, W = R + '/node_modules/wrangler/bin/wrangler.js';
let ko = 0; const ok = (nom, v, x) => { if (!v) ko++; console.log(v ? 'ok ' : 'KO ', nom, v || x === undefined ? '' : JSON.stringify(x)); }, dort = (ms) => new Promise((r) => setTimeout(r, ms));
if (!process.env.DEJA) spawnSync('node', [R + '/outils/construire.mjs'], { stdio: 'inherit' });
const sql = spawnSync('node', [W, 'd1', 'execute', 'bonne-question', '--local', '--persist-to', B, '--file', R + '/serveur/schema.sql'], { cwd: R, env, encoding: 'utf8' }); if (sql.status) { console.log(sql.stdout, sql.stderr); process.exit(1); }
const journal = fs.openSync(B + '/dev.log', 'w');
const enfants = [spawn('node', [R + '/tests/faux.mjs'], { env: { ...env, FAUX, SITE: U } }), spawn('node', [W, 'dev', '--local', '--persist-to', B, '--port', PORT, '--inspector-port', '9080', '--var', `DISCORD:http://localhost:${FAUX}`, '--var', 'DISCORD_ID:42', '--var', 'SERVEUR_ID:777'], { cwd: R, env, stdio: ['ignore', journal, journal] })];
process.on('exit', () => enfants.forEach((p) => p.kill()));
for (let i = 0; ; i++) { try { if ((await fetch(U)).ok) break; } catch (e) { /* pas encore prêt */ } if (i > 60) { console.log(fs.readFileSync(B + '/dev.log', 'utf8')); process.exit(1); } await dort(500); }
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : {}), erreurs = [];
const neuf = async (qui, options) => {
  const c = await b.newContext(options); await c.addCookies([{ name: 'faux', value: qui, domain: 'localhost', path: '/' }]); const p = await c.newPage(); p.on('pageerror', (e) => erreurs.push(e.message)); p.setDefaultTimeout(15_000);
  p.on('websocket', (w) => w.on('framereceived', ({ payload }) => { try { const m = JSON.parse(payload); if (m.t === 'partie') { p.v = m.v; p.recus = (p.recus || 0) + 1; } } catch (e) { /* pong */ } }));
  await p.goto(U + '/#accueil'); await p.locator('[data-act=connexion]').first().click(); await p.waitForSelector('.moi'); return p;
};
const api = (p, m, r, c) => p.evaluate(async ([m, r, c]) => { const x = await fetch('/api/' + r, { method: m, body: c && JSON.stringify(c) }); return x.json(); }, [m, r, c]);
const quand = async (f, n = 150) => { for (let i = 0; i < n; i++) { if (await f()) return true; await dort(50); } return false; }, texte = (p, s) => p.locator(s).first().innerText().catch(() => '');
const pc = await neuf('1', { viewport: { width: 1366, height: 768 } }), tel = await neuf('2', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), la = [pc, tel];
const { code } = await api(pc, 'POST', 'salles', { jeu: 'cable', publique: false, maximum: 2 }); for (const p of la) await p.goto(`${U}/#salle-${code}`);
await tel.click('[data-act=pret]'); await pc.click('[data-act=lancer]:not([disabled])'); await Promise.all(la.map((p) => p.waitForSelector('.c-avant'))); ok('les deux ont un rôle différent', pc.v.role !== tel.v.role, [pc.v.role, tel.v.role]);
const largeurs = async (ou) => { for (const p of la) { const l = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (l > 0) erreurs.push(`${ou} : la page déborde de ${l}`); } };

/* fait une épreuve avec les vrais boutons */
async function fait(op, le, i) {
  const m = op.v.machine, x = m.epreuves[i], n = le.v.notice, z = op.locator(`[data-i="${i}"]`), s = () => solution(op.v.machine, n, i, Date.now());
  await le.click(`[data-page=${x.q}]`); if (D && !fs.existsSync(`${D}/${x.q}.png`)) { await op.screenshot({ path: `${D}/${x.q}.png` }); await le.screenshot({ path: `${D}/${x.q}-notice.png` }); } await largeurs(x.q);
  const suivi = async (f) => { const r = op.recus; await f(); await quand(() => op.recus > r); };
  if (x.q === 'cables') { await z.locator(`[data-pose="${s()}"]`).click(); await suivi(() => z.locator('[data-va]').click()); }
  if (x.q === 'symboles') for (let k = 0; k < 4; k++) await suivi(() => z.locator(`[data-joue="${s()}"]`).click());
  if (x.q === 'jauge') { const but = n.jauge[x.couleur][x.signe]; await suivi(() => op.evaluate(([i, but]) => new Promise((r) => { const z = document.querySelector(`[data-i="${i}"]`), t = () => { const a = +/rotate\(([\d.]+)/.exec(z.querySelector('.c-aiguille').getAttribute('transform') || '')?.[1]; if (a > (but - .75) * 30 && a < (but - .25) * 30) { z.querySelector('[data-stop]').click(); r(); } else requestAnimationFrame(t); }; t(); }), [i, but])); }   // vise à l'œil, sur l'aiguille affichée
  if (x.q === 'leviers') { const bon = s(); for (let k = 0; k < 5; k++) if ((await z.locator(`[data-levier="${k}"]`).getAttribute('aria-pressed') === 'true') !== bon[k]) await z.locator(`[data-levier="${k}"]`).click(); await suivi(() => z.locator('[data-va]').click()); }
  if (x.q === 'mots') for (let k = 0; k < 2; k++) await suivi(() => z.locator(`[data-joue="${s()}"]`).click());
  if (x.q === 'cadenas') { const bon = s(); for (let k = 0; k < 3; k++) { const plus = bon[k] <= 5; for (let j = 0; j < (plus ? bon[k] : 10 - bon[k]); j++) await z.locator(`[data-roue="${k}"][data-de="${plus ? 1 : 9}"]`).click(); } await suivi(() => z.locator('[data-va]').click()); }
  if (x.q === 'sol') while (op.v.phase === 'jeu' && op.v.machine.epreuves[i] && !op.v.machine.epreuves[i].fait && op.v.k === tel.v.k) { const k = op.v.k; await suivi(() => z.locator(`[data-joue="${s()}"]`).click()); if (op.v.k !== k) break; }
}
const vues = new Set(), prets = async () => { for (const p of la) await p.click('[data-g=pret]'); await quand(() => la.every((p) => p.v.phase === 'jeu')); };
for (let n = 0; n < 5; n++) {
  if (D && n === 1) await tel.screenshot({ path: `${D}/avant.png` });
  await prets(); const op = pc.v.role === 'machine' ? pc : tel, le = op === pc ? tel : pc, nb = op.v.nombre;
  ok(`machine ${n + 1} : chacun sa moitié`, op.v.machine && !op.v.notice && le.v.notice && !le.v.machine && !await le.locator('.c-machine').count() && !await op.locator('.c-notice').count());
  if (n === 0) {
    const bon = solution(op.v.machine, le.v.notice, 0, 0), faux = op.v.machine.epreuves[0].cables.findIndex((_, i) => i !== bon); await op.click(`[data-pose="${faux}"]`); await op.click('[data-va]'); ok('une erreur se voit chez les deux', await quand(async () => /1 erreur/.test(await texte(op, '.c-erreurs')) && /1 erreur/.test(await texte(le, '.c-erreurs'))));
    await le.goto(U + '/#accueil'); ok('un absent : le temps s’arrête', await quand(() => op.locator('.c-pause:not([hidden])').count())); const t = await texte(op, '.c-temps'); await dort(1500); ok('le temps ne bouge plus', t === await texte(op, '.c-temps'), t); await le.goto(`${U}/#salle-${code}`); await le.waitForSelector('.c-notice'); ok('il revient : la partie reprend', await quand(async () => !await op.locator('.c-pause:not([hidden])').count()));
    await op.reload(); await op.waitForSelector('.c-machine'); ok('page rechargée : la machine est là, câble coupé compris', await op.locator('[data-pose]:disabled').count() === 1);
  }
  const k = op.v.k; for (let i = 0; i < nb; i++) { vues.add(op.v.machine.epreuves[i].q); const er = op.v.erreurs; await fait(op, le, i); if (op.v.k === k && op.v.phase === 'jeu' && (op.v.erreurs !== er || !op.v.machine.epreuves[i].fait)) { ok('épreuve ratée', false, [op.v.machine.epreuves[i], op.v.erreurs]); process.exit(1); } }
  ok(`machine ${n + 1} désamorcée`, await quand(() => la.every((p) => p.v.k !== k || p.v.phase === 'fin')));
}
ok('les sept épreuves sont passées', vues.size === 7, [...vues]); ok('gagné, avec le temps', await quand(async () => /Cinq machines en \d+:\d\d/.test(await texte(tel, '.c-fin')))); if (D) await pc.screenshot({ path: `${D}/fin.png` });
const l = (await api(pc, 'GET', 'classement?jeu=cable')).lignes.map((x) => x.points).join(); ok('25 points chacun', l === '25,25', l); { const [, min, s] = /en (\d+):(\d\d)/.exec(await texte(tel, '.c-fin')) || [], r = (await api(pc, 'GET', 'borne?jeu=cable')).records[0]?.valeur; ok('record : le temps affiché à la fin', r > 0 && r === min * 60 + +s, [r, min, s]); }   // les robots vont vite : pas de durée minimum
await pc.click('[data-act=rejouer]'); await tel.click('[data-act=pret]'); await pc.selectOption('#reglage', 'expert'); await pc.click('[data-act=lancer]:not([disabled])'); await Promise.all(la.map((p) => p.waitForSelector('.c-avant'))); await quand(() => la.every((p) => p.v.phase === 'avant')); await prets();
{ const op = pc.v.role === 'machine' ? pc : tel, le = op === pc ? tel : pc, bon = solution(op.v.machine, le.v.notice, 0, 0); let n = 0; for (let i = 0; n < 3; i++) if (i !== bon) { n++; await op.click(`[data-pose="${i}"]`); await op.click('[data-va]'); await quand(() => op.v.erreurs === n || op.v.phase === 'fin'); } ok('expert : trois erreurs et c’est fini', await quand(async () => /Boum/.test(await texte(le, '.c-fin')))); if (D) { await dort(700); await le.screenshot({ path: `${D}/boum.png` }); } }
console.log('erreurs de page', erreurs, 'KO', ko); await b.close(); process.exit(ko || erreurs.length ? 1 : 0);
