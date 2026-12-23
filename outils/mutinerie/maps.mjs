/* Refait les maps de Mutinerie à partir de maps.js : images (public/images/mutinerie/), grille et données (public/js/jeux/mutinerie/cartes.js).
   « node outils/mutinerie/maps.mjs », ou avec le nom d'une seule map : lycee, centrale, vaisseau, accueilLycee, accueilCentrale, accueilVaisseau. Dit aussi si une mission est posée à un endroit inaccessible. */
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { chromium } from 'playwright';
const R = path.join(import.meta.dirname, '..', '..'), I = R + '/public/images/mutinerie', TYPES = { js: 'text/javascript', html: 'text/html', woff2: 'font/woff2' };
const ECHELLE = 64, CARRE = 32, PROFONDEUR = 24;   // pixels par unité ; taille d'un morceau d'image, en unités
const serveur = http.createServer((q, r) => fs.readFile(path.join(R, path.normalize(new URL(q.url, 'http://x').pathname)), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[q.url.split('.').pop()] || 'text/plain' }); r.end(d); })); await new Promise((f) => serveur.listen(0, f));
const nav = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await nav.newPage(); p.setDefaultTimeout(600_000); p.on('pageerror', (e) => { console.error(e.message); process.exit(1); });
await p.goto(`http://localhost:${serveur.address().port}/outils/mutinerie/maps.html`); await p.waitForFunction('window.pret');
fs.mkdirSync(I, { recursive: true });
const pose = (f, url) => { const d = Buffer.from(url.split(',')[1], 'base64'); fs.writeFileSync(`${I}/${f}`, d); return d.length; };
const sortie = fs.existsSync(R + '/public/js/jeux/mutinerie/cartes.js') ? { ...(await import('../../public/js/jeux/mutinerie/cartes.js')).default } : {}, seules = process.argv.slice(2), X0 = -1.5, Y0 = -3; let faute = 0;
for (const id of await p.evaluate(() => Object.keys(M))) {
  if (seules.length && !seules.includes(id)) continue;
  const d = await p.evaluate((id) => { const { deco, salles, ...m } = M[id]; return JSON.parse(JSON.stringify({ ...m, salles: salles.map(({ id, n, r, plus }) => ({ id, n, r, plus })) })); }, id);
  const L = d.w + 3, H = Math.ceil((d.h + 1.5) * .809 - Y0), nx = Math.ceil(L / CARRE), ny = Math.ceil(H / CARRE); let poids = 0;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const w = Math.min(CARRE, L - i * CARRE), h = Math.min(CARRE, H - j * CARRE); poids += pose(`${id}-${j}${i}.webp`, await p.evaluate((a) => image(...a), [id, X0 + i * CARRE, Y0 + j * CARRE, w, h, ECHELLE, .82])); }
  poids += pose(`${id}.webp`, await p.evaluate((a) => image(...a), [id, X0, Y0, L, H, 10, .8]));
  poids += pose(`${id}-z.png`, await p.evaluate((a) => O.profondeur(...a), [X0, Y0, L, H, PROFONDEUR]));
  const g = await p.evaluate((id) => { const g = O.grille(M[id]); return { W: g.W, H: g.H, plein: [...g.plein], opaque: [...g.opaque] }; }, id), { W } = g;
  /* où peut se tenir le centre d'un robot : à 40 cm de tout obstacle */
  const libre = new Uint8Array(W * g.H); for (let j = 2; j < g.H - 2; j++) for (let i = 2; i < W - 2; i++) { let v = 1; for (let a = -2; a <= 2 && v; a++) for (let b = -2; b <= 2; b++) if (a * a + b * b < 6 && g.plein[(j + a) * W + i + b]) { v = 0; break; } libre[j * W + i] = v; }
  const vu = new Uint8Array(W * g.H), pile = [], depuis = (x, z) => { let bon = -1, dm = 1e9; for (let j = 0; j < g.H; j++) for (let i = 0; i < W; i++) if (libre[j * W + i]) { const q = Math.hypot((i + .5) / 4 - x, (j + .5) / 4 - z); if (q < dm) { dm = q; bon = j * W + i; } } return [bon, dm]; };
  pile.push(depuis(d.depart[0], d.depart[1] + 2)[0]); vu[pile[0]] = 1; while (pile.length) { const k = pile.pop(); for (const n of [k - 1, k + 1, k - W, k + W]) if (libre[n] && !vu[n]) { vu[n] = 1; pile.push(n); } }
  for (let k = 0; k < libre.length; k++) libre[k] = vu[k];
  const cale = (quoi, x, z) => { const [k, q] = depuis(x, z); if (q > 1.5) { faute++; console.log(`  ${id} : « ${quoi} » est trop loin d'un endroit accessible (${x}, ${z}, à ${q.toFixed(1)})`); } return [+((k % W + .5) / 4).toFixed(2), +((Math.floor(k / W) + .5) / 4).toFixed(2)]; };
  for (const x of d.postes) [x.x, x.z] = cale(x.id, x.x, x.z); for (const t of d.taches) t.e = t.e.map(([s, x, z]) => [s, ...cale(t.n, x, z)]); d.trappes = d.trappes.map((r) => r.map(([x, z]) => cale('trappe', x, z)));
  d.departs = Array.from({ length: 10 }, (_, i) => cale('départ', d.depart[0] + Math.sin(i / 5 * Math.PI) * 2.6, d.depart[1] + Math.cos(i / 5 * Math.PI) * 2.6));
  /* les portes : là où un couloir touche une salle */
  d.portes = []; for (const s of d.salles) for (const r of [s.r, ...(s.plus || [])]) for (const c of d.couloirs) { const [x, z, w, h] = r, [a, b, u, v] = c, X = Math.max(x, a), X2 = Math.min(x + w, a + u), Z = Math.max(z, b), Z2 = Math.min(z + h, b + v);
    if (X2 - X > 1.5 && (Math.abs(b + v - z) < .01 || Math.abs(z + h - b) < .01)) d.portes.push({ s: s.id, r: [X, Math.abs(b + v - z) < .01 ? z - .5 : z + h, X2 - X, .5] });
    else if (Z2 - Z > 1.5 && (Math.abs(a + u - x) < .01 || Math.abs(x + w - a) < .01)) d.portes.push({ s: s.id, r: [Math.abs(a + u - x) < .01 ? x - .5 : x + w, Z, .5, Z2 - Z] }); }
  Object.assign(d, { id, W, H: g.H, image: { x: X0, y: Y0, l: L, h: H, carre: CARRE, nx, ny }, libre: await p.evaluate((a) => b64(a), [...libre]), opaque: await p.evaluate((a) => b64(a), g.opaque) }); sortie[id] = d;
  console.log(`${d.nom} : ${Math.round(poids / 1024)} Ko d'images, ${d.taches.length} missions, ${d.portes.length} portes, ${Math.round(100 * vu.reduce((a, b) => a + b, 0) / vu.length)} % de sol libre`);
}
fs.writeFileSync(R + '/public/js/jeux/mutinerie/cartes.js', '/* Fabriqué par outils/mutinerie/maps.mjs : ne pas modifier à la main. */\nexport default ' + JSON.stringify(sortie) + ';\n');
await nav.close(); serveur.close(); process.exit(faute ? 1 : 0);
