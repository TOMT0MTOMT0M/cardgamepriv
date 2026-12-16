# Battle : Pack Battle + Battle Royale fusionnés (refonte V3)

Chantier : racine / `v2`. Qui : Hugo + Claude. Ouvert le 16/12/2026. État : **terminé côté code (16/12)** : lots 1 à 5. Reste seulement le retrait du code serveur des anciens jeux, deux patchs après la sortie de la V3.

## Pourquoi
Pack Battle et Battle Royale ne sont plus joués : il faut être connectés en même temps, la mise en boosters de la
réserve fait peur, le pot annexe à ±5 % est compliqué, tout se joue en une seule ouverture, et l'écran est fouillis.

## Règles décidées (Hugo, 16/12)
- **Un seul jeu « Battle »** dans l'espace Jeux, à la place des deux lanceurs.
- **Mise en pièces**, plus en boosters de la réserve. Prix = somme des boosters choisis au prix de la boutique
  (`SHOP_PACK_PRICE`, 300 ; booster d'événement : `EVENT_PACK_PRICE`).
- **Les pièces sont bloquées** dès qu'on crée ou qu'on rejoint : plus de retrait possible.
- **Mêmes boosters pour tout le monde** : le créateur choisit une suite (ex. Pop, Sport, Pop, Premium), chacun ouvre
  exactement la même, manche par manche.
- **Gagne le plus haut total d'étoiles** (mode Classique seulement). Le gagnant (ou l'équipe gagnante) prend
  toutes les cartes de tout le monde. Le perdant ne récupère rien.
- **Formats** : 1v1, 2v2, 3v3, 4v4 ; chacun pour soi de 3 à 8 joueurs (1v1v1 … 8 joueurs).
- **Pas de bots.**
- **Délai d'attente choisi par le créateur** : quand il est écoulé, la battle part avec les joueurs présents
  (ex. 8 places, 5 joueurs après 12 h → elle part à 5). Pleine avant → elle part tout de suite.
- **Pas besoin d'être connecté** : au départ, le serveur tire tout ; chacun voit sa battle se jouer en rediffusion à
  sa prochaine connexion (résultat caché jusque-là, notification « Ta battle est prête »).
- **Très visuel** : bandes de défilement par joueur, manches, total qui monte (voir « Visuel »).
- **Gros tirages** : les grosses cartes gagnées en battle y passent avec une marque « gagnée en battle ».

## Validé ensuite (Hugo, 16/12, propositions de Claude)
- Égalité en tête : cartes partagées au hasard entre les ex æquo (comme la Royale aujourd'hui).
- Équipes : chaque membre de l'équipe gagnante reçoit une part égale en étoiles (répartition alternée par valeur).
  **6★ (Hugo)** : le membre qui a fait le plus d'étoiles dans l'équipe gagnante choisit d'abord la ou les 6★ qu'il veut
  s'il y en a plusieurs ; s'il n'y en a qu'une, elle est à lui. Le reste est partagé à parts égales.
- Délai au choix : 1 h, 3 h, 6 h, 12 h, 24 h. Moins de 2 joueurs (créateur seul ou formats en équipe incomplets) à
  l'échéance : battle annulée, pièces rendues.
- Suite de 1 à 10 boosters.
- Booster d'événement (3 000 pièces) : seulement pendant l'événement, comme dans la boutique (Hugo, 16/12).
- Les boosters d'une battle ne comptent pas pour le pity ni pour les missions « ouvrir des boosters » ; une mission ou
  un succès « gagner des battles » à la place.
- Battle privée (sur invitation d'amis) ou publique (dans le lobby).
- « Revanche » : recrée la même battle avec les mêmes joueurs invités.
- Classement des battles (victoires, plus gros gain) dans l'onglet Classement.
- Anciennes parties : plus de création de Pack Battle / Royale ; celles en attente sont annulées et remboursées en
  boosters par une migration idempotente. Tables gardées (schéma V1 compatible).

## Visuel (à maquetter avant tout code)
- Une colonne par joueur (téléphone : 2 colonnes visibles, les autres en glissant ; tableau d'équipes en haut).
- À chaque manche : chaque colonne fait défiler un ruban de cartes qui ralentit et s'arrête sur la carte tirée
  (style ouverture de caisse), en 2D : fluide même en mode léger.
- Total d'étoiles qui monte en gros sous chaque joueur ; meneur mis en avant ; dernière manche ralentie.
- Fin : les cartes de tous glissent vers le gagnant, écran de victoire.
- Lobby : cartes de battle avec la suite de boosters en icônes, prix, places (5/8), temps restant, « Rejoindre ».

## Reste
- [x] Valider les propositions ci-dessus (Hugo, 16/12 : toutes oui).
- [x] Maquette visuelle validée par Hugo (16/12) : https://claude.ai/artifact/TGgQLEFoac9oytfVazDH8Y (16/12 : lobby, créer, battle en cours téléphone, victoire, ordinateur 4v4).
- [x] Lot 1 — règles et serveur (16/12) :
  - `src/core/battle.ts` : formats, prix, places, départ, partage (6★ au meilleur de l'équipe, reste à parts égales ;
    équipes incomplètes à l'échéance : MOYENNE par joueur).
  - Tables `battles` et `battleEntries` ; `activityFeed.via` (marque « BATTLE »). Tout en `v.optional` ou nouveau.
  - `convex/battles.ts` = lectures seulement (`lobby`, `get`, `markSeen`), sans le catalogue (garde-fou
    `catalogImports.test.ts`). Écritures dans `convex/games.ts` : `battleCreate`, `battleJoin`, `battleExpire`
    (programmé à l'échéance), `resolveBattle` (programmé au départ : tirage, partage, fil, notification).
  - Pièces d'ouverture créditées à celui qui ouvre (comme à la boutique) ; ni pity, ni « boosters ouverts », ni mission
    booster ; victoire comptée (`gamesWon`, défi de la semaine « gagner des batailles »).
  - Tests : `convex/battles.test.ts` (8).
  - Choix laissé pour plus tard : quand l'équipe gagnante a plusieurs 6★, le meilleur les prend TOUTES d'office (pas
    encore d'écran de choix).
- [x] Lot 2 — interface (16/12) : `src/game/views/battle.ts` + `src/game/battle.css`, route `#/jeux/battle`
  (`/new`, `/<id>`). Lobby (bannière « Ta battle est prête », onglets Ouvertes / Mes battles / Terminées), créer,
  salle d'attente, rediffusion manche par manche (ruban par joueur, meilleure carte du booster sous le trait, scores,
  « en tête », « Passer au résultat »), victoire (cartes gagnées, classement, « Nouvelle battle », « Revoir »).
  Ordinateur : colonnes, rubans verticaux en équipe, VS. Démo : les robots prennent les places.
  Accueil et onglets Jeux : la tuile Battle remplace Pack Battle et Battle Royale (anciennes adresses encore ouvrables).
- [x] Lot 3 (16/12) — marque « BATTLE » dans Gros tirages : `via` gardé dans le résumé `bigPullsDigest` (champ
  optionnel) → `BigPull.via` → étiquette `.bp-via` (usinage.css) ; en démo aussi. Notification « Ta battle est prête »
  (lien `#/jeux/battle/<id>`) et pastille Jeux (`gamesNoticeAt`) posées au départ par `resolveBattle` (lot 1) ; tuile
  Battle de l'accueil : « n rediffusions à voir ». En démo, une battle n'avance plus le pity ni les boosters ouverts.
- [x] Lot 4 (16/12) — anciens jeux retirés de l'interface : `#/jeux/duel` et `#/jeux/royale` → `#/jeux/battle` ;
  « Défier » un ami (`challengeHref`) → `#/jeux/battle/new/amis` (1v1, amis seulement) ; leurs parties restent
  consultables dans Mes parties. Migration `closeOldGames` (ouverts → `cancelled`, rien à rendre) dans les deux
  lanceurs `mettre-en-ligne-*`. Classement : table `battleStats` (parties, victoires, plus gros gain en étoiles)
  posée au départ, `battles.ranking` lu une fois (onglet Classement du lobby). Succès `wins-*` et défi de la semaine :
  « Gagne une Battle » (ils comptaient déjà `gamesWon`). Tests : 11 dans `convex/battles.test.ts`.
  Code serveur des anciens jeux (createDuel, createRoyale…) GARDÉ pour les vieux onglets : à retirer deux patchs
  après la sortie de la V3 (avec leurs tests de `convex/games.test.ts`).
- [x] Lot 5 (16/12) — choix des 6★ (règle de Hugo) : équipe gagnante avec PLUSIEURS 6★ → mises de côté
  (`result.pick`, `battleResult`) ; le meilleur garde celles qu'il veut (`games.battlePick`), les autres vont au
  coéquipier le moins servi (`battlePickShare`) ; sans choix sous 24 h (`battlePickExpire`) il les garde toutes.
  Une seule 6★ : il l'a d'office (ascendant). Gros tirages et « plus gros gain » posés à l'attribution. Écran : choix
  dans la victoire (cartes cochées = gardées) ; les coéquipiers voient « X choisit ses 6★ ». « Revanche » :
  création pré-remplie (format, boosters, délai, visibilité). Tests : 14 dans `convex/battles.test.ts`.

## Compte rendu (16/12, fin de session)
**Fait** (`v2`, dernier commit `1a6a9bc`) : lots 1 à 5 ci-dessus + annonce « ⚔️ Nouveau : la Battle… » en tête de
décembre (FR + EN), `ANNOUNCE_ID = 'battle-2026-12'` (page des nouveautés ouverte une fois chez chacun). Mode léger
sous la refonte, inchangé. Lien V3 à jour (avec la migration : 1 duel + 1 royale annulés sur le staging).

**Écarts avec les règles ci-dessus** (choix de Claude, à confirmer si besoin) : « Revanche » pré-remplit la création
(mêmes réglages) au lieu d'inviter les mêmes joueurs (pas d'invitations dans le jeu) ; classement dans le lobby de la
Battle, pas dans l'onglet Classement ; choix des 6★ limité à 24 h (sinon le meilleur garde tout) ; équipes de tailles
différentes à l'échéance : moyenne d'étoiles par joueur ; aucune pièce à rendre aux anciennes parties (rien n'était
débité avant leur départ) ; « Défier » un ami = battle 1v1 amis seulement, sans notification à l'ami.

**Vérifié** : typecheck 0, `check:i18n` 0, `test:server` 487 réussis / 1 ignoré (14 tests Battle), garde-fou
`catalogImports` ≤ 33. Démo (Playwright, 412 px et 1280 px) : chacun pour soi à 4, 2v2 ordinateur, rubans,
victoire, Gros tirages « BATTLE », redirections, classement, choix des 6★, Revanche, annonce ; aucune erreur.

**À vérifier par Tom / Hugo** : sur le lien V3 (`?demo` : robots ; sans : staging à deux comptes) le rendu des
rubans au téléphone et sur ordinateur, la lisibilité du lobby, le texte de l'annonce.

**Reste**
- [x] Publié chez les joueurs le **16/12 vers 16 h 42** (avancé, oui de Hugo) : v3.0.32, master `e89da6f`, tag
  `v3.0.32`, `deployer-prod.log` « OK », MP « envoyé » ; `closeOldGames` : 1 duel fermé, 0 royale ; sauvegarde
  `avant-patch-v3.0.32-2026-12-16-1637.zip`. Annonce datée « 16 déc. » (`a3d6096`).
- [ ] Vérifier en jeu (Tom / Hugo) : annonce ouverte une fois, lobby Battle + créer une partie, Mode léger dans
  Profil › Paramètres › Affichage.
- Piège : `publier-patch.cmd` piloté par Claude perd « PUBLIER » envoyé d'avance (annulé sans dégât) → n'envoyer
  « PUBLIER » qu'une fois « Tape PUBLIER » affiché dans la sortie.
- [ ] Deux patchs après : retirer le code serveur de Pack Battle / Battle Royale et leurs tests (`games.test.ts`).

## v3.0.33 — on voit les cartes (16/12 soir, retour de Hugo « comme Hellcase »)

**Fait** (`patch-v3.0.33`, master `8a14f30`, reporté sur `v2` `ff83070` + `38fb6bf`, `merge -s ours` `003da89`) :
rubans de la rediffusion = vraies tuiles du jeu (`cardTile`, design compris) tirées dans la manche par tous les
joueurs, arrêt sur la meilleure du booster (agrandie ×1,08, liseré blanc, les autres s'effacent) ; sous chaque joueur
le booster de la manche carte par carte, le dernier en tête ; PC : arène 1 480 px, cartes 112 px (96 px en ruban
vertical d'équipe), noms et scores plus gros. Note de patch FR + EN.

**Vérifié** : typecheck 0, `check:i18n` 0. En ligne le 16/12 vers 18 h 10 (oui de Hugo : « balance sur le live »),
`deployer-prod.log` OK, MP « envoyé » Tom + Hugo. **Rendu jamais vu** (pas de navigateur dans la session).

**À vérifier par Tom / Hugo** : fluidité des rubans au téléphone à 8 joueurs (jusqu'à 21 tuiles par joueur et par
manche) ; taille sur PC ; arrêt centré du ruban vertical en équipe.

- Piège : `cmd.exe //c "METTRE-EN-LIGNE-v3.0.33.cmd"` lancé depuis Bash en arrière-plan → « n'est pas reconnu » ;
  passer le chemin Windows complet. Le journal `mise-en-ligne-v3.0.33.log` s'arrête à « [deploiement prod] » malgré
  la sortie 0 (lire `deployer-prod.log`).
