/* Une soirée à dix sur le vrai serveur, en local, sans navigateur : dix connexions, dont des lentes et irrégulières, une coupure, un hôte qui part, plusieurs parties à la suite.
   « node tests/mutinerie-soiree.mjs [nombre de parties] ». Compte aussi ce que coûte une minute de jeu chez Cloudflare. */
import { spawn, spawnSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { cerveau } from '../public/js/jeux/mutinerie.essai.js'; import { MAPS } from '../public/js/jeux/mutinerie/commun.js';
import { Worker } from 'node:worker_threads';
const R = path.join(import.meta.dirname, '..'), PORT = 8984, FAUX = 8985, U = `http://localhost:${PORT}`, B = fs.mkdtempSync((fs.existsSync('/dev/shm') ? '/dev/shm' : os.tmpdir()) + '/bqs-'), env = { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' }, W = R + '/node_modules/wrangler/bin/wrangler.js', PARTIES = +process.argv[2] || 2;
let ko = 0; const ok = (nom, v, x) => { if (!v) ko++; console.log(v ? 'ok ' : 'KO ', nom, x === undefined ? '' : JSON.stringify(x)); }, dort = (ms) => new Promise((r) => setTimeout(r, ms)), attend = async (f, ms = 20_000) => { const fin = Date.now() + ms; while (Date.now() < fin) { if (f()) return true; await dort(50); } return false; };
if (!process.env.DEJA) spawnSync('node', [R + '/outils/construire.mjs'], { stdio: 'ignore' });
const sql = spawnSync('node', [W, 'd1', 'execute', 'bonne-question', '--local', '--persist-to', B, '--file', R + '/serveur/schema.sql'], { cwd: R, env, encoding: 'utf8' }); if (sql.status) { console.log(sql.stdout, sql.stderr); process.exit(1); }
const journal = fs.openSync(B + '/dev.log', 'w'), enfants = [spawn('node', [R + '/tests/faux.mjs'], { env: { ...env, FAUX, SITE: U } }), spawn('node', [W, 'dev', '--local', '--persist-to', B, '--port', PORT, '--inspector-port', '9082', '--var', `DISCORD:http://localhost:${FAUX}`, '--var', 'DISCORD_ID:42', '--var', 'SERVEUR_ID:777'], { cwd: R, env, stdio: ['ignore', journal, journal] })];
process.on('exit', () => { enfants.forEach((p) => p.kill()); if (B.startsWith('/dev/shm')) fs.rmSync(B, { recursive: true, force: true }); });   /* la base est en mémoire : le disque d'une machine d'essai, parfois lent, figerait le serveur à chaque sauvegarde */ for (let i = 0; ; i++) { try { if ((await fetch(U)).ok) break; } catch (e) { /* pas encore prêt */ } if (i > 60) { console.log(fs.readFileSync(B + '/dev.log', 'utf8')); process.exit(1); } await dort(500); }
/* le rythme du serveur : l'heure de chaque battement, vue par au moins un joueur. Un joueur seul, sous les yeux de qui rien ne bouge, ne reçoit rien et c'est voulu */
let pas = [], heure = 0;
/* un joueur : connexion Discord (fausse), puis un cerveau de robot derrière une vraie connexion, plus ou moins bonne */
class Joueur {
  constructor(qui, delai, jeu) { Object.assign(this, { qui, delai, jeu, envoyes: 0, vifs: 0, vues: 0, trous: [], erreurs: [], tete: cerveau(), va: 0, vient: 0 }); }
  async entre() {
    const pot = { faux: this.qui }; let u = U + '/api/connexion'; for (let i = 0; i < 6 && u; i++) { const r = await fetch(u, { redirect: 'manual', headers: { cookie: Object.entries(pot).map((c) => c.join('=')).join('; ') } }); for (const c of r.headers.getSetCookie()) { const [k, v] = c.split(';')[0].split('='); pot[k] = v; } u = r.headers.get('location'); if (u && !u.startsWith('http')) u = U + u; if (u?.includes('connexion=')) break; }
    this.cookie = Object.entries(pot).filter(([, v]) => v).map((c) => c.join('=')).join('; ');
  }
  /* un trajet dans un sens : retard variable, mais les messages restent dans l'ordre */
  trajet(sens, f) { const q = this[sens] = Math.max(this[sens], Date.now() + this.delai + Math.random() * this.jeu); setTimeout(f, q - Date.now()); }
  branche(code) { const w = this.w = new WebSocket(`ws://localhost:${PORT}/api/salon?code=${code}`, { headers: { cookie: this.cookie, origin: U } }); w.onmessage = (e) => { if (e.data !== 'pong') this.trajet('vient', () => this.w === w && this.recoit(JSON.parse(e.data))); }; w.onclose = (e) => { this.ferme = e.code; }; return attend(() => w.readyState === 1); }
  envoie(o) { this.trajet('va', () => { if (this.w.readyState === 1) { this.w.send(JSON.stringify(o)); this.envoyes++; } }); }
  recoit(m) {
    if (m.t === 'etat') this.etat = m; if (m.t === 'erreur') this.erreurs.push(m.texte);
    if (m.t === 'partie') { this.vues++; this.v = m.v; this.fini = m.fini; if (this.v.phase !== 'jeu') this.dernier = heure = 0; }   // pendant une réunion, rien ne bouge : rien à mesurer
    if (m.t === 'vif') { this.vifs++; this.o = m.v; const q = Date.now(); if (this.v?.phase === 'jeu') { if (this.dernier) this.trous.push(q - this.dernier); this.dernier = q; if (m.h > heure) { if (heure) pas.push(m.h - heure); heure = m.h; } } }
  }
  /* il pense dix fois par seconde, comme un joueur qui bouge tout le temps */
  pense() { if (!this.v || !this.o || this.fini || this.dort || this.w.readyState !== 1) return; for (const m of this.tete.pense(this.v, this.o, Date.now())) this.envoie(m.vif ? { t: 'vif', m: { ...m.vif, t: Math.round(performance.now()) } } : { t: 'geste', m }); }
}
const la = [...'124567'].map((q) => new Joueur(q, 15, 20)).concat(new Joueur('8', 60, 60), new Joueur('a', 60, 60), new Joueur('b', 90, 200), new Joueur('c', 90, 200)); for (const j of la) await j.entre();
const { code, erreur } = await (await fetch(U + '/api/salles', { method: 'POST', headers: { cookie: la[0].cookie, origin: U }, body: JSON.stringify({ jeu: 'mutinerie', publique: false, maximum: 10 }) })).json(); if (!code) { console.log('pas de salle', erreur); process.exit(1); }
for (const j of la) await j.branche(code); ok('dix joueurs dans le salon', await attend(() => la[0].etat?.joueurs.length === 10), la[0].etat?.joueurs.length);
const pensees = setInterval(() => { for (const j of la) j.pense(); }, 100), chef = () => la.find((j) => j.etat && j.w.readyState === 1 && j.etat.hote === j.etat.moi);
let minutes = 0, recus = 0, ecritures = 0;
/* un témoin : un simple réveil toutes les 100 ms, à part. S'il est en retard lui aussi, c'est la machine d'essai qui est chargée, pas le serveur du jeu */
const temoin = new Worker("const { parentPort: p } = require('node:worker_threads'); let a = performance.now(); setInterval(() => { const n = performance.now(); p.postMessage(Math.round(n - a)); a = n; }, 100);", { eval: true }), reveils = []; temoin.on('message', (n) => reveils.push(n)); temoin.unref();
for (let n = 0; n < PARTIES; n++) {
  const ici = la.filter((j) => j.w.readyState === 1); for (const j of ici) { j.v = null; j.fini = false; j.tete = cerveau(); if (j !== chef()) j.envoie({ t: 'pret', v: true }); } await attend(() => chef().etat.joueurs.every((x) => x.pret || x.id === chef().etat.hote)); chef().envoie({ t: 'lancer' });
  ok(`partie ${n + 1} : tous dans l’avant-salle`, await attend(() => ici.every((j) => j.v?.phase === 'prepa')), ici.length);
  for (const [k, v] of [['mutins', 3], ['attente', 10], ['vote', 15], ['debat', 0], ['repos', 0], ['communes', 0], ['longues', 1], ['courtes', 2]]) chef().envoie({ t: 'geste', m: { g: 'regle', k, v } }); chef().envoie({ t: 'geste', m: { g: 'carte', v: MAPS[n % 3] } }); await dort(1200);
  const e0 = la.reduce((a, j) => a + j.envoyes, 0), v0 = la[1].vues, d = Date.now(); reveils.length = 0; pas = []; heure = 0; for (const j of la) { j.trous = []; j.vifs = 0; } chef().envoie({ t: 'geste', m: { g: 'lance' } }); ok('partie lancée', await attend(() => ici.every((j) => j.v?.phase === 'jeu'), 15_000));
  ok('un secret bien gardé : seuls les mutins connaissent les mutins', ici.every((j) => j.v.mutin || !j.v.joueurs.some((x) => 'mutin' in x || 'role' in x)));
  if (n === 0) {
    await dort(4000); const x = la[7], k = x.v.moi; x.w.close(); await dort(3000); await x.branche(code); ok('coupure de trois secondes : il retrouve sa place', await attend(() => x.v?.moi === k && x.v.phase !== 'prepa' && !x.v.joueurs[k].parti));
    const h = chef(); h.w.close(); h.dort = true; ok('l’hôte part : un autre prend la suite, la partie continue', await attend(() => la[1].etat?.hote !== h.etat.moi && chef(), 15_000) && !la[1].fini || la[1].fini); if (!la[1].fini) ok('l’absent est retiré de la partie', await attend(() => la[1].fini || la[1].v.joueurs[h.v.moi].parti, 25_000));
  }
  const fini = await attend(() => ici.filter((j) => !j.dort).every((j) => j.fini), 400_000); minutes += (Date.now() - d) / 60e3; recus += la.reduce((a, j) => a + j.envoyes, 0) - e0; ecritures += la[1].vues - v0; if (!fini) console.log('    encore en jeu', JSON.stringify([la[1].v.phase, la[1].v.sab, la.map((j) => [j.v.moi, j.v.vivant, !!j.v.mutin, j.o?.c])])); ok(`partie ${n + 1} finie`, fini, [la[1].v.gagnants, la[1].v.raison, Math.round((Date.now() - d) / 1000) + ' s']);
  const trous = la.slice(1, 6).flatMap((j) => j.trous), mesure = (l) => { l.sort((a, b) => a - b); return { milieu: l[l.length >> 1], '95 %': l[l.length * .95 | 0], pire: l.at(-1) }; }, r = mesure(pas), calme = mesure(reveils); ok('le serveur bat toutes les 100 ms', r.milieu < 125 && r['95 %'] < Math.max(180, calme['95 %'] * 1.6), [r, 'témoin', calme]); console.log('    entre deux messages chez un joueur', JSON.stringify(mesure(trous)));
  await dort(600); if (n < PARTIES - 1) { chef().envoie({ t: 'rejouer' }); await attend(() => la[1].etat?.etat === 'attente', 5000); await dort(300); }
}
clearInterval(pensees); const parMinute = Math.round(recus / minutes); console.log('messages envoyés par minute, à dix qui bougent sans arrêt :', parMinute, '; écritures par minute :', Math.round(ecritures / minutes)); console.log(`limite gratuite de 100 000 par jour : ${(100_000 / (parMinute / 20) / 60).toFixed(1)} h de jeu pour les messages (20 pour 1), ${(100_000 / (ecritures / minutes) / 60).toFixed(1)} h pour les écritures`);
const rouge = fs.readFileSync(B + '/dev.log', 'utf8').split('\n').filter((l) => /\[ERROR\]|Uncaught|TypeError|battement/.test(l)); ok('aucune erreur du serveur', !rouge.length, rouge.slice(0, 5)); console.log('refus', [...new Set(la.flatMap((j) => j.erreurs))]); console.log('KO', ko); process.exit(ko ? 1 : 0);
