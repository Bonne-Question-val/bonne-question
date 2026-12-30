/* Les formes du jeu, en attendant les vrais modèles 3D. Une fonction par modèle : c'est le seul fichier à changer pour les remplacer.
   Repères : mètres, y vers le haut, l'avant vers -z, l'origine posée au sol (au manche pour une arme). */
import * as T from '../mutinerie/three.js';

const mat = new Map(), couleur = (c) => mat.get(c) || mat.set(c, new T.MeshLambertMaterial({ color: c, flatShading: true })).get(c);
const cube = new T.BoxGeometry(1, 1, 1);
const bloc = (l, h, p, c, x = 0, y = 0, z = 0) => { const m = new T.Mesh(cube, couleur(c)); m.scale.set(l, h, p); m.position.set(x, y, z); return m; };
const groupe = (...l) => new T.Group().add(...l);

/* les arbres, rochers et filons sont nombreux : chacun est une liste de morceaux, dessinés tous ensemble */
export const NOEUDS = {
  arbre: [{ forme: new T.CylinderGeometry(0.25, 0.35, 3, 6).translate(0, 1.5, 0), couleur: couleur('#6b4a2f') }, { forme: new T.ConeGeometry(1.5, 3.2, 7).translate(0, 4, 0), couleur: couleur('#3f6b3a') }],
  roche: [{ forme: new T.DodecahedronGeometry(0.95).scale(1, 0.75, 1).translate(0, 0.55, 0), couleur: couleur('#8d9096') }],
  filon: [{ forme: new T.DodecahedronGeometry(0.8).scale(1, 0.7, 1).translate(0, 0.45, 0), couleur: couleur('#4b4f5a') }, { forme: new T.OctahedronGeometry(0.35).translate(0.25, 1, 0.1), couleur: couleur('#d8893b') }, { forme: new T.OctahedronGeometry(0.25).translate(-0.4, 0.8, -0.2), couleur: couleur('#d8893b') }],
};
/* les pièces de construction : la couleur de chaque matière, le dessin suit les boîtes de commun.js */
export const MATIERES = ['#b07a46', '#9da0a8', '#6d7d8c'].map(couleur);
export const PIECE = cube;

export function joueur(teinte) {
  return groupe(bloc(0.22, 0.75, 0.25, '#2b2e3b', -0.16, 0.38), bloc(0.22, 0.75, 0.25, '#2b2e3b', 0.16, 0.38), bloc(0.62, 0.65, 0.34, teinte, 0, 1.08),
    bloc(0.36, 0.34, 0.34, '#f0c9a8', 0, 1.58), bloc(0.28, 0.08, 0.02, '#080910', 0, 1.62, -0.18), bloc(0.14, 0.55, 0.16, teinte, -0.39, 1.1), bloc(0.14, 0.55, 0.16, teinte, 0.39, 1.1));
}
export const ARMES = {
  outil: () => groupe(bloc(0.05, 0.5, 0.05, '#6b4a2f', 0, 0.1), bloc(0.06, 0.12, 0.34, '#9da0a8', 0, 0.34)),
  marteau: () => groupe(bloc(0.05, 0.42, 0.05, '#6b4a2f', 0, 0.08), bloc(0.11, 0.12, 0.24, '#4b4f5a', 0, 0.3)),
  pistolet: () => groupe(bloc(0.07, 0.09, 0.3, '#2b2e3b', 0, 0.06, -0.08), bloc(0.06, 0.16, 0.08, '#15161d', 0, -0.05, 0.02)),
  pompe: () => groupe(bloc(0.07, 0.08, 0.75, '#2b2e3b', 0, 0.05, -0.22), bloc(0.09, 0.08, 0.22, '#6b4a2f', 0, -0.02, -0.3), bloc(0.07, 0.13, 0.28, '#6b4a2f', 0, -0.01, 0.2)),
  assaut: () => groupe(bloc(0.08, 0.11, 0.62, '#2b2e3b', 0, 0.05, -0.14), bloc(0.05, 0.22, 0.09, '#15161d', 0, -0.1, -0.14), bloc(0.06, 0.12, 0.22, '#4b4f5a', 0, 0.01, 0.24), bloc(0.02, 0.05, 0.02, '#ff2140', 0, 0.13, -0.38)),
};
export const sac = () => groupe(bloc(0.6, 0.45, 0.5, '#8a6a3f', 0, 0.23), bloc(0.3, 0.16, 0.3, '#ff2140', 0, 0.52));
