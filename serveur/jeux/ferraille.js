/* Règles de « Ferraille », survie et construction à plusieurs. Le serveur tient les stocks, la vie, les tirs et les bases ;
   la page ne décide que de ses déplacements, que le serveur vérifie (vitesse et murs). Tout passe par des messages directs. */
import { ARMES, CASES_MAIN, DEMI, MATIERES, NOEUDS, OBJETS, OEIL, PRIX_LIT, REPOUSSE, RESSOURCES, boiteJoueur, boiteNoeud, boites, carte, emplacement, paie, rayon, refusPose, soutenue } from '../../public/js/jeux/ferraille/commun.js';

const DUREES = { courte: 10, moyenne: 20, longue: 30 };
const REAPPARAIT = 5000, PROTEGE = 3000, SAC = 90_000, MEMOIRE = 2000;
const cartes = new Map(), laCarte = (g) => cartes.get(g) || cartes.set(g, carte(g)).get(g);
const vide = () => ({ bois: 0, pierre: 0, metal: 0, balles: 0, cartouches: 0, bandage: 0 });
const fini = (v) => Number.isFinite(v);

const note = (p, c, ...e) => { p.journal.push([++p.seq, c.maintenant, ...e]); };
const dit = (p, c, id, texte) => note(p, c, 'dit', id, texte);

function ou(p, c, id) {
  const lit = Object.values(p.pieces).find((q) => q.de === id && q.t === 'lit');
  if (lit) { const b = boites(lit)[0]; return { x: (b[0] + b[3]) / 2, y: b[4], z: (b[2] + b[5]) / 2 }; }
  let mieux, loin = -1;
  for (let i = 0; i < 12; i++) {
    const x = (Math.random() * 2 - 1) * (DEMI - 8), z = (Math.random() * 2 - 1) * (DEMI - 8);
    if (laCarte(p.graine).some((o) => Math.hypot(o.x - x, o.z - z) < 2)) continue;
    const d = Math.min(999, ...Object.entries(p.j).filter(([k]) => k !== id).map(([, j]) => Math.hypot(j.x - x, j.z - z)), ...Object.values(p.pieces).map((q) => Math.hypot(q.cx * 3 - x, q.cz * 3 - z)));
    if (d > loin) { loin = d; mieux = { x, y: 0, z }; }
  }
  return mieux || { x: 0, y: 0, z: 0 };
}
function nait(p, c, id) {
  const j = p.j[id];
  Object.assign(j, ou(p, c, id), { pv: 100, mort: 0, inv: vide(), armes: {}, chargeur: {}, arme: 'outil', recharge: 0, protege: c.maintenant + PROTEGE, vu: c.maintenant, hist: [] });
  j.cor++;
}

function blesse(p, c, id, degats, par) {
  const j = p.j[id]; if (j.mort || j.protege > c.maintenant) return;
  j.pv -= degats; if (j.pv > 0) return;
  j.pv = 0; j.mort = c.maintenant + REAPPARAIT; j.morts++;
  p.sacs[++p.nid] = { x: j.x, y: j.y, z: j.z, inv: j.inv, armes: j.armes, fin: c.maintenant + SAC };
  note(p, c, 'sac', p.nid, [j.x, j.y, j.z]);
  j.inv = vide(); j.armes = {};
  if (par && par !== id) p.j[par].elim++;
  note(p, c, 'mort', id, par);
}
/* abîme une pièce, puis fait tomber tout ce qu'elle soutenait */
function casse(p, c, cle, degats) {
  const q = p.pieces[cle]; if (!q) return;
  q.pv -= degats; if (q.pv > 0) return note(p, c, 'piece', cle, q);
  delete p.pieces[cle]; note(p, c, 'piece', cle, null);
  for (let encore = true; encore;) { encore = false; for (const [k, x] of Object.entries(p.pieces)) if (!soutenue(p.pieces, x)) { delete p.pieces[k]; note(p, c, 'piece', k, null); encore = true; } }
}

/* la première chose sur le trajet : une pièce, un arbre ou un joueur (vu là où il était à l'instant « quand ») */
function vise(p, c, id, o, d, portee, quand) {
  let t = portee, cible = null;
  const essaie = (b, quoi) => { const u = rayon(o, d, b); if (u < t) { t = u; cible = quoi; } };
  if (d[1] < 0) t = Math.min(t, -o[1] / d[1]);
  for (const [cle, q] of Object.entries(p.pieces)) for (const b of boites(q)) essaie(b, { piece: cle });
  laCarte(p.graine).forEach((n, i) => { if (!p.epuises[i]) essaie(boiteNoeud(n), { noeud: i }); });
  for (const [k, j] of Object.entries(p.j)) { if (k === id || j.mort || !c.presents.includes(k)) continue; const h = [...j.hist].reverse().find((x) => x[0] <= quand); essaie(boiteJoueur(h ? { x: h[1], y: h[2], z: h[3] } : j), { joueur: k }); }
  return { t, ...cible };
}
/* le départ et la direction d'un coup, envoyés par la page : le départ doit être près des yeux du joueur */
function coup(j, m) {
  const o = m.o, d = m.d;
  if (!Array.isArray(o) || !Array.isArray(d) || o.length !== 3 || d.length !== 3 || ![...o, ...d].every(fini) || Math.hypot(o[0] - j.x, o[1] - j.y - OEIL, o[2] - j.z) > 2) return null;
  const l = Math.hypot(...d); return l ? [o, d.map((v) => v / l)] : null;
}
function recharge(j, maintenant) {
  if (!j.recharge || j.recharge > maintenant) return;
  const a = ARMES[j.arme]; j.recharge = 0; if (!a.chargeur) return;
  const n = Math.min(a.chargeur - (j.chargeur[j.arme] || 0), j.inv[a.munition]);
  j.chargeur[j.arme] = (j.chargeur[j.arme] || 0) + n; j.inv[a.munition] -= n;
}

const ACTIONS = {
  pos(p, id, m, c, j) {
    if (![m.x, m.y, m.z, m.r, m.p].every(fini) || m.cor !== j.cor) return;
    const dt = Math.min(1000, c.maintenant - j.vu) / 1000, loin = Math.hypot(m.x - j.x, m.z - j.z) > 9 * dt + 1.2 || m.y - j.y > 1.5 || m.y < -0.01 || Math.abs(m.x) > DEMI || Math.abs(m.z) > DEMI;
    const de = [j.x, j.y + 1, j.z], v = [m.x - j.x, m.y - j.y, m.z - j.z], l = Math.hypot(...v), d = v.map((x) => x / (l || 1));
    if (loin || l && Object.values(p.pieces).some((q) => (q.t === 'mur' || q.t === 'porte') && boites(q).some((b) => rayon(de, d, b) < l))) { j.cor++; return; }
    Object.assign(j, { x: m.x, y: m.y, z: m.z, r: m.r, p: m.p, vu: c.maintenant });
  },
  arme(p, id, m, c, j) { if (CASES_MAIN.includes(m.n) && (m.n === 'outil' || m.n === 'marteau' || j.armes[m.n])) { j.arme = m.n; j.recharge = 0; } },
  recharge(p, id, m, c, j) { const a = ARMES[j.arme]; if (a.chargeur && !j.recharge && (j.chargeur[j.arme] || 0) < a.chargeur && j.inv[a.munition]) j.recharge = c.maintenant + a.recharge; },
  frappe(p, id, m, c, j) {
    const a = ARMES[j.arme], v = coup(j, m); if (j.arme === 'marteau' || !v) return;
    if (c.maintenant - (j.dernier || 0) < a.cadence - 40) return;
    const [o, d] = v;
    if (j.arme === 'outil') {
      j.dernier = c.maintenant; j.protege = 0;
      const x = vise(p, c, id, o, d, a.portee, c.maintenant);
      if (x.joueur) blesse(p, c, x.joueur, a.degats, id);
      if (x.piece) casse(p, c, x.piece, 12 * MATIERES[p.pieces[x.piece].m].resiste);
      if (x.noeud !== undefined) {
        const type = laCarte(p.graine)[x.noeud].type, n = NOEUDS[type];
        j.inv[RESSOURCES[type]] += n.gain;
        if ((p.coups[x.noeud] = (p.coups[x.noeud] || 0) + 1) >= n.coups) { delete p.coups[x.noeud]; p.epuises[x.noeud] = c.maintenant + REPOUSSE; note(p, c, 'noeud', x.noeud, 1); }
      }
      return;
    }
    recharge(j, c.maintenant);
    if (j.recharge) return;
    if (!j.chargeur[j.arme]) return ACTIONS.recharge(p, id, m, c, j);
    j.dernier = c.maintenant; j.protege = 0; j.chargeur[j.arme]--;
    const quand = fini(m.t) ? Math.max(c.maintenant - 400, m.t) : c.maintenant;
    for (let i = 0; i < a.plombs; i++) {
      let u = d.map((x) => x + (Math.random() - 0.5) * 2 * a.ecart); const l = Math.hypot(...u); u = u.map((x) => x / l);
      const x = vise(p, c, id, o, u, a.portee, quand);
      if (x.joueur) blesse(p, c, x.joueur, a.degats, id);
      if (x.piece && p.pieces[x.piece]) casse(p, c, x.piece, a.degats * 0.5 * MATIERES[p.pieces[x.piece].m].resiste);
      note(p, c, 'tir', id, o.map((v) => +v.toFixed(1)), o.map((v, k) => +(v + u[k] * x.t).toFixed(1)));
    }
  },
  fabrique(p, id, m, c, j) {
    const a = Object.hasOwn(ARMES, m.k) && ARMES[m.k].prix ? ARMES[m.k] : null, o = Object.hasOwn(OBJETS, m.k) ? OBJETS[m.k] : null;
    if (!a && !o) return;
    if (a && j.armes[m.k]) return dit(p, c, id, 'Tu l’as déjà.');
    if (!paie(j.inv, (a || o).prix)) return dit(p, c, id, 'Il manque des ressources.');
    if (a) { j.armes[m.k] = true; j.chargeur[m.k] = 0; j.arme = m.k; j.recharge = 0; } else j.inv[m.k] += o.nb;
  },
  soin(p, id, m, c, j) { if (j.inv.bandage && j.pv < 100) { j.inv.bandage--; j.pv = Math.min(100, j.pv + 35); } },
  pose(p, id, m, c, j) {
    if (j.arme !== 'marteau') return;
    const q = { t: m.t, cx: m.cx, cz: m.cz, n: m.t === 'fondation' ? 0 : m.n, o: m.o };
    const non = refusPose(p.pieces, laCarte(p.graine), id, q);
    if (non) return dit(p, c, id, non);
    if (Math.hypot((q.cx + 0.5) * 3 - j.x, (q.cz + 0.5) * 3 - j.z) > 8) return dit(p, c, id, 'Trop loin.');
    if (q.t !== 'fondation' && q.t !== 'lit' && boites(q).some((b) => Object.entries(p.j).some(([k, x]) => !x.mort && c.presents.includes(k) && [0, 1, 2].every((i) => boiteJoueur(x)[i] < b[i + 3] - 0.05 && boiteJoueur(x)[i + 3] > b[i] + 0.05)))) return dit(p, c, id, 'Quelqu’un est à cet endroit.');
    if (!paie(j.inv, { bois: q.t === 'lit' ? PRIX_LIT : MATIERES[0].prix })) return dit(p, c, id, 'Pas assez de bois.');
    if (q.t === 'lit') for (const [k, x] of Object.entries(p.pieces)) if (x.de === id && x.t === 'lit') { delete p.pieces[k]; note(p, c, 'piece', k, null); }
    const cle = emplacement(q);
    p.pieces[cle] = { ...q, m: 0, pv: MATIERES[0].pv, de: id }; note(p, c, 'piece', cle, p.pieces[cle]);
  },
  ameliore(p, id, m, c, j) {
    const q = piece(p, j, m.cle); if (!q || j.arme !== 'marteau' || q.de !== id || q.t === 'lit') return;
    const s = MATIERES[q.m + 1];
    if (!s) return dit(p, c, id, 'Déjà en métal.');
    if (!paie(j.inv, { [s.cle]: s.prix })) return dit(p, c, id, `Il faut ${s.prix} de ${s.nom.toLowerCase()}.`);
    q.m++; q.pv = s.pv; note(p, c, 'piece', m.cle, q);
  },
  demolit(p, id, m, c, j) {
    const q = piece(p, j, m.cle); if (!q || j.arme !== 'marteau' || q.de !== id) return;
    j.inv.bois += (q.t === 'lit' ? PRIX_LIT : MATIERES[0].prix) >> 1; casse(p, c, m.cle, Infinity);
  },
  porte(p, id, m, c, j) {
    const q = piece(p, j, m.cle); if (q?.t !== 'porte') return;
    if (q.de !== id) return dit(p, c, id, 'Porte verrouillée.');
    q.ouvert = !q.ouvert; note(p, c, 'piece', m.cle, q);
  },
};
function piece(p, j, cle) {
  if (typeof cle !== 'string' || !Object.hasOwn(p.pieces, cle)) return null;
  const q = p.pieces[cle]; return Math.hypot((q.cx + 0.5) * 3 - j.x, (q.cz + 0.5) * 3 - j.z) < 9 ? q : null;
}

const classement = (p, c) => c.joueurs.map((x) => { const j = p.j[x.id], bati = Object.values(p.pieces).filter((q) => q.de === x.id).length; return { id: x.id, nom: x.nom, elim: j.elim, morts: j.morts, bati, points: j.elim * 10 + bati }; }).sort((a, b) => b.points - a.points);

function termine(p, c) {
  if (p.resultats) return;
  p.echeance = 0; p.classement = classement(p, c);
  const max = p.classement[0]?.points || 0;
  p.resultats = p.classement.map((x) => ({ joueur: x.id, gagne: max > 0 && x.points === max, records: { eliminations: x.elim } }));
}

export default {
  direct: true,
  debut(c) {
    const p = { graine: Math.floor(Math.random() * 1e9), echeance: c.maintenant + DUREES[c.reglage || 'moyenne'] * 60_000, tick: 0, seq: 0, nid: 0, journal: [], j: {}, pieces: {}, epuises: {}, coups: {}, sacs: {} };
    for (const x of c.joueurs) { p.j[x.id] = { x: 0, y: 0, z: 0, r: 0, p: 0, cor: 0, elim: 0, morts: 0 }; nait(p, c, x.id); }
    return p;
  },
  geste: () => 'Geste inconnu.',
  recoit(p, id, m, c) {
    const j = p.j[id];
    if (p.resultats || !j || j.mort || !Object.hasOwn(ACTIONS, m?.a)) return;
    ACTIONS[m.a](p, id, m, c, j);
  },
  tic(p, c) {
    if (p.resultats) return false;
    if (c.maintenant >= p.echeance) { termine(p, c); return true; }
    for (const [id, j] of Object.entries(p.j)) {
      if (j.mort) { if (c.maintenant >= j.mort) nait(p, c, id); continue; }
      recharge(j, c.maintenant);
      j.hist.push([c.maintenant, j.x, j.y, j.z]); if (j.hist.length > 6) j.hist.shift();
      if (!c.presents.includes(id)) continue;
      for (const [k, s] of Object.entries(p.sacs)) if (Math.hypot(s.x - j.x, s.y - j.y, s.z - j.z) < 1.4) {
        for (const r in s.inv) j.inv[r] += s.inv[r];
        Object.assign(j.armes, s.armes); delete p.sacs[k]; note(p, c, 'sac', +k, null);
      }
    }
    for (const [i, t] of Object.entries(p.epuises)) if (c.maintenant >= t) { delete p.epuises[i]; note(p, c, 'noeud', +i, 0); }
    for (const [k, s] of Object.entries(p.sacs)) if (c.maintenant >= s.fin) { delete p.sacs[k]; note(p, c, 'sac', +k, null); }
    while (p.journal.length && p.journal[0][1] < c.maintenant - MEMOIRE) p.journal.shift();
    return ++p.tick % 50 === 0;   // toutes les cinq secondes, la partie est mise de côté
  },
  minuteur: termine,
  instant(p, id, c) {
    const j = p.j[id];
    return {
      j: Object.entries(p.j).filter(([k, x]) => k !== id && !x.mort && c.presents.includes(k)).map(([k, x]) => [k, +x.x.toFixed(2), +x.y.toFixed(2), +x.z.toFixed(2), +x.r.toFixed(2), x.arme]),
      m: j && { pv: Math.ceil(j.pv), inv: j.inv, armes: j.armes, chargeur: j.chargeur, arme: j.arme, recharge: !!j.recharge, mort: j.mort, cor: j.cor, pos: [j.x, j.y, j.z], elim: j.elim },
      e: p.journal.filter((e) => e[2] !== 'dit' || e[3] === id),
    };
  },
  vue(p, id, c) {
    return { graine: p.graine, fin: p.echeance, classement: p.resultats ? p.classement : undefined,
      tout: c.complet ? { seq: p.seq, pieces: p.pieces, epuises: Object.keys(p.epuises).map(Number), sacs: Object.entries(p.sacs).map(([k, s]) => [+k, [s.x, s.y, s.z]]) } : undefined };
  },
};
