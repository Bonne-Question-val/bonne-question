/* Une salle = une partie : salon d'attente, joueurs connectés, messages, puis le jeu lui-même. Un objet Cloudflare par code.
   s : la salle (etat : attente, partie, fini). p : l'état du jeu, que seules ses règles (serveur/jeux/) comprennent.
   Les joueurs présents sont ceux dont la connexion est ouverte ; tout ce qui les concerne est attaché à leur connexion,
   ce qui permet à la salle de s'endormir (et de ne rien coûter) quand personne ne parle.
   Un jeu « direct » (déplacements) garde en plus sa partie en mémoire (this.p) et avance dix fois par seconde tant que quelqu'un est là. */
import { DurableObject } from 'cloudflare:workers';
import { jeu as jeuDe } from '../public/js/catalogue.js';
import REGLES from './jeux/index.js';
import jeuEssai from './jeux/essai.js';
import { finDePartie } from './points.js';

const VIDE = 60_000, ABSENCE = 10_000, MESSAGES = 40, GESTE = 100_000, PAS = 100;

const reglageDe = (s) => { const r = jeuDe(s.jeu).reglage; return r && (s.reglage || r.defaut); };

export class Salle extends DurableObject {
  constructor(ctx, env) { super(ctx, env); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); }

  async cree(s) {
    await this.ctx.storage.put('salle', { ...s, etat: 'attente', messages: [], vide: Date.now() });
    await this.ctx.storage.setAlarm(Date.now() + VIDE);
  }
  /* les règles du jeu, s'il est ouvert. JEU_ESSAI et ESSAI n'existent que dans les essais automatiques, PARTAGE que sur le site d'essai à partager */
  regles(s) { return this.env.JEU_ESSAI === s.jeu ? jeuEssai : jeuDe(s.jeu).ouvert === true || this.env.ESSAI === 'oui' || this.env.PARTAGE === 'oui' && jeuDe(s.jeu).ouvert === 'essai' ? REGLES[s.jeu] : null; }
  async lit() { return this.s || this.ctx.storage.get('salle'); }
  async partie() { return this.p || this.ctx.storage.get('partie'); }
  /* les connexions encore valables, de la plus ancienne à la plus récente. sauf : celle qui est en train de se fermer */
  presents(sauf) { return this.ctx.getWebSockets().filter((w) => w !== sauf && w.readyState === 1).map((w) => ({ w, ...w.deserializeAttachment() })).filter((x) => !x.remplace).sort((a, b) => a.arrive - b.arrive); }

  async fetch(req) {
    const s = await this.lit(); if (!s) return new Response('Salle fermée', { status: 404 });
    const moi = JSON.parse(decodeURIComponent(req.headers.get('x-joueur'))), [client, w] = Object.values(new WebSocketPair());
    const la = this.presents(), ancien = la.find((x) => x.id === moi.id);
    this.ctx.acceptWebSocket(w);
    const refus = ancien || (s.etat !== 'attente' && s.engages.some((x) => x.id === moi.id)) ? '' : s.etat !== 'attente' ? 'commencee' : la.length >= s.maximum ? 'pleine' : '';
    w.serializeAttachment({ ...moi, arrive: ancien?.arrive || Date.now(), pret: ancien?.pret || false, remplace: !!refus });
    if (refus) { w.close(4001, refus); return new Response(null, { status: 101, webSocket: client }); }
    if (ancien) { ancien.w.serializeAttachment({ ...ancien, w: undefined, remplace: true }); ancien.w.close(4002, 'ailleurs'); }   // même joueur dans un autre onglet
    if (s.vide) { s.vide = 0; if (!s.absence && !la.some((x) => x.id === s.hote) && moi.id !== s.hote) s.absence = Date.now() + ABSENCE; await this.ctx.storage.put('salle', s); await this.reveil(s, s.etat === 'partie' && await this.partie()); }
    await this.annonce(s);
    if (s.etat !== 'attente') await this.bouge(s, undefined, w);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(w, brut) {
    if (typeof brut !== 'string' || brut.length > GESTE) return;
    let m; try { m = JSON.parse(brut); } catch (e) { return; }
    if (m?.t !== 'geste' && brut.length > (m?.t === 'signal' ? 12_000 : 2000)) return;
    const s = await this.lit(), moi = w.deserializeAttachment(); if (!s || !m || moi.remplace) return;
    if (m.t === 'vif') { if (s.etat === 'partie' && this.regles(s).direct) { const p = await this.enDirect(s); if (p) this.regles(s).recoit(p, moi.id, m.m, this.contexte(s)); } return; }
    if (m.t === 'signal') {   // vocal du jeu : fait passer un message d'un navigateur à l'autre, sans rien garder
      const f = Math.floor(Date.now() / 10_000); if (this.fenetre !== f) { this.fenetre = f; this.signaux = {}; } if ((this.signaux[moi.id] = (this.signaux[moi.id] || 0) + 1) > 500 || s.etat === 'attente') return;
      const p = await this.partie(), q = p && this.regles(s).signal?.(p, moi.id, m.vers); if (q) for (const { w: x, id } of this.presents()) if (id === q[0]) x.send(JSON.stringify({ t: 'signal', de: q[1], m: m.m })); return;
    }
    const erreur = (texte) => w.send(JSON.stringify({ t: 'erreur', texte }));
    if (m.t === 'geste') {
      if (s.etat !== 'partie') return;
      const p = await this.partie(), non = this.regles(s).geste(p, moi.id, m.m || {}, this.contexte(s));
      return non ? erreur(non) : this.avance(s, p);
    }
    if (m.t === 'rejouer') {
      if (s.etat !== 'fini') return;
      if (s.hote !== moi.id) return erreur('Seul l’hôte peut relancer.');
      Object.assign(s, { etat: 'attente', engages: undefined, badges: undefined }); await this.ctx.storage.put('salle', s); this.arrete(); await this.ctx.storage.delete('partie');
      for (const { w: x, ...a } of this.presents()) x.serializeAttachment({ ...a, pret: false });
      await this.env.DB.prepare("UPDATE salles SET etat = 'attente' WHERE code = ?").bind(s.code).run();
      return this.annonce(s);
    }
    if (m.t === 'pret') { w.serializeAttachment({ ...moi, pret: !!m.v }); return this.annonce(s); }
    if (m.t === 'message') {
      const texte = String(m.texte || '').trim().slice(0, 200), t = Date.now(); if (!texte) return;
      if (t - (moi.dernier || 0) < 500) return erreur('Doucement, un message à la fois.');
      w.serializeAttachment({ ...moi, dernier: t });
      s.messages = [...s.messages, { nom: moi.nom, texte }].slice(-MESSAGES);
      await this.ctx.storage.put('salle', s);
      return this.annonce(s);
    }
    if (m.t === 'reglage') {
      if (s.etat !== 'attente' || s.hote !== moi.id || !jeuDe(s.jeu).reglage?.choix.some(([v]) => v === m.v)) return;
      s.reglage = m.v; await this.ctx.storage.put('salle', s); return this.annonce(s);
    }
    if (m.t === 'lancer') {
      if (s.etat !== 'attente') return;
      if (s.hote !== moi.id) return erreur('Seul l’hôte peut lancer la partie.');
      const jeu = jeuDe(s.jeu), la = this.presents();
      if (!this.regles(s)) return erreur('Ce jeu n’est pas encore construit. Le salon, lui, marche déjà.');
      if (la.length < jeu.joueurs[0]) return erreur(`Il faut au moins ${jeu.joueurs[0]} joueurs.`);
      if (la.some((x) => !x.pret && x.id !== s.hote)) return erreur('Tout le monde n’est pas prêt.');
      s.etat = 'partie'; s.engages = la.map((x) => ({ id: x.id, nom: x.nom, avatar: x.avatar }));
      if (this.regles(s).experience) try { const n = await this.env.DB.prepare(`SELECT joueur, SUM(parties) AS n FROM mois WHERE jeu = ? AND joueur IN (${la.map(() => '?').join()}) GROUP BY joueur`).bind(s.jeu, ...la.map((x) => x.id)).all(); for (const x of n.results) s.engages.find((y) => y.id === x.joueur).parties = x.n; } catch (e) { console.error('experience', e.stack); }   // le jeu en tire un niveau
      await this.env.DB.prepare("UPDATE salles SET etat = 'partie' WHERE code = ?").bind(s.code).run();
      const p = this.regles(s).debut(this.contexte(s)); await this.ctx.storage.put('salle', s);
      await this.annonce(s); return this.avance(s, p, undefined, 'tous');
    }
  }

  /* ---- la partie en cours */
  contexte(s, sauf) { return { joueurs: s.engages, hote: s.hote, reglage: reglageDe(s), presents: this.presents(sauf).map((x) => x.id), maintenant: Date.now() }; }
  /* garde l'état du jeu, règle son minuteur, montre à chacun sa vue ; compte les points quand c'est fini */
  async avance(s, p, sauf, neuf) {
    if (this.regles(s)?.direct && s.etat === 'partie') this.enDirect(s, p);
    if (p.resultats && s.etat === 'partie') {
      s.etat = 'fini'; p.echeance = 0; this.arrete(); await this.ctx.storage.put({ salle: s, partie: p });   // d'abord : une fin ne compte qu'une fois
      try { s.badges = await finDePartie(this.env.DB, s.jeu, p.resultats); await this.ctx.storage.put('salle', s); } catch (e) { console.error('fin de partie', s.jeu, e.stack); }
      await this.annonce(s);
    } else await this.ctx.storage.put('partie', p);
    await this.reveil(s, p); await this.montre(s, p, sauf, neuf);
  }
  /* quelqu'un part (sauf) ou revient (neuf) : le jeu peut en tenir compte */
  async bouge(s, sauf, neuf) {
    const p = await this.partie(); if (s.etat === 'partie') this.regles(s).presence?.(p, this.contexte(s, sauf));
    return this.avance(s, p, sauf, neuf);
  }
  /* ---- les jeux directs : la partie en mémoire, un battement régulier, et à chacun ce qui bouge sous ses yeux */
  async enDirect(s, p) {
    if (!p && !this.p) { p = await this.ctx.storage.get('partie'); if (this.p) p = this.p; }
    if (p) this.p = p; this.s = s; if (this.p && !this.battement) { this.vus = new Map(); this.battement = setInterval(() => this.bat().catch((e) => console.error('battement', e.stack)), PAS); }
    return this.p;
  }
  arrete() { clearInterval(this.battement); this.battement = 0; this.p = this.s = null; }
  async bat() {
    const { s, p } = this; if (!s || !p || s.etat !== 'partie') return; const regles = this.regles(s), la = this.presents(); if (!la.length) return this.arrete();
    const c = this.contexte(s); if (regles.tic(p, c)) await this.avance(s, p);
    if (this.p !== p) return;
    for (const { w, id } of la) { const t = JSON.stringify(regles.instant(p, id, c)); if (this.vus.get(w) === t) continue; this.vus.set(w, t); try { w.send(`{"t":"vif","h":${c.maintenant},"v":${t}}`); } catch (e) { /* connexion qui se ferme */ } }
  }
  async montre(s, p, sauf, neuf) {
    const regles = this.regles(s), c = this.contexte(s, sauf);
    for (const { w, id } of this.presents(sauf)) try { w.send(JSON.stringify({ t: 'partie', fini: s.etat === 'fini', v: regles.vue(p, id, { ...c, complet: neuf === 'tous' || w === neuf }), maintenant: c.maintenant, badges: s.badges?.[id] || [] })); } catch (e) { console.error('vue', s.jeu, e.stack); }
  }
  /* un objet n'a qu'un réveil : le plus proche parmi la salle vide, l'hôte absent et le minuteur du jeu */
  async reveil(s, p) {
    const quand = [s.vide && s.vide + VIDE, s.absence, s.etat === 'partie' && p?.echeance].filter(Boolean);
    if (quand.length) await this.ctx.storage.setAlarm(Math.max(Date.now() + 50, Math.min(...quand))); else await this.ctx.storage.deleteAlarm();
  }
  async webSocketClose(w) { await this.part(w); }
  async webSocketError(w) { await this.part(w); }
  async part(w) {
    if (w.deserializeAttachment()?.remplace) return;
    const s = await this.lit(); if (!s) return;
    const reste = this.presents(w).length;
    if (reste) s.absence = Date.now() + ABSENCE; else s.vide = Date.now();   // laisse le temps de recharger la page
    await this.ctx.storage.put('salle', s);
    await this.annonce(s, w);
    if (s.etat === 'attente') await this.reveil(s); else await this.bouge(s, w);
  }
  async alarm() {
    const s = await this.lit(); if (!s) return;
    const la = this.presents();
    if (!la.length && (s.vide || 0) + VIDE - Date.now() <= 500) {
      await this.env.DB.prepare('DELETE FROM salles WHERE code = ?').bind(s.code).run();
      return this.ctx.storage.deleteAll();
    }
    let p = s.etat === 'partie' && await this.partie();
    if (p?.echeance && p.echeance <= Date.now() + 20) { p.echeance = 0; this.regles(s).minuteur(p, this.contexte(s)); await this.avance(s, p); }
    if (s.absence && s.absence <= Date.now() + 20) { s.absence = 0; await this.ctx.storage.put('salle', s); if (la.length && !la.some((x) => x.id === s.hote)) await this.releve(s, la); }
    await this.reveil(s, s.etat === 'partie' && await this.partie());   // relu : la relève a pu le changer
  }
  /* l'hôte n'est pas revenu : le plus ancien prend la suite */
  async releve(s, la) {
    s.hote = la[0].id; await this.ctx.storage.put('salle', s);
    await this.env.DB.prepare('UPDATE salles SET hote = ?, hote_nom = ? WHERE code = ?').bind(la[0].id, la[0].nom, s.code).run();
    await this.annonce(s); if (s.etat === 'partie') await this.bouge(s);   // le jeu peut donner un rôle à l'hôte
  }

  /* envoie l'état complet à chacun, et le nombre de joueurs à la liste des parties */
  async annonce(s, sauf) {
    const la = this.presents(sauf);
    for (const { w, id } of la) {
      const etat = { t: 'etat', code: s.code, jeu: s.jeu, publique: !!s.publique, maximum: s.maximum, etat: s.etat, moi: id, hote: s.hote, reglage: reglageDe(s), messages: s.messages, joueurs: la.map((x) => ({ id: x.id, nom: x.nom, avatar: x.avatar, pret: x.pret })) };
      try { w.send(JSON.stringify(etat)); } catch (e) { /* connexion déjà fermée */ }
    }
    if (s.compte === la.length) return;
    s.compte = la.length; await this.ctx.storage.put('salle', s);
    await this.env.DB.prepare('UPDATE salles SET joueurs = ? WHERE code = ?').bind(la.length, s.code).run();
  }
}
