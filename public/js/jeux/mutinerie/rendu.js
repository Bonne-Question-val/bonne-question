/* Dessine la map et les robots. La map est une image ; une seconde image (…-z.png) dit, pour chaque pixel, à quelle profondeur se trouve ce qu'on y voit :
   un robot passe donc derrière un mur ou une armoire sans rien recalculer. Les robots sont photographiés une fois sous huit angles, puis collés. */
import { T, prepare, robot } from './robots.js';
import { tenueValable } from './tenues.js';

export const CO = Math.cos(Math.PI / 5), SI = Math.sin(Math.PI / 5);   // vue inclinée de 36°
const PETIT = globalThis.matchMedia?.('(pointer:coarse)').matches ? .625 : 1;   // sur un téléphone, des photos plus petites : deux fois et demie moins de mémoire
const CL = 200 * PETIT, CH = 232 * PETIT, ECH = 64 * PETIT, PIED = 40 * PETIT, PAS = 12, POSES = PAS + 2, KO = PAS + 1, TAILLE = .8, MINI = .5;   // une photo de robot : largeur, hauteur, pixels par unité, hauteur des pieds

/* ---- le photographe */
let rd = null, scene, cam, attente = [], rangees = []; const planches = new Map();   // rangees : les photos prêtes à partir vers la carte graphique
function studio() {
  rd = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); rd.setSize(CL, CH, false); rd.autoClear = false;
  scene = new T.Scene(); scene.add(new T.HemisphereLight('#ffffff', '#4a2630', 1.5)); const d = new T.DirectionalLight('#ffffff', 2); d.position.set(-3, 7, 4); scene.add(d); const e = new T.DirectionalLight('#ff5a6c', .7); e.position.set(5, 3, -4); scene.add(e);
  cam = new T.OrthographicCamera(-CL / 2 / ECH, CL / 2 / ECH, (CH - PIED) / ECH, -PIED / ECH, -50, 50); cam.position.set(0, 10 * CO, 10 * SI); cam.lookAt(0, 0, 0);
}
const cle = (t) => JSON.stringify(tenueValable(t));
/* rend la planche d'une tenue ; elle se remplit pose après pose, une par image, pour ne jamais bloquer le jeu. Les photos ne sont gardées en grand que sur la carte graphique ; p.c en est une copie réduite, pour les caméras */
export function planche(tenue) {
  const k = cle(tenue); if (planches.has(k)) return planches.get(k);
  const c = document.createElement('canvas'); c.width = CL * 8 * MINI; c.height = CH * POSES * MINI; const p = { c, g: c.getContext('2d'), fait: 0, la: [], tenue: tenueValable(tenue) }; planches.set(k, p); attente.push(p); return p;
}
/* la carte graphique a redémarré : ses photos sont perdues, on les refait */
function refais() { rangees = []; rang = null; attente = [...planches.values()]; for (const p of attente) { p.fait = 0; p.la = []; } }
/* la pose à montrer : la plus proche déjà photographiée, ou -1 */
const prete = (p, pose) => pose === 'ko' ? p.la[KO] ? KO : -1 : p.la[pose] ? pose : pose && p.la[pose - 1] ? pose - 1 : p.la[0] ? 0 : -1;
/* où en est la marche après tant de mètres : 0 immobile, 1 à PAS */
export const foulee = (metres) => 1 + Math.floor(metres / 1.7 * PAS) % PAS;
/* dessine un robot dans un canevas ordinaire */
export function copie(g, tenue, pose, col, x, y, w, h) { const p = planche(tenue), n = prete(p, pose); if (n >= 0) g.drawImage(p.c, col * CL * MINI, n * CH * MINI, CL * MINI, CH * MINI, x, y, w, h); }
/* ne garde que les tenues portées en ce moment : une planche pèse lourd */
export function trie(tenues, sc) { const la = new Set(tenues.map(cle)); for (const [k, p] of planches) if (!la.has(k)) { planches.delete(k); attente = attente.filter((q) => q !== p); rangees = rangees.filter((q) => q.p !== p); if (rang?.p === p) { rang.tilt.traverse((o) => o.geometry?.dispose()); rang = null; } sc.oublie(p); p.c.width = p.c.height = 0; } }
/* poses : 0 immobile, 1 à PAS un pas de marche (une photo sur deux d'abord, pour que tout le monde marche vite), puis une rangée spéciale : en panne, visage de mutin, joie, puis un portrait.
   Une rangée se fait d'un coup sur une carte graphique normale, et photo par photo, avec des pauses, sur un ordinateur lent. */
const COUCHE = .72, SPECIALES = [{ etat: 'ko', taille: TAILLE * COUCHE, x: -.42, z: -.45 }, { etat: 'mutin' }, { etat: 'joie' }, { etat: 'ko' }]; let rang = null, libre = 0; const ORDRE = [0, ...Array.from({ length: PAS / 2 }, (_, i) => 2 * i + 1), KO, ...Array.from({ length: PAS / 2 }, (_, i) => 2 * i + 2)];
let cout = 0;   // temps moyen d'une photo, en ms : au-dessus de 5, on se passe des poses intermédiaires, la partie passe avant
export function developpe() {
  const debut = performance.now(); if (!attente.length && !photos.length || debut < libre) return false; if (!rd) studio();
  if (rd.getContext().isContextLost()) { if (rang) rang.i = 0; return false; }
  prepare(rd); if (photos.length) { do { const [c, tenue] = photos.shift(); if (c.isConnected) colle(c, vignette(tenue)); } while (photos.length && performance.now() - debut < 8); return repose(debut); }
  if (!rang) { const p = attente.reduce((a, b) => b.fait < a.fait ? b : a), tilt = new T.Group(), n = ORDRE[p.fait], c = document.createElement('canvas'); c.width = CL * 8; c.height = CH; rang = { p, tilt, n, c, x: c.getContext('2d'), i: 0, g: n !== KO ? robot(tilt, p.tenue, { taille: TAILLE, tourne: 0, pas: n ? (n - 1) / PAS : null }) : null }; }
  const { p, tilt, g, n } = rang, total = g ? 8 : SPECIALES.length; scene.add(tilt); rd.setClearColor(0, 0);
  do {
    const d0 = performance.now(), i = rang.i++; let o = null; tilt.rotation.x = -.42; if (g) g.rotation.y = i * Math.PI / 4; else { o = robot(tilt, p.tenue, { taille: TAILLE, tourne: i === 1 ? .3 : 0, ...SPECIALES[i] }); if (!i || i === 3) tilt.rotation.x = 0; }
    rd.clear(); rd.render(scene, cam); rang.x.clearRect(i * CL, 0, CL, CH); rang.x.drawImage(rd.domElement, i * CL, 0); if (o) { tilt.remove(o); o.traverse((q) => q.geometry?.dispose()); } cout += (performance.now() - d0 - cout) * .1;
  } while (rang.i < total && performance.now() - debut < 8);
  scene.remove(tilt);
  if (rang.i >= total) { tilt.traverse((o) => o.geometry?.dispose()); rangees.push({ p, n, c: rang.c }); p.g.clearRect(0, n * CH * MINI, CL * 8 * MINI, CH * MINI); p.g.drawImage(rang.c, 0, n * CH * MINI, CL * 8 * MINI, CH * MINI); p.la[n] = 1; rang = null; p.fait++; if (p.fait >= (cout > 5 ? PAS / 2 + 2 : POSES)) attente = attente.filter((q) => q !== p); }
  return repose(debut);
}
/* sur un ordinateur lent, autant de repos que de travail : les clics passent entre deux photos */
function repose(debut) { const fin = performance.now(); if (fin - debut > 12) libre = fin + (fin - debut); return true; }

/* la photo d'une tenue, une seule, pour les choix du vestiaire */
const vignettes = new Map(), photos = [], colle = (c, s) => c.getContext('2d').drawImage(s, 0, 0);
export function vignette(tenue) { const k = cle(tenue); if (vignettes.has(k)) return vignettes.get(k); if (!rd) studio(); prepare(rd); const c = document.createElement('canvas'); c.width = CL; c.height = CH; const g = robot(scene, tenueValable(tenue), { taille: TAILLE, tourne: .35 }); rd.setClearColor(0, 0); rd.clear(); g.rotation.x = -.42; rd.render(scene, cam); c.getContext('2d').drawImage(rd.domElement, 0, 0); scene.remove(g); g.traverse((o) => o.geometry?.dispose()); vignettes.set(k, c); return c; }
/* met la photo dans un canevas de la page : tout de suite si elle existe, sinon à son tour, sans bloquer le jeu */
export function photographie(c, tenue) { c.width = CL; c.height = CH; const s = vignettes.get(cle(tenue)); if (s) colle(c, s); else photos.push([c, tenue]); }

/* une vue libre d'un robot, pour le vestiaire : tourne et montre la tenue de près. Elle se garde d'une ouverture à l'autre : la préparer est long */
export function cabine(canvas) {
  let L = 0, H = 0, piece = null; const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }), s = new T.Scene(), c = new T.OrthographicCamera(-1.75, 1.75, 2.1, -2.1, -20, 20); r.shadowMap.enabled = true; s.add(new T.HemisphereLight('#ffffff', '#40141c', 1.3)); const d = new T.DirectionalLight('#ffffff', 2.1); d.position.set(-3, 6, 6); s.add(d); const e = new T.DirectionalLight('#ff3048', 1.4); e.position.set(5, 3, -5); s.add(e);
  c.position.set(0, 1.75 + 1.4, 10); c.lookAt(0, 1.75, 0); let g = null, k = '';
  return { canvas, montre(tenue, angle) { const n = cle(tenue), m = prepare(r); if (n !== k || m !== piece) { piece = m; if (g) { s.remove(g); g.traverse((o) => o.geometry?.dispose()); } g = robot(s, tenue); k = n; } g.rotation.y = angle; const l = Math.round(canvas.clientWidth * devicePixelRatio) || 300, h = Math.round(canvas.clientHeight * devicePixelRatio) || 360; if (l !== L || h !== H) r.setSize(L = l, H = h, false); const q = canvas.clientWidth / canvas.clientHeight || .83; c.left = -2.1 * q; c.right = 2.1 * q; c.updateProjectionMatrix(); r.setClearColor(0, 0); r.render(s, c); }, ferme() { r.dispose(); r.forceContextLoss(); } };
}

/* ---- la scène */
const VS = 'attribute vec2 a;uniform vec4 r,t;uniform vec2 v;varying vec2 u,m;void main(){vec2 p=r.xy+a*r.zw;m=p;u=t.xy+a*t.zw;gl_Position=vec4(p.x/v.x*2.-1.,1.-p.y/v.y*2.,0.,1.);}';
const FS = 'precision highp float;varying vec2 u,m;uniform sampler2D i,z;uniform vec4 q,c;uniform vec3 o;uniform float w,e;void main(){vec4 k=texture2D(i,u)*e;if(k.a<.01)discard;if(w>=0.){vec2 p=(m*o.z+o.xy-q.xy)/q.zw;float s=texture2D(z,p).r*63.75-2.;if(s>w+.42)discard;}k.rgb=mix(k.rgb,c.rgb*k.a,c.a);gl_FragColor=k;}';
export function scene2d(canvas) {
  const g = canvas.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false }); if (!g) return null;
  const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); return o; }, P = g.createProgram(); g.attachShader(P, sh(g.VERTEX_SHADER, VS)); g.attachShader(P, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(P); g.useProgram(P);
  const U = Object.fromEntries(['r', 't', 'v', 'i', 'z', 'q', 'c', 'o', 'w', 'e'].map((k) => [k, g.getUniformLocation(P, k)])), b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), g.STATIC_DRAW); const la = g.getAttribLocation(P, 'a'); g.enableVertexAttribArray(la); g.vertexAttribPointer(la, 2, g.FLOAT, false, 0, 0);
  g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE); g.uniform1i(U.i, 0); g.uniform1i(U.z, 1); g.uniform1f(U.e, 1);
  const texture = (src, net) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); src.vide ? g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, ...src.vide, 0, g.RGBA, g.UNSIGNED_BYTE, null) : g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); for (const [k, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, net ? g.NEAREST : g.LINEAR], [g.TEXTURE_MAG_FILTER, net ? g.NEAREST : g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v); return t; };
  const charge = (u) => new Promise((ok, non) => { const m = new Image(); m.onload = () => ok(m); m.onerror = non; m.src = 'images/mutinerie/' + u; }), souffle = () => new Promise((r) => setTimeout(r, 30));
  /* l'image est décodée à côté du jeu, sans le bloquer, quand le navigateur sait le faire */
  const legere = async (m) => { try { return await createImageBitmap(m, { colorSpaceConversion: 'none' }); } catch (x) { return m; } };
  let brume = null, M = null, S = 60, ox = 0, oy = 0; const tex = new Map(), doux = document.createElement('canvas'), loupe = new Map(); let demande = '', vivante = true; doux.width = doux.height = 64; { const q = doux.getContext('2d'), r = q.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.6)'); r.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = r; q.fillRect(0, 0, 64, 64); } const ombre = texture(doux);
  const quad = (t, x, y, w, h, sx, sy, sw, sh2, z = -1, c = [0, 0, 0, 0]) => { g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, t); g.uniform4f(U.r, x, y, w, h); g.uniform4f(U.t, sx, sy, sw, sh2); g.uniform1f(U.w, z); g.uniform4f(U.c, ...c); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); };
  const o = {
    /* charge une map et l'affiche dès qu'elle est prête */
    async map(c) {
      if (demande === c.id) return; demande = c.id; o.pret = ''; loupe.clear(); if (M) { for (const q of [...M.t.map((k) => k.t), M.z]) g.deleteTexture(q); M = null; }   // une seule map en mémoire à la fois
      const n = c.image, t = [], toutes = [], perime = () => demande !== c.id || !vivante; try {
        const zi = charge(c.id + '-z.png'); for (let j = 0; j < n.ny; j++) for (let i = 0; i < n.nx; i++) toutes.push([charge(`${c.id}-${j}${i}.webp`), { x: n.x + i * n.carre, y: n.y + j * n.carre, w: Math.min(n.carre, n.l - i * n.carre), h: Math.min(n.carre, n.h - j * n.carre) }]);
        await Promise.all([zi, ...toutes.map((q) => q[0])]); for (const [m, q] of toutes) { const b = await legere(await m); if (perime()) return b.close?.(); g.activeTexture(g.TEXTURE0); t.push({ ...q, t: texture(b) }); b.close?.(); await souffle(); }
        const z = await zi; if (perime()) return; g.activeTexture(g.TEXTURE1); M = { t, z: texture(z, true), n, id: c.id }; o.pret = c.id;
      } catch (x) { if (demande === c.id) demande = ''; throw x; } finally { if (!M || M.t !== t) for (const q of t) g.deleteTexture(q.t); }
    },
    /* demande d'avance les images d'une map, sans les afficher : elles seront là quand la partie commence */
    avance(c) { const n = c.image; charge(c.id + '-z.png').catch(() => {}); for (let j = 0; j < n.ny; j++) for (let i = 0; i < n.nx; i++) charge(`${c.id}-${j}${i}.webp`).catch(() => {}); },
    pret: '', /* recopie un morceau de la map dans un canevas ordinaire, pour les caméras */
    extrait(q, x, y, w, h, W, H) { q.fillStyle = '#0a0507'; q.fillRect(0, 0, W, H); if (!M) return; const n = M.n; for (let j = 0; j < n.ny; j++) for (let i = 0; i < n.nx; i++) { const X = n.x + i * n.carre, Y = n.y + j * n.carre, l = Math.min(n.carre, n.l - i * n.carre), k = Math.min(n.carre, n.h - j * n.carre); if (X > x + w || X + l < x || Y > y + h || Y + k < y) continue; const u = `${M.id}-${j}${i}.webp`; let m = loupe.get(u); if (!m) { loupe.set(u, m = {}); charge(u).then((z) => { m.i = z; }).catch(() => loupe.delete(u)); } if (m.i) q.drawImage(m.i, (X - x) * W / w, (Y - y) * H / h, l * W / w, k * H / h); } },
    range() { loupe.clear(); }, oublie(p) { const t = tex.get(p); if (t) { g.deleteTexture(t.t); tex.delete(p); } },
    /* place la caméra. s : pixels par unité */
    vue(x, z, s) { const w = canvas.width, h = canvas.height; S = s; /* sans arrondi : la map glisse au lieu d'avancer par pixels entiers */ ox = x - w / 2 / s; oy = z * CO - SI - h / 2 / s; monte(); g.viewport(0, 0, w, h); g.uniform2f(U.v, w, h); g.clearColor(.039, .02, .027, 1); g.clear(g.COLOR_BUFFER_BIT); if (!M) return; g.uniform4f(U.q, M.n.x, M.n.y, M.n.l, M.n.h); g.uniform3f(U.o, ox, oy, 1 / s); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, M.z); for (const t of M.t) { const X = (t.x - ox) * s, Y = (t.y - oy) * s, l = t.w * s, k = t.h * s; if (X < w && Y < h && X + l > 0 && Y + k > 0) quad(t.t, X, Y, l + 1, k + 1, 0, 0, 1 + 1 / l, 1 + 1 / k); /* un pixel de plus : pas de trait entre deux morceaux */ } },
    /* pose par-dessus tout un petit canevas, étiré à k fois sa taille : le brouillard */
    voile(c, k, neuf) { g.activeTexture(g.TEXTURE0); if (!brume) brume = texture(c); else if (neuf) { g.bindTexture(g.TEXTURE_2D, brume); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, c); } quad(brume, 0, 0, c.width * k, c.height * k, 0, 0, 1, 1); },
    ecran: (x, z, y = 0) => [(x - ox) * S, (z * CO - y * SI - oy) * S], monde: (X, Y) => [X / S + ox, (Y / S + oy) / CO],
    ombre(x, z, r = .62) { const [X, Y] = o.ecran(x, z); quad(ombre, X - r * S, Y - r * CO * S, 2 * r * S, 2 * r * CO * S, 0, 0, 1, 1, z + .2); },
    robot(tenue, x, z, pose, col, { alpha = 1, teinte = null, haut = 0 } = {}) {
      const p = planche(tenue), t = tex.get(p); if (!t) return; if ((pose = prete(t, pose)) < 0) return; const e = S / ECH, [X, Y] = o.ecran(x, z, haut);
      if (alpha < 1) g.uniform1f(U.e, alpha); if (pose === KO) { /* couché, il ne tient dans sa photo qu'en plus petit : on l'agrandit d'autant */ quad(t.t, X - (CL / 2 - .42 * ECH) * e / COUCHE, Y - (CH - PIED - .45 * CO * ECH) * e / COUCHE, CL * e / COUCHE, CH * e / COUCHE, 0, pose / POSES, 1 / 8, 1 / POSES, z + .7, teinte || [0, 0, 0, 0]); if (alpha < 1) g.uniform1f(U.e, 1); return; }
      quad(t.t, X - CL / 2 * e, Y - (CH - PIED) * e, CL * e, CH * e, col / 8, pose / POSES, 1 / 8, 1 / POSES, z, teinte || [0, 0, 0, 0]); if (alpha < 1) g.uniform1f(U.e, 1);
    },
    /* une image posée au sol ou debout : x, z au centre du bas, en unités. debout : hauteur, pour savoir ce qui passe devant */
    pose(nom, dessin, x, y, w, h, z = -1, alpha = 1) { let t = tex.get(nom); if (!t) { const c = document.createElement('canvas'); c.width = Math.ceil(w * 64); c.height = Math.ceil(h * 64); dessin(c.getContext('2d'), c.width, c.height); g.activeTexture(g.TEXTURE0); t = { t: texture(c) }; tex.set(nom, t); } quad(t.t, (x - ox) * S, (y - oy) * S, w * S, h * S, 0, 0, 1, 1, z); },
    ferme() { vivante = false; g.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
  /* envoie à la carte graphique les photos prêtes, une rangée par image */
  function monte() { const q = rangees.shift(); if (!q) return; let t = tex.get(q.p); g.activeTexture(g.TEXTURE0); if (!t) tex.set(q.p, t = { t: texture({ vide: [CL * 8, CH * POSES] }), la: [] }); g.bindTexture(g.TEXTURE_2D, t.t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, q.n * CH, g.RGBA, g.UNSIGNED_BYTE, q.c); t.la[q.n] = 1; q.c.width = q.c.height = 0; }
  if (planches.size) refais();
  return o;
}
