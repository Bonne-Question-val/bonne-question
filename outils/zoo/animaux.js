/* Les animaux du zoo. Chaque fonction reçoit une pose { t : pas de marche en radians ou null, mange, dort } et rend un groupe qui regarde vers +x. */
import { T, G, alea, bal, box, cap, con, cyl, motif, rayures, seme, taches, taille, tore, tour, tube, va } from './base.js';
const NOIR = '#221a1c', BLANC = '#f7f2ea';
const oeil = (x, y, z, r = .034, dort) => dort ? G(tour(box(.012, .014, r * 2, NOIR, x, y, z, .005), 0, 0, 0)) : G(bal(r * .6, r, r, NOIR, x, y, z, { roughness: .25 }), bal(r * .3, r * .34, r * .34, '#ffffff', x + r * .5, y + r * .42, z + r * .3, { roughness: .3 }));
const yeux = (x, y, z, r, dort) => G(oeil(x, y, z, r, dort), oeil(x, y, -z, r, dort));
const joues = (x, y, z, c = '#f08a8a') => G(bal(.012, .02, .03, c, x, y, z), bal(.012, .02, .03, c, x, y, -z));

/* un quadrupède réglable. L longueur, R rayon du corps, J longueur des pattes, r leur rayon */
function quatre(o, p) {
  const { L, R, J, r = .055, corps, pattes, sabot, ventre, cou = [.12, .12], couR = R * .55, tete, queue, ecart = .62, sy = 1, sz = 1, dos } = o, g = G(), dort = p.dort, y = dort ? R * .82 : J + R * .72;
  const c = G(cap(R, L, corps, 0, 0, 0, sy, sz)); if (ventre) c.add(cap(R * .9, L * .92, ventre, 0, -R * .16, 0, sy, sz * .98)); if (dos) c.add(dos());
  c.position.y = y + (p.t != null ? Math.abs(Math.sin(p.t)) * .018 : 0); g.add(c);
  for (const [a, b, f] of [[1, 1, 0], [1, -1, Math.PI], [-1, 1, Math.PI], [-1, -1, 0]]) {
    const x = a * L * .56, z = b * R * ecart * sz;
    if (dort) { g.add(bal(r * 2.2, r * 1.05, r * 1.15, pattes || corps, x + .08, r, z * 1.45)); continue; }
    const q = G(cyl(r * 1.12, r, J + R * .4, pattes || corps, 0, -(J + R * .4) / 2, 0)); if (sabot) q.add(cyl(r * 1.08, r * 1.16, J * .2, sabot, 0, -(J + R * .4) + J * .1, 0)); else q.add(bal(r * 1.4, r * .75, r * 1.2, pattes || corps, r * .35, -(J + R * .4) + r * .62, 0));
    q.position.set(x, J + R * .4, z); if (p.t != null) q.rotation.z = Math.sin(p.t + f) * .5; g.add(q);
  }
  /* cou et tête */
  const bx = L / 2 + R * .5, by = y + R * .42, bas = p.mange, tx = bx + (bas ? cou[0] + .1 : dort ? cou[0] * .9 : cou[0]), ty = bas ? Math.max(.17, y * .42) : dort ? Math.max(.17, y + cou[1] * .25) : by + cou[1];
  if (couR) g.add(tube([[L / 2, y + R * .2, 0], [(bx + tx) / 2 - .02, (by + ty) / 2, 0], [tx - .02, ty, 0]], couR, o.couC || corps)); if (o.criniere) o.criniere(g, { bx, by, tx, ty, y, p });
  const t = va(tete(p), tx, ty, 0); if (bas) t.rotation.z = -.55; g.add(t);
  if (queue) g.add(va(queue(p), -L / 2 - R * .86, y + R * .25, 0)); return g;
}
const oreille = (rx, ry, rz, c, x, y, z, rot = 0, dedans) => G(...[1, -1].map((s) => { const o = tour(bal(rx, ry, rz, c), rot * s, 0, 0), g = G(o); if (dedans) g.add(tour(bal(rx * .5, ry * .68, rz * .68, dedans, rx * .7, 0, 0), rot * s, 0, 0)); return va(g, x, y, z * s); }));
const pointe = (r, h, c, x, y, z, dedans) => G(...[1, -1].map((s) => va(G(tour(con(r, h, c), .16 * s, 0, 0), dedans && tour(con(r * .55, h * .66, dedans, r * .5, -h * .06, 0), .16 * s, 0, 0)), x, y, z * s)));
const queueFine = (c, bout, l = .26) => () => G(tube([[.06, 0, 0], [-.05, -.03, 0], [-.09, -l, 0]], .018, c), bout && bal(.04, .06, .04, bout, -.09, -l - .02, 0));

export const ANIMAUX = {
  poule(p) {
    const g = G(), c = '#fbf3e4', y = p.dort ? .15 : .25; g.add(cap(.135, .1, c, 0, y, 0, 1, .92), tour(bal(.13, .09, .1, '#efe2ca', -.02, y + .01, .08), 0, 0, .15), tour(bal(.13, .09, .1, '#efe2ca', -.02, y + .01, -.08), 0, 0, .15));
    for (let i = 0; i < 4; i++) g.add(tour(bal(.028, .13, .035, i % 2 ? c : '#e9d8bb', -.2, y + .09, (i - 1.5) * .035), 0, 0, .55 + i % 2 * .2));
    const t = G(bal(.095, .1, .088, c), con(.034, .085, '#f2a32c', .11, -.01, 0), yeux(.07, .03, .058, .022, p.dort), bal(.022, .04, .022, '#e2383b', .085, -.075, 0)); t.children[1].rotation.z = -Math.PI / 2; for (const [x, h] of [[.04, .035], [0, .05], [-.04, .035]]) t.add(bal(.03, h, .016, '#e2383b', x, .1, 0));
    g.add(tube([[.08, y, 0], [.13, y + .1, 0], [.14, y + .2, 0]], .07, c)); g.add(va(t, p.mange ? .24 : .15, p.mange ? .12 : y + (p.dort ? .16 : .25), 0)); if (p.mange) t.rotation.z = -.8;
    if (!p.dort) for (const s of [1, -1]) { const k = G(cyl(.013, .013, .15, '#f2a32c', 0, -.06), box(.09, .014, .05, '#f2a32c', .02, -.135)); k.position.set(0, .145, s * .055); if (p.t != null) k.rotation.z = Math.sin(p.t + (s > 0 ? 0 : 3.14)) * .5; g.add(k); }
    return g;
  },
  mouton(p) {
    seme(3); const L = BLANC, f = '#4a3b3a', boucles = () => { const g = G(); for (let i = 0; i < 46; i++) { const a = i * 2.4, u = 1 - 2 * (i + .5) / 46, q = Math.sqrt(1 - u * u); g.add(bal(.088, .084, .084, i % 3 ? L : '#ece4d8', u * .3, Math.sin(a) * q * .2 + .02, Math.cos(a) * q * .2)); } return g; };
    return quatre({ L: .22, R: .19, J: .15, r: .04, corps: L, pattes: f, cou: [.05, .08], couR: .09, dos: boucles, tete: (q) => G(cap(.082, .09, f, .05, 0, 0, 1, .92), oreille(.04, .028, .07, f, -.02, .035, .1, -.35), yeux(.1, .03, .062, .024, q.dort), bal(.07, .06, .075, L, -.03, .09, 0), bal(.05, .045, .05, L, .02, .1, .02)), queue: () => bal(.06, .07, .06, L) }, p);
  },
  vache(p) {
    seme(21); const m = taches('#fbf6ef', '#3b2c2b', 9, 26, 46), r = '#f0a9a2';
    return quatre({ L: .42, R: .2, J: .2, r: .058, corps: m, pattes: '#fbf6ef', sabot: '#4c3a36', cou: [.07, .1], couR: .11, tete: (q) => G(cap(.105, .1, '#fbf6ef', 0, 0, 0, 1.02, .98), bal(.075, .09, .06, '#3b2c2b', -.01, .045, .06), cap(.088, .03, r, .12, -.035, 0, .84, 1.05), bal(.01, .016, .016, '#8d4c4a', .222, -.02, .035), bal(.01, .016, .016, '#8d4c4a', .222, -.02, -.035), yeux(.085, .055, .078, .03, q.dort), oreille(.03, .035, .075, '#3b2c2b', -.05, .06, .14, -.2, r), G(...[1, -1].map((s) => tour(con(.026, .1, '#e8dcc0', -.03, .14, .07 * s), .4 * s, 0, 0)))), queue: queueFine('#fbf6ef', '#3b2c2b'), dos: () => bal(.09, .06, .08, r, -.12, -.17, 0) }, p);
  },
  cochon(p) {
    const c = '#f4a6a4', d = '#e2847f';
    return quatre({ L: .26, R: .19, J: .12, r: .05, corps: c, sabot: '#a85a55', cou: [.04, .05], couR: .13, tete: (q) => G(bal(.15, .14, .145, c), tour(cyl(.066, .07, .08, d, .15, -.02, 0), 0, 0, Math.PI / 2), bal(.008, .02, .014, '#a24f4c', .192, -.02, .026), bal(.008, .02, .014, '#a24f4c', .192, -.02, -.026), yeux(.115, .045, .075, .027, q.dort), G(...[1, -1].map((s) => tour(con(.055, .11, d, .02, .13, .09 * s), .5 * s, 0, -.6)))), queue: () => tour(tore(.045, .016, d, 0, .05, 0, 5), 0, .5, 0) }, p);
  },
  /* Le titou, espèce de singe inventée pour Bonne Question, mascotte du jeu (nom, surnom « Sale gosse » et air de petit gobelin vert demandés par Yuedzee) */
  titou(p) {
    const c = '#6fb03a', cr = '#cfe08a', f = '#3f7426', n = '#2c3a1c', g = G(), y = p.dort ? .15 : .25, m = p.t != null ? Math.sin(p.t) : 0;
    g.add(bal(.13, .16, .125, c, 0, y, 0), bal(.088, .118, .096, cr, .06, y - .012, 0));
    for (const s of [1, -1]) {
      const j = G(bal(.075, .06, .055, c, .03, 0, 0), bal(.08, .032, .045, f, .1, -.05, 0)); j.position.set(.03 + s * m * .06, p.dort ? .07 : .09, s * .1); g.add(j);
      const b = p.mange ? [[0, y + .08, s * .12], [.12, y + .04, s * .15], [.18, y + .13, s * .05]] : p.dort ? [[0, y + .05, s * .12], [.1, y - .03, s * .14], [.17, .06, s * .08]] : p.coucou && s > 0 ? [[0, y + .08, .11], [.06, y + .1, .25], [.1, y + .27, .31]] : [[0, y + .08, s * .11], [.02 - s * m * .05, y - .02, s * .2], [.07 - s * m * .1, y - .11, s * .18]];
      g.add(tube(b, .032, c), bal(.046, .044, .042, f, ...b[2]));
    }
    if (p.mange) g.add(bal(.05, .055, .05, '#ff2140', .21, y + .13, 0), con(.035, .03, '#5aa04b', .21, y + .19, 0));
    const t = G(bal(.152, .142, .168, c), bal(.07, .062, .118, cr, .115, -.052, 0), bal(.05, .035, .1, cr, .11, .035, 0), bal(.03, .028, .036, f, .172, .0, 0)), o = '#ffd23c';
    for (const s of [1, -1]) {
      /* grands yeux jaunes, paupières moqueuses */
      if (p.dort) t.add(tour(box(.014, .014, .07, n, .15, .035, s * .065, .005), s * .2, 0, 0)); else t.add(bal(.03, .045, .043, o, .128, .038, s * .068, { roughness: .3 }), bal(.014, .026, .017, n, .155, .036, s * .062), bal(.007, .01, .009, '#ffffff', .167, .049, s * .056), tour(bal(.036, .02, .05, f, .13, .075, s * .07), s * -.42, 0, 0));
      /* longues oreilles pointues, l'une percée */
      t.add(tour(con(.062, .27, c, -.02, .055, s * .255), s * 1.22, 0, 0), tour(con(.036, .2, '#e58f7c', .024, .052, s * .235), s * 1.22, 0, 0)); if (s > 0) t.add(tour(tore(.022, .007, '#ffc94d', .0, .035, .33), .3, 0, 0));
      if (!p.mange) t.add(tour(con(.012, .034, '#fffbea', .176, -.052, s * .05), 0, 0, 0));
    }
    t.add(tube([[.158, -.05, -.085], [.182, -.078, -.03], [.18, -.074, .04], [.15, -.03, .098]], .008, n));
    for (let i = 0; i < 8; i++) t.add(tour(con(.03, .15 - Math.abs(i - 3.5) * .014, i % 2 ? n : '#4b6a22', -.02 + (i % 2) * .04, .16, (i - 3.5) * .028), (i - 3.5) * .15, 0, .25 - (i % 2) * .55));
    g.add(va(t, p.dort ? .1 : .03, y + (p.dort ? .15 : .26), 0)); if (p.dort) t.rotation.z = -.25;
    const q = [[-.1, .1, 0], [-.24, .1, 0], [-.31, .22, 0], [-.27, .35, 0], [-.22, .46, 0], [-.27, .57, 0], [-.37, .55, 0], [-.38, .46, 0]], courbe = new T.CatmullRomCurve3(q.map((a) => new T.Vector3(...a)));
    for (let i = 0; i <= 26; i++) { const v = courbe.getPoint(i / 26); g.add(bal(.036, .036, .036, i % 6 < 3 ? c : n, v.x, v.y, v.z)); } return g;
  },
  renard(p) {
    const c = '#e8772e', n = '#3a2623';
    return quatre({ L: .26, R: .125, J: .15, r: .035, corps: c, pattes: n, ventre: BLANC, cou: [.05, .1], couR: .075, tete: (q) => G(bal(.115, .1, .115, c), bal(.075, .055, .1, BLANC, .055, -.04, 0), tour(con(.052, .14, BLANC, .15, -.03, 0), 0, 0, -Math.PI / 2), bal(.022, .02, .022, n, .21, -.03, 0), yeux(.092, .025, .058, .025, q.dort), pointe(.05, .13, c, -.03, .12, .07, n)), queue: (q) => G(tour(cap(.075, .2, c, -.13, q.dort ? -.05 : .04, 0), 0, 0, -.4), tour(cap(.055, .06, BLANC, -.29, q.dort ? .02 : .11, 0), 0, 0, -.4)) }, p);
  },
  raton(p) {
    const c = '#8d8a90', n = '#2f2a30', q0 = rayures('#a9a5ab', n, 4, 14);
    return quatre({ L: .2, R: .145, J: .09, r: .038, corps: c, pattes: n, ventre: '#c9c4c6', cou: [.04, .07], couR: .09, tete: (q) => G(bal(.125, .108, .13, c), bal(.07, .05, .118, n, .07, .01, 0), bal(.06, .045, .06, BLANC, .105, -.035, 0), bal(.05, .03, .08, BLANC, .07, .06, 0), bal(.02, .018, .022, n, .165, -.02, 0), yeux(.128, .018, .058, .024, q.dort), oreille(.025, .05, .045, c, -.01, .1, .085, -.3, BLANC)), queue: () => tour(cap(.068, .22, q0, -.12, .06, 0), 0, 0, -.5) }, p);
  },
  cerf(p) {
    const c = '#b1713f', b = '#ecd9b4', bois = () => G(...[1, -1].map((s) => G(tube([[-.02, .08, .04 * s], [-.06, .2, .1 * s], [-.01, .33, .15 * s]], .015, b), tube([[-.055, .2, .1 * s], [.05, .26, .13 * s]], .012, b), tube([[-.04, .26, .125 * s], [-.12, .33, .16 * s]], .012, b))));
    return quatre({ L: .34, R: .14, J: .3, r: .032, corps: c, ventre: '#e6c49a', pattes: c, sabot: NOIR, cou: [.07, .2], couR: .068, tete: (q) => G(cap(.078, .1, c, .03, 0, 0, 1, .92), cap(.05, .03, '#e6c49a', .12, -.02, 0), bal(.02, .02, .024, NOIR, .18, -.005, 0), yeux(.06, .03, .062, .026, q.dort), oreille(.022, .035, .075, c, -.04, .055, .11, -.35, '#e6c49a'), bois()), queue: () => bal(.04, .06, .04, BLANC), dos: () => { const g = G(); seme(4); for (let i = 0; i < 12; i++) { const a = (alea() - .5) * 2; g.add(bal(.016, .016, .016, BLANC, (alea() - .5) * .4, Math.cos(a) * .135, Math.sin(a) * .135)); } return g; } }, p);
  },
  ours(p) { return ours('#7a4a2c', '#c99a6a', p); },
  zebre(p) {
    const m = rayures(BLANC, NOIR, 9, 7), m2 = rayures(BLANC, NOIR, 5, 12);
    return quatre({ L: .36, R: .165, J: .25, r: .042, corps: m, pattes: m2, sabot: NOIR, cou: [.08, .19], couR: .088, couC: m2, tete: (q) => G(cap(.088, .12, m2, .04, -.01, 0, 1, .92), cap(.066, .02, '#3a3032', .15, -.03, 0), yeux(.07, .035, .07, .028, q.dort), oreille(.025, .06, .03, BLANC, -.05, .1, .055, -.15, NOIR)), criniere: (g, a) => { for (let i = 0; i < 7; i++) { const k = i / 6; g.add(tour(box(.05, .09, .035, i % 2 ? BLANC : NOIR, a.bx + (a.tx - a.bx) * k - .1, a.by + (a.ty - a.by) * k + .07, 0, .01), 0, 0, .5)); } }, queue: queueFine(BLANC, NOIR) }, p);
  },
  girafe(p) {
    seme(8); const m = taches('#f4cf7b', '#a9642c', 26, 17, 27), c = '#f4cf7b', b = '#8a4f25';
    return quatre({ L: .3, R: .155, J: .42, r: .04, corps: m, pattes: c, sabot: b, cou: p.mange ? [.3, 0] : [.2, .62], couR: .072, couC: m, tete: (q) => G(cap(.075, .11, c, .04, 0, 0, 1, .95), cap(.058, .02, '#e8b98a', .13, -.02, 0), yeux(.07, .035, .066, .027, q.dort), oreille(.02, .03, .07, c, -.04, .045, .1, -.3), G(...[1, -1].map((s) => G(cyl(.012, .014, .09, c, -.01, .11, .035 * s), bal(.022, .022, .022, b, -.01, .16, .035 * s))))), criniere: (g, a) => { for (let i = 0; i < 9; i++) { const k = i / 8; g.add(box(.05, .06, .025, b, a.bx + (a.tx - a.bx) * k - .1, a.by + (a.ty - a.by) * k + .02, 0, .01)); } }, queue: queueFine(c, b) }, p);
  },
  elephant(p) {
    const c = '#8f97a8', d = '#7d8496', r = '#d9a6a6';
    return quatre({ L: .36, R: .27, J: .2, r: .09, corps: c, sabot: d, cou: [.06, .06], couR: .17, ecart: .56, tete: (q) => G(bal(.19, .2, .185, c), tube(q.mange ? [[.14, -.02, 0], [.28, -.1, 0], [.34, -.1, 0], [.36, .05, 0]] : [[.14, -.02, 0], [.27, -.1, 0], [.29, -.26, 0], [.37, -.31, 0]], .054, c), yeux(.155, .05, .1, .03, q.dort), G(...[1, -1].map((s) => G(tour(bal(.035, .19, .15, c, -.04, .02, .26 * s), 0, -.35 * s, 0), tour(bal(.02, .14, .11, r, -.015, .015, .265 * s), 0, -.35 * s, 0), tour(con(.03, .16, '#fff6e2', .2, -.13, .085 * s), 0, 0, -2.2))))), queue: queueFine(c, d, .22) }, p);
  },
  lion(p) {
    const c = '#e9ac4e', k = '#a4531f';
    return quatre({ L: .34, R: .16, J: .19, r: .05, corps: c, ventre: '#f6d9a0', cou: [.05, .13], couR: .1, tete: (q) => { const g = G(); for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283; g.add(bal(.07, .085, .085, i % 2 ? k : '#c06a2a', -.05, Math.sin(a) * .135, Math.cos(a) * .135)); } g.add(bal(.09, .16, .16, k, -.07, 0, 0), bal(.115, .115, .115, c, .02, 0, 0), bal(.07, .055, .075, '#f8e3b8', .1, -.04, 0), bal(.02, .02, .028, NOIR, .165, -.02, 0), yeux(.115, .035, .05, .026, q.dort), oreille(.025, .045, .045, c, 0, .12, .09, 0, k)); return g; }, queue: queueFine(c, k, .2) }, p);
  },
  manchot(p) {
    const n = '#2d3650', g = G(), y = p.dort ? .17 : .22, m = p.t != null ? Math.sin(p.t) : 0; const c = G(bal(.135, .2, .14, n, 0, y, 0), bal(.1, .17, .11, BLANC, .052, y - .015, 0), bal(.115, .11, .115, n, .01, y + .23, 0), bal(.06, .06, .09, BLANC, .075, y + .215, 0), bal(.05, .035, .1, '#ffc94d', .05, y + .13, 0), tour(con(.026, .08, '#f2932c', .15, y + .22, 0), 0, 0, -1.57), yeux(.108, y + .25, .05, .021, p.dort));
    for (const s of [1, -1]) c.add(tour(bal(.05, .13, .022, n, -.01, y + .02, s * .15), s * (p.mange ? -.7 : -.22 - m * s * .15), 0, 0)); c.rotation.x = m * .13; if (p.mange) c.rotation.z = -.16; g.add(c);
    for (const s of [1, -1]) g.add(bal(.07, .022, .045, '#f2932c', .05 + s * m * .05, .02, s * .06)); return g;
  },
  phoque(p) {
    const c = '#9db3c8', d = '#7f97ae', g = G(), s0 = p.t != null ? Math.sin(p.t) * .03 : 0, h = p.dort ? .13 : p.mange ? .34 : .27;
    seme(5); const b = tube([[-.42, .07, 0], [-.22, .11, 0], [.02, .15 + s0, 0], [.17, h * .8, 0]], .13, c); g.add(b, bal(.16, .13, .15, c, .02, .14, 0), bal(.12, .1, .125, '#c9d8e4', .1, .12, 0)); for (let i = 0; i < 9; i++) g.add(bal(.02, .012, .02, d, -.32 + alea() * .35, .225 - Math.abs(i - 4) * .004, (alea() - .5) * .14));
    g.add(va(G(bal(.13, .118, .125, c), bal(.06, .05, .075, '#dfe9f0', .1, -.03, 0), bal(.02, .018, .024, NOIR, .158, -.005, 0), yeux(.1, .03, .062, .032, p.dort)), .2, h + .03, 0)); if (p.mange) g.add(bal(.09, .09, .09, '#ff2140', .28, h + .26, 0));
    for (const s of [1, -1]) g.add(tour(bal(.11, .018, .055, d, .08, .03, s * .18), 0, s * -.8, 0), tour(bal(.11, .018, .045, d, -.5, .06 + s0, s * .05), 0, s * .4, 0)); return g;
  },
  renne(p) {
    const c = '#8b6a54', b = '#d9c3a0', bois = () => G(...[1, -1].map((s) => G(tube([[-.02, .08, .05 * s], [-.1, .2, .13 * s], [-.02, .36, .19 * s]], .02, b), tube([[-.08, .16, .1 * s], [.06, .22, .13 * s]], .015, b), tube([[-.07, .27, .16 * s], [-.17, .34, .19 * s]], .015, b))));
    return quatre({ L: .36, R: .17, J: .24, r: .045, corps: c, pattes: '#6b4f3e', sabot: NOIR, ventre: '#d8cbbd', cou: [.09, .14], couR: .1, couC: '#e9dfd2', tete: (q) => G(cap(.09, .11, c, .03, 0, 0, 1, .95), cap(.066, .02, '#d8cbbd', .13, -.02, 0), bal(.03, .03, .034, '#e2383b', .19, 0, 0), yeux(.075, .035, .072, .027, q.dort), oreille(.022, .035, .07, c, -.05, .05, .12, -.3), bois()), queue: () => bal(.05, .06, .045, BLANC) }, p);
  },
  polaire(p) { return ours('#f4f1ea', '#ffffff', p, '#dfe6ea'); },
  flamant(p) {
    const c = '#ff8fa8', d = '#f0607f', g = G(), y = p.dort ? .34 : .4, k = p.mange;
    g.add(cap(.105, .13, c, 0, y, 0, .92, .85), tour(bal(.15, .07, .05, d, -.05, y + .02, .085), 0, 0, .15), tour(bal(.15, .07, .05, d, -.05, y + .02, -.085), 0, 0, .15), tour(con(.06, .16, d, -.2, y + .02, 0), 0, 0, 1.4));
    const b = k ? [[.1, y, 0], [.23, y + .1, 0], [.27, y - .06, 0], [.25, .13, 0]] : p.dort ? [[.1, y, 0], [.2, y + .13, 0], [.08, y + .2, 0], [-.03, y + .14, 0]] : [[.1, y, 0], [.23, y + .08, 0], [.14, y + .22, 0], [.2, y + .37, 0]]; g.add(tube(b, .034, c));
    const t = G(bal(.066, .06, .056, c), tour(cap(.026, .07, '#ffe6df', .07, -.02, 0), 0, 0, -.7), bal(.034, .024, .024, NOIR, .115, -.07, 0), yeux(.035, .018, .046, .017, p.dort)); t.position.set(...b[3]); if (k) t.rotation.z = -1; if (p.dort) t.rotation.y = Math.PI; g.add(t);
    for (const s of p.dort ? [1] : [1, -1]) { const q = G(cyl(.013, .013, y - .06, d, 0, -(y - .06) / 2, 0), box(.09, .014, .06, d, .025, -(y - .06), 0)); q.position.set(0, y - .06, s * .045); if (p.t != null) q.rotation.z = Math.sin(p.t + (s > 0 ? 0 : 3.14)) * .42; g.add(q); } if (p.dort) g.add(tube([[0, y - .06, -.04], [.09, y - .18, -.04], [-.02, y - .2, -.01]], .013, d)); return g;
  },
  panda(p) { return ours(BLANC, BLANC, p, '#2b2627', true); },
  tigre(p) {
    const m = rayures('#f08a30', NOIR, 8, 5), c = '#f08a30';
    return quatre({ L: .38, R: .155, J: .18, r: .05, corps: m, pattes: c, cou: [.05, .1], couR: .1, couC: c, tete: (q) => G(bal(.135, .125, .14, c), bal(.075, .06, .1, BLANC, .09, -.045, 0), bal(.02, .02, .028, '#d9647a', .16, -.02, 0), yeux(.12, .03, .058, .027, q.dort), oreille(.025, .05, .048, c, -.01, .115, .09, 0, BLANC), G(...[-.05, 0, .05].map((z) => box(.05, .02, .016, NOIR, .075 - Math.abs(z) * .3, .115 - Math.abs(z) * .3, z, .006)), ...[1, -1].flatMap((s) => [box(.05, .016, .05, NOIR, .06, .01, .125 * s, .006), box(.05, .016, .05, NOIR, .05, -.035, .125 * s, .006)]))), queue: () => { const g = G(), q = new T.CatmullRomCurve3([[.05, 0, 0], [-.12, -.02, 0], [-.22, .1, 0], [-.2, .24, 0]].map((a) => new T.Vector3(...a))); for (let i = 0; i <= 18; i++) { const v = q.getPoint(i / 18); g.add(bal(.032, .032, .032, i % 5 > 2 ? NOIR : c, v.x, v.y, 0)); } return g; } }, p);
  },
  paresseux(p) {
    const c = '#a08a6b', f = '#efe0c2', n = '#5d4a38', g = G(), y = .16, m = p.t != null ? Math.sin(p.t) * .05 : 0; g.add(cap(.15, .16, c, -.02, y, 0, .95, 1)); for (const s of [1, -1]) { g.add(tube([[.1, y, s * .12], [.2 + m * s, .12, s * .2], [.3 + m * s, .04, s * .17]], .043, c), tube([[-.12, y, s * .12], [-.16 - m * s, .08, s * .2], [-.08 - m * s, .035, s * .22]], .045, c)); for (const d of [-.03, 0, .03]) g.add(tour(con(.011, .08, BLANC, .34 + m * s, .025, s * .17 + d, 6), 0, 0, -1.6)); }
    g.add(va(G(bal(.12, .115, .12, c), bal(.075, .085, .098, f, .06, -.01, 0), tour(bal(.02, .026, .045, n, .115, .012, .055), .5, 0, 0), tour(bal(.02, .026, .045, n, .115, .012, -.055), -.5, 0, 0), bal(.022, .02, .03, n, .138, -.03, 0), yeux(.132, .015, .045, .018, p.dort), joues(.12, -.045, .06)), .2, p.mange ? .22 : .3, 0)); g.add(tour(bal(.05, .012, .03, '#6ea84f', -.05, y + .145, .04), 0, .4, 0), tour(bal(.05, .012, .03, '#8cc063', .0, y + .15, -.04), 0, -.5, 0)); return g;
  },
};
function ours(c, museau, p, pattes, panda) {
  return quatre({ L: .27, R: .215, J: .13, r: .07, corps: c, pattes: pattes || c, cou: [.05, .1], couR: .15, dos: panda ? () => bal(.13, .222, .222, pattes, .16, 0, 0) : null, tete: (q) => G(bal(.16, .15, .165, c), bal(.075, .06, .08, museau, .13, -.04, 0), bal(.022, .022, .032, NOIR, .2, -.015, 0), panda && G(...[1, -1].map((s) => tour(bal(.03, .056, .042, pattes, .125, .03, .068 * s), .5 * s, 0, 0))), yeux(panda ? .15 : .137, .035, .064, .026, q.dort), oreille(.03, .055, .055, panda ? pattes : c, -.02, .135, .115, 0, panda ? null : museau)), queue: () => bal(.05, .05, .05, panda ? pattes : c) }, p);
}

/* visiteurs et soigneurs. o : peau, cheveux, haut, bas, coiffure, chapeau, enfant */
const GENS = [
  { peau: '#f3c9a5', chev: '#5b3520', haut: '#ff2140', bas: '#2f3a55', coif: 'court' }, { peau: '#8d5a3b', chev: '#1f1613', haut: '#ffc94d', bas: '#e9e2d6', coif: 'chignon' },
  { peau: '#e8b48c', chev: '#d9a441', haut: '#4c9fd8', bas: '#7a4a2c', coif: 'long', sac: '#ff2140' }, { peau: '#c98d62', chev: '#2a1a14', haut: '#f7f2ea', bas: '#3f7a52', coif: 'court', chapeau: '#e9d29a' },
  { peau: '#f6d3b4', chev: '#b8b2ad', haut: '#7c5aa8', bas: '#4a4550', coif: 'court', lunettes: true }, { peau: '#6e4430', chev: '#15100f', haut: '#ff8a3c', bas: '#37508a', coif: 'court', enfant: true, ballon: '#ff2140' },
  { peau: '#f3c9a5', chev: '#c4532a', haut: '#58b98c', bas: '#f7f2ea', coif: 'couettes', enfant: true }, { peau: '#e0a67c', chev: '#3a241a', haut: '#ffb6c4', bas: '#8a3550', coif: 'long', enfant: true, ballon: '#4c9fd8' },
];
export const EQUIPE = { soigneur: { peau: '#f3c9a5', chev: '#5b3520', haut: '#5f8f4a', bas: '#4f6e3c', coif: 'court', chapeau: '#d9b26a', seau: '#c7ccd2' }, jardinier: { peau: '#8d5a3b', chev: '#1f1613', haut: '#e2383b', bas: '#3d5f9c', coif: 'chignon', chapeau: '#f0d592', outil: true }, balayeur: { peau: '#e8b48c', chev: '#2a1a14', haut: '#ff9d2e', bas: '#5a5560', coif: 'court', balai: true } };
export function gens(o, t) {
  const k = o.enfant ? .76 : 1, m = t == null ? 0 : Math.sin(t), g = G(), h = .17;
  for (const s of [1, -1]) { const j = G(cyl(.036, .033, h, o.bas, 0, -h / 2, 0), bal(.055, .026, .036, '#3a2c2a', .014, -h, 0)); j.position.set(0, h + .015, s * .042); j.rotation.z = m * s * .6; g.add(j); const b = G(tube([[0, 0, 0], [.012, -.08, s * .018], [.03, -.15, s * .014]], .025, o.haut), bal(.028, .028, .028, o.peau, .034, -.17, s * .014)); b.position.set(0, .36, s * .09); b.rotation.z = -m * s * .6; g.add(b); if (s === 1 && o.seau) b.add(cyl(.05, .04, .07, o.seau, .035, -.23, .014)); if (s === 1 && (o.balai || o.outil)) b.add(tour(cyl(.01, .01, .5, '#a9743f', .05, -.1, .01), 0, 0, -.1), box(.03, .09, .1, o.balai ? '#e9c46a' : '#8a9099', .075, -.36, .01)); }
  g.add(cap2(.082, .12, o.haut, .29), bal(.088, .05, .082, o.bas, 0, .195, 0));
  const y = .5; g.add(bal(.105, .11, .105, o.peau, 0, y, 0), oeil(.097, y + .005, .038, .017), oeil(.097, y + .005, -.038, .017), joues(.094, y - .03, .056), bal(.112, .1, .115, o.chev, -.022, y + .035, 0));
  if (o.coif === 'long') g.add(bal(.07, .13, .105, o.chev, -.07, y - .06, 0)); if (o.coif === 'chignon') g.add(bal(.05, .05, .05, o.chev, -.06, y + .15, 0)); if (o.coif === 'couettes') for (const s of [1, -1]) g.add(bal(.035, .075, .035, o.chev, -.03, y - .02, s * .13));
  if (o.chapeau) g.add(cyl(.17, .175, .018, o.chapeau, 0, y + .085, 0, 24), cyl(.085, .1, .08, o.chapeau, 0, y + .13, 0, 20), cyl(.101, .104, .025, '#ff2140', 0, y + .105, 0, 20)); if (o.lunettes) for (const s of [1, -1]) g.add(tour(tore(.028, .006, NOIR, .108, y + .005, s * .038), 0, 1.57, 0)); if (o.sac) g.add(box(.07, .13, .12, o.sac, -.1, .3, 0, .03));
  if (o.ballon) g.add(tube([[.03, .22, -.1], [-.02, .5, -.14], [0, .78, -.12]], .004, '#e9e2d6'), bal(.09, .11, .09, o.ballon, 0, .88, -.12, { roughness: .35 }), con(.02, .03, o.ballon, 0, .77, -.12)); g.scale.setScalar(k); return g;
}
const cap2 = (r, l, c, y) => { const m = cap(r, l, c, 0, y, 0); m.rotation.z = Math.PI / 2; m.scale.set(1, .92, 1.02); return m; };
export { GENS, oeil };
