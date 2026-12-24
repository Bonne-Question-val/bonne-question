/* Chargé en premier par chaque jeu repris. Comble ce que certaines pages interdisent : la sauvegarde du navigateur et les fenêtres « OK / Annuler ». */
(() => {
  try { localStorage.getItem('x'); } catch (e) {   // stockage fermé : la partie dure le temps de la visite
    const m = new Map(), faux = { getItem: (k) => m.has(String(k)) ? m.get(String(k)) : null, setItem: (k, v) => { m.set(String(k), String(v)); }, removeItem: (k) => { m.delete(String(k)); }, clear: () => m.clear(), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; } };
    for (const n of ['localStorage', 'sessionStorage']) try { Object.defineProperty(window, n, { value: faux, configurable: true }); } catch (x) { /* le jeu s'en passera */ }
  }
  let minuterie, attendue = '', le = 0;
  function dit(texte) {
    let b = document.getElementById('bq-dit');
    if (!b) { b = document.createElement('div'); b.id = 'bq-dit'; b.setAttribute('role', 'alert'); b.style.cssText = 'position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:2147483647;max-width:90vw;background:#fff;color:#0a0507;font:600 16px/1.4 sans-serif;padding:12px 18px;pointer-events:none'; document.body.append(b); }
    b.textContent = texte; clearTimeout(minuterie); minuterie = setTimeout(() => b.remove(), 5000);
  }
  /* « prompt » refusé : même question, dans la page. La réponse arrive trop tard pour le jeu, on lui rejoue donc le clic avec la réponse prête. */
  const demande = window.prompt?.bind(window); let reponse = null, clic = null;
  addEventListener('click', (e) => { clic = e.target; }, true);
  window.prompt = (texte, depart = '') => {
    if (reponse !== null) { const r = reponse; reponse = null; return r; }
    const t = performance.now(), r = demande?.(texte, depart); if (r != null || performance.now() - t > 60) return r ?? null;
    const e0 = clic?.closest?.('[data-act]'), ou = e0 && [...e0.attributes].filter((a) => a.name.startsWith('data-')).map((a) => `[${a.name}="${CSS.escape(a.value)}"]`).join(''), cible = () => (clic0.isConnected ? clic0 : ou && document.querySelector(ou)), clic0 = clic, d = document.createElement('dialog'), f = document.createElement('div'), l = document.createElement('label'), i = document.createElement('input'), b = document.createElement('button');
    l.textContent = texte + ' '; i.value = depart; b.textContent = 'OK'; l.append(i); f.append(l, b); d.append(f); document.body.append(d); d.showModal(); i.select();
    const finit = () => { const v = i.value; d.remove(); const c = clic0 && cible(); if (c) { reponse = v; c.click(); reponse = null; } };
    b.type = 'button'; b.addEventListener('click', finit); i.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); finit(); } });
    d.addEventListener('close', () => d.remove()); return null;
  };
  /* une fenêtre refusée par la page répond aussitôt « non » : on demande alors un deuxième clic */
  const vraie = window.confirm.bind(window);
  window.confirm = (texte) => {
    const t = performance.now(); if (vraie(texte)) return true;
    if (performance.now() - t > 60) return false;
    if (attendue === texte && t - le < 5000) { attendue = ''; document.getElementById('bq-dit')?.remove(); return true; }
    attendue = texte; le = t; dit(texte + ' Clique encore une fois pour confirmer.'); return false;
  };
  /* le classement d'un jeu, demandé à la page du site qui affiche ce cadre (app.js). record : le meilleur score fait ici, enregistré avant de lire. */
  window.bqClassement = (jeu, record) => new Promise((oui, non) => {
    if (parent === window) return non(new Error('Ouvre ce jeu depuis le site Bonne Question.'));
    const { port1, port2 } = new MessageChannel(), trop = setTimeout(() => non(new Error('Le classement ne répond pas.')), 8000);
    port1.onmessage = ({ data }) => { clearTimeout(trop); port1.close(); if (data.lignes) oui(data.lignes.map((x) => ({ pseudo: x.nom, score: x.score, ancien: !x.id, toi: x.toi }))); else non(new Error(data.erreur)); };
    parent.postMessage({ bq: 'classement', jeu, record }, '*', [port2]);
  });
  /* dessine moins fin quand l'appareil peine : change(k) reçoit la nouvelle finesse, de 1 à 0,56. Si ça n'accélère pas (écran ou batterie bridés à 30 images), on revient en arrière et on n'y touche plus. */
  window.bqFinesse = (change) => {
    let k = 1, avant = 1, lent = 0, suite = 0, duree = 0, images = 0, der = 0;
    const pas = (t) => {
      const ms = t - der; der = t;
      if (document.hidden || ms > 250) duree = images = 0;
      else if (images++, (duree += ms) >= 800) {
        const m = duree / images; duree = images = 0;
        if (lent && m > lent * .88) { change(avant); return; }
        lent = 0; suite = m > 21 ? suite + 1 : 0;   // trois mesures lentes de suite : un simple accroc au chargement ne compte pas
        if (suite === 3) { if (k * .75 < .5) return; suite = 0; lent = m; avant = k; change(k *= .75); }
      }
      requestAnimationFrame(pas);
    };
    requestAnimationFrame(pas);
  };
  /* fin de partie : enregistre le score sans rien afficher. Sans compte, il reste seulement dans le navigateur. */
  window.bqScore = (jeu, record) => { if (record > 0) window.bqClassement(jeu, record).catch(() => {}); };
})();
