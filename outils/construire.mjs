/* Embarque les fichiers de public/ dans le serveur (paquet/). N'y vont pas : essai.js, qui invente des joueurs, et l'ancien Mutinerie de NEON GAMES, qui n'est plus utilisé. */
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto';
const R = path.join(import.meta.dirname, '..'), P = R + '/public', Q = R + '/paquet';
export const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', woff2: 'font/woff2' };
fs.rmSync(Q, { recursive: true, force: true }); fs.mkdirSync(Q);
const tous = fs.readdirSync(P, { recursive: true }).filter((f) => fs.statSync(path.join(P, f)).isFile() && !f.endsWith('essai.js') && !/^jeux.mutinerie/.test(f)).map((f) => f.replaceAll('\\', '/')).sort();
const lignes = tous.map((f, i) => {
  const d = fs.readFileSync(path.join(P, f)); fs.writeFileSync(`${Q}/${i}.bin`, d);
  return `  ${JSON.stringify('/' + (f === 'index.html' ? '' : f))}: { d: d${i}, type: ${JSON.stringify(TYPES[path.extname(f).slice(1)])}, marque: '"${createHash('sha256').update(d).digest('hex').slice(0, 16)}"' },`;
});
fs.writeFileSync(Q + '/fichiers.js', tous.map((f, i) => `import d${i} from './${i}.bin';`).join('\n') + '\nexport default {\n' + lignes.join('\n') + '\n};\n');
/* les tables, que le serveur crée lui-même quand il en manque */
fs.writeFileSync(Q + '/tables.js', 'export default ' + JSON.stringify(fs.readFileSync(R + '/serveur/schema.sql', 'utf8').replace(/^--.*$/gm, '').split(';').map((x) => x.trim()).filter(Boolean), null, 1) + ';\n');
console.log(tous.length, 'fichiers');
