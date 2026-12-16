# Chantier — gros albums « Jeux vidéo » (14/12, Hugo + Claude)

Demande de Hugo : peu d'albums, gros, chacun assez fourni pour porter un **titre unique** (1er joueur à 100 %, comme Pokémon). Repère : 100 cartes, 80 si c'est cohérent. Hors sujet : Pokémon, Valorant, LoL, CS ; étoiles Warcraft figées.
**Rangement accepté par Hugo et posé sur `v2` le 14/12, pas chez les joueurs** (il fait d'abord les images). Liste lisible : `donnees/coherence/ALBUMS-JEUX-VIDEO-14-12.xlsx`. Titres : EN-COURS, « Nouveaux succès d'albums ».

## Chiffres
- 182 albums → 40 (+ « Pokémon (jeux) », 21 cartes, pas touché). Le plus petit : Honkai: Star Rail, 78. Aucune carte supprimée, aucun id ni étoile changé.
- Ces tailles comptent les 842 cartes à créer : un album incomplet en cartes ne doit pas recevoir son titre tout de suite.

## Cartes à créer (lanceur › Admin › 🆕 À créer)
- 922 cartes : 842 Jeux vidéo + 80 Pop Culture (validées le 30/11). 389 ont une image trouvée, à vérifier ; 533 à trouver.
- Liste : `donnees/futures-cartes-a-chercher/cartes.json`, refaite par `scripts/futures/recolte.py` (relançable, ne reprend pas une image refusée ; lit `.claude-tmp/all.json` = liste des ids du catalogue). Sources : l'Excel du 30/11, `gros-manques.py` (GTA dont GTA VI, Star Rail, Zenless, Wuthering Waves, Marvel Rivals), `idees.json`.
- Décisions de Hugo : `decisions.json` (étoiles, validée, écartée). **Images gardées seulement sur le PC de Hugo** (`images/`, non versionné).
- Noms et étoiles des idées : proposés par Claude, pas tous vérifiés sur les wikis.
- Sites qui refusent le robot (Minecraft, Monster Hunter, Stardew, Diablo, Borderlands…) : images à la main.

## Mise en catalogue (15/12)
- 857 cartes (781 jv, 76 pop) ajoutées en fin de feuille « Cartes » de `donnees/base/Etoiles-8.xlsx` (sauvegarde : `sauvegardes/Etoiles-8-avant-cartes-a-creer-15-12.xlsx`), étoile = `decisions.s` sinon `cartes.s`.
- 61 licences nouvelles dans `NEW_SUBS` de `scripts/make-etoiles.py` (59 jv dont Honkai: Star Rail, Zenless, Wuthering, Marvel Rivals ; + Boule & Bill, Kid Paddle).
- Images : `public/art/jv/<id sans jv->.jpg`, `public/art/pop/<id sans pop->.jpg` (≤ 1536×2144), déclarées dans `scripts/data/etoiles-images.json` ; miniatures par `make-thumbs.mjs`. Envoyées sur R2 par `mettre-en-ligne-v2.cmd`.
- Noms anglais : `scripts/data/en/manuel-cartes-14.json`. **Piège** : `make-catalogue-en.py build` sur ce PC efface des traductions anciennes (Summoners War, Ghibli, monde, sport) : seules les clés nouvelles ont été gardées, le reste remis comme avant.
- 35 titres uniques ouverts (`uniqueTitles.ts` + `ut.<id>`). Badges d'albums pour ces titres : à créer.

## Technique (fait)
- Source du rangement : `src/core/sets/albumsJeux.ts`, tenu à la main (album → licences + cartes isolées). La base Etoiles ne change pas : elle range chaque carte dans sa LICENCE, `applyAlbums` (`themesCore.ts`) la verse dans l'album. Une carte créée dans une licence listée rejoint l'album seule ; les licences à venir (Marvel Rivals, Zenless…) y sont déjà. Honkai: Star Rail = album à elle seule, il suffit de créer la licence (`NEW_SUBS`, `make-etoiles.py`).
- La carte porte `licence` (« jv-kirby ») et `subthemeId` (« jv-album-nintendo »). `licenceOf(e)` = nom imprimé en grand, musique, indices 6★, réparateur ; album en bas (raccourci au-delà de 34 lettres). Images peintes : `bebou-cartes-v19`.
- Un album regroupé a un nouvel id (prime rejouable) ; mario et dofus gardent le leur (titre unique).
- Rien ne se reverrouille : un ancien petit album fini compte toujours dans « albums complétés » (`LICENCES` ajouté dans `statsFrom` et `rankInc.ts`) : pas de migration.
- Envies, « je cherche » et événements posés sur un ancien petit album marchent toujours (`subthemeById` le connaît encore).
- Tests : `convex/albumsJeux.test.ts`.

## Pièges
- `publier-patch.cmd` enverrait ce classement en prod : correctifs depuis `master` d'ici là.
- Couverture d'album choisie par un joueur sur un ancien petit album : perdue, à rechoisir.
