/* Tower defense, côté serveur : l'hôte choisit le mode, puis le moteur (public/js/jeux/rempart/moteur.js) tourne ici, dix pas par seconde, et fait foi.
   Les navigateurs font tourner le même moteur : le serveur ne leur envoie que les ordres des joueurs et le pas atteint. Un navigateur qui s'écarte redemande tout. */
import { MODES, NIVEAUX } from '../../public/js/jeux/rempart/donnees.js';
import { empreinte, neuf, pas } from '../../public/js/jeux/rempart/moteur.js';

const GARDE = 100, COURTE = 1800;   // la partie est enregistrée tous les 100 pas ; moins de trois minutes ne rapporte rien
const jourDe = (t) => Math.floor((t + 3600e3) / 864e5);
const ORDRES = 'zelgmxbuvpcrknwdh';

export default {
  direct: true,
  debut: () => ({ choix: { mode: 'marathon', niveau: 'moyen' }, m: null, file: [], ordres: [], s: 0, recaler: {}, reste: 0, dernier: 0 }),
  geste(p, id, g, c) {
    if (g.t === 'recale') { if (p.m) p.recaler[id] = 1; return; }
    if (p.m) return 'La partie a déjà commencé.';
    if (c.hote !== id) return 'Seul l’hôte choisit.';
    if (g.t === 'choix') { if (Object.hasOwn(MODES, g.mode)) p.choix.mode = g.mode; if (Object.hasOwn(NIVEAUX, g.niveau)) p.choix.niveau = g.niveau; return; }
    if (g.t === 'lancer') {
      const jour = jourDe(c.maintenant);
      p.m = neuf({ mode: p.choix.mode, niveau: p.choix.niveau, jour, graine: p.choix.mode === 'jour' ? jour * 7919 : Math.floor(Math.random() * 2 ** 31), joueurs: c.joueurs.map((j) => ({ id: j.id, nom: j.nom, ia: c.essai && j.id !== 'toi' })) });
      p.dernier = c.maintenant; for (const j of c.joueurs) p.recaler[j.id] = 1; this.presence(p, c);
    }
  },
  minuteur() {},
  /* un absent est remplacé par un robot, le temps qu'il revienne */
  presence(p, c) { if (p.m) for (const j of p.m.joueurs) if (!j.robot) { const la = c.presents.includes(j.id); if (la === !!j.ia) p.file.push([j.i, ['a', la ? 0 : 1]]); } },
  recoit(p, id, m) {
    const j = p.m?.joueurs.find((x) => x.id === id); if (!j || !Array.isArray(m?.o) || p.file.length > 400) return;
    for (const o of m.o.slice(0, 12)) if (Array.isArray(o) && o.length <= 5 && typeof o[0] === 'string' && o[0].length === 1 && ORDRES.includes(o[0]) && o.every((x) => typeof x === 'string' ? x.length <= 12 : Number.isFinite(x))) p.file.push([j.i, o]);
  },
  tic(p, c) {
    if (!p.m || p.resultats) return false;
    p.reste = Math.min(5, p.reste + Math.max(0, c.maintenant - p.dernier) / 100); p.dernier = c.maintenant; let k = Math.floor(p.reste); p.reste -= k; const avant = Math.floor(p.m.n / GARDE);
    for (k *= p.m.vitesse || 1; k > 0 && !p.m.fin; k--) {
      const l = p.file; if (l.length) { p.file = []; p.ordres.push({ s: ++p.s, n: p.m.n, l }); if (p.ordres.length > 40) p.ordres.splice(0, p.ordres.length - 40); }
      pas(p.m, l); if (p.m.n % 50 === 0) p.h = [p.m.n, empreinte(p.m)];
    }
    if (p.m.fin) { p.resultats = this.compte(p.m); return true; }
    return Math.floor(p.m.n / GARDE) !== avant;
  },
  compte: (m) => m.n < COURTE ? [] : m.joueurs.filter((j) => !j.robot).map((j) => ({ joueur: j.id, gagne: m.fin.gagnants.includes(j.i), records: { ...(m.mode === 'rempart' ? { vagues: m.vague } : m.mode === 'marathon' && m.niv !== 'facile' ? { marathon: m.vague } : {}), ...(j.envoyes ? { envoyes: j.envoyes } : {}) } })),
  instant: (p) => p.m ? { n: p.m.n, o: p.ordres.slice(-20), h: p.h } : null,
  vue(p, id, c) {
    const tout = p.m && (c.complet || p.recaler[id] || p.resultats); if (tout) delete p.recaler[id];
    return { hote: c.hote === id, choix: p.choix, jour: jourDe(c.maintenant), seuls: c.joueurs.length, parti: !!p.m, court: p.resultats && !p.resultats.length, ...(tout ? { m: p.m, s: p.s } : {}) };
  },
};
