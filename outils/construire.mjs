/* Embarque les fichiers de public/ dans le serveur (paquet/). N'y vont pas : essai.js, qui invente des joueurs, et l'ancien Mutinerie de NEON GAMES, qui n'est plus utilisé.
   index.html est complété ici pour s'afficher vite, même avec une petite connexion : voir « Petite connexion » dans README.md. Sans ce passage (npm run jouer), le site marche pareil, en un peu moins rapide. */
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto';
import { bornes, enseigne, menu } from '../public/js/accueil.js';
const R = path.join(import.meta.dirname, '..'), P = R + '/public', Q = R + '/paquet';
export const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', woff2: 'font/woff2' };
fs.rmSync(Q, { recursive: true, force: true }); fs.mkdirSync(Q);
const tous = fs.readdirSync(P, { recursive: true }).filter((f) => fs.statSync(path.join(P, f)).isFile() && !f.endsWith('essai.js') && !/^jeux.mutinerie/.test(f)).map((f) => f.replaceAll('\\', '/')).sort();
const lit = (f) => fs.readFileSync(path.join(P, f), 'utf8'), sha = (d, forme) => createHash('sha256').update(d).digest(forme);
const v = (f) => `${f}?v=${sha(fs.readFileSync(path.join(P, f)), 'hex').slice(0, 8)}`;

/* ---- index.html : le style dans la page, la salle déjà dessinée, et la version de chaque fichier de code */
/* chaque fichier de js/ garde son nom dans le code ; cette table donne l'adresse exacte (« ?v= »), que le navigateur peut garder un an. Un vieux navigateur l'ignore et prend l'adresse simple. */
const TABLE = JSON.stringify({ imports: Object.fromEntries(tous.filter((f) => /^js\/.*\.(js|css)$/.test(f) && f !== 'js/app.js').map((f) => ['/' + f, '/' + v(f)])) });
/* avant le premier affichage : l'adresse mène-t-elle ailleurs qu'à l'accueil, et la connexion est-elle petite ? */
const DEPART = `(()=>{const r=document.documentElement.classList,c=navigator.connection,n=performance.getEntriesByType('navigation')[0];if(location.hash&&!/^#(accueil$|borne-)/.test(location.hash))r.add('ailleurs');if(c&&(c.saveData||/2g|3g/.test(c.effectiveType))||n&&n.responseStart-n.fetchStart>1000){r.add('lent');let p;try{p=localStorage.getItem('bq-polices')}catch(x){}if(!p)r.add('brut')}})()`;
const SCRIPTS = [TABLE, DEPART].map((x) => `'sha256-${sha(x, 'base64')}'`).join(' ');
function accueil() {
  let t = lit('index.html'); const met = (a, b) => { if (t.split(a).length !== 2) throw new Error('index.html a changé, introuvable : ' + a); t = t.replace(a, () => b); };
  t = t.replace(/<link rel="modulepreload"[^>]*>\n/g, '');
  met('<link rel="stylesheet" href="style.css">', `<script type="importmap">${TABLE}</script>
<script>${DEPART}</script>
<style>${lit('style.css').replace(/\/\*[\s\S]*?\*\//g, '')}</style>
${['app', 'catalogue', 'dessins', 'accueil', 'fetes', 'reseau'].map((x) => `<link rel="modulepreload" href="${v(`js/${x}.js`)}">`).join('\n')}
<link rel="preload" as="fetch" href="/api/moi" crossorigin="anonymous">
<link rel="preload" as="fetch" href="/api/accueil" crossorigin="anonymous">`);
  met('<body>', '<body class="accueil">'); met('<div id="tete"></div>', `<div id="tete"><header class="entete">${menu('accueil')}\n<span class="droite"></span></header></div>`);
  met('<p class="attente">Ouverture de la salle…</p>', enseigne() + bornes()); met('src="js/app.js"', `src="${v('js/app.js')}"`);
  return t;
}
/* ---- les jeux solo : les lettres de Google ne retiennent plus l'affichage, et Genesis annonce tous ses morceaux d'un coup au lieu de les découvrir un par un */
const jeu = (f) => { let t = lit(f).replace(/<link\b[^>]*fonts\.googleapis\.com[^>]*>/g, (l) => l.replace('<link', '<link media="print" onload="this.media=\'all\'"'));
  if (f === 'jeux/genesis/index.html') t = t.replace('</head>', () => tous.filter((x) => /^jeux\/genesis\/src\/.*\.js$/.test(x)).map((x) => `<link rel="modulepreload" href="${x.slice('jeux/genesis/'.length)}">`).join('\n') + '\n</head>'); return t; };
const contenu = (f) => f === 'index.html' ? Buffer.from(accueil()) : /^jeux\/\w+\/index\.html$/.test(f) ? Buffer.from(jeu(f)) : fs.readFileSync(path.join(P, f));

const lignes = tous.map((f, i) => {
  const d = contenu(f); fs.writeFileSync(`${Q}/${i}.bin`, d);
  return `  ${JSON.stringify('/' + (f === 'index.html' ? '' : f))}: { d: d${i}, type: ${JSON.stringify(TYPES[path.extname(f).slice(1)])}, marque: '"${createHash('sha256').update(d).digest('hex').slice(0, 16)}"' },`;
});
fs.writeFileSync(Q + '/fichiers.js', tous.map((f, i) => `import d${i} from './${i}.bin';`).join('\n') + '\nexport default {\n' + lignes.join('\n') + '\n};\n/* les deux petits scripts écrits dans index.html, seuls permis par la page */\nexport const SCRIPTS = ' + JSON.stringify(SCRIPTS) + ';\n');
/* les tables, que le serveur crée lui-même quand il en manque */
fs.writeFileSync(Q + '/tables.js', 'export default ' + JSON.stringify(fs.readFileSync(R + '/serveur/schema.sql', 'utf8').replace(/^--.*$/gm, '').split(';').map((x) => x.trim()).filter(Boolean), null, 1) + ';\n');
console.log(tous.length, 'fichiers');
