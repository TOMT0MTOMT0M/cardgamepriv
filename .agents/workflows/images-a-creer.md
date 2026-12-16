---
description: Cherche les images full art des cartes de jeux vidéo à créer (et remplace celles qui ne le sont pas)
---
Modèle conseillé : Gemini 4 Hydrogen (niveau High). Travail long : avance par lots de 25 cartes, dans l'ordre de la liste,
et continue tout seul d'un lot à l'autre. Si on te relance, lis `resultat.csv` et reprends après la dernière carte faite.

Dossier de travail : `donnees/futures-cartes-a-chercher/a-integrer/images-a-creer/`
- `liste.csv` (à lire, ne pas modifier) : `id;nom;licence;etoiles;travail;probleme;image_actuelle;page_wiki;recherche`
- `images/` : tes images, nommées par l'id exact (`jv-gta-jason-duval.jpg`)
- `resultat.csv` : une ligne par carte traitée. `LISEZMOI.txt` à la fin.

## Le travail, selon la colonne `travail`
- `trouver` : il n'y a pas d'image. Trouve une image full art.
- `ameliorer` : il y en a une (`../../images/…`, voir `image_actuelle`) mais elle n'est pas full art (`probleme`).
  Cherche mieux. Rien de mieux → `GARDER`, on gardera l'actuelle.
- `verifier` : ouvre l'image actuelle. Bon personnage et vraie full art → `GARDER`. Sinon, cherche mieux.

## Ce qu'est une bonne image (« full art »)
1. C'est bien CE personnage, CE lieu ou CET objet, dans CE jeu (`licence`). Pas un homonyme, pas l'acteur, pas un cosplay.
2. Une illustration complète, avec un DÉCOR qui remplit toute l'image, jusqu'aux bords. Pas de personnage détouré sur fond
   blanc, transparent ou uni. N'ajoute jamais un fond toi-même.
3. En hauteur de préférence (l'idéal : 768 × 1072 ou plus, même forme). Une image large convient si une bande
   verticale de cette forme, prise dedans, montre le sujet en entier et fait au moins 800 px de haut.
4. Nette, visage ou sujet bien visible, dans la moitié haute.
5. Pas de logo, texte, filigrane, bordure, interface de jeu ni montage de plusieurs images.
6. Officielle d'abord : artwork de l'éditeur, key art, splash art, fond d'écran officiel, illustration de carte, écran de
   chargement, affiche sans texte. Sinon, une belle capture du jeu sans interface.
   Pas de fan art. Pas d'image générée ou agrandie par une IA. Rien de sexualisé.

## Où chercher
Site officiel du jeu et de l'éditeur (espace presse, fonds d'écran), page Steam / PlayStation / Xbox / Nintendo, wikis
indépendants (wiki.gg et autres), ArtStation de l'artiste qui a travaillé sur le jeu. Essaie le nom anglais ET le nom d'origine.
- Un site qui refuse les robots (Fandom, erreur 403, captcha) : passe à une autre source, ne contourne jamais.
- N'utilise pas une miniature : ouvre la page et prends la pleine taille.

## Règle la plus importante
**N'invente jamais un lien.** La dernière fois, presque tous les liens donnés de mémoire étaient faux. Pour chaque image :
télécharge le fichier, OUVRE-le, regarde-le, vérifie les 6 points, mesure sa taille. Alors seulement, écris la ligne.
Mieux vaut `INTROUVABLE` qu'une image fausse ou moyenne : Hugo fera celles-là à la main. Ne rends jamais la même image pour
deux cartes.

## `resultat.csv` (séparateur `;`, UTF-8)
`id;resultat;url_image;source;largeur;hauteur;centre_x;confiance;remarque`
- `resultat` : `TROUVEE`, `GARDER` ou `INTROUVABLE`
- `url_image` : le fichier exact ; `source` : la page où il se trouve
- `centre_x` : où est le sujet en largeur, en % (0 = tout à gauche, 50 = au milieu, 100 = tout à droite) ; sert à recadrer
- `confiance` : sûr / probable / douteux
Écris la ligne dès que la carte est faite, pas à la fin.

Commence par les 10 premières cartes et montre-les-moi avant de continuer. Ensuite, va jusqu'au bout de la liste.
Termine par `LISEZMOI.txt` : nombre de trouvées / gardées / introuvables, sources utilisées, cas douteux.
