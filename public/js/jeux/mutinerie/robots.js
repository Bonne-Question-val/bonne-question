/* Les cousins de Bé-Ku, en volume : le corps, les couleurs et les cosmétiques. Sert au vestiaire, aux images du jeu et aux décors.
   Un cosmétique = une entrée dans COSMETIQUES : son nom, et une fonction qui pose des pièces sur le robot. */
import * as T from './three.js';

export const COULEURS = [
  ['blanc', 'Blanc', '#e9e8ea'], ['rouge', 'Rouge', '#e0182c'], ['bleu', 'Bleu', '#2f6bff'], ['jaune', 'Jaune', '#f5bd1f'], ['vert', 'Vert', '#28b463'], ['orange', 'Orange', '#f0761a'],
  ['violet', 'Violet', '#8b5cf0'], ['cyan', 'Cyan', '#25c3d8'], ['rose', 'Rose', '#f277b0'], ['gris', 'Gris', '#6d7482'], ['marron', 'Marron', '#8a5532'], ['menthe', 'Menthe', '#9be8c0'],
];
const TEINTE = Object.fromEntries(COULEURS.map(([id, , c]) => [id, c]));

/* ---- matières et formes */
let env = null; const gardees = new Map();
export function prepare(rendu) {   // une petite pièce lumineuse, pour les reflets
  const s = new T.Scene(), p = (x, y, z, w, h, c, i) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.background = new T.Color(.1, .1, .115); p(-6, 6, 7, 6, 5, '#ffffff', 4.2); p(7, 2, 5, 2.4, 8, '#fff4f2', 2.4); p(0, 9, -1, 9, 4, '#ffffff', 2.2); p(-7, 1, -5, 3, 8, '#ff2a40', 4); p(7, 3, -6, 3, 8, '#ff2a40', 4); p(0, -6, 3, 12, 6, '#3a1016', 1);
  gardees.clear(); env = new T.PMREMGenerator(rendu).fromScene(s, .02).texture;
}
const garde = (cle, f) => { if (!gardees.has(cle)) gardees.set(cle, f()); return gardees.get(cle); };
const mat = (c, r = .55, m = 0) => garde(`${c} ${r} ${m}`, () => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m, envMap: env, envMapIntensity: .55, side: T.DoubleSide }));
const lum = (c) => garde('l' + c, () => { const m = new T.MeshBasicMaterial({ color: c }); m.userData.lum = true; return m; });
const verre = (c, o) => garde(`v${c}${o}`, () => { const m = new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: T.DoubleSide, depthWrite: false }); m.userData.lum = true; return m; });
const V = (x, y, z = 0) => new T.Vector3(x, y, z);
const pose = (g, m, p, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = !m.userData.lum; o.position.set(x, y, z); p.add(o); return o; };
const grp = (p, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); p.add(g); return g; };
function rbox(w, h, d, r, m, p, x = 0, y = 0, z = 0, deforme) {   // boîte aux coins ronds
  const S = 7, g = new T.BoxGeometry(1, 1, 1, S, S, S), P = g.attributes.position, b = [w / 2 - r, h / 2 - r, d / 2 - r], hs = .5 / S, v = V(0, 0), n = V(0, 0);
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const s = [Math.sign(v.x), Math.sign(v.y), Math.sign(v.z)]; n.set(v.x - s[0] * hs, v.y - s[1] * hs, v.z - s[2] * hs).normalize(); v.set(b[0] * s[0] + n.x * r, b[1] * s[1] + n.y * r, b[2] * s[2] + n.z * r); if (deforme) deforme(v); P.setXYZ(i, v.x, v.y, v.z); g.attributes.normal.setXYZ(i, n.x, n.y, n.z); }
  return pose(g, m, p, x, y, z);
}
const SE = 3;   // la tête : un œuf carré. f(x, y) donne sa surface avant
function tete(a, b, c, m, p) { const g = new T.SphereGeometry(1, 48, 36), P = g.attributes.position, N = g.attributes.normal, v = V(0, 0);
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const k = (Math.abs(v.x) ** SE + Math.abs(v.y) ** SE + Math.abs(v.z) ** SE) ** (-1 / SE); v.multiplyScalar(k); P.setXYZ(i, v.x * a, v.y * b, v.z * c); const s = (q, l) => Math.sign(q) * Math.abs(q) ** (SE - 1) / l; v.set(s(v.x, a), s(v.y, b), s(v.z, c)).normalize(); N.setXYZ(i, v.x, v.y, v.z); }
  const o = pose(g, m, p); o.f = (x, y) => c * Math.max(0, 1 - Math.abs(x / a) ** SE - Math.abs(y / b) ** SE) ** (1 / SE); return o; }
function plaque(f, cx, cy, contour, ep, m, p, bord = .2) { const R = 10, A = 48, pos = [], ix = [];
  for (let r = 0; r <= R; r++) for (let a = 0; a < A; a++) { const k = r / R, [x, y] = contour(a / A * Math.PI * 2), X = cx + x * k, Y = cy + y * k, t = Math.max(0, (k - 1 + bord) / bord); pos.push(X, Y, f(X, Y) + ep * (Math.sqrt(Math.max(0, 1 - t * t)) * 1.5 - .5)); }
  for (let r = 0; r < R; r++) for (let a = 0; a < A; a++) { const n = (a + 1) % A, i = r * A + a, j = r * A + n; ix.push(i, i + A, j + A, i, j + A, j); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return pose(g, m, p); }
const carre = (w, h, e = 4) => (t) => { const c = Math.cos(t), s = Math.sin(t), k = (Math.abs(c) ** e + Math.abs(s) ** e) ** (-1 / e); return [c * k * w, s * k * h]; };
const poly = (pts) => (t) => { const dx = Math.cos(t), dy = Math.sin(t); let bon = 1e9; pts.forEach(([a, b], i) => { const [c, d] = pts[(i + 1) % pts.length], ex = c - a, ey = d - b, D = dx * ey - dy * ex; if (Math.abs(D) < 1e-9) return; const k = (a * ey - b * ex) / D, u = (a * dy - b * dx) / D; if (k > 0 && u >= -1e-6 && u <= 1 + 1e-6 && k < bon) bon = k; }); return [dx * bon, dy * bon]; };
const tube = (pts, r, m, p, ferme = false) => { const o = pose(new T.TubeGeometry(new T.CatmullRomCurve3(pts, ferme, 'centripetal'), Math.max(20, pts.length * 5), r, 10, ferme), m, p); if (!ferme) for (const q of [pts[0], pts[pts.length - 1]]) pose(new T.SphereGeometry(r, 12, 10), m, p, q.x, q.y, q.z); return o; };
const trait = (f, pts, r, m, p, ep = .012) => tube(pts.map(([x, y]) => V(x, y, f(x, y) + ep)), r, m, p);
function tronc(a, b, r1, r2, m, p) { const d = b.clone().sub(a), l = d.length(), pr = [], n = 6; for (let i = 0; i <= n; i++) { const t = i / n * Math.PI / 2; pr.push(new T.Vector2(Math.sin(t) * r1, -Math.cos(t) * r1 * .6)); } for (let i = 0; i <= n; i++) { const t = i / n * Math.PI / 2; pr.push(new T.Vector2(Math.cos(t) * r2, l + Math.sin(t) * r2 * .6)); }
  const o = pose(new T.LatheGeometry(pr, 24), m, p); o.position.copy(a); o.quaternion.setFromUnitVectors(V(0, 1), d.normalize()); return o; }
const boule = (p, r, m, x, y, z = 0, a = Math.PI) => pose(new T.SphereGeometry(r, 28, 18, 0, 7, 0, a), m, p, x, y, z);
/* une coque qui épouse le haut de la tête : casques, bonnets. bas : jusqu'où elle descend (angle) */
const coque = (p, m, k = 1.06, descend = 1.2) => { const g = new T.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, descend), P = g.attributes.position, v = V(0, 0); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); v.multiplyScalar((Math.abs(v.x) ** SE + Math.abs(v.y) ** SE + Math.abs(v.z) ** SE) ** (-1 / SE)); P.setXYZ(i, v.x * .78 * k, v.y * .62 * (k + .03), v.z * .64 * k); } g.computeVertexNormals(); return pose(g, m, p); };
const cyl = (p, r1, r2, h, m, x, y, z = 0, ouvert = false, n = 32) => pose(new T.CylinderGeometry(r2, r1, h, n, 1, ouvert), m, p, x, y, z);
const cone = (p, r, h, m, x, y, z = 0, n = 24) => pose(new T.ConeGeometry(r, h, n), m, p, x, y, z);
const anneau = (p, R, r, m, x, y, z = 0) => { const o = pose(new T.TorusGeometry(R, r, 12, 40), m, p, x, y, z); o.rotation.x = Math.PI / 2; return o; };
const plat = (pts, ep, m, p, x, y, z) => { const s = new T.Shape(); pts.forEach(([a, b], i) => i ? s.lineTo(a, b) : s.moveTo(a, b)); return pose(new T.ExtrudeGeometry(s, { depth: ep, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 2 }), m, p, x, y, z); };

/* ---- cosmétiques. r : { tete, f (surface du visage), corps, bras: [gauche, droite], jambes: [gauche, droite], c (couleur du robot) } */
const BL = '#f1eff1', NO = '#1b1c22', RO = '#e0182c', OR = '#f0b429', deux = (f) => { f(-1, 0); f(1, 1); };
const yeux = (dessin) => ({ tete: t, f, ko, mutin }) => dessin(t, (x, y) => f(x, y) + .05, lum(mutin ? '#ff2140' : '#ffffff'), ko);
/* un haut : le torse recouvert, les manches, puis les détails */
const haut = (couleur, details, manches = couleur) => (r) => { const m = mat(couleur, .8); rbox(.9, .6, .64, .2, m, r.corps, 0, .02, 0); if (manches) r.bras.forEach((b) => tronc(V(0, .02, 0), V(...b.userData.main).multiplyScalar(.62), .165, .17, mat(manches, .8), b)); details?.(r.corps, r); };
const bas = (couleur, chaussure, o = {}) => (r) => { const m = mat(couleur, .85); if (o.taille !== false) rbox(.88, .24, .62, .1, m, r.corps, 0, -.24, 0); r.jambes.forEach((j) => { rbox(.37, o.court ? .24 : .42, .42, .1, m, j, 0, o.court ? .1 : .02, 0); rbox(.36, .2, .52, .08, mat(chaussure, .6), j, 0, -.23, .05); }); o.plus?.(r); };
const dev = .33, raye = (p, y, c, l = .905) => rbox(l, .07, .645, .03, mat(c, .8), p, 0, y, 0);
const SIGNE = (p, c, y = .06, k = 1, z = dev) => { trait(() => z, [[-.09, .07], [-.07, .13], [0, .165], [.07, .13], [.085, .06], [.03, 0], [0, -.05]].map(([a, b]) => [a * k, y + b * k]), .026 * k, lum(c), p, .012); boule(p, .036 * k, lum(c), 0, y - .125 * k, z + .012); };
const aile = (pts, c, ep = .05) => (r) => deux((s) => { const o = plat(pts.map(([a, b]) => [a * s, b]), ep, mat(c, .7), r.corps, s * .12, .1, -.42); o.rotation.y = s * .42; });

export const COSMETIQUES = {
  tete: { nom: 'Tête', choix: {
    rien: ['Rien', null],
    hautdeforme: ['Haut-de-forme', ({ tete: t }) => { cyl(t, .8, .8, .06, mat(NO, .5), 0, .56).scale.z = .9; cyl(t, .44, .5, .66, mat(NO, .5), 0, .9); cyl(t, .465, .47, .15, mat(RO, .7), 0, .67); }],
    halo: ['Halo', ({ tete: t }) => { const o = anneau(t, .46, .055, lum('#ffe9a8'), 0, 1.0); o.rotation.x += .12; const h = anneau(t, .46, .12, verre('#ffd76a', .25), 0, 1.0); h.rotation.x += .12; }],
    casquette: ['Casquette', ({ tete: t }) => { coque(t, mat(RO, .8)); rbox(1.0, .07, .62, .03, mat(RO, .8), t, 0, .33, .82); boule(t, .06, mat(BL), 0, .68); }],
    couronne: ['Couronne', ({ tete: t }) => { cyl(t, .44, .48, .24, mat(OR, .25, .75), 0, .72, 0, true); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; cone(t, .1, .3, mat(OR, .25, .75), Math.sin(a) * .46, .94, Math.cos(a) * .46, 4); if (i % 2) boule(t, .05, mat(RO, .2), Math.sin(a) * .48, .72, Math.cos(a) * .48); } }],
    question: ['La question', ({ tete: t }) => { tube([[-.2, 1.16], [-.17, 1.33], [0, 1.42], [.17, 1.33], [.19, 1.16], [.07, 1.02], [0, .9]].map(([x, y]) => V(x, y)), .075, lum('#ff2140'), t); boule(t, .09, lum('#ff2140'), 0, .73); }],
    cornes: ['Cornes', ({ tete: t }) => deux((s) => tube([V(s * .42, .45), V(s * .6, .7), V(s * .62, .95), V(s * .5, 1.12)], .1, mat('#b01024', .4), t))],
    bonnet: ['Bonnet', ({ tete: t }) => { coque(t, mat('#24262e', .95), 1.08, 1.15); { const o = anneau(t, .72, .1, mat(RO, .95), 0, .3); o.scale.set(1.1, .92, 1); } boule(t, .17, mat(BL, .95), 0, .8); }],
    cone: ['Cône de chantier', ({ tete: t }) => { rbox(.92, .07, .92, .03, mat('#f0761a', .6), t, 0, .62, 0); cone(t, .37, .9, mat('#f0761a', .6), 0, 1.08); cyl(t, .235, .165, .17, mat(BL), 0, 1.06); }],
    casque: ['Casque de chantier', ({ tete: t }) => { coque(t, mat('#f5bd1f', .4), 1.09, 1.2); cyl(t, .95, .95, .06, mat('#f5bd1f', .4), 0, .3, .03).scale.z = .9; rbox(.16, .1, 1.0, .04, mat('#f5bd1f', .4), t, 0, .7, 0); }],
    audio: ['Casque audio', ({ tete: t }) => { tube(Array.from({ length: 13 }, (_, i) => { const a = -Math.PI / 2 + i / 12 * Math.PI; return V(Math.sin(a) * .88, .02 + Math.cos(a) * .76); }), .08, mat(NO, .5), t); deux((s) => { const q = cyl(t, .33, .33, .22, mat(RO, .5), s * .86, -.02); q.rotation.z = Math.PI / 2; const u = cyl(t, .18, .18, .05, mat(BL), s * .98, -.02); u.rotation.z = Math.PI / 2; }); }],
    helice: ['Hélice', ({ tete: t }) => { cyl(t, .05, .05, .32, mat('#8b919c', .3, .7), 0, .76); rbox(1.4, .05, .2, .02, mat(BL), t, 0, .93, 0).rotation.y = .6; boule(t, .1, mat(RO), 0, .96); }],
    toque: ['Toque', ({ tete: t }) => { cyl(t, .44, .47, .36, mat(BL, .9), 0, .76); for (let i = 0; i < 6; i++) boule(t, .28, mat(BL, .9), Math.cos(i * 1.05) * .28, 1.05, Math.sin(i * 1.05) * .28); }],
    pousse: ['Petite pousse', ({ tete: t }) => { tube([V(0, .58), V(.03, .8), V(0, .98)], .045, mat('#2f8a4a', .7), t); deux((s) => { const q = boule(t, .22, mat('#45b566', .7), s * .22, 1.05); q.scale.set(1.1, .35, .6); q.rotation.z = s * .5; }); }],
    crete: ['Crête', ({ tete: t }) => { for (let i = 0; i < 6; i++) { const a = -.75 + i * .34, q = cone(t, .13, .5, mat('#ff2fa0', .6), 0, Math.cos(a) * .74, -Math.sin(a) * .72, 8); q.rotation.x = -a; } }],
  } },
  yeux: { nom: 'Yeux', choix: {
    ronds: ['Tranquilles', yeux((t, f, m) => deux((s) => plaque(f, s * .22, -.02, carre(.075, .13, 3), .02, m, t)))],
    malins: ['Malins', yeux((t, f, m) => deux((s) => plaque(f, s * .24, -.01, poly([[-.13 * s, .04], [.13 * s, .11], [.11 * s, -.1], [-.11 * s, -.09]]), .02, m, t)))],
    heureux: ['Heureux', yeux((t, f, m) => deux((s) => trait(f, [[-.11, -.07], [-.06, .04], [0, .075], [.06, .04], [.11, -.07]].map(([x, y]) => [x + s * .23, y]), .034, m, t)))],
    fatigues: ['Fatigués', yeux((t, f, m) => deux((s) => { trait(f, [[s * .23 - .12, .02], [s * .23 + .12, .02]], .032, m, t); trait(f, [[s * .23 - .08, -.09], [s * .23 + .08, -.09]], .014, m, t); }))],
    cyclope: ['Cyclope', yeux((t, f, m) => { plaque(f, 0, 0, carre(.2, .2, 2), .02, m, t); plaque((x, y) => f(x, y) + .035, .03, .02, carre(.09, .09, 2), .01, lum('#ff2140'), t); })],
    coeurs: ['Cœurs', yeux((t, f) => deux((s) => plaque(f, s * .24, -.01, poly([[0, .06], [.05, .12], [.11, .12], [.15, .05], [.1, -.04], [0, -.14], [-.1, -.04], [-.15, .05], [-.11, .12], [-.05, .12]]), .02, lum('#ff5b7d'), t)))],
    etoiles: ['Étoiles', yeux((t, f) => deux((s) => plaque(f, s * .24, 0, poly(Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? .07 : .16; return [Math.cos(a) * k, Math.sin(a) * k]; })), .02, lum('#ffd34d'), t)))],
    pixels: ['Pixels', yeux((t, f, m) => deux((s) => [[0, 0], [0, 1], [1, 0], [0, -1], [-1, 0]].forEach(([a, b]) => plaque(f, s * .24 + a * .075, b * .075, carre(.034, .034, 20), .01, m, t))))],
    colere: ['En colère', yeux((t, f, m) => deux((s) => { plaque(f, s * .23, -.05, carre(.075, .1, 3), .02, m, t); trait(f, [[s * .11, .08], [s * .36, .17]], .028, lum('#ff2140'), t); }))],
    lunettes: ['Lunettes noires', ({ tete: t, f }) => { const g = (x, y) => f(x, y) + .07; deux((s) => plaque(g, s * .26, -.02, carre(.23, .17, 4), .04, mat('#ff8b1a', .15, .3), t)); trait(g, [[-.1, .05], [.1, .05]], .03, mat('#d8d9de', .3, .6), t); }],
  } },
  haut: { nom: 'Haut', choix: {
    rien: ['Rien', null],
    bq: ['T-shirt BQ', haut(NO, (c) => SIGNE(c, '#ff2140', .05, .95))],
    mariniere: ['Marinière', haut(BL, (c) => { [.16, .02, -.12].forEach((y) => raye(c, y, '#24407a')); })],
    chantier: ['Gilet de chantier', haut('#f0761a', (c) => { raye(c, -.08, '#e6f25a'); deux((s) => rbox(.1, .52, .66, .03, mat('#e6f25a', .8), c, s * .24, .04, 0)); }, null)],
    cuir: ['Blouson', haut('#26272e', (c) => { deux((s) => plaque(() => dev, s * .14, .13, poly([[-.1 * s, .17], [.13 * s, .17], [.03 * s, -.12]]), .05, mat('#3a3c46', .5), c)); trait(() => dev, [[0, .08], [0, -.26]], .016, mat('#c9ccd4', .3, .7), c); })],
    smoking: ['Smoking', haut(NO, (c) => { plaque(() => dev, 0, .07, poly([[-.17, .22], [.17, .22], [.02, -.24], [-.02, -.24]]), .04, mat(BL, .7), c); deux((s) => { const q = cone(c, .09, .16, mat(RO), s * .08, .24, dev + .06, 12); q.rotation.z = s * Math.PI / 2; }); })],
    blouse: ['Blouse de labo', haut(BL, (c) => { cyl(c, .5, .43, .4, mat(BL, .9), 0, -.36, 0, true).scale.z = .75; trait(() => dev, [[0, .22], [0, -.24]], .012, mat('#a9adb8'), c); rbox(.17, .13, .03, .01, mat('#a9adb8'), c, .22, .08, dev); trait(() => dev + .02, [[.2, .1], [.2, .2]], .016, mat(RO), c); })],
    echarpe: ['Écharpe', ({ corps: c }) => { const o = anneau(c, .31, .13, mat(RO, .95), 0, .36); o.scale.set(1.15, 1, .8); rbox(.2, .5, .1, .04, mat(RO, .95), c, .22, .06, .36).rotation.z = .12; rbox(.21, .07, .11, .02, mat(BL, .95), c, .25, -.12, .37).rotation.z = .12; }],
    sport: ['Veste de sport', haut('#1f9d63', (c, r) => { trait(() => dev, [[0, .26], [0, -.26]], .014, mat(BL), c); r.bras.forEach((b) => tronc(V(b.userData.cote * .09, .02, .0), V(...b.userData.main).multiplyScalar(.6).add(V(b.userData.cote * .1, 0, 0)), .09, .09, mat(BL, .8), b)); })],
    plastron: ['Plastron', ({ corps: c }) => { rbox(.92, .56, .66, .16, mat('#8b919c', .25, .85), c, 0, .04, 0); plaque(() => .335, 0, .05, poly([[-.2, .17], [.2, .17], [.16, -.1], [0, -.22], [-.16, -.1]]), .05, mat(OR, .25, .8), c); deux((s) => { const q = boule(c, .24, mat('#8b919c', .25, .85), s * .5, .26, 0, Math.PI / 2); q.rotation.z = -s * .5; }); }],
  } },
  bas: { nom: 'Bas', choix: {
    rien: ['Rien', null],
    jean: ['Jean et baskets', bas('#2d4f8c', BL)],
    jogging: ['Jogging', bas('#2a2c34', RO, { plus: ({ jambes }) => jambes.forEach((j) => rbox(.03, .4, .1, .01, mat(BL), j, j.userData.cote * .185, .03, 0)) })],
    short: ['Short de bain', bas('#f277b0', '#e9c49a', { court: true })],
    costume: ['Pantalon chic', bas(NO, '#5a3420')],
    chantier: ['Pantalon de travail', bas('#c98a35', '#4a3018', { plus: ({ corps }) => rbox(.9, .08, .64, .03, mat('#4a3018'), corps, 0, -.17, 0) })],
    kilt: ['Kilt', ({ corps: c, jambes }) => { cyl(c, .56, .42, .4, mat(RO, .9), 0, -.38, 0, true).scale.z = .8; for (const y of [-.3, -.46]) { const o = anneau(c, y === -.3 ? .47 : .525, .02, mat('#17301f'), 0, y); o.scale.set(1, .8, 1); } jambes.forEach((j) => rbox(.34, .2, .5, .08, mat(NO), j, 0, -.23, .05)); }],
    palmes: ['Palmes', ({ jambes }) => jambes.forEach((j) => { rbox(.36, .2, .42, .08, mat('#f5bd1f', .5), j, 0, -.2, 0); rbox(.5, .08, .62, .03, mat('#f5bd1f', .5), j, j.userData.cote * .05, -.29, .42); })],
    armure: ['Jambières', ({ corps: c, jambes }) => { rbox(.86, .18, .62, .07, mat('#8b919c', .25, .85), c, 0, -.24, 0); jambes.forEach((j) => { rbox(.38, .4, .44, .1, mat('#8b919c', .25, .85), j, 0, 0, 0); rbox(.38, .2, .54, .08, mat(OR, .25, .8), j, 0, -.23, .05); }); }],
  } },
  dos: { nom: 'Dos', choix: {
    rien: ['Rien', null],
    ange: ['Ailes d’ange', (r) => deux((s) => { for (let i = 0; i < 4; i++) { const q = boule(r.corps, .3, mat(BL, .9), s * (.62 + i * .1), .52 - i * .22, -.44); q.scale.set(1.75 - i * .3, .42, .3); q.rotation.z = s * (.75 - i * .32); } })],
    demon: ['Ailes de chauve-souris', aile([[0, .1], [.35, .62], [1.12, .74], [1.02, .3], [.8, .34], [.76, -.08], [.52, .02], [.42, -.32], [.16, -.12]], '#8c1024')],
    cape: ['Cape', ({ corps: c }) => { const g = new T.PlaneGeometry(1, 1, 12, 10), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const u = .5 - P.getY(i), v = P.getX(i); P.setXYZ(i, v * (.8 + u * .55), .34 - u * 1.12, -.36 - u * .32 - Math.cos(v * 9) * .04 * u); } g.computeVertexNormals(); pose(g, mat(RO, .85), c); }],
    fusee: ['Réacteur dorsal', ({ corps: c }) => deux((s) => { cyl(c, .17, .17, .55, mat('#8b919c', .3, .7), s * .21, .06, -.46); boule(c, .17, mat(RO, .4), s * .21, .34, -.46); cyl(c, .19, .11, .13, mat(NO), s * .21, -.27, -.46); const q = cone(c, .11, .4, lum('#ffa53a'), s * .21, -.52, -.46); q.rotation.x = Math.PI; })],
    escargot: ['Coquille', ({ corps: c }) => { const q = pose(new T.TorusGeometry(.27, .2, 14, 32), mat('#c98a5b', .5), c, 0, .1, -.52); q.rotation.y = Math.PI / 2; const w = cyl(c, .13, .13, .36, mat('#7d4a2a', .5), 0, .1, -.52); w.rotation.z = Math.PI / 2; }],
    cle: ['Clé mécanique', ({ corps: c }) => { const q = cyl(c, .05, .05, .4, mat(OR, .3, .8), 0, .06, -.5); q.rotation.x = Math.PI / 2; deux((s) => pose(new T.TorusGeometry(.17, .06, 10, 28), mat(OR, .3, .8), c, s * .2, .06, -.7)); }],
  } },
  mains: { nom: 'Mains', choix: {
    rien: ['Rien', null],
    griffes: ['Griffes', ({ bras }) => bras.forEach((b) => { const [x, y, z] = b.userData.main; for (const k of [-1, 0, 1]) { const q = cone(b, .055, .42, mat('#d9dbe2', .2, .8), x + k * .09, y - .2, z + .12, 8); q.rotation.x = Math.PI - .35; } })],
    boxe: ['Gants de boxe', ({ bras }) => bras.forEach((b) => { const [x, y, z] = b.userData.main; boule(b, .25, mat(RO, .35), x, y - .06, z + .04); cyl(b, .17, .17, .1, mat(BL), x, y + .13, z); })],
    pinces: ['Pinces', ({ bras }) => bras.forEach((b) => { const [x, y, z] = b.userData.main; boule(b, .18, mat('#f0561a', .4), x, y - .02, z); for (const k of [-1, 1]) { const q = boule(b, .2, mat('#f0561a', .4), x + k * .1, y - .22, z + .06); q.scale.set(.45, 1.15, .6); q.rotation.z = -k * .25; } })],
    moufles: ['Moufles', ({ bras }) => bras.forEach((b) => { const [x, y, z] = b.userData.main; boule(b, .2, mat('#3b7fd4', .95), x, y - .05, z).scale.set(.9, 1.1, .9); anneau(b, .14, .06, mat(BL, .95), x, y + .12, z); })],
    crochet: ['Crochet', ({ bras }) => { const b = bras[1], [x, y, z] = b.userData.main; cyl(b, .15, .12, .14, mat(OR, .3, .8), x, y, z); tube([V(x, y - .06, z), V(x, y - .24, z), V(x + .1, y - .38, z), V(x + .22, y - .3, z), V(x + .22, y - .2, z)], .038, mat('#d9dbe2', .2, .85), b); }],
  } },
};
export const TENUE = { couleur: 'blanc', tete: 'rien', yeux: 'ronds', haut: 'rien', bas: 'rien', dos: 'rien', mains: 'rien' };
export const tenueValable = (t) => { const o = {}; o.couleur = TEINTE[t?.couleur] ? t.couleur : TENUE.couleur; for (const k in COSMETIQUES) o[k] = Object.hasOwn(COSMETIQUES[k].choix, t?.[k]) ? t[k] : TENUE[k]; return o; };

/* Le robot. pas : 0 à 1, l'avancée dans un cycle de marche (null : immobile). etat : 'ko' (en panne), 'mutin' (visage rouge), 'joie', 'fantome'. */
export function robot(p, tenue, { pas = null, etat = '', tourne = 0, x = 0, z = 0, taille = 1 } = {}) {
  const t0 = tenueValable(tenue), c = mat(TEINTE[t0.couleur], .5), sombre = mat('#2b2d35', .55, .15), g0 = grp(p, x, 0, z), ko = etat === 'ko'; g0.rotation.y = tourne; g0.scale.setScalar(taille);
  const g = grp(g0), w = pas === null ? 0 : Math.sin(pas * Math.PI * 2), haut0 = pas === null ? 0 : Math.abs(Math.cos(pas * Math.PI * 2)) * .06;
  const corps = grp(g, 0, .92 + haut0, 0), t = grp(g, 0, 1.94 + haut0 * 1.3, 0); if (pas !== null) { corps.rotation.x = .09; t.rotation.z = w * .035; t.position.z = .06; }
  if (ko) { corps.position.set(0, .36, 0); corps.rotation.set(-1.42, 0, .45); t.position.set(1.35, .58, .55); t.rotation.set(.12, .45, -.95); }
  const h = tete(.78, .62, .64, c, t); plaque(h.f, 0, -.02, carre(.57, .36, 4), .05, mat('#0a0a0d', .15), t);
  rbox(.84, .56, .58, .2, c, corps, 0, .02, 0); if (!ko) tronc(V(0, .3, 0), V(0, .5, 0), .16, .16, sombre, corps); else for (let i = 0; i < 3; i++) tube([V(-.08 + i * .08, .28, 0), V(-.12 + i * .12, .44, .05), V(-.16 + i * .18, .5 + i * .04, .1)], .025, mat([RO, OR, '#3b7fd4'][i]), corps);
  const bras = [], jambes = []; deux((s, i) => {
    const b = bras[i] = grp(corps, s * .47, .16, 0), a = etat === 'joie' ? [s * .3, .5, .1] : ko ? [s * .34, -.18, .1] : [s * .12, -.42, .06 - s * w * .24]; b.userData = { cote: s, main: a }; tronc(V(0, 0, 0), V(...a), .12, .135, sombre, b); boule(b, .13, sombre, 0, 0);
    const j = jambes[i] = grp(corps, s * .22, -.56, 0); j.userData = { cote: s }; if (pas !== null) { j.position.z = s * w * .26; j.position.y += Math.max(0, -s * Math.cos(pas * Math.PI * 2)) * .13; j.rotation.x = -s * w * .3; } if (ko && s > 0) { j.position.set(.75, -.55, -.12); j.rotation.set(.3, 0, 1.1); }
    rbox(.31, .42, .38, .1, sombre, j, 0, .02, 0); rbox(.33, .19, .49, .08, sombre, j, 0, -.24, .05); });
  if (etat === 'fantome') jambes.forEach((j) => { j.visible = false; });
  const r = { tete: t, f: h.f, corps, bras, jambes, c, ko, mutin: etat === 'mutin' };
  if (ko) deux((s) => { const f = (a, b) => h.f(a, b) + .05; trait(f, [[s * .23 - .09, -.1], [s * .23 + .09, .08]], .03, lum('#fff'), t); trait(f, [[s * .23 - .09, .08], [s * .23 + .09, -.1]], .03, lum('#fff'), t); });
  for (const k in COSMETIQUES) if (!(ko && k === 'yeux')) COSMETIQUES[k].choix[t0[k]][1]?.(r);
  return g0;
}
/* lumières de vestiaire */
export function studio(s, r = 6) { s.add(new T.HemisphereLight('#ffffff', '#40141c', 1.1)); const d = new T.DirectionalLight('#ffffff', 2.1); d.position.set(-3, 6, 6); d.castShadow = true; d.shadow.mapSize.set(1024, 1024); Object.assign(d.shadow.camera, { left: -r, right: r, top: r, bottom: -r }); d.shadow.normalBias = .03; s.add(d); const e = new T.DirectionalLight('#ff3048', 1.6); e.position.set(5, 3, -5); s.add(e); }
export { T };

/* Des ensembles entiers, de la tête aux pieds : un clic et tout est mis. Le joueur garde sa couleur. */
export const ENSEMBLES = {
  soiree: ['Grande soirée', { tete: 'hautdeforme', yeux: 'malins', haut: 'smoking', bas: 'costume', dos: 'rien', mains: 'rien' }],
  ange: ['Ange', { tete: 'halo', yeux: 'heureux', haut: 'blouse', bas: 'rien', dos: 'ange', mains: 'rien' }],
  demon: ['Démon', { tete: 'cornes', yeux: 'colere', haut: 'cuir', bas: 'costume', dos: 'demon', mains: 'griffes' }],
  chantier: ['Chantier', { tete: 'casque', yeux: 'fatigues', haut: 'chantier', bas: 'chantier', dos: 'rien', mains: 'moufles' }],
  chevalier: ['Chevalier', { tete: 'couronne', yeux: 'ronds', haut: 'plastron', bas: 'armure', dos: 'cape', mains: 'rien' }],
  gamer: ['Gamer', { tete: 'audio', yeux: 'pixels', haut: 'bq', bas: 'jogging', dos: 'rien', mains: 'rien' }],
  plage: ['Plage', { tete: 'casquette', yeux: 'lunettes', haut: 'rien', bas: 'short', dos: 'rien', mains: 'rien' }],
  mer: ['Fruit de mer', { tete: 'bonnet', yeux: 'cyclope', haut: 'mariniere', bas: 'palmes', dos: 'escargot', mains: 'pinces' }],
  boxeur: ['Boxeur', { tete: 'crete', yeux: 'colere', haut: 'sport', bas: 'jogging', dos: 'rien', mains: 'boxe' }],
  jouet: ['Jouet mécanique', { tete: 'helice', yeux: 'etoiles', haut: 'echarpe', bas: 'jean', dos: 'cle', mains: 'rien' }],
};
