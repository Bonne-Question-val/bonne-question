/* Mutinerie : ce que le serveur, la page et les robots ont en commun. Les réglages, les pouvoirs, la grille des maps, la vue et les chemins. */
import CARTES from './cartes.js';

export const VITESSE = 6.2, PORTEE = { courte: 1.5, moyenne: 2.1, longue: 2.9 }, VISION = 7.5, PORTEE_VOIX = 10, PRES = 2.3;
export const MAPS = ['lycee', 'centrale', 'vaisseau'];
export const ACCUEIL = { lycee: 'accueilLycee', centrale: 'accueilCentrale', vaisseau: 'accueilVaisseau' };
export const TRAPPE = 1.6;

/* Les pouvoirs. camp : équipage ou mutins. L'ange n'arrive qu'à un membre d'équipage éliminé. */
export const ROLES = {
  mecano: { nom: 'Mécano', camp: 'equipage', aide: 'Tu peux passer par les trappes, 15 secondes à la fois.', bouton: 'Trappe' },
  infirmier: { nom: 'Infirmier', camp: 'equipage', aide: 'Tu peux voir de partout qui tient encore debout.', bouton: 'Constantes', duree: 10, attente: 20 },
  pisteur: { nom: 'Pisteur', camp: 'equipage', aide: 'Pose une balise sur un joueur : ton plan le montre pendant 25 secondes.', bouton: 'Baliser', duree: 25, attente: 20 },
  vigie: { nom: 'Vigie', camp: 'equipage', aide: 'Si on t’élimine, une alarme montre à tout le monde où c’est arrivé.' },
  enqueteur: { nom: 'Enquêteur', camp: 'equipage', aide: 'Quand tu signales une épave, tu reçois un indice sur le coupable.' },
  ange: { nom: 'Ange gardien', camp: 'equipage', aide: 'Éliminé, tu peux protéger quelqu’un pendant 10 secondes.', bouton: 'Protéger', duree: 10, attente: 35 },
  usurpateur: { nom: 'Usurpateur', camp: 'mutins', aide: 'Deviens la copie exacte d’un autre joueur pendant 20 secondes : couleur, tenue et pseudo.', bouton: 'Copier', duree: 20, attente: 20 },
  ombre: { nom: 'Ombre', camp: 'mutins', aide: 'Deviens invisible pendant 8 secondes.', bouton: 'Disparaître', duree: 8, attente: 25 },
  chimiste: { nom: 'Chimiste', camp: 'mutins', aide: 'Près d’une épave, verse ton acide : elle disparaît en 3 secondes.', bouton: 'Dissoudre', duree: 3, attente: 20 },
};
/* Les règles de la partie : [clé, titre, choix possibles, valeur de départ, unité] */
export const REGLAGES = [
  { titre: 'Partie', lignes: [
    ['mode', 'Mode de jeu', [['classique', 'Classique'], ['cache', 'Cache-cache']], 'classique'],
    ['voix', 'Vocal', [['discord', 'Discord'], ['proche', 'Du jeu, selon la distance'], ['partout', 'Du jeu, partout']], 'discord'],
    ['mutins', 'Nombre de mutins', [[1, '1'], [2, '2'], [3, '3']], 1],
    ['vitesse', 'Vitesse des robots', [[.75, '0,75'], [1, '1'], [1.25, '1,25'], [1.5, '1,5']], 1],
    ['visionE', 'Vision de l’équipage', [[.5, '0,5'], [.75, '0,75'], [1, '1'], [1.25, '1,25'], [1.5, '1,5'], [2, '2']], 1],
    ['visionM', 'Vision des mutins', [[.5, '0,5'], [.75, '0,75'], [1, '1'], [1.25, '1,25'], [1.5, '1,5'], [2, '2']], 1.5]] },
  { titre: 'Mutins', lignes: [
    ['attente', 'Attente entre deux éliminations', [[10, '10 s'], [15, '15 s'], [20, '20 s'], [25, '25 s'], [30, '30 s'], [40, '40 s'], [60, '60 s']], 25],
    ['portee', 'Distance pour éliminer', [['courte', 'Courte'], ['moyenne', 'Moyenne'], ['longue', 'Longue']], 'moyenne'],
    ['portes', 'Portes fermées pendant', [[5, '5 s'], [10, '10 s'], [15, '15 s'], [20, '20 s'], [30, '30 s']], 10],
    ['trappes', 'Trappes', [[true, 'Oui'], [false, 'Non']], true]] },
  { titre: 'Réunions', lignes: [
    ['urgences', 'Réunions d’urgence par joueur', [[0, '0'], [1, '1'], [2, '2'], [3, '3'], [5, '5']], 1],
    ['repos', 'Attente avant le bouton', [[0, '0 s'], [15, '15 s'], [20, '20 s'], [30, '30 s'], [45, '45 s']], 15],
    ['debat', 'Discussion', [[0, '0 s'], [15, '15 s'], [30, '30 s'], [45, '45 s'], [60, '60 s'], [90, '90 s']], 15],
    ['vote', 'Vote', [[15, '15 s'], [30, '30 s'], [45, '45 s'], [60, '60 s'], [90, '90 s'], [120, '120 s'], [180, '180 s']], 60],
    ['anonyme', 'Votes anonymes', [[false, 'Non'], [true, 'Oui']], false],
    ['confirme', 'Dire si l’expulsé était un mutin', [[true, 'Oui'], [false, 'Non']], true]] },
  { titre: 'Missions', lignes: [
    ['communes', 'Missions communes', [[0, '0'], [1, '1'], [2, '2']], 1],
    ['longues', 'Missions longues', [[0, '0'], [1, '1'], [2, '2'], [3, '3']], 1],
    ['courtes', 'Missions courtes', [[0, '0'], [1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5']], 3],
    ['visibles', 'Missions visibles par les autres', [[true, 'Oui'], [false, 'Non']], true],
    ['barre', 'Barre des missions', [['toujours', 'Toujours'], ['reunions', 'Aux réunions'], ['jamais', 'Jamais']], 'toujours']] },
];
export const CHANCES = [0, 25, 50, 75, 100];
export const REGLES = { ...Object.fromEntries(REGLAGES.flatMap((g) => g.lignes.map(([k, , , d]) => [k, d]))), roles: { mecano: 100, infirmier: 100, pisteur: 50, vigie: 50, enqueteur: 50, ange: 100, usurpateur: 50, ombre: 50, chimiste: 50 } };
export const regleValable = (k, v) => REGLAGES.some((g) => g.lignes.some(([x, , choix]) => x === k && choix.some(([y]) => y === v)));
export const maxMutins = (n) => n >= 9 ? 3 : n >= 7 ? 2 : 1;

/* ---- la grille. Une case fait 25 cm. libre : le centre d'un robot peut s'y trouver ; opaque : on ne voit pas à travers */
const bits = (t, n) => { const s = atob(t), o = new Uint8Array(n); for (let i = 0; i < n; i++) o[i] = s.charCodeAt(i >> 3) >> (i & 7) & 1; return o; };
const pretes = {};
export function carte(id) {
  if (pretes[id]) return pretes[id]; const c = { ...CARTES[id] }, n = c.W * c.H; c.libre = bits(c.libre, n); c.opaque = bits(c.opaque, n);
  /* à quelle salle appartient chaque case (0 : couloir) */
  c.ou = new Uint8Array(n); c.salles.forEach((s, k) => [s.r, ...(s.plus || [])].forEach(([x, z, w, h]) => { for (let j = z * 4 | 0; j < (z + h) * 4; j++) for (let i = x * 4 | 0; i < (x + w) * 4; i++) c.ou[j * c.W + i] = k + 1; }));
  /* la porte de chaque case (0 : aucune) */
  c.seuil = new Uint8Array(n); c.portes.forEach((p, k) => { const [x, z, w, h] = p.r; for (let j = Math.round(z * 4); j < (z + h) * 4; j++) for (let i = Math.round(x * 4); i < (x + w) * 4; i++) c.seuil[j * c.W + i] = k + 1; });
  return pretes[id] = c;
}
const cas = (c, x, z) => (z * 4 | 0) * c.W + (x * 4 | 0);
export const salleDe = (c, x, z) => c.salles[c.ou[cas(c, x, z)] - 1] || null;
/* fermees : identifiants des salles dont les portes sont fermées */
const barre = (c, k, fermees) => { const p = c.seuil[k]; return !!p && !!fermees?.includes(c.portes[p - 1].s); };
export const passe = (c, x, z, fermees) => { const k = cas(c, x, z); return !!c.libre[k] && !barre(c, k, fermees); };
export const dedans = (c, x, z) => x > .5 && z > .5 && x < c.w - .5 && z < c.h - .5;
/* Avance de (dx, dz) en glissant le long des murs. Une porte qui se ferme sur quelqu'un le laisse sortir. */
export function avance(c, x, z, dx, dz, fermees, fantome) {
  if (fantome) return [Math.min(c.w - .6, Math.max(.6, x + dx)), Math.min(c.h - .6, Math.max(.6, z + dz))];
  const f = fermees?.length && barre(c, cas(c, x, z), fermees) ? null : fermees, n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .12)), a = dx / n, b = dz / n;
  for (let i = 0; i < n; i++) {
    if (passe(c, x + a, z + b, f)) { x += a; z += b; continue; }
    const px = a && passe(c, x + a, z, f), pz = b && passe(c, x, z + b, f);
    if (px && (!pz || Math.abs(a) >= Math.abs(b))) x += a; else if (pz) z += b;
    else { const l = Math.hypot(a, b) * .7; let ok = 0;   // contourne les coins et les objets ronds
      for (const d of [.25, .5]) { for (const s of [1, -1]) if (Math.abs(a) > Math.abs(b) ? passe(c, x + a, z + s * d, f) && passe(c, x, z + s * l, f) : passe(c, x + s * d, z + b, f) && passe(c, x + s * l, z, f)) { if (Math.abs(a) > Math.abs(b)) z += s * l; else x += s * l; ok = 1; break; } if (ok) break; }
      if (!ok) break; }
  }
  return [x, z];
}
/* le trajet en ligne droite est-il possible ? */
export function trajet(c, x, z, X, Z, fermees) { const f = fermees?.length && barre(c, cas(c, x, z), fermees) ? null : fermees, n = Math.ceil(Math.hypot(X - x, Z - z) / .12); for (let i = 1; i <= n; i++) if (!passe(c, x + (X - x) * i / n, z + (Z - z) * i / n, f)) return false; return true; }
/* peut-on voir de l'un à l'autre ? */
export function voit(c, x, z, X, Z, fermees) { const n = Math.ceil(Math.hypot(X - x, Z - z) / .2); for (let i = 1; i < n; i++) { const k = cas(c, x + (X - x) * i / n, z + (Z - z) * i / n); if (c.opaque[k] || barre(c, k, fermees)) return false; } return true; }
/* jusqu'où porte le regard dans une direction */
export function regard(c, x, z, dx, dz, max, fermees) { let d = .1; while (d < max) { const k = cas(c, x + dx * d, z + dz * d); if (c.opaque[k] || barre(c, k, fermees)) return d; d += .1; } return max; }

/* ---- chemins, pour les robots : la grille elle-même, le plus court d'abord */
export function chemin(c, x, z, X, Z, fermees) {
  const w = c.W, h = c.H, ok = (i, j) => { const k = j * w + i; return i > 0 && j > 0 && i < w && j < h && !!c.libre[k] && !barre(c, k, fermees); };
  const proche = (a, b) => { const i = a * 4 | 0, j = b * 4 | 0; for (let r = 0; r < 9; r++) for (let q = -r; q <= r; q++) for (let s = -r; s <= r; s++) if (Math.max(Math.abs(q), Math.abs(s)) === r && ok(i + q, j + s)) return (j + s) * w + i + q; return -1; };
  const a = proche(x, z), b = proche(X, Z); if (a < 0 || b < 0) return null;
  const cout = new Float64Array(w * h).fill(1e9), de = new Int32Array(w * h).fill(-1), bi = b % w, bj = b / w | 0, est = (k) => { const p = Math.abs(k % w - bi), q = Math.abs((k / w | 0) - bj); return Math.max(p, q) + .41 * Math.min(p, q); };
  const tas = [[est(a), a]]; cout[a] = 0;
  const pousse = (v) => { let i = tas.push(v) - 1; while (i) { const p = i - 1 >> 1; if (tas[p][0] <= v[0]) break; tas[i] = tas[p]; i = p; } tas[i] = v; }, tire = () => { const r = tas[0], v = tas.pop(); if (tas.length) { let i = 0; for (;;) { let k = 2 * i + 1; if (k >= tas.length) break; if (k + 1 < tas.length && tas[k + 1][0] < tas[k][0]) k++; if (tas[k][0] >= v[0]) break; tas[i] = tas[k]; i = k; } tas[i] = v; } return r; };
  while (tas.length) { const [, k] = tire(); if (k === b) break; const i = k % w, j = k / w | 0;
    for (let q = -1; q <= 1; q++) for (let s = -1; s <= 1; s++) { if (!q && !s || !ok(i + q, j + s) || q && s && (!ok(i + q, j) || !ok(i, j + s))) continue; const n = (j + s) * w + i + q, g = cout[k] + (q && s ? 1.41 : 1); if (g < cout[n]) { cout[n] = g; de[n] = k; pousse([g + est(n), n]); } } }
  if (de[b] < 0 && a !== b) return null;
  const pts = []; for (let k = b; k !== a && k >= 0; k = de[k]) pts.push([(k % w + .5) / 4, ((k / w | 0) + .5) / 4]); pts.reverse();
  /* tire les coins : garde seulement les points où il faut tourner */
  const court = []; let q = [x, z], i = 0; while (i < pts.length) { let k = Math.min(pts.length - 1, i + 40); while (k > i && !trajet(c, ...q, ...pts[k], fermees)) k = Math.max(i, k - (k - i > 8 ? 4 : 1)); court.push(q = pts[k]); i = k + 1; } return court;
}
export const longueur = (pts) => pts.reduce((a, p, i) => i ? a + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0, 0);
