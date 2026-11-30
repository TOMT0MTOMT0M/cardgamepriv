# Futures cartes à chercher — Jeux vidéo

236 cartes validées (noms, étoiles, doublons vérifiés le 30/11/2026) qui attendent une image. Les 309 autres sont dans la v2.1.48.

- `futures-cartes-jeux-video.xlsx` : la liste, des plus rares aux plus communes.
- `OUTIL-IMAGES.html` : à ouvrir dans Chrome ou Edge ; choisir le dossier `images/`, copier l'image depuis le wiki, Ctrl+V. Elle est enregistrée avec le bon nom.
- `images/` : y mettre les images, nommées par l'ID de fichier (jpg, png ou webp). Jamais commitées (voir `.gitignore`).

Quand des images sont là : demander à Claude « importe les futures cartes ». Fiche technique : `docs/chantiers/licences.md`.
Ne pas utiliser les URL d'images inventées par une IA ; Fandom refuse les robots (à la main seulement).

## Ajout du 30/11 — cartes mises de côté des lots d'oublis (Pop Culture)

107 cartes notées par Hugo, pas encore créées, ajoutées à la même liste Excel et au même outil : 50 héros du lot 3, 57 cartes des albums du lot 6 entièrement sans image (Winx, Gumball, Very Bad Trip, Mary Poppins, Boule & Bill, Kid Paddle, Yakari, et le reste de L'Étrange Noël de M. Jack et de KPop Demon Hunters).
Détail pour l'import (album, lot, album déjà créé ou non) : `oublis-reportes.json`. Les images des cartes DÉJÀ en jeu mais sans photo ne vont PAS ici (elles créeraient des doublons).

- 30/11 (v2.1.62) : 84 cartes importées et retirées de la liste ; il en reste 259. Leurs images sont dans `images/importees/`.
