/* Le vocal du jeu : plus un robot est loin, moins on l'entend, et les murs étouffent.
   Les voix vont directement d'un navigateur à l'autre (WebRTC), ou par un relais s'il est réglé. Le serveur dit à chacun qui l'entend et qui il entend :
   on n'envoie sa voix qu'à ceux-là, elle n'arrive donc jamais chez les autres. Rien n'est enregistré. Le micro reste coupé tant que le joueur ne l'ouvre pas. */
const FORCE = [0, .1, .28, .5, .78, 1]; let retenu = null;   // retenu : après « Rejouer », on retrouve le vocal comme on l'avait laissé
export function vocal({ envoie, signale, relais, change }) {
  const autres = new Map(); let n = 0, micro = null, piste = null, ouvert = false, son = null, glace = null, moi = -1, joueurs = [], volume = 1, faute = '', oreille = 0, demande = 0, su = {};
  const cree = (i, numero) => {
    const c = new RTCPeerConnection({ iceServers: glace.iceServers, iceTransportPolicy: glace.relais ? 'relay' : 'all', bundlePolicy: 'max-bundle' }), a = { i, numero, c, attente: [], force: 0, mur: false, envoi: null, parle: 0, essais: 0 }; autres.set(i, a);
    c.onicecandidate = (q) => q.candidate && signale(i, { n, a: numero, c: q.candidate.toJSON() });
    c.ontrack = (q) => { const flux = new MediaStream([q.track]); a.muet = new Audio(); a.muet.muted = true; a.muet.srcObject = flux; a.muet.play().catch(() => {}); /* Chrome ne fait couler le son que s'il est aussi branché là */ const s = son.createMediaStreamSource(flux); a.filtre = son.createBiquadFilter(); a.filtre.type = 'lowpass'; a.filtre.frequency.value = 20_000; a.gain = son.createGain(); a.gain.gain.value = 0; a.mesure = son.createAnalyser(); a.mesure.fftSize = 512; s.connect(a.mesure); s.connect(a.filtre); a.filtre.connect(a.gain); a.gain.connect(son.destination); regle(a); };
    c.onconnectionstatechange = () => { if (c.connectionState === 'failed' && moi < i && autres.get(i) === a && a.essais++ < 4) offre(a, true); change(); };
    if (moi < i) { a.tuyau = c.addTransceiver('audio', { direction: 'sendrecv' }); offre(a); } applique(a); return a;
  };
  const offre = async (a, encore) => { try { await a.c.setLocalDescription(await a.c.createOffer({ iceRestart: !!encore })); signale(a.i, { n, a: a.numero, d: a.c.localDescription }); } catch (x) { console.warn('vocal', x.message); } };
  const jette = (a) => { autres.delete(a.i); a.c.onconnectionstatechange = a.c.onicecandidate = a.c.ontrack = null; a.c.close(); if (a.muet) a.muet.srcObject = null; a.gain?.disconnect(); a.filtre?.disconnect(); a.mesure?.disconnect(); };
  const regle = (a) => { if (!a.gain) return; const t = son.currentTime; a.gain.gain.setTargetAtTime(FORCE[a.force] * volume * (a.mur ? .7 : 1), t, .08); a.filtre.frequency.setTargetAtTime(a.mur ? 650 : 20_000, t, .08); };
  /* le serveur ne répète pas ce qui n'a pas changé : on garde ce qu'il a dit pour ceux qui arrivent après */
  const applique = (a) => { const q = su.h?.find((x) => x[0] === a.i)?.[1] || 0; a.force = q % 10; a.mur = q >= 10; a.pour = !!su.s?.includes(a.i); regle(a); donne(a); };
  /* ma voix ne part que vers ceux qui ont le droit de l'entendre */
  const donne = (a) => { const q = a.pour && ouvert ? piste : null, s = a.tuyau?.sender; if (s && s.track !== q) s.replaceTrack(q).catch(() => {}); };
  function relie() { if (!n || !glace) return; for (const j of joueurs) { const a = autres.get(j.i); if (j.i === moi) continue; if (a && (a.numero !== j.voix || j.absent)) jette(a); if (j.voix && !j.absent && !autres.has(j.i) && moi < j.i) cree(j.i, j.voix); } }
  function quitte() { for (const a of [...autres.values()]) jette(a); clearInterval(oreille); for (const q of micro?.getTracks() || []) q.stop(); micro = piste = null; ouvert = false; if (son) { son.close(); son = null; } if (n) envoie({ g: 'voix', n: 0 }); n = 0; glace = null; demande++; change(); }
  const o = {
    get la() { return !!n; }, get ouvert() { return ouvert; }, get micro() { return !!piste; }, get faute() { return faute; }, get relais() { return !!glace?.relais; }, get volume() { return volume; }, get lies() { return [...autres.values()].filter((a) => a.c.connectionState === 'connected').length; }, possible: !!globalThis.RTCPeerConnection && !!signale,
    /* à appeler depuis un toucher : c'est la règle des téléphones pour le son */
    async entre(avecMicro) {
      if (n) return; faute = ''; const moment = ++demande; son = new AudioContext(); son.resume(); const partout = () => moment !== demande;
      try { const g = await relais(); if (partout()) return; glace = g; } catch (x) { if (partout()) return; glace = { iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }], relais: false }; }
      if (avecMicro) await o.prend(); if (partout()) { for (const q of micro?.getTracks() || []) q.stop(); return; }
      n = 1 + Math.floor(Math.random() * 2e9); envoie({ g: 'voix', n }); oreille = setInterval(ecoute, 200); relie(); change();
    },
    async prend() { try { micro = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); piste = micro.getAudioTracks()[0]; ouvert = true; faute = ''; piste.onended = () => { piste = null; ouvert = false; faute = 'Le micro s’est coupé. Rouvre-le quand tu veux.'; for (const a of autres.values()) donne(a); change(); }; } catch (x) { faute = x.name === 'NotAllowedError' ? 'Le navigateur bloque le micro. Autorise-le dans les réglages du site, puis réessaie.' : x.name === 'NotFoundError' ? 'Aucun micro trouvé.' : 'Le micro ne répond pas. Une autre application l’utilise peut-être.'; } change(); },
    async bascule() { if (!n) return; if (!piste) { await o.prend(); } else ouvert = !ouvert; if (piste) piste.enabled = ouvert; for (const a of autres.values()) donne(a); change(); },
    volume_(x) { volume = x; for (const a of autres.values()) regle(a); },
    sort() { retenu = null; quitte(); },
    /* la liste des joueurs a changé */
    vue(v) { moi = v.moi; joueurs = v.joueurs; if (v.regles.voix === 'discord' || moi < 0) { if (n) quitte(); return; } if (n && joueurs[moi].voix !== n) envoie({ g: 'voix', n }); relie(); if (v.phase === 'fin') o.niveaux({ h: joueurs.filter((j) => j.voix).map((j) => [j.i, 5]), q: joueurs.map((j) => j.i) }); if (retenu && !n) { const r = retenu; retenu = null; o.entre(r.micro).then(() => { if (r.micro && !r.ouvert) o.bascule(); }); } },
    /* h : qui j'entends, et à quel point ; s : qui m'entend */
    niveaux({ h, q }) { su = { h, s: q }; if (n) for (const a of autres.values()) applique(a); },
    async signal(i, m) {
      if (!n || !glace || !joueurs[i] || m.a !== n) return; let a = autres.get(i); if (m.d?.type === 'offer' && a && a.numero !== m.n) { jette(a); a = null; } if (!a) { if (m.d?.type !== 'offer' || i > moi) return; a = cree(i, m.n); }
      try {
        if (m.d) { await a.c.setRemoteDescription(m.d); if (m.d.type === 'offer') { a.tuyau = a.c.getTransceivers()[0]; a.tuyau.direction = 'sendrecv'; donne(a); await a.c.setLocalDescription(await a.c.createAnswer()); signale(i, { n, a: a.numero, d: a.c.localDescription }); } else donne(a); for (const c of a.attente.splice(0)) await a.c.addIceCandidate(c); }
        else if (m.c) a.c.remoteDescription ? await a.c.addIceCandidate(m.c) : a.attente.push(m.c);
      } catch (x) { console.warn('vocal', x.message); }
    },
    parle: (i) => (autres.get(i)?.parle || 0) > Date.now(),
    ferme() { retenu = n ? { micro: !!piste, ouvert } : null; quitte(); },
    async bilan() { const l = []; for (const a of autres.values()) { let recu = 0, parti = 0; for (const q of (await a.c.getStats()).values()) { if (q.type === 'inbound-rtp') recu += q.packetsReceived; if (q.type === 'outbound-rtp') parti += q.packetsSent; } l.push({ i: a.i, etat: a.c.connectionState, recu, parti, force: a.force, mur: a.mur }); } return l; },
  };
  const tampon = new Uint8Array(256); function ecoute() { if (son?.state !== 'running') son?.resume().catch(() => {}); let neuf = false; for (const a of autres.values()) if (a.mesure) { a.mesure.getByteTimeDomainData(tampon); let m = 0; for (const x of tampon) m = Math.max(m, Math.abs(x - 128)); const avant = a.parle > Date.now(); if (m > 6 && a.force) a.parle = Date.now() + 450; if (avant !== a.parle > Date.now()) neuf = true; } if (neuf) change(true); }
  return o;
}
