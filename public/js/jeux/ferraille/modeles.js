/* Les modèles du jeu, faits dans Blender (outils/ferraille/modeles.py) et rangés dans kit.js, et les matières.
   Repères : mètres, y vers le haut, l'avant vers -z, l'origine posée au sol (à la poignée pour une arme).
   Pour rester fluide : les ombres des creux sont déjà dans les couleurs, tout le décor partage une seule matière, et chaque modèle ne fait qu'un dessin. */
import * as T from '../mutinerie/three.js';
import { DONNEES, PALETTE, TABLE } from './kit.js';

const octets = Uint8Array.from(atob(DONNEES), (c) => c.charCodeAt(0)), VIF = { '#f08a3c': 1.7, '#ffc06a': 1.7, '#7fe0ff': 1.8, '#ff2140': 1.25 };
/* teinte : la couleur du joueur, à la place des deux premières de la palette */
export function forme(nom, teinte = '#a7343f') {
  const [debut, n, grand] = TABLE[nom], pos = new Float32Array(n * 9), col = new Float32Array(n * 9), xyz = new DataView(octets.buffer, debut + n * 4), c = new T.Color();
  const tons = PALETTE.map((h, i) => { c.set(i < 2 ? teinte : h); if (i === 1) c.multiplyScalar(0.55); return [c.r, c.g, c.b].map((v) => v * (VIF[h] || 1)); });
  for (let t = 0; t < n; t++) { const ton = tons[octets[debut + t]]; for (let k = 0; k < 9; k++) { pos[t * 9 + k] = xyz.getInt16((t * 9 + k) * 2, true) / 32767 * grand; const o = octets[debut + n + t * 3 + (k / 3 | 0)] / 255; col[t * 9 + k] = ton[k % 3] * o ** 1.4; } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
const gardees = new Map(); export const modele = (nom) => gardees.get(nom) || gardees.set(nom, nom === 'tache' ? new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2) : forme(nom)).get(nom);

/* ---- la lumière. Une seule matière maison pour tout le monde : comme chaque face est plate, le soleil et le ciel se calculent aux coins des triangles et non à chaque point de l'image.
   L'ombre portée n'est lue que sur les faces tournées vers le soleil, avec quatre lectures adoucies. */
export const SOLEIL = new T.Vector3(-0.62, 0.5, -0.6).normalize(), BRUME = '#e9a78b';
const lineaire = (c, k) => { const t = new T.Color(c); return new T.Vector3(t.r, t.g, t.b).multiplyScalar(k / Math.PI); }, tel = (c) => { const n = parseInt(c.slice(1), 16); return new T.Vector3(n >> 16, n >> 8 & 255, n & 255).divideScalar(255); };
export const COMMUN = { temps: { value: 0 }, carteOmbre: { value: null }, versOmbre: { value: new T.Matrix4() }, soleil: { value: SOLEIL }, jour: { value: lineaire('#ffd9ae', 3.1) }, haut: { value: lineaire('#d6c4e6', 2.7) }, bas: { value: lineaire('#a5785c', 2.7) }, brume: { value: tel(BRUME) }, ombree: { value: 1 } };
export const OMBRE = 4096;   // côté de la carte des ombres
export function matiere(defines = {}, plus = {}, options = {}) {
  return new T.ShaderMaterial({ defines, uniforms: { ...COMMUN, ...plus }, ...options, vertexShader: `
#ifdef COULEURS
attribute vec3 color;
#endif
uniform float temps; uniform mat4 versOmbre; uniform vec3 soleil, jour, haut, bas; varying vec3 vCiel, vJour; varying float vLoin;
#ifdef OMBRES
varying vec3 vOmbre;
#endif
#ifdef IMAGE
varying vec2 vPlace;
#endif
void main() {
  vec3 p = position, n = normal;
  #ifdef USE_INSTANCING
    #ifdef VENT
      float vent = sin( temps * 1.7 + instanceMatrix[3].x * 0.35 + instanceMatrix[3].z * 0.22 ) * 0.22 * p.y; p.x += vent; p.z += vent * 0.6;
    #endif
    vec4 m = modelMatrix * instanceMatrix * vec4( p, 1.0 ); n = mat3( instanceMatrix ) * n;
  #else
    vec4 m = modelMatrix * vec4( p, 1.0 );
  #endif
  #ifdef VENT
    n = vec3( 0.0, 1.0, 0.0 );
  #else
    n = normalize( mat3( modelMatrix ) * n );
  #endif
  vec3 ton = vec3( 1.0 );
  #ifdef COULEURS
    ton = color;
  #endif
  vCiel = ton * mix( bas, haut, n.y * 0.5 + 0.5 ); vJour = ton * jour * max( dot( n, soleil ), 0.0 );
  #ifdef OMBRES
    vOmbre = ( versOmbre * vec4( m.xyz + n * 0.06, 1.0 ) ).xyz; vOmbre.z -= 0.0004;
  #endif
  #ifdef IMAGE
    #ifdef MUR
      vec3 l = m.xyz; l.y -= 0.3; vec3 a = abs( n ); vPlace = ( a.y > 0.5 ? l.xz : a.x > 0.5 ? l.zy : l.xy ) / 3.0;
    #else
      vPlace = m.xz / 6.0;
    #endif
  #endif
  vec4 v = viewMatrix * m; vLoin = clamp( ( -v.z - 45.0 ) / 95.0, 0.0, 1.0 ); gl_Position = projectionMatrix * v;
}`, fragmentShader: `
#include <packing>
uniform vec3 brume; varying vec3 vCiel, vJour; varying float vLoin;
#ifdef OMBRES
uniform sampler2D carteOmbre; uniform float ombree; varying vec3 vOmbre;
float lit( vec2 u ) { return step( vOmbre.z, unpackRGBAToDepth( texture2D( carteOmbre, u ) ) ); }
#endif
#ifdef IMAGE
uniform sampler2D image; varying vec2 vPlace;
#endif
void main() {
  vec3 c = vJour;
  #ifdef OMBRES
    if ( c.r > 0.002 && ombree > 0.5 ) { vec2 q = vOmbre.xy * ${OMBRE}.0 - 0.5, f = fract( q ), u = ( floor( q ) + 0.5 ) / ${OMBRE}.0; float e = 1.0 / ${OMBRE}.0;
      if ( vLoin > 0.05 ) c *= lit( u ); else c *= mix( mix( lit( u ), lit( u + vec2( e, 0.0 ) ), f.x ), mix( lit( u + vec2( 0.0, e ) ), lit( u + e ), f.x ), f.y ); }
  #endif
  c += vCiel;
  #ifdef IMAGE
    c *= texture2D( image, vPlace ).rgb;
  #endif
  vec3 r1 = sqrt( max( c, 0.0 ) ), r2 = sqrt( r1 ); c = 0.585122 * r1 + 0.783140 * r2 - 0.368263 * sqrt( r2 );   // la courbe de l'écran, sans puissance, plus rapide
  gl_FragColor = vec4( mix( c, brume, vLoin * vLoin * ( 3.0 - 2.0 * vLoin ) ), 1.0 );
}` });
}
const DOIGT = matchMedia('(pointer: coarse)').matches, OMBRES = DOIGT ? {} : { OMBRES: '' };   // au téléphone : pas d'ombre portée, une tache au sol à la place
export const TOUT = matiere({ COULEURS: '', ...OMBRES }), TENU = matiere({ COULEURS: '' });   // TENU : l'arme et les bras devant les yeux
export const HERBE = matiere({ COULEURS: '', VENT: '', ...OMBRES }, {}, { side: T.DoubleSide });

/* ---- les images des matières, dessinées ici : rien à télécharger */
const hasard = (g) => () => (g = Math.imul(g ^ g >>> 15, 2246822519) + 0x9e3779b9 | 0, (g >>> 0) / 4294967296);
export function toile(l, h, dessine) { const c = document.createElement('canvas'); c.width = l; c.height = h; dessine(c.getContext('2d'), hasard(11)); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
const fin = (t) => { t.anisotropy = DOIGT ? 1 : 2; return t; }, repete = (t) => { t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
const grain = (x, r, n, force) => { for (let i = 0; i < n; i++) { x.fillStyle = r() < 0.5 ? `rgba(0,0,0,${force * r()})` : `rgba(255,240,220,${force * r()})`; x.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 3); } };
/* une poutre le long des bords : deux pièces côte à côte forment un poteau entier */
const cadre = (x, e, clair, fonce) => { for (const [a, b, l, h] of [[0, 0, 512, e], [0, 512 - e, 512, e], [0, 0, e, 512], [512 - e, 0, e, 512]]) { x.fillStyle = clair; x.fillRect(a, b, l, h); } x.strokeStyle = fonce; x.lineWidth = 5; x.strokeRect(e, e, 512 - 2 * e, 512 - 2 * e); };
const bois = (x, r) => {
  for (let k = 0; k < 8; k++) { const t = 0.86 + r() * 0.28; x.fillStyle = `rgb(${158 * t},${104 * t},${62 * t})`; x.fillRect(k * 64, 0, 64, 512); for (let j = 0; j < 16; j++) { x.strokeStyle = `rgba(60,30,12,${0.08 + r() * 0.16})`; x.lineWidth = 1 + r() * 1.6; const a = k * 64 + 5 + r() * 54, y = r() * 400; x.beginPath(); x.moveTo(a, y); x.bezierCurveTo(a + r() * 8 - 4, y + 60, a + r() * 8 - 4, y + 120, a, y + 110 + r() * 200); x.stroke(); }
    x.fillStyle = 'rgba(30,14,6,.75)'; x.fillRect(k * 64 - 2, 0, 4, 512); x.fillStyle = 'rgba(255,220,170,.18)'; x.fillRect(k * 64 + 2, 0, 2, 512); if (r() < 0.7) { x.fillStyle = 'rgba(66,34,16,.6)'; x.beginPath(); x.ellipse(k * 64 + 18 + r() * 28, 90 + r() * 330, 4 + r() * 4, 7 + r() * 6, 0, 0, 7); x.fill(); } }
  cadre(x, 26, '#6f4529', 'rgba(30,14,6,.65)'); x.fillStyle = '#6f4529'; x.fillRect(26, 240, 460, 34); x.fillStyle = 'rgba(30,14,6,.55)'; x.fillRect(26, 274, 460, 5); x.fillStyle = 'rgba(255,220,170,.16)'; x.fillRect(26, 240, 460, 3);
  x.fillStyle = '#2b2622'; for (let k = 0; k < 8; k++) for (const y of [12, 257, 499]) { x.beginPath(); x.arc(k * 64 + 32, y, 4, 0, 7); x.fill(); } grain(x, r, 2600, 0.13);
};
const pierre = (x, r) => {
  x.fillStyle = '#55525a'; x.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 8; y++) for (let k = -1; k < 5; k++) { const a = k * 128 + (y % 2) * 64 + 4, b = y * 64 + 4, t = 0.8 + r() * 0.34; x.fillStyle = `rgb(${152 * t},${148 * t},${150 * t})`; for (const d of [0, 512]) { x.beginPath(); x.roundRect(a + d, b, 120, 56, 9); x.fill(); } x.fillStyle = 'rgba(255,245,235,.2)'; x.fillRect(a + 8, b, 104, 4); x.fillStyle = 'rgba(20,16,30,.24)'; x.fillRect(a + 6, b + 50, 108, 6); }
  grain(x, r, 5200, 0.17); x.fillStyle = 'rgba(96,120,66,.25)'; for (let i = 0; i < 26; i++) { x.beginPath(); x.ellipse(r() * 512, 470 + r() * 40, 8 + r() * 26, 4 + r() * 12, 0, 0, 7); x.fill(); }
};
const metal = (x, r) => {
  for (let k = 0; k < 16; k++) { const g = x.createLinearGradient(k * 32, 0, k * 32 + 32, 0); g.addColorStop(0, '#59626e'); g.addColorStop(0.35, '#98a3b0'); g.addColorStop(0.65, '#7d8895'); g.addColorStop(1, '#4f5763'); x.fillStyle = g; x.fillRect(k * 32, 0, 32, 512); }
  for (let i = 0; i < 46; i++) { const a = r() * 512, b = r() < 0.6 ? 380 + r() * 120 : r() * 512, s = 6 + r() * 34, g = x.createRadialGradient(a, b, 0, a, b, s); g.addColorStop(0, 'rgba(150,74,34,.55)'); g.addColorStop(1, 'rgba(150,74,34,0)'); x.fillStyle = g; x.fillRect(a - s, b - s, 2 * s, 2 * s); }
  cadre(x, 30, '#454d59', 'rgba(14,16,22,.7)'); x.fillStyle = '#a51a30'; x.fillRect(30, 244, 452, 26); x.fillStyle = 'rgba(14,16,22,.5)'; x.fillRect(30, 270, 452, 4);
  for (let k = 0; k < 8; k++) for (const [a, b] of [[k * 64 + 32, 14], [k * 64 + 32, 498], [14, k * 64 + 32], [498, k * 64 + 32]]) { x.fillStyle = '#23272f'; x.beginPath(); x.arc(a, b + 1, 6, 0, 7); x.fill(); x.fillStyle = '#aab4c0'; x.beginPath(); x.arc(a, b, 4.4, 0, 7); x.fill(); } grain(x, r, 2600, 0.12);
};
/* les pièces de construction : une image de 3 m, posée d'après la place dans le monde, donc jamais étirée */
let murs = null; export const MATIERES = () => murs ||= [bois, pierre, metal].map((d) => matiere({ IMAGE: '', MUR: '', ...OMBRES }, { image: { value: repete(toile(512, 512, d)) } }));
export const PIECE = new T.BoxGeometry(1, 1, 1);
let terre = null; export const SOL = () => terre ||= matiere({ COULEURS: '', IMAGE: '', ...OMBRES }, { image: { value: fin(repete(toile(512, 512, (x, r) => {
  x.fillStyle = '#d4d0c8'; x.fillRect(0, 0, 512, 512);
  const tache = (a, b, s, c) => { for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { if (a + dx < -s || a + dx > 512 + s || b + dy < -s || b + dy > 512 + s) continue; const g = x.createRadialGradient(a + dx, b + dy, 0, a + dx, b + dy, s); g.addColorStop(0, c); g.addColorStop(1, 'rgba(128,120,110,0)'); x.fillStyle = g; x.fillRect(a + dx - s, b + dy - s, 2 * s, 2 * s); } };
  for (let i = 0; i < 90; i++) tache(r() * 512, r() * 512, 20 + r() * 60, r() < 0.5 ? 'rgba(90,80,70,.2)' : 'rgba(255,250,240,.24)');
  for (let i = 0; i < 1500; i++) { x.strokeStyle = r() < 0.5 ? 'rgba(70,64,50,.26)' : 'rgba(255,252,236,.3)'; x.lineWidth = 1.6; const a = r() * 512, b = r() * 512; x.beginPath(); x.moveTo(a, b); x.lineTo(a + r() * 8 - 4, b - 4 - r() * 9); x.stroke(); }
  for (let i = 0; i < 60; i++) { const a = r() * 500, b = r() * 500, s = 2 + r() * 4; x.fillStyle = 'rgba(60,54,48,.45)'; x.beginPath(); x.ellipse(a, b + 1.5, s * 1.3, s, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(236,230,222,.9)'; x.beginPath(); x.ellipse(a, b, s * 1.2, s * 0.8, 0, 0, 7); x.fill(); }
}))) } });

/* ---- les personnages et les armes */
const maille = (g, m = TOUT) => new T.Mesh(g, m);
/* où vont les mains : [x, y, z, vers le côté, vers le bas] */
const MAINS = { outil: [[0, -0.05, 0, 0.35, 0.75]], marteau: [[0, -0.06, 0, 0.35, 0.75]], pistolet: [[0, -0.04, 0.03, 0.3, 0.2], [-0.03, -0.06, 0.01, -0.7, 0.25]], pompe: [[0, -0.01, 0.1, 0.35, 0.3], [-0.01, -0.005, -0.36, -0.55, 0.3]], assaut: [[0, -0.04, 0.05, 0.35, 0.3], [-0.01, 0.02, -0.33, -0.55, 0.3]] };
export const BOUT = { pistolet: [0, 0.088, -0.32], pompe: [0, 0.085, -0.8], assaut: [0, 0.075, -0.72] };
export const arme = (nom) => maille(modele(nom));
export function armeEnMain(nom, teinte) {   // vue par celui qui la tient, avec ses bras
  const g = new T.Group(); g.add(maille(modele(nom), TENU)); const bras = forme('bras', teinte);
  for (const [i, [x, y, z, cote, bas]] of MAINS[nom].entries()) { const b = maille(bras, TENU); b.position.set(x, y, z); b.rotation.set(bas, cote, 0, 'YXZ'); if (i) b.scale.x = -1; g.add(b); }
  return g;
}
export function joueur(teinte) {
  const g = new T.Group(), jambe = forme('jambe', teinte), rond = new T.Mesh(new T.PlaneGeometry(1.3, 1.3).rotateX(-Math.PI / 2), TACHE()); rond.position.y = 0.03; rond.renderOrder = 1;
  g.jambes = [-0.12, 0.12].map((x) => { const j = maille(jambe); j.position.set(x, 0.73, 0); return j; }); g.add(maille(forme('corps', teinte)), ...g.jambes, rond); g.pas = 0; return g;
}
export const PAUME = [0.13, 1.1, -0.42];
export const sac = () => { const g = new T.Group(), o = new T.Mesh(new T.PlaneGeometry(1.3, 1.1).rotateX(-Math.PI / 2), TACHE()); o.position.y = 0.03; g.add(maille(modele('sac')), o); return g; };
let tache = null; export const TACHE = () => tache ||= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: rond('rgba(24,10,22,.62)', 'rgba(24,10,22,0)') });
export const rond = (a, b, milieu = 0.15) => toile(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 32 * milieu, 32, 32, 32); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
