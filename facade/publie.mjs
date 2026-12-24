/* Met en ligne facade/_worker.js : node facade/publie.mjs, avec CLOUDFLARE_ACCOUNT_ID et CLOUDFLARE_API_TOKEN.
   « node facade/publie.mjs bonne-question-essai » pour le site d'essai à partager.
   « wrangler pages deploy » échoue avec notre type de clé, à l'envoi des fichiers ; ici il n'y en a aucun à envoyer. */
import fs from 'node:fs';
const NOM = process.argv[2] || 'bonne-question';
const P = `https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/pages/projects/${NOM}`, h = { authorization: 'Bearer ' + process.env.CLOUDFLARE_API_TOKEN };
const va = async (u, o) => { const r = await (await fetch(u, { ...o, headers: { ...h, ...o.headers } })).json(); if (!r.success) { console.error(JSON.stringify(r.errors)); process.exit(1); } return r.result; };
await va(P, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ deployment_configs: { preview: { compatibility_date: '2026-12-01', fail_open: false }, production: { compatibility_date: '2026-12-01', fail_open: false, services: { SITE: { service: NOM } } } } }) });
const lot = new FormData();
lot.set('metadata', JSON.stringify({ main_module: '_worker.js' }));
lot.set('_worker.js', new File([fs.readFileSync(import.meta.dirname + '/_worker.js')], '_worker.js', { type: 'application/javascript+module' }));
const paquet = new Response(lot), type = paquet.headers.get('content-type'), f = new FormData();
f.set('manifest', '{}'); f.set('branch', 'main'); f.set('_worker.bundle', new File([await paquet.arrayBuffer()], '_worker.bundle', { type }));
const d = await va(P + '/deployments', { method: 'POST', body: f });
for (let i = 0; i < 20; i++) { const x = await va(`${P}/deployments/${d.id}`, {}); console.log(x.latest_stage.name, x.latest_stage.status); if (x.latest_stage.name === 'deploy' && x.latest_stage.status !== 'active' && x.latest_stage.status !== 'idle' || x.latest_stage.status === 'failure') break; await new Promise((r) => setTimeout(r, 2000)); }
