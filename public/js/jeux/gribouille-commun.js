/* Gribouille : ce que le serveur et la page partagent. */
export const TEMPS = { vif: { ecrire: 30, dessiner: 60, decrire: 30 }, normal: { ecrire: 45, dessiner: 90, decrire: 45 }, tranquille: { ecrire: 60, dessiner: 120, decrire: 60 } };   // secondes
export const FEUILLE = { l: 800, h: 520 };
export const LONGUEUR = 100, POIDS = 40_000;   // caractères d'une phrase, d'un dessin
export const PAPIER = '#ffffff';
export const genre = (etape) => etape === 0 ? 'ecrire' : etape % 2 ? 'dessiner' : 'decrire';
export const propre = (texte) => String(texte ?? '').replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim().slice(0, LONGUEUR);

/* Un dessin est une suite de gestes. t : trait { c couleur, l largeur, p points, d: 1 si les angles restent vifs } ; f : pot de peinture { c, x, y }.
   Les points sont rangés en texte, deux lettres par nombre : un dessin pèse deux fois moins lourd. */
const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', RANG = Object.fromEntries([...L].map((c, i) => [c, i])), DECALE = 400;
export const serre = (points) => points.map((v) => { const n = Math.min(4095, Math.max(0, Math.round(v) + DECALE)); return L[n >> 6] + L[n & 63]; }).join('');
export function ouvre(p) { const r = []; for (let i = 0; i < p.length; i += 2) r.push((RANG[p[i]] << 6) + RANG[p[i + 1]] - DECALE); return r; }
export function dessinPropre(traits) {
  if (!Array.isArray(traits)) return null;
  const dans = (v, mini, maxi) => Number.isInteger(v) && v >= mini && v <= maxi, sortie = [];
  for (const g of traits) {
    if (!g || !/^#[0-9a-f]{6}$/.test(g.c)) return null;
    if (g.o === 'f') { if (!dans(g.x, 0, FEUILLE.l - 1) || !dans(g.y, 0, FEUILLE.h - 1)) return null; sortie.push({ o: 'f', c: g.c, x: g.x, y: g.y }); }
    else { if (g.o !== 't' || !dans(g.l, 1, 80) || typeof g.p !== 'string' || !g.p || g.p.length % 4 || !/^[\w-]+$/.test(g.p)) return null; sortie.push({ o: 't', c: g.c, l: g.l, p: g.p, ...(g.d ? { d: 1 } : {}) }); }
  }
  return JSON.stringify(sortie).length <= POIDS ? sortie : null;
}

/* « Le chat qui conduit » et « un chat conduit ! » disent la même chose : on compare les mots qui comptent */
const PETITS = new Set('a au aux avec c ce ces cet cette d dans de des du en est et fait il elle l la le les leur ma mes mon n ne on ou par pas pour qu que qui s sa se ses son sur ta tes ton un une y'.split(' '));
const mots = (t) => new Set(t.toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/\p{M}/gu, '').split(/[^a-z0-9]+/).filter((m) => m && !PETITS.has(m)).map((m) => m.length > 3 ? m.replace(/[sx]$/, '') : m));
export function memeIdee(a, b) {
  const x = mots(a), y = mots(b); if (!x.size || !y.size) return propre(a).toLowerCase() === propre(b).toLowerCase();
  let communs = 0; for (const m of x) if (y.has(m)) communs++;
  return communs / (x.size + y.size - communs) >= .6;
}

export const PHRASES = [
  'Un kebab qui passe son permis de conduire', 'Un ingénieur coincé dans une chaise en kit', 'Un chat qui fait une réunion en visio', 'Une licorne au contrôle technique', 'Un pigeon qui vend des croissants',
  'Un fantôme qui a peur du noir', 'Une grand-mère championne de skate', 'Un robot amoureux d’un grille-pain', 'Un dinosaure en retard à l’école', 'Une pizza qui livre un livreur',
  'Un vampire chez le dentiste', 'Un poisson rouge qui fait du parachute', 'Un escargot flashé par un radar', 'Un pirate qui cherche ses lunettes', 'Une vache sur un trampoline',
  'Un ninja qui rate sa sortie', 'Un cactus qui veut un câlin', 'Un astronaute qui fait la vaisselle', 'Une patate en costume de mariage', 'Un pingouin qui répare un frigo',
  'Un dragon allergique au feu', 'Le prof de maths qui danse sur la table', 'Un canard dans une machine à laver', 'Un ours qui fait la queue à la boulangerie', 'Une banane qui glisse sur un humain',
  'Un magicien qui perd son lapin', 'Un zombie qui fait un régime', 'Une baguette de pain qui fait de la musculation', 'Un crocodile chez le coiffeur', 'Un père Noël bloqué à la douane',
  'Une souris qui commande une armée de chats', 'Un extraterrestre qui demande son chemin', 'Un mammouth dans un ascenseur', 'Un câble d’ordinateur qui étrangle son maître', 'Un requin dans une piscine gonflable',
  'Une tortue qui double une voiture de sport', 'Un chevalier qui fait ses courses', 'Une sirène qui apprend à marcher', 'Un hamster qui alimente toute la ville', 'Un nuage qui pleure des spaghettis',
];
