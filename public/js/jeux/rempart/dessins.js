/* Les dessins des tours et des ennemis : des formes simples, en rouge, noir, blanc et métal. Une forme = [tracé, remplissage, { trait, large, pointille, voile }].
   Le pied est en 0,0 et le dessin monte. Sert aux images du jeu (peins) et aux boutons (icone). */
const NO = '#0a0507', R = '#ff2140', ME = '#d9dbe4', MO = '#8e92a3', AC = '#2b2e3b', AS = '#11131b', BL = '#ece7ea';
const P = (d, f, o) => [d, f, o], L = (d, trait, large, pointille) => [d, null, { trait, large, pointille }], C = (x, y, r, f) => [`M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`, f];
const yeux = (x, y, s = 6, g = 6, c = R) => P(`M${x - g - s} ${y}h${s}v${s}h${-s}zM${x + g} ${y}h${s}v${s}h${-s}z`, c);
const socle = [P('M-28-14H28V0H-28Z', MO), P('M-28-26H28V-14H-28Z', ME)];
export const FORMES = {
  viseur: [...socle, P('M-7-40H7V-20H-7Z', AC), C(0, -54, 20, NO), C(0, -54, 15, R), C(0, -54, 9, NO), P('M-2-80H2V-66H-2ZM-2-42H2V-30H-2ZM-26-56H-12V-52H-26ZM12-56H26V-52H12Z', NO), C(0, -54, 3.5, '#fff')],
  enceinte: [...socle, P('M-22-84H22V-20H-22Z', AC), P('M12-84H22V-20H12Z', AS), C(-4, -40, 13, ME), C(-4, -40, 7, R), C(-4, -68, 8, ME), C(-4, -68, 4, NO)],
  ventilo: [...socle, P('M-4-36H4V-20H-4Z', AC), C(0, -58, 26, AC), C(0, -58, 21, ME), P('M0-58L-6-78L8-78ZM0-58L20-64L18-48ZM0-58L4-38L-12-42ZM0-58L-20-54L-16-68Z', NO), C(0, -58, 5, R)],
  rallonge: [...socle, P('M-20-44H20V-22H-20Z', AC), P('M-14-36h6v8h-6zM8-36h6v8h-6z', NO), P('M-10-72H10V-44H-10Z', MO), P('M-7-86h4v16h-4zM3-86h4v16h-4z', ME), L('M-20-70L-28-82L-20-86L-28-98M20-70L28-82L20-86L28-98', R, 4)],
  neon: [...socle, P('M-22-34H22V-20H-22Z', AC), P('M-8-88H8V-34H-8Z', R), P('M-3-88H3V-34H-3Z', '#ffd6db'), P('M-12-94H12V-84H-12ZM-12-40H12V-32H-12Z', AC)],
  colis: [...socle, P('M-16-32L18-52L24-42L-10-22Z', AC), P('M-26-86L4-94L14-60L-16-52Z', '#b98a5e'), P('M-14-89L-7-91L3-57L-4-55Z', BL), P('M4-94L14-60L20-66L10-98Z', '#8f6641')],
  modo: [...socle, P('M-18-20V-52L0-62L18-52V-20Z', AC), P('M0-62L18-52V-20H0Z', AS), P('M-24-66H-8L6-88H14V-46H6L-8-54H-24Z', R), P('M20-76L30-82V-78L20-72ZM20-68H32V-64H20ZM20-60L30-54V-58L20-64Z', '#fff')],
  relais: [...socle, P('M-3-78H3V-20H-3Z', MO), P('M-14-26L-3-50V-40L-8-26ZM14-26L3-50V-40L8-26Z', MO), C(0, -80, 8, R), L('M-14-94A20 20 0 0 0-14-66M14-94A20 20 0 0 1 14-66', '#fff', 4), L('M-22-102A32 32 0 0 0-22-58M22-102A32 32 0 0 1 22-58', '#fff', 4)],
  canon: [P('M-34-20L-22-32H22L34-20V8L22 20H-22L-34 8Z', MO), P('M-34-26L-22-38H22L34-26V2L22 14H-22L-34 2Z', ME), C(0, -12, 17, AC), C(0, -12, 9, R)],
  spam: [P('M-22-34H22V0H-22Z', NO), L('M-20-31L0-14L20-31', BL, 4), yeux(0, -12, 6, 5)],
  bot: [P('M-20 0L-14-32H14L20 0L0-8Z', NO), P('M-2-44h4v12h-4z', NO), C(0, -45, 4, R), P('M-12-25H12V-17H-12Z', R), P('M-30-22h9v4h-9zM-34-13h11v4h-11z', BL, { voile: .6 })],
  lag: [P('M-46-30h8v22h-8z', NO, { voile: .35 }), P('M-34-34h10v28h-10z', NO, { voile: .6 }), P('M-20-40H20V0H-20Z', NO), yeux(0, -30, 7, 3), P('M-12-12h5v5h-5zM-3-12h5v5h-5zM6-12h5v5h-5z', BL)],
  pub: [P('M-28-46H28V0H-28Z', NO), P('M-28-46H28V-34H-28Z', '#b9bccb'), L('M17-43.5L23-36.5M23-43.5L17-36.5', NO, 3), yeux(0, -26, 7, 5), P('M-14-10H14V-5H-14Z', R)],
  mini: [P('M-18-30H18V0H-18Z', NO), P('M-18-30H18V-22H-18Z', '#b9bccb'), yeux(0, -15, 6, 3)],
  troll: [P('M-26 0V-30L-34-56L-16-44H16L34-56L26-30V0Z', NO), yeux(0, -34, 8, 5), P('M-16-18H16L10-6H-10Z', BL), P('M-6-18h2v12h-2zM4-18h2v12h-2z', NO)],
  invisible: [P('M-20 0V-30Q-20-50 0-50Q20-50 20-30V0L10-7L0 0L-10-7Z', NO, { voile: .35 }), L('M-20 0V-30Q-20-50 0-50Q20-50 20-30V0L10-7L0 0L-10-7Z', BL, 3, [6, 5]), yeux(0, -32, 6, 4)],
  maj: [C(0, -26, 28, NO), L('M-16-26A16 16 0 0 1 12-37M16-26A16 16 0 0 1-12-15', BL, 5), P('M8-46L20-36L6-31ZM-8-6L-20-16L-6-21Z', BL), yeux(0, -29, 5, 2)],
  cheval: [P('M-26-8L-20-34L-8-40L-2-60L6-68L10-60L28-50L26-40L10-42L22-28L24-8Z', NO), P('M-30-8H28V-2H-30Z', '#8f6641'), C(-18, 0, 7, ME), C(16, 0, 7, ME), P('M4-56h7v6h-7z', R), L('M-16-30L-10-10M-4-34L0-10M10-28L12-10', '#4a3140', 3)],
  captcha: [P('M-27-50H27V0H-27Z', NO), P('M-20-43H-4V-27H-20Z', BL), L('M-17-35L-13-31L-7-40', R, 4), yeux(12, -40, 5, 2), P('M-20-19H20V-14H-20ZM-20-10H8V-5H-20Z', '#6d7184')],
  pirate: [P('M-24 0V-28Q-24-54 0-60Q24-54 24-28V0Z', NO), P('M-15-26Q-15-44 0-46Q15-44 15-26V-14H-15Z', '#2a1219'), yeux(0, -32, 7, 3), P('M-18-12H18V0H-18Z', AC), L('M-10-8L-5-5L-10-2M-1-2H8', R, 3)],
  lundi: [P('M-30-6L-20-22L-8-14L-18 2ZM30-6L20-22L8-14L18 2Z', NO), P('M-44-84L-20-104L-10-90L-36-70ZM44-84L20-104L10-90L36-70Z', R), C(0, -50, 42, NO), C(0, -50, 33, BL), P('M-22-66L-6-58V-50L-22-56ZM22-66L6-58V-50L22-56Z', NO), P('M-14-34H14V-28H-14Z', NO), P('M-2-80h4v8h-4z', R)],
  serveur: [P('M-34-104H34V0H-34Z', ME), P('M18-104H34V0H18Z', MO), P('M-26-58H12V-46H-26ZM-26-40H12V-28H-26ZM-26-22H12V-10H-26Z', AS), P('M-22-54h6v4h-6zM-22-36h6v4h-6zM-22-18h6v4h-6z', R), P('M-26-98H12V-64H-26Z', NO), L('M-14-88V-92H0V-82H-7V-76', R, 5), P('M-10-73h5v4h-5z', R)],
  beku: [P('M-24-74L-16-84H16L24-74V-46L14-38H-14L-24-46Z', BL), P('M-18-70H18V-50H-18Z', NO), P('M-11-64h7v7h-7zM4-64h7v7h-7z', R), P('M-30-70H-24V-52H-30ZM24-70H30V-52H24ZM-24-88H24V-82H-24Z', R), P('M-18-36H18L14-12H-14Z', R), P('M-14-10H-4V0H-14ZM4-10H14V0H4Z', AC)],
  reparer: [P('M-12-8L14-44L22-38L-4-2Z', MO), P('M-6-62L26-40L32-52L4-74Z', '#fff')],
  eclair: [P('M6-70L-20-30H-4L-8 0L20-42H4Z', '#fff')], colere: [P('M0-66Q26-40 20-16Q14 0 0 0Q-16 0-20-18Q-22-32-10-42Q-10-30-2-28Q4-44 0-66Z', '#fff')],
  piece: [C(0, -28, 26, '#ffd6db'), C(0, -28, 19, R), P('M-3-40H3V-16H-3Z', '#ffd6db')],
};
/* le cadre utile de chaque dessin : [gauche, haut, côté] */
const CADRES = { viseur: [-42, -83, 85], enceinte: [-45, -87, 89], ventilo: [-45, -87, 89], rallonge: [-51, -101, 103], neon: [-49, -97, 99], colis: [-50, -100, 102], modo: [-47, -91, 93], relais: [-55, -107, 109], canon: [-38, -43, 76], spam: [-26, -43, 52], bot: [-35, -51, 60], lag: [-48, -56, 70], pub: [-31, -54, 62], mini: [-24, -39, 48], troll: [-36, -64, 72], invisible: [-29, -55, 58], maj: [-32, -58, 64], cheval: [-37, -69, 78], captcha: [-30, -55, 60], pirate: [-32, -62, 64], lundi: [-54, -107, 110], serveur: [-54, -107, 110], beku: [-46, -91, 93], reparer: [-31, -76, 78], eclair: [-36, -71, 72], colere: [-34, -67, 68], piece: [-28, -56, 56] };
const svgForme = ([d, f, o = {}]) => `<path d="${d}" fill="${f || 'none'}"${o.trait ? ` stroke="${o.trait}" stroke-width="${o.large}"` : ''}${o.pointille ? ` stroke-dasharray="${o.pointille}"` : ''}${o.voile ? ` opacity="${o.voile}"` : ''}/>`;
export const icone = (k, rem = 3) => { const [x, y, c] = CADRES[k]; return `<svg viewBox="${x} ${y} ${c} ${c}" style="width:${rem}rem;height:${rem}rem" aria-hidden="true">${FORMES[k].map(svgForme).join('')}</svg>`; };
export function peins(ctx, k) {
  for (const [d, f, o = {}] of FORMES[k]) { const t = new Path2D(d); ctx.globalAlpha = o.voile || 1; if (f) { ctx.fillStyle = f; ctx.fill(t); } if (o.trait) { ctx.strokeStyle = o.trait; ctx.lineWidth = o.large; ctx.setLineDash(o.pointille || []); ctx.stroke(t); ctx.setLineDash([]); } }
  ctx.globalAlpha = 1;
}
/* une image toute prête, à la bonne taille : dessiner une image coûte bien moins cher que ses tracés */
const PRETES = new Map();
/* eclat : la même image, toute blanche, posée un instant par-dessus un ennemi touché */
export function image(k, echelle, eclat) {
  const cle = k + echelle.toFixed(3) + (eclat ? '!' : ''); let i = PRETES.get(cle); if (i) return i; if (PRETES.size > 220) PRETES.clear();
  const c = document.createElement('canvas'), l = Math.ceil(120 * echelle), h = Math.ceil(136 * echelle); c.width = l; c.height = h; const x = c.getContext('2d'); x.scale(echelle, echelle); x.translate(60, 112); peins(x, k); if (eclat) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, l, h); }
  PRETES.set(cle, i = { c, dx: 60 * echelle, dy: 112 * echelle }); return i;
}
