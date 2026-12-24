/* Version d'essai : les autres joueurs sont des robots. Sur ton radeau, ils sautent quand tu sautes. */
import { applique, neuf, remet } from './radeau/moteur.js';
import { pilote, robot as joue } from './radeau/ia.js';
export const robot = () => null;
let plans = {}, partagee = null, num = -1, vu = null;   // un seul état et un seul pilote par radeau, pour tous les robots
export function cerveau(id) {
  let seq = 0, avant = '', tenue = false; const CH = ['bonnet', 'paille', 'casquette', 'couronne', 'canard', 'masque', 'helice', 'pirate'], NU = ['vert', 'rose', 'violet', 'bleu', 'or', 'blanc'], h = [...id].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7) >>> 0;
  return { pense(v, o) {
    if (!tenue) { tenue = true; return [{ t: 'tenue', chapeau: CH[h % CH.length], nuage: NU[h % NU.length] }]; }
    if (!v.parti || !o || v.attente) return [];
    if (num !== o.num || !partagee || partagee.carte !== v.carte) { num = o.num; plans = {}; partagee = neuf({ carte: v.carte, niveau: v.niveau, joueurs: v.joueurs, radeaux: v.nb }); }
    if (vu !== o.c.n) { vu = o.c.n; remet(partagee, o.c); }
    const m = partagee, j = m.joueurs.find((x) => x.id === id), R = m.radeaux[j.r], P = plans[j.r] ||= { memo: {} }; if (P.n !== m.n) { P.n = m.n; P.plan = pilote(m, R, P.memo); }
    if (seq > j.seq + 12 || seq < j.seq) seq = j.seq; const [g, p, s] = joue(m, j, P.plan, m.joueurs.filter((x) => x.id === 'toi' && x.r === j.r && x.la)), cle = `${g}${p}`; if (cle === avant && !s && m.n % 60) return []; avant = cle;
    return [{ vif: { num: o.num, n: m.n + 6, i: [[seq = Math.max(seq, j.seq) + 1, m.n + 1, g, p, s]] } }];
  } };
}
