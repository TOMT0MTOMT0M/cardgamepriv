# Chantier — les gros oublis du catalogue (Hugo + Claude, ouvert le 30/11)

À lire en premier dans une nouvelle session, avec `coherence-themes.md` (section C : listes de noms absents).

## Ce qui a été fait le 30/11
1. **Audit** des 4 thèmes (41 356 cartes lues par nom) : `coherence-themes.md`. Presque aucune carte dans le mauvais thème ; mauvais albums + gros oublis.
2. **v2.1.49** (en ligne) : 528 cartes dans le bon album, 79 doublons fusionnés, 13 « pas sportifs » retirés, remboursés au prix de la Forge (`REFUND_30_11`). Nidoran et Desert Eagle gardés. Détail : `v2.1.49.md`.
3. **v2.1.50** (en ligne, `650616f`) : lot 1 Musique, 264 artistes notés par Hugo, 94 × 6★ avec extrait. Détail et images à refaire : `v2.1.50.md`.
4. Pourquoi ces cartes manquaient : jamais importées (pas une purge). « GIMS déjà vu » = son nom imprimé sous le titre de 4 chansons.

## Méthode (validée par Hugo) pour un lot
1. **Excel pré-noté** par Claude dans `donnees/oublis/lot-N-….xlsx` : Étoiles (liste 6 à 1, X = pas de carte), Carte, Album, Genre, Remarque, onglet Compteur. Seulement les vrais gros noms (Hugo ne veut que la « priorité 1 »). **C'est Hugo qui décide des étoiles** : il corrige, le plus souvent dans Téléchargements.
2. Chaque nom est comparé à TOUT le catalogue (accents, « The », espaces, surnoms, autres thèmes) et aux purges avant d'être proposé.
3. Patch du thème (`donnees/patchs/Patch-<thème>-ajouts-….xlsx`) + `make-<thème>.py gen` + lignes dans `donnees/base/Etoiles-8.xlsx` (sinon `make-etoiles.py` purge la carte) + `make-etoiles.py`.
4. Images : photo officielle (pour la musique : Deezer 1000×1000), sinon Wikimedia ; recadrage 768:1072 sur les visages (YuNet) ; **planche relue à l'œil** ; envoyée à Hugo. `public/art` n'est pas suivi par git : copier aussi dans le dossier racine. R2 : fait par le lanceur.
5. Extraits des 6★ Musique : `previews-curated.json` → `harvest-curated-previews.py` → `make-music-previews.py`.
6. Vérifs : comparer l'avant / après (`7-compare.py` : 0 carte perdue, 0 nom, étoile, image ou **numéro** changé), typecheck, `tsc -p convex`, test:server (empreinte `coutBoosters` à mettre à jour `-u`), check:i18n. Note FR + EN. Cherry-pick sur `v2` + `merge -s ours`. Puis demander avant de publier.

Scripts du lot 1, à adapter (noms, chemins ; 1er argument = dossier de travail temporaire) : `scripts/oublis/` (0 cherche les absents, 1 Excel, 2 pré-notes, 3 images, 4 recadrage, 5 installe, 6 base, 7 compare, `dump-tsv.mts` = catalogue en `all.tsv`). Modèle de visages : `yunet.onnx` (opencv_zoo, `face_detection_yunet_2023mar.onnx`).

## Pièges
- **Numéros** : Pop et Sport sont numérotés sur tout le thème. Les ajouts de la couche Etoiles viennent après : prendre des N° au-dessus du plus grand existant (Pop : à partir de **21020**, `LATER` dans `make-pop.py`). Pour Sport, même réserve à mettre dans `make-sport.py` (`themesCore.ts` sait déjà sauter les numéros pris). Toujours vérifier `num 0` dans la comparaison.
- `make-sport.py` : garder « sport-paralympiques » (voir `v2.1.47.md`). Curation à ne pas défaire : Bruel, Ménès, Depardieu, Norman. Merveilles : ne pas toucher.
- Wikimedia refuse les rafales (429) : 2 s entre deux images, vignettes 960 ou 1280 px, retirer « ?utm_… » des adresses. User-Agent générique. Fandom refuse les robots.
- Homonymes : filtrer par description (musicien, footballeur…) et regarder la planche.
- Outil Bash : un script contenant beaucoup d'apostrophes se casse en heredoc → le créer avec Write.
- Ne jamais faire `taskkill` sur tous les Python : arrêter seulement sa tâche.

## Compte rendu du 30/11 (Hugo + Claude)
**Fait** : les 7 lots publiés (v2.1.50 → v2.1.59, 1 100 cartes) + 84 futures cartes (v2.1.62, `1d48d12`, incluse dans v2). Détail par patch : `v2.1.51.md` … `v2.1.62.md`.
**Vérifié** (version en ligne v2.1.62, 42 438 cartes hors Bébous) : base Etoiles = jeu (0 album / thème différent), 0 numéro en double ; depuis la v2.1.49 : 0 ancienne carte perdue, déplacée ou renumérotée. Rangement non relu carte par carte. Présents deux fois : Sting (deux personnes), Yannick Noah (Tennis + Musique FR, à trancher). Déjà là avant : album vide `jv-fromsoftware-persos`, libellés Pistolets / Mitraillettes / Snipers en double.
**Images (contrôle automatique, fichiers du PC de Hugo ; images du réparateur non prises en compte)** : 115 cartes sans image (6★ 6, 5★ 6, 4★ 25, 3★ 37, 2★ 38, 1★ 3 ; Pop 92, Monde 19, Sport 4) ; 225 × 6★ pas full art (détourées / logos 85, horizontales ou carrées 78, fond blanc 56, sans image 6) ; hors compte : 190 cas normaux, 14 Merveilles, 47 CS ; 553 × 6★ de moins de 600 px. Liste : `donnees/suivi/verif-images-30-11.xlsx` (scripts `scripts/oublis/verif-images-*.py`).
**À vérifier (Hugo, en jeu)** : rendu des nouvelles cartes (jamais vérifié à l’écran).

## Reste à faire
- [x] (v2.1.64) Dossier « 15 images » : 106 cartes (`v2.1.64.md`). Reste : 67 sans image, 220 × 6★ à refaire (`verif-images-30-11-apres.xlsx`).
- [x] (v2.1.51, en ligne) **Lot 2 — Foot, 95 cartes** + 8 renotées (`v2.1.51.md`).
- [x] (v2.1.52, en ligne) **Lot 3, 35 héros avec image** (`v2.1.52.md`). Restent : 10 images à remplacer par Hugo, 50 héros sans image (`donnees/oublis/lot-3-images-manquantes.txt`).
- [x] (v2.1.53, en ligne) **Lot 4, 206 cartes Sport** (`v2.1.53.md`) ; restent 4 images manquantes.
- Liste de départ du lot 4 (fait) — **Reste du Sport (≈ 200)** : tennis (Alcaraz, Sinner, Medvedev, Zverev, Swiatek, Sabalenka, Gauff, Borg, Becker, Edberg…), F1 / moto (Leclerc, Norris, Russell, Piastri, Gasly, Ocon, G. Villeneuve, Hunt, Piquet, J. Martín, Rovanperä), basket, rugby, NFL (+ les 32 franchises) / NHL / MLB, MMA / judo, olympique (Léon Marchand, Duplantis existe en 2★, Vingegaard, Ma Long, Scheffler…). Liste complète : `coherence-themes.md`, C. Ajouter échecs, tennis de table, rallye (déjà demandés).
- [x] (v2.1.55, en ligne) **Lot 5, 155 cartes** (`v2.1.55.md`) ; restent 12 images, et Antoine Daniel à trancher avec Tom.
- [ ] **Héros restés hors du lot 3**, albums retrouvés dans `coherence-themes.md` : Stella et Marcus (Pat'Patrouille), Tao, Sophie et Fino (Gadget), Belle et Rebelle (Supers Nanas), Marie (Aristochats).
- [ ] **Lot 5 — Acteurs, réalisateurs, humoristes, YouTube (150 à 200)** : Tom Cruise, Scarlett Johansson, Robert Downey Jr., Spielberg, Nolan, Gad Elmaleh, Foresti… ; YouTube : Antoine Daniel, Le Rire Jaune, Rémi Gaillard, Byilhann, Anyme, Terracid, Ultia, AmineMaTue, Sidemen, T-Series…
- [x] (v3.0.5, en ligne) **Chantier à part (décidé par Hugo le 30/11) : gros scraping des jeux télé et émissions télé** → Koh-Lanta, Fort Boyard, Star Academy sortent du lot 6 (30/11, Hugo : les séries de fiction télé — Nos chers voisins, Soda, Ici tout commence, Demain nous appartient — et Casimir aussi). **Récolte faite le 30/11** : `scripts/tele/scrap-tele.py`, mode d'emploi `donnees/tele/LISEZ-MOI.md` ; notes de Hugo reçues (`tele-notes-hugo.xlsx`), 181 cartes 1-3★ sans image sûre supprimées, 43 déjà en jeu (pas touchées), demandes du sondage `tele-2026-12` ajoutées ; images choisies (Hugo + Claude), 717 cartes recadrées plein cadre, 19 en attente ; prochaine étape : planches à valider, albums, création (`donnees/tele/LISEZ-MOI.md`).
- [x] (v2.1.59, en ligne) **Lot 6, 168 cartes, 23 albums** (`v2.1.59.md`). **Les 7 lots sont en ligne.** Restent : images manquantes (Hugo, à la fin) ; 107 cartes mises de côté dans `donnees/futures-cartes-a-chercher/` (« importe les futures cartes » ; détail `oublis-reportes.json`) ; scraping jeux / émissions télé + séries de fiction + Casimir ; héros sans note (Stella, Marcus, Tao, Sophie, Fino, Belle et Rebelle, Marie) ; Antoine Daniel (accord de Tom).
- [x] (v2.1.56, en ligne) **Lot 7, 177 cartes Monde** (`v2.1.56.md`) ; images à ajouter par Hugo à la fin.
- [ ] **Lot 7 — Monde** : chefs (Cédric Grolet, Pierre Hermé, Michalak, Paul Pairet…), parcs, villes françaises (Lille, Nantes, Rennes, Grenoble, Reims), boissons, Big Mac, fruits et légumes, album Transports (Concorde, TGV, Titanic, Rafale), villages d'Ardèche.
- [x] (30/11, tri avec Hugo : abandonné) **Musique, priorité 2** : 615 noms écartés par Hugo, retrouvables avec `scripts/oublis/1-excel.py`.
- [ ] **Cohérence restante** (`coherence-themes.md`) : intrus sans album (James Joyce, Andy Warhol, Compton, Sony Records, Slumdog Millionaire…), noms en « ? » (Extrême?, Crac?…), étoiles absurdes (Duplantis, Verstappen 2★, Pogačar 1★, Madrid 1★ ; joueurs inconnus en 4-5★), règles cétacés / francophones non français / Ford Europe ; non relus : deux tiers des Singles, Gaming carte par carte, images.
- [ ] **Images du lot 1 à refaire** : `v2.1.50.md`.
