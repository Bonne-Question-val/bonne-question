/* « Prout qui peut », côté serveur : l'hôte choisit le parcours, puis le moteur (public/js/jeux/radeau/moteur.js) tourne ici, soixante pas par seconde calculés par paquets, et fait foi.
   Chaque navigateur joue un peu en avance avec le même moteur ; il date ses gestes en numéro de pas, et se recale sur les clichés envoyés dix fois par seconde. */
import { MODES, NIVEAUX, ORDRE } from '../../public/js/jeux/radeau/cartes.js';
import { CHAPEAUX, NUAGES } from '../../public/js/jeux/radeau/tenues.js';
import { DEPART, applique, cliche, neuf, partage, pas } from '../../public/js/jeux/radeau/moteur.js';

const ATTENTE = 45 * 60, PAUSE = 7000, FIN = 2600, GARDE = 600;   // course : les derniers ont 45 s après l'arrivée du premier
const secondes = (n) => Math.floor((n - DEPART) / 60);

export default {
  direct: true,
  debut: (c) => ({ choix: { mode: c.joueurs.length > 4 ? 'course' : 'ensemble', carte: 'bain', niveau: 'normal', nb: 2 }, equipes: {}, tenues: {}, m: null, num: 0, file: [], bilan: [], gestes: {}, marges: {}, reste: 0, dernier: 0, fin: 0, garde: 0 }),
  geste(p, id, g, c) {
    if (g.t === 'tenue') { if (!Object.hasOwn(CHAPEAUX, g.chapeau) || !Object.hasOwn(NUAGES, g.nuage)) return; p.tenues[id] = { chapeau: g.chapeau, nuage: g.nuage }; return; }
    if (g.t === 'abandon') { if (!p.m || p.resultats) return; if (c.hote !== id) return 'Seul l’hôte peut arrêter la partie.'; p.arret = 1; p.resultats = []; return; }
    if (p.m) return 'La partie a déjà commencé.';
    if (g.t === 'equipe') { if (p.choix.mode === 'course' && Number.isInteger(g.r) && g.r >= 0 && g.r < p.choix.nb) { if (c.joueurs.filter((j) => j.id !== id && equipe(p, c, j.id) === g.r).length >= 4) return 'Ce radeau est plein.'; fige(p, c); p.equipes[id] = g.r; } return; }
    if (c.hote !== id) return 'Seul l’hôte choisit.';
    if (g.t === 'choix') {
      const n = c.joueurs.length; if (g.carte === 'tournee' || ORDRE.includes(g.carte)) p.choix.carte = g.carte; if (Object.hasOwn(NIVEAUX, g.niveau)) p.choix.niveau = g.niveau;
      if (Object.hasOwn(MODES, g.mode)) { if (g.mode === 'ensemble' && n > 4) return 'Un radeau porte 4 joueurs au plus. À plus de 4, c’est la course.'; if (g.mode === 'course' && n < 2) return 'Il faut être au moins 2 pour faire la course.'; p.choix.mode = g.mode; }
      if ([2, 3, 4].includes(g.nb) && g.nb <= n) { p.choix.nb = g.nb; p.equipes = {}; } return;
    }
    if (g.t === 'lancer') {
      if (p.choix.mode === 'course') { const l = c.joueurs.map((j) => equipe(p, c, j.id)); for (let r = 0; r < p.choix.nb; r++) if (!l.includes(r)) return `Il n’y a personne sur le radeau ${r + 1}.`; }
      fige(p, c); p.file = p.choix.carte === 'tournee' ? [...ORDRE] : [p.choix.carte]; this.suivante(p, c);
    }
  },
  suivante(p, c) {
    const course = p.choix.mode === 'course'; p.fin = 0; p.gestes = {}; p.marges = {}; p.num++;
    p.m = neuf({ carte: p.file.shift(), niveau: p.choix.niveau, radeaux: course ? p.choix.nb : 1, joueurs: c.joueurs.map((j) => ({ id: j.id, nom: j.nom, r: course ? p.equipes[j.id] : 0 })) }); p.dernier = c.maintenant; p.reste = 0; this.presence(p, c);
  },
  minuteur() {},
  presence(p, c) { if (!p.m) return; for (const j of p.m.joueurs) { const la = c.presents.includes(j.id) ? 1 : 0; if (la !== j.la) { j.la = la; partage(p.m, j.r); } } },
  recoit(p, id, m) {
    if (!p.m || m?.num !== p.num || !Number.isFinite(m.n)) return; const j = p.m.joueurs.find((x) => x.id === id); if (!j) return;
    p.marges[id] = Math.min(p.marges[id] ?? 999, Math.round(m.n - p.m.n)); if (!Array.isArray(m.i)) return; const l = p.gestes[id] ||= [];
    for (const q of m.i.slice(0, 30)) { if (!Array.isArray(q) || !Number.isInteger(q[0]) || !Number.isFinite(q[1]) || q[0] <= (l.at(-1)?.[0] ?? j.seq) || l.length > 60) continue; l.push([q[0], q[1], Math.sign(q[2]) || 0, q[3] ? 1 : 0, q[4] ? 1 : 0]); }
  },
  tic(p, c) {
    if (!p.m || p.resultats) return false; const { m } = p;
    p.reste = Math.min(40, p.reste + Math.max(0, c.maintenant - p.dernier) * .06); p.dernier = c.maintenant; let k = Math.floor(p.reste); p.reste -= k;
    for (; k > 0; k--) { for (const j of m.joueurs) { const l = p.gestes[j.id]; while (l?.length && l[0][1] <= m.n + 1) applique(j, l.shift()); } pas(m); }
    const finis = m.radeaux.filter((R) => R.fini), premier = Math.min(...finis.map((R) => R.fini));
    if (!p.fin && finis.length && (finis.length === m.radeaux.length || m.n - premier > ATTENTE)) { p.fin = c.maintenant; p.bilan.push(this.compte(p)); return true; }
    if (p.fin && c.maintenant - p.fin > (p.file.length ? PAUSE : FIN)) { if (p.file.length) this.suivante(p, c); else p.resultats = this.resultats(p); return true; }
    if (m.n - p.garde > GARDE || m.n < p.garde) { p.garde = m.n; return true; } return false;
  },
  /* le bilan d'un parcours : les radeaux du premier au dernier */
  compte(p) {
    const { m } = p, l = m.radeaux.map((R) => ({ r: R.i, temps: R.fini ? secondes(R.fini) : 0, pas: R.fini, s: R.s, naufrages: R.naufrages })).sort((a, b) => (a.pas || 1e9) - (b.pas || 1e9) || b.s - a.s);
    return { carte: m.carte, radeaux: l.map((x, i) => ({ ...x, points: x.pas ? m.radeaux.length - i : 0 })), joueurs: m.joueurs.map((j) => ({ id: j.id, nom: j.nom, r: j.r, pets: j.pets, litres: Math.round(j.litres * 12), accidents: j.accidents, rates: j.rates })) };
  },
  resultats(p) {
    const course = p.choix.mode === 'course', total = {}; for (const b of p.bilan) for (const x of b.radeaux) total[x.r] = (total[x.r] || 0) + x.points; const haut = Math.max(...Object.values(total)), dernier = p.bilan.at(-1).radeaux[0].r;
    const vainqueur = Object.keys(total).filter((r) => total[r] === haut).map(Number); p.vainqueur = !course ? null : vainqueur.includes(dernier) ? dernier : vainqueur[0];   // à égalité, le dernier parcours départage
    return p.m.joueurs.map((j) => { const records = {}; if (!course && p.choix.niveau !== 'tranquille') for (const b of p.bilan) if (b.radeaux[0].temps) records[b.carte] = b.radeaux[0].temps; return { joueur: j.id, gagne: course ? j.r === p.vainqueur : true, records }; });
  },
  instant(p, id) { if (!p.m) return null; const q = p.marges[id]; delete p.marges[id]; return { num: p.num, c: cliche(p.m), q: q ?? null }; },
  vue(p, id, c) {
    const { m } = p; return { hote: c.hote === id, choix: p.choix, seuls: c.joueurs.length, noms: Object.fromEntries(c.joueurs.map((j) => [j.id, j.nom])), fini: !!p.resultats, equipes: Object.fromEntries(c.joueurs.map((j) => [j.id, equipe(p, c, j.id)])), tenues: p.tenues, parti: !!m, num: p.num, reste: p.file.length, attente: !!p.fin, bilan: p.bilan, vainqueur: p.vainqueur ?? null, arret: !!p.arret,
      ...(m ? { carte: m.carte, niveau: m.niveau, nb: m.radeaux.length, joueurs: m.joueurs.map(({ id, nom, r }) => ({ id, nom, r })), c: cliche(m) } : {}) };
  },
};
/* le radeau de chacun : celui qu'il a choisi, sinon à tour de rôle */
const equipe = (p, c, id) => p.choix.mode !== 'course' ? 0 : p.equipes[id] ?? c.joueurs.findIndex((j) => j.id === id) % p.choix.nb;
function fige(p, c) { for (const j of c.joueurs) p.equipes[j.id] = equipe(p, c, j.id); }
