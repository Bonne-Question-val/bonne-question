/* Dernier Appel : l'équilibre (environ 15 minutes d'attente avant chaque ville, une fois tout au maximum), puis une vraie partie dans un navigateur. */
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { chromium } from 'playwright';
const R = path.join(import.meta.dirname, '..', 'public'), page = fs.readFileSync(R + '/jeux/appel/index.html', 'utf8');
let ko = 0; const ok = (nom, v, x) => { if (!v) ko++; console.log(v ? 'ok ' : 'KO ', nom, v || x === undefined ? '' : JSON.stringify(x)); };
const { VILLES, AMELIOS, EQUIPE, chiffres, modele, conseil, autres } = new Function(page.slice(page.indexOf('/* ECO'), page.indexOf('/* FIN ECO */')) + 'return { VILLES, AMELIOS, EQUIPE, chiffres, modele, conseil, autres };')();
/* un joueur moyen : il achète tout, lance chaque dernier appel, attrape un imprévu sur deux et livre une commande toutes les 140 secondes */
const nivs = [{}, {}, {}, {}, {}], E = {}, attentes = [], dt = 2; let A = 0, etoiles = 0, livrees = 0, avance = 0, t = 0;
for (let v = 0; v < 5; v++) {
  let max = null;
  for (;;) {
    let c; while ((c = conseil(nivs[v], E, v)) && A >= c.cout) { A -= c.cout; nivs[v][c.a[0]] = (nivs[v][c.a[0]] || 0) + 1; }
    if (!c) { max ??= t; if (v === 4) break; if (A >= VILLES[v + 1].prix) { A -= VILLES[v + 1].prix; attentes.push((t - max) / 60); break; } }
    const m = modele(nivs[v], E, v), f = autres(nivs, E, v, v); A += (m.rev * 1.167 + f + (m.rev + f) * .13) * dt; etoiles += m.flux / chiffres(nivs[v], E, v).sieges * 1.167 * dt;
    if (nivs[v].quai && (avance += dt / 140) >= 1) { avance--; livrees++; etoiles += 3; A += (m.rev + f) * 25 * (1 + (E.negoce || 0) * .1); E.renom = Math.floor((Math.sqrt(1 + 1.6 * livrees) - 1) / 2); }
    const k = EQUIPE.map((e) => e[0]).filter((k) => (E[k] || 0) < 10).sort((a, b) => (E[a] || 0) - (E[b] || 0))[0], prix = 10 * ((E[k] || 0) + 1); if (k && etoiles >= prix) { etoiles -= prix; E[k] = (E[k] || 0) + 1; }
    if ((t += dt) > 1e5) break;
  }
}
ok('environ 15 minutes avant chaque ville', attentes.length === 4 && attentes.every((x) => x > 12 && x < 18), attentes);
ok('chaque amélioration et chaque personne dit à quoi elle sert', AMELIOS.every((a) => a[7]?.length > 15) && EQUIPE.every((e) => e[4]?.length > 30));

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2' }, s = http.createServer((q, r) => { try { const f = path.join(R, path.normalize(q.url.split('?')[0])), d = fs.readFileSync(f); r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'text/plain' }); r.end(d); } catch (e) { r.writeHead(404); r.end(); } }).listen(0); await new Promise((r) => s.once('listening', r));
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : {}), erreurs = [], dehors = [], U = `http://localhost:${s.address().port}/jeux/appel/index.html`;
const ouvre = async (vue, partie) => { const p = await b.newPage({ viewport: vue }); p.on('pageerror', (e) => erreurs.push(e.message)); p.on('request', (q) => q.url().startsWith('http://localhost') || dehors.push(q.url())); await p.addInitScript((d) => { if (d && !localStorage.getItem('dernier-appel-3')) localStorage.setItem('dernier-appel-3', JSON.stringify({ ...d, vu: Date.now() })); }, partie); await p.goto(U); return p; };
const lit = (p) => p.evaluate(() => { dispatchEvent(new Event('pagehide')); return JSON.parse(localStorage.getItem('dernier-appel-3')); });
{ const p = await ouvre({ width: 390, height: 700 }, { argent: 9000, etoiles: 20, ville: 0, ouvertes: 0, nivs: [{ sieges: 2 }, {}, {}, {}, {}], eq: {}, vols: 3 });   // une sauvegarde d'avant les gares
  await p.click('nav button:nth-child(4)'); ok('ancienne partie reprise, gare à ouvrir', /Ouvrir la gare/.test(await p.innerText('#liste')) && (await lit(p)).nivs[0].sieges === 2); await p.locator('#liste .ligne button').first().click(); ok('gare ouverte : trois commandes', (await lit(p)).nivs[0].quai === 1 && (await lit(p)).com.length === 3);
  await p.click('nav button:nth-child(5)'); await p.locator('#liste .ligne button').first().click(); ok('une étoile recrute l’équipe', (await lit(p)).eq.chef === 1 && await p.locator('.tete').count() === 8); ok('téléphone : rien ne dépasse', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('nav button')].every((x) => x.getBoundingClientRect().right <= innerWidth + 1))); await p.close(); }
{ const p = await ouvre({ width: 1280, height: 800 }, { argent: 30000, etoiles: 0, ville: 0, ouvertes: 0, nivs: [{ quai: 1 }, {}, {}, {}, {}], eq: {}, stock: [20, 0, 0, 0, 0], com: [{ q: [5, 0, 0, 0, 0], s: 20, e: 2, c: 0 }], livrees: 4, vols: 3 });
  await p.click('nav button:nth-child(4)'); await p.locator('#liste .ligne button').first().click(); const d = await lit(p); ok('commande livrée : caisses, étoiles, renommée', d.stock[0] < 17 && d.etoiles >= 2 && d.livrees === 5 && d.eq.renom === 1, d); ok('la renommée est annoncée', /renommée 1/i.test(await p.innerText('#boite'))); await p.click('#boite button');
  await p.click('nav button:nth-child(6)'); await p.locator('#liste .ligne button:not([disabled])').first().click(); const e = await lit(p); ok('ville suivante ouverte et payée', e.ville === 1 && e.argent < 30000 && /ajaccio/i.test(await p.innerText('#ville')), e); ok('le port remplace la gare', /Port/.test(await p.innerText('nav'))); await p.close(); }
ok('rien ne vient d’ailleurs', !dehors.length, dehors); ok('aucune erreur', !erreurs.length, erreurs);
await b.close(); s.close(); console.log(ko ? ko + ' à corriger' : 'tout va bien'); process.exit(ko ? 1 : 0);
