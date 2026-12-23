/* Les maps de Mutinerie. r : [x, z, largeur, profondeur] en unités (un robot fait un peu moins de 1 de large).
   salles : r, plus (morceaux en plus, pour les formes en L), sol, lumière. couloirs, cloisons (murs intérieurs), eau (où l'on ne marche pas).
   postes : les endroits où l'on fait quelque chose, au pied d'un objet. La grille, les images et les portes en sont déduites par maps.mjs. */
import { T, V, K, G, L, mt, mk, grp, M, env, P0, bx, cy, tex, tube, tronc, boule, droit, caisse, ecran, texte, mur, table, assise, chaise, plante, tapis, poste, danger, bande, trefle, plat, bidon, bouton, lumiere, arbre, ligne, cercle, casiers, pupitre, livres, lit, armoire, conteneur, liquide, en } from './objets.js';

const croix = (x, z) => mur(x, z, 1.2, 1.2, new T.MeshBasicMaterial({ map: tex(128, 128, (g) => { g.fillStyle = '#f4f2f4'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#ff2140'; g.fillRect(50, 20, 28, 88); g.fillRect(20, 50, 88, 28); }) }), 1);
const socle = (x, z, c = G.vert) => { cy(x, z, 1.15, .1, K.gris); const o = mk(new T.TorusGeometry(.95, .07, 10, 48), c, P0); o.rotation.x = Math.PI / 2; o.position.set(x, .13, z); };
const panneau = (x, z, w, l, o = {}) => mur(x, z, w, .62, texte([l], w, .62, { bg: '#12131a', c: '#ffd34d', pw: 512, ...o }), 1.55);
const combi = (X, Z) => { tronc(V(X, .75, Z), V(X, 1.6, Z), .34, .38, K.jaune, P0); boule(V(X, 2.05, Z), .33, K.jaune, P0); const v = mk(new T.PlaneGeometry(.4, .22), K.noir, P0); v.position.set(X, 2.05, Z + .33); for (const s of [-1, 1]) tronc(V(X + s * .16, .1, Z), V(X + s * .16, .8, Z), .15, .16, K.jaune, P0); };
const paillasse = (x, z, w, i = 0) => { bx(x, z, w, 1.3, 1.05, K.blanc); cy(x + .8, z + .6, .26, .55, [K.vert, K.rouge, K.bleu, K.jaune][i % 4], 1.05, .1); cy(x + 1.6, z + .6, .18, .45, K.jaune, 1.05); bx(x + 2.5, z + .3, .7, .6, .12, K.inox, 1.05, .02); if (w > 4) cy(x + 4, z + .6, .3, .6, liquide('#8effc0', '#1b8a50'), 1.05, .12); };
const cuve = (x, z, h = 2.1, c = '#7bffb2', e = '#1f9a58') => { cy(x, z, .9, h, new T.MeshPhysicalMaterial({ color: c, emissive: e, emissiveIntensity: .7, transparent: true, opacity: .6, roughness: .05 }), .4); cy(x, z, 1.05, .4, K.noir); cy(x, z, 1.05, .25, K.noir, h + .3); lumiere(x, 2, z + .7, c, 8, 6); };
const chaudiere = (x, z, m = K.rouge) => { droit([x, 1.3, z], [x + 3.4, 1.3, z], 1.15, m); for (const a of [0, 1.7, 3.4]) droit([x + a - .1, 1.3, z], [x + a + .1, 1.3, z], 1.24, K.noir); cy(x + .9, z - .3, .3, 1.2, K.inox, 2.2); bx(x - .2, z - 1.1, 3.8, 2.2, .25, K.gris); };
const ballon = (x, z, m) => boule(V(x, .3, z), .3, m, P0), orange = mt('#d8662a', .6);
const banc = (x, z, w, d = .55) => bx(x, z, w, d, .5, K.boisC);

function coeur(X, Z) {   // la cuve du réacteur
  const o = mk(new T.CylinderGeometry(4.6, 4.6, .5, 64), K.gris, P0); o.position.set(X, .25, Z);
  plat(X, Z, 3.9, new T.MeshBasicMaterial({ map: tex(512, 512, (g, W) => { const r = g.createRadialGradient(W / 2, W / 2, 10, W / 2, W / 2, W / 2); r.addColorStop(0, '#eaffff'); r.addColorStop(.3, '#5fe3ff'); r.addColorStop(.7, '#1477c9'); r.addColorStop(1, '#08365f'); g.fillStyle = r; g.fillRect(0, 0, W, W); }) }), .52);
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (i * i + j * j < 10) bx(X + i * .62 - .2, Z + j * .62 - .2, .4, .4, .35 + ((i + j) & 1) * .12, (i * 3 + j) % 5 == 0 ? K.rouge : K.inox, .52, .02);
  const a = mk(new T.TorusGeometry(4.25, .12, 12, 80), K.jaune, P0); a.rotation.x = Math.PI / 2; a.position.set(X, 1.25, Z); for (let i = 0; i < 20; i++) { const q = i / 20 * 6.283; cy(X + Math.cos(q) * 4.25, Z + Math.sin(q) * 4.25, .06, .8, K.jaune, .45); }
  lumiere(X, 2.2, Z, '#4fd0ff', 60, 13); for (let i = 0; i < 24; i++) { const q = i / 24 * 6.283; plat(X + Math.cos(q) * 5.2, Z + Math.sin(q) * 5.2, .16, i % 2 ? K.jaune : K.noir); }
}
const ecranControle = () => new T.MeshBasicMaterial({ map: tex(1024, 190, (g, W, H) => { g.fillStyle = '#07131f'; g.fillRect(0, 0, W, H); g.lineWidth = 4; g.strokeStyle = '#4fb4ff'; g.beginPath(); for (let x = 0; x < 330; x += 4) g.lineTo(24 + x, H * .6 + Math.sin(x * .05) * 26 + Math.sin(x * .17) * 9); g.stroke(); g.strokeStyle = '#ff3b55'; g.beginPath(); for (let x = 0; x < 330; x += 4) g.lineTo(24 + x, H * .34 + Math.sin(x * .03 + 2) * 16); g.stroke(); g.strokeStyle = '#7fe0ff'; g.lineWidth = 5; g.beginPath(); g.arc(W / 2, H / 2, 64, 0, 7); g.stroke(); g.beginPath(); g.arc(W / 2, H / 2, 38, 0, 7); g.stroke(); g.fillStyle = '#7fe0ff'; g.beginPath(); g.arc(W / 2, H / 2, 20, 0, 7); g.fill(); for (let i = 0; i < 9; i++) { g.fillStyle = i > 6 ? '#ff3b55' : '#ffc24a'; const h = 40 + ((i * 53) % 90); g.fillRect(690 + i * 34, H - 22 - h, 20, h); } }) });
const tableau = (lignes, w = 7.5) => new T.MeshBasicMaterial({ map: tex(768, 174, (g, W, H) => { g.fillStyle = '#1d3b30'; g.fillRect(0, 0, W, H); g.strokeStyle = '#a8703f'; g.lineWidth = 12; g.strokeRect(0, 0, W, H); g.fillStyle = '#e6efe9'; g.font = "900 58px 'Big'"; g.fillText(lignes[0], 40, 82); g.font = "900 42px 'Big'"; g.fillText(lignes[1], 44, 142); }) });

export const centrale = {
  nom: 'Centrale secrète', w: 90, h: 59, mur: ['#2f3038', '#4a4d59'], sol: ['tole', '#3b3e49', '#555a69', 3],
  salles: [
    { id: 'vestiaire', n: 'Vestiaire', r: [3, 3, 14, 9], plus: [[3, 12, 6, 4]], sol: ['carreau', '#8c8f98', '#6b6e78', 2], lum: '#eaf0ff', li: 28, neon: G.blanc },
    { id: 'controle', n: 'Salle de contrôle', r: [27, 2, 20, 11], sol: ['tole', '#343846', '#4a5064', 4], lum: '#a8c8ff', li: 34, neon: G.bleu },
    { id: 'directeur', n: 'Bureau du directeur', r: [47, 2, 7, 7], sol: ['moquette', '#4a1420', '#6a2030', 4], lum: '#ffcf9a', li: 20, neon: G.amb },
    { id: 'labo', n: 'Laboratoire', r: [61, 3, 16, 10], sol: ['carreau', '#a4adb5', '#7f8890', 2], lum: '#d8f5ff', li: 30, neon: G.vert },
    { id: 'blanche', n: 'Salle blanche', r: [77, 3, 9, 6], sol: ['carreau', '#d5dbe0', '#aeb6bf', 1.5], lum: '#ffffff', li: 9, neon: G.vert },
    { id: 'turbines', n: 'Turbines', r: [2, 23, 18, 14], sol: ['tole', '#4d4a4c', '#6a666a', 3], lum: '#ffd2a0', li: 36, neon: G.amb },
    { id: 'reacteur', n: 'Réacteur', r: [31, 20, 22, 17], sol: ['tole', '#3a3f4a', '#565d6c', 3], lum: '#7fd8ff', li: 40 },
    { id: 'securite', n: 'Sécurité', r: [57, 22, 8, 6], sol: ['moquette', '#252a3a', '#333a50', 4], lum: '#8fb4ff', li: 20, neon: G.bleu },
    { id: 'dechets', n: 'Déchets', r: [69, 20, 19, 14], sol: ['beton', '#55534a', '#444', 5], lum: '#ffe08a', li: 34, neon: G.amb },
    { id: 'quai', n: 'Quai secret', r: [2, 43, 24, 13], sol: ['beton', '#41434d', '#444', 5], lum: '#ff6a78', li: 36 },
    { id: 'pompes', n: 'Pompes', r: [33, 43, 15, 11], sol: ['tole', '#46414a', '#625c68', 3], lum: '#ff8a7a', li: 28 },
    { id: 'repos', n: 'Salle de repos', r: [52, 43, 15, 13], sol: ['bois', '#7a5238', '#6d4830', 4], lum: '#ffd9a8', li: 34, neon: G.amb },
    { id: 'infirmerie', n: 'Infirmerie', r: [72, 38, 16, 10], sol: ['damier', '#c3c7cc', '#9aa0a8', 2], lum: '#f2f6ff', li: 28, neon: G.blanc },
    { id: 'electricite', n: 'Électricité', r: [72, 51, 16, 7], sol: ['tole', '#3d3a30', '#5a5648', 3], lum: '#ffe27a', li: 24, neon: G.amb },
  ],
  couloirs: [[17, 5, 10, 3.4], [47, 10, 14, 3], [11, 12, 3.4, 11], [11, 15, 67, 3], [36, 13, 4, 2], [40, 18, 4, 2], [63, 13, 3, 2], [59.6, 28, 3, 2.4], [74, 18, 3, 2], [20, 28, 11, 3.4], [53, 30.4, 16, 3.2], [8, 37, 3.4, 6], [40, 37, 3.4, 6], [26, 48, 7, 3.4], [48, 47, 4, 3.4], [55, 33.6, 3.4, 9.4], [67, 45, 5, 3.2], [79, 34, 3.4, 4], [82, 48, 3.2, 3], [67, 52, 5, 3.2]],
  cloisons: [[46.7, 2, .6, 2.4], [46.7, 7, .6, 2], [76.7, 3, .6, 1.8], [76.7, 7.3, .6, 1.7],
    [34.3, 22.4, 3.4, .5], [34.3, 22.4, .5, 2.6], [46.3, 22.4, 3.4, .5], [49.2, 22.4, .5, 2.6], [34.3, 34.1, 3.4, .5], [34.3, 32, .5, 2.6], [46.3, 34.1, 3.4, .5], [49.2, 32, .5, 2.6],
    [17, 45.8, .5, 5], [17, 45.8, 4, .5], [41.6, 49.6, .5, 4.4], [9, 9.4, .5, 2.6]],
  eau: [[2, 51.5, 14.4, 4.5]],
  bouton: [59.5, 49.6], depart: [59.5, 49.6],
  postes: [
    { id: 'bouton', x: 59.5, z: 50.9 }, { id: 'cameras', x: 61, z: 25.2, s: 'securite' }, { id: 'registre', x: 37, z: 8.2, s: 'controle' }, { id: 'constantes', x: 86.6, z: 42.9, s: 'infirmerie' },
    { id: 'lumieres', x: 77, z: 53.2, s: 'electricite' }, { id: 'radio', x: 50.4, z: 6.2, s: 'directeur' }, { id: 'tenir1', x: 32.3, z: 24, s: 'reacteur' }, { id: 'tenir2', x: 51.8, z: 24, s: 'reacteur' }, { id: 'codes1', x: 24, z: 7.6, s: 'couloir' }, { id: 'codes2', x: 63.5, z: 32.8, s: 'couloir' },
  ],
  sabotages: { tenir: 'Surchauffe du réacteur', codes: 'Fuite de gaz toxique', lumieres: 'Coupure de courant', radio: 'Radio brouillée' },
  trappes: [[[15.6, 10.8], [3.6, 36], [24.6, 44.2]], [[28.2, 11.8], [32, 36], [64, 23.6]], [[76, 11.9], [83.6, 24]], [[73, 47], [87, 57], [53, 55]]],
  cameras: [{ n: 'Galerie nord', x: 25, z: 16.5 }, { n: 'Couloir est', x: 60, z: 32 }, { n: 'Couloir des turbines', x: 25.5, z: 29.7 }, { n: 'Couloir de l’infirmerie', x: 69.5, z: 46.6 }],
  taches: [
    { id: 'badge', j: 'badge', n: 'Passer le badge', l: 'commune', e: [['controle', 45.6, 11.9]] },
    { id: 'cables', j: 'cables', n: 'Réparer les câbles', l: 'commune', hasard: 3, e: [['turbines', 18, 25.2], ['controle', 27.9, 5.9], ['pompes', 47.2, 52.6], ['dechets', 70.4, 21.4], ['electricite', 73, 53.2], ['repos', 53, 46.2]] },
    { id: 'code', j: 'code', n: 'Taper le code du sas', l: 'commune', e: [['vestiaire', 16.2, 9.6]] },
    { id: 'aiguille', j: 'jauge', n: 'Calmer la turbine', l: 'courte', e: [['turbines', 9, 28.4]] },
    { id: 'barres', j: 'curseurs', n: 'Régler les barres du réacteur', l: 'courte', e: [['reacteur', 42, 34.3]] },
    { id: 'ordre', j: 'ordre', n: 'Relancer les pupitres', l: 'courte', e: [['controle', 31.2, 8.4]] },
    { id: 'memoire', j: 'memoire', n: 'Démarrer le réacteur', l: 'longue', e: [['reacteur', 36.4, 28.5]] },
    { id: 'tri', j: 'tri', n: 'Trier les déchets', l: 'courte', e: [['dechets', 78.9, 25]] },
    { id: 'valve', j: 'valve', n: 'Ouvrir les vannes', l: 'courte', e: [['pompes', 37.8, 46.4]] },
    { id: 'valve2', j: 'valve', n: 'Purger les pompes', l: 'longue', e: [['pompes', 34.8, 46.4], ['pompes', 45.4, 46.4], ['pompes', 36, 49.6]] },
    { id: 'dosage', j: 'dosage', n: 'Doser l’échantillon', l: 'courte', e: [['labo', 64, 6]] },
    { id: 'viser', j: 'viser', n: 'Chasser les rats du quai', l: 'longue', e: [['quai', 14, 50.6]] },
    { id: 'carburant', j: 'dosage', n: 'Ravitailler le sous-marin', l: 'longue', e: [['dechets', 71, 31], ['quai', 8, 50.6]] },
    { id: 'transfert', j: 'transfert', n: 'Envoyer les données', l: 'longue', e: [['labo', 74, 6], ['controle', 42.4, 8.4]] },
    { id: 'transfert2', j: 'transfert', n: 'Copier les plans', l: 'longue', e: [['securite', 58.2, 26.8], ['directeur', 52.8, 7.8]] },
    { id: 'scan', j: 'scan', n: 'Passer le scanner', l: 'longue', visible: 1, e: [['infirmerie', 79.8, 44.2]] },
    { id: 'frotter', j: 'frotter', n: 'Nettoyer la salle blanche', l: 'courte', e: [['blanche', 81.5, 7.4]] },
    { id: 'frequence', j: 'frequence', n: 'Caler la fréquence', l: 'courte', e: [['directeur', 52.4, 4.8]] },
    { id: 'disjoncteurs', j: 'curseurs', n: 'Équilibrer le courant', l: 'courte', e: [['electricite', 81, 56.4]] },
    { id: 'douches', j: 'valve', n: 'Couper les douches', l: 'courte', e: [['vestiaire', 4, 14.6]] },
    { id: 'cafe', j: 'jauge', n: 'Faire le café', l: 'courte', e: [['repos', 62.6, 45.2]] },
    { id: 'caisses', j: 'tri', n: 'Ranger la livraison', l: 'courte', e: [['quai', 21.6, 47]] },
    { id: 'pharmacie', j: 'ordre', n: 'Classer les médicaments', l: 'courte', e: [['infirmerie', 86.4, 46.4]] },
    { id: 'fumees', j: 'viser', n: 'Souffler les poussières', l: 'courte', e: [['blanche', 85, 7.4]] },
  ],
  deco() {
    // vestiaire
    for (let i = 0; i < 11; i++) { bx(3.3 + i * 1.15, 3.1, 1.05, 1.1, 2.2, i % 3 == 1 ? K.rouge : K.gris); bx(3.5 + i * 1.15, 4.2, .6, .04, .08, K.noir, 1.7, .01); }
    for (let i = 0; i < 4; i++) bx(5 + i * 1.15, 7.3, 1.05, 1, 2, i % 2 ? K.gris : K.rouge); banc(5, 6, 4.6); banc(5, 8.6, 3.4);
    for (let i = 0; i < 3; i++) combi(11 + i * 1.2, 7.7); for (const X of [3.1]) for (let i = 0; i < 2; i++) { bx(3, 12.6 + i * 1.7, 2.2, .12, 1.9, K.bleu); plat(4, 13.5 + i * 1.7, .3, K.noir); } droit([3.4, 2.2, 12.2], [3.4, 2.2, 15.8], .08, K.inox);
    // sas du couloir
    for (const X of [20, 22]) { bx(X, 5.02, .3, .5, 2.4, K.inoxS); bx(X, 7.9, .3, .48, 1, K.inoxS); } bande(20.4, 5.2, 1.5, .4); bande(20.4, 7.8, 1.5, .4); panneau(17.6, 5, 2, 'SAS');
    // contrôle
    mur(37, 2, 13, 1.75, ecranControle(), .75);
    for (let i = 0; i < 7; i++) { const a = (i - 3) * .27, X = 37 + Math.sin(a) * 8.6, Z = -.6 + Math.cos(a) * 7.4; const g = grp(P0, X, 0, Z); en(X, Z, () => { P0.rotation.y = a + Math.PI; bx(-1.05, -.6, 2.1, 1.2, .95, K.gris); ecran(0, 1.25, -.1, 1.3, .55, [G.bleu, G.bleu, G.amb, G.rouge, G.bleu, G.vert, G.bleu][i]); for (let j = 0; j < 5; j++) bx(-.8 + j * .36, .2, .2, .2, .06, [G.rouge, G.blanc, G.amb, G.vert, G.blanc][j], .95, .01); }); }
    bx(33.2, 10.4, 7.6, 1.1, 1, K.gris); for (let i = 0; i < 5; i++) ecran(34 + i * 1.5, 1.4, 10.8, 1.2, .55, [G.bleu, G.vert, G.bleu, G.amb, G.bleu][i]); for (const X of [27.3, 45.3]) bx(X, 2.2, 1.3, 2.6, 2.2, K.noir); armoire(27.2, 9.2); bx(44.9, 10.5, 1.5, .9, 1.1, K.jaune); bx(45.2, 10.7, .9, .5, .1, G.bleu, 1.1, .01);
    // directeur
    bx(49, 4.2, 3, 1.2, 1.05, K.bois); ecran(50.4, 1.55, 4.7, 1, .6, G.rouge); chaise(50.4, 3.4, K.rouge); bx(47.6, 2.1, 1.4, .8, 2.1, K.boisC); bx(52.2, 2.1, 1.5, .8, 1.3, K.noir); cy(53, 2.6, .3, .3, G.amb, 1.3); tapis(48.6, 5.8, 3.8, 2.6, '#7d1428'); plante(53.3, 8.3);
    // couloir est du contrôle
    caisse(55.4, 10.2, 1.1); caisse(56.6, 10.2, .9); 
    // labo
    for (let i = 0; i < 3; i++) paillasse(61.6 + i * 5, 3.3, 4.2, i); paillasse(67.4, 7.6, 5.4, 1); bx(68.4, 8, 1.1, .7, .6, K.noir, 1.05); paillasse(61.4, 9.2, 2.4 + .8, 2); bx(72, 11.6, 3, 1.2, 2, K.inoxS); cuve(75.4, 8.9 + .2, 1.5);
    // salle blanche
    for (const X of [78.6, 81.2, 83.8]) cuve(X, 4.4, 1.6, ['#7bffb2', '#ff7b9a', '#8fd0ff'][Math.round((X - 78.6) / 2.6)], ['#1f9a58', '#a01f45', '#1f5fa0'][Math.round((X - 78.6) / 2.6)]); 
    // galerie nord
    droit([12, 2.2, 15.3], [35, 2.2, 15.3], .2, K.rouge); droit([44, 2.2, 15.3], [62, 2.2, 15.3], .2, K.inox); caisse(27, 15.2, 1.1); caisse(28.2, 15.2, .9); bidon(51.6, 15.8); bidon(52.8, 15.8); caisse(68.8, 15.2, 1.2); plante(77.2, 15.8); panneau(20, 15, 2.6, 'GALERIE');
    // turbines
    en(0, 7, () => { for (const Z of [18.6, 24.4]) { droit([4, 1.35, Z], [7.6, 1.35, Z], 1.25, K.inox); droit([7.6, 1.35, Z], [11.6, 1.35, Z], .95, K.rouge); droit([11.6, 1.35, Z], [14.4, 1.35, Z], 1.2, K.inoxS); for (const X of [4, 5.8, 7.6, 11.6, 13, 14.4]) droit([X - .12, 1.35, Z], [X + .12, 1.35, Z], 1.36, K.noir); droit([14.4, 1.35, Z], [16.2, 1.35, Z], .22, K.inox); bx(3.6, Z - 1.5, 11.4, 3, .35, K.gris); } bande(3, 20.7, 13, .35); });
    armoire(17, 23.2, 2.2, 1.2, G.amb); for (const X of [13.4, 14.8, 16.2]) bidon(X, 36.2); caisse(2.4, 34, 1.2);
    // couloir turbines-réacteur
    droit([20.5, 2.2, 28.3], [30.6, 2.2, 28.3], .18, K.rouge); bx(24.5, 28.1, 1.6, .5, 1.2, K.gris);
    // réacteur
    coeur(42, 28.5); for (const [a, b] of [[31.4, 39.4], [44.6, 52.6]]) { droit([a, .45, 20.6], [b, .45, 20.6], .32, K.rouge); droit([a, 1.15, 20.6], [b, 1.15, 20.6], .22, K.inox); }
    for (const X of [32.6, 51.4]) plat(X, 35.4, .95, trefle('#e8b016', '#17171b')); for (const [X, r] of [[31.2, 1], [52, -1]]) { bx(X, 22.6, .8, 2.8, 1.1, K.gris); bx(X + .1, 23.2, .6, 1.4, .1, G.rouge, 1.1, .01); } bx(39.6, 33.6 + 1.9, 4.8, .9, 1.05, K.gris); for (let i = 0; i < 6; i++) bx(39.9 + i * .72, 35.7, .4, .4, .1, [G.bleu, G.vert, G.amb][i % 3], 1.05, .01);
    // sécurité
    bx(58, 22.2, 6, 1.2, 1, K.noir); for (let i = 0; i < 4; i++) ecran(58.8 + i * 1.45, 1.75, 22.6, 1.25, .8, [G.bleu, G.vert, G.bleu, G.amb][i]); chaise(61, 24.2, K.rouge); bx(57.2, 24.6, .9, 1.6, 1.2, K.gris); armoire(63.6, 25.6 + 1.2, 1.2, 1); plante(57.7, 27.4);
    // déchets
    conteneur(71.4, 23, 6, 2.2, K.jaune); conteneur(80.2, 22.6, 2.4, 6, K.vert); conteneur(71.8, 27.5, 6.2, 2.2, K.rouge); conteneur(85, 25.6, 2.6, 5.2, K.bleu);
    for (const [X, Z] of [[69.8, 25.8], [69.8, 27], [84.2, 21], [85.4, 21], [86.8, 22.4], [79.2, 28.6], [79.2, 29.8], [86.6, 32.8], [85.4, 32.8], [70, 23.2]]) bidon(X, Z); plat(78.9, 21.8, .8, trefle('#e8b016', '#17171b')); bande(78.6, 33.4, 4.4, .4);
    en(29.3, 7.8, () => { bx(51.8 + .4, 23.9, 2, 1.4, 1, K.jaune, .25); bx(52.5, 24, .12, 1.2, 1.4, K.noir, 1.2, .02); bx(53.9, 24, .12, 1.2, 1.4, K.noir, 1.2, .02); bx(52.4, 23.9, 1.7, 1.4, .1, K.noir, 2.5, .03); });
    // couloir réacteur-déchets
    caisse(56.6, 30.5, 1.1); caisse(65.8, 30.5, .9); bx(62.9, 33.05, 1.2, .5, 1.1, K.gris); bx(63.1, 33.1, .8, .3, .08, G.vert, 1.1, .01); bx(23.4, 5.05, 1.2, .5, 1.2, K.gris); bx(23.6, 5.15, .8, .3, .08, G.vert, 1.2, .01);
    // quai secret et sous-marin
    { const w = mk(new T.PlaneGeometry(14.2, 4.4), new T.MeshPhysicalMaterial({ color: '#0c3040', roughness: .08, envMap: env, envMapIntensity: .9 }), P0); w.rotation.x = -Math.PI / 2; w.position.set(9.2, .03, 53.75); bande(2.2, 51, 14.3, .4); const q = mk(new T.SphereGeometry(1, 48, 32), K.rouge, P0); q.scale.set(5, 1.25, 1.4); q.position.set(9, .5, 53.7); const s = mk(new T.CapsuleGeometry(.6, 1, 8, 24), K.rougeS, P0); s.rotation.z = Math.PI / 2; s.position.set(9.6, 1.8, 53.7); droit([10, 2, 53.7], [10, 3.4, 53.7], .09, K.inox); for (const X of [6.6, 12.4]) cy(X, 53.7, .4, .08, K.noir, 1.66); }
    for (const [X, Z, s, y, m] of [[18.4, 43.3, 1.5, 0], [20, 43.3, 1.3, 0], [18.8, 43.4, 1.1, 1.28], [2.4, 43.4, 1.4, 0, K.vert], [3.9, 43.4, 1.2, 0], [22.6, 53.4, 1.6, 0, K.vert], [20.9, 53.8, 1.3, 0], [24.3, 53.2, 1.2, 0], [18.2, 48.2, 1.2, 0], [22.2, 48.4 - 3.2, 1.2, 0]]) caisse(X, Z, s, y, m); conteneur(3, 46.4, 5, 2, K.rougeS); bx(13.4, 43.2, 2.4, 1.2, 1.1, K.gris); ecran(14.6, 1.5, 43.7, 1.2, .6, G.rouge);
    // pompes
    for (const [X, m] of [[34.8, K.inox], [37.8, K.rouge], [45.4, K.inox]]) { cy(X, 44.6, .95, 1.6, m); cy(X, 44.6, 1.05, .15, K.noir, 1.6); droit([X, 1.8, 44.6], [X, 2.2, 43.3], .16, K.inoxS); const v = mk(new T.TorusGeometry(.4, .08, 10, 28), K.jaune, P0); v.rotation.x = Math.PI / 2; v.position.set(X, 1.95, 44.8); } droit([33.3, 2.2, 43.3], [47.7, 2.2, 43.3], .24, K.rouge);
    for (const [X, m] of [[36, K.rouge], [39.2, K.inox]]) { cy(X, 51.9, 1.35, 2.2, m); cy(X, 51.9, 1.42, .15, K.noir, .5); cy(X, 51.9, 1.42, .15, K.noir, 1.6); } droit([37.2, .5, 51.9], [38, .5, 51.9], .25, K.jaune); armoire(46.4, 50.8, 1.3, 1, G.amb); bidon(43.2, 53.2); bidon(44.4, 53.2); bidon(47.2, 44.4);
    // salle de repos
    bouton(59.5, 49.6); for (const [X, Z] of [[55.2, 51.6 + 1.6], [63.9, 49.4], [55, 47.4 + .4]]) { cy(X, Z, .95, .12, K.boisC, .95); cy(X, Z, .12, .95, K.noir); chaise(X - 1.3, Z, K.rouge); chaise(X + 1.3, Z, K.rouge); }
    bx(60.4, 43.1, 6.2, 1.2, 1.1, K.boisC); bx(62, 43.2, .9, .8, .8, K.noir, 1.1); bx(64, 43.2, 1.2, .7, .5, K.inox, 1.1); cy(61, 43.7, .2, .35, K.rouge, 1.1); bx(53, 43.1, 1.5, 1.3, 2.2, K.rouge); mur(53.75, 44.4, 1.1, 1.2, G.amb, .7); assise(60.6, 54.6, 4.4, 1.2, K.rouge, 's'); tapis(57.4, 52.4, 3 + 5, 2, '#5a1626'); plante(66.2, 55); plante(52.8, 50.8 + .4); ecran(57.3 + .2, 1.6, 55.6, 1.4, .8, G.bleu); bx(56.6, 55.2, 1.8, .7, .8, K.bois);
    // infirmerie
    for (const [X, m] of [[72.6, K.bleu], [76, K.rouge], [83.2, K.bleu]]) lit(X, 38.3, m); for (const X of [75.2, 78.5, 82.7]) bx(X, 38.1, .1, 3.6, 1.9, K.creme, .1, .02); bx(85.8, 38.2, 2, 1, 1.9, K.blanc); croix(86.8, 39.2); bx(86.2, 40.8, 1.6, 1.4, 1, K.gris); ecran(87, 1.5, 41.4, 1.2, .7, G.vert); socle(79.8, 44.2, G.vert); lumiere(79.8, 1.6, 44.2, '#5fffa0', 7, 5); bx(85.4, 47, 2.4, .9, 1.1, K.blanc); for (let i = 0; i < 4; i++) cy(85.8 + i * .5, 47.4, .13, .35, [K.rouge, K.bleu, K.jaune, K.vert][i], 1.1); bx(72.2, 43.2 + .2, .8, 1.4, 1, K.blanc); plante(77.8, 47.3);
    // électricité
    for (let i = 0; i < 7; i++) armoire(72.3 + i * 1.3, 51.1, 1.2, 1.1, [G.vert, G.amb, G.rouge][i % 3]); for (let i = 0; i < 4; i++) armoire(74.6 + i * 1.3, 54.6, 1.2, .9, G.vert); bx(82.4, 55, 3, .9, 1.8, K.noir);  bande(80.2, 54.4, .3, 3); bx(86.6, 53.4, 1.2, 1.6, 1.4, K.jaune); 
    // couloirs du sud
    caisse(56.9 + .5, 38.4, .9); plante(55.6, 41.6); bidon(29.4, 48.7); bidon(30.6, 48.7); caisse(8.2, 39, 1); plante(68, 45.7);
  },
};

export const lycee = {
  nom: 'Lycée', w: 93, h: 59, mur: ['#5a4a46', '#7d6a63'], sol: ['damier', '#c9c0b8', '#a89d95', 2],
  salles: [
    { id: 'classe1', n: 'Classe 101', r: [2, 2, 14, 10], sol: ['bois', '#8a5f3e', '#7b5335', 4], lum: '#ffe2bd', li: 30 },
    { id: 'classe2', n: 'Classe 102', r: [19, 2, 14, 10], sol: ['bois', '#8a5f3e', '#7b5335', 4], lum: '#ffe2bd', li: 30, neon: G.bleu },
    { id: 'chimie', n: 'Labo de chimie', r: [36, 2, 15, 10], sol: ['carreau', '#9aa7a6', '#7a8786', 2], lum: '#dcfff0', li: 30, neon: G.vert },
    { id: 'reserve', n: 'Réserve', r: [51, 2, 6, 6], sol: ['beton', '#5a564f', '#444', 5], lum: '#ffe0a0', li: 18, neon: G.vert },
    { id: 'cdi', n: 'CDI', r: [60, 2, 18, 12], sol: ['moquette', '#6a2431', '#84303f', 4], lum: '#ffd09a', li: 34, neon: G.amb },
    { id: 'info', n: 'Salle info', r: [81, 2, 9, 12], sol: ['moquette', '#2a3246', '#38435c', 4], lum: '#a9ccff', li: 26, neon: G.bleu },
    { id: 'couloir', n: 'Couloir des casiers', r: [2, 16.5, 88, 4.5], sol: ['damier', '#d8d0c8', '#a5353f', 2.25], lum: '#fff0e0', li: 20 },
    { id: 'toilettes', n: 'Toilettes', r: [2, 25, 9, 9], sol: ['damier', '#c6d0d6', '#8397a3', 1.5], lum: '#eef6ff', li: 24, neon: G.blanc },
    { id: 'viesco', n: 'Vie scolaire', r: [15, 25, 11, 9], sol: ['bois', '#775036', '#6a462f', 4], lum: '#ffcf9a', li: 26 },
    { id: 'cour', n: 'Cour', r: [31, 25, 28, 20], sol: ['beton', '#5f6068', '#444', 5], lum: '#a8b8ff', li: 32 },
    { id: 'cantine', n: 'Cantine', r: [64, 25, 24, 14], sol: ['carreau', '#c0b29c', '#9c8f7b', 2.4], lum: '#ffdca8', li: 38 },
    { id: 'cuisine', n: 'Cuisine', r: [65, 43, 14, 10], sol: ['carreau', '#8d929c', '#6a6f7a', 2], lum: '#eef2ff', li: 30, neon: G.blanc },
    { id: 'infirmerie', n: 'Infirmerie', r: [82, 43, 8, 10], sol: ['damier', '#c3c7cc', '#9aa0a8', 2], lum: '#f2f6ff', li: 24, neon: G.blanc },
    { id: 'gymnase', n: 'Gymnase', r: [2, 39, 24, 17], sol: ['bois', '#c4854a', '#b4773f', 4], lum: '#fff2dc', li: 42 },
    { id: 'vestiaires', n: 'Vestiaires', r: [30, 49, 12, 8], sol: ['carreau', '#93a0aa', '#74818b', 1.6], lum: '#eaf4ff', li: 26, neon: G.bleu },
    { id: 'chaufferie', n: 'Chaufferie', r: [47, 49, 13, 8], sol: ['tole', '#4a4145', '#665a60', 3], lum: '#ff9a6a', li: 30 },
  ],
  couloirs: [[7, 12, 3.2, 4.5], [24, 12, 3.2, 4.5], [42, 12, 3.2, 4.5], [67, 14, 3.2, 2.5], [84, 14, 3.2, 2.5], [16, 6, 3, 3], [5, 21, 3.2, 4], [19, 21, 3.2, 4], [42, 21, 6, 4], [74, 21, 3.2, 4], [59, 32, 5, 3.2], [26, 29, 5, 3.2], [5, 34, 3.2, 5], [18, 34, 3.2, 5], [26, 51, 4, 3.2], [34, 45, 3.2, 4], [42, 52, 5, 3.2], [52, 45, 3.2, 4], [70, 39, 3.2, 4], [60, 50, 5, 3.2], [85, 39, 3.2, 4], [79, 47, 3, 3.2]],
  cloisons: [[50.7, 2, .6, 1.8], [50.7, 6.2, .6, 1.8], [2, 50.4, 5.4, .5], [6.9, 50.4, .5, 2.6], [71.5, 8.4, .5, 5.6], [20.6, 29.6, .5, 4.4], [20.6, 29.6, 2.4, .5], [35.6, 53.2, .5, 3.8]],
  bouton: [45, 34.6], depart: [45, 34.6],
  postes: [
    { id: 'bouton', x: 45, z: 35.9 }, { id: 'cameras', x: 24.2, z: 31.8, s: 'viesco' }, { id: 'registre', x: 17.4, z: 30, s: 'viesco' }, { id: 'constantes', x: 84.2, z: 45.2, s: 'infirmerie' },
    { id: 'lumieres', x: 58, z: 51.2, s: 'chaufferie' }, { id: 'radio', x: 88.4, z: 11, s: 'info' }, { id: 'tenir1', x: 48.3, z: 51, s: 'chaufferie' }, { id: 'tenir2', x: 58.8, z: 55.8, s: 'chaufferie' }, { id: 'codes1', x: 49, z: 10.6, s: 'chimie' }, { id: 'codes2', x: 77.6, z: 46.2, s: 'cuisine' },
  ],
  sabotages: { tenir: 'La chaudière va exploser', codes: 'Boule puante géante', lumieres: 'Coupure de courant', radio: 'Haut-parleurs brouillés' },
  trappes: [[[14.8, 11], [3, 33], [3, 51.8]], [[55.8, 7], [61, 13], [82, 13]], [[32, 44], [41, 50], [48, 56]], [[87, 38], [66, 52], [89, 44]]],
  cameras: [{ n: 'Couloir ouest', x: 17, z: 19 }, { n: 'Couloir est', x: 72, z: 19 }, { n: 'Entrée de la cour', x: 45, z: 24.5 }, { n: 'Couloir du gymnase', x: 28.5, z: 52.6 }],
  taches: [
    { id: 'badge', j: 'badge', n: 'Passer la carte de cantine', l: 'commune', e: [['cantine', 78.8, 27.6]] },
    { id: 'cables', j: 'cables', n: 'Réparer les câbles', l: 'commune', hasard: 3, e: [['info', 82.6, 10.6], ['chaufferie', 50.4, 51], ['couloir', 3.2, 19], ['viesco', 24.8, 26.8], ['vestiaires', 41, 55.8], ['reserve', 55.8, 4]] },
    { id: 'code', j: 'code', n: 'Taper le code du portail', l: 'commune', e: [['cour', 57.8, 27]] },
    { id: 'copies', j: 'tri', n: 'Ranger les copies', l: 'courte', e: [['classe1', 6.6, 4.6]] },
    { id: 'tableau', j: 'frotter', n: 'Effacer le tableau', l: 'courte', e: [['classe2', 28, 3.2]] },
    { id: 'chimie', j: 'dosage', n: 'Doser le mélange', l: 'courte', e: [['chimie', 40, 6.4]] },
    { id: 'chimie2', j: 'memoire', n: 'Refaire l’expérience', l: 'longue', e: [['chimie', 46, 9.6]] },
    { id: 'flacons', j: 'ordre', n: 'Classer les flacons', l: 'courte', e: [['reserve', 54, 4.2]] },
    { id: 'livres', j: 'tri', n: 'Ranger les livres', l: 'courte', e: [['cdi', 64, 8]] },
    { id: 'silence', j: 'frequence', n: 'Régler la radio du CDI', l: 'courte', e: [['cdi', 74.2, 12.8]] },
    { id: 'exposes', j: 'transfert', n: 'Rendre l’exposé', l: 'longue', e: [['info', 86.4, 10], ['viesco', 19.6, 31.2]] },
    { id: 'notes', j: 'transfert', n: 'Pirater les notes', l: 'longue', e: [['viesco', 17.4, 27], ['info', 83.4, 9.4]] },
    { id: 'lavabo', j: 'valve', n: 'Fermer les robinets', l: 'courte', e: [['toilettes', 3.8, 29]] },
    { id: 'toilettes', j: 'jauge', n: 'Déboucher les toilettes', l: 'courte', e: [['toilettes', 7.6, 27.6]] },
    { id: 'pigeons', j: 'viser', n: 'Chasser les pigeons', l: 'longue', e: [['cour', 37, 34]] },
    { id: 'ballons', j: 'viser', n: 'Gonfler les ballons', l: 'courte', e: [['gymnase', 8.6, 54]] },
    { id: 'paniers', j: 'jauge', n: 'Marquer trois paniers', l: 'courte', e: [['gymnase', 21.4, 47.4]] },
    { id: 'score', j: 'ordre', n: 'Remettre le score à zéro', l: 'courte', e: [['gymnase', 13, 42.6]] },
    { id: 'chauffage', j: 'curseurs', n: 'Régler le chauffage', l: 'courte', e: [['chaufferie', 51, 53]] },
    { id: 'radiateurs', j: 'valve', n: 'Purger les radiateurs', l: 'longue', e: [['chaufferie', 55.4, 53], ['classe1', 3, 10.8], ['gymnase', 24.8, 41]] },
    { id: 'plats', j: 'dosage', n: 'Remplir les carafes', l: 'longue', e: [['cuisine', 67.6, 45.4], ['cantine', 67, 27.6]] },
    { id: 'vaisselle', j: 'frotter', n: 'Faire la vaisselle', l: 'courte', e: [['cuisine', 76, 45.4]] },
    { id: 'scan', j: 'scan', n: 'Passer la visite médicale', l: 'longue', visible: 1, e: [['infirmerie', 85, 48.4]] },
    { id: 'casier', j: 'code', n: 'Ouvrir le casier', l: 'courte', e: [['couloir', 55, 18]] },
    { id: 'douches', j: 'valve', n: 'Régler les douches', l: 'courte', e: [['vestiaires', 32, 55.4]] },
  ],
  deco() {
    // classe 101
    mur(8.5, 2, 7.5, 1.7, tableau(['Contrôle surprise', 'E = mc²  ?']), .75); bx(3, 3.4, 2.8, 1.1, 1.05, K.bois); cy(4.8, 3.9, .28, .5, K.bleu, 1.05); for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) pupitre(3 + i * 2.5, 5.8 + r * 2.3 + (i % 2) * .1); bx(13.6, 2.1, 2, .8, 2, K.boisC); plante(15.3, 4);
    // classe 102 : tables en îlots
    mur(26, 2, 7.5, 1.7, tableau(['Exposé : les mutineries', 'à rendre pour hier']), .75); bx(20, 3, 2.6, 1.1, 1.05, K.bois); for (const X of [21, 25.6 + .4, 29.6 + .6]) for (const Z of [6.6, 9.6]) { if (X > 23 && X < 28 && Z > 9) continue; bx(X, Z, 2.2, 1.3, .12, K.boisC, .88, .02); bx(X + .9, Z + .4, .4, .4, .88, K.noir); chaise(X - .3, Z + .6, K.bleu); chaise(X + 2.5, Z + .6, K.bleu); bx(X + .4, Z + .3, .7, .5, .06, K.blanc, 1, .01); } bx(31.6, 2.1, 1.2, .8, 2, K.boisC); cy(32, 3.6, .35, .5, K.bleu, 0);
    // chimie
    mur(42.6, 2, 4, 1.5, new T.MeshBasicMaterial({ map: tex(512, 192, (g, W, H) => { g.fillStyle = '#f1eee9'; g.fillRect(0, 0, W, H); const c = ['#d9384c', '#f0a93b', '#4a90d9', '#54b37a']; for (let i = 0; i < 16; i++) for (let j = 0; j < 5; j++) if (!(j < 2 && i > 1 && i < 12) && !(j == 0 && i > 0 && i < 15)) { g.fillStyle = c[(i < 2 ? 0 : i < 11 ? 1 : i < 14 ? 2 : 3)]; g.fillRect(20 + i * 30, 22 + j * 31, 26, 27); } }) }), .85);
    for (let r = 0; r < 2; r++) for (const X of [37, 43.6]) { const Z = 4.4 + r * 3.2; paillasse(X, Z, 5, r * 2 + (X > 40 ? 1 : 0)); chaise(X + 1.3, Z + 1.7); chaise(X + 3.6, Z + 1.7); } bx(36.2, 2.1, 2.6, .9, 2, K.inoxS); bx(48.4, 11.1, 1.8, .8, 1.2, K.gris); bx(48.7, 11.2, 1.2, .4, .08, G.vert, 1.2, .01);
    // réserve
    for (const Z of [2.1]) for (let i = 0; i < 2; i++) { bx(51.6 + i * 2.6, Z, 2.4, .9, 2, K.inoxS); for (let j = 0; j < 5; j++) cy(51.9 + i * 2.6 + j * .42, Z + .95, .13, .34, [K.vert, K.rouge, K.bleu, K.jaune, K.blanc][(i + j) % 5], .5 + (j % 2) * .7); } caisse(52, 6.8, 1.1); caisse(53.2, 6.9, .9);
    // CDI
    livres(60.3, 2.1, 8.4); livres(69, 2.1, 8.6); livres(61.8, 5.6, 5.2); livres(61.8, 9.4 - .2, 5.2); livres(69.2, 5.6, 4.4); livres(60.2, 11.4 + .6, 0 + 3.4); for (const Z of [6.9, 10.8]) { cy(75.6, Z, .95, .12, K.boisC, .95); cy(75.6, Z, .12, .95, K.noir); chaise(74.2, Z, K.rouge); chaise(77, Z, K.rouge); } bx(73, 13 - .2, 0 + .01, .01, .01, K.bois); bx(75.2, 13, 2.6, .9, 1.05, K.bois); bx(68.2, 11, 2.6, 1, 1.05, K.bois); ecran(69.4, 1.5, 11.4, 1, .6, G.bleu);
    // salle info
    for (const Z of [3, 6.9]) for (const X of [81.6, 84.6, 87.4]) poste(X, Z, [G.bleu, G.vert, G.rouge][(Math.round(X) + Z | 0) % 3]); for (let i = 0; i < 2; i++) armoire(81.2 + i * 1.3, 11 - 1.7, 1.2, 1, G.bleu); bx(88.6, 11.8, 1.3, 1.8, 1, K.gris); ecran(89.1, 1.4, 12.2, 1, .6, G.amb);
    // couloir
    casiers(11, 16.6, 15); casiers(28, 16.6, 17); casiers(46, 16.6, 25); casiers(71, 16.6, 15); casiers(2.3, 16.6, 5, K.bleu); bx(23, 16.6, .9, .9, 2.1, K.noir); bx(87.8, 16.6, 1.8, 1.2, 2.2, K.rouge); mur(88.7, 17.8, 1.3, 1.3, G.amb, .6); for (const X of [12, 30, 52, 63.5, 80]) banc(X, 20.2, 3); plante(17.2, 20.4); plante(28.8, 20.4); plante(60, 20.4); plante(89.4, 20.4); bx(2.1, 19.7, .6, 1.1, 1.8, K.gris);
    // toilettes
    for (let i = 0; i < 5; i++) bx(8.6, 25.2 + i * 2.1, 2.3, .12, 1.85, K.bleu); for (let i = 0; i < 4; i++) { cy(10, 26.3 + i * 2.1, .42, .65, K.blanc); bx(8.5, 25.3 + i * 2.1, .12, 1.0, 1.75, K.blanc); } bx(2.1, 26.6, 1.1, 5.4, .95, K.blanc); for (let i = 0; i < 3; i++) cy(2.7, 27.6 + i * 1.7, .34, .03, K.gris, .95);
    // vie scolaire
    bx(16, 27.8, 3, 1.3, 1.05, K.bois); ecran(17.4, 1.55, 28.3, 1.1, .65, G.bleu); chaise(17.4, 27.2, K.rouge); bx(15.2, 25.1, 2.6, .9, 2, K.gris); bx(23.4, 25.1, 2.4, .9, 2, K.boisC); assise(15.2, 31.4, 1.2, 2.2, K.rouge, 'o'); bx(22.8, 32.8, 3, 1, 1, K.noir); for (let i = 0; i < 2; i++) ecran(23.6 + i * 1.4, 1.5, 33.2, 1.2, .7, [G.bleu, G.vert][i]); 
    // cour
    for (const [X, Z] of [[33.4, 27.4], [56.4, 42.6], [33.4, 42 - 1], [55.6, 29.8]]) arbre(X, Z); ligne(37, 37.6, 14, .1); ligne(37, 28.2, 14, .1); ligne(37, 28.2, .1, 9.5); ligne(50.9, 28.2, .1, 9.5); cercle(45, 34.6, 2.6); bouton(45, 34.6);
    for (const [X, Z] of [[38.4, 30], [48.6, 39.6]]) { bx(X, Z, 2.8, 1.4, .12, K.vert, .9, .02); bx(X + 1.36, Z, .08, 1.4, .35, K.blanc, 1, .01); bx(X + .3, Z + .5, .15, .3, .9, K.noir); bx(X + 2.3, Z + .5, .15, .3, .9, K.noir); }
    banc(36, 40.4, 3.2); banc(51.5, 26, 3); banc(33, 35, .6, 3.2); banc(57.2, 36.6, .6, 3.4); for (const [X, Z, w, d] of [[38, 43.4, 7, .9], [46.2, 43.4, 4.6, .9], [36, 25.4, 5, .8], [49.4, 25.4, 1.8, .8]]) { bx(X, Z, w, d, .5, K.gris); bx(X + .1, Z + .1, w - .2, d - .2, .7, K.vert, .4); } conteneur(52.6, 38.2, 2.4, 2 + .4, K.bleu); bx(57.4, 25.2, 1.2, .8, 1.3, K.gris); bx(57.6, 25.3, .8, .4, .08, G.vert, 1.3, .01); ballon(41, 33.4, orange); ballon(47.6, 31, K.blanc);
    // cantine
    bx(64.4, 25.2, 6, 1.5, 1.2, K.inox); bx(78, 25.2, 9.6, 1.5, 1.2, K.inox); for (let i = 0; i < 6; i++) bx(80 + i * 1.25, 25.5, 1, .8, .08, [K.jaune, K.vert, K.viande, K.creme, K.rouge, K.blanc][i], 1.2, .01); for (let i = 0; i < 3; i++) cy(65.2 + i * 1.3, 25.9, .4, .4, K.blanc, 1.2);
    for (const Z of [29.6, 34]) for (const X of [66.4, 74, 81.5]) { bx(X, Z, 6, 1.4, .12, K.boisC, .95, .03); for (const a of [.5, 5.2]) bx(X + a, Z + .5, .25, .4, .95, K.noir); bx(X, Z - .75, 6, .5, .5, K.rouge); bx(X, Z + 1.65, 6, .5, .5, K.rouge); for (let i = 0; i < 3; i++) if ((i + X) % 3 > .6) bx(X + .5 + i * 1.9, Z + .3, 1.1, .75, .08, [K.blanc, K.bleu, K.jaune][i], 1.07, .01); } plante(64.8, 38.2); bx(76, 38, 3.4, .9, 1.6, K.boisC);
    // cuisine
    bx(65.2, 43.1, 4.4, 1.3, 1.15, K.inox); for (let i = 0; i < 3; i++) { bx(65.5 + i * 1.4, 43.4, 1.1, .8, .06, mt('#c98a1e', .3), 1.15, .01); } bx(73.6, 43.1, 4, 1.3, 1.15, K.inox); for (let i = 0; i < 3; i++) cy(74.2 + i * 1.3, 43.7, .42, .5, [K.vert, K.rouge, K.jaune][i], 1.15); bx(77.8, 43.1, 1.1, 1.3, 1.9, K.gris); bx(68.4, 47, 7, 1.9, 1.1, K.inox); bx(69, 47.35, 1.8, 1.2, .1, K.boisC, 1.1, .02); cy(69.6, 47.9, .28, .25, K.vert, 1.2); bx(72, 47.4, 1.6, 1.1, .3, K.blanc, 1.1); for (let i = 0; i < 5; i++) cy(74.2 + (i % 3) * .5, 47.6 + (i / 3 | 0) * .6, .22, .09, K.creme, 1.1); bx(67.4, 51.7, 5, 1.2, 2, K.blanc); bx(73.2, 51.7, 5, 1.2, 2, K.inoxS); 
    // infirmerie
    bx(82.2, 43.1, 1.9, .9, 1.9, K.blanc); bx(83.4, 44 - .1, 1.4, .5, 1, K.gris); lit(82.4, 51 - 1.4, K.rouge); lit(87.6, 49.4, K.bleu); bx(87.2, 49, .1, 3.8, 1.9, K.creme, .1, .02); croix(89, 43); socle(85, 48.4); lumiere(85, 1.6, 48.4, '#5fffa0', 7, 5);
    // gymnase
    ligne(8.6, 43.4, 16, .12); ligne(8.6, 55, 16, .12); ligne(8.6, 43.4, .12, 11.6); ligne(24.5, 43.4, .12, 11.6); ligne(16.5, 43.4, .12, 11.6); cercle(16.6, 49.2, 1.7); ligne(8.7, 47.2, 3.4, 4, '#a5353f'); ligne(21.2, 47.2, 3.4, 4, '#a5353f');
    for (const [X, s] of [[8.5, 1], [24.9, -1]]) { cy(X, 49.2, .16, 2.9, K.noir); bx(X + s * .5 - .08, 48.2, .14, 2, 1.3, K.blanc, 2.3, .03); const o = mk(new T.TorusGeometry(.4, .06, 10, 30), mt('#ff5a2a'), P0); o.rotation.x = Math.PI / 2; o.position.set(X + s * 1.05, 2.5, 49.2); }
    for (let i = 0; i < 3; i++) bx(9.4, 39.1 + i * .55, 7.6, .55, 1.5 - i * .45, K.boisC); bx(12.4, 41.2, 1.6, .5, 1.1, K.noir); bx(12.5, 41.65, 1.4, .06, .4, G.rouge, .6, .01); for (let i = 0; i < 5; i++) ballon(2.8 + i * .65, 55 - (i % 2) * .4, [orange, K.blanc, orange, K.bleu, K.jaune][i]); bx(2.2, 51.1 + 1.8, 1.4, 1.2, 1.1, K.boisC); bx(2.4, 42.6, 2.6, 1.6, .35, K.bleu); bx(2.5, 42.6, 2.6, 1.6, .35, K.rouge, .35); bx(2.6, 46, 1.1, 2.6, 1.3, K.boisC); bx(2.55, 45.9, 1.2, 2.8, .2, K.rougeS, 1.3); bx(17.6, 54, 3, 1.6, .5, K.bleu); bx(23, 39.1, 2.6, 1, 2, K.gris);
    // vestiaires
    casiers(30.2, 49.1, 4, K.bleu); casiers(37.6, 49.1, 5, K.bleu); for (let i = 0; i < 4; i++) bx(37.4 + i * .8, 52, .74, .8, 2, K.rouge, 0, .03); banc(37.4, 53.2, 3.2); banc(37.6, 55.9, 2.6); for (let i = 0; i < 2; i++) { bx(30.1 + i * 2.2, 55.1 - .4, .12, 2.2, 1.85, K.blanc); plat(31.2 + i * 2.2, 56, .3, K.noir); } droit([30.4, 2.2, 56.6], [35, 2.2, 56.6], .08, K.inox);
    // chaufferie
    chaudiere(50, 55.4, K.rouge); chaudiere(54.4 - .1, 50.4 + 5, K.inox); armoire(47.2, 49.1, 1.2, 1, G.amb); armoire(49.8, 49.1, 1.2, 1, G.vert); for (let i = 0; i < 3; i++) armoire(56 + i * 1.25, 49.1, 1.2, 1, [G.amb, G.vert, G.rouge][i]); droit([47.4, 2.2, 49.6], [59.6, 2.2, 49.6], .2, K.rouge); droit([51, 2.3, 49.6], [51, 2.3, 55], .15, K.inox); caisse(47.2, 55.6, 1.1);
    // petits couloirs
    plante(63.4, 34.6); plante(26.8, 31.6); caisse(79.2, 49.1, .9); caisse(45.6, 52.2, .9);
  },
};

/* L'avant-salle, une par map : mêmes murs et mêmes postes, décor différent. */
const avant = (o) => ({ w: 28, h: 16, bouton: [14, 8.4], depart: [14, 8.6], trappes: [], cameras: [], taches: [], couloirs: [], cloisons: [[8.2, 2, .5, 3.4], [19.3, 2, .5, 3.4], [8.2, 11, .5, 3], [19.3, 11, .5, 3]],
  postes: [{ id: 'vestiaire', x: 4.8, z: 5 }, { id: 'carte', x: 14, z: 4.4 }, { id: 'regles', x: 23.2, z: 5 }], ...o });
const planche = (w) => new T.MeshBasicMaterial({ map: tex(768, 174, (g, W, H) => { g.fillStyle = '#14060a'; g.fillRect(0, 0, W, H); g.strokeStyle = '#ff2140'; g.lineWidth = 8; g.strokeRect(4, 4, W - 8, H - 8); g.lineWidth = 6; g.strokeStyle = '#ece7ea'; for (const [x, y, a, b] of [[60, 30, 120, 60], [230, 26, 150, 50], [430, 30, 110, 64], [600, 24, 110, 54], [90, 112, 130, 40], [300, 96, 170, 56], [540, 110, 150, 40]]) g.strokeRect(x, y, a, b); g.beginPath(); g.moveTo(180, 60); g.lineTo(230, 50); g.moveTo(380, 50); g.lineTo(430, 60); g.moveTo(540, 50); g.lineTo(600, 50); g.moveTo(220, 132); g.lineTo(300, 126); g.moveTo(470, 126); g.lineTo(540, 130); g.stroke(); g.fillStyle = '#ff2140'; g.beginPath(); g.arc(385, 124, 14, 0, 7); g.fill(); }) });
const miroir = (x, z) => { bx(x, z, 1.5, .25, 2.1, K.boisC); mur(x + .75, z + .21, 1.2, 1.8, new T.MeshBasicMaterial({ color: '#bcd6ea' }), .15); };
/* ---- le vaisseau. Le tracé est à nous ; on y retrouve les repères des vaisseaux du genre : la salle commune en haut au centre, les propulseurs à gauche, le pilotage à droite */
const ciel = (w, h, planete = 0) => new T.MeshBasicMaterial({ map: tex(1024, 1024 * h / w, (g, W, H) => { g.fillStyle = '#0a0a22'; g.fillRect(0, 0, W, H); let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647, n = g.createLinearGradient(0, H, W, 0); n.addColorStop(.2, '#0000'); n.addColorStop(.5, '#7a2a6a88'); n.addColorStop(.8, '#0000'); g.fillStyle = n; g.fillRect(0, 0, W, H); for (let i = 0; i < 130; i++) { g.fillStyle = `rgba(255,255,255,${.3 + r() * .7})`; const t = 1 + r() * 4; g.fillRect(r() * W, r() * H, t, t); } if (planete) { g.fillStyle = '#e0654a'; g.beginPath(); g.arc(W * .78, H * .7, H * .5, 0, 7); g.fill(); g.strokeStyle = '#ffc9a0'; g.lineWidth = 7; g.beginPath(); g.ellipse(W * .78, H * .7, H * .8, H * .13, -.25, 0, 7); g.stroke(); } g.strokeStyle = '#b9b2c6'; g.lineWidth = 14; g.strokeRect(0, 0, W, H); for (let i = 1; i < Math.round(w / 3); i++) { g.beginPath(); g.moveTo(W * i / Math.round(w / 3), 0); g.lineTo(W * i / Math.round(w / 3), H); g.stroke(); } }) });
const hublot = (x, z, w, h = 1.55, planete = 0) => mur(x, z, w, h, ciel(w, h, planete), .85);
const propulseur = (x, z) => { droit([x + 1.6, 1.7, z], [x + 6.4, 1.7, z], 1.75, K.inoxS); for (const a of [1.6, 3.2, 4.8, 6.4]) droit([x + a - .14, 1.7, z], [x + a + .14, 1.7, z], 1.9, a === 3.2 ? K.rouge : K.noir); droit([x + 6.4, 1.7, z], [x + 8.4, 1.7, z], 1.1, K.inox); const f = mk(new T.ConeGeometry(1.35, 1.7, 40, 1, true), new T.MeshBasicMaterial({ color: '#7fe6ff', side: 2 }), P0); f.rotation.z = -Math.PI / 2; f.position.set(x + .9, 1.7, z); lumiere(x + .6, 2.4, z + 1.2, '#6fdcff', 22, 9); bx(x + 1.2, z - 1.9, 5.8, 3.8, .3, K.gris); };
const couchette = (x, z, m) => { bx(x, z, 1.9, 3, .5, K.boisC); bx(x + .1, z + .1, 1.7, 2.8, .2, K.blanc, .5); bx(x + .1, z + 1.3, 1.7, 1.6, .1, m, .7); bx(x + .3, z + .2, 1.3, .6, .18, K.blanc, .7); };
const violet = mt('#6b4bb0', .5), lilas = L('#c58bff');

export const vaisseau = {
  nom: 'Vaisseau Béluga', w: 105, h: 63, mur: ['#33283f', '#66547a'], sol: ['tole', '#37323f', '#575064', 3],
  salles: [
    { id: 'carre', n: 'Carré', r: [38, 3, 26, 17], sol: ['damier', '#544a63', '#473e56', 3], lum: '#ffe0c0', li: 44, neon: G.rouge },
    { id: 'cabines', n: 'Cabines', r: [23, 3, 10, 8], sol: ['moquette', '#3a2244', '#53305f', 4], lum: '#ffc7a0', li: 24, neon: G.amb },
    { id: 'babord', n: 'Propulseur bâbord', r: [6, 8, 13, 13], sol: ['tole', '#443d42', '#665c62', 3], lum: '#bfe9ff', li: 32, neon: G.bleu },
    { id: 'coeur', n: 'Cœur à fusion', r: [2, 26, 9, 12], sol: ['tole', '#2f3a40', '#4c5b63', 3], lum: '#a6ffd8', li: 26, neon: G.vert },
    { id: 'tribord', n: 'Propulseur tribord', r: [6, 42, 13, 13], sol: ['tole', '#443d42', '#665c62', 3], lum: '#bfe9ff', li: 32, neon: G.bleu },
    { id: 'vigie', n: 'Vigie', r: [22, 31, 9, 7], sol: ['moquette', '#252a3a', '#333a50', 4], lum: '#8fb4ff', li: 22, neon: G.bleu },
    { id: 'infirmerie', n: 'Infirmerie', r: [23, 19, 12, 8.5], sol: ['carreau', '#b9c6c8', '#93a3a6', 2], lum: '#eafffa', li: 26, neon: G.vert },
    { id: 'electricite', n: 'Générateur', r: [33.5, 33, 9.5, 10.5], sol: ['tole', '#403a2c', '#5e5642', 3], lum: '#ffe27a', li: 26, neon: G.amb },
    { id: 'soute', n: 'Soute', r: [47, 38, 16, 19], sol: ['beton', '#4a4650', '#444', 5], lum: '#ffd0a0', li: 38, neon: G.amb },
    { id: 'cartes', n: 'Salle des cartes', r: [59, 26, 12.5, 10], sol: ['moquette', '#4a1420', '#6a2030', 4], lum: '#ffd9b8', li: 28, neon: G.rouge },
    { id: 'transmissions', n: 'Transmissions', r: [66, 39.5, 10.5, 7], sol: ['moquette', '#1f3340', '#2c4757', 4], lum: '#9fd8ff', li: 22, neon: G.bleu },
    { id: 'sas', n: 'Sas', r: [66, 55, 11, 5.5], sol: ['tole', '#3c3f4a', '#5a5e6c', 3], lum: '#ffb0b8', li: 20, neon: G.rouge },
    { id: 'champ', n: 'Champ de force', r: [80, 42, 13, 12], sol: ['tole', '#3a3052', '#5a4a80', 3], lum: '#d0a8ff', li: 30, neon: lilas },
    { id: 'pilotage', n: 'Pilotage', r: [93, 22, 9.5, 14], sol: ['tole', '#2c3346', '#475068', 3], lum: '#a8c8ff', li: 30, neon: G.bleu },
    { id: 'serre', n: 'Serre', r: [75, 20.5, 8, 8.5], sol: ['beton', '#3f5a38', '#444', 4], lum: '#d8ffb8', li: 24, neon: G.vert },
    { id: 'tourelles', n: 'Tourelles', r: [75, 4, 14.5, 13], sol: ['tole', '#4a363a', '#6e5257', 3], lum: '#ffb8a8', li: 32, neon: G.rouge },
  ],
  couloirs: [[19, 13, 19, 3.2], [26.5, 11, 3.2, 2], [27, 16.2, 3.2, 2.8], [15, 21, 3.4, 21], [11, 30.4, 4, 3.2], [18.4, 33, 3.6, 3], [19, 47, 28, 3.2], [36.5, 43.5, 3.2, 3.5], [52, 20, 3.4, 18], [55.4, 29.5, 3.6, 3.2], [64, 9, 11, 3.2], [86, 17, 3.4, 25], [83, 23.5, 3, 3], [89.4, 27.5, 3.6, 3.2], [63, 49, 17, 3.2], [69.5, 46.5, 3.2, 2.5], [70, 52.2, 3.2, 2.8]],
  cloisons: [[38, 3, 2.4, 1.2], [61.6, 3, 2.4, 1.2], [38, 18.8, 2.4, 1.2], [61.6, 18.8, 2.4, 1.2], [38, 4.2, 1.2, 1.2], [62.8, 4.2, 1.2, 1.2], [27.7, 3, .5, 3.4], [93, 22, 2, 1.4], [93, 34.6, 2, 1.4], [52, 45.4, 4.6, .5], [71.3, 57, .5, 3.5], [85.8, 4, .5, 4]],
  bouton: [51, 12], depart: [51, 12],
  postes: [
    { id: 'bouton', x: 51, z: 13.3 }, { id: 'cameras', x: 26.5, z: 34, s: 'vigie' }, { id: 'registre', x: 65.2, z: 33.4, s: 'cartes' }, { id: 'constantes', x: 33.4, z: 22, s: 'infirmerie' },
    { id: 'lumieres', x: 35.6, z: 35.2, s: 'electricite' }, { id: 'radio', x: 71.2, z: 42.2, s: 'transmissions' }, { id: 'tenir1', x: 8.6, z: 28, s: 'coeur' }, { id: 'tenir2', x: 8.6, z: 36.6, s: 'coeur' }, { id: 'codes1', x: 76.6, z: 22.9, s: 'serre' }, { id: 'codes2', x: 61, z: 28.6, s: 'cartes' },
  ],
  sabotages: { tenir: 'Le cœur s’emballe', codes: 'Plus d’oxygène', lumieres: 'Panne de lumière', radio: 'Transmissions brouillées' },
  trappes: [[[18, 9.4], [9.8, 33.8], [18, 53.6]], [[24.4, 26.4], [29.8, 36.6], [42, 42.4]], [[62.6, 17.4], [70.4, 34.8], [82, 28]], [[88.6, 5.4], [94.4, 33.2], [92, 52.8]], [[61.8, 55.6], [67.4, 59.4]]],
  cameras: [{ n: 'Couloir bâbord', x: 24, z: 14.4 }, { n: 'Allée centrale', x: 53.7, z: 25 }, { n: 'Couloir du pilotage', x: 87.5, z: 26 }, { n: 'Couloir de la soute', x: 71, z: 50.4 }],
  taches: [
    { id: 'badge', j: 'badge', n: 'Passer la carte de bord', l: 'commune', e: [['cartes', 70, 28.8]] },
    { id: 'cables', j: 'cables', n: 'Réparer les câbles', l: 'commune', hasard: 3, e: [['electricite', 34.6, 40], ['soute', 48, 40.2], ['cartes', 66.4, 28.4], ['pilotage', 96.4, 24.6], ['carre', 41.6, 5.2], ['vigie', 23.2, 33.6]] },
    { id: 'code', j: 'code', n: 'Taper le code du sas', l: 'commune', e: [['sas', 73.6, 57]] },
    { id: 'cap', j: 'curseurs', n: 'Corriger le cap', l: 'courte', e: [['pilotage', 99, 30.8]] },
    { id: 'etoiles', j: 'ordre', n: 'Relier les étoiles', l: 'courte', e: [['pilotage', 99, 25.6]] },
    { id: 'meteorites', j: 'viser', n: 'Tirer sur les cailloux', l: 'longue', e: [['tourelles', 80.6, 8.4]] },
    { id: 'munitions', j: 'tri', n: 'Ranger les munitions', l: 'courte', e: [['tourelles', 77, 14.4]] },
    { id: 'boucliers', j: 'ordre', n: 'Rallumer les boucliers', l: 'courte', e: [['champ', 83, 45.4]] },
    { id: 'lentille', j: 'frotter', n: 'Nettoyer la lentille', l: 'courte', e: [['champ', 90.2, 45.4]] },
    { id: 'plantes', j: 'dosage', n: 'Arroser la serre', l: 'courte', e: [['serre', 79.4, 24.6]] },
    { id: 'filtre', j: 'tri', n: 'Vider le filtre à air', l: 'courte', e: [['serre', 81.6, 22.8]] },
    { id: 'carburant', j: 'dosage', n: 'Remplir les propulseurs', l: 'longue', e: [['soute', 60.6, 41.4], ['babord', 15.6, 14.4], ['tribord', 15.6, 48.4]] },
    { id: 'alignement', j: 'curseurs', n: 'Aligner les propulseurs', l: 'longue', e: [['babord', 10, 18.2], ['tribord', 10, 52.2]] },
    { id: 'pression', j: 'jauge', n: 'Relâcher la pression', l: 'courte', e: [['tribord', 17.3, 45]] },
    { id: 'fusion', j: 'memoire', n: 'Relancer le cœur', l: 'longue', e: [['coeur', 9.6, 32.4]] },
    { id: 'refroidir', j: 'valve', n: 'Refroidir le cœur', l: 'courte', e: [['coeur', 5.6, 36.4]] },
    { id: 'courant', j: 'curseurs', n: 'Répartir le courant', l: 'longue', e: [['electricite', 40.2, 35.4], ['cartes', 63.6, 28.4]] },
    { id: 'batterie', j: 'jauge', n: 'Charger la batterie', l: 'courte', e: [['electricite', 41.4, 39.6]] },
    { id: 'message', j: 'frequence', n: 'Capter le message', l: 'courte', e: [['transmissions', 68.2, 42.2]] },
    { id: 'envoi', j: 'transfert', n: 'Envoyer le journal de bord', l: 'longue', e: [['pilotage', 96.4, 33.4], ['transmissions', 74.6, 42.2]] },
    { id: 'donnees', j: 'transfert', n: 'Copier les cartes du ciel', l: 'longue', e: [['vigie', 29.2, 33.6], ['cartes', 61, 34.6]] },
    { id: 'scan', j: 'scan', n: 'Passer le scanner', l: 'longue', visible: 1, e: [['infirmerie', 29, 25]] },
    { id: 'pilules', j: 'ordre', n: 'Ranger la pharmacie', l: 'courte', e: [['infirmerie', 24.4, 24.6]] },
    { id: 'poubelle', j: 'valve', n: 'Vider les ordures', l: 'courte', e: [['carre', 61.6, 16.2]] },
    { id: 'gouter', j: 'jauge', n: 'Réchauffer le repas', l: 'courte', e: [['carre', 46, 5.6]] },
    { id: 'lits', j: 'frotter', n: 'Laver le hublot', l: 'courte', e: [['cabines', 30.6, 4.6]] },
    { id: 'colis', j: 'tri', n: 'Trier la cargaison', l: 'courte', e: [['soute', 51.4, 52.4]] },
    { id: 'scaphandre', j: 'valve', n: 'Gonfler le scaphandre', l: 'courte', e: [['sas', 68, 57.2]] },
  ],
  deco() {
    // carré
    hublot(51, 3, 13, 1.6, 1); bouton(51, 12); cercle(51, 12, 2.2, '#ff5c70'); for (const [X, Z] of [[43.4, 9.4], [58.6, 9.4], [43.4, 15.6], [58.6, 15.6]]) { cy(X, Z, 1.25, .12, K.blanc, .95); cy(X, Z, .16, .95, K.noir); for (const [a, b] of [[-1.8, 0], [1.8, 0], [0, 1.7]]) chaise(X + a, Z + b, K.rouge); cy(X - .4, Z, .16, .3, [K.jaune, K.bleu][(X > 50) * 1], 1.07); }
    bx(41, 3.1, 1.4, 1.1, 1.9, K.gris); bx(43, 3.1, 1.4, 1.1, 1.1, K.inox); bx(44.6, 3.1, 2.6, 1.2, 1.1, K.boisC); bx(45.2, 3.3, 1, .7, .7, K.noir, 1.1); bx(61.9, 13.4, 1.9, 1.7, 1.2, K.gris); bx(62.1, 13.6, 1.5, 1.3, .1, K.noir, 1.2, .02); plante(39.4, 6.6); plante(62.6, 6.8); tapis(48.6, 16.4, 4.8, 2.4, '#7d1428'); bande(52, 19.4, 3.4, .35);
    // cabines
    couchette(23.3, 3.4, K.bleu); couchette(25.5, 3.4, K.rouge); hublot(30.6, 3, 3, 1.4, 1); casiers(23.2, 8.5, 2, violet); bx(31.4, 7.4, 1.4, 2.6, .9, K.boisC); chaise(30.6, 8.6, K.rouge); tapis(26, 7.4, 3.6, 2, '#7d1428');
    // couloir bâbord
    droit([19.5, 2.2, 13.3], [26, 2.2, 13.3], .16, K.rouge); droit([30, 2.2, 13.3], [37.6, 2.2, 13.3], .16, K.inox); hublot(22.6, 13, 3, 1.2); hublot(33.6, 13, 4, 1.2); caisse(36, 13.2, .9);
    // propulseurs
    for (const D of [0, 34]) en(0, D, () => { propulseur(6.4, 14.4); bx(11.6, 8.2, 2.6, 1.2, 1.1, K.gris); bx(18, 10.2, .8, 1.8, 1.3, K.gris); bx(18.1, 10.5, .5, 1.2, .1, G.amb, 1.3, .01); for (let i = 0; i < 4; i++) bx(11.9 + i * .55, 8.5, .35, .35, .08, [G.rouge, G.amb, G.vert, G.bleu][i], 1.1, .01); droit([6.4, 2.3, 8.4], [18.6, 2.3, 8.4], .24, K.rouge); droit([6.4, 1.7, 8.4], [14, 1.7, 8.4], .16, K.inox); bidon(7, 19.8); bidon(8.2, 20.2); bx(9.4, 19.6, 2.6, .9, 1, K.gris); ecran(10.7, 1.45, 20, 1.6, .7, G.bleu); bande(6.4, 17.1, 8, .3); });
    armoire(8, 42.2, 1.2, 1, G.rouge);
    // cœur à fusion
    { const x = 5.2, z = 32; cy(x, z, 2, .5, K.noir); cy(x, z, 1.25, 2.6, new T.MeshPhysicalMaterial({ color: '#7bffcf', emissive: '#1fae7c', emissiveIntensity: 1, transparent: true, opacity: .65, roughness: .05 }), .5); boule(V(x, 1.8, z), .75, new T.MeshBasicMaterial({ color: '#eafff6' }), P0); cy(x, z, 1.5, .35, K.inoxS, 3); for (const a of [.9, 1.9]) { const o = mk(new T.TorusGeometry(1.45, .1, 12, 48), K.jaune, P0); o.rotation.x = Math.PI / 2; o.position.set(x, a, z); } lumiere(x, 2, z + 1.6, '#7bffcf', 34, 11); for (let i = 0; i < 20; i++) { const q = i / 20 * 6.283; plat(x + Math.cos(q) * 2.6, z + Math.sin(q) * 2.6, .13, i % 2 ? K.jaune : K.noir); } }
    for (const Z of [26.2, 37]) { bx(7.6, Z === 37 ? 37.2 : 26.2, 2.2, .7, 1, K.gris); bx(8.3, Z === 37 ? 37.3 : 26.4, .8, .4, .1, G.rouge, 1, .01); } bx(10.2, 31, .7, .5, 1.4, K.gris); bx(4.4, 37.1, 1.8, .8, .9, K.gris); { const v = mk(new T.TorusGeometry(.4, .08, 10, 28), K.jaune, P0); v.rotation.x = Math.PI / 2; v.position.set(5.3, 1.1, 37.5); } droit([2.3, 2.2, 26.4], [7, 2.2, 26.4], .2, K.rouge); armoire(2.3, 26.3, 1.2, 1, G.vert);
    // couloir des propulseurs
    droit([15.2, 2.2, 22], [15.2, 2.2, 29.6], .14, K.inox); bidon(15.7, 36.6); caisse(17.2, 38.6, 1);
    // vigie
    bx(23.4, 31.2, 6.2, 1.2, 1, K.noir); for (let i = 0; i < 4; i++) ecran(24.3 + i * 1.45, 1.75, 31.6, 1.25, .8, [G.bleu, G.vert, G.amb, G.bleu][i]); chaise(26.5, 33, K.rouge); armoire(22.2, 31.3, 1.1, 1, G.amb); bx(29.8, 31.2, 1.1, 1.1, 1.8, K.gris); plante(22.8, 37.2);
    // infirmerie
    for (const [X, m] of [[23.4, violet], [26.4, K.bleu]]) lit(X, 19.3, m); bx(25.7, 19.1, .1, 3.4, 1.9, K.creme, .1, .02); bx(31, 19.1, 2, .9, 1.9, K.blanc); croix(32, 20.05); bx(33, 19.2, 1.8, 1.6, 1, K.gris); ecran(33.9, 1.5, 19.8, 1.2, .7, G.vert); socle(29, 25, G.vert); lumiere(29, 1.6, 25, '#5fffa0', 7, 5); bx(23.2, 23.2, .8, .8, 1, K.blanc); for (let i = 0; i < 2; i++) cy(23.5, 23.4 + i * .3, .12, .35, [K.rouge, K.jaune][i], 1); cuve(33.7, 26, 1.5, '#9fdcff', '#1f6fa0');
    // générateur
    for (let i = 0; i < 3; i++) armoire(33.8 + i * 1.25, 33.1, 1.2, 1.1, [G.vert, G.amb, G.rouge][i]); for (let i = 0; i < 4; i++) armoire(38.2 + i * 1.18, 33.1, 1.12, 1.1, G.amb); for (const [X, Z] of [[35.4, 41.6]]) { cy(X, Z, 1.2, 1.8, K.jaune); cy(X, Z, 1.28, .2, K.noir, .5); cy(X, Z, 1.28, .2, K.noir, 1.3); boule(V(X, 2, Z), .4, G.amb, P0); lumiere(X, 2.4, Z, '#ffd34d', 8, 5); } bx(40.4, 40.2, 2.4, 1.2, 1.4, K.noir); for (let i = 0; i < 4; i++) bx(40.6 + i * .5, 40.4, .35, .8, .1, i < 3 ? G.vert : G.rouge, 1.4, .01); bx(33.6, 38, .5, 1.4, 1.5, K.gris); plat(39.6, 37.6, .7, trefle('#e8b016', '#17171b')); for (const X of [38.4]) bande(X, 42.8, 3.6, .3);
    // soute
    conteneur(55.6, 38.4, 3, 5.4, violet); conteneur(47.4, 47.2, 2.2, 5.6, K.rouge); conteneur(53.8, 46.2, 5.4, 2.2, K.bleu); bx(60, 38.2, 2.6, 1.8, 1.8, K.jaune); cy(61.3, 39, .5, .5, K.noir, 1.8); droit([61.3, 2.4, 39], [61.3, 2.4, 38.2], .15, K.inox); for (const [X, Z, s, y, m] of [[50.6, 53.6, 1.6, 0], [52.4, 53.8, 1.4, 0, K.vert], [51, 53.8, 1.2, 1.4], [47.4, 38.2, 1.4, 0], [48.9, 38.2, 1.1, 0, K.vert], [58.4, 53.6, 1.5, 0], [60, 53.8, 1.2, 0], [58, 50.4, 1.1, 0], [47.6, 55, 1.4, 0]]) caisse(X, Z, s, y, m); bidon(61.8, 46); bidon(61.8, 47.2); bande(47.4, 46.3, 2.6, .3); ligne(50.4, 49, 3, .08); ligne(50.4, 51.6, 3, .08);
    // allée centrale
    for (const Z of [23, 35]) bande(52.1, Z, 3.2, .3); plante(52.6, 36.6);
    // salle des cartes, avec sa table
    { const x = 65.2, z = 30.9; bx(x - 2.6, z - 1.3, 5.2, 2.6, .9, K.noir); const o = mk(new T.PlaneGeometry(4.8, 2.2), new T.MeshBasicMaterial({ map: tex(768, 352, (g, W, H) => { g.fillStyle = '#0a2420'; g.fillRect(0, 0, W, H); g.fillStyle = '#1f7a5c'; for (const [a, b, c, d] of [[300, 30, 170, 90], [60, 50, 90, 80], [60, 210, 90, 90], [330, 200, 110, 120], [480, 140, 90, 70], [650, 130, 70, 100], [560, 30, 90, 70], [560, 230, 90, 80]]) g.fillRect(a, b, c, d); g.strokeStyle = '#5fe3a8'; g.lineWidth = 6; g.strokeRect(6, 6, W - 12, H - 12); g.beginPath(); g.moveTo(150, 90); g.lineTo(300, 80); g.moveTo(470, 70); g.lineTo(650, 70); g.lineTo(610, 270); g.lineTo(440, 270); g.lineTo(150, 250); g.lineTo(110, 130); g.stroke(); for (const [a, b] of [[330, 60], [380, 90], [100, 240], [690, 170]]) { g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(a, b, 11, 0, 7); g.fill(); } }) }), P0); o.rotation.x = -Math.PI / 2; o.position.set(x, .93, z); lumiere(x, 2.2, z, '#5fffc0', 12, 7); }
    bx(59.3, 26.1, 1.4, .8, 1.9, K.boisC); bx(60.7, 26.1, 1, .7, 1, K.gris); bx(60.9, 26.25, .6, .3, .08, G.vert, 1, .01); armoire(63, 26.1, 1.2, .9, G.amb); armoire(65.8, 26.1, 1.2, .9, G.vert); bx(69.2, 26.1, 1.6, 1.4, 1.1, K.gris); bx(69.5, 26.5, 1, .5, .1, G.rouge, 1.1, .01); livres(67.2, 26.1, 1.8); bx(59.6, 35.2, 2.6, .7, .9, K.gris); ecran(60.9, 1.35, 35.6, 1.3, .6, G.bleu); plante(70.8, 32.8);
    // transmissions
    for (const [X, m] of [[67.1, G.bleu], [70.1, G.vert], [73.5, G.amb]]) { bx(X, 39.7, 2.2, 1.2, 1, K.gris); ecran(X + 1.1, 1.6, 40, 1.5, .85, m); } boule(V(66.8, 1.1, 45.4), .6, K.blanc, P0); chaise(75.4, 44.8, K.rouge); plante(75.8, 45.7);
    // sas
    hublot(74.5, 55, 1.8, 1.3, 1); bx(75.6, 55.2, .9, .6, 1.3, K.gris); bx(75.8, 55.3, .5, .3, .08, G.rouge, 1.3, .01); combi(67.2, 55.8); combi(68.6, 55.8); bande(72.4, 59.6, 4.4, .5);
    // champ de force
    { const x = 86.5, z = 48.6; cy(x, z, 1.7, .5, K.noir); const o = mk(new T.IcosahedronGeometry(1.15, 1), new T.MeshPhysicalMaterial({ color: '#c58bff', emissive: '#6a2ad0', emissiveIntensity: .8, roughness: .1, flatShading: true }), P0); o.position.set(x, 1.75, z); lumiere(x, 2.4, z + 1.4, '#b77bff', 26, 10); cercle(x, z, 2.3, '#b77bff'); } bx(81.4, 42.3, 3.2, 1.2, 1, K.gris); for (let i = 0; i < 6; i++) cy(81.8 + i * .5, 42.9, .16, .1, i % 3 ? G.blanc : G.rouge, 1); cy(90.2, 43.2, .8, 1.5, K.inoxS); plat(90.2, 43.2, .65, G.bleu, 1.52); armoire(91.6, 42.2, 1.2, 1, G.amb); bidon(80.8, 53.2); bidon(82, 53.3);
    // pilotage
    hublot(98.8, 22, 6, 1.6); bx(100.6, 24.4, 1.7, 9.4, 1, K.gris); for (let i = 0; i < 5; i++) { bx(100.9, 24.9 + i * 1.8, .9, 1.1, .1, [G.bleu, G.amb, G.bleu, G.rouge, G.vert][i], 1, .01); } for (const Z of [27.4, 32.2]) { cy(98.6, Z, .5, .5, K.noir); bx(97.9, Z - .5, .9, 1, .3, K.rouge, .5); bx(97.6, Z - .5, .3, 1, 1.4, K.rouge, .5); } bx(95.4, 22.3, 1.9, 1, 1.1, K.gris); bx(95.4, 34.6, 2, 1, 1, K.gris); ecran(96.4, 1.45, 35, 1.4, .7, G.vert);
    // serre
    for (const X of [78.2]) { bx(X, 21, 2.6, 2.2, .7, K.bois); for (let i = 0; i < 8; i++) boule(V(X + .4 + (i % 4) * .6, .95 + (i % 3) * .12, 21.6 + (i > 3) * .8), .32, i % 3 ? K.vert : K.rouge, P0); } arbre(77, 27); bx(81.2, 20.7, 1.5, 1, 1.9, K.inoxS); bx(75.8, 20.7, 1.5, .9, 1.4, K.gris); bx(76.1, 20.9, .8, .4, .08, G.vert, 1.4, .01); plante(75.6, 24.8); plante(80.4, 28.2);
    // tourelles
    hublot(80.4, 4, 9, 1.7); bx(78.9, 5.4, 3.4, 1.4, .9, K.gris); cy(80.6, 6.1, .5, .5, K.rouge, .9); droit([80.6, 1.6, 6], [80.6, 2.1, 4.4], .22, K.inoxS); bx(79.2, 5.7, .7, .6, .1, G.rouge, .9, .01); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) cy(76 + i * .62, 11.6 + j * .62, .26, 1.1, j ? K.rouge : K.jaune, 0, .1); conteneur(83, 13.6, 4, 2.2, K.vert); caisse(75.4, 15.4, 1.2); bx(86.6, 4.2, 1.2, 1, 1.6, K.gris); chaise(80.6, 7.6, K.noir);
    // couloirs de droite et du bas
    hublot(69.6, 9, 6, 1.2, 1); plante(65.4, 9.8); caisse(86.2, 38.6, .9); droit([19.6, 2.2, 47.3], [35.6, 2.2, 47.3], .16, K.rouge); droit([40.4, 2.2, 47.3], [46.6, 2.2, 47.3], .16, K.inox); bidon(25, 47.8); bidon(26.2, 47.8); caisse(43, 47.2, 1.1); hublot(77, 49, 4, 1.2); hublot(66.6, 49, 4, 1.2); caisse(65, 51, .8);
  },
};

export const accueilLycee = avant({
  nom: 'Hall du lycée', mur: ['#5a4a46', '#7d6a63'], sol: ['damier', '#c9c0b8', '#a89d95', 2],
  salles: [{ id: 'hall', n: 'Hall', r: [2, 2, 24, 12], sol: ['damier', '#d8d0c8', '#a5353f', 2.4], lum: '#ffe6c8', li: 24, neon: G.rouge }],
  deco() {
    casiers(2.4, 2.1, 3, K.rouge); miroir(5, 2.1); bx(6.8, 2.1, 1.2, .9, 2, K.boisC); banc(3, 11.6, 3.4); tapis(3.4, 4.2, 3.2, 2.2, '#7d1428');
    mur(14, 2, 7, 1.6, planche(7), .8); bx(12.6, 2.6, 2.8, 1.1, 1, K.bois); bx(13, 2.8, 2, .7, .06, K.blanc, 1, .01); cy(14, 8.4, .02, .02, K.noir);
    tapis(11, 6.4, 6, 4.4, '#5a1626'); bx(21.8, 2.3, 2.8, 1.2, 1.05, K.bois); ecran(23.2, 1.6, 2.9, 1.5, .85, G.amb); bx(20.3, 2.1, 1.1, .8, 2, K.gris); mur(25.2, 2, 1.2, 1.1, texte(['RÈGLES'], 1.2, 1.1, { bg: '#ece7ea', c: '#c0132a', pw: 256, f: "900 72px Big" }), 1);
    assise(21.4, 11.8, 3.6, 1.2, K.rouge, 's'); plante(2.9, 9.6); plante(25.2, 9.6); plante(18.4, 2.9); plante(9.6, 2.9); bx(12, 13, 4, .7, .5, K.gris); bx(12.1, 13.1, 3.8, .5, .6, K.vert, .4); ballon(10.4, 11.6, orange);
  },
});
export const accueilCentrale = avant({
  nom: 'Sas de la centrale', mur: ['#2f3038', '#4a4d59'], sol: ['tole', '#3b3e49', '#555a69', 3],
  salles: [{ id: 'hall', n: 'Sas', r: [2, 2, 24, 12], sol: ['tole', '#3d4250', '#5a6274', 3.4], lum: '#cfe0ff', li: 40, neon: G.amb }],
  deco() {
    for (let i = 0; i < 2; i++) bx(2.4 + i * 1.15, 2.1, 1.05, 1.1, 2.2, i ? K.gris : K.rouge); miroir(5, 2.1); combi(7.4, 2.9); bande(3.4, 4, 3.2, .35); banc(3, 11.6, 3.4);
    mur(14, 2, 7, 1.6, planche(7), .8); bx(12.4, 2.6, 3.2, 1.1, 1, K.gris); for (let i = 0; i < 5; i++) bx(12.7 + i * .55, 2.9, .3, .3, .08, [G.rouge, G.amb, G.vert, G.bleu, G.blanc][i], 1, .01);
    plat(14, 8.6, 2, trefle('#e8b016', '#17171b')); cercle(14, 8.6, 2.3, '#e8b016'); bx(21.8, 2.3, 2.8, 1.2, 1.05, K.gris); ecran(22.5, 1.6, 2.9, 1.2, .8, G.bleu); ecran(23.9, 1.6, 2.9, 1.2, .8, G.rouge); armoire(20.2, 2.1, 1.2, 1, G.vert); armoire(24.8, 2.1, 1.1, 1, G.amb);
    for (const [X, Z] of [[25.3, 12.9], [24.1, 13.2], [25.2, 11.6]]) bidon(X, Z); caisse(9.4, 12, 1.3); caisse(10.8, 12.3, 1.1); caisse(17.2, 12.2, 1.2); droit([2.3, 2.3, 2.3], [8, 2.3, 2.3], .16, K.rouge); droit([20, 2.3, 2.3], [25.7, 2.3, 2.3], .16, K.inox); bande(11.4, 13.4, 5.2, .4);
  },
});
export const accueilVaisseau = avant({
  nom: 'Hangar du vaisseau', mur: ['#33283f', '#66547a'], sol: ['tole', '#37323f', '#575064', 3],
  salles: [{ id: 'hall', n: 'Hangar', r: [2, 2, 24, 12], sol: ['tole', '#3f384c', '#625873', 3.4], lum: '#e0d0ff', li: 40, neon: lilas }],
  deco() {
    casiers(2.4, 2.1, 3, violet); miroir(5, 2.1); combi(7.4, 2.9); banc(3, 11.6, 3.4); tapis(3.4, 4.2, 3.2, 2.2, '#4a2a70');
    mur(14, 2, 7, 1.6, planche(7), .8); bx(12.4, 2.6, 3.2, 1.1, 1, K.gris); for (let i = 0; i < 5; i++) bx(12.7 + i * .55, 2.9, .3, .3, .08, [G.rouge, G.amb, G.vert, G.bleu, G.blanc][i], 1, .01);
    hublot(23, 2, 5, 1.5, 1); bx(21.8, 2.5, 2.8, 1.1, 1, K.gris); ecran(23.2, 1.5, 3, 1.5, .8, G.amb); cercle(14, 8.6, 2.6, '#c58bff'); cercle(14, 8.6, 2.1, '#ff5c70'); conteneur(20.6, 11.4, 4.4, 1.9, K.rouge); caisse(9.4, 12, 1.3); caisse(10.8, 12.3, 1.1, 0, K.vert); caisse(17.2, 12.2, 1.2); bidon(25.2, 9.8); plante(2.9, 9.6); plante(18.4, 2.9); plante(9.6, 2.9); bande(11.4, 13.4, 5.2, .4);
  },
});
