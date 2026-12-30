/* Le monde autour des joueurs : ciel, soleil, collines, sol, arbres, rochers, herbe et petites plantes.
   Rien ici ne change les règles : les plantes ajoutées sont basses et ne cachent personne, et chaque arbre ou rocher garde la place et la taille que connaît le serveur.
   Pour rester fluide, tout est rangé par carrés : ce qui est hors de l'écran n'est pas dessiné, l'herbe lointaine non plus. L'ombre du soleil n'est refaite que quand le monde change. */
import * as T from '../mutinerie/three.js';
import { CASE, DEMI, alea } from './commun.js';
import * as F from './modeles.js';

const { BRUME, SOLEIL } = F;
const VARIANTES = { arbre: ['pin1', 'pin2', 'pin3', 'pin1', 'feuillu1', 'pin3', 'pin2', 'feuillu2'], roche: ['roche1', 'roche2'], filon: ['filon'] };
const lisse = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/* un relief doux et répétable, entre 0 et 1 */
const point = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const nuage = (x, z) => { const a = Math.floor(x), b = Math.floor(z), u = lisse(0, 1, x - a), v = lisse(0, 1, z - b); return (point(a, b) * (1 - u) + point(a + 1, b) * u) * (1 - v) + (point(a, b + 1) * (1 - u) + point(a + 1, b + 1) * u) * v; };
const pre = (x, z) => nuage(x / 13 + 40, z / 13 + 40) * 0.65 + nuage(x / 5, z / 5) * 0.35;

function ciel() {
  const L = 2048, H = 768, azimut = Math.atan2(SOLEIL.z, -SOLEIL.x) / (2 * Math.PI) + (SOLEIL.z < 0 ? 1 : 0), sx = azimut * L, bas = H / 1.06, sy = Math.acos(SOLEIL.y) / (Math.PI / 2) * bas;
  const t = F.toile(L, H, (x, r) => {
    let g = x.createLinearGradient(0, 0, 0, bas); for (const [k, c] of [[0, '#3d3a68'], [0.35, '#7d5580'], [0.62, '#c9787c'], [0.84, '#f0a27e'], [1, BRUME]]) g.addColorStop(k, c); x.fillStyle = g; x.fillRect(0, 0, L, H);
    for (const d of [-L, 0, L]) { g = x.createRadialGradient(sx + d, sy, 0, sx + d, sy, 520); g.addColorStop(0, 'rgba(255,226,170,.85)'); g.addColorStop(0.18, 'rgba(255,196,140,.45)'); g.addColorStop(1, 'rgba(255,170,130,0)'); x.fillStyle = g; x.fillRect(0, 0, L, H); x.fillStyle = '#fff3d6'; x.beginPath(); x.ellipse(sx + d, sy, 21 / Math.sqrt(1 - SOLEIL.y ** 2) * 1.25, 21, 0, 0, 7); x.fill(); }
    /* des nuages plats, éclairés par-dessous */
    for (let k = 0; k < 26; k++) { const cx = r() * L, cy = bas * (0.36 + r() * 0.46), l = 70 + r() * 170, e = 5 + r() * 12; for (let i = 0; i < 20; i++) { const a = r() * 2 - 1, px = cx + a * l, w = (1 - a * a) * (34 + r() * 40) + 12; for (const [dy, c] of [[0, 'rgba(120,72,104,.10)'], [e * 0.6, 'rgba(255,190,150,.15)']]) for (const d of [-L, 0, L]) { x.fillStyle = c; x.beginPath(); x.ellipse(px + d, cy + dy + (r() - 0.5) * e, w, e * (1 - a * a * 0.6), 0, 0, 7); x.fill(); } } }
    /* deux chaînes de montagnes dans la brume */
    for (const [haut, c, pas, g0] of [[62, '#c48283', 5, 3], [36, '#d8947f', 9, 8]]) { x.fillStyle = c; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= 256; i++) { const u = i / 256 * 2 * Math.PI, y = Math.abs(Math.sin(u * pas + g0) * 0.5 + Math.sin(u * pas * 2 + g0 * 2) * 0.3 + Math.sin(u * pas * 5 + g0) * 0.14 + Math.sin(u * pas * 11) * 0.06); x.lineTo(i * L / 256, bas - 8 - y * haut); } x.lineTo(L, H); x.fill(); }
    g = x.createLinearGradient(0, bas - 40, 0, bas); g.addColorStop(0, 'rgba(233,167,139,0)'); g.addColorStop(1, BRUME); x.fillStyle = g; x.fillRect(0, bas - 40, L, H);
  });
  t.generateMipmaps = false; t.minFilter = T.LinearFilter;
  const m = new T.Mesh(new T.SphereGeometry(300, 40, 20, 0, 2 * Math.PI, 0, Math.PI / 2 * 1.06), new T.MeshBasicMaterial({ map: t, side: T.BackSide, fog: false, depthWrite: false })); m.renderOrder = 5; m.frustumCulled = false; return m;   // dessiné en dernier : seulement là où rien ne le cache
}
function sol() {
  const n = 64, g = new T.PlaneGeometry(384, 384, n, n).rotateX(-Math.PI / 2), p = g.attributes.position, c = new Float32Array(p.count * 3), t = new T.Color(), vert = new T.Color('#8f9a50'), sec = new T.Color('#c39a5e'), loin = new T.Color('#9a7f58');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), d = Math.max(Math.abs(x), Math.abs(z)), k = lisse(DEMI + 4, DEMI + 60, d);
    p.setY(i, k * (4 + nuage(x / 26 + 9, z / 26 + 9) * 22) - (d > DEMI + 1 ? 0.05 : 0));
    t.copy(sec).lerp(vert, lisse(0.36, 0.6, pre(x, z))).lerp(loin, k * 0.7).multiplyScalar(0.92 + point(x, z) * 0.16); c.set([t.r, t.g, t.b], i * 3);
  }
  g.setAttribute('color', new T.BufferAttribute(c, 3)); g.computeVertexNormals(); const m = new T.Mesh(g, F.SOL()); return m;
}

const boite = new T.Matrix4(), tour = new T.Quaternion(), HAUT = new T.Vector3(0, 1, 0), lieu = new T.Vector3(), taille = new T.Vector3(), penche = new T.Quaternion(), axe = new T.Vector3();
const place = (o, k = 1, chute = 0) => { tour.setFromAxisAngle(HAUT, o.r); if (chute) tour.premultiply(penche.setFromAxisAngle(axe.set(Math.cos(o.r), 0, Math.sin(o.r)), chute)); return boite.compose(lieu.set(o.x, o.y || 0, o.z), tour, taille.setScalar(o.s * k)); };

export function decor(scene, rendu, tactile) {
  scene.background = new T.Color(BRUME); scene.fog = new T.Fog(BRUME, 45, 140);
  const voute = ciel(), soleil = new T.DirectionalLight('#ffd9ae', 3.1), faites = []; scene.add(voute, sol(), new T.HemisphereLight('#d6c4e6', '#a5785c', 2.7), soleil, soleil.target);
  const ombres = !tactile;
  if (ombres) {
    Object.assign(rendu.shadowMap, { enabled: true, type: T.BasicShadowMap, autoUpdate: false }); soleil.castShadow = true; soleil.position.copy(SOLEIL).multiplyScalar(110);
    const s = soleil.shadow, d = DEMI * 1.36; s.mapSize.set(F.OMBRE, F.OMBRE); Object.assign(s.camera, { left: -d, right: d, top: d * 0.78, bottom: -d * 0.78, near: 10, far: 220 }); F.COMMUN.versOmbre.value = s.matrix;
  } else soleil.position.copy(SOLEIL).multiplyScalar(110);

  let noeuds = [], ou = [], herbes = [], cases = '', graine = null; const chutes = new Map();
  const refaitOmbre = () => { rendu.shadowMap.needsUpdate = ombres; };
  /* range une liste d'objets par carrés de « cote » mètres, un dessin par carré et par modèle */
  function seme(liste, cote, matiere, projette, portee = Infinity) {
    const tas = new Map(); for (const o of liste) { const k = `${o.m}:${Math.floor(o.x / cote)}:${Math.floor(o.z / cote)}`; (tas.get(k) || tas.set(k, []).get(k)).push(o); }
    for (const l of tas.values()) {
      const m = new T.InstancedMesh(F.modele(l[0].m), matiere, l.length); l.forEach((o, i) => { o.lot = m; o.i = i; m.setMatrixAt(i, place(o)); }); m.computeBoundingSphere(); m.castShadow = projette && ombres; m.portee = portee; scene.add(m); faites.push(m);
    }
  }
  F.COMMUN.ombree.value = 1;
  return {
    plante(g, l) {
      for (const m of faites) { scene.remove(m); m.dispose(); } faites.length = 0; chutes.clear(); cases = ''; graine = g; noeuds = l;
      const r = alea(g ^ 0x5bd1e995);
      ou = noeuds.map((o, i) => ({ x: o.x, z: o.z, r: i * 2.4, s: o.type === 'arbre' ? 0.88 + r() * 0.24 : 1, m: VARIANTES[o.type][i % VARIANTES[o.type].length], type: o.type })); seme(ou, 40, F.TOUT, true);
      if (!ombres) seme(ou.map((o) => ({ x: o.x, z: o.z, y: 0.02, r: 0, s: o.type === 'arbre' ? 3.4 : 2.3, m: 'tache' })), 40, F.TACHE(), false);
      /* autour de la carte, une forêt où l'on ne va pas */
      const bord = []; for (let i = 0; i < (tactile ? 60 : 100); i++) { const c = Math.floor(r() * 4), a = (r() * 2 - 1) * (DEMI + 14), d = DEMI + 3 + r() * 13, [x, z] = [[a, d], [a, -d], [d, a], [-d, a]][c]; bord.push({ x, z, y: lisse(DEMI + 4, DEMI + 60, Math.max(Math.abs(x), Math.abs(z))) * 8, r: r() * 6, s: 0.95 + r() * 0.5, m: ['pin1', 'pin2', 'pin3'][i % 3] }); } seme(bord, 80, F.TOUT, false);
      const libre = (x, z, d) => noeuds.every((o) => Math.abs(o.x - x) > d || Math.abs(o.z - z) > d), petits = [], touffes = []; herbes = [];
      for (let i = 0, n = 0; n < (tactile ? 600 : 1700) && i < 9000; i++) { const x = (r() * 2 - 1) * DEMI, z = (r() * 2 - 1) * DEMI; if (r() > lisse(0.34, 0.62, pre(x, z)) + 0.06 || !libre(x, z, 0.6)) continue; n++; touffes.push({ x, z, r: r() * 6, s: 0.75 + r() * 0.65, m: 'herbe' }); }
      for (let i = 0; i < (tactile ? 130 : 330); i++) { const x = (r() * 2 - 1) * (DEMI - 1), z = (r() * 2 - 1) * (DEMI - 1), v = pre(x, z), t = r(); if (!libre(x, z, 1.1)) continue; petits.push({ x, z, r: r() * 6, s: 0.8 + r() * 0.4, m: v < 0.42 ? t < 0.8 ? 'caillou' : 'souche' : t < 0.3 ? 'buisson' : t < 0.52 ? 'fleur1' : t < 0.74 ? 'fleur2' : t < 0.86 ? 'champignon' : t < 0.93 ? 'souche' : 'caillou' }); }
      seme(touffes, 20, F.HERBE, false, tactile ? 28 : 40); seme(petits, 40, F.TOUT, true, 56); herbes = [...touffes, ...petits]; refaitOmbre();
    },
    /* un arbre, un rocher ou un filon s'épuise ou revient */
    noeud(i, parti, anime) { const o = ou[i]; if (!o) return; if (parti && anime && o.type === 'arbre') { chutes.set(i, performance.now()); return; } chutes.delete(i); o.lot.setMatrixAt(o.i, place(o, parti ? 0 : 1)); o.lot.instanceMatrix.needsUpdate = true; refaitOmbre(); },
    /* pas d'herbe à travers les planchers */
    batit(P) {
      const c = new Set(Object.values(P).filter((q) => q.t === 'fondation').map((q) => `${q.cx}:${q.cz}`)), cle = [...c].sort().join(); if (cle !== cases) { cases = cle; for (const o of herbes) { const cache = c.has(`${Math.floor(o.x / CASE)}:${Math.floor(o.z / CASE)}`); if (cache === !!o.cache) continue; o.cache = cache; o.lot.setMatrixAt(o.i, place(o, cache ? 0 : 1)); o.lot.instanceMatrix.needsUpdate = true; } }
      refaitOmbre();
    },
    image(t, oeil) {
      voute.position.copy(oeil.position); F.COMMUN.temps.value = t / 1000; if (ombres) F.COMMUN.carteOmbre.value = soleil.shadow.map?.texture || null;
      for (const m of faites) if (m.portee < Infinity) { const s = m.boundingSphere; m.visible = Math.hypot(s.center.x - oeil.position.x, s.center.z - oeil.position.z) < m.portee + 8; }
      for (const [i, debut] of chutes) { const k = Math.min(1, (t - debut) / 900), o = ou[i]; o.lot.setMatrixAt(o.i, place(o, k < 1 ? 1 : 0, k * k * 1.5)); o.lot.instanceMatrix.needsUpdate = true; if (k === 1) { chutes.delete(i); refaitOmbre(); } }
    },
    allege() { F.COMMUN.ombree.value = 0; for (const m of faites) if (m.portee < 50) m.portee = 16; },
  };
}

/* ---- éclats : copeaux, poussière, étincelles. Un seul dessin pour tous, et rien à calculer quand il n'y en a pas */
export function eclats(scene, n = 72) {
  const m = new T.InstancedMesh(new T.TetrahedronGeometry(0.07), new T.MeshLambertMaterial({ color: '#fff' }), n), l = Array.from({ length: n }, () => ({ v: new T.Vector3(), p: new T.Vector3(), fin: 0 })), c = new T.Color(), nul = new T.Matrix4().makeScale(0, 0, 0), q = new T.Quaternion(), s = new T.Vector3(), M = new T.Matrix4(); let k = 0, vifs = false;
  for (let i = 0; i < n; i++) { m.setMatrixAt(i, nul); m.setColorAt(i, c); } m.frustumCulled = false; m.visible = false; scene.add(m);
  return {
    jaillit([x, y, z], couleur, nb = 6, force = 2.4) { const t = performance.now(); c.set(couleur); for (let j = 0; j < nb; j++) { const e = l[k = (k + 1) % n]; e.p.set(x, y, z); e.v.set((Math.random() - 0.5) * force, Math.random() * force, (Math.random() - 0.5) * force); e.fin = t + 420 + Math.random() * 260; m.setColorAt(k, c); } m.instanceColor.needsUpdate = true; vifs = m.visible = true; },
    image(t, dt) { if (!vifs) return; vifs = false; l.forEach((e, i) => { if (!e.fin) return; if (t > e.fin) { e.fin = 0; m.setMatrixAt(i, nul); return; } vifs = true; e.v.y -= 9 * dt; e.p.addScaledVector(e.v, dt); if (e.p.y < 0.04) e.p.y = 0.04; q.setFromAxisAngle(HAUT, i + t / 90); m.setMatrixAt(i, M.compose(e.p, q, s.setScalar(Math.min(1, (e.fin - t) / 260)))); }); m.instanceMatrix.needsUpdate = true; m.visible = vifs; },
  };
}
