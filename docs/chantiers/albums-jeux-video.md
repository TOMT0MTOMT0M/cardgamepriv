# Chantier — gros albums « Jeux vidéo » (14/12, Hugo + Claude)

Demande de Hugo : peu d'albums, gros, chacun assez fourni pour porter un **titre unique** (1er joueur à 100 %, comme Pokémon). Repère : 100 cartes, 80 si c'est cohérent. Hors sujet : Pokémon, Valorant, LoL, CS ; étoiles Warcraft figées.
**Le rangement est une proposition : rien de changé dans le jeu.** À valider : `donnees/coherence/ALBUMS-JEUX-VIDEO-14-12.xlsx` (albums + titres, puis toutes les cartes). Même chose pour les scripts : `albums-jeux-video.json`.

## Chiffres
- 182 albums → 40 (+ « Pokémon (jeux) », 21 cartes, pas touché). Le plus petit : Honkai: Star Rail, 78. Aucune carte supprimée, aucun id ni étoile changé.
- Ces tailles comptent les 842 cartes à créer : un album incomplet en cartes ne doit pas recevoir son titre tout de suite.

## Cartes à créer (lanceur › Admin › 🆕 À créer)
- 922 cartes : 842 Jeux vidéo + 80 Pop Culture (validées le 30/11). 389 ont une image trouvée, à vérifier ; 533 à trouver.
- Liste : `donnees/futures-cartes-a-chercher/cartes.json`, refaite par `scripts/futures/recolte.py` (relançable, ne reprend pas une image refusée ; lit `.claude-tmp/all.json` = liste des ids du catalogue). Sources : l'Excel du 30/11, `gros-manques.py` (GTA dont GTA VI, Star Rail, Zenless, Wuthering Waves, Marvel Rivals), `idees.json`.
- Décisions de Hugo : `decisions.json` (étoiles, validée, écartée). **Images gardées seulement sur le PC de Hugo** (`images/`, non versionné).
- Noms et étoiles des idées : proposés par Claude, pas tous vérifiés sur les wikis.
- Sites qui refusent le robot (Minecraft, Monster Hunter, Stardew, Diablo, Borderlands…) : images à la main.

## Technique (après accord)
- Source du rangement : `NEW_SUBS` et `donnees/base/Etoiles-8.xlsx` via `scripts/make-etoiles.py`, jamais `etoiles.ts` à la main. Libellés EN + `i18n.test.ts` (albums vidés).
- Un album regroupé prend un NOUVEL id : sinon un joueur qui a déjà touché la prime de `sub:jv-kirby` ne toucherait jamais celle de l'album agrandi. Gardent leur id (titre unique) : mario, dofus, genshin-impact, palworld, summoners-war.
- Titres : une ligne par album dans `src/core/uniqueTitles.ts` + anglais `ut.<id>`.
- La carte imprime le nom de son album en grand (`cardFamily`) : garder la licence (« The Witcher ») et mettre l'album en petit, recherche comprise ; dessin changé → monter `bebou-cartes-vN`.
- **Piège** : le nombre d'albums complétés est recalculé ; les cosmétiques des paliers `full-*` se reverrouilleraient (`cosmetics.ts`, `unlock` lit les stats). Les garder acquis avant de publier.
- Envies d'album `s:jv-…` (table `wishes`, `users.wishFams`) : migration idempotente vers le nouvel id.
- Les trois protections (cosmétiques, primes, licence en grand) : accord de Hugo le 14/12.

## À décider (Hugo)
- [ ] Les 40 albums et leurs titres.
