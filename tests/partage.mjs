/* Le site d'essai à partager, au vrai serveur : on entre avec un pseudo et la clé du lien, puis deux personnes jouent ensemble au jeu pas encore sorti. « node tests/partage.mjs » */
import { spawn, spawnSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { chromium } from 'playwright';
import { BORNES } from '../public/js/catalogue.js';
const R = path.join(import.meta.dirname, '..'), PORT = 8980, U = process.env.SITE || `http://localhost:${PORT}`, CLE = process.env.CLE || 'cle-des-essais', B = fs.mkdtempSync(os.tmpdir() + '/bqp-'), D = R + '/tests/captures/';
let ko = 0; const ok = (nom, v, x) => { if (!v) ko++; console.log(v ? 'ok ' : 'KO ', nom, v || x === undefined ? '' : JSON.stringify(x)); }, dort = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(D, { recursive: true });
if (!process.env.SITE) {   // SITE et CLE : essayer un site déjà en ligne
  if (!process.env.DEJA) spawnSync('node', [R + '/outils/construire.mjs'], { stdio: 'inherit' });
  const journal = fs.openSync(B + '/dev.log', 'w'), dev = spawn('node', [R + '/node_modules/wrangler/bin/wrangler.js', 'dev', '--local', '--env', 'partage', '--persist-to', B, '--port', PORT, '--inspector-port', '9080', '--var', 'CLE_PARTAGE:' + CLE], { cwd: R, env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' }, stdio: ['ignore', journal, journal] });
  process.on('exit', () => dev.kill());
  for (let i = 0; ; i++) { try { if ((await fetch(U)).ok) break; } catch (e) { /* pas encore prêt */ } if (i > 60) { console.log(fs.readFileSync(B + '/dev.log', 'utf8')); process.exit(1); } await dort(500); }
}
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : {}), erreurs = [];
const neuf = async (vue) => { const c = await b.newContext({ viewport: { width: 1366, height: 768 }, ...vue }), p = await c.newPage(); p.setDefaultTimeout(20_000); p.on('pageerror', (e) => erreurs.push(e.message)); return p; };
const texte = (p, s) => p.locator(s).first().innerText(), attend = async (p, s, re) => { for (let i = 0; i < 100; i++) { if (re.test(await texte(p, s).catch(() => ''))) return true; await dort(100); } return false; };
const entre = async (p, nom) => { await p.fill('#pseudo', nom); await p.click('[data-form=pseudo] .bouton'); };

const a = await neuf(), c = await neuf({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
await a.goto(U + '/'); await entre(a, 'Alix'); ok('sans la clé du lien, on n’entre pas', await attend(a, '#faute', /lien complet/));
ok('pas de connexion Discord ici', await a.evaluate(async () => (await fetch('/api/connexion', { redirect: 'manual' })).status) >= 400);
await a.goto(`${U}/?cle=${CLE}`); await a.screenshot({ path: D + 'partage-entree.png' }); await entre(a, '<b>Alix</b>'); ok('avec elle, un pseudo suffit', await attend(a, '.moi', /<b>Alix<\/b>/)); ok('le site dit que c’est un essai', /Site d’essai/.test(await texte(a, '.version')));
const jeu = BORNES.find((x) => x.ouvert === 'essai') || BORNES.find((x) => x.id === 'rempart');
await a.goto(`${U}/?cle=${CLE}#borne-${jeu.id}`); await a.click('[data-act=nouvelle]'); await a.click('#volet .rouge'); await a.waitForSelector('.code');
await a.evaluate(() => { navigator.clipboard.writeText = async (t) => { window.copie = t; }; }); await a.click('[data-act=inviter]'); const lien = await a.evaluate(() => window.copie); ok('le lien d’invitation contient la clé et le salon', lien.includes(`?cle=${CLE}#salle-`), lien);
await c.goto(lien); await entre(c, 'Sacha'); ok('l’invité arrive droit dans le salon', await attend(c, '#combien', /2 joueurs/) && await attend(a, '#places', /Sacha/));
ok('rien ne déborde sur téléphone', await c.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
await c.click('[data-act=pret]'); await a.click('[data-act=lancer]:not([disabled])');
if (jeu.id === 'rempart') {
  await a.click('[data-mode=marathon]'); await a.click('[data-td=lancer]'); for (const p of [a, c]) await p.waitForSelector('.td-terrain');
  ok('la partie avance chez les deux', await attend(a, '.td-vague', /dans 1[0-3] s/) && await attend(c, '.td-vague', /dans (1[0-3]|\d) s/));
  await a.click('[data-outil=viseur]'); const r = await a.locator('.td-terrain').boundingBox(); const pieces = async () => +(await texte(a, '.td-pieces b')), avant = await pieces();
  for (let y = 1; y < 8 && await pieces() === avant; y++) for (let x = 1; x < 11 && await pieces() === avant; x++) { await a.keyboard.press('Escape'); await a.keyboard.press('1'); await a.mouse.click(r.x + r.width * (x + .5) / 11, r.y + r.height * (y + .5) / 7.5); await dort(250); }
  ok('une tour se pose', await pieces() < avant); await dort(1000); await a.screenshot({ path: D + 'partage-pc.png' }); await c.screenshot({ path: D + 'partage-telephone.png' });
  ok('la partie est la même des deux côtés', await texte(a, '.td-vague strong') === await texte(c, '.td-vague strong'));
}
ok('page rechargée : toujours là', (await c.reload(), await attend(c, 'body', /Quitter/)));
console.log('erreurs de page', erreurs, 'KO', ko); await b.close(); process.exit(ko || erreurs.length ? 1 : 0);
