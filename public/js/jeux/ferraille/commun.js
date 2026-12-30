/* « Ferraille » : ce que le serveur, la page et les robots partagent. La carte, les prix, la construction, les collisions. Tout est en mètres, y vers le haut. */
export const DEMI = 60;          // la carte va de -60 à 60
export const CASE = 3;           // côté d'une case de construction
export const SOL = 0.3;          // dessus d'une fondation
export const NIVEAUX = 4;
export const RAYON = 0.35, TAILLE = 1.7, OEIL = 1.55, VITESSE = 5, COURSE = 7, SAUT = 6.5, GRAVITE = 20, MARCHE = 0.45;

export const RESSOURCES = { arbre: 'bois', roche: 'pierre', filon: 'metal' };
export const NOEUDS = { arbre: { nb: 110, l: 0.7, h: 4, coups: 8, gain: 12 }, roche: { nb: 60, l: 1.6, h: 1.2, coups: 8, gain: 10 }, filon: { nb: 34, l: 1.4, h: 1, coups: 8, gain: 6 } };
export const REPOUSSE = 45_000;

export const ARMES = {
  outil:   { nom: 'Hachette-pioche', degats: 20, cadence: 500, portee: 3.2 },
  marteau: { nom: 'Marteau', cadence: 250, portee: 6 },
  pistolet: { nom: 'Pistolet', degats: 25, cadence: 320, portee: 60, chargeur: 8, recharge: 1300, plombs: 1, ecart: 0.012, munition: 'balles', prix: { bois: 50, metal: 40 } },
  pompe:    { nom: 'Fusil à pompe', degats: 13, cadence: 900, portee: 25, chargeur: 5, recharge: 2200, plombs: 8, ecart: 0.07, munition: 'cartouches', prix: { bois: 80, pierre: 40, metal: 80 } },
  assaut:   { nom: 'Fusil d’assaut', degats: 18, cadence: 110, portee: 90, chargeur: 25, recharge: 2000, plombs: 1, ecart: 0.022, munition: 'balles', auto: true, prix: { bois: 100, metal: 160 } },
};
export const CASES_MAIN = ['outil', 'marteau', 'pistolet', 'pompe', 'assaut'];
export const OBJETS = {
  balles:     { nom: '20 balles', nb: 20, prix: { pierre: 5, metal: 10 } },
  cartouches: { nom: '6 cartouches', nb: 6, prix: { bois: 5, metal: 10 } },
  bandage:    { nom: 'Bandage', nb: 1, prix: { bois: 30 } },
};
export const PIECES = { fondation: 'Fondation', mur: 'Mur', porte: 'Porte', plafond: 'Plafond', escalier: 'Escalier', lit: 'Lit' };
export const MATIERES = [{ nom: 'Bois', cle: 'bois', pv: 150, prix: 50, resiste: 0.6 }, { nom: 'Pierre', cle: 'pierre', pv: 350, prix: 80, resiste: 0.3 }, { nom: 'Métal', cle: 'metal', pv: 600, prix: 60, resiste: 0.12 }];
export const PRIX_LIT = 60;

export const paie = (inv, prix) => { if (Object.entries(prix).some(([k, n]) => inv[k] < n)) return false; for (const [k, n] of Object.entries(prix)) inv[k] -= n; return true; };

/* ---- la carte : la même partout, tirée d'une graine */
export function alea(graine) { let a = graine >>> 0; return () => { a = a + 0x6d2b79f5 >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function carte(graine) {
  const r = alea(graine), l = [];
  for (const [type, d] of Object.entries(NOEUDS)) for (let n = 0, essais = 0; n < d.nb && essais < 4000; essais++) {
    const x = (r() * 2 - 1) * (DEMI - 3), z = (r() * 2 - 1) * (DEMI - 3);
    if (l.some((o) => Math.hypot(o.x - x, o.z - z) < 4)) continue;
    l.push({ type, x, z }); n++;
  }
  return l;
}
export const boiteNoeud = (o) => { const d = NOEUDS[o.type], m = d.l / 2; return [o.x - m, 0, o.z - m, o.x + m, d.h, o.z + m]; };

/* ---- construction. Une pièce : { t, cx, cz, n (étage), o (bord d'un mur ou sens d'un escalier), m (matière) } */
export const emplacement = (p) => p.t === 'fondation' ? `f:${p.cx}:${p.cz}:0` : p.t === 'mur' || p.t === 'porte' ? `m:${p.cx}:${p.cz}:${p.n}:${p.o}` : `${p.t[0]}:${p.cx}:${p.cz}:${p.n}`;
/* les boîtes d'une pièce : [x0, y0, z0, x1, y1, z1]. Elles servent à la fois au dessin, aux collisions et aux tirs */
export function boites(p) {
  const x = p.cx * CASE, z = p.cz * CASE, y = SOL + p.n * CASE, C = CASE, E = 0.12;
  if (p.t === 'fondation') return [[x, 0, z, x + C, SOL, z + C]];
  if (p.t === 'plafond') return [[x, y + C - 0.15, z, x + C, y + C, z + C]];
  if (p.t === 'lit') return [[x + 0.9, y, z + 0.5, x + 2.1, y + 0.4, z + 2.5]];
  if (p.t === 'escalier') return Array.from({ length: 8 }, (_, i) => { const a = i * C / 8, b = a + C / 8, h = y + (i + 1) * C / 8; return [[x, y, z + a, x + C, h, z + b], [x + a, y, z, x + b, h, z + C], [x, y, z + C - b, x + C, h, z + C - a], [x + C - b, y, z, x + C - a, h, z + C]][p.o]; });
  /* mur ou porte, sur le bord nord (o = 0) ou ouest (o = 1) de la case */
  const bande = (a, b, bas, haut, e = E) => p.o === 0 ? [x + a, y + bas, z - e, x + b, y + haut, z + e] : [x - e, y + bas, z + a, x + e, y + haut, z + b];
  if (p.t === 'mur') return [bande(0, C, 0, C)];
  const l = [bande(0, 0.8, 0, C), bande(2.2, C, 0, C), bande(0.8, 2.2, 2.3, C)];
  if (!p.ouvert) l.push(bande(0.8, 2.2, 0, 2.3, 0.06));
  return l;
}

const murA = (P, cx, cz, n, o) => !!P[`m:${cx}:${cz}:${n}:${o}`];
const bords = (cx, cz) => [[cx, cz, 0], [cx, cz + 1, 0], [cx, cz, 1], [cx + 1, cz, 1]];
const cotes = (p) => p.o === 0 ? [[p.cx, p.cz], [p.cx, p.cz - 1]] : [[p.cx, p.cz], [p.cx - 1, p.cz]];   // les deux cases de part et d'autre d'un mur
const plafondPorte = (P, cx, cz, n) => bords(cx, cz).some(([a, b, o]) => murA(P, a, b, n, o));
export function soutenue(P, p) {
  if (p.t === 'fondation') return true;
  if (p.t === 'mur' || p.t === 'porte') return p.n === 0 ? cotes(p).some(([a, b]) => P[`f:${a}:${b}:0`]) : murA(P, p.cx, p.cz, p.n - 1, p.o) || cotes(p).some(([a, b]) => P[`p:${a}:${b}:${p.n - 1}`]);
  if (p.t === 'plafond') return plafondPorte(P, p.cx, p.cz, p.n) || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => P[`p:${p.cx + a}:${p.cz + b}:${p.n}`] && plafondPorte(P, p.cx + a, p.cz + b, p.n));
  return p.n === 0 ? !!P[`f:${p.cx}:${p.cz}:0`] : !!P[`p:${p.cx}:${p.cz}:${p.n - 1}`];   // escalier et lit : posés sur un sol
}
/* rend pourquoi la pièce ne peut pas aller là, ou '' */
export function refusPose(P, noeuds, moi, p) {
  if (!Object.hasOwn(PIECES, p.t) || ![p.cx, p.cz, p.n, p.o].every(Number.isInteger) || p.n < 0 || p.n >= NIVEAUX || p.o < 0 || p.o > 3 || (p.t === 'mur' || p.t === 'porte') && p.o > 1) return 'Impossible ici.';
  const x = (p.cx + 0.5) * CASE, z = (p.cz + 0.5) * CASE;
  if (Math.abs(x) > DEMI - 2 || Math.abs(z) > DEMI - 2) return 'Trop près du bord de la carte.';
  if (P[emplacement(p)] || p.t === 'escalier' && P[`p:${p.cx}:${p.cz}:${p.n}`] || p.t === 'plafond' && P[`e:${p.cx}:${p.cz}:${p.n}`]) return 'La place est prise.';
  if (p.t === 'fondation' && noeuds.some((o) => o.x > p.cx * CASE - 0.8 && o.x < (p.cx + 1) * CASE + 0.8 && o.z > p.cz * CASE - 0.8 && o.z < (p.cz + 1) * CASE + 0.8)) return 'Un arbre ou un rocher gêne.';
  if (Object.values(P).some((q) => q.de !== moi && Math.abs(q.cx - p.cx) <= 2 && Math.abs(q.cz - p.cz) <= 2)) return 'Trop près de la base d’un autre.';
  return soutenue(P, p) ? '' : 'Rien pour la soutenir.';
}

/* ---- collisions et tirs */
const touche = (b, x, y, z) => x + RAYON > b[0] && x - RAYON < b[3] && y + TAILLE > b[1] && y < b[4] && z + RAYON > b[2] && z - RAYON < b[5];
/* avance un corps { x, y, z, vy, pose } de (dx, dz), avec la pesanteur ; monte seul les marches */
export function deplace(c, l, dx, dz, dt) {
  const n = Math.max(1, Math.ceil(dt / 0.02));
  for (let i = 0; i < n; i++) {
    for (const [axe, d] of [['x', dx / n], ['z', dz / n]]) {
      if (!d) continue;
      const avant = c[axe]; c[axe] += d;
      const gene = l.filter((b) => touche(b, c.x, c.y, c.z));
      if (!gene.length) continue;
      const haut = Math.max(...gene.map((b) => b[4]));
      if (c.pose && haut - c.y <= MARCHE && !l.some((b) => touche(b, c.x, haut, c.z))) c.y = haut; else c[axe] = avant;
    }
    c.vy -= GRAVITE * dt / n; const avant = c.y; c.y += c.vy * dt / n; c.pose = false;
    for (const b of l) if (touche(b, c.x, c.y, c.z)) { if (c.vy <= 0 && avant >= b[4] - 0.001) { c.y = b[4]; c.pose = true; c.vy = 0; } else if (c.vy > 0) { c.y = avant; c.vy = 0; } }
    if (c.y <= 0) { c.y = 0; c.vy = 0; c.pose = true; }
  }
  c.x = Math.max(-DEMI, Math.min(DEMI, c.x)); c.z = Math.max(-DEMI, Math.min(DEMI, c.z));
}
/* distance à laquelle le rayon (o, d unitaire) entre dans la boîte, ou Infinity */
export function rayon(o, d, b) {
  let a = 0, z = Infinity;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-9) { if (o[i] < b[i] || o[i] > b[i + 3]) return Infinity; continue; }
    let t = (b[i] - o[i]) / d[i], u = (b[i + 3] - o[i]) / d[i]; if (t > u) [t, u] = [u, t];
    a = Math.max(a, t); z = Math.min(z, u); if (a > z) return Infinity;
  }
  return a;
}
export const boiteJoueur = (j) => [j.x - 0.4, j.y, j.z - 0.4, j.x + 0.4, j.y + TAILLE + 0.1, j.z + 0.4];
