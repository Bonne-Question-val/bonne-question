/* Rassemble dans pour-claude.txt ce que Claude doit lire pour aider : npm run pour-claude [fichier en plus]…
   À joindre à une conversation sur claude.ai. Sans rien : de quoi créer un mini-jeu. */
import fs from 'node:fs'; import path from 'node:path';
const R = path.join(import.meta.dirname, '..');
const BASE = ['CLAUDE.md', 'README.md', 'public/js/catalogue.js', 'serveur/jeux/index.js', 'serveur/jeux/essai.js', 'public/js/jeux/gribouille.essai.js', 'public/style.css'];
const plus = process.argv.slice(2).map((f) => path.relative(R, path.resolve(f))), liste = [...new Set([...BASE, ...plus])];
for (const f of liste) if (f.startsWith('..') || !fs.existsSync(path.join(R, f))) { console.error('Fichier introuvable : ' + f); process.exit(1); }
fs.writeFileSync(R + '/pour-claude.txt', liste.map((f) => `===== ${f} =====\n${fs.readFileSync(path.join(R, f), 'utf8')}`).join('\n'));
console.log(`pour-claude.txt est prêt : ${liste.length} fichiers, ${Math.round(fs.statSync(R + '/pour-claude.txt').size / 1024)} Ko.`);
