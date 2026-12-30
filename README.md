# Bonne Question

> **Tous droits réservés.** Ce code est public pour être regardé : tu peux le lire et t'en inspirer. **Il est interdit de le copier, de le réutiliser ou de le republier, en tout ou partie, pour un usage personnel ou commercial, sans accord écrit.** La copie non autorisée est une contrefaçon (articles L122-4, L335-2 et L335-3 du Code de la propriété intellectuelle), punie de peines pouvant aller jusqu'à trois ans d'emprisonnement et 300 000 € d'amende. Détails et exceptions : [LICENSE](LICENSE).

Le site de mini-jeux du serveur Discord Bonne Question, [bonne-question.pages.dev](https://bonne-question.pages.dev) : une salle d'arcade rouge et noire, des parties à plusieurs, un classement du mois et un profil. Hébergement gratuit Cloudflare.

Pour y travailler, commencer par **[GUIDE.md](GUIDE.md)**.

## Lancer sur son ordinateur

Il faut [Node.js](https://nodejs.org) 22 ou plus récent.

```
npm install
npm run jouer      # version d'essai sur http://localhost:8080, joueurs inventés, sans compte
npx playwright install chromium
npm run essai      # tout le site avec un vrai serveur local et un faux Discord
node tests/gribouille.mjs   # une partie de Gribouille à quatre navigateurs
node tests/gribouille-essai.mjs   # Gribouille contre les robots, en validant toujours le dernier
```

## Où se trouve quoi

| Fichier | Contenu |
| --- | --- |
| `public/js/catalogue.js` | Les jeux, les points, les niveaux, les badges et les tenues. Partagé par le site et le serveur. |
| `public/js/app.js` | Les pages : accueil, borne, salon, classements, profil. |
| `public/js/accueil.js` | Ce qui s'affiche en premier : menu, enseigne, bornes. |
| `public/js/fetes.js` | Les fêtes montrées sur l'accueil le jour même (Noël, Pâques, anniversaire du serveur…) : le mot, le décor, la coiffe et les vannes de Bé-Ku. Avec `npm run jouer`, `http://localhost:8080/?jour=2027-03-28` montre un jour choisi. |
| `public/js/dessins.js` | Les images des bornes, la coupe et les badges. |
| `public/js/reseau.js` | Les échanges avec le serveur. `essai.js` le remplace dans la version d'essai. |
| `serveur/index.js` | Connexion Discord, parties, classement, profils. |
| `serveur/salle.js` | Une salle par partie : joueurs présents, messages, lancement. |
| `serveur/vocal.js` | Le salon vocal où mène le bouton, d'après le widget Discord. |
| `serveur/jeux/` | Les règles de chaque jeu à plusieurs. |
| `serveur/points.js` | Ce qui se passe à la fin d'une partie : points, records, badges. |
| `serveur/schema.sql` | La base de données. |
| `public/js/jeux/` | La page de chaque jeu à plusieurs. |
| `public/js/jeux/gribouille*` | Gribouille : écrans, feuille de dessin, textes et réglages communs avec le serveur (`-commun.js`), robots de la version d'essai. |
| `public/js/jeux/cable*`, `serveur/jeux/cable.js` | Câble rouge : la machine et la notice, les règles. Les phrases de la notice et leur sens sont dans `cable-commun.js`. La notice est tirée au hasard à chaque partie. Essais : `npm run essai-cable`. |
| `public/jeux/` | Les jeux de NEON GAMES, repris par `outils/jeux.mjs`. Ne pas les modifier à la main : ils seraient écrasés à la prochaine reprise. |
| `outils/fluidite.mjs` | Ce qui rend les jeux de NEON GAMES plus fluides, appliqué par `outils/jeux.mjs`. |
| `ami/` | Ce que le site NEON GAMES doit ajouter pour lier un ancien pseudo. |

## Tailles d'écran

Les tailles s'écrivent en `rem` (1 rem = 16 px jusqu'au 1080p), jamais en `px`, sauf les filets de 1 à 3 px : tout grandit alors tout seul sur les écrans 1440p, larges et 4K. Les jeux solo, faits pour un écran ordinaire, sont agrandis d'autant par `taille()` dans `public/js/app.js`. Les essais vérifient les pages de 390 à 3840 px de large.

## Sur téléphone

Le site s'ajoute à l'écran d'accueil (`public/appli.json`, icônes refaites par `node outils/icones.mjs`) et tous les jeux se jouent au doigt, sauf l'aim training : sa borne répond par une vanne de Bé-Ku (`VANNES_POUCE` dans `app.js`). Un jeu solo dessiné en hauteur porte `debout: true` dans `catalogue.js` : téléphone couché, le site propose de le tourner. Un nouveau jeu doit rester à 60 images par seconde sur un téléphone ordinaire et n'avoir besoin ni du clavier, ni du survol de la souris.

## Fluidité

Règle de Yuedzee : chaque jeu, nouveau ou déjà en ligne, tourne au maximum d'images par seconde. Avant de le livrer :

- **Mesurer** : au moins 60 images par seconde sur un téléphone ordinaire (processeur ralenti 4 fois dans Chrome, onglet Performances), partie bien remplie.
- **Aucun plafond** : un écran à 144 ou 240 Hz doit en profiter. Vitesses, effets et traînées se comptent en temps écoulé, jamais en nombre d'images.
- **Ne dessiner que ce qui se voit**, regrouper les tracés d'une même couleur, garder prêts dans une petite image les halos et dégradés qui reviennent, ne pas créer d'objets à chaque image.
- **S'adapter** : `bqFinesse((k) => …)`, dans `public/jeux/pont.js`, demande à un jeu solo de dessiner moins fin (`k` de 1 à 0,56) quand l'appareil n'arrive pas à suivre. Le jeu multiplie la taille de son canevas par `k`.

Les corrections de fluidité des jeux de NEON GAMES sont dans `outils/fluidite.mjs`, appliquées à chaque reprise.

## Petite connexion

Demande de Yuedzee : même au fond de la campagne, la salle s'affiche tout de suite, et le reste vient ensuite. Avec une bonne connexion, tout arrive d'un coup.

1. **L'essentiel, en un seul envoi** (environ 13 Ko) : `outils/construire.mjs` écrit dans `index.html` le style et les bornes, dessinées par `public/js/accueil.js`. Elles se voient avant l'arrivée du code. Garder ce premier envoi sous 14 Ko environ, une fois compressé.
2. **Le code du site**, puis qui est connecté. L'accueil, les jeux solo et la Soirée n'attendent pas le compte (`SANS_COMPTE` dans `app.js`) ; les autres pages, si.
3. **Le reste** : lettres, images des jeux solo, Bé-Ku. Sur une petite connexion (classe `lent` sur `<html>`), seulement les images qu'on regarde. Safari ne dit rien du réseau aux sites : la vitesse se mesure au temps mis par la page.
4. **Les jeux** : jamais avant d'en avoir besoin. Celui du salon se charge pendant qu'on attend les autres.

Chaque fichier de `public/js/` est demandé avec sa version (`?v=…`, écrite toute seule à la mise en ligne) : le navigateur le garde un an et ne reprend que ce qui a changé. Rien à faire pour un nouveau jeu, sauf ne pas ajouter d'import lourd à `app.js`, `accueil.js` ou `catalogue.js`.

## Ajouter un mini-jeu

1. Régler son entrée dans `catalogue.js` (joueurs, règles, records) et mettre `ouvert: 'essai'`, jouable seulement avec `npm run jouer`. Passer à `true` quand le jeu est prêt pour le vrai site.
2. Écrire ses règles dans `serveur/jeux/<id>.js` et les ajouter à `serveur/jeux/index.js`. Le serveur décide de tout ; le navigateur envoie des gestes et affiche sa vue. L'export par défaut contient :
   - `debut(c)` : rend l'état de la partie, en JSON (moins de 1,5 Mo). `c.joueurs`, `c.presents` (identifiants connectés), `c.hote`, `c.reglage` (choix de l'hôte), `c.maintenant` (ms).
   - `geste(p, id, m, c)` : modifie `p`, ou rend un texte si le geste est refusé (100 000 caractères au plus par geste).
   - `minuteur(p, c)` : appelé quand l'heure `p.echeance` est passée.
   - `presence(p, c)`, facultatif : appelé quand quelqu'un part ou revient.
   - `vue(p, id, c)` : ce que ce joueur a le droit de voir, et rien d'autre. `c.complet` est vrai au lancement et pour une connexion qui vient de s'ouvrir ; les autres fois, un jeu lourd peut n'envoyer que le nouveau.
   - Fin : `p.resultats = [{ joueur, gagne, records, badges }]`. Points, records et badges sont comptés tout seuls (Mutin parfait et Picasso viennent du jeu).
3. Écrire sa page dans `public/js/jeux/<id>.js` et `<id>.css` : `monte(zone, { envoie, moi, joueurs, essai })` rend `{ vue(v, decalage), quitte() }`. `decalage` : ce qu'il faut ajouter à `Date.now()` pour avoir l'heure du serveur.
4. Pour la version d'essai, facultatif : `public/js/jeux/<id>.essai.js`, `export function robot(vue, id)` rend `{ dans: ms, geste }` ou `null`. Le vrai jeu tourne alors dans le navigateur, contre des robots.

### Un jeu où l'on bouge en direct

Pour un jeu en temps réel comme Mutinerie, l'export des règles contient aussi `direct: true` et :

- `recoit(p, id, m, c)` : un message rapide du joueur (sa position). Rien n'est enregistré. La page l'envoie avec `vif(m)`, donné à `monte`.
- `tic(p, c)` : appelé dix fois par seconde tant que quelqu'un est là. Rend vrai si la vue des joueurs a changé.
- `instant(p, id, c)` : ce que ce joueur voit bouger. Envoyé seulement quand ça change, et reçu par `vif(o)`, que rend `monte`.
- Pour l'essai, `<id>.essai.js` exporte `cerveau()` : `{ pense(vue, instant, heure) }` rend une liste de `{ vif: … }` et de gestes.

Un choix de l'hôte dans le salon se déclare dans `catalogue.js` : `reglage: { titre, choix: [[valeur, texte], …], defaut }`.

`serveur/jeux/essai.js` est un exemple complet, utilisé par les essais automatiques.

## Mutinerie

| Fichier | Rôle |
| --- | --- |
| `serveur/jeux/mutinerie.js` | Les règles et les secrets : le rôle des autres ne quitte jamais le serveur |
| `public/js/jeux/mutinerie/commun.js` | Rôles, réglages, déplacements, vision, chemins |
| `public/js/jeux/mutinerie.js`, `mutinerie/ecrans.js`, `mutinerie/missions.js` | La partie, les écrans par-dessus, les petits jeux |
| `public/js/jeux/mutinerie/tenues.js`, `robots.js`, `rendu.js` | Les cosmétiques, leurs formes, l'affichage |
| `public/js/jeux/mutinerie/suivi.js` | Lisse les déplacements des autres, même avec une connexion irrégulière |
| `public/js/jeux/mutinerie/voix.js` | Le vocal du jeu, au choix de l'hôte : les voix vont d'un navigateur à l'autre, et seulement vers ceux que le serveur autorise à entendre |
| `outils/mutinerie/maps.js` | Les trois maps : salles, décor, missions, trappes |

Après un changement dans `maps.js` : `node outils/mutinerie/maps.mjs` (ou avec un seul nom de map) refait les images et la grille, et signale une mission inaccessible. Essais : `npm run essai-mutinerie` (règles, missions, vrai serveur) et `npm run essai-mutinerie-ecrans` (parties contre les robots, tailles d'écran).

Cosmétiques : `CO`, dans `robots.js`, est la couleur du joueur. Chaque vêtement doit en porter un peu, et la tête doit rester visible, pour qu'on reconnaisse quelqu'un même tout habillé. Un robot n'est construit qu'une fois par tenue, membre par membre ; les poses de marche ne font que bouger ses membres.

Niveaux : une partie de Mutinerie finie fait gagner un niveau. `NIVEAUX`, dans `tenues.js`, dit ce qui se débloque et quand ; ce qui n'y est pas est ouvert dès le début (garder au moins la moitié des pièces ouvertes). Le niveau se compte dans la table `mois`, et le serveur refuse une pièce pas encore gagnée. La catégorie `forme` (dragon, poulet, etc.) remplace tout le corps : elle se dessine en entier dans `PIECES.forme`, avec la couleur du joueur bien visible. Dans la version d'essai, tout est ouvert.

Vocal : sans réglage, les navigateurs se parlent directement, et un joueur curieux peut voir l'adresse IP des autres. Avec un relais Cloudflare (Realtime, serveur TURN), poser les secrets `TURN_ID` et `TURN_CLE` sur le Worker (`npx wrangler secret put …`) : tout passe alors par le relais. Essai : `npm run essai-mutinerie-vocal`.

## Sauvez le serveur (tower defense)

Un seul jeu, identifiant `rempart`, cinq modes : Marathon, Dernier rempart, Défi du jour, Retour à l'envoyeur, Le Boss.

- `public/js/jeux/rempart/donnees.js` : tours, ennemis, vagues, cartes, prix, difficultés. C'est là qu'on règle l'équilibre.
- `public/js/jeux/rempart/moteur.js` : la partie, dix pas par seconde. **Le même fichier tourne sur le serveur et dans chaque navigateur**, et doit donner exactement le même résultat : pas d'heure, pas de `Math.random`, pas de `Math.sin`, seulement `alea(m)`.
- `serveur/jeux/rempart.js` : reçoit les ordres, fait foi, et n'envoie que les ordres et le pas atteint. Une page qui s'écarte (l'empreinte ne correspond plus) redemande toute la partie.
- `rempart/infos.js` : les bulles d'explication (survol, ou rester appuyé au doigt).
- `rempart.js`, `rempart/rendu.js`, `rempart/dessins.js`, `rempart/sons.js`, `rempart.css` : l'écran.

`npm run essai-rempart` vérifie les règles, l'accord entre le serveur et la page, puis les cinq modes sur plusieurs tailles d'écran. `IMAGES=dossier` garde une image de chaque écran.

## Prout qui peut (le radeau)

Identifiant `radeau`. Des lamantins dirigent un radeau en pétant, chacun sur sa part du bord : un tiers à trois, un quart à quatre. De 1 à 4 joueurs par radeau, course jusqu'à 4 radeaux et 8 joueurs.

- `public/js/jeux/radeau/cartes.js` : les six parcours, leurs obstacles, les difficultés et les temps des étoiles. Pour une nouvelle carte : une entrée ici, un thème et un décor dans `dessins.js`, un record dans `catalogue.js`.
- `radeau/moteur.js` : la physique, soixante pas par seconde. **Le même fichier tourne sur le serveur et dans chaque navigateur** : pas d'heure, pas de `Math.random`.
- `serveur/jeux/radeau.js` : fait foi et envoie un cliché dix fois par seconde. La page joue quelques pas en avance, date ses gestes, puis se recale sur chaque cliché ; l'écart s'efface en douceur.
- `radeau/touches.js` : touches réglables, manette, réglages gardés dans le navigateur. `radeau/tenues.js` : chapeaux et nuages.
- `radeau/dessins.js`, `rendu.js`, `sons.js` : l'image et le son. `radeau/ia.js` : les robots de la version d'essai et des essais.

Trois difficultés (`NIVEAUX` dans `cartes.js`) : planches, force d'un choc qui casse, vitesse des obstacles, prix d'un pet, temps pour sauter ensemble. « Moyen » est le réglage de départ, validé : ne pas le durcir. En « Facile », le temps n'entre pas au classement.

`npm run essai-radeau` : des robots finissent les six parcours, puis de vrais navigateurs jouent avec une connexion lente. `IMAGES=dossier` garde une image de chaque écran.

## Ferraille (survie et construction)

Identifiant `ferraille`, encore en `ouvert: 'essai'`. Jeu direct en 3D (three.js, celui de Mutinerie), de 2 à 8 joueurs.

- `public/js/jeux/ferraille/commun.js` : carte, prix, armes, pièces de construction, collisions et tirs. Partagé par le serveur, la page et les robots.
- `serveur/jeux/ferraille.js` : fait foi pour les stocks, la vie, les tirs et les bases ; vérifie les déplacements.
- `ferraille/kit.js` : les modèles 3D, écrits par `outils/ferraille/modeles.py` avec Blender (`pip install bpy`, puis `python outils/ferraille/modeles.py`). Arbres, rochers et fleurs : Nature Kit de Kenney (CC0). Armes, survivants, lit, sac : dessinés dans ce script.
- `ferraille/modeles.js` : lit ces modèles, dessine les images de bois, pierre et métal, et tient la matière commune (lumière, ombre, brume).
- `ferraille/decor.js` : ciel, collines, sol, forêt, herbe et éclats. Aucune règle ici.

Fluidité : une seule matière, lumière calculée aux coins des triangles, creux déjà ombrés dans Blender, décor rangé par carrés, carte d'ombre refaite seulement quand le monde change. Si l'appareil reste sous 50 images par seconde, l'image devient moins fine, puis l'ombre et l'herbe lointaine s'en vont. Au doigt : pas d'ombre portée, moins d'herbe. Les modèles de `outils/feraille/Personnages` ne sont pas utilisés (12 Mo chacun, sans licence jointe).

`npm run essai-ferraille` vérifie les règles.

## Les jeux de NEON GAMES

- **Solo** (`SOLO` dans `catalogue.js`) : copiés dans `public/jeux/`, affichés dans un cadre. Leur accès à la base de leur auteur est vidé : sauvegardes et scores restent dans le navigateur, sans points. Seuls Bubble Merge et Ligne ont un classement : le meilleur score y entre si le joueur est connecté (`POST /score`). Pour les mettre à jour : `node outils/jeux.mjs <dossier de son site>`, puis relire avec `git diff`.
- **Soirée** (`SOIREE`) : Apéro Party se joue ici, sur un seul téléphone qu'on se passe (`#apero`), sans compte ni serveur : `public/js/jeux/apero.js` (écran), `apero-regles.js`, `apero-commun.js`, `apero-autoroute.js` (le dessin de l'autoroute) et `apero-questions.js`. L'autoroute : se tromper à la carte 3 coûte 3 gorgées, et le péage du milieu en coûte une, erreur ou pas. Pour ajouter une question : une ligne dans la bonne liste, et autant dans chaque jeu. Le navigateur retient les questions vues et les garde pour la fin. Essai : `npm run essai-apero`. Sa version à plusieurs téléphones et Casino Duel s'ouvrent sur leur site d'origine, où sont leurs salles. Cette salle est réservée aux jeux d'alcool et de casino ; les autres jeux à plusieurs restent dans l'arcade.

## Lier un ancien pseudo de Bubble Merge

Bubble Merge range un identifiant secret dans le navigateur, sous l'adresse de son site. Le profil envoie donc le joueur sur `ami/bonne-question.html`, posé là-bas, qui revient avec l'identifiant. Le serveur demande à la base du jeu quel pseudo va avec (`ami/lecture.sql`). Même pseudo : lié. Sinon : refus.

Éteint si `LIEN_PAGE` ou `LIEN_BASE` est vide dans `wrangler.jsonc`, ou si `LIEN_CLE` (la clé publique de cette base) n'est pas posée (`npx wrangler secret put LIEN_CLE`).

Les mêmes réglages servent à montrer les classements de Bubble Merge et de Ligne, lus dans cette base et copiés dans notre table `anciens`, qui prend le relais si la sienne disparaît (`ancienClassement` dans `serveur/index.js`). Ils s'affichent sur la borne, dans la page Classements et dans les deux jeux, qui les demandent au site par `public/jeux/pont.js`. Les nouveaux scores (table `records`, clé `score`) s'y ajoutent ; les anciens gardent une police et une couleur à part.

## Mettre en ligne

Automatique : chaque changement sur `main` passe les essais, puis `.github/workflows/site.yml` met le site en ligne et vérifie qu'il répond. Les modifications proposées sont essayées sans jamais recevoir la clé.

Le Worker `bonne-question` fait tout, sans adresse publique : pages, serveur, salles de jeu et tables. Il crée lui-même les tables ajoutées à `serveur/schema.sql`. Le projet Pages `bonne-question` (dossier `facade/`) ne fait que lui donner son adresse, il n'a pas besoin d'être mis à jour avec lui.

Réservé à l'administrateur :

- La clé est dans les secrets GitHub `CLOUDFLARE_API_TOKEN` et `CLOUDFLARE_ACCOUNT_ID`. Elle ne doit pouvoir modifier que le Worker `bonne-question` (portée « Specified Workers », rôle « Editor »).
- Changer une table existante : `npx wrangler d1 execute bonne-question --remote --command "…"`.
- Si `facade/` change : `node facade/publie.mjs`, avec une clé qui a le droit « Cloudflare Pages : Edit ».
- Site d'essai à partager, https://bonne-question-essai.pages.dev : le même code sur un autre Worker et une autre base (`env.partage` dans `wrangler.jsonc`). On y entre avec un pseudo et la clé du lien (`?cle=…`, secret `CLE_PARTAGE`), sans Discord, et les jeux `ouvert: 'essai'` s'y jouent à plusieurs. Il ne suit pas `main` tout seul : `npm run partage` le met à jour depuis la branche en cours. Essais : `npm run essai-partage`.

Le nombre de connectés et le choix du salon vocal viennent du widget public du serveur Discord. S'il est éteint, le bouton vocal ouvre `VOCAL`, ou le serveur.
