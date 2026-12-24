/* Version d'essai, sans serveur : joueurs, scores et parties inventés, rien n'est enregistré. N'est pas mise en ligne. */
import { JEUX, jeu as jeuDe, tenuePermise } from './catalogue.js';
import REGLES from './regles/index.js';
export const essai = true;
const VOCAL = { adresse: '', nom: 'Gaming', la: 3 };
const NOMS = { nox: 'Nox', mika: 'Mika', sora: 'Sora', zed: 'Zed', lune: 'Lune', kiwi: 'Kiwi', tofu: 'Tofu', momo: 'Momo', pixel: 'Pixel' };
let moi = { id: 'toi', nom: 'Toi', avatar: '', points: 1400, tenue: 'armure', membre: true }, connecte = true, partie = null, lien = null;
const POINTS = { zed: 260, nox: 215, toi: 175, sora: 120, mika: 85, lune: 35 }, nomDe = (id) => NOMS[id] || moi.nom;
const salles = [{ code: 'NX47', jeu: 'quiz', hote: 'Nox', joueurs: 3, maximum: 8 }, { code: 'SR29', jeu: 'mutinerie', hote: 'Sora', joueurs: 4, maximum: 10 }, { code: 'MK83', jeu: 'mutinerie', hote: 'Mika', joueurs: 5, maximum: 8 }];
const REC = { mutinerie: { eliminations: ['Toi', 4], votes: ['Nox', 6] }, quiz: { bonnes: ['Nox', 18] }, cable: { temps: ['Mika', 72] }, rempart: { vagues: ['Zed', 14] }, radeau: { bain: ['Kiwi', 94], riviere: ['Zed', 121] } };
const part = { quiz: .4, mutinerie: .3, gribouille: .15, cable: .1, rempart: .05 };
const lignes = (id) => Object.entries(POINTS).map(([k, p], i) => { const n = id ? Math.round(p * (part[id] || 0) * (1 + ((i * 7 + id.length) % 5) / 5) / 5) * 5 : p; return { id: k, nom: nomDe(k), avatar: '', points: n, victoires: Math.round(n / 40), parties: Math.round(n / 17) }; }).filter((x) => x.points).sort((a, b) => b.points - a.points);
const SCORES = {};   // les parties jouées dans l'essai
const ROUTES = {
  'GET moi': () => ({ joueur: connecte ? moi : null, vocal: VOCAL }),
  'GET accueil': () => ({ presence: { enLigne: 4, vocal: 3 }, vocal: VOCAL, salles: connecte ? salles : [] }),
  'GET borne': (q) => ({ salles: salles.filter((s) => s.jeu === q.get('jeu')), records: (JEUX.find((j) => j.id === q.get('jeu')).records).map((d) => { const r = REC[q.get('jeu')]?.[d.cle]; return { cle: d.cle, nom: r?.[0], valeur: r?.[1] }; }) }),
  'GET ancien': (q) => ({ lignes: (q.get('jeu') === 'gelee' ? [['Nox', 48210], ['Mika', 31544], ['Zed', 22870], ['Sora', 9120]].map(([nom, score]) => ({ nom, score })) : [{ nom: 'Mika', score: 5310 }]).concat(SCORES[q.get('jeu')] ? [{ id: 'toi', nom: 'Toi', score: SCORES[q.get('jeu')] }] : []).sort((a, b) => b.score - a.score) }),
  'POST score': (q, o) => { SCORES[o.jeu] = Math.max(SCORES[o.jeu] || 0, o.score); return {}; },
  'GET classement': (q) => { const l = lignes(q.get('jeu')), rang = l.findIndex((x) => x.id === 'toi'), n = new Date(); return { mois: `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}`, lignes: l, moi: rang < 0 ? null : { rang: rang + 1, points: l[rang].points }, premiers: Object.keys(part).map((j) => ({ jeu: j, nom: lignes(j)[0].nom, points: lignes(j)[0].points })) }; },
  'GET profil': (q) => { const id = q.get('id') || 'toi', toi = id === 'toi', l = lignes(''), rang = l.findIndex((x) => x.id === id); if (rang < 0) throw new Error('Joueur introuvable.');
    return { id, nom: nomDe(id), avatar: '', points: toi ? moi.points : POINTS[id] * 5, tenue: toi ? moi.tenue : 'armure', place: { rang: rang + 1, points: l[rang].points }, lien: toi ? lien : undefined, badges: ['premiere', 'tous', 'mutin', 'picasso', 'question'].slice(0, toi ? 5 : 1 + rang), avancement: { tous: 5, soirees: 4, question: 2 }, records: toi ? [{ jeu: 'mutinerie', cle: 'eliminations', valeur: 4 }, { jeu: 'quiz', cle: 'bonnes', valeur: 15 }, { jeu: 'cable', cle: 'temps', valeur: 81 }, { jeu: 'rempart', cle: 'vagues', valeur: 9 }] : [], jeux: Object.keys(part).map((j, i) => ({ jeu: j, victoires: 6 - i, parties: 14 - i })) }; },
  'PUT tenue': (q, o) => { if (!tenuePermise(o.tenue, moi.points)) throw new Error('Tenue pas encore débloquée.'); moi.tenue = o.tenue; return {}; },
  'POST lien': (q, o) => { if (o.pseudo.toLowerCase() !== 'toi') throw new Error('Désolé, c’est pas le bon navigateur. Allez, va te faire foutre.'); lien = { pseudo: 'Toi', score: 30226 }; return { lien }; },
  'POST salles': (q, o) => { partie = { ...o, code: 'BQ42', hote: 'toi', la: [] }; return { code: partie.code }; },
  'GET salle': (q) => { const s = salles.find((x) => x.code === q.get('code')) || (partie?.code === q.get('code') && partie); if (!s) throw new Error('Aucune partie avec ce code. Dans l’essai, tape NX47.'); return s; },
  'POST deconnexion': () => { connecte = false; return {}; },
  'DELETE compte': () => { connecte = false; moi = { ...moi, points: 0, tenue: 'armure' }; return {}; },
};
export async function appel(methode, route, corps) {
  const [nom, q] = route.split('?'); await new Promise((r) => setTimeout(r, 60));
  return structuredClone(ROUTES[`${methode} ${nom}`](new URLSearchParams(q), corps));
}
export const connexion = () => { connecte = true; dispatchEvent(new Event('connecte')); };
export function salon(code, recoit) {
  const s = salles.find((x) => x.code === code), p = s ? { ...s, publique: true, hote: Object.keys(NOMS).find((k) => NOMS[k] === s.hote), la: Object.keys(NOMS).sort((a) => NOMS[a] === s.hote ? -1 : 1).slice(0, s.joueurs) } : partie, messages = [], prets = new Set(p.la), minutes = [];
  const la = [...p.la.filter((x) => x !== 'toi'), 'toi'];
  /* la partie : mêmes règles que sur le serveur, les autres joueurs sont des robots */
  const regles = REGLES[p.jeu]; let etat = 'attente', reglage = jeuDe(p.jeu).reglage?.defaut, jeu = null, robot = null, minuteur = 0, prevus = {}, battement = 0;
  const contexte = () => ({ joueurs: la.map((id) => ({ id, nom: nomDe(id), avatar: '' })), presents: [...la], hote: p.hote, reglage, essai: true, maintenant: Date.now() });
  /* jeu direct : dix fois par seconde, le temps avance, chaque robot réfléchit, et l'on montre ce qui bouge */
  let cerveaux = null, version = 0, vues = {};
  function bat() {
    if (etat !== 'partie') return; const c = contexte(); if (regles.tic(jeu, c)) avance(); if (etat !== 'partie') return;
    for (const id in cerveaux || {}) { if (vues[id]?.n !== version) vues[id] = { n: version, v: structuredClone(regles.vue(jeu, id, c)) }; for (const m of cerveaux[id].pense(vues[id].v, regles.instant(jeu, id, c), c.maintenant)) { if (m.vif) regles.recoit(jeu, id, m.vif, c); else { regles.geste(jeu, id, m, c); avance(); } if (etat !== 'partie') return; } }
    recoit({ t: 'vif', h: c.maintenant, v: structuredClone(regles.instant(jeu, 'toi', c)) });
  }
  function avance(complet) {
    version++;
    if (jeu.resultats && etat === 'partie') { etat = 'fini'; envoie(); }
    clearTimeout(minuteur); if (etat === 'partie' && jeu.echeance) { minuteur = setTimeout(() => { jeu.echeance = 0; regles.minuteur(jeu, contexte()); avance(); }, Math.max(0, jeu.echeance - Date.now())); minutes.push(minuteur); }
    recoit(structuredClone({ t: 'partie', fini: etat === 'fini', v: regles.vue(jeu, 'toi', { ...contexte(), complet: !!complet }), maintenant: Date.now(), badges: [] }));
    if (etat === 'partie' && robot) for (const id of la.filter((x) => x !== 'toi')) { const g = robot(structuredClone(regles.vue(jeu, id, { ...contexte(), complet: true })), id); clearTimeout(prevus[id]); if (g) minutes.push(prevus[id] = setTimeout(() => { if (etat === 'partie') { regles.geste(jeu, id, g.geste, contexte()); avance(); } }, g.dans)); }
  }
  async function lance() {
    if (!regles) return recoit({ t: 'erreur', texte: 'Ce jeu n’est pas encore construit. Le salon, lui, marche déjà.' });
    try { const r = await import(`./jeux/${p.jeu}.essai.js`); robot = r.robot; cerveaux = r.cerveau && Object.fromEntries(la.filter((x) => x !== 'toi').map((x) => [x, r.cerveau(x)])); } catch (x) { console.error(x); /* pas de robots pour ce jeu */ }
    etat = 'partie'; jeu = regles.debut(contexte()); envoie(); avance(true); if (regles.direct) { clearInterval(battement); minutes.push(battement = setInterval(bat, 100)); }
  }
  const envoie = () => recoit({ t: 'etat', code, jeu: p.jeu, publique: p.publique, maximum: p.maximum, etat, moi: 'toi', hote: p.hote, reglage, messages: [...messages], joueurs: la.map((id) => ({ id, nom: nomDe(id), avatar: '', pret: prets.has(id) })) });
  const plusTard = (ms, f) => minutes.push(setTimeout(() => { f(); envoie(); }, ms)), dit = (id, texte) => messages.push({ nom: nomDe(id), texte });
  plusTard(30, () => {});
  const vite = regles?.direct ? .15 : 1, invites = regles?.direct ? Object.keys(NOMS) : ['nox', 'mika', 'sora'];
  if (!s) invites.slice(0, p.maximum - 1).forEach((id, i) => { plusTard((1500 + i * 1500) * vite, () => la.push(id)); plusTard((3200 + i * 1700) * vite, () => prets.add(id)); });
  plusTard(4200, () => dit(la.includes('nox') ? 'nox' : la[0], 'je vous préviens, je ne perds jamais'));
  plusTard(6200, () => dit(la.includes('mika') ? 'mika' : la[0], 'on sait'));
  return { quitte: () => minutes.forEach(clearTimeout), envoie: (m) => {
    if (m.t === 'pret') m.v ? prets.add('toi') : prets.delete('toi');
    if (m.t === 'message') dit('toi', m.texte);
    if (m.t === 'reglage') reglage = m.v;
    if (m.t === 'lancer') return lance(), true;
    if (m.t === 'vif') { if (etat === 'partie') regles.recoit(jeu, 'toi', structuredClone(m.m), contexte()); return true; }
    if (m.t === 'geste') { if (etat === 'partie') { const non = regles.geste(jeu, 'toi', structuredClone(m.m), contexte()); if (non) recoit({ t: 'erreur', texte: non }); else avance(); } return true; }
    if (m.t === 'rejouer') etat = 'attente';
    envoie(); return true;
  } };
}
