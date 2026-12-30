/* Serveur du site : pages, connexion Discord, parties, classement et profils.
   Réglages (wrangler.jsonc) : DISCORD_ID, l'application Discord ; SERVEUR_ID, le serveur dont les membres peuvent jouer ; VOCAL, le salon vocal ouvert quand le widget Discord est éteint.
   PARTAGE à « oui » : le site d'essai à partager (« env.partage » de wrangler.jsonc). On y entre avec un pseudo et la clé du lien, sans Discord ; ses données sont à part. La clé est dans le secret CLE_PARTAGE.
   Pour lier un pseudo de Bubble Merge : LIEN_PAGE, la page posée sur le site du jeu ; LIEN_BASE et LIEN_CLE, l'adresse et la clé publique de sa base. Vides, l'option ne s'affiche pas. */
import FICHIERS, { SCRIPTS } from '../paquet/fichiers.js';
import TABLES from '../paquet/tables.js';
import { BADGES, BORNES, JEUX, jeu as jeuDe, tenuePermise } from '../public/js/catalogue.js';
import { avancement, finDePartie, moisDe } from './points.js';
import { choixVocal } from './vocal.js';
export { Salle } from './salle.js';

const SESSION = 90 * 864e5, LETTRES = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // sans I, O, 0 et 1, faciles à confondre
const json = (o, status = 200, h = {}) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...h } });
const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const hasard = () => b64(crypto.getRandomValues(new Uint8Array(32)));
const empreinte = async (t) => b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
/* Vocal du jeu : par où passent les voix. Avec TURN_ID et TURN_CLE (clé secrète d'un relais Cloudflare), tout passe par le relais et personne ne voit l'adresse IP des autres ; sans, les navigateurs se parlent directement. */
async function relais(env) {
  if (env.TURN_ID && env.TURN_CLE) try { const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_ID}/credentials/generate-ice-servers`, { method: 'POST', headers: { authorization: 'Bearer ' + env.TURN_CLE, 'content-type': 'application/json' }, body: '{"ttl":14400}' }); if (r.ok) return { ...(await r.json()), relais: true }; console.error('relais', r.status); } catch (e) { console.error('relais', e.message); }
  return { iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }], relais: false };
}
const temoin = (req, nom) => (req.headers.get('cookie') || '').split(/;\s*/).find((c) => c.startsWith(nom + '='))?.slice(nom.length + 1) || '';
const pose = (nom, v, s, chemin = '/') => `${nom}=${v}; Path=${chemin}; Max-Age=${s}; HttpOnly; Secure; SameSite=Lax`;
const photo = (id, a) => a ? `https://cdn.discordapp.com/avatars/${id}/${a}.png?size=256` : '';

async function joueurDe(req, env) {
  const s = temoin(req, 'bq_s'); if (!s) return null;
  return env.DB.prepare('SELECT j.id, j.nom, j.avatar, j.membre, j.points, j.tenue FROM sessions s JOIN joueurs j ON j.id = s.joueur WHERE s.cle = ? AND s.fin > ?').bind(await empreinte(s), Date.now()).first();
}
const admis = (env, j) => !!j && (!env.SERVEUR_ID || !!j.membre);

/* ---- connexion Discord : code + PKCE, avec un « state » gardé dans un témoin */
async function connexion(url, env) {
  const etat = hasard(), preuve = hasard();
  const q = new URLSearchParams({ client_id: env.DISCORD_ID, response_type: 'code', scope: env.SERVEUR_ID ? 'identify guilds.members.read' : 'identify', redirect_uri: url.origin + '/api/retour', state: etat, code_challenge: await empreinte(preuve), code_challenge_method: 'S256' });
  return new Response(null, { status: 302, headers: { location: discord(env) + '/oauth2/authorize?' + q, 'cache-control': 'no-store', 'set-cookie': pose('bq_c', etat + '.' + preuve, 600, '/api') } });
}
const discord = (env) => env.DISCORD || 'https://discord.com';
async function retour(req, url, env) {
  const fini = (resultat, ...temoins) => { const h = new Headers({ location: '/?connexion=' + resultat, 'cache-control': 'no-store' }); for (const t of [pose('bq_c', '', 0, '/api'), ...temoins]) h.append('set-cookie', t); return new Response(null, { status: 302, headers: h }); };
  const [etat, preuve] = temoin(req, 'bq_c').split('.'), code = url.searchParams.get('code');
  if (url.searchParams.get('error')) return fini('refus');
  if (!code || !etat || !preuve || url.searchParams.get('state') !== etat) return fini('erreur');
  const r = await fetch(discord(env) + '/api/oauth2/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: env.DISCORD_ID, grant_type: 'authorization_code', code, redirect_uri: url.origin + '/api/retour', code_verifier: preuve }) });
  if (!r.ok) { console.log('discord jeton', r.status); return fini('erreur'); }
  const h = { authorization: 'Bearer ' + (await r.json()).access_token }, u = await fetch(discord(env) + '/api/users/@me', { headers: h });
  if (!u.ok) { console.log('discord profil', u.status); return fini('erreur'); }
  const m = await u.json(); if (!/^\d{5,25}$/.test(m.id)) return fini('erreur');
  let membre = 0;
  if (env.SERVEUR_ID) {
    const g = await fetch(`${discord(env)}/api/users/@me/guilds/${env.SERVEUR_ID}/member`, { headers: h });
    if (g.ok) membre = 1; else if (![403, 404].includes(g.status)) { console.log('discord membre', g.status); return fini('erreur'); }   // 403 ou 404 = pas membre ; le reste est une panne
  }
  const nom = String(m.global_name || m.username || 'Joueur').slice(0, 40), avatar = /^(a_)?[0-9a-f]{32}$/.test(m.avatar || '') ? m.avatar : null, s = hasard(), t = Date.now();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO joueurs (id, nom, avatar, cree, vu, membre) VALUES (?1, ?2, ?3, ?4, ?4, ?5) ON CONFLICT (id) DO UPDATE SET nom = ?2, avatar = ?3, vu = ?4, membre = ?5').bind(m.id, nom, avatar, t, membre),
    env.DB.prepare('INSERT INTO sessions (cle, joueur, fin) VALUES (?, ?, ?)').bind(await empreinte(s), m.id, t + SESSION),
    env.DB.prepare('DELETE FROM sessions WHERE fin < ?').bind(t),
  ]);
  return fini(env.SERVEUR_ID && !membre ? 'horsserveur' : 'ok', pose('bq_s', s, SESSION / 1000));
}

/* ---- site d'essai à partager : un pseudo suffit, avec la clé qui est dans le lien */
async function entree(req, env) {
  const o = await corps(req), nom = String(o?.nom || '').replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 20).trim();
  if (!env.CLE_PARTAGE || await empreinte(String(o?.cle || '')) !== await empreinte(env.CLE_PARTAGE)) return json({ erreur: 'Il te faut le lien complet. Redemande-le à la personne qui t’a invité.' }, 403);
  if (!nom) return json({ erreur: 'Choisis un pseudo.' }, 400);
  const id = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b % 10).join(''), s = hasard(), t = Date.now();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO joueurs (id, nom, cree, vu, membre) VALUES (?1, ?2, ?3, ?3, 1)').bind(id, nom, t),
    env.DB.prepare('INSERT INTO sessions (cle, joueur, fin) VALUES (?, ?, ?)').bind(await empreinte(s), id, t + SESSION),
  ]);
  return json({ ok: true }, 200, { 'set-cookie': pose('bq_s', s, SESSION / 1000) });
}

/* ---- ancien pseudo de Bubble Merge. L'identifiant rangé dans le navigateur par ce jeu fait preuve : sa base dit quel pseudo va avec. */
const liable = (env) => !!(env.LIEN_PAGE && env.LIEN_BASE && env.LIEN_CLE);
async function lie(req, env, j) {
  const o = await corps(req), pseudo = String(o?.pseudo || '').trim(), id = String(o?.id || '').toLowerCase(), autre = () => json({ erreur: 'Désolé, c’est pas le bon navigateur. Allez, va te faire foutre.' }, 403);
  if (!pseudo || pseudo.length > 30) return json({ erreur: 'Pseudo illisible.' }, 400);
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)) return autre();
  let r = null; try { r = await fetch(env.LIEN_BASE + '/rest/v1/rpc/bonne_question_pseudo', { method: 'POST', headers: { apikey: env.LIEN_CLE, authorization: 'Bearer ' + env.LIEN_CLE, 'content-type': 'application/json' }, body: JSON.stringify({ p_id: id }), signal: AbortSignal.timeout(5000) }); } catch (e) { /* injoignable */ }
  if (!r?.ok) { console.log('lien', r?.status); return json({ erreur: 'Bubble Merge ne répond pas. Réessaie plus tard.' }, 502); }
  const lu = await r.json(), trouve = Array.isArray(lu) ? lu[0] : lu;
  if (String(trouve?.pseudo || '').toLowerCase() !== pseudo.toLowerCase()) return autre();
  const score = Math.max(0, Math.trunc(Number(trouve.score)) || 0);
  try { await env.DB.prepare('INSERT INTO liens (jeu, pseudo, joueur, score, le) VALUES (?, ?, ?, ?, ?) ON CONFLICT (joueur, jeu) DO UPDATE SET pseudo = excluded.pseudo, score = excluded.score, le = excluded.le').bind('gelee', trouve.pseudo, j.id, score, Date.now()).run(); }
  catch (e) { if (!/UNIQUE/.test(e.message)) throw e; return json({ erreur: 'Ce pseudo est déjà lié à un autre compte Discord.' }, 409); }
  return json({ lien: { pseudo: trouve.pseudo, score } });
}

/* ---- classements de NEON GAMES : lus dans sa base, comme le font ses jeux (pseudos et scores, déjà publics là-bas). Gardés cinq minutes.
   Chaque lecture est copiée dans la table « anciens », qui prend le relais si sa base est vide, en panne ou supprimée. */
const NEON = {
  gelee: (lit) => lit('/rest/v1/scores?select=pseudo,score&score=gt.0&order=score.desc&limit=50'),
  ligne: (lit) => lit('/rest/v1/rpc/ligne_top', { p_limit: 20 }),
}, neon = {};
async function ancienClassement(env, id) {
  const garde = neon[id]; if (garde && Date.now() - garde.le < 300_000) return garde.l;
  const lit = async (chemin, corps) => {
    const r = await fetch(env.LIEN_BASE + chemin, { ...(corps && { method: 'POST', body: JSON.stringify(corps) }), headers: { apikey: env.LIEN_CLE, authorization: 'Bearer ' + env.LIEN_CLE, 'content-type': 'application/json' }, signal: AbortSignal.timeout(5000) });
    if (!r.ok) throw new Error('réponse ' + r.status); return r.json();
  };
  try {
    const l = (await NEON[id](lit)).map((x) => ({ nom: String(x.pseudo ?? '').slice(0, 30), score: Math.trunc(Number(x.score)) || 0 })).filter((x) => x.nom && x.score > 0).sort((a, b) => b.score - a.score);
    if (l.length) {
      await env.DB.batch(l.map((x) => env.DB.prepare('INSERT INTO anciens (jeu, pseudo, score, le) VALUES (?, ?, ?, ?) ON CONFLICT DO UPDATE SET score = excluded.score, le = excluded.le WHERE excluded.score > anciens.score').bind(id, x.nom, x.score, Date.now())));
      neon[id] = { le: Date.now(), l }; return l;
    }
  } catch (e) { console.error('classement NEON GAMES', id, e.message); }
  const l = (await env.DB.prepare('SELECT pseudo AS nom, score FROM anciens WHERE jeu = ? ORDER BY score DESC, pseudo LIMIT 50').bind(id).all()).results;
  neon[id] = { le: Date.now(), l }; return l;
}

/* ---- présence : le widget public du serveur Discord, s'il est activé dans les réglages du serveur. Gardé une minute. */
let vu = { le: 0, v: null };
async function presence(env) {
  if (!env.SERVEUR_ID || Date.now() - vu.le < 60_000) return vu.v;
  vu = { le: Date.now(), v: vu.v };
  try {
    const r = await fetch(`${discord(env)}/api/guilds/${env.SERVEUR_ID}/widget.json`, { signal: AbortSignal.timeout(3000) });
    const o = r.ok ? await r.json() : null;
    vu.v = Number.isInteger(o?.presence_count) ? { enLigne: o.presence_count, vocal: (o.members || []).filter((x) => x.channel_id).length, salon: choixVocal(o) } : null;
  } catch (e) { vu.v = null; }
  return vu.v;
}

/* où mène le bouton vocal : le salon choisi, sinon VOCAL, sinon le serveur */
async function vocal(env) {
  const s = (await presence(env))?.salon, base = env.SERVEUR_ID && `https://discord.com/channels/${env.SERVEUR_ID}`;
  return s && base ? { adresse: `${base}/${s.id}`, nom: s.nom, la: s.la } : { adresse: env.VOCAL || base || '', nom: '', la: 0 };
}

/* ---- parties */
const publiques = async (env, id) => (await env.DB.prepare(`SELECT code, jeu, hote_nom AS hote, joueurs, maximum FROM salles WHERE publique = 1 AND etat = 'attente' AND joueurs > 0 ${id ? 'AND jeu = ?' : ''} ORDER BY cree DESC LIMIT 20`).bind(...(id ? [id] : [])).all()).results;
async function ouvre(req, env, j) {
  const o = await corps(req), jeu = BORNES.find((x) => x.id === o?.jeu);
  if (!jeu || typeof o.publique !== 'boolean' || !Number.isInteger(o.maximum) || o.maximum < jeu.joueurs[0] || o.maximum > jeu.joueurs[1]) return json({ erreur: 'Réglages refusés.' }, 400);
  const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM salles WHERE hote = ?').bind(j.id).first();
  if (n.n >= 3) return json({ erreur: 'Tu as déjà trois parties ouvertes. Attends une minute, les salons vides se ferment tout seuls.' }, 429);
  for (let i = 0; i < 5; i++) {
    const code = [...crypto.getRandomValues(new Uint8Array(4))].map((b) => LETTRES[b % 32]).join('');
    const r = await env.DB.prepare('INSERT OR IGNORE INTO salles (code, jeu, hote, hote_nom, publique, maximum, cree) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(code, jeu.id, j.id, j.nom, +o.publique, o.maximum, Date.now()).run();
    if (!r.meta.changes) continue;
    await salle(env, code).cree({ code, jeu: jeu.id, publique: o.publique, maximum: o.maximum, hote: j.id });
    return json({ code });
  }
  return json({ erreur: 'Réessaie dans un instant.' }, 503);
}
const salle = (env, code) => env.SALLES.get(env.SALLES.idFromName(code));
const corps = async (req) => { try { return await req.json(); } catch (e) { return null; } };
const codeDe = (url) => { const c = (url.searchParams.get('code') || '').toUpperCase(); return /^[A-Z2-9]{4}$/.test(c) ? c : ''; };

/* ---- classement du mois. id vide = tous les jeux */
const MEMBRES = (env) => env.SERVEUR_ID ? 'AND j.membre = 1' : '';
async function classement(env, id, j) {
  const mois = moisDe();
  const r = await env.DB.prepare(`SELECT j.id, j.nom, j.avatar, SUM(m.points) AS points, SUM(m.victoires) AS victoires, SUM(m.parties) AS parties FROM mois m JOIN joueurs j ON j.id = m.joueur WHERE m.mois = ? ${id ? 'AND m.jeu = ?' : ''} ${MEMBRES(env)} GROUP BY j.id ORDER BY points DESC, victoires DESC, parties ASC, j.id`).bind(...(id ? [mois, id] : [mois])).all();
  const rang = r.results.findIndex((x) => x.id === j.id);
  return { mois, moi: rang < 0 ? null : { rang: rang + 1, points: r.results[rang].points }, lignes: r.results.slice(0, 50).map((x) => ({ ...x, avatar: photo(x.id, x.avatar) })) };
}
async function records(env, id) {
  const jeu = jeuDe(id);
  if (!jeu.records.length) return [];
  const r = await env.DB.batch(jeu.records.map((d) => env.DB.prepare(`SELECT j.nom, r.valeur FROM records r JOIN joueurs j ON j.id = r.joueur WHERE r.jeu = ? AND r.cle = ? ${MEMBRES(env)} ORDER BY r.valeur ${d.petit ? 'ASC' : 'DESC'}, r.le LIMIT 1`).bind(id, d.cle)));
  return jeu.records.map((d, i) => ({ cle: d.cle, ...(r[i].results[0] || {}) }));
}
async function profil(env, id, moi) {
  const p = await env.DB.prepare(`SELECT j.id, j.nom, j.avatar, j.points, j.tenue FROM joueurs j WHERE j.id = ?1 AND (j.id = ?2 OR 1 = 1 ${MEMBRES(env)})`).bind(id, moi.id).first(); if (!p) return null;
  const [b, r, m] = await env.DB.batch([
    env.DB.prepare('SELECT badge FROM badges WHERE joueur = ?').bind(id),
    env.DB.prepare('SELECT jeu, cle, valeur FROM records WHERE joueur = ?').bind(id),
    env.DB.prepare('SELECT jeu, SUM(victoires) AS victoires, SUM(parties) AS parties FROM mois WHERE joueur = ? GROUP BY jeu').bind(id),
  ]);
  const { moi: place } = await classement(env, '', { id });
  return { id: p.id, nom: p.nom, avatar: photo(p.id, p.avatar), points: p.points, tenue: p.tenue, place, badges: b.results.map((x) => x.badge).filter((x) => BADGES.some((y) => y.id === x)), avancement: await avancement(env.DB, id), records: r.results, jeux: m.results };
}

async function api(req, url, env) {
  const route = req.method + ' ' + url.pathname.slice(4), origine = req.headers.get('origin') === url.origin;
  const partage = env.PARTAGE === 'oui';
  if (route === 'GET /connexion' && !partage) return connexion(url, env);
  if (route === 'GET /retour' && !partage) return retour(req, url, env);
  if (req.method !== 'GET' && !origine) return json({ erreur: 'Origine refusée.' }, 403);
  if (route === 'POST /entree' && partage) return entree(req, env);
  const j = await joueurDe(req, env), membre = admis(env, j);
  if (route === 'GET /moi') return json({ joueur: j && { id: j.id, nom: j.nom, avatar: photo(j.id, j.avatar), points: j.points, tenue: j.tenue, membre }, vocal: await vocal(env), lien: liable(env) ? env.LIEN_PAGE : '', partage });
  if (route === 'GET /accueil') return json({ presence: await presence(env), vocal: await vocal(env), salles: membre ? await publiques(env) : [] });
  /* outil des essais automatiques, éteint sur le vrai site */
  if (route === 'POST /essai/fin' && env.ESSAI === 'oui') { const o = await corps(req); return json(await finDePartie(env.DB, o.jeu, o.resultats, o.t)); }
  if (!j) return json({ erreur: 'Connecte-toi avec Discord.' }, 401);
  if (route === 'POST /deconnexion') { await env.DB.prepare('DELETE FROM sessions WHERE cle = ?').bind(await empreinte(temoin(req, 'bq_s'))).run(); return json({ ok: true }, 200, { 'set-cookie': pose('bq_s', '', 0) }); }
  if (route === 'DELETE /compte') {
    await env.DB.batch([...['mois', 'records', 'badges', 'soirees', 'liens', 'sessions'].map((t) => env.DB.prepare(`DELETE FROM ${t} WHERE joueur = ?`).bind(j.id)), env.DB.prepare('DELETE FROM joueurs WHERE id = ?').bind(j.id)]);
    return json({ ok: true }, 200, { 'set-cookie': pose('bq_s', '', 0) });
  }
  if (!membre) return json({ erreur: 'Réservé aux membres du serveur Discord.' }, 403);
  const id = url.searchParams.get('jeu') || '';
  if (route === 'GET /ancien') {
    if (!Object.hasOwn(NEON, id)) return json({ erreur: 'Jeu inconnu.' }, 400);
    /* anciens scores (sans id) et nouveaux (avec l'id du joueur), ensemble */
    const neufs = (await env.DB.prepare(`SELECT j.id, j.nom, r.valeur AS score FROM records r JOIN joueurs j ON j.id = r.joueur WHERE r.jeu = ? AND r.cle = 'score' ${MEMBRES(env)} ORDER BY r.valeur DESC, r.le LIMIT 50`).bind(id).all()).results;
    return json({ lignes: [...await ancienClassement(env, id), ...neufs].sort((a, b) => b.score - a.score).slice(0, 50) });
  }
  /* meilleur score d'un jeu solo, envoyé par le navigateur : on vérifie la forme, pas la partie. Il ne donne ni points ni badge. */
  if (route === 'POST /score') {
    const o = await corps(req); if (!Object.hasOwn(NEON, String(o?.jeu)) || !Number.isInteger(o.score) || o.score < 1 || o.score > 1e9) return json({ erreur: 'Score refusé.' }, 400);
    await env.DB.prepare("INSERT INTO records (joueur, jeu, cle, valeur, le) VALUES (?, ?, 'score', ?, ?) ON CONFLICT DO UPDATE SET valeur = excluded.valeur, le = excluded.le WHERE excluded.valeur > records.valeur").bind(j.id, o.jeu, o.score, Date.now()).run(); return json({ ok: true });
  }
  if (id && !jeuDe(id)) return json({ erreur: 'Jeu inconnu.' }, 400);
  if (route === 'GET /borne' && id) { const [salles, r] = await Promise.all([publiques(env, id), records(env, id)]); return json({ salles, records: r }); }
  if (route === 'GET /classement') {
    const premiers = (await env.DB.prepare(`SELECT jeu, nom, points FROM (SELECT m.jeu, j.nom, m.points, ROW_NUMBER() OVER (PARTITION BY m.jeu ORDER BY m.points DESC, m.victoires DESC, m.parties ASC, j.id) AS n FROM mois m JOIN joueurs j ON j.id = m.joueur WHERE m.mois = ? ${MEMBRES(env)}) WHERE n = 1`).bind(moisDe()).all()).results;
    return json({ ...(await classement(env, id, j)), premiers });
  }
  if (route === 'GET /profil') { const p = await profil(env, url.searchParams.get('id') || j.id, j); if (p && p.id === j.id && liable(env)) p.lien = await env.DB.prepare("SELECT pseudo, score FROM liens WHERE joueur = ? AND jeu = 'gelee'").bind(j.id).first(); return p ? json(p) : json({ erreur: 'Joueur introuvable.' }, 404); }
  if (route === 'PUT /tenue') {
    const o = await corps(req); if (!tenuePermise(o?.tenue, j.points)) return json({ erreur: 'Tenue pas encore débloquée.' }, 400);
    await env.DB.prepare('UPDATE joueurs SET tenue = ? WHERE id = ?').bind(o.tenue, j.id).run(); return json({ ok: true });
  }
  if (route === 'POST /lien' && liable(env)) return lie(req, env, j);
  if (route === 'GET /relais') return json(await relais(env));
  if (route === 'POST /salles') return ouvre(req, env, j);
  const code = codeDe(url);
  if (route === 'GET /salle') { const s = code && await env.DB.prepare('SELECT code, jeu FROM salles WHERE code = ?').bind(code).first(); return s ? json(s) : json({ erreur: 'Aucune partie avec ce code.' }, 404); }
  if (route === 'GET /salon') {
    if (req.headers.get('upgrade') !== 'websocket') return json({ erreur: 'Connexion directe attendue.' }, 426);
    if (!origine) return json({ erreur: 'Origine refusée.' }, 403);   // sans cela, un autre site pourrait entrer au nom du joueur
    if (!code) return json({ erreur: 'Code illisible.' }, 400);
    return salle(env, code).fetch('https://salle/', { headers: { upgrade: 'websocket', 'x-joueur': encodeURIComponent(JSON.stringify({ id: j.id, nom: j.nom, avatar: photo(j.id, j.avatar) })) } });
  }
  return json({ erreur: 'Adresse inconnue.' }, 404);
}

/* ---- pages et images, embarquées dans le serveur par outils/construire.mjs */
const PROTEGE = {
  'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin', 'x-frame-options': 'DENY', 'strict-transport-security': 'max-age=31536000',
  'content-security-policy': "default-src 'self'; script-src 'self' " + SCRIPTS + "; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://cdn.discordapp.com; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'",
};
/* les jeux repris ont leurs scripts dans la page et s'affichent dans un cadre du site ; ils ne parlent à aucun autre site */
const PROTEGE_JEU = { ...PROTEGE, 'x-frame-options': 'SAMEORIGIN', 'content-security-policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self' data: blob:; worker-src blob:; connect-src 'self' data: blob:; frame-ancestors 'self'; base-uri 'none'; form-action 'none'; object-src 'none'" };
/* Garder longtemps ce qui ne change pas évite de tout redemander à chaque visite. « ?v= », ajouté par outils/construire.mjs, change avec le fichier : l'adresse exacte se garde un an. Le reste se vérifie à chaque fois. */
const garde = (chemin, v, f) => v && v === f.marque.slice(1, 9) || /\.woff2$/.test(chemin) ? 'public, max-age=31536000, immutable' : /\/vendor\//.test(chemin) ? 'public, max-age=2592000' : /\.(webp|png)$/.test(chemin) ? 'public, max-age=86400, stale-while-revalidate=2592000' : 'no-cache';
function fichier(req, url) {
  if (!['GET', 'HEAD'].includes(req.method)) return new Response('Méthode refusée', { status: 405 });
  const chemin = url.pathname === '/index.html' ? '/' : url.pathname, f = Object.hasOwn(FICHIERS, chemin) && FICHIERS[chemin];
  if (!f) return new Response('Page introuvable', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8', ...PROTEGE } });
  const h = { 'content-type': f.type, 'cache-control': garde(chemin, url.searchParams.get('v'), f), etag: f.marque, ...(chemin.startsWith('/jeux/') ? PROTEGE_JEU : PROTEGE) };
  if ((req.headers.get('if-none-match') || '').replace('W/', '') === f.marque) return new Response(null, { status: 304, headers: h });
  return new Response(req.method === 'HEAD' ? null : f.d, { headers: h });
}

/* crée les tables qui manquent, une fois par démarrage : une nouvelle table de schema.sql arrive donc avec le code */
let tables = null;
const pretes = (env) => tables ||= env.DB.batch(TABLES.map((x) => env.DB.prepare(x))).catch((e) => { tables = null; throw e; });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) { const r = fichier(req, url); if (env.PARTAGE === 'oui') r.headers.set('x-robots-tag', 'noindex'); return r; }
    try { await pretes(env); return await api(req, url, env); } catch (e) { console.error(url.pathname, e.stack); return url.pathname === '/api/retour' ? Response.redirect(url.origin + '/?connexion=erreur', 302) : json({ erreur: 'Le serveur a eu un souci. Réessaie.' }, 500); }
  },
};
