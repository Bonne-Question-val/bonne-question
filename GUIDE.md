# Travailler sur le site

Pas besoin de Claude payant ni de clé. Chaque modification acceptée sur `main` passe les essais, puis arrive toute seule sur [bonne-question.pages.dev](https://bonne-question.pages.dev) en une dizaine de minutes. Si un essai échoue, le site ne change pas.

## Une petite modification, sans rien installer

Pour un texte, une couleur ou un réglage.

1. Ouvre le fichier sur GitHub et clique sur le crayon (**Edit this file**, modifier ce fichier).
2. Fais ta modification, puis **Commit changes** (enregistrer).
3. Choisis **Create a new branch and start a pull request** (créer une branche et proposer la modification), puis **Propose changes** et **Create pull request**.
4. Attends les essais, quelques minutes. Tout est vert : **Merge pull request** (accepter), puis **Confirm merge**.

Un essai est rouge : clique dessus, copie les lignes « KO » et donne-les à Claude.

## Une plus grosse modification, sur ton ordinateur

Une seule fois :

1. Installe [Node.js](https://nodejs.org), version 22 ou plus, et [GitHub Desktop](https://desktop.github.com).
2. Dans GitHub Desktop : **Clone a repository** (copier un dépôt), choisis `bonne-question`.
3. Dans le dossier du projet, ouvre un terminal et lance `npm install`.

À chaque fois :

1. Dans GitHub Desktop : **Fetch origin** puis **Pull origin** (prendre la dernière version), puis **New branch** (nouvelle branche), avec un nom clair comme `quiz-questions`.
2. `npm run jouer` ouvre une version d'essai sur http://localhost:8080 : joueurs inventés, robots, rien n'est enregistré.
3. Modifie, recharge la page, joue vraiment.
4. Dans GitHub Desktop : écris ce que tu as changé, **Commit** (enregistrer), **Push origin** (envoyer), puis **Create pull request**. La suite est la même que plus haut.

Pour lancer les essais chez toi (facultatif, GitHub le fait aussi) : `npx playwright install chromium` une fois, puis `npm run essai`.

## Se faire aider par Claude gratuit

Claude gratuit ne modifie pas les fichiers à ta place : il écrit le code, et tu le recopies.

- **Avec GitHub** : dans une conversation, le « + » puis **Add from GitHub** (ajouter depuis GitHub), et choisis ce dépôt.
- **Avec un fichier** : `npm run pour-claude` crée `pour-claude.txt`, avec les règles du projet et un exemple de jeu. Joins-le à la conversation. Pour ajouter des fichiers : `npm run pour-claude public/js/app.js`.

Pour commencer :

> Lis d'abord CLAUDE.md et README.md. Je veux [ce que tu veux changer]. Donne-moi chaque fichier à modifier en entier, avec son chemin, et dis-moi comment vérifier que ça marche.

Une conversation par modification : il reste plus précis, et tu atteins moins vite la limite gratuite.

## Créer un mini-jeu

La marche à suivre est dans [README.md](README.md#ajouter-un-mini-jeu). En bref, pour un jeu `patate` :

| Fichier | Rôle |
| --- | --- |
| `public/js/catalogue.js` | Son nom, ses règles, son nombre de joueurs |
| `public/js/dessins.js` | L'image de sa borne |
| `serveur/jeux/patate.js`, ajouté dans `serveur/jeux/index.js` | Les règles, décidées par le serveur |
| `public/js/jeux/patate.js` et `patate.css` | Ce que le joueur voit |
| `public/js/jeux/patate.essai.js` | Des robots, pour y jouer seul avec `npm run jouer` |

Le jeu doit rester fluide : la liste à suivre est dans [README.md](README.md#fluidité).

Mets d'abord `ouvert: 'essai'` : le jeu est jouable avec `npm run jouer`, mais personne ne peut le lancer sur le vrai site. Quand il est prêt, passe à `ouvert: true`.

Un jeu solo tout fait, dans une seule page, est plus simple : ajoute-le dans `outils/jeux.mjs` s'il vient de NEON GAMES, sinon dans `public/jeux/<nom>/index.html`, avec une image `public/jeux/images/<nom>.webp` et une entrée dans `SOLO`.

## Revenir en arrière

Le site a un problème depuis une modification ? Ouvre-la dans l'onglet **Pull requests**, puis **Closed** (fermées), et clique sur **Revert** (annuler) en bas de la page. GitHub prépare la modification inverse : accepte-la, et l'ancienne version revient après les essais.

Pour remettre le site en ligne sans rien changer, par exemple après une panne : onglet **Actions**, **Essais et mise en ligne**, puis **Run workflow** (lancer).

## À ne jamais faire

- Écrire une clé, un mot de passe ou des données de joueurs dans un fichier : **tout le monde peut lire ce dépôt**, y compris ses anciennes versions.
- Reprendre des dessins, des noms ou des personnages d'un autre jeu.
- Modifier ou supprimer une table qui existe déjà dans `serveur/schema.sql` : demander d'abord à l'administrateur. Ajouter une nouvelle table ne pose pas de problème.
- Accepter une modification proposée par un inconnu sans l'avoir lue : une fois acceptée, elle est en ligne.
