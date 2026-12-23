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
  let w, fini = false, essais = 0, battement, attente, repond = false;
  const branche = () => {
    w = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/salon?code=${code}`);
    w.onmessage = (e) => { repond = true; if (e.data === 'pong') return; essais = 0; recoit(JSON.parse(e.data)); };
    w.onclose = (e) => {
      clearInterval(battement); if (fini) return;
      if (e.code === 4001 || e.code === 4002) { fini = true; return ferme(e.reason); }
      if (document.hidden) essais = Math.min(essais, 5); if (++essais > 6) { fini = true; return ferme('coupure'); }
      recoit({ t: 'coupure' }); attente = setTimeout(() => fini || branche(), Math.min(8000, 500 * 2 ** essais));
    };
    battement = setInterval(() => w.readyState === 1 && w.send('ping'), 30_000);
  };
  /* de retour sur la page (téléphone sorti de veille, passage par Discord) : on vérifie tout de suite que la connexion vit encore */
  const retour = () => { if (fini || document.hidden) return; essais = 0; if (w.readyState === 3) { clearTimeout(attente); return branche(); } if (w.readyState !== 1) return; const x = w; repond = false; x.send('ping'); setTimeout(() => { if (!fini && !repond && w === x) { x.onclose = x.onmessage = null; x.close(); clearInterval(battement); recoit({ t: 'coupure' }); branche(); } }, 2500); };
  document.addEventListener('visibilitychange', retour); addEventListener('online', retour);
  branche();
  return { envoie: (o) => { if (w.readyState !== 1) return false; w.send(JSON.stringify(o)); return true; }, quitte: () => { fini = true; document.removeEventListener('visibilitychange', retour); removeEventListener('online', retour); clearInterval(battement); w.close(1000); } };
}
