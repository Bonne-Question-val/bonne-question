/* Refait les images du zoo : node outils/zoo/photo.mjs. Ouvre les modèles 3D dans Chromium, les photographie et range tout dans public/jeux/zoo/. */
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { chromium } from 'playwright';
const R = path.join(import.meta.dirname, '../..'), D = R + '/public/jeux/zoo', T = { js: 'text/javascript', html: 'text/html', woff2: 'font/woff2' };
const s = http.createServer((q, r) => fs.readFile(path.join(R, path.normalize(decodeURI(q.url.split('?')[0]))), (x, d) => { r.writeHead(x ? 404 : 200, { 'content-type': T[q.url.split('.').pop()] || 'text/plain' }); r.end(d); })).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
/* « node outils/zoo/photo.mjs base » ne refait qu'une planche */
const tout = ['animaux', 'base', 'batiments'], quoi = process.argv.slice(2).length ? process.argv.slice(2) : tout, F = D + '/planches.js';
fs.mkdirSync(D, { recursive: true }); const plan = fs.existsSync(F) ? (await import(F)).default : {};
await Promise.all(quoi.map(async (q) => {
  const p = await b.newPage(); p.on('pageerror', (e) => console.error(e.message)); p.on('console', (m) => m.type() === 'error' && console.error(m.text().slice(0, 200))); p.setDefaultTimeout(0);
  await p.goto(`http://localhost:${s.address().port}/outils/zoo/photo.html`); await p.waitForFunction(() => window.pret, null, { timeout: 20000 });
  const r = await p.evaluate((x) => window.fait(x), q); for (const k of Object.keys(plan)) if (k.replace(/\d+$/, '') === q) delete plan[k];
  for (const f of fs.readdirSync(D)) if (f.replace(/\d*\.webp$/, '') === q) fs.rmSync(`${D}/${f}`);
  for (const [id, u, w, h] of r.sorties) { const d = Buffer.from(u.split(',')[1], 'base64'); fs.writeFileSync(`${D}/${id}.webp`, d); console.log(id, w, h, Math.round(d.length / 1024) + ' Ko', Object.keys(r.plan[id]).length, 'images'); } Object.assign(plan, r.plan);
}));
fs.writeFileSync(F, '/* Écrit par outils/zoo/photo.mjs, ne pas modifier. Planche, puis image : [x, y, largeur, hauteur, ancre x, ancre y], deux pixels pour un pixel du jeu. */\nexport default ' + JSON.stringify(plan) + ';\n');
await b.close(); s.close();
