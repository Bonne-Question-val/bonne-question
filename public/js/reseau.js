/* Échanges avec le vrai serveur. essai.js offre les mêmes fonctions avec des joueurs inventés. */
export const essai = false;
export async function appel(methode, route, corps) {
  let r, o;
  try { r = await fetch('/api/' + route, { method: methode, headers: corps ? { 'content-type': 'application/json' } : {}, body: corps && JSON.stringify(corps) }); o = await r.json(); } catch (e) { throw new Error('Le site ne répond pas. Vérifie ta connexion.'); }
  if (!r.ok) throw new Error(o.erreur || 'Ça n’a pas marché. Réessaie.');
  return o;
}
export const connexion = () => { location.href = '/api/connexion'; };

/* Reste branché sur un salon et se rebranche après une coupure. recoit(etat ou erreur), ferme(raison) */
export function salon(code, recoit, ferme) {
  let w, fini = false, essais = 0, battement;
  const branche = () => {
    w = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/salon?code=${code}`);
    w.onmessage = (e) => { if (e.data === 'pong') return; essais = 0; recoit(JSON.parse(e.data)); };
    w.onclose = (e) => {
      clearInterval(battement); if (fini) return;
      if (e.code === 4001 || e.code === 4002) { fini = true; return ferme(e.reason); }
      if (++essais > 6) { fini = true; return ferme('coupure'); }
      recoit({ t: 'coupure' }); setTimeout(() => fini || branche(), Math.min(8000, 500 * 2 ** essais));
    };
    battement = setInterval(() => w.readyState === 1 && w.send('ping'), 30_000);
  };
  branche();
  return { envoie: (o) => { if (w.readyState !== 1) return false; w.send(JSON.stringify(o)); return true; }, quitte: () => { fini = true; clearInterval(battement); w.close(1000); } };
}
