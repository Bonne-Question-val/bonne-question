/* Version d'essai sans serveur, avec des joueurs inventés. « node outils/essai.mjs » l'écrit dans essai/ ; « npm run jouer » la montre sur http://localhost:8080 */
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
const R = path.join(import.meta.dirname, '..'), E = `${R}/${process.env.ESSAI || 'essai'}`;   // ESSAI : un autre dossier, pour que deux essais tournent en même temps
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json; charset=utf-8', css: 'text/css', svg: 'image/svg+xml', webp: 'image/webp', woff2: 'font/woff2' };
fs.rmSync(E, { recursive: true, force: true }); fs.cpSync(R + '/public', E, { recursive: true }); fs.rmSync(E + '/js/reseau.js');
/* les vraies règles des jeux, qui tournent ici dans le navigateur */
fs.mkdirSync(E + '/js/regles'); for (const f of fs.readdirSync(R + '/serveur/jeux').filter((x) => x !== 'essai.js')) fs.writeFileSync(`${E}/js/regles/${f}`, fs.readFileSync(`${R}/serveur/jeux/${f}`, 'utf8').replaceAll('../../public/js/', '../'));
fs.writeFileSync(E + '/index.html', fs.readFileSync(E + '/index.html', 'utf8').replace('</title>', `</title>
<meta name="claude:search" content="Version d’essai du site de mini-jeux Bonne Question : salle d’arcade rouge et noire, bornes à ouvrir, neuf jeux solo jouables, salle Soirée au néon, salons d’attente, classement du mois, profil avec niveau, badges et tenues de la mascotte Bé-Ku. Joueurs et scores inventés.">
<meta name="version" content="essai">`));
if (process.argv.includes('--montre')) http.createServer((q, r) => { const f = path.join(E, path.normalize(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (x, d) => { r.writeHead(x ? 404 : 200, { 'content-type': TYPES[path.extname(f).slice(1)] || 'text/plain' }); r.end(d); }); }).listen(+process.env.PORT || 8080, () => console.log('http://localhost:' + (process.env.PORT || 8080)));
