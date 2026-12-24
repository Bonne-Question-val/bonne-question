/* Faux Discord et faux site de Bubble Merge pour les essais : vérifie la preuve PKCE comme le vrai. Le témoin « faux » choisit le joueur ; le joueur 3 n'est pas membre du serveur. */
import fs from 'node:fs'; import http from 'node:http'; import { createHash } from 'node:crypto';
const codes = {}; let n = 0;
http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x'), qui = (q.headers.authorization || '').slice(-1); let b = '';
  const J = (s, o) => { r.writeHead(s, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)); };
  if (u.pathname === '/oauth2/authorize') { const p = u.searchParams, k = 'c' + ++n; codes[k] = { ch: p.get('code_challenge'), id: p.get('client_id'), ru: p.get('redirect_uri'), qui: /faux=(\w)/.exec(q.headers.cookie || '')?.[1] || '1' }; r.writeHead(302, { location: `${p.get('redirect_uri')}?code=${k}&state=${p.get('state')}` }); return r.end(); }
  if (u.pathname === '/ami.html') { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return r.end(fs.readFileSync(import.meta.dirname + '/../ami/bonne-question.html', 'utf8').replace('ADRESSE_DU_SITE', process.env.SITE)); }
  q.on('data', (d) => { b += d; }).on('end', () => {
    if (u.pathname === '/rest/v1/scores') return q.headers.apikey !== 'cle' ? J(401, {}) : J(200, [{ pseudo: '<i>Gelatine</i>', score: 4096, id: 'secret' }, { pseudo: 'Zed', score: 512 }]);
    if (u.pathname === '/rest/v1/rpc/ligne_top') return J(500, {});
    if (u.pathname === '/rest/v1/rpc/bonne_question_pseudo') return q.headers.apikey !== 'cle' ? J(401, {}) : J(200, JSON.parse(b).p_id === '11111111-2222-4333-8444-555555555555' ? [{ pseudo: 'Gelatine', score: 4096 }] : []);
    if (u.pathname === '/api/oauth2/token') { const p = new URLSearchParams(b), k = codes[p.get('code')]; delete codes[p.get('code')]; return !k || k.id !== p.get('client_id') || k.ru !== p.get('redirect_uri') || k.ch !== createHash('sha256').update(p.get('code_verifier') || '').digest('base64url') ? J(400, {}) : J(200, { access_token: 't' + k.qui }); }
    if (u.pathname === '/api/users/@me') return J(200, { id: '1000000000000000' + (/\d/.test(qui) ? '0' + qui : qui.charCodeAt(0)), username: 'joueur' + qui, global_name: qui === '1' ? '<b>Zoé</b> & co' : 'Joueur ' + qui, avatar: null });
    if (/\/member$/.test(u.pathname)) return qui === '9' ? J(500, {}) : qui === '3' ? J(404, {}) : J(200, {});
    if (/widget\.json$/.test(u.pathname)) return J(200, { presence_count: 7, channels: [{ id: '11', name: 'Chill' }, { id: '12', name: 'Gaming' }, { id: '13', name: 'Alpha' }], members: [{ channel_id: '11' }, {}, { channel_id: '11' }] });
    J(404, {});
  });
}).listen(+process.env.FAUX);
