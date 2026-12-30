/* Petites formes 3D de départ pour les modèles du zoo. 1 case du jeu = 1 unité ; un animal regarde vers +x. */
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { T };
const mats = new Map();
export const mat = (c, o = {}) => {
  if (c.isMaterial) return c;
  const k = c + JSON.stringify(o); if (!mats.has(k)) mats.set(k, new T.MeshStandardMaterial({ color: c, roughness: .82, metalness: 0, ...o })); return mats.get(k);
};
export const G = (...e) => { const g = new T.Group(); e = e.filter(Boolean); if (e.length) g.add(...e); return g; };
const pose = (geo, c, x, y, z, o) => { const m = new T.Mesh(geo, mat(c, o)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
export const bal = (rx, ry, rz, c, x = 0, y = 0, z = 0, o) => { const m = pose(new T.SphereGeometry(1, 22, 16), c, x, y, z, o); m.scale.set(rx, ry, rz); return m; };
export const box = (w, h, d, c, x = 0, y = 0, z = 0, r = .03, o) => pose(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), c, x, y, z, o);
export const cyl = (a, b, h, c, x = 0, y = 0, z = 0, n = 16, o) => pose(new T.CylinderGeometry(a, b, h, n), c, x, y, z, o);
export const con = (r, h, c, x = 0, y = 0, z = 0, n = 14, o) => pose(new T.ConeGeometry(r, h, n), c, x, y, z, o);
export const tore = (r, e, c, x = 0, y = 0, z = 0, arc = 6.2832, o) => pose(new T.TorusGeometry(r, e, 8, 22, arc), c, x, y, z, o);
export const tour = (m, x = 0, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };
export const va = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); return m; };
export const taille = (m, k) => { m.scale.multiplyScalar(k); return m; };
/* un tube qui passe par des points */
export const tube = (pts, r, c, o) => pose(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), 18, r, 8), c, 0, 0, 0, o);
/* capsule couchée le long de x : le motif de la texture tourne autour du corps */
export const cap = (r, l, c, x = 0, y = 0, z = 0, sy = 1, sz = 1, o) => { const g = new T.CapsuleGeometry(r, l, 10, 20); g.rotateZ(-Math.PI / 2);
  for (let i = 0; i < g.attributes.uv.count; i++) g.attributes.uv.setY(i, (g.attributes.position.getX(i) + l / 2 + r) / (l + 2 * r));   // le motif avance en longueur vraie, sans s'étirer au milieu
  const m = pose(g, c, x, y, z, o); m.scale.set(1, sy, sz); return m; };
/* toit à deux pans */
export const toit = (w, h, d, c, x = 0, y = 0, z = 0, o) => {
  const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 1 }); g.translate(0, 0, -d / 2); return pose(g, c, x, y, z, o);
};
/* textures peintes : rayures, taches */
export function motif(fond, dessin, w = 256, h = 256) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = fond; g.fillRect(0, 0, w, h); dessin(g, w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; return new T.MeshStandardMaterial({ map: t, roughness: .82 });
}
let graine = 7; export const alea = () => (graine = (graine * 16807) % 2147483647) / 2147483647; export const seme = (n) => { graine = n * 7919 + 13; for (let i = 0; i < 4; i++) alea(); };
export const taches = (fond, c, n, r0, r1) => motif(fond, (g, w, h) => { g.fillStyle = c; for (let i = 0; i < n; i++) { const x = alea() * w, y = alea() * h, r = r0 + alea() * (r1 - r0); for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.ellipse(x + dx, y + dy, r, r * (.65 + alea() * .1), i, 0, 7); g.fill(); } } });
export const rayures = (fond, c, n, e) => motif(fond, (g, w, h) => { g.fillStyle = c; for (let i = 0; i < n; i++) { const y = (i + .5) * h / n; g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x / w * 12.566 + i) * 4 - e * (.6 + .4 * Math.cos(x / w * 12.566))); for (let x = w; x >= 0; x -= 8) g.lineTo(x, y + Math.sin(x / w * 12.566 + i) * 4 + e * (.6 + .4 * Math.cos(x / w * 12.566))); g.fill(); } });
