/* Reprend les jeux de l'ami depuis une copie de son site : node outils/jeux.mjs <dossier du site NEON GAMES>
   À relancer quand ses jeux changent, puis relire les différences avec git avant de les garder.
   Les copies jouent hors ligne : l'adresse et la clé de sa base sont vidées, rien n'est lu ni écrit chez lui. */
import fs from 'node:fs'; import path from 'node:path'; import { FLUIDE } from './fluidite.mjs';
const S = process.argv[2], D = path.join(import.meta.dirname, '../public/jeux');
if (!S || !fs.existsSync(S + '/index.html')) { console.error('Donne le dossier du site NEON GAMES.'); process.exit(1); }
const PAGES = {
  gelee: 'Buble merge/gelee-2048.html', brasier: 'Depasse le Soleil/Brasier-Depasser-le-Soleil.html', nuance: 'Nuance/couleurs.html', ligne: 'Ligne/ligne.html', slime: 'Slime légende/Slime Saga.html',
  ruban: 'Ruban/rubans.html', decharge: 'Décharge/vider-la-decharge.html', particules: 'particle-world/dist/particle-world.html', mutinerie: 'Mutinerie/mutinerie.html', genesis: 'GENESIS/index.html',
};
const AUTRES = { genesis: ['style.css', 'src', 'icons/icon.svg', 'vendor/phaser.min.js'] };
function remplace(id, t, avant, apres) { if (!t.includes(avant)) throw new Error(`${id} : passage introuvable, à revoir à la main : ${avant}`); return t.replaceAll(avant, () => apres); }
function adapte(id, t) {
  t = t.replace(/https:\/\/[a-z0-9]{20}\.supabase\.co/g, '').replace(/sb_publishable_[\w-]+/g, '')
    .replace(/<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase[^>]*><\/script>\n?/g, '').replace(/ *<link rel="manifest"[^>]*>\n?| *<link rel="apple-touch-icon"[^>]*>\n?/g, '');
  if (id === 'ruban') t = t.replace('Solo (Supabase non configuré)', 'Seul contre des bots').replace('Créer une partie', 'Jouer').replace('</style>', '#room,#join,#menu>b,#top{display:none!important}</style>');
  if (id === 'brasier') t = remplace(id, t, 'for(const k in SPD){', 'for(const k in SPD){if(!/^data:image\\//.test(SPD[k])){delete SPD[k];continue}');   // une sauvegarde importée ne charge pas d'image d'ailleurs
  if (id === 'ligne') {   // dessine moins fin quand l'appareil peine ; si ça n'accélère pas (écran ou batterie bridés à 30 images), on revient en arrière et on n'y touche plus
    t = remplace(id, t, 'function resize(){const d=Math.min(devicePixelRatio||1,2);', `let finesse=1,avant=1,lent=0,duree=0,images=0;const densite=()=>Math.min(devicePixelRatio||1,2)*finesse;
function fluide(ms){if(lent<0)return;if(document.hidden||ms>250){duree=images=0;return}duree+=ms;if(++images<45)return;const m=duree/images;duree=images=0;
  if(lent){if(m>lent*.88){finesse=avant;lent=-1;resize()}else lent=0;return}
  if(m>21&&densite()*.75>=.75){lent=m;avant=finesse;finesse*=.75;resize()}}
function resize(){const d=densite();`);
    t = remplace(id, t, 'function loop(n){\n', 'function loop(n){\n  fluide(n-last);\n');
  }
  /* Le classement, dans le jeu : demandé à notre site par pont.js, jamais à la base de l'ami. Le record fait ici part avec la demande ; les anciens scores gardent une police et une couleur à part. */
  if (id === 'gelee') {
    t = remplace(id, t, `if(!SB_URL){L.innerHTML='<p>Classement en ligne non configuré.<br>Ton record local : <b>'+best.toLocaleString('fr-FR')+'</b></p>';return}`, '');
    t = remplace(id, t, `fetch(SB_URL+'/rest/v1/scores?select=pseudo,score,lvl&score=gt.0&order=score.desc&limit=50',{headers:hd({})}).then(function(r){return r.json()}).then(function(d){if(!Array.isArray(d)){L.textContent='Erreur : '+((d&&(d.message||d.hint))||'réponse inattendue');return}`, `var note='<p>Ton record : <b>'+best.toLocaleString('fr-FR')+'</b><br><small>Nouveaux scores · <span class="vieux">Anciens scores (NEON GAMES)</span></small></p>';\nbqClassement('gelee',best).then(function(d){`);
    t = remplace(id, t, 'L.innerHTML=d.map(function(x,i){var lv=x.lvl||0;ensure(lv);return', `L.innerHTML=note+d.map(function(x,i){return`);
    t = remplace(id, t, `(x.pseudo===nick?' me':'')`, `(x.toi?' me':'')+(x.ancien?' vieux':'')`);
    t = remplace(id, t, '.row.me{', '.vieux{font-family:ui-monospace,Consolas,"Courier New",monospace;font-style:italic;color:#ffb3c0}.row.me{');
    t = remplace(id, t, `function submit(){if(!nick||!score)return;rpc('submit_score',{p_id:pid,p_pseudo:nick,p_score:score,p_lvl:maxL}).catch(function(e){console.error('submit_score',e)})}`, `function submit(){bqScore('gelee',Math.max(best,score))}`);
    t = remplace(id, t, 'if(!nick)askNick();', '');   // le classement prend le pseudo Discord
    t = remplace(id, t, `+'</span><span>'+fmt(V[lv])+'</span></div>'}).join('')}).catch(function(){L.textContent='Connexion impossible : vérifie SB_URL et SB_KEY.'})}`, `+'</span></div>'}).join('')}).catch(function(e){L.innerHTML=note;L.firstChild.prepend(e.message,document.createElement('br'))})}`);
  }
  if (id === 'ligne') {
    t = remplace(id, t, "if(!SB.url||!SB.key){lb.st='off';return}lb.st='load';", "lb.st='load';");
    t = remplace(id, t, "fetch(sbU('ligne_top'),{method:'POST',headers:sbH(),body:JSON.stringify({p_limit:20})}).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()})", "bqClassement('ligne',best)");
    t = remplace(id, t, "if(!SB.url||!SB.key){txt('Classement en ligne non configuré',H*.35,m*.04,'#e6c27a',600);txt('Renseigne SB.url et SB.key en haut du fichier',H*.41,m*.032,'#8b95a3')}\n      else if(lb.st==='load'", "txt('En rose penché : anciens scores, faits sur NEON GAMES',H*.15,m*.026,'#8b95a3');\n      if(lb.st==='load'");
    t = remplace(id, t, "txt('Connexion impossible ('+lb.msg+')',", 'txt(lb.msg,');
    t = remplace(id, t, "addBtn(save.pseudo?'Pseudo : '+save.pseudo:'Choisir un pseudo',rx,y1,rw/2-gp/2,bh,askPseudo,save.pseudo?0:1);\n      addBtn('Actualiser',rx+rw/2+gp/2,y1,rw/2-gp/2,bh,lbLoad,0);", "addBtn('Actualiser',rx,y1,rw,bh,lbLoad,0);");
    t = remplace(id, t, 'me=q.pseudo===save.pseudo&&q.score===save.sub,', 'me=q.toi,');
    t = remplace(id, t, "g.fillStyle=me?'#e6c27a':'#e8ecf1';g.fillText(String(q.pseudo)", "g.fillStyle=q.ancien?'#ff8b9a':me?'#e6c27a':'#e8ecf1';if(q.ancien)g.font='italic '+f+'px ui-monospace,Consolas,\"Courier New\",monospace';g.fillText(String(q.pseudo)");
    t = remplace(id, t, "if(SB.url&&score>0){if(save.pseudo){if(score>(save.sub||0))lbPost(score)}else toast('Choisis un pseudo dans Classement pour publier ton score',4)}", "bqScore('ligne',Math.max(best,score));");
  }
  FLUIDE[id]?.((avant, apres) => { t = remplace(id, t, avant, apres); });
  t = t.replace(/<meta name="claude:search"[^>]*>\n?/g, '');
  if (!/<head>/i.test(t)) throw new Error(id + ' : pas de <head>');
  return t.replace(/<head>/i, '$&\n<script src="../pont.js"></script>');
}
for (const [id, f] of Object.entries(PAGES)) {
  fs.rmSync(`${D}/${id}`, { recursive: true, force: true }); fs.mkdirSync(`${D}/${id}`, { recursive: true });
  fs.writeFileSync(`${D}/${id}/index.html`, adapte(id, fs.readFileSync(`${S}/${f}`, 'utf8')));
  for (const a of AUTRES[id] || []) fs.cpSync(path.join(S, path.dirname(f), a), `${D}/${id}/${a}`, { recursive: true });
}
const corrige = (f, ...paires) => { const p = `${D}/genesis/src/${f}`; let t = fs.readFileSync(p, 'utf8'); for (const [a, b] of paires) t = remplace(f, t, a, b); fs.writeFileSync(p, t); };
corrige('main.js', ["'serviceWorker' in navigator &&", 'false &&']);   // pas installé à part : pas de cache à lui
corrige('data/config.json', ['"debug": true', '"debug": false']);       // pas de boutons de triche
/* combat à pleine vitesse. Mode économe : plafond à 100, donc une image sur deux sur un écran à 120 (à 60 juste, un écran à 60 en sauterait). La traînée des tirs suit le temps, pas les images */
corrige('core/Perf.js', ['30 images/s en combat', '60 images/s en combat'], ['return this.low ? 30 : 60;', 'return this.low ? 100 : 0;']);
/* le moteur d'images des combats arrive après le laboratoire : on joue sans l'attendre, même avec une petite connexion */
{ const p = D + '/genesis/index.html'; fs.writeFileSync(p, remplace('genesis', fs.readFileSync(p, 'utf8'), "  <script src=\"vendor/phaser.min.js\"></script>\n", '')); }
corrige('main.js', ["    if (window.Phaser) {\n      const { CombatScene } = await import(", "    /* le moteur d'images des combats (1,2 Mo) arrive après le laboratoire : on joue sans l'attendre */\n    (async () => { await new Promise((ok) => { const s = document.createElement('script'); s.src = 'vendor/phaser.min.js'; s.onload = s.onerror = ok; document.head.append(s); });\n    if (window.Phaser) {\n      const { CombatScene } = await import("], ["combats animés indisponibles', 'err');", "combats animés indisponibles', 'err'); })().catch((e) => console.error(e));"]);
corrige('main.js', ['fps: { target: Perf.fps, limit: Perf.fps }', 'fps: { target: 60, limit: Perf.fps }']);
corrige('combat/CombatFx.js', ['if (++n % 2 === 0) this.spawn', 'const t = performance.now(); if (t - n > 33 && (n = t)) this.spawn']);
/* une sauvegarde importée ne peut pas glisser du code dans la page */
corrige('core/SaveManager.js', ["typeof g.uid !== 'string'", '!/^[\\w-]{1,60}$/.test(g.uid)'], ["typeof c.uid !== 'string'", '!/^[\\w-]{1,60}$/.test(c.uid)']);
const reste = fs.readdirSync(D, { recursive: true }).filter((f) => /\.(html|js|json)$/.test(f) && /[a-z0-9]{20}\.supabase\.co|sb_publishable|onesignal/i.test(fs.readFileSync(path.join(D, f), 'utf8')));
console.log(Object.keys(PAGES).length, 'jeux repris', reste.length ? 'À VÉRIFIER : ' + reste : '');
