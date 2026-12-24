/* Les robots de Mutinerie, pour la version d'essai. Chacun ne connaît que ce que le jeu lui montre : sa vue et ce qui bouge sous ses yeux.
   Ils marchent, font leurs missions, réparent, signalent, se justifient et votent ; les mutins font semblant, sabotent et éliminent. N'est pas mis en ligne. */
import { ACCUEIL, avance, carte, chemin, salleDe, voit } from './mutinerie/commun.js';
import { COSMETIQUES, COULEURS, ENSEMBLES } from './mutinerie/tenues.js';
const au = (l) => l[Math.floor(Math.random() * l.length)], entre = (a, b) => a + Math.random() * (b - a), nomCouleur = (id) => COULEURS.find(([c]) => c === id)[1];
const DITS = {
  ou: ['J’étais en {s}.', 'Moi j’étais côté {s}, rien vu.', '{s}, je faisais mes missions.', 'J’arrive de {s}.'], seul: ['Quelqu’un peut confirmer ?', 'Qui était avec moi ?', 'On passe si personne n’est sûr.'],
  accuse: ['J’ai vu {c} juste à côté.', '{c} est bizarre depuis le début.', '{c} traînait par là, je dis ça comme ça.', 'Je vote {c}.'], sur: ['C’est {c}, je l’ai vu faire !', '{c} ! Sous mes yeux !'],
  mutin: ['{c} me suit depuis tout à l’heure.', 'J’étais avec personne, donc c’est pas moi.', 'Moi je dis {c}.', 'C’est toujours celui qui parle le moins.'], accueil: ['Salut !', 'Prêts à se trahir ?', 'Joli chapeau.', 'Je suis gentil, promis.', 'On y va ?'],
};
export function cerveau() {
  let x = 0, z = 0, f = -1, route = null, but = null, attend = 0, phase = '', habille = false, soupcons = {}, vusOu = {}, ici = null, voteA = 0, parles = 0, parleA = 0, corpsVus = {}, tenu = null, saboteA = 0, coup = 0, bloque = 0, prochain = 0;
  const calme = Math.random(), va = (c, X, Z, v, fantome) => { if (fantome) return [[X, Z]]; return chemin(c, x, z, X, Z, v.fermees); };
  const oublie = () => { route = null; but = null; attend = 0; tenu = null; };
  return { pense(v, o, t) {
    const dit = [], c = carte(v.phase === 'prepa' ? ACCUEIL[v.carte] : v.carte); if (!o) return dit;
    if (o.c[2] !== f) { [x, z, f] = o.c; route = null; bloque++; if (bloque > 3) { oublie(); bloque = 0; attend = t + 600; } }
    if (v.phase !== phase) { phase = v.phase; oublie(); if (phase === 'reunion') { voteA = 0; parles = 0; parleA = t + entre(1500, 7000); } if (phase === 'annonce') { soupcons = {}; vusOu = {}; corpsVus = {}; saboteA = 0; } if (phase === 'jeu') { corpsVus = {}; saboteA = t + entre(20e3, 45e3); coup = t + entre(12e3, 40e3); } }
    const moi = v.joueurs[v.moi]; if (!moi) return dit;
    const pas = (vite, fantome) => {   // un dixième de seconde de marche
      if (!route?.length) return false; let reste = vite * .1, X = x, Z = z; while (reste > 0 && route.length) { const [a, b] = route[0], d = Math.hypot(a - X, b - Z); if (d <= reste) { X = a; Z = b; reste -= d; route.shift(); } else { X += (a - X) / d * reste; Z += (b - Z) / d * reste; reste = 0; } }
      if (!fantome && v.fermees?.length) { const [a, b] = avance(c, x, z, X - x, Z - z, v.fermees); if (Math.hypot(a - X, b - Z) > .1) { route = null; attend = t + 500; return false; } }
      const d = Math.round(Math.atan2(X - x, Z - z) / Math.PI * 4 + 8) % 8; x = X; z = Z; dit.push({ vif: { x, z, d, p: 1, f } }); return true;
    };
    const arrete = () => { if (ici !== 'arret') { dit.push({ vif: { x, z, d: 0, p: 0, f } }); ici = 'arret'; } };
    if (v.phase === 'prepa') {
      if (!habille) { habille = true; const libre = COULEURS.filter(([k]) => !v.joueurs.some((j) => j.tenue.couleur === k)); dit.push({ g: 'tenue', tenue: { ...(Math.random() < .45 ? au(Object.values(ENSEMBLES))[1] : Object.fromEntries(Object.entries(COSMETIQUES).map(([k, q]) => [k, Math.random() < (k === 'yeux' ? .8 : k === 'forme' ? .12 : .55) ? au(Object.keys(q.choix)) : k === 'yeux' ? 'ronds' : 'rien']))), couleur: Math.random() < .3 && libre.length ? au(libre)[0] : moi.tenue.couleur } }); prochain = t + entre(4e3, 40e3); }
      if (t > prochain) { prochain = t + entre(25e3, 90e3); dit.push({ g: 'dit', texte: au(DITS.accueil) }); }
      if (!pas(4) && t > attend) { arrete(); if (Math.random() < .5) attend = t + entre(500, 4000); else { route = va(c, entre(3, 25), entre(4, 13), v); ici = null; } } return dit;
    }
    if (v.phase === 'reunion') return reunion(v, t, dit, c);
    if (v.phase !== 'jeu' || v.trappe) { if (v.trappe && t > attend) { attend = t + entre(1200, 3000); const r = c.trappes[v.trappe[0]], n = Math.floor(Math.random() * r.length); dit.push(Math.random() < .5 && n !== v.trappe[1] ? { g: 'trappe', vers: n } : { g: 'trappe', sort: 1 }); } return dit; }
    const mort = !v.vivant, cache = v.regles.mode === 'cache', vus = (o.v || []).filter((q) => !(q[5] & 2)), S = salleDe(c, x, z); if (S) ici = null;
    const copain = (i) => v.joueurs[i]?.mutin;
    /* retient qui était où, et qui se trouve près d'une épave */
    for (const q of vus) vusOu[q[1]] = { x: q[2], z: q[3], t }; if (S) vusOu.moi = S.n;
    for (const b of o.b || []) if (!corpsVus[b[0]]) { corpsVus[b[0]] = t + entre(400, 1500); for (const q of vus) { const d = Math.hypot(q[2] - b[1], q[3] - b[2]); if (d < 4.5) soupcons[q[1]] = (soupcons[q[1]] || 0) + (d < 1.2 && vusOu[b[0]] && t - vusOu[b[0]].t < 700 ? 1.2 : .45); } }
    if (mort) { if (v.mutin) { if (t > saboteA) { saboteA = t + entre(30e3, 60e3); if (!v.sab) dit.push({ g: 'sabote', quoi: au(['lumieres', 'radio', 'tenir', 'codes']) }); } if (!pas(5, true) && t > attend) { attend = t + 2000; route = [[entre(5, 80), entre(5, 50)]]; } return dit; } }
    else if (!cache) {
      const b = (o.b || []).find((q) => t > corpsVus[q[0]]); if (b && !(v.mutin && Math.random() < .995)) { if (Math.hypot(b[1] - x, b[2] - z) < 3) { dit.push({ g: 'signale', i: b[0] }); return dit; } if (but?.type !== 'corps') { route = va(c, b[1], b[2], v); but = { type: 'corps' }; } }
    }
    if (!mort && v.mutin) {
      const proies = vus.filter((q) => !copain(q[1])), pret = t > v.tue && t > coup && !(cache && t < v.cacheDebut);
      if (pret && proies.length && (cache || proies.length === 1 || proies.length === 2 && calme > .85) && !(v.role === 'ombre' && v.actif > t)) {
        const p = proies.sort((a, b) => Math.hypot(a[2] - x, a[3] - z) - Math.hypot(b[2] - x, b[3] - z))[0], d = Math.hypot(p[2] - x, p[3] - z);
        if (d < 1.7 && voit(c, x, z, p[2], p[3], v.fermees)) { dit.push({ g: 'tue', k: p[0] }); oublie(); coup = t + (cache ? 0 : entre(8e3, 35e3)); attend = 0; if (Math.random() < .5) { const l = Object.values(c.trappes).flat().find(([a, b]) => Math.hypot(a - x, b - z) < 9); if (l && v.regles.trappes) { but = { type: 'trappe' }; route = va(c, l[0], l[1], v); } } return dit; }
        if (d < 9 && (but?.type !== 'chasse' || t > but.t)) { route = va(c, p[2], p[3], v); but = { type: 'chasse', t: t + 500 }; }
      }
      if (cache && o.r?.length && but?.type !== 'chasse' && !route?.length) { const p = au(o.r); route = va(c, p[0], p[1], v); but = { type: 'cherche' }; }
      if (!cache && t > saboteA && t > v.pretSab && !v.sab) { saboteA = t + entre(35e3, 80e3); dit.push(Math.random() < .3 && S && c.portes.some((q) => q.s === S.id) ? { g: 'sabote', quoi: 'portes', salle: S.id } : { g: 'sabote', quoi: au(['lumieres', 'radio', 'tenir', 'codes']) }); }
      if (but?.type === 'trappe' && !route?.length) { dit.push({ g: 'trappe' }); oublie(); attend = t + 1500; return dit; }
    }
    if (!mort && v.role === 'usurpateur' && !v.actif && t > v.pret && t > v.tue - 4000 && Math.random() < .004) { const q = v.joueurs.filter((j) => !j.mort && !j.parti && j.i !== v.moi); dit.push({ g: 'pouvoir', i: au(q).i }); }
    if (!mort && v.role === 'chimiste' && !v.actif && t > v.pret && (o.b || []).some((q) => !q[3] && Math.hypot(q[1] - x, q[2] - z) < 3) && Math.random() < .1) dit.push({ g: 'pouvoir' });
    if (!mort && v.role === 'ombre' && !v.actif && t > v.pret && Math.random() < .003) dit.push({ g: 'pouvoir' });
    if (!mort && v.role === 'pisteur' && t > v.pret && !v.actif && vus.length && Math.hypot(vus[0][2] - x, vus[0][3] - z) < 4) dit.push({ g: 'pouvoir', k: vus[0][0] });
    if (mort && v.role === 'ange' && t > v.pret && !v.actif && vus.length && Math.random() < .02) { const q = vus.find((a) => Math.hypot(a[2] - x, a[3] - z) < 4.5); if (q) dit.push({ g: 'pouvoir', k: q[0] }); }
    if (cache && !v.mutin && !mort) { const m = vus.find((q) => copain(q[1])); if (m && (but?.type !== 'fuite' || t > but.t)) { let bon = null, mx = 0; for (let i = 0; i < 6; i++) { const s = au(c.salles), X = entre(s.r[0] + 1, s.r[0] + s.r[2] - 1), Z = entre(s.r[1] + 1, s.r[1] + s.r[3] - 1), d = Math.hypot(X - m[2], Z - m[3]) - .4 * Math.hypot(X - x, Z - z); if (d > mx) { mx = d; bon = [X, Z]; } } if (bon) { route = va(c, ...bon, v); but = { type: 'fuite', t: t + 2500 }; } } }
    /* un sabotage : on y va, surtout si c'est grave */
    const s = v.sab, grave = s && (s.type === 'tenir' || s.type === 'codes');
    if (s && !mort && !(v.mutin && calme < .6) && !['corps', 'fuite', 'repare', 'chasse'].includes(but?.type) && (grave ? true : (v.moi + (s.type === 'radio' ? 1 : 0)) % 3 === 0)) {
      const id = s.type === 'tenir' ? (v.moi % 2 ? 'tenir1' : 'tenir2') : s.type === 'codes' ? (s.faits.length ? ['codes1', 'codes2'].find((k) => !s.faits.includes(k)) : v.moi % 2 ? 'codes1' : 'codes2') : s.type, p = c.postes.find((q) => q.id === id); but = { type: 'repare', id, s: s.type }; route = va(c, p.x, p.z, v); attend = 0;
    }
    if (but?.type === 'repare') {
      if (!s || s.type !== but.s || s.faits?.includes(but.id)) oublie();
      else if (!route?.length) { if (t > attend) { attend = t + entre(700, 1600); if (s.type === 'tenir') dit.push({ g: 'repare', poste: but.id, v: true }); else if (s.type === 'codes') { if (tenu) dit.push({ g: 'repare', poste: but.id, code: s.code }); tenu = 1; } else if (s.type === 'lumieres') { const n = s.inter.indexOf(false); if (n >= 0) dit.push({ g: 'repare', n }); } else { if (tenu) dit.push({ g: 'repare', v: s.but }); tenu = 1; } arrete(); } return dit; }
    }
    if (pas(v.vitesse * .97, mort)) return dit;
    if (['corps', 'chasse', 'fuite', 'cherche'].includes(but?.type)) but = null;
    if (t < attend) { arrete(); return dit; }
    /* les missions, vraies ou fausses */
    if (but?.type === 'tache' && !v.mutin) { const T = v.taches[but.n]; if (T && T.n === but.e) { const d = c.taches.find((q) => q.id === T.t); if (d.j === 'scan' && !but.scan) { but.scan = 1; dit.push({ g: 'scan', v: true }); attend = t + 7000; return dit; } dit.push({ g: 'tache', t: T.t }); } but = null; attend = t + entre(200, 1500); return dit; }
    but = null; const faire = v.taches.map((q, n) => ({ q, n })).filter(({ q }) => v.mutin || q.n < q.e.length);
    if (!faire.length || v.sab?.type === 'radio' && !mort && Math.random() < .5 || Math.random() < .2) { const r = au(c.salles); route = va(c, entre(r.r[0] + 1, r.r[0] + r.r[2] - 1), entre(r.r[1] + 1, r.r[1] + r.r[3] - 1), v, mort); attend = t + entre(300, 2500); but = { type: 'balade' }; return dit; }
    const dist = ({ q }) => { const e = c.taches.find((k) => k.id === q.t).e[q.e[Math.min(q.n, q.e.length - 1)]]; return Math.hypot(e[1] - x, e[2] - z) + Math.random() * 30; }, { q, n } = faire.map((a) => [dist(a), a]).sort((a, b) => a[0] - b[0])[0][1], d = c.taches.find((k) => k.id === q.t), e = d.e[q.e[Math.min(v.mutin ? Math.floor(Math.random() * q.e.length) : q.n, q.e.length - 1)]];
    route = va(c, e[1], e[2], v, mort); but = { type: 'tache', n, e: q.n }; attend = 0; if (!route) { but = null; attend = t + 800; return dit; }
    /* le temps passé sur la mission compte à partir de l'arrivée */
    route.push([e[1] + .001, e[2]]); const long = route.reduce((a, p, i) => i ? a + Math.hypot(p[0] - route[i - 1][0], p[1] - route[i - 1][1]) : Math.hypot(p[0] - x, p[1] - z), 0); attend = t + long / v.vitesse * 1000 + entre(5000, 13000);
    return dit;
  } };
  function reunion(v, t, dit, c) {
    if (!v.vivant || !v.reunion) return dit; const r = v.reunion, eux = v.joueurs.filter((j) => !j.mort && !j.parti && j.i !== v.moi && !(v.mutin && j.mutin)); if (!eux.length) return dit;
    const pire = eux.map((j) => [soupcons[j.i] || 0, j]).sort((a, b) => b[0] - a[0])[0], nom = (j) => nomCouleur(j.tenue.couleur);
    if (t > parleA && parles < 2 && r.etape !== 'resultat') { parles++; parleA = t + entre(6e3, 20e3); const m = v.mutin ? au([...DITS.mutin, ...DITS.ou]) : pire[0] >= 1 ? au(DITS.sur) : pire[0] > .3 ? au(DITS.accuse) : Math.random() < .7 ? au(DITS.ou) : au(DITS.seul); if (Math.random() < .75) dit.push({ g: 'dit', texte: m.replace('{s}', vusOu.moi || au(c.salles).n).replace('{c}', nom(v.mutin ? au(eux) : pire[1])) }); }
    if (r.etape === 'vote' && r.mien === undefined) { voteA ||= t + entre(4e3, 20e3); if (t > voteA) { voteA = t + 9e4; const pour = v.mutin ? (Math.random() < .45 ? au(eux).i : 'passe') : pire[0] > .3 ? pire[1].i : Math.random() < .3 ? au(eux).i : 'passe'; dit.push({ g: 'vote', pour }); } }
    if (r.etape === 'resultat') for (const j of eux) if (soupcons[j.i]) soupcons[j.i] *= .8;
    return dit;
  }
}
