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

## Reste à faire
- [x] (v2.1.51, en ligne) **Lot 2 — Foot, 95 cartes** + 8 renotées (`v2.1.51.md`).
- [ ] **Lot 3 — 35 cartes sur 85 créées (v2.1.52), PAS publiée** : branche `patch-v2.1.52` (`925759b`, locale, PAS encore reportée sur `v2`), lanceur prêt ; attend le oui de Hugo. Cartes ajoutées par la base Etoiles (pas `make-pop` : homonymes), N° Pop 21020 → 21054, noms EN dans `manuel-cartes-9.json` (ajoutés à la main dans `popculture.en.ts` : un `build` complet retire des traductions existantes). 10 images à remplacer à la main par Hugo : Hannibal, Marin, Capitaine Crochet, Clochette, Pluto, Méchante Reine, Robin, Raven, Cyborg, Changelin (`reillustrer.py`). 50 héros attendent une image (`donnees/oublis/lot-3-images-manquantes.txt`, la liste contient aussi les 10 ; notes : `lot-3-heros-notes-hugo.xlsx`). Script : `scripts/oublis/lot3-ajoute.py`.
- [ ] **Lot 3 — Héros absents de leur album (60 à 80)** : Aladdin, Jafar, Scar, Anna, Olaf, l'Âne, Chat Potté, Merry, Pippin, Crochet, Clochette, Gaston, Shifu, Saïd (La Haine), Johnny (Dirty Dancing), Les 3 Frères, sept nains et Reine, Hector (Coco), Vice-Versa, Encanto, John Smith, Marin, Marie ; Tom, Bob le bricoleur, Samurai Jack, Raphael, Shredder, Sharko, Michka, Yumi (Code Lyoko), Sam et Alex (Totally Spies), Belle et Rebelle, Fred, Teen Titans, Télétubbies, Stella et Marcus, Lemmings, Tao, Sophie et Fino, Pluto, Picsou ; animés : Elfen Lied (Lucy, Nana, Yuka), Mari (Evangelion), Pokémon animé (Pierre, Jessie, James), Beyblade d'origine (Tyson, Kai), Hannibal Lecter (série).
- [ ] **Lot 4 — Reste du Sport (≈ 200)** : tennis (Alcaraz, Sinner, Medvedev, Zverev, Swiatek, Sabalenka, Gauff, Borg, Becker, Edberg…), F1 / moto (Leclerc, Norris, Russell, Piastri, Gasly, Ocon, G. Villeneuve, Hunt, Piquet, J. Martín, Rovanperä), basket, rugby, NFL (+ les 32 franchises) / NHL / MLB, MMA / judo, olympique (Léon Marchand, Duplantis existe en 2★, Vingegaard, Ma Long, Scheffler…). Liste complète : `coherence-themes.md`, C. Ajouter échecs, tennis de table, rallye (déjà demandés).
- [ ] **Lot 5 — Acteurs, réalisateurs, humoristes, YouTube (150 à 200)** : Tom Cruise, Scarlett Johansson, Robert Downey Jr., Spielberg, Nolan, Gad Elmaleh, Foresti… ; YouTube : Antoine Daniel, Le Rire Jaune, Rémi Gaillard, Byilhann, Anyme, Terracid, Ultia, AmineMaTue, Sidemen, T-Series…
- [ ] **Lot 6 — Albums absents (à chiffrer)** : le vrai Kingdom, Gundam, Fate, K-On!, Madoka, Initial D, Winx, Minions, Bambi, 101 Dalmatiens, Coraline, Shrek étoffé, Arcane, The Last of Us, Koh-Lanta, Fort Boyard, Gumball, Marsupilami, Hazbin Hotel… ; Yu-Gi-Oh à étoffer.
- [ ] **Lot 7 — Monde** : chefs (Cédric Grolet, Pierre Hermé, Michalak, Paul Pairet…), parcs, villes françaises (Lille, Nantes, Rennes, Grenoble, Reims), boissons, Big Mac, fruits et légumes, album Transports (Concorde, TGV, Titanic, Rafale), villages d'Ardèche.
- [ ] **Musique, priorité 2** : 615 noms écartés par Hugo, retrouvables avec `scripts/oublis/1-excel.py`.
- [ ] **Cohérence restante** (`coherence-themes.md`) : intrus sans album (James Joyce, Andy Warhol, Compton, Sony Records, Slumdog Millionaire…), noms en « ? » (Extrême?, Crac?…), étoiles absurdes (Duplantis, Verstappen 2★, Pogačar 1★, Madrid 1★ ; joueurs inconnus en 4-5★), règles cétacés / francophones non français / Ford Europe ; non relus : deux tiers des Singles, Gaming carte par carte, images.
- [ ] **Images du lot 1 à refaire** : `v2.1.50.md`.
