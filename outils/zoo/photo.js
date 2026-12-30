/* Photographie chaque modèle sous l'angle du jeu et range les photos dans de grandes planches. Lancé par photo.mjs. */
import { T, G } from './base.js'; import { ANIMAUX, EQUIPE, GENS, gens } from './animaux.js'; import * as D from './decors.js';
let N = 0; const U = 45.2548, SS = 4;   // U : pixels du jeu par unité ; SS : finesse de la photo avant réduction ; rendu final deux fois plus fin que le jeu
const R = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.outputColorSpace = T.SRGBColorSpace;
const S = new T.Scene(), soleil = new T.DirectionalLight('#fff1d6', 2.7), ciel = new T.HemisphereLight('#eaf4ff', '#b89a7a', 1.75), appoint = new T.DirectionalLight('#cfe0ff', .5);
soleil.castShadow = true; soleil.shadow.mapSize.set(2048, 2048); soleil.shadow.radius = 5; soleil.shadow.bias = -.0006; soleil.shadow.normalBias = .015; S.add(ciel, soleil, soleil.target, appoint); appoint.position.set(-3, 2, 5);
const sol = new T.Mesh(new T.PlaneGeometry(30, 30), new T.ShadowMaterial({ opacity: .3, color: '#1c1230' })); sol.rotation.x = -Math.PI / 2; sol.receiveShadow = true; S.add(sol);
const cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 60);
function photo(m, { rot = 0, ombre = true, haut = 0, portee = 2.6, k = 1 } = {}) {
  const demi = N / 2 / (U * SS * k); Object.assign(cam, { left: -demi, right: demi, top: demi, bottom: -demi }); cam.updateProjectionMatrix();
  cam.position.set(12.247, 10 + haut, 12.247); cam.lookAt(0, haut, 0);   // 30° de haut : une case fait deux fois plus large que haute
  soleil.position.set(-3.2, 8, 3.6); Object.assign(soleil.shadow.camera, { left: -portee, right: portee, top: portee, bottom: -portee, near: .1, far: 20 }); soleil.shadow.camera.updateProjectionMatrix();
  sol.visible = ombre; const g = G(m); g.rotation.y = rot; S.add(g); R.render(S, cam); S.remove(g);
  const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(R.domElement, 0, 0);
  const d = x.getImageData(0, 0, N, N).data; let a = N, b = N, e = 0, f = 0; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (d[(j * N + i) * 4 + 3] > 10) { if (i < a) a = i; if (i > e) e = i; if (j < b) b = j; if (j > f) f = j; }
  a &= ~1; b &= ~1; const w = Math.ceil((e - a + 1) / 2) + 1, h = Math.ceil((f - b + 1) / 2) + 1, o = document.createElement('canvas'); o.width = w; o.height = h; const y = o.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(c, a, b, w * 2, h * 2, 0, 0, w, h);
  const vert = haut * Math.cos(Math.PI / 6) * U * SS * k; return { c: o, w, h, x: (N / 2 - a) / 2, y: (N / 2 + vert - b) / 2 };
}
/* planches : { nom: { cle: photo } } */
const AV = 0, AR = Math.PI / 2;   // vers +x (bas droite) ; vers -y du jeu (haut droite)
const PL = { base: {}, animaux: {}, batiments: {} }, met = (p, k, m, o) => { PL[p][k] = photo(m, o); };
const bete = (id, f) => { for (const [s, rot] of [['a', AV], ['r', AR]]) { met('animaux', `${id}_${s}0`, f({ t: null }), { rot, ombre: false }); for (let i = 0; i < 4; i++) met('animaux', `${id}_${s}${i + 1}`, f({ t: i * Math.PI / 2 + .4 }), { rot, ombre: false }); met('animaux', `${id}_${s}m`, f({ t: null, mange: 1 }), { rot, ombre: false }); } met('animaux', `${id}_ad`, f({ t: null, dort: 1 }), { rot: AV, ombre: false }); };
window.fait = async (quoi) => {
  N = quoi === 'batiments' ? 1300 : quoi === 'base' ? 720 : 560; R.setSize(N, N); const veut = (x) => x === quoi;
  await document.fonts.load('900 40px "Big Shoulders Display"');
  if (veut('animaux')) for (const [id, f] of Object.entries(ANIMAUX)) bete(id, f);
  if (veut('base')) {
    const marche = (id, o) => { for (const [s, rot] of [['a', AV], ['r', AR]]) for (let i = 0; i < 5; i++) met('base', `${id}_${s}${i}`, gens(o, i ? i * Math.PI / 2 + .4 : null), { rot, ombre: false }); };
    GENS.forEach((o, i) => marche('gens' + i, o)); for (const [id, o] of Object.entries(EQUIPE)) marche(id, o);
    for (const [id, f] of Object.entries(D.OBJETS)) met('base', 'o_' + id, f(), { ombre: false, k: 1.75 });
    for (const [id, f] of Object.entries(D.CULTURES)) if (id === 'pousse') met('base', 'c_pousse', f()); else for (const a of [0, 1]) met('base', `c_${id}${a}`, f(a), { haut: .3 });
    for (const [id, f] of Object.entries(D.DECOS)) met('base', 'd_' + id, f(), { haut: .5 });
    met('base', 'auge0', D.auge(0)); met('base', 'auge1', D.auge(1)); met('base', 'jouets', D.jouets());
    for (const [s, rot] of [['a', AV], ['r', AR]]) { met('base', 'loco_' + s, D.TRAIN.loco(), { rot }); for (const i of [0, 1, 2]) met('base', `wagon${i}_${s}`, D.TRAIN.wagon(i), { rot }); }
    met('base', 'titou', ANIMAUX.titou({ t: null, coucou: 1 }), { rot: -.6, ombre: false, k: 3.4, haut: .32 }); met('base', 'titou_dort', ANIMAUX.titou({ t: null, dort: 1 }), { rot: -.6, ombre: false, k: 3, haut: .2 }); met('base', 'titou_mange', ANIMAUX.titou({ t: null, mange: 1 }), { rot: -.6, ombre: false, k: 3.2, haut: .3 });
  }
  if (veut('batiments')) {
    const B = { portee: 3.2, haut: .8 }; for (const [id, [n, f]] of Object.entries(D.BATIMENTS)) if (id === 'moulin') for (let i = 0; i < 5; i++) met('batiments', 'moulin' + i, f(i * Math.PI / 10), B); else if (id === 'roue') for (let i = 0; i < 5; i++) met('batiments', 'roue' + i, f(i * Math.PI / 30), B); else if (id === 'manege') for (let i = 0; i < 5; i++) met('batiments', 'manege' + i, f(-i * Math.PI / 15), B); else met('batiments', id, f(), B);
    met('batiments', 'portail', D.portail(), B); for (const id of Object.keys(D.REGIONS)) { met('batiments', 'sol_' + id, D.enclosSol(id), { ombre: false }); met('batiments', 'fond_' + id, D.enclosFond(id), { portee: 3.6, haut: .3 }); met('batiments', 'devant_' + id, D.enclosDevant(id), { portee: 3.6 }); }
  }
  /* rangement par étagères */
  const plan = {}, sorties = []; for (const [nom, ps] of Object.entries(PL)) {
    const l = Object.entries(ps).sort((a, b) => b[1].h - a[1].h); if (!l.length) continue; const W = 2048; let n = 0; const pages = []; let x = 0, y = 0, h = 0, page = [];
    for (const [k, p] of l) { if (x + p.w + 2 > W) { x = 0; y += h + 2; h = 0; } if (y + p.h > 1024) { pages.push([page, y]); page = []; x = y = h = 0; } page.push([k, p, x, y]); x += p.w + 2; h = Math.max(h, p.h); } pages.push([page, y + h]);
    for (const [pg, H] of pages) { const id = nom + (n++ || ''), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); for (const [k, p, px, py] of pg) { g.drawImage(p.c, px, py); (plan[id] ||= {})[k] = [px, py, p.w, p.h, +p.x.toFixed(1), +p.y.toFixed(1)]; } sorties.push([id, c.toDataURL('image/webp', .9), W, H]); }
  } return { plan, sorties };
};
window.pret = true;
