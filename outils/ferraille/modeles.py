"""Fabrique les modèles 3D de Ferraille avec Blender, puis les écrit dans public/js/jeux/ferraille/kit.js.
   Sans fenêtre : « pip install bpy » (Python 3.13), puis « python outils/ferraille/modeles.py ». Dans Blender : onglet Scripting, ouvrir ce fichier, Lancer ; les modèles restent alors dans la scène, à regarder ou à modifier.
   Repères du jeu : mètres, y vers le haut, l'avant vers -z, l'origine au sol (à la poignée pour une arme).
   Les arbres, rochers, fleurs et souches viennent du Nature Kit de Kenney (CC0), rangé par Tom dans outils/feraille ; le reste est dessiné ici.
   Les ombres des creux sont calculées ici, une fois pour toutes, et rangées dans chaque coin de triangle : elles ne coûtent rien pendant la partie."""
import base64, json, math, os, random, struct, sys
import bpy, bmesh
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

ICI = os.path.dirname(os.path.abspath(bpy.context.space_data.text.filepath if bpy.context.space_data and getattr(bpy.context.space_data, 'text', None) else __file__))
RACINE = os.path.join(ICI, '..', '..')
KIT = os.path.join(RACINE, 'outils', 'feraille', 'kit_nature', 'Models', 'GLTF format')
SORTIE = os.path.join(RACINE, 'public', 'js', 'jeux', 'ferraille', 'kit.js')

# « teinte » et « teinte2 » prennent la couleur du joueur
PALETTE = dict(teinte='#ffffff', teinte2='#b0b0b0',
    ecorce='#6d4630', ecorce2='#523323', bouleau='#d9cdbb', coeur='#c99a63', pin='#2f6048', pin2='#3f7a4e', rouille='#c4622d', or_='#dd9a3a', herbe='#7f8f45', mousse='#5f7f45',
    pierre='#8f8c93', pierre2='#aaa5a6', filon='#4c4a57', cuivre='#f08a3c', cuivre2='#ffc06a',
    acier='#a9b0bb', acier2='#6a7280', noir='#23252f', noir2='#343845', bois='#8d5a35', bois2='#6b4127', rouge='#ff2140', rouge2='#b3132c', laiton='#d6a347',
    peau='#e0ab86', cuir='#7a4c2e', cuir2='#59361f', toile='#a58a5f', toile2='#80693f', pantalon='#3b3f4f', botte='#2a2320', verre='#7fe0ff', blanc='#efe6d8', crame='#1b1a1f', jaune='#ffd25e', drap='#d9d0c2')
NOMS = list(PALETTE)
KENNEY = dict(leafsDark='pin', leafsGreen='pin2', leafsFall='rouille', woodBarkDark='ecorce', woodBark='ecorce', woodBirch='bouleau', woodInner='coeur', stone='pierre', grass='mousse', dirt='pierre', colorRed='rouge', colorYellow='jaune', colorPurple='rouge2', colorTan='or_', wood='bois', woodDark='bois2', _defaultMat='blanc')

class Modele:
    def __init__(self, sol=False, portee=0.6): self.bm = bmesh.new(); self.sol = sol; self.portee = portee
    def _met(self, faits, couleur, m):
        for v in faits: v.co = m @ v.co
        for f in {f for v in faits for f in v.link_faces}: f.material_index = NOMS.index(couleur)
    def boite(self, taille, ou, couleur, bord=0.0, rot=(0, 0, 0), bout=None):
        """bout : (échelle x, échelle y) de la face avant (-z), pour une forme qui s'affine"""
        b = bmesh.new(); bmesh.ops.create_cube(b, size=1)
        for v in b.verts:
            if bout and v.co.z < 0: v.co.x *= bout[0]; v.co.y *= bout[1]
            v.co = Vector((v.co.x * taille[0], v.co.y * taille[1], v.co.z * taille[2]))
        if bord: bmesh.ops.bevel(b, geom=b.edges[:], offset=bord, segments=1, affect='EDGES', profile=0.5)
        return self._ajoute(b, ou, rot, couleur)
    def rond(self, r1, r2, h, ou, couleur, n=8, rot=(0, 0, 0), bord=0.0):
        """cylindre ou cône, debout sur y"""
        b = bmesh.new(); bmesh.ops.create_cone(b, cap_ends=True, cap_tris=False, segments=n, radius1=r1, radius2=r2, depth=h)
        bmesh.ops.transform(b, matrix=Matrix.Rotation(-math.pi / 2, 4, 'X'), verts=b.verts[:])
        if bord: bmesh.ops.bevel(b, geom=[e for e in b.edges if any(len(f.verts) > 4 for f in e.link_faces)], offset=bord, segments=1, affect='EDGES', profile=0.5)
        return self._ajoute(b, ou, rot, couleur)
    def boule(self, r, ou, couleur, echelle=(1, 1, 1), n=1, bruit=0.0, graine=1):
        b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=n, radius=r); al = random.Random(graine)
        for v in b.verts: v.co *= 1 + (al.random() - 0.5) * bruit; v.co = Vector([v.co[i] * echelle[i] for i in range(3)])
        return self._ajoute(b, ou, (0, 0, 0), couleur)
    def _ajoute(self, b, ou, rot, couleur):
        m = Matrix.Translation(ou) @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[0], 4, 'X') @ Matrix.Rotation(rot[2], 4, 'Z')
        bmesh.ops.transform(b, matrix=m, verts=b.verts[:])
        for f in b.faces: f.material_index = NOMS.index(couleur)
        self._colle(b); return self
    def _colle(self, b):
        t = bpy.data.meshes.new('x'); b.to_mesh(t); b.free(); self.bm.from_mesh(t); bpy.data.meshes.remove(t)
    def kenney(self, nom, change=lambda v: v, couleurs={}):
        avant = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(KIT, nom + '.glb')); neufs = [o for o in bpy.data.objects if o not in avant]
        bpy.context.view_layer.update()
        for o in neufs:
            if o.type != 'MESH': continue
            b = bmesh.new(); b.from_mesh(o.data)
            for v in b.verts: p = o.matrix_world @ v.co; v.co = change(Vector((p.x, p.z + 0.05, -p.y)))   # Blender met z vers le haut ; le kit commence à -0,05
            mats = [KENNEY[(m.name.split('.')[0])] for m in o.data.materials]; mats = [couleurs.get(m, m) for m in mats]
            for f in b.faces: f.material_index = NOMS.index(mats[f.material_index])
            bmesh.ops.remove_doubles(b, verts=b.verts[:], dist=1e-4); self._colle(b)
        for o in neufs: bpy.data.objects.remove(o)
        return self
    def ecrit(self, nom):
        """triangles, avec l'ombre des creux dans chaque coin"""
        b = self.bm; bmesh.ops.triangulate(b, faces=b.faces[:]); b.verts.ensure_lookup_table(); b.faces.ensure_lookup_table(); b.normal_update()
        arbre = BVHTree.FromBMesh(b); al = random.Random(7); tris, ombres = [], []
        rayons = []
        while len(rayons) < 64:
            v = Vector((al.uniform(-1, 1), al.uniform(-1, 1), al.uniform(-1, 1)))
            if 0.1 < v.length < 1: rayons.append(v.normalized())
        for f in b.faces:
            if f.calc_area() < 1e-7: continue
            c = f.calc_center_median(); sommets = [v.co.copy() for v in f.verts]
            coins = []
            for p in sommets:
                o = p.lerp(c, 0.12) + f.normal * 0.004; bouche = total = 0.0
                for r in rayons:
                    d = r if r.dot(f.normal) > 0 else -r; poids = d.dot(f.normal); total += poids
                    touche = arbre.ray_cast(o, d, self.portee); loin = touche[3]
                    if self.sol and d.y < 0 and o.y / -d.y < (loin if loin is not None else self.portee): loin = max(0, o.y / -d.y)
                    if loin is not None: bouche += poids * (1 - loin / self.portee) ** 0.5
                coins.append(max(0, min(255, round(255 * (1 - 0.8 * bouche / total)))))
            tris.append((f.material_index, coins, sommets))
        m = bpy.data.meshes.new(nom); b.to_mesh(m); o = bpy.data.objects.new(nom, m); bpy.context.scene.collection.objects.link(o); o.location.x = len(kit) * 3
        o.rotation_euler.x = math.pi / 2
        for n, h in PALETTE.items():
            mat = bpy.data.materials.get(n) or bpy.data.materials.new(n); mat.diffuse_color = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)] + [1]; m.materials.append(mat)
        grand = max(abs(x) for _, _, s in tris for v in s for x in v) or 1
        kit[nom] = (grand, tris); print(f'{nom:14} {len(tris):5} triangles')
kit = {}

# ---------- la nature (Kenney), remise à l'échelle du jeu
def pin(nom, bas, haut, rayon, bas0, haut0, rayon0):
    """les branches commencent à « bas » mètres, pour garder la vue dégagée comme avant"""
    def change(v):
        y = v.y / bas0 * bas if v.y < bas0 else bas + (v.y - bas0) / (haut0 - bas0) * (haut - bas)
        k = rayon / rayon0 if v.y >= bas0 or math.hypot(v.x, v.z) > 0.12 else 5
        return Vector((v.x * k, y, v.z * k))
    return lambda c={}: Modele(True, 1.6).kenney(nom, change, c)
pin('tree_pineRoundA', 1.9, 7.4, 1.75, 0.2, 1.37, 0.36)().ecrit('pin1')
pin('tree_pineDefaultA', 2.0, 6.6, 1.6, 0.3, 1.55, 0.3)({'pin': 'pin2'}).ecrit('pin2')
pin('tree_pineRoundB', 1.9, 8.2, 1.7, 0.2, 1.5, 0.36)({'pin': 'pin2'}).ecrit('pin3')
pin('tree_thin_fall', 2.0, 5.6, 1.7, 0.45, 1.5, 0.4)().ecrit('feuillu1')
pin('tree_oak_fall', 2.0, 5.4, 1.7, 0.45, 1.24, 0.37)({'rouille': 'or_'}).ecrit('feuillu2')
simple = lambda x, y=None, z=None: lambda v: Vector((v.x * x, v.y * (y or x), v.z * (z or x)))
Modele(True, 0.8).kenney('stone_largeD', simple(1.65, 2.0, 1.75)).boule(0.32, (0.72, 0.12, 0.5), 'pierre2', (1.2, 0.8, 1), 1, 0.3, 3).ecrit('roche1')
Modele(True, 0.8).kenney('stone_largeB', simple(2.2, 2.6, 1.75)).boule(0.28, (-0.75, 0.12, 0.35), 'pierre2', (1.2, 0.8, 1), 1, 0.3, 5).ecrit('roche2')
f = Modele(True, 0.8).kenney('stone_largeF', simple(1.45, 1.75, 1.6), {'pierre': 'filon'}); al = random.Random(4)
for k in range(9):
    a = k * 2.4; r = 0.18 + 0.4 * al.random(); h = 0.42 + 0.45 * al.random(); penche = (math.sin(a) * 0.5, 0, -math.cos(a) * 0.5)
    f.rond(0.13 + 0.06 * al.random(), 0.0, h, (math.cos(a) * r, 0.82 - r * 0.35, math.sin(a) * r), 'cuivre2' if k % 3 == 0 else 'cuivre', 5, penche)
f.ecrit('filon')
Modele(True, 0.5).kenney('plant_bushDetailed', simple(2.0, 1.7, 2.0)).ecrit('buisson')
Modele(True, 0.3).kenney('flower_redA', simple(1.9)).ecrit('fleur1'); Modele(True, 0.3).kenney('flower_yellowA', simple(1.9)).ecrit('fleur2')
Modele(True, 0.3).kenney('mushroom_red', simple(1.8)).ecrit('champignon')
Modele(True, 0.5).kenney('stump_old', simple(1.9)).ecrit('souche')
Modele(True, 0.4).kenney('rock_smallFlatA', simple(1.6, 2.2, 1.6), {'mousse': 'pierre2'}).ecrit('caillou')
h = Modele(True, 0.4); al = random.Random(2)
for k in range(7):   # une touffe d'herbe : des brins pliés, une seule épaisseur
    a = k * 0.9 + al.random() * 0.5; r = 0.05 + 0.13 * al.random(); l = 0.3 + 0.24 * al.random(); d = Vector((math.cos(a), 0, math.sin(a))); t = Vector((-d.z, 0, d.x)) * 0.03; p = d * r; b = bmesh.new()
    v = [b.verts.new(x) for x in (p - t, p + t, p + d * l * 0.2 + Vector((0, l * 0.6, 0)) + t * 0.7, p + d * l * 0.2 + Vector((0, l * 0.6, 0)) - t * 0.7, p + d * l * 0.6 + Vector((0, l, 0)))]
    for q in ((0, 1, 2, 3), (3, 2, 4)): b.faces.new([v[i] for i in q]).material_index = NOMS.index('herbe')
    h._colle(b)
h.ecrit('herbe')

# ---------- les armes, tenues par l'origine
o = Modele(False, 0.2)   # la hachette-pioche : lame d'un côté, pointe de l'autre
o.rond(0.021, 0.025, 0.56, (0, 0.1, 0), 'bois', 8).rond(0.028, 0.028, 0.13, (0, -0.09, 0), 'cuir', 8).rond(0.03, 0.024, 0.03, (0, -0.18, 0), 'bois2', 8)
o.boite((0.05, 0.1, 0.1), (0, 0.36, 0), 'acier2', 0.01).boite((0.036, 0.11, 0.12), (0, 0.36, -0.1), 'acier2', 0.006, (0, 0, 0), (0.6, 1.5)).boite((0.022, 0.18, 0.05), (0, 0.36, -0.17), 'acier', 0.008, (0, 0, 0), (0.15, 1.15))
o.boite((0.036, 0.06, 0.2), (0, 0.352, 0.13), 'acier', 0.006, (0, math.pi, 0), (0.25, 0.25)).boite((0.056, 0.03, 0.06), (0, 0.3, 0), 'rouge', 0.006).rond(0.012, 0.012, 0.07, (0, 0.37, 0), 'laiton', 6, (0, 0, math.pi / 2)).ecrit('outil')
o = Modele(False, 0.2)
o.rond(0.022, 0.026, 0.46, (0, 0.06, 0), 'bois', 8).rond(0.03, 0.03, 0.16, (0, -0.07, 0), 'rouge', 8, (0, 0, 0), 0.006).boite((0.085, 0.09, 0.12), (0, 0.32, 0), 'acier2', 0.012).rond(0.056, 0.056, 0.07, (0, 0.32, -0.09), 'acier', 8, (math.pi / 2, 0, 0), 0.01).rond(0.045, 0.045, 0.03, (0, 0.32, -0.05), 'noir2', 8, (math.pi / 2, 0, 0))
for s in (-1, 1): o.boite((0.024, 0.045, 0.16), (s * 0.026, 0.335, 0.12), 'acier', 0.005, (0.25, math.pi, 0), (0.5, 0.35))
o.ecrit('marteau')
o = Modele(False, 0.15)   # le pistolet, bricolé : culasse d'acier, poignée de cuir, bande rouge
o.boite((0.052, 0.062, 0.31), (0, 0.085, -0.1), 'acier2', 0.009).boite((0.056, 0.03, 0.27), (0, 0.045, -0.08), 'noir', 0.007).rond(0.014, 0.014, 0.04, (0, 0.088, -0.27), 'noir', 8, (math.pi / 2, 0, 0)).boite((0.05, 0.16, 0.075), (0, -0.045, 0.035), 'cuir', 0.012, (-0.22, 0, 0)).boite((0.054, 0.02, 0.085), (0, -0.125, 0.053), 'noir', 0.005, (-0.22, 0, 0))
o.boite((0.012, 0.016, 0.03), (0, 0.124, -0.235), 'rouge', 0.003)
for s in (-1, 1): o.boite((0.012, 0.018, 0.02), (s * 0.016, 0.123, 0.035), 'noir', 0.003); o.boite((0.004, 0.014, 0.13), (s * 0.0275, 0.082, -0.15), 'rouge')
for k in range(4): o.boite((0.057, 0.045, 0.006), (0, 0.088, 0.0 + k * 0.013), 'noir2')
o.boite((0.012, 0.008, 0.07), (0, -0.005, -0.045), 'noir2').boite((0.012, 0.045, 0.008), (0, 0.016, -0.08), 'noir2').boite((0.01, 0.034, 0.01), (0, 0.016, -0.035), 'laiton', 0, (0.3, 0, 0)).ecrit('pistolet')
o = Modele(False, 0.2)   # le fusil à pompe : bois, canon et tube, garde de tir
o.rond(0.022, 0.022, 0.68, (0, 0.085, -0.4), 'acier2', 10, (math.pi / 2, 0, 0)).rond(0.026, 0.026, 0.03, (0, 0.085, -0.73), 'noir', 10, (math.pi / 2, 0, 0)).rond(0.018, 0.018, 0.56, (0, 0.04, -0.34), 'noir2', 8, (math.pi / 2, 0, 0)).boite((0.06, 0.1, 0.24), (0, 0.06, -0.02), 'acier2', 0.01).boite((0.064, 0.03, 0.1), (0, 0.075, -0.03), 'noir', 0.004)
o.boite((0.066, 0.066, 0.2), (0, 0.035, -0.36), 'bois', 0.014)
for k in range(5): o.boite((0.07, 0.05, 0.008), (0, 0.032, -0.43 + k * 0.035), 'bois2')
o.boite((0.048, 0.09, 0.14), (0, 0.012, 0.13), 'bois', 0.012, (0.35, math.pi, 0), (1, 1)).boite((0.05, 0.13, 0.24), (0, -0.015, 0.28), 'bois', 0.014, (-0.12, 0, 0), (1, 0.75)).boite((0.054, 0.14, 0.024), (0, -0.032, 0.405), 'rouge2', 0.006, (-0.12, 0, 0)).boite((0.01, 0.018, 0.012), (0, 0.115, -0.71), 'laiton', 0.002)
o.boite((0.012, 0.008, 0.08), (0, -0.032, 0.02), 'noir').boite((0.01, 0.035, 0.01), (0, -0.01, 0.02), 'laiton', 0, (0.3, 0, 0))
for k in range(4): o.rond(0.012, 0.012, 0.05, (0.038, 0.055, -0.08 + k * 0.032), 'rouge', 7); o.rond(0.0125, 0.0125, 0.012, (0.038, 0.027, -0.08 + k * 0.032), 'laiton', 7)
o.ecrit('pompe')
o = Modele(False, 0.2)   # le fusil d'assaut, soudé avec des restes
o.boite((0.06, 0.09, 0.34), (0, 0.07, -0.06), 'noir2', 0.011).boite((0.054, 0.04, 0.3), (0, 0.018, -0.03), 'noir', 0.007).boite((0.064, 0.066, 0.23), (0, 0.07, -0.33), 'acier2', 0.011).rond(0.014, 0.014, 0.22, (0, 0.075, -0.53), 'noir', 8, (math.pi / 2, 0, 0)).rond(0.022, 0.022, 0.07, (0, 0.075, -0.63), 'acier', 8, (math.pi / 2, 0, 0), 0.005)
for k in range(4):
    for s in (-1, 1): o.boite((0.006, 0.026, 0.028), (s * 0.032, 0.07, -0.405 + k * 0.05), 'crame', 0, (0.35, 0, 0))
o.boite((0.042, 0.19, 0.075), (0, -0.09, -0.13), 'acier2', 0.008, (0.22, 0, 0)).boite((0.046, 0.03, 0.08), (0, -0.172, -0.149), 'rouge', 0.006, (0.22, 0, 0)).boite((0.044, 0.13, 0.055), (0, -0.05, 0.05), 'cuir', 0.012, (-0.3, 0, 0))
o.boite((0.034, 0.04, 0.2), (0, 0.075, 0.2), 'acier2', 0.007).boite((0.046, 0.14, 0.09), (0, 0.04, 0.31), 'noir2', 0.012).boite((0.05, 0.145, 0.02), (0, 0.04, 0.362), 'rouge2', 0.005).boite((0.03, 0.016, 0.3), (0, 0.122, -0.08), 'noir', 0.004)
o.rond(0.028, 0.028, 0.12, (0, 0.165, -0.06), 'noir', 10, (math.pi / 2, 0, 0), 0.005).rond(0.022, 0.022, 0.004, (0, 0.165, 0.001), 'verre', 10, (math.pi / 2, 0, 0)).boite((0.02, 0.03, 0.05), (0, 0.135, -0.06), 'noir2').boite((0.008, 0.04, 0.012), (0, 0.13, -0.42), 'rouge', 0.002).boite((0.012, 0.008, 0.07), (0, -0.022, 0.0), 'noir2').boite((0.01, 0.03, 0.01), (0, -0.005, 0.01), 'laiton', 0, (0.3, 0, 0)).ecrit('assaut')
o = Modele(False, 0.2)   # l'avant-bras ganté, vu par le joueur : la main à l'origine, le bras vers l'arrière
o.boite((0.085, 0.09, 0.1), (0, 0, 0.005), 'cuir', 0.024).boite((0.08, 0.03, 0.105), (0, 0.045, 0), 'cuir2', 0.01)
for k in range(4): o.boite((0.05, 0.022, 0.06), (-0.032, 0.03 - k * 0.023, -0.045), 'cuir', 0.009, (0, 0.5, 0))
o.boite((0.03, 0.032, 0.075), (0.02, 0.05, -0.03), 'cuir', 0.011, (0.2, 0.45, 0)).boite((0.1, 0.1, 0.05), (0, 0, 0.075), 'cuir2', 0.014).boite((0.12, 0.12, 0.42), (0, -0.002, 0.3), 'teinte', 0.024, (0, 0, 0), (0.75, 0.75)).boite((0.118, 0.118, 0.035), (0, 0, 0.16), 'teinte2', 0.012).ecrit('bras')

# ---------- les survivants : capuche et manteau à la couleur du joueur, masque et sac à dos. 1,7 m, comme la zone touchée par les tirs
p = Modele(False, 0.35)
p.boite((0.46, 0.5, 0.27), (0, 1.07, 0), 'teinte', 0.05, (0, 0, 0)).boite((0.5, 0.24, 0.31), (0, 0.76, 0), 'teinte', 0.04).boite((0.478, 0.055, 0.29), (0, 0.885, 0), 'cuir2', 0.012).boite((0.08, 0.07, 0.03), (0, 0.885, -0.15), 'laiton', 0.01).boite((0.03, 0.42, 0.02), (0, 1.11, -0.14), 'teinte2')
p.boite((0.4, 0.13, 0.3), (0, 1.31, 0.0), 'toile', 0.045).boite((0.3, 0.29, 0.29), (0, 1.52, 0.005), 'teinte', 0.07).boite((0.225, 0.2, 0.06), (0, 1.5, -0.13), 'crame', 0.02).boite((0.2, 0.09, 0.05), (0, 1.455, -0.155), 'toile2', 0.018).boite((0.2, 0.07, 0.04), (0, 1.54, -0.158), 'noir2', 0.014)
for s in (-1, 1):
    p.rond(0.03, 0.03, 0.025, (s * 0.048, 1.54, -0.182), 'verre', 8, (math.pi / 2, 0, 0)).boite((0.16, 0.14, 0.22), (s * 0.28, 1.25, 0), 'acier2' if s > 0 else 'teinte2', 0.035, (0, 0, -s * 0.25)).boite((0.04, 0.46, 0.02), (s * 0.15, 1.12, -0.143), 'cuir', 0.004).boite((0.1, 0.11, 0.06), (s * 0.17, 0.8, -0.165), 'toile2', 0.014)
p.boite((0.36, 0.42, 0.19), (0, 1.11, 0.22), 'toile', 0.04).boite((0.37, 0.12, 0.2), (0, 1.3, 0.225), 'toile2', 0.03).rond(0.07, 0.07, 0.42, (0, 1.41, 0.22), 'rouge2', 8, (0, 0, math.pi / 2), 0.014).boite((0.2, 0.15, 0.06), (0, 1.0, 0.33), 'toile2', 0.018).rond(0.045, 0.045, 0.14, (0.22, 1.0, 0.22), 'acier', 8, (0, 0, 0), 0.01)
# les bras tiennent l'arme devant, la poignée à (0.13, 1.1, -0.42)
p.boite((0.135, 0.34, 0.14), (0.29, 1.08, -0.03), 'teinte', 0.03, (-0.35, 0, 0.12)).boite((0.12, 0.13, 0.34), (0.22, 0.99, -0.24), 'teinte2', 0.03, (0.35, 0.25, 0)).boite((0.09, 0.1, 0.11), (0.14, 1.07, -0.41), 'cuir', 0.025)
p.boite((0.135, 0.34, 0.14), (-0.28, 1.08, -0.06), 'teinte', 0.03, (-0.55, 0, -0.1)).boite((0.12, 0.13, 0.42), (-0.13, 1.0, -0.34), 'teinte2', 0.03, (0.3, -0.62, 0)).boite((0.09, 0.09, 0.11), (0.03, 1.07, -0.53), 'cuir', 0.025).ecrit('corps')
Modele(False, 0.3).boite((0.19, 0.4, 0.21), (0, -0.2, 0), 'pantalon', 0.03).boite((0.17, 0.3, 0.19), (0, -0.48, 0), 'pantalon', 0.025).boite((0.16, 0.13, 0.05), (0, -0.4, -0.1), 'cuir', 0.018).boite((0.19, 0.12, 0.22), (0, -0.57, 0), 'botte', 0.02).boite((0.18, 0.13, 0.32), (0, -0.665, -0.04), 'botte', 0.03, (0, 0, 0), (0.85, 0.7)).ecrit('jambe')

# ---------- les objets posés
p = Modele(True, 0.4)
p.boite((0.56, 0.44, 0.38), (0, 0.23, 0), 'toile', 0.07).boite((0.6, 0.16, 0.42), (0, 0.42, 0), 'toile2', 0.05).rond(0.1, 0.1, 0.62, (0, 0.57, 0), 'rouge', 8, (0, 0, math.pi / 2), 0.02).boite((0.28, 0.2, 0.08), (0, 0.18, -0.21), 'toile2', 0.025).boite((0.07, 0.05, 0.03), (0, 0.27, -0.255), 'laiton', 0.008)
for s in (-1, 1): p.boite((0.05, 0.5, 0.42), (s * 0.18, 0.28, 0), 'cuir', 0.014)
p.ecrit('sac')
p = Modele(True, 0.4)   # le lit : 1,2 x 2 m, 0,4 de haut
p.boite((1.18, 0.1, 1.96), (0, 0.15, 0), 'bois', 0.015).boite((1.08, 0.17, 1.86), (0, 0.27, 0), 'drap', 0.05).boite((1.12, 0.12, 1.25), (0, 0.33, -0.3), 'rouge2', 0.04).boite((1.13, 0.04, 0.2), (0, 0.38, 0.24), 'drap', 0.015).boite((0.72, 0.12, 0.36), (0, 0.38, 0.68), 'blanc', 0.05).boite((1.2, 0.5, 0.07), (0, 0.27, 0.97), 'bois2', 0.015).boite((1.2, 0.3, 0.06), (0, 0.18, -0.97), 'bois2', 0.015)
for s in (-1, 1):
    for z in (-0.9, 0.9): p.boite((0.1, 0.16, 0.1), (s * 0.52, 0.08, z), 'bois2', 0.01)
p.ecrit('lit')
p = Modele(False, 0.2)   # ferrures d'une porte fermée : centre au bas de l'ouverture, plate sur z
for s in (-1, 1):
    for y in (0.35, 1.95): p.boite((1.2, 0.1, 0.02), (0, y, s * 0.07), 'noir2'); [p.rond(0.025, 0.02, 0.02, (x, y, s * 0.085), 'acier', 4, (math.pi / 2, 0, 0)) for x in (-0.5, 0.5)]
    p.boite((0.14, 0.2, 0.03), (0.5, 1.1, s * 0.075), 'acier2').rond(0.035, 0.035, 0.06, (0.5, 1.13, s * 0.105), 'laiton', 6, (math.pi / 2, 0, 0)).boite((0.03, 0.05, 0.01), (0.5, 1.05, s * 0.092), 'rouge')
p.ecrit('ferrure')

# ---------- écriture : par triangle, 1 octet de couleur, 3 octets d'ombre, 9 entiers courts de position
table, brut = {}, bytearray()
for nom, (grand, tris) in kit.items():
    table[nom] = [len(brut), len(tris), round(grand, 5)]
    for c, _, _ in tris: brut += struct.pack('<B', c)
    for _, o, _ in tris: brut += struct.pack('<3B', *o)
    for _, _, s in tris: brut += struct.pack('<9h', *[max(-32767, min(32767, round(x / grand * 32767))) for v in s for x in v])
with open(SORTIE, 'w') as f:
    f.write('/* Écrit par outils/ferraille/modeles.py (Blender) : ne pas modifier à la main. Arbres, rochers et fleurs : Nature Kit de Kenney, CC0. */\n')
    f.write(f'export const PALETTE = {json.dumps(list(PALETTE.values()))};\nexport const TABLE = {json.dumps(table)};\nexport const DONNEES = "{base64.b64encode(bytes(brut)).decode()}";\n')
print(len(brut), 'octets,', sum(len(t) for _, t in kit.values()), 'triangles')
