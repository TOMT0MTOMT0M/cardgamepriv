# Chantier — licences à étoffer / scraper

## Fait (26/11, Hugo + Claude)
- Liste des licences à étoffer notée dans `EN-COURS.md` (« Reste à faire › Version en ligne »), commits `fdaa9b7` et `9eae34f`. Aucune donnée touchée.

## Fait (29/11, Hugo + Claude) — méthode décidée, rien de codé
1. **Gemini** sort l'Excel (format `donnees/tri-etoiles/`, prompt « nouveau thème » + liste des cartes existantes jointe pour les doublons), **colonne Image URL vide** (URL de Gemini souvent fausses).
2. **Claude** vérifie chaque nom sur le wiki de la licence (API MediaWiki) ; les noms introuvables sont marqués en rouge, Hugo tranche.
3. **Pipeline existant** : images via `make-jeux-video.py` / `make-pop.py` (table licence → wiki, une ligne à ajouter pour une licence neuve) puis `scrap-manquantes.py`, génération `make-*.py gen`, ids figés, curation gardée (`sport-paralympiques` à remettre si Sport est régénéré).
- Ordre conseillé : licences à étoffer d'abord (wiki souvent déjà branché), puis le thème neuf restant (lequel : à préciser par Hugo).

## Vérifié
- Rien à vérifier : docs seulement.

## À vérifier par Tom
- Rien.

## Reste
- [ ] Hugo lance Gemini sur une licence et dépose l'Excel dans `donnees/` → Claude fait les étapes 2 et 3.
- Rangement par thème deviné sans vérifier le catalogue (Digimon et Yu-Gi-Oh en Jeux vidéo, peut-être plutôt en animés) : à confirmer par Hugo.
- Pour chaque licence : ajouter les cartes dans `donnees/`, régénérer via `scripts/make-*.py`, ne jamais changer les ids de `scripts/data/*-ids.json`, garder la curation (retraits Bruel / Ménès / Depardieu, renotations).
- [ ] (29/11, Hugo) Final Fantasy : plus de personnages, et plusieurs épisodes (pas qu'un seul Final Fantasy) — noté dans `EN-COURS.md` (`036dc8a`).
- Dessins animés : proposer un système de familles (peu de cartes par thème, tri à revoir).
- Images : ne pas faire confiance aux URL fournies par Gemini ou un Excel sans les vérifier.

## Fait (30/11, Hugo + Claude) — ajouts Gaming, rien d'importé
- Excel de Gemini relu (572 cartes) : 27 doublons d'autres pôles retirés, étoiles et noms corrigés → `.claude-tmp/gemini-jv/nouvelles-cartes-jeux-video-corrige.xlsx` (545 cartes).
- Récolte sur wikis indépendants : images dans `.claude-tmp/gemini-jv/images/`, journal `recolte2.json` (champ `etat` vide = bonne). Fandom refuse les téléchargements automatiques : ne pas l'utiliser.
- (30/11) Sources ouvertes ajoutées (Brawlify, RoyaleAPI, AniList, API Elden Ring, Wikipédia avec l’UA du projet, accord de Hugo) : état à jour dans `recolte2.json`. Le reste à la main par `OUTIL-IMAGES.html` → `images-hugo/` (nom = id). Puis import par `donnees/patchs/` et `make-jeux-video.py` (v2.1.48, accord attendu).
