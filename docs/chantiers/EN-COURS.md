# En cours — fichier de passation

Lu au début de chaque session (règle de CLAUDE.md), réécrit à la fin par `/cr`. Une page max.
_Mis à jour : 18/12/2026 soir (Hugo : **v3.0.37 EN LIGNE** (contient v3.0.36) : 20 cartes Pop « À créer », musiques tennis / Dragon Quest / Panthère rose / Zero Two, Succès › Chance, courbe des prix, taille du texte, Installer l'app, logo BÉBOU au lancement, pity, albums rangés par étoiles, 49 cartes renotées ; master `31c89da`, tag `v3.0.37`, MP envoyés — `v3.0.37.md` ; avant : 18/12/2026 4 h 45 (Hugo : **v3.0.35 EN LIGNE** : Nouvel An programmé (×2 recharge 31/12 12 h → 01/01 12 h, god pack au 1er booster de 2027, note cachée jusqu'au 31/12 8 h), master `71f827b`, tag `v3.0.35`, MP envoyés — `v3.0.35.md` ; avant : 17/12/2026 21 h 45 (Tom : **v3.0.34 EN LIGNE** : insignes des 108 titres uniques des thèmes refaits (plus de « ? »), master `662b4fe`, tag `v3.0.34`, MP « Hugo : envoyé », reporté sur `v2` — `v3.0.34.md` ; avant : **v3.0.33 EN LIGNE** : Battle avec les vraies cartes dans les rubans et les boosters, arène plus grande sur PC, master `8a14f30`, tag `v3.0.33`, oui de Hugo, MP « envoyé », reporté sur `v2` ; rendu pas vu — `battle.md` ; avant : **v3.0.32 EN LIGNE** : Battle + mode léger + annonce, master `e89da6f`, tag `v3.0.32`, oui de Hugo ; `closeOldGames` : 1 duel fermé, 0 royale ; MP « envoyé » ; sauvegarde `avant-patch-v3.0.32-2026-12-16-1637.zip`. Piège : `publier-patch.cmd` piloté par Claude perd « PUBLIER » envoyé d'avance → l'envoyer seulement quand la sortie affiche « Tape PUBLIER » (boucle `grep` sur la sortie) ; avant : 14 h 40 (**v3.0.31 EN LIGNE**, master `e942c55` : albums voulus, envies invisibles d'avant la refonte — `v3.0.31.md` ; reporté sur `v2` `4f046b7`, la Battle part donc avec) ; avant : 16/12 soir (Hugo : Battle + mode léger prêts sur `v2` `1a6a9bc`, **publication prévue le 17/12 après-midi** ; avant : **v3.0.30 EN LIGNE**, master `d311985`, tag `v3.0.30` : grande refonte des 4 thèmes — `v3.0.30.md` ; avant : v3.0.29 le 14/12, master `d7842b4`)._

## Chantiers ouverts

_Archivé le 30/11 : lignes déjà en ligne ou terminées dans `archive/chantiers-30-11.md`._

| Qui | Dossier / branche | Chantier | État |
|---|---|---|---|
| Hugo + Claude | `patch-v3.0.36` + `patch-v3.0.37` → `v2` | Pity corrigé, choix d'ouverture dans Paramètres, albums triés par étoiles (`albumOrder`), audit des raretés (49 renotées) ; Chance (`users.luck`, `packOpens.ex`, onglet Succès), courbe des prix (`cardPanel.curve`), taille du texte (`uiScale.ts`), Installer l'app (`install.ts`), logo de lancement ; 20 cartes « À créer » importées en plein écran ; musiques | **EN LIGNE le 18/12** (master `31c89da`, tag `v3.0.37`), MP envoyés, liste À créer nettoyée (`e3d7f7f`) ; reste : voir `v3.0.37.md` |
| Hugo + Claude | `patch-v3.0.35` → `v2` | **Nouvel An programmé** (rien à relancer) : recharge ×2 pour tous du 31/12 12 h au 01/01 12 h (`GLOBAL_BOOSTS`, `packRegen.ts`, réserve normale seulement) ; god pack au 1er booster scellé à partir du 01/01 0 h, une fois (`nyGod`, `packs.ts`) ; note cachée jusqu'au 31/12 8 h (`showFrom`, surprise voulue par Hugo) ; tests `convex/nouvelAn.test.ts` | EN LIGNE le 18/12 vers 4 h 40 (master `71f827b`, tag `v3.0.35`), MP envoyés ; reste : le 31 vérifier la note (8 h) et la bulle ×2 (12 h), le 01/01 un god pack |
| Tom + Claude | `patch-v3.0.34` → `v2` | Succès d'albums : un insigne dessiné pour chacun des 108 titres des thèmes refaits (`src/game/titleBadges.ts`), le « ? » reste en repli | EN LIGNE le 17/12 vers 21 h 40 (`7b39cd3`, master `662b4fe`), MP envoyé ; lisibilité au téléphone à voir — `v3.0.34.md` |
| Hugo + Claude | `patch-v3.0.31` → `v2` | Albums voulus : envies posées sur d'anciens albums devenus licences (refonte) invisibles mais comptées dans les 10 → compteur sur les albums montrés, retirées au premier clic | EN LIGNE le 16/12 vers 14 h 39 (master `e942c55`), MP envoyés ; reste : vérifier chez le joueur (♥ 5, 6ᵉ album accepté) — `v3.0.31.md` |
| Hugo + Claude | `patch-v3.0.33` → `v2` | Battle : vraies cartes (design) dans les rubans et sous chaque joueur, carte gagnante mise en avant, arène et cartes plus grandes sur PC | EN LIGNE le 16/12 vers 18 h 10 (master `8a14f30`), MP envoyés ; reste : rendu au téléphone à 8 joueurs et sur PC (jamais vu) — `battle.md` |
| Hugo + Claude | `v2` (V3) | **Battle** : Pack Battle + Battle Royale fusionnés (mise en pièces, 1v1 à 4v4 et chacun pour soi jusqu'à 8, départ à l'échéance sans être connectés, rediffusion, Gros tirages « BATTLE », classement, choix des 6★ en équipe, Revanche) ; migration `closeOldGames` dans les deux lanceurs ; annonce prête ; + mode léger (`b77ca0a`) | **EN LIGNE le 16/12 vers 16 h 42** (v3.0.32, master `e89da6f`), `closeOldGames` passé (1 duel fermé), MP envoyés ; reste : rendu au téléphone, retrait du code des anciens jeux deux patchs après — `battle.md` |
| Hugo + Claude | `v2` → v3.0.30 | Grande refonte : JV (40 gros albums, 857 cartes), Monde (2 163 retirées et remboursées, 242 nouvelles), Sport (57 albums, 71 cartes), Pop (34 gros albums, 240 cartes, 49 licences) ; 108 titres uniques ; musiques des 6★ (959 → 217 muettes) ; 150 cartes 5★ zoomées en plein écran ; Sovereign Tower 5★ ; note « La grande refonte » | **EN LIGNE le 16/12 vers 3 h** (master `d311985`), MP envoyés. Reste : insignes des 108 titres (« ? »), voir `v3.0.30.md` |
| Hugo + Claude | `v2` → v3.0.29 | « 🚀 Mettre en ligne » : images posées à la main chez les joueurs sans patch, cadrage ; propositions du bot écartées par « C'est bon » récupérées | EN LIGNE le 14/12 vers 16 h 30 (master `d7842b4`), MP « envoyé » à Tom et Hugo ; reste : premier vrai clic de Hugo sur 🚀, avis de Tom (change sa règle du 30/11) — `v3.0.29.md` |
| Hugo + Claude | `v2` (lanceur) | Admin : « Design OK » / « À refaire », toutes les 6★ sorties, « 6★ à régler » ; plus de « Valider » | Fait le 14/12 ; garde-fou « Corrigée » en ligne avec v3.0.29 ; reste : 4 images perdues le 30/11 à remettre (Hugo) — `admin-6etoiles.md` |
| Hugo + Claude | `patch-v3.0.28` → `v2` | Gros patch de mi-décembre : refonte des échanges (envies d'abord, 3 étapes au téléphone, échange groupé, expiration à 7 jours), bandeau « Album terminé » en boucle, menu en bas + « À faire » + écrans plus simples au téléphone, « Passer » l'animation d'une carte, tableau d'offres réparé, 48 images, Peon / Kael'thas | EN LIGNE le 14/12 ; reste : avis au téléphone, badge Fondateur, liste triée des images — `v3.0.28.md` |
| Tom + Claude | `patch-v3.0.27` → `v2` | Profil : rendu des 42 cadres refait (`src/game/frameArt.ts`), 13 fonds + 4 shaders, 16 vitrines, bannières (oklch) ; accords gardés autour de la photo ; mêmes ids et déblocages | EN LIGNE le 06/12 vers 18 h 15 (`59223a7`, master `d6fa854`), MP « Hugo : envoyé » ; fluidité au téléphone à voir — `v3.0.27.md` |
| Hugo + Claude | `patch-v3.0.26` → `v2` | 27 cartes 6★ récentes recadrées en plein écran (768:1072) : les 18 de v3.0.25 + 9 de v3.0.18 | EN LIGNE le 06/12 vers 4 h 55 (`8e7d17b`, master `cd9b4d2`), MP envoyés ; cadrage à voir au téléphone — `v3.0.26.md` |
| Hugo + Claude | `patch-v3.0.25` → `v2` | Noms japonais à l'européenne (1 110, `make-romaji.py` à relancer après `make-pop.py gen`), 25 images posées dans l'admin, 95 musiques de 6★ (thèmes de persos animés / JV, 6★ muettes) | EN LIGNE le 06/12 vers 4 h 45 (master `b3f5bbd`), MP envoyés, 25 lignes admin « corrigées » ; images et musiques à voir au téléphone — `v3.0.25.md` |
| Hugo + Claude | `patch-v3.0.24` → `v2` | Marché : « Tout acheter » en une mutation (`market:buyMany`, arrêt au premier refus, repli un par un) ; dernière carte de l'ouverture : toucher ignoré 900 ms (`DUR.dramatique`), pas d'accélération pendant sa révélation (1★–3★) | EN LIGNE le 06/12 vers 2 h 20 (`d9c779a`, master `ceffcba`), MP envoyés ; rendu à voir au téléphone ; ×10 « plus long » pas tranché — `v3.0.24.md` |
| Hugo + Claude | `patch-v3.0.23` → `v2` | Échanges : filtre ♥ envies, pastille « ♥ N » par joueur, plus d'ami précédent affiché au chargement ; Forge 🤝 vendre / échanger ; récap ♥ / 🤝 + « Proposer » (`deals:pullWanters`, `deals:wishOwners`) ; dernière carte en grand avant le récap | EN LIGNE le 06/12 à 1 h 43 (master `54e6cd7`), MP envoyés ; rendu à voir au téléphone, coût Convex des 2 lectures à mesurer le 08/12 — `v3.0.23.md` |
| Hugo + Claude | `patch-v3.0.22` → `v2` | Gros patch du 5/12 : connexion, forge, marché (achat groupé, changer le prix), albums (doublons, « Je cherche »), échanges (messages rapides), classement par thème, récap de saison, notifications Marché, économie de données ; lanceur Économie / À revoir / fiche unifiée | EN LIGNE le 05/12 vers 15 h (master `312bc21`), MP envoyés, 7 lignes admin « corrigées » ; rendu à voir au téléphone — `v3.0.22.md` |
| Hugo + Claude | `patch-v3.0.21` → `v2` | Classement redessiné (usinage), roulette des abonnés numéro + couleur, boutique à 300 (événement 3 000), 17 images de l'admin en plein écran | EN LIGNE le 03/12 à 20 h 50 (master `268d286`), MP envoyés ; rendu à voir en jeu (classement, cadrage des 17) — `v3.0.21.md`, `economie-03-12.md` |
| Hugo + Claude | `patch-v3.0.19`, `patch-v3.0.20` → `v2` | Taux : 5★ poids 0,8 → 1,2 (1 booster sur 9), God pack 1/1000 → 1/2000 (≈ 3 → 1,3 par jour sur le serveur) | EN LIGNE le 03/12 à 19 h 11 et 19 h 28 (`05eeba9`, `be29f8b`, master `b14e430`), MP envoyés ; fiche booster et fiche God pack à voir — `v3.0.19.md`, `v3.0.20.md` |
| Hugo + Claude | racine / `v2` (lanceur, pas de patch) | « ✍ Réparer à la main » sur les fiches du réparateur d'images | poussé le 02/12 (`fd2d070`), rendu à voir par Hugo — `images-auto.md` |
| Hugo + Claude | `patch-v3.0.18` → `v2` | 14 cartes ré-illustrées depuis l'admin (6★ tirés) | EN LIGNE le 02/12 à 16 h 50 (`174ad89`, master `ced0dc1`), lignes admin « corrigées », à voir en jeu ; James Joyce à corriger dans la source des étoiles — `v3.0.18.md` |
| Hugo + Claude | `patch-v3.0.17-firefox` → `v2` | Cartes invisibles sur Firefox, image de Yoruichi | EN LIGNE le 01/12 vers 17 h 55 (`b3c4e65`, master `019a11b`), à voir en jeu — `v3.0.17.md` |
| Hugo + Claude | `patch-v3.0.16-fullart` + musiques → `v2` | 8 cartes en plein écran, musiques des 6★ | EN LIGNE le 01/12 à 17 h 36 (`d754274`, master `24c5b7a`), à voir en jeu — `v3.0.16.md` |
| Hugo + Claude | `patch-v3.0.15` → `v2` | Amis dans l'onglet du profil, 9 cartes ré-illustrées depuis l'admin | EN LIGNE le 01/12 à 17 h 01 (`cda1df4`, master `cb89ee2`), à voir en jeu — `v3.0.15.md` |
| Hugo + Claude | `patch-v3.0.14` → `v2` | 6★ à 1 sur 45, étoiles Warcraft figées | EN LIGNE le 01/12 à 16 h 25 (`341a424`, master `e54f7b5`), à voir en jeu — `v3.0.14.md` |
| Hugo + Claude | `patch-v3.0.13` → `v2` | Audit : connexion, roulette (couleur = × 2 seulement), pity à 100 | EN LIGNE le 01/12 à 6 h 20 (`edba572`, master `91481e7`), à voir en jeu ; suites de l'audit dans `v3.0.13.md` |
| Hugo + Claude | `patch-v3.0.12` → `v2` | Faux « pas encore » (échanges, marché) et fiche carte épurée | EN LIGNE le 01/12 2 h 18 (`6b649cc`, master `91f8176`), à voir en jeu — `v3.0.12.md` |
| Hugo + Claude | `.wt-master` / branche → `v2` → `master` (`v3.0.10`, `v3.0.11`) | Retours de Hugo : 46 cartes, roulette, 6★, classements, succès, musiques | EN LIGNE le 01/12 1 h 28 et 1 h 36 (`f476467`), rendu à voir en jeu — `v3.0.10.md` |
| Hugo + Claude | racine / `v2` → `master` (`v3.0.8`, `v3.0.9`) | Télé + stickers Katowice ; audit de cohérence et taux de drop | EN LIGNE le 01/12 0 h 35 (`f8ba755`) — `v3.0.8.md`, `v3.0.9.md`, `coherence-01-12.md` |
| Hugo + Claude | racine / `v2` | contenu : oublis lots 5 à 7, cohérence, images, licences | voir « Reste à faire » — `oublis.md`, `coherence-themes.md`, `licences.md` |
| Tom + Claude | racine / `v2` | 3 ouvertures à coder (Pression, Cône, Fatigue) | choisies, pas commencées — `ouvertures-propositions.md` |
| Tom + Claude | en ligne (`v3.0.3`, `v3.0.4`) | récap et saison 0 | saison 1 ouverte à 0 h, contrôlée — `recap-saison-0.md` |
| Tom + Claude | en ligne (`v2.1.57`) | réparateur d'images automatique | 4 images à trancher, clé API à renouveler — `images-auto.md` |
| Tom + Claude | racine / `v2` | agent Claude, lanceur pleine page | attend la clé ; lanceur à relancer chez Tom — `agent-claude.md`, `outils-lanceur.md` |

## Reste à faire

_Tri complet avec Hugo le 30/11 à 23 h (36 points, un par un). L'ancienne liste, cases cochées et détails compris : `archive/reste-a-faire-30-11.md`._

### Après v3.0.35 (18/12) — Nouvel An programmé, rien à relancer
- [ ] 31/12 8 h : note « 🎆 Nouvel An » visible dans Mises à jour + pastille (pas avant : surprise voulue par Hugo)
- [ ] 31/12 12 h → 01/01 12 h : bulle « ×2 » dans l'en-tête, un booster toutes les 2 min 30
- [ ] 01/01 après 0 h : le premier booster de chaque joueur est un god pack, le suivant normal
- **Piège** : lanceur prod lancé en arrière-plan → donner son chemin complet (`cmd.exe //c "C:\...\.wt-master\METTRE-EN-LIGNE-v3.0.X.cmd"`), sinon « n'est pas reconnu » (cwd de la session = racine)
- Stash `e3c4301e` (autostash de `.wt-master` : vieux `artRev.json` + `_generated`) gardé, à jeter si personne n'en veut

### Après v3.0.34 (17/12)
- [ ] Au téléphone (Tom) : Succès › Succès d'albums sans aucun « ? » ; petits insignes lisibles (Seigneur d'Elden, Enfant de dragon, Vétéran de l'Animé, Palme d'Or)
- **Règle** : tout nouveau titre de `uniqueTitles.ts` = son symbole dans `SYMBOLES` + `TITLE_SYM` (`titleBadges.ts`), sinon « ? »
- Vérifs à relancer : `npm run typecheck`, `npm run test:server` (488 OK au 17/12), `npm run check:i18n`

### Nouveaux succès d'albums : titres uniques (Hugo, 14/12)
**Les 35 sont OUVERTS le 15/12** (`uniqueTitles.ts`, 118 titres en tout). Le premier joueur à 100 % de l'album gagne le titre. À ouvrir quand l'album a ses cartes (une ligne dans `src/core/uniqueTitles.ts` + anglais `ut.<id>`). Les 5 déjà en jeu (Mario, Genshin, Summoners War, Palworld, Dofus) ne sont pas listés.
- [x] **Porteur de la Triforce** — Zelda (69 cartes, 82 avec les cartes à créer)
- [x] **Légende de Nintendo** — Héros Nintendo (139 cartes, 151 avec les cartes à créer)
- [x] **Dompteur de monstres** — Digimon, Monster Hunter & Yo-kai (46 cartes, 81 avec les cartes à créer)
- [x] **Plus rapide que le son** — Sonic, Yakuza & Sega (83 cartes, 90 avec les cartes à créer)
- [x] **Guerrier de la Lumière** — Final Fantasy (79 cartes, 101 avec les cartes à créer)
- [x] **Élu de la prophétie** — Dragon Quest, Kingdom Hearts & Persona (124 cartes, 138 avec les cartes à créer)
- [x] **Roi de l'Arène** — Brawl Stars, Clash Royale & mobile (108 cartes, 113 avec les cartes à créer)
- [x] **Pionnier de l'Astral** — Honkai: Star Rail (0 cartes, 78 avec les cartes à créer)
- [x] **Proxy légendaire** — Zenless Zone Zero & Wuthering Waves (0 cartes, 97 avec les cartes à créer)
- [x] **Champion d'Azeroth** — Warcraft, Overwatch, Diablo & MMO (172 cartes, 198 avec les cartes à créer)
- [x] **Roi du Poing de Fer** — Tekken & Soulcalibur (85 cartes)
- [x] **Maître de la Fatalité** — Street Fighter & Mortal Kombat (88 cartes)
- [x] **Roi des combattants** — King of Fighters, Guilty Gear & combat (80 cartes)
- [x] **Roi de Vice City** — GTA, Red Dead & Mafia (55 cartes, 173 avec les cartes à créer)
- [x] **Chef de Rainbow** — Rainbow Six & Splinter Cell (89 cartes)
- [x] **Top 1** — Fortnite, Apex & battle royale (88 cartes, 90 avec les cartes à créer)
- [x] **Spartan d'élite** — Call of Duty, Halo & Battlefield (89 cartes, 109 avec les cartes à créer)
- [x] **Doom Slayer** — Half-Life, Doom, BioShock & Borderlands (111 cartes, 130 avec les cartes à créer)
- [x] **Gardien du Multivers** — Marvel Rivals, Star Wars & super-héros (45 cartes, 103 avec les cartes à créer)
- [x] **Seigneur d'Elden** — Dark Souls & Elden Ring (51 cartes, 94 avec les cartes à créer)
- [x] **Enfant de dragon** — Skyrim, Fallout & The Witcher (75 cartes, 112 avec les cartes à créer)
- [x] **Maître du jeu** — Baldur's Gate, Mass Effect & Clair Obscur (62 cartes, 93 avec les cartes à créer)
- [x] **Dernier survivant** — Resident Evil, Silent Hill & horreur (105 cartes, 123 avec les cartes à créer)
- [x] **As de la plateforme** — Crash, Rayman, Ratchet & plateforme (88 cartes, 104 avec les cartes à créer)
- [x] **Dieu de la Guerre** — God of War, The Last of Us & Uncharted (75 cartes, 96 avec les cartes à créer)
- [x] **Maître Assassin** — Assassin's Creed, Far Cry & Tomb Raider (89 cartes, 98 avec les cartes à créer)
- [x] **Big Boss** — Metal Gear, Devil May Cry & samouraïs (81 cartes, 87 avec les cartes à créer)
- [x] **Roi de l'Arcade** — Tetris, Pac-Man, Mega Man & rétro (81 cartes, 83 avec les cartes à créer)
- [x] **Ballon d'Or virtuel** — FIFA, NBA 2K & sports (80 cartes)
- [x] **Roi du Bitume** — Gran Turismo, Need for Speed & courses (96 cartes, 97 avec les cartes à créer)
- [x] **Empereur suprême** — Age of Empires, Warhammer & stratégie (58 cartes, 90 avec les cartes à créer)
- [x] **Maire de la ville** — Les Sims, Stardew Valley & gestion (68 cartes, 82 avec les cartes à créer)
- [x] **Maître des Blocs** — Minecraft, Roblox & jeux entre amis (113 cartes, 147 avec les cartes à créer)
- [x] **Esprit indépendant** — Hollow Knight, Undertale & indés (98 cartes, 139 avec les cartes à créer)
- [x] **Conteur d'histoires** — Life is Strange, Ace Attorney & jeux à histoire (100 cartes, 111 avec les cartes à créer)
- [ ] **Badges d'albums à créer** pour ces 35 nouveaux succès d'albums (titres uniques) : pas encore de badge, à dessiner (Hugo, 15/12)

### Gros albums Jeux vidéo (14/12, sur `v2`, PAS chez les joueurs)
- [x] (14/12) Images des cartes à créer, faites par Claude (Hugo n'a plus de crédit Gemini) : 703 sur 922 en plein écran 768:1072, à trier par Hugo ; anciennes images dans `images/avant-gemini/` (PC de Hugo). 219 à trouver à la main. wallpaperflare a fini par refuser le robot (403) : ne pas relancer. La tâche Gemini `/images-a-creer` reste possible pour la suite.
- [ ] Hugo : finir les images à la main (lanceur › Admin › 🆕 À créer), puis « importe les cartes à créer »
- [ ] Au patch : note de patch FR + EN, ouvrir les titres des albums assez remplis, relire l'affichage au téléphone
- **Piège** : `v2` porte ce classement → `publier-patch.cmd` l'enverrait chez les joueurs. Tout correctif d'ici là = branche depuis `master` (`/patch`)
- Vérifs à relancer : `npm run typecheck`, `npm run test:server` (472 OK au 14/12), `npm run check:i18n`

### Au 01/12
- [x] (01/12 0 h 02, Claude) Saison 1 ouverte par le cron (`2026-12`, 0 h 00 min 49), `seasons:status` `rollover: false`, saison 0 close à 22 h (28 récompensés), 37 récaps
- [x] (01/12, Hugo : « tout est bon pour la saison 1 ») **Au réveil le 01/12** : God pack du 1er de la saison 0 (Hugo + Bébou Magizz ex æquo) et sa séquence ; onglet Événement cliquable sans recharger ; Avent, 1re case ouverte en vrai ; Forge « Rendement plein : encore 3 000 pièces », calendrier jour 1 = 250 ; plus d'onglet Contrats, `#/contrats` → Forge, mission « contrat » de la semaine « à récupérer » ; récap « N doublons · à forger ou à échanger »

### Après v3.0.28 (14/12, master `289197a`)
- [ ] Prochaine session (Hugo) : liste triée des images à refaire, 6★ d'abord
- [ ] Au téléphone : tableau d'offres avec une vraie collection, échange complet, menu du bas (iPhone, téléphone couché) — liste dans `v3.0.28.md`
- [ ] Verso (Clair Obscur) : attend une image de Hugo
- **Piège** : `publier-patch.cmd` piloté par Claude → envoyer « PUBLIER » seulement quand la sortie affiche « Tape PUBLIER »
- Vérifs à relancer : `npm run typecheck`, `npm run test:server` (464 OK au 14/12), `npm run check:i18n`

### Après v3.0.27 (06/12)
- [ ] Au téléphone (Tom) : profil fluide avec cadre animé (Feu, Vague, Néon) + fond animé (Synthwave, Braise) ; grille des cadres de « Personnaliser » qui défile bien (42 tuiles avec ombres et lueurs)
- [ ] Si ça rame : version légère (`light`) des cadres dans les tuiles de l'atelier (`atelier.ts`, `tile()`)
- Vérifs à relancer : `npm run typecheck`, `npm run test:server` (458 OK au 06/12), `npm run check:i18n`
- **Piège** : `publier-patch.cmd` fusionne dans `.wt-master` sur sa branche COURANTE → remettre `.wt-master` sur `master` avant de le lancer

### Après v3.0.26 (06/12)
- [ ] Au téléphone : cadrage des 27 6★ ; Tanjiro, Alice, Carlito (petites sources, floues ?) ; Happier Than Ever (titre coupé)
- **Règle** : toute nouvelle image 6★ recadrée en plein écran AVANT le patch (rareté lue via `ALL_THEMES`)
- Vérifs à relancer : `npm run typecheck`, `npm run test:server` (458 OK au 06/12), `npm run check:i18n`

### Après v3.0.25 (06/12)
- [ ] Au téléphone : Tanjiro / Bakugo / Écaflip / Cyril Jonard (petites images), Alice et Ninja (recadrées) ; musiques Rengoku, Giorno, Mario, GTA VI ; « Tanjiro Kamado » sur la fiche
- [ ] Musiques pas trouvées (Akaza / Doma / Kokushibo, Yami Yugi, génériques FR…) — liste dans `v3.0.25.md`
- [x] (15/12, Hugo a validé `donnees/generiques/propositions-musiques-6etoiles-15-12.xlsx`) musiques des 6★ : 959 → 426 sans musique (dont 58 Pokémon et 5 Berserk qui ont leur scène). Familles par sous-thème (`family` dans `previews-curated.json` → `FAMILY_THEMES`) : foot → hymne Ligue des champions, olympiques / paralympiques / handball / volley / judo → « Parade », hiver → « Bugler's Dream », basket, rugby, F1, boxe, MMA, baseball, foot US, hockey, LoL, Valorant ; par carte : 80 acteurs, 47 lieux / voitures / animaux / nourriture, hymnes des Worlds par joueur, OST de persos JV / animés. Pas trouvés : thème CS2, génériques FR (Caméra café, Bref, Navarro…), Monster. À mettre dans la note du gros patch.
- [x] (16/12, Hugo) 2e vague : CS (reprise du thème CS:GO, pas de thème CS 1 en boutique), voitures (Tokyo Drift pour les japonaises, Fast & Furious / Le Mans 66 / Cars pour les autres), esport (Apex, Hearthstone, Rocket League, Smash, Fortnite), Ardèche (« La Montagne »), clins d'œil (échecs → One Night in Bangkok, Tour de France → Kraftwerk, youtubeurs chanteurs…). Reste 217 6★ muettes hors Pokémon / Berserk (animaux : Hugo laisse muets).
- [x] (16/12) Note « 🎉 La grande refonte » en tête de décembre (FR + EN) avec une rangée de 4 6★ (`showcase` dans updates.data.ts) ; `ANNOUNCE_ID` = `refonte-themes-2026-12` : s'ouvre une fois chez chacun au gros patch (à compléter avec les chiffres Pop à l'import).
- [ ] Insignes des 108 nouveaux titres (JV, Monde, Sport, Pop) à dessiner avant la fin de la semaine (Hugo) ; en attendant un « ? » (`titleBadges.ts`, `MYSTERE`).
- [x] (16/12) Lanceur › Admin › « 🌟 5★ tirées » : toutes les 5★ déjà sorties ; celles pas en full art gardées en mémoire (compteur de l'onglet, filtre « Pas full art ») jusqu'au Design OK. L'atelier analyse aussi les 5★ (45 s). Relancer le lanceur pour le voir.
- [x] (16/12) À créer : 66 cartes Pop sans image écartées (decisions.json, `non`) — base gardée, Hugo l'alimente.
- [ ] **Piège vu au patch v3.0.30 (Hugo)** : `migrations:purgeCards` rembourse PAGE PAR PAGE (200 lignes, ~3 pages/s) → un joueur reçoit des dizaines de petits crédits « N cartes retirées, remboursées » et le compteur de pièces rejoue sa phrase sonore à chaque fois : son en boucle pendant ~6 min (02:58 → 03:04, 37 joueurs, ~3 000 crédits). Avant la prochaine purge : cumuler les remboursements dans une table puis UN crédit par joueur à la fin, ou couper le son du versement pour `reason: 'refund'` (main.ts `payCoins`).
- [x] (16/12 3 h) **v3.0.30 EN LIGNE chez les joueurs** : grande refonte JV / Monde / Sport / Pop, musiques des 6★, 150 cartes 5★ zoomées, Sovereign Tower. Sauvegarde `sauvegardes/avant-patch-v3.0.30-2026-12-16-0257.zip`. Bot Discord : Tom et Hugo prévenus. `purgeCards` (remboursement Monde) continue par lots en tâche programmée. À créer : 1 411 cartes importées retirées de cartes.json (reste 152 écartées). Piège : `set /p` du lanceur se pilote par un FICHIER (`< reponses.txt`), pas un tube ; un fichier que le lanceur réécrit en direct (`revues-images.json`) → `git update-index --assume-unchanged` le temps de publier.
- [x] (16/12) **Cartes Pop importées** : 240 cartes, 49 licences (`NEW_SUBS` de make-etoiles.py, rangées dans `albumsPop.ts`), noms EN `manuel-cartes-16.json` ; 17 images de Hugo pas au format carte recadrées au centre (liste dans `.claude-tmp/pop-import.json`, à revoir dans l'admin si besoin) ; note Pop FR + EN. **Les 4 thèmes sont sur V3 : reste le gros patch (demander à Hugo).**
- [x] (16/12) Sovereign Tower 5★ (`jv-narratifs-and-artistiques-sovereign-tower`, album « Life is Strange, Ace Attorney & jeux à histoire ») sans image : notée « à refaire » dans `revues-images.json` → onglet Design à refaire ; Hugo fait le design.
- [x] (16/12) Lanceur › Réparateur : une carte de la file d'attente se touche → réparation à la main ; « 🚀 Mettre en ligne » la sort de la file (poserMain).
- [x] (16/12) 5★ tirées pas full art : 48 ré-illustrées (zerochan / Wikipédia) puis **annulées : Hugo les trouve horribles**. Il veut seulement un zoom (recadrage) de l'image actuelle quand c'est possible, pas de nouveaux designs.
- [x] (16/12) Aucune 6★ nouvelle (absente du live) pas full art : les 92 restantes sont toutes déjà en ligne.
- [ ] Sovereign Tower : Hugo colle son design (Design à refaire ou À créer : une carte de la liste À créer garde son image sur ce PC, `pasEnLigne` dans serveur.mjs ; après le gros patch, retirer de cartes.json les cartes importées), puis Claude pose l'image (`public/art/jv/`, etoiles-images.json).
- **Piège** `scripts/reillustrer.py` régénère popculture.ts depuis pop-harvest et renomme l'album `harry-potter` en `pop-harry-potter` : remettre la ligne à la main (make-etoiles casse sinon).
- Vérifs à relancer : `npm run typecheck`, `npm run test:server` (458 OK au 06/12), `npm run check:i18n`

### Après v3.0.24 (06/12)
- [ ] Au téléphone : « Tout acheter » avec 5–6 cartes (quasi instantané) ; ouverture en tapant vite → la dernière 1★–3★ reste
- [ ] Ouverture ×10 « un peu plus longue » (Hugo) : seule cause trouvée = attente de la dernière carte (v3.0.23) ; à préciser par Hugo (entre boosters ? récap ?) avant de toucher
- Vérifs à relancer : `npm run typecheck`, `npm run test:server` (458 OK au 06/12), `npm run check:i18n`

### Après v3.0.23 (06/12)
- [ ] Rendu au téléphone (Hugo / Tom) : dernière carte qui attend un toucher, récap ♥ / 🤝 + « Proposer », pastilles « ♥ N », cases ♥ des échanges, feuille 🤝 de la Forge — liste dans `v3.0.23.md`
- [ ] **08/12 : coût Convex** de `deals:pullWanters` (à chaque récap) et `deals:wishOwners` (`node scripts/cout-convex.mjs`)
- Vérifs à relancer : `npm run typecheck`, `npm run test:server` (457 OK au 06/12), `npm run check:i18n`

### Après v3.0.22 (05/12)
- [ ] Rendu au téléphone : « Tout acheter », changer le prix d'une vente, messages rapides, « Qui les a en double ? », classement « Par thème »
- [ ] Lanceur : le fermer et le rouvrir (nouvelles pages Économie, À revoir), puis « C'est bon » sur les fiches du réparateur
- [ ] Avant un patch d'images : `node scripts/images-validees.mjs` sans option (rafraîchit `lignes-admin.json`), puis `--fait vX` après
- Vérifs à relancer : `npm run typecheck`, `npm run test:server` (455 OK au 05/12), `npm run check:i18n`

### Jeu (V3)
- [ ] Coder les 3 ouvertures choisies par Tom : **Pression, Cône, Fatigue** (`ouvertures-propositions.md` ; succès `world-150`, `full-15`, `streak-21`), puis note « ouvertures » FR + EN quand les 5 sont là
- [ ] Cosmétiques à créer : titres niveau 5, cadre 30 000 cartes, fond 25 000 doublons, badge 365 jours
- [ ] **Badge « Fondateur »** pour tous les abonnés de la saison 1 (Hugo, 01/12)
- [ ] Cosmétiques des 4 nouveaux paliers 5★ / 6★ (Hugo : « plus tard » ; pièces + boosters pour l'instant)

### Contenu (Hugo)
- [x] v3.0.8 en ligne (30/11 23 h 28) : Télé (3 titres 6★, TPMP), 2 stickers Katowice 2014 6★ — Hugo regarde en jeu
- [ ] Télé : 19 cartes 4★ / 5★ sans image (`donnees/tele/EN-ATTENTE.md`)
- [ ] Télé : séries de fiction (Nos chers voisins, Soda, Ici tout commence, Demain nous appartient)
- [ ] Musiques 6★ : téléréalité au cas par cas (Hugo) ; 11 jeux sans morceau officiel (Mario, Ace Attorney, Animal Crossing, Donkey Kong, Half-Life, Metroid, Dofus, BioShock, Counter-Strike, Pummel Party, Summoners War)
- [ ] Images : 67 cartes sans image et 220 × 6★ à refaire (`v2.1.64.md`) ; images du lot 1 Musique (`v2.1.50.md`)
- [ ] Jeux vidéo : 236 cartes relues qui attendent une image — `donnees/futures-cartes-a-chercher/` (outil Ctrl+V, `LISEZ-MOI.md`) → « importe les futures cartes »
- [ ] Jeux vidéo : familles dont le jeu et les personnages sont séparés (Elden Ring, Cyberpunk, BioShock, Hades, Apex…), cartes mal rangées (KOTOR, GoldenEye, Angry Birds 2)
- [ ] Oublis lot 5 : acteurs, réalisateurs, humoristes, YouTube (`oublis.md` : méthode et pièges)
- [ ] Oublis lots 6 et 7 : animés, films, dessins animés, séries, Monde ; héros restés hors du lot 3 (`oublis.md`)
- [x] v3.0.9 en ligne (01/12 0 h 35) : audit de cohérence + taux baissés (6★ 1 sur 63) — `v3.0.9.md`, `coherence-01-12.md`
- [ ] **Mardi 08/12 : remesurer l'économie** avec les taux (`economie-03-12.md`) : flux depuis la boutique à 300 (v3.0.21), rattrapage des succès fini ? Pot de la roulette (83 000 le 03/12, doublé si couleur : Hugo le garde sans plafond)
- [ ] (v3.0.21) À voir en jeu (Hugo) : classement au téléphone, cadrage des 17 images (Megatron et Questions pour un champion : petites sources)
- [ ] **Mardi 08/12 : remesurer les taux** (`scripts/controle-joueurs.mjs`), 6★ seulement sur les boosters d'après la v3.0.14 (01/12 16 h 25, attendu 1 sur 45 pity comprise), 5★ d'après la v3.0.19 (03/12, attendu 5★ ou mieux 1 sur 9), God packs d'après la v3.0.20 (03/12 19 h 28, attendu ≈ 1,3 par jour ; `packOpens.god`, ou `activityFeed` msgKey `f.god`) ; Hugo veut plus d'une 6★ par jour pour un joueur actif (≈ 1,3 à 80 boosters) ; sinon base 1 sur 63 (≈ 1,7) — `v3.0.13.md`
- [ ] **v3.0.13 à voir (Hugo)** : se déconnecter puis se reconnecter par Discord ; compteur « X/100 » ; tirage de 10 h (pot reporté si personne n'a le numéro) ; bandeau Événement ; prévenir les 3 joueurs qui avaient misé avec une couleur (36, 21, 1)
- [x] (v3.0.11, en ligne) Roulette : couleur activée + numéro exact = pièces du pot doublées, sans plafond (Hugo, 01/12 ; `rouletteBonus`) ; pièces créées par le jeu, Tom prévenu par le MP du bot
- [ ] À voir en jeu (Hugo) : lumière des cartes 3D à +75 % (`ART_GAIN`, cardMaterial.ts, réglée sans mesure), 6★ non passable + musique, gros tirages, hymnes des Merveilles, 52 images
- [x] (v3.0.10, en ligne) 46 oublis créés et 6 images fausses remplacées (dossier « 16 images » de Hugo, `scripts/oublis/images-16-*.py`) ; Agumon et WarGreymon pas créés (existent dans Gaming). `pop-colere` et `pop-tristesse` à retirer de la liste `futures-cartes-a-chercher` (créées en `…-vice-versa`)
- [x] (v3.0.21) James Joyce : `KEEP_SUB` dans `make-etoiles.py`, la régénération ne le redéplace plus
- [ ] (v3.0.18) À voir en jeu (Hugo) : cadrage des 14 cartes, surtout Italie et Xilonen
- [ ] Nick Wilde : image fausse, à fournir ; images petites : Merlin (360 px, 5★), Gabi Braun, Peter Müller, Marky, Dee Dee, Shazam
- [ ] 6★ encore sans musique (titres introuvables) : Elfen Lied, Sailor Moon, Monster, Kirikou, Percy Jackson, Les Tuche, ALF, Arabesque, Bref, Caméra café, Castle, Esprits criminels, Hannibal, Once Upon a Time, Plus belle la vie, Sex and the City, Handmaid's Tale, The Office, Un gars une fille, et les séries non cherchées
- [ ] Cohérence restante : intrus sans album, règles à trancher (cétacés, francophones non français, Ford Europe) — `coherence-themes.md` ; esport, titres et albums de musique pas relus
- [ ] Images fausses (Hugo, au fil des tirages) : onglet IMAGES de `donnees/coherence/COHERENCE-30-11.xlsx` (950) ; les 6 premières faites le 01/12
- [ ] Licences à étoffer / scraper par l'Excel Gemini (`licences.md`)
  - Mangas / animés : Blue Lock, Demon Slayer, Détective Conan, Eyeshield 21, Haikyu, My Hero Academia, Seven Deadly Sins, Sailor Moon, Solo Leveling, Sword Art Online, Tokyo Ghoul
  - Jeux vidéo : Final Fantasy (plus de personnages, plusieurs épisodes) ; Pop culture : films DC, Harry Potter, Transformers ; Sport : échecs, tennis de table, rallye
  - Monde : Ardèche (plus de villes et villages), dinosaures et préhistoire ; Dessins animés : trop peu de cartes par thème et mal triés → proposer un système de familles
  - Pièges : comparer à TOUT le catalogue ; une carte neuve va aussi dans `Etoiles-8.xlsx`, sinon `make-etoiles.py` la purge ; Fandom, Fextralife, Lexicanum refusent les robots
- [ ] Nouveau thème via Gemini : lancer le prompt avec `.claude-tmp/cartes-existantes-gemini.txt` joint (à régénérer d'abord : commande dans l'archive)

### Tom
- [ ] Réparateur d'images : trancher Malia Tate, Don Eladio, Vincent Vega, Dark Horse (liens dans les MP du bot) ; **renouveler la clé API**, puis `node .wt-master/scripts/images-auto-cles.mjs prod` — `images-auto.md`
- [ ] Agent Claude : limite 100 $ dans la console, `AGENT_CLAUDE_KEY=` dans `.env.local` (jamais `ANTHROPIC_API_KEY` en variable Windows), puis `lanceursgent-claude.cmd` — `docs/AGENT-CLAUDE.md`
- [ ] Retirer `CLAUDE_LABO_API_KEY` de `.env.local` ; fermer puis relancer `LANCEUR-CLAUDE.cmd` (lanceur pleine page)
- [ ] Worktrees `.wt-*` finis à retirer (`git worktree remove`) sur le PC de Tom ; chez Hugo : fait, il ne reste que `.wt-master`

### Technique
- [x] (01/12 1 h 49, Hugo + Claude, `da228c3` sur `v2`) Classements Albums / Roi des jeux / Fortune vides sauf pour Hugo : lignes recalculées en prod (1 → 38 sur 38, `profiles:refreshRanks` `all`) ; `mettre-en-ligne-prod.cmd` appelle `profiles:markLeader` après Pages — `v3.0.10.md`
- [x] (v3.0.13) `deployer-prod.log`, `[classement]` : `"saved": 38`
- [ ] Audit du 01/12 (`v3.0.13.md`), à commencer par les **numéros d'impression dupliqués** (657) ; puis limites anti-abus, textes sous 11 px, code mort, booster d'événement peu rentable
- [ ] Coût Convex à remesurer après la V3 (`cout-convex.mjs`) : fonctions à suivre et valeurs attendues dans l'archive, `convex-quota.md`
- [ ] `scripts/images-validees.mjs --fait` à corriger sous Windows (guillemets du JSON mangés) : contournement dans `v3.0.15.md`
- [ ] v3.0.15 / v3.0.16 à voir en jeu : les 9 cartes ré-illustrées en plein écran (Capybara, Patrick Sébastien, Ketchup : petites images), onglet Amis sur téléphone
- [ ] v3.0.17 à voir (Hugo) : le joueur Firefox recharge sans `?backend=webgl` et ouvre un booster ; Yoruichi en grand (image claire, nom peu lisible) ; pas testés dans Firefox : ouverture entière, duel, Merveilles, Android / Mac — `v3.0.17.md`
- [ ] v3.0.16 à écouter (Hugo) : The Weeknd, Cabrel, Niska, Bad Bunny, Bob Sinclar, Yannick Noah (« Saga Africa (Ambiance secousse) », seule version studio trouvée) ; James Joyce dans l'album Acteurs — `v3.0.16.md`
- [ ] À trancher (Hugo) : « Laisse-moi danser » (Arno) est 6★, « Laissez-moi danser » (Dalida) 2★ : inverser ? James Joyce : rester dans Acteurs, sans musique ?
- [ ] Code des contrats à supprimer (`convex/contracts.ts` et ses appels)

## Vérifs à relancer
- `npm run typecheck` · `npm run test:server`
- Ouvertures (dès que `scripts/bake-tear/`, `src/core/tearBake*.ts` ou `bakeInterp.ts` change) : `node .cache/bake-ref/nonreg.mjs` (Déchirure recuite identique à l'octet ; le script vit dans `.cache/`, voir `ouvertures.md` s'il a disparu) · après `npm run bake:retrousse` : `npx esbuild scripts/bake-tear/check.mts --bundle --platform=node --format=esm --outfile=.cache/bake-check.mjs && node .cache/bake-check.mjs` (2 seuils d'étirement en échec connus) · `npm run check:i18n` · `npm run test:sound` (livre `ouvertures`) · voir une ouverture en démo : outils `.claude-tmp/outils-ouvertures/LISEZMOI.md` (`icecap.mjs`, `starcap.mjs`, `exitcap.mjs`, `fps.mjs`)

## Pièges connus
- (06/12, v3.0.25) **`publier-patch.cmd` piloté par Claude** : réponses par `< fichier` (`printf '3.0.X\r\nPUBLIER\r\n\r\n' > f`), jamais par un tube (PUBLIER avalé → « Publication ANNULEE » après une sauvegarde de 80 Mo). **Images de l'admin** : toutes les lignes ouvertes de `cardFixes` partent au patch, validées ou non (`images-validees.mjs` ne voit que les validées). **`make-pop.py gen`** → relancer `make-romaji.py`.
- (06/12 4 h 14, v3.0.25) **Deux sessions dans `.wt-master` sur le même patch d'images** : 18 propositions de Hugo validées (`lanceurAdmin:valider`) puis `images-validees.mjs` + `reillustrer.py` relancés pendant que l'autre session faisait pareil → `e3c4978` mélange `-r2612060413` (`etoiles.ts`) et `-r2612060414` (pop / jv), tous les fichiers présents dans `public/art/` ; `lignes-admin.json` = 18 lignes (pas 25) : vérifier avant `--fait v3.0.25`. Ancien dossier → `a-reillustrer-admin-ancien-0612a/`. Avant un patch d'images : `git log -3` + `git status` du worktree, une seule session.
- (06/12, v3.0.23) `publier-patch.cmd` : JAMAIS de `printf` en entrée (annulé, `set /p` avalé par `npx convex export`) → `export VERSION=3.0.X OK=PUBLIER BEBOU_NOTE=...` puis `cmd.exe //c "lanceurs\publier-patch.cmd" < /dev/null`. Remettre `.wt-master` sur `master` avant (le patch s'y code sur `patch-v3.0.X`).
- (01/12, v3.0.17) Firefox refuse un shader où un appel n'a que des littéraux non typés : réglé pour les constantes de three (`fixFirefoxConstants`, renderer.ts) ; dans du WGSL écrit à la main (`wgslFn`), typer soi-même (`0.5f`). `reillustrer.py` : `PYTHONUTF8=1`. Test Firefox : `v3.0.17.md`.
- (01/12, v3.0.15) Patch d'images par `publier-patch.cmd` : le site part de la racine, y copier les fichiers neufs de `.wt-master/public/art` (grandes + `thumbs/`) avant de publier. `images-validees.mjs` ne prend que les images validées dans l'admin, pas les simples propositions. (v3.0.16) Image plus large que 0,82 = gabarit Suisse, pas plein écran : la recadrer à 768:1072 avant `reillustrer.py`.
- (01/12, v3.0.16) Changer la musique d'une 6★ : `previews-curated.json` (3e élément = morceau exact `itunes:` / `deezer:`), RETIRER sa clé de `previews-curated-resolved.json` ET de `music-starts.json` (sinon ancien extrait ou mauvais départ), `harvest-curated-previews.py`, `music-starts.py` (ffmpeg requis ; chez Hugo : celui de CapCut dans le PATH), `make-music-previews.py`. Avant de croire à une reprise, regarder l'image et l'artiste imprimé de la carte (Arno)
- (01/12, classements) Un champ ajouté à `rankRowOf` n'existe pas chez les joueurs inactifs avant 24 h, même signature montée : le cron ne relit que les joueurs passés récemment. Tout de suite : bouton classement de l'admin, ou `npx convex run profiles:refreshRanks '{"all":true}'` à la racine (fait par le lanceur prod depuis `da228c3`).
- (01/12, v3.0.10) `publier-patch.cmd` veut `.wt-master` sur `master` et propre : travailler dans `.wt-master` sur une branche tirée de `origin/v2`, pousser par `git push origin HEAD:v2`, `git switch master`, `git -C .. pull --ff-only`, puis publier ; ne rien modifier ni pousser pendant. Entrée du lanceur : tube bash qui envoie le numéro, attend « Downloaded snapshot export » dans `publier-patch.log`, puis PUBLIER.
- (01/12, musiques) `previews-curated.json` : une famille peut déjà y être sans extrait trouvé (`null` dans `previews-curated-resolved.json`) ; l'ajouter en double ne fait rien (la dernière clé gagne) → modifier l'ancienne avec le morceau exact `itunes:<id>` (titres d'animés : chercher en japonais, boutique JP) et retirer sa ligne résolue avant `harvest-curated-previews.py`. Relire ce qui est trouvé (remix, reprises, mauvais morceau).
- (01/12, v3.0.9) Depuis la V3, un patch prod part par `lanceurs\publier-patch.cmd` (`master..v2`), numéro puis PUBLIER donnés par `< fichier` (un fichier de trois lignes : 3.0.X, PUBLIER, vide) et `BEBOU_NOTE` exporté ; le skill `/patch` parle encore de v2.X.Y. `convex/_generated` modifié après = fins de ligne, `git checkout`.
- (01/12, étoiles) Une carte déjà remboursée dont la jumelle baisse repasse en transfert (`make-etoiles.py`) : la mettre dans `NO_REMAP`. Empreinte `coutBoosters.test.ts` à changer à chaque changement d'étoiles. `dump-catalogue` : refaire l'esbuild APRÈS `make-etoiles.py`, sinon il relit l'ancien catalogue.
- (01/12, audit v3.0.13) Séries sans 6★ : `packOpens` ne garde que 2 jours, mais `coinTx` (`pack`) et `activityFeed` (`mythic_pull`) remontent au 07/11 dans une sauvegarde. Extension Chrome pas connectée : Chrome sans fenêtre + `ws` de `node_modules`, sur `npx vite --port 5199` et `/jeu/?demo`. Un commit créé en `.wt-master` avant `git switch master` peut y laisser croire à un retour arrière : le code est dans `v2`.
- (01/12, taux) La Presse a ses poids figés (`PRESSE_WEIGHTS`) ; textes qui citent le taux : `launch.oddsFoot` FR + EN.
- (01/12, audit) Deux cartes peuvent porter le même nom (Raven : 3) : comparer par id, jamais par nom. Notoriété : fichier quotidien `dumps.wikimedia.org` (l'API Wikipédia répond 429), rejouable avec `.claude-tmp/vues.py` et `ecart.py`.
- (30/11, v3.0.2 / v3.0.3) **Deux `publier-patch.cmd` en même temps** (deux sessions sur le PC de Tom) : le 2e échoue sur « fichier utilisé par un autre processus » (`deployer-prod.log`) ; le 1er fusionne la `v2` du MOMENT de la fusion → Git compte des commits arrivés pendant sa mise en ligne, que son serveur et son site n'ont pas. Avant de publier : `deployer-prod.log` pas modifié depuis 2 min ; après : vérifier en ligne (`npx convex run <module>:<fonction>`, fichiers `/assets/…`). Réponses tapées d'avance à `publier-patch.cmd` : `convex export` mange l'entrée → envoyer PUBLIER seulement après « Downloaded snapshot export » dans `logs/publier-patch.log`.
- (30/11) `packOpens` gardés 2 jours seulement : pas d'historique des boosters ; dater l'activité par `inventory.firstPulledAt` / `lastPulledAt`.
- (30/11, v2.1.64) `reillustrer.py` : sur ce PC, `npx` introuvable depuis Python (le lancer avec `shutil.which`) ; les cartes purgées puis revenues par la base Etoiles (Terracid, CaseOh) ne sont pas ré-illustrées par l’outil, sans message : vérifier que chaque carte demandée a bien changé.
- (30/11, lanceur › Admin) Page bloquée sur « Lecture de la base des joueurs… » = serveur du lanceur d'avant l'Admin (404 sur `/api/admin`). Le vérifier : `logs\lanceur-claude.log` (heure du dernier « lanceur ouvert » contre l'heure du commit de `serveur.mjs`) ; `node node_modules/convex/bin/main.js run lanceurAdmin:direct` à la racine dit si Convex répond. Rouvrir le lanceur suffit depuis `48f0c2c`.
- (30/11, corrections de la relecture) Garde-fou « BLOQUÉ : modifié sur GitHub » sur un fichier : WIP commit, `git pull --rebase origin v2`, `git reset --soft HEAD~1` (pas de `git stash` : pile partagée entre worktrees). 4 à 6 commits d'autres sessions arrivent sur `v2` par heure : `git fetch` + rebase juste avant chaque `git push origin <branche>:v2`. Réserve de boosters : toujours `regenOf(u, now)` (src/core/abo.ts), jamais `applyRegen` + `packCapOf` à la main.
- (30/11, relecture ultra) `/code-review ultra` : donner la base à la main (`revue-base`), car la branche par défaut de GitHub est la vieille `feat/phase-1-boucle-principale`. Ne pas relire `convex/` sans `src/core/` : on obtient un mélange V3 / en ligne et de faux bugs. Méthode : base = `v2` avec `git restore --source=master` sur ces 2 dossiers — `revue-ultra-v3.md`.
- (30/11, v2.1.61 / v2.1.63) Deux sessions dans `.wt-master` : `git status` avant toute fusion ; s'il y a des fichiers non commités d'une autre session, publier depuis un autre worktree (numéro suivant, copier `.env.local`, `.feedback-key`, `.discord-bot-token`, `public/art/`, libérer `master` par `git switch --detach` après, prévenir l'autre par message). Numéros pris pendant la session (v2.1.60 par une session, v2.1.62 par Hugo) : `git ls-remote --tags origin "v2.1.6*"` juste avant de publier. Lanceur Claude : une classe CSS neuve peut déjà exister (`.jour` = graphique d'activité) ; vérifier par une capture sans fenêtre (`serveur.mjs --sans-fenetre`, puis Chrome `--headless --screenshot` sur l'URL + `&page=admin&sous=drops&fige`).
- (30/11, ajouts de cartes) Pop et Sport sont numérotés sur tout le thème : réserver les numéros (`LATER` de `make-pop.py` / `make-sport.py`) et vérifier « 0 numéro changé ». Reconstruire `dump-catalogue.mjs` après chaque génération, sinon `make-etoiles.py` lit l’ancien catalogue. Homonymes → ajout par la base Etoiles, pas par `make-pop`. Un nom manquant peut avoir été retiré exprès (Antoine Daniel, `PURGE_23_11`) : lire `curation.ts` avant de proposer.
- (30/11) Dossier racine occupé par une autre session : reporter sur `v2` dans une copie temporaire (`git worktree add --detach .wt-port origin/v2`, `git push origin HEAD:v2`, puis `git worktree remove`). `make-catalogue-en.py build` retire des traductions existantes : ajouter les noms à la main.
- (30/11, v2.1.57) Lanceur lancé depuis le Bash de Claude : chemin Windows COMPLET (`cmd.exe //c "C:\Users\Tom\Desktop\cardgamepriv\.wt-master\METTRE-EN-LIGNE-v2.X.Y.cmd" < /dev/null`) ; `cd .wt-master && cmd.exe //c "X.cmd"` en arrière-plan → « n'est pas reconnu », rien ne part. Numéros de patch : relire `git tag -l "v2.1.*"` juste avant de nommer la branche (Hugo en a publié 4 pendant la session). Sur `v2`, `convex/catalogImports.test.ts` bloque un module « use node » qui importe un paquet natif (ajouter le paquet aux `external`) et compte les modules qui chargent le catalogue (32 depuis v2.1.57).
- (30/11, v2.1.54) Un patch prod ne met PAS à jour le lien V3 : après le report sur `v2`, lancer aussi `lanceurs\mettre-en-ligne-v2.cmd` (sinon Tom regarde le lien V3 et « rien n'a changé »). En arrière-plan, lancer les `.cmd` avec leur chemin complet (`cmd.exe //c "C:\…\X.cmd"`) : par leur seul nom, cmd ne les a pas trouvés. `git pull --rebase` sur `v2` aplatit le `merge -s ours` : le refaire après le pull.
- (27/11, audit perf) Mesurer sur le vrai téléphone : adb dans `C:\Users\Tom\adb\platform-tools\` (pas dans le PATH), `adb forward tcp:9333 localabstract:chrome_devtools_remote` ; `Tracing.start` seulement sur `ws://127.0.0.1:9333/devtools/browser` (0 catégorie sur l'onglet). Téléphone invisible = débogage USB coupé, mode « recharge », ou câble de charge seule. Batterie basse = mesures faussées
- (27/11, ouvertures) Chrome sans fenêtre : il plafonne à 8 ms par image (≈ 125 i/s), `fps.mjs` n'y départage pas deux matières — la perf d'une ouverture se juge au téléphone. Vérifier `netstat` avant de prendre un port (vite, DevTools) : un port déjà pris pilote la page d'une autre session. Un vite lancé de la racine se bloque sans la config d'appoint (`.claude-tmp/outils-ouvertures/vite.ouv.config.ts`).
- (27/11, ouvertures) `ICE_BLOCK` (opening.ts) recopie les dimensions du bloc de `scripts/bake-tear/glace.mts` (BX, BY, BZ, R_XY) : changer l'un sans l'autre fausse l'épaisseur de la glace. `STARON` / `U.burn` sont des uniformes partagés par tous les sachets (dissolution de l'ancienne Brûlure, réutilisée par l'Étoile).
- (27/11, v2.1.37) Patch pendant qu'une autre session occupe `.wt-master` : worktree à part depuis `origin/master` (`git worktree add -b patch-v2.X.Y .wt-<nom> origin/master`), plus une jonction vers les modules (`mklink /J .wt-<nom>\node_modules .wt-master\node_modules`). À la fin, `cmd //c rmdir .wt-<nom>\node_modules` AVANT `git worktree remove` (sinon risque d'effacer les modules de `.wt-master`). Deux patchs empilés : `patch-v2.X+1` part de `patch-v2.X`, lanceurs dans l'ordre. Prévenir l'autre session par message.
- (27/11, v2.1.37) CSS : `echanges.css`, `chat.css`, `avent.css` et `games.css` sont chargés plus tard (`import` dans des modules à la demande) et l'emportent sur `usinage.css` à spécificité égale → corriger dans ces fichiers-là. `usinage.css` l'emporte de même sur les règles « téléphone » de `style.css` (une media query n'ajoute pas de spécificité : c'est ainsi que « Profil » réapparaissait au téléphone).
- (27/11, v2.1.37) Le téléphone de Tom (et sans doute d'autres joueurs) a une taille de police Android ≈ 1,3-1,4 × : une mise en page qui tient en démo peut déborder chez eux. Pour tester : dans le Chrome sans fenêtre, multiplier la `font-size` calculée de chaque élément par 1,3, puis relever les boutons hors écran ou qui se chevauchent (à 320, 360 et 411 px).
- (27/11, v2.1.34) Port 5199 déjà tenu par le `vite` d'une autre session (dossier racine = code `v2`) : la démo testée n'était pas celle du patch. Avant une vérif de `.wt-master`, prendre un port libre (`--strictPort` échoue sinon) et vérifier qu'un élément propre au patch est bien là. Les agents en parallèle partagent aussi le scratchpad : un sous-dossier et un port Chrome par agent.
- (27/11) Deux sessions ont codé le même lot QOL le même jour, en le prenant dans la liste « Reste à faire » (l'une sur `v2`, l'autre en patch v2.1.34) : résolu, mais 2 versions du même code. Avant de commencer un lot, marquer la ligne « en cours (session X) » dans ce fichier, commiter et pousser ; au démarrage, `ListAgents` montre les sessions ouvertes.
- (27/11) `push.cmd` fait `git push --all` + `--tags` : il pousse AUSSI les branches locales des autres sessions (ex. `patch-v2.1.34`, vide, préparée dans `.wt-master` et poussée par le push du lot QOL). Sans effet sur la prod, mais un tag local non voulu partirait aussi.
- (27/11) Deux agents qui codent en parallèle dans le même dossier : un `git add` de ses propres fichiers peut embarquer les lignes qu'un agent vient d'ajouter dans un fichier partagé (`en.ts`). Relire `git diff --cached` avant chaque commit.
- `lanceurs/publier-patch.cmd` envoie tout `master..v2` (la V3 en cours) : jamais pour un correctif de la version en ligne.
- (30/11, corrigé en v2.1.47) `make-sport.py` ne renomme plus l'album `paralympiques`. Images Valorant / LoL : hors `reillustrer.py` → nouveau nom + miniature + `VALORANT_FILE_OVERRIDE` / `LOL_FILE_OVERRIDE`. Les 4 gros thèmes demandent `pip install openpyxl requests pillow` et `PYTHONUTF8=1`.
- Un patch d'images : `public/art` de `.wt-master` ne contient que les nouvelles images, `r2-sync` n'envoie que celles-là (rien n'est retiré de R2).
- Faire `git fetch` avant de numéroter un patch : Tom avait pris v2.1.11 pendant la session.
- (26/11) Lanceur en arrière-plan : `cmd.exe //c "METTRE-EN-LIGNE-v2.X.Y.cmd"` peut répondre « n'est pas reconnu » (le dossier courant de cmd n'est pas `.wt-master`) → donner le chemin complet `C:\Users\Tom\Desktop\cardgamepriv\.wt-master\METTRE-EN-LIGNE-v2.X.Y.cmd` ; rien n'est touché dans ce cas.
- (26/11) Deux sessions dans `.wt-master` en même temps : une autre a basculé le dossier sur `patch-v2.1.31` juste avant la mise en ligne v2.1.30 → le lanceur s'arrête (« pas sur master »). Une seule session à la fois dans `.wt-master` ; sinon se prévenir (SendMessage) avant de changer de branche.
- (26/11) Lanceur en arrière-plan : `cmd.exe //c "METTRE-EN-LIGNE-v2.X.Y.cmd"` peut ne pas trouver le fichier (dossier de départ = racine) → donner le chemin complet `C:\Users\Tom\Desktop\cardgamepriv\.wt-master\METTRE-EN-LIGNE-v2.X.Y.cmd`.
- Après un patch : cherry-pick sur `v2` puis `git merge -s ours patch-v2.X.Y` sur `v2`.
- (27/11) Ne pas enchaîner le report et le `merge -s ours` dans une même commande derrière un `| tail` : le report avait échoué (v2 avait avancé) et la fusion « ours » est passée quand même ; rattrapé par cherry-pick juste après. Vérifier que les fichiers du patch sont sur `v2` avant la fusion.
- (27/11) Captures Playwright : le Chromium headless par défaut n'a pas de WebGPU et retombe en WebGL2 sans le dire ; lancer avec `channel="chromium"`. Le jeton du bot Discord n'est pas lisible par Claude : le bot n'envoie que du texte (`discordBot:prevenirEquipe`), les images passent par un lien GitHub.
- (27/11, ouvertures) Voir le jeu en 3D sans l'extension Chrome : le Chrome installé, lancé avec `--headless=new --remote-debugging-port=9333 --enable-unsafe-webgpu --user-data-dir=<dossier vierge>`, a bien WebGPU et affiche le jeu en démo (`npx vite --port 5199`) ; pilotage par un script Node sans dépendance (`.cache/retrousse-scene/cdp.mjs`, hors git). Ce passage a trouvé 3 défauts visibles que le typecheck et deux relectures n'avaient pas vus. Le serveur de dev répond en 30 s pendant un `tsc` ou une cuisson : la page reste sur « chargement… », recharger.
- (27/11, ouvertures) Un fichier écrit par un agent en fins de ligne Windows (`retrousse.mts`) : `git -c core.autocrlf=input add <fichier>` le range en LF dans le commit, puis supprimer le fichier et `git checkout HEAD -- <fichier>` pour l'avoir en LF sur le disque.
- (27/11, ouvertures) Session ouverte dans `.wt-master` qui code dans le dossier racine : une autre session y a commité au même moment (report du patch v2.1.33). Pas de casse cette fois (aucun fichier commun, commits l'un après l'autre), mais le garde-fou de la session surveille `master`, pas `v2` : `git fetch` et `git status` à la main avant chaque commit.
- (27/11, 17 h) Worktree `.wt-sachets/` RETIRÉ (désinscrit de git, branche locale `sachets-jeu` supprimée) ; reste un dossier vide `.wt-sachets` que Windows garde verrouillé : à effacer après redémarrage (`rmdir .wt-sachets`). Branche `sachets-autocollant` (locale + GitHub) gardée : à supprimer si Tom le veut. Ne pas lancer `git worktree prune`.
- Lanceurs `METTRE-EN-LIGNE-v2.X.Y.cmd` hors git : chacun n'a que les siens (v2.1.23 chez Tom, v2.1.12 chez Hugo). Prendre le plus récent connu. (26/11) Le modèle v2.1.23 a 2 ajouts à recopier chez Hugo : `set SAUVER=1` + `git diff --quiet master patch-v2.X.Y -- convex/ && set SAUVER=0` avant la fusion, puis la sauvegarde sous `if "%SAUVER%"=="1" ( … )` ; et `set BEBOU_NOTE=...` (résumé du MP du bot, sans accents). (v2.1.31, piste 4) modèle à jour : `METTRE-EN-LIGNE-v2.1.31.cmd`, sauvegarde seulement si `convex/schema.ts` ou `convex/migrations.ts` change.
- `.wt-master` de Hugo sans `public/art` (hors git) : le lanceur v2.1.10 crée un dossier vide (images servies par R2). Ne jamais y copier le `public/art` de la racine (images V3 → écraseraient celles des joueurs dans R2).
- (26/11) `METTRE-EN-LIGNE-v2.X.Y.cmd` s'arrête tout de suite (« Ce dossier n'est pas sur master ») si `.wt-master` est resté sur `patch-v2.X.Y` après la préparation : `git checkout master` (vérifier `master` = `origin/master`) avant de lancer.
- Lancer un lanceur de `.wt-master` avec son chemin complet : `cmd.exe //c "C:\…\.wt-master\METTRE-EN-LIGNE-v2.X.Y.cmd"` (sinon « n'est pas reconnu »). Encore arrivé le 26/11 (v2.1.29) en arrière-plan, alors que le même appel marchait au premier plan : ne rien lancer, refaire avec le chemin complet.
- (26/11, v2.1.29) `reillustrer.py` gère aussi les cartes de la couche Etoiles (`ETOILES_ADD` : Dofus, Summoners War…) : fichier nommé par l'id de la carte, puis `etoiles.ts` régénéré (dump-catalogue `--raw` + `make-etoiles.py`, ≈ 1 min). Nommer par le nom seul est risqué (« Leo » existe aussi en carte purgée). `popculture.ts` et `etoiles.ts` se régénèrent à l'identique (vérifié) : le diff ne doit toucher que les cartes visées.
- (26/11) Python sous Windows écrit les JSON en CRLF alors que les fichiers suivis sont en LF (diff de tout le fichier) : `reillustrer.py` écrit ses journaux en LF ; `pop-harvest.json` (écrit par `make-pop.py`) est à remettre en LF avant commit.
- Capture du calendrier sans la 3D (Chrome headless reste bloqué sur l'écran de chargement du jeu) : banc `.wt-master/.claude-tmp/avent.html` servi par `npm run dev`, puis `chrome --headless=new --screenshot`.
- Deux sessions dans le dossier racine en même temps : un commit de l'une peut embarquer les fichiers indexés de l'autre (arrivé le 26/11, annulé). Une seule session par dossier (arrivé aussi dans `.wt-master` le 26/11 : v2.1.18 construite par-dessus la v2.1.17 non publiée).
- La prod = déploiement Convex « dev » : lire avec `npx convex run …` sans `--prod` (`--prod` renvoie une base vide).
- `EN-COURS.md` a des fins de ligne Windows : un script qui découpe sur `
` ne retrouve plus les titres.
- (26/11) Mesurer l'I/O Convex par fonction : `npx convex logs --history 1000 --jsonl --success` (champ `usageStats.databaseIoReadBytes`) ; `insights` ne montre que les conflits. Une sauvegarde `convex export` coûte ≈ 82 Mo d'I/O (toute la base).
- (26/11) Écriture d'inventaire : toujours `rev: invRev()`, suppression par `dropInv`, jamais d'étoile ou de carte changée sur place (supprimer puis recréer) — le classement par différence (`convex/rankInc.ts`) et la copie locale gardée 30 jours (v2.1.31) en dépendent ; une migration qui supprime sans trace → monter `EPOCH` (`src/core/net/invStore.ts`).
- (26/11) Un déploiement Cloudflare Pages supprimé ne rend pas son alias de branche : redéployer la même branche donne un nom avec suffixe (`…-24xn`).
- `npm run check:images` contrôle les fichiers locaux, pas le site : sur un PC au `public/art` incomplet, vérifier l'adresse en ligne (réponse 200 de type image).
- Le quota gratuit Convex est partagé par tous les projets de l'équipe : le staging copie de la prod (`rafraichir-staging-v2.cmd`) doublait le stockage et a fait couper la prod (26/11). Vider une table : `npx convex import --deployment <staging> --table <t> --replace -y vide.jsonl`.
- Un `.gitattributes` non commité (eol=crlf) fait paraître tous les `.cmd` modifiés et bloque `git pull` (« Aborting ») : le mettre de côté le temps du pull (arrivé le 26/11).
- (26/11) Passer une consigne à l'autre : un fichier `.claude/annonces/AAAA-MM-JJ-pour-<hugo|tom|tous>-<sujet>.md` est rappelé au début de chaque session de la personne visée jusqu'à `node .claude/hooks/au-demarrage.mjs --vu <nom>` (suivi local dans `.git/`, pas commité). Ne marche qu'une fois le hook récupéré chez l'autre.
- (26/11) Lanceur Claude : une commande qui arrête des processus Chrome est refusée par le garde-fou de la session ; pour essayer sans toucher à la fenêtre ouverte : `node outils/lanceur/serveur.mjs --sans-fenetre` (port libre). Le serveur relit `index.html` à chaque requête, mais un changement de `serveur.mjs` demande de fermer la fenêtre, attendre 20 s et relancer.
- (26/11, v2.1.25) `npm run typecheck` ne vérifie PAS les tests de `convex/` ; la mise en ligne (`convex dev --once`) les vérifie avec `convex/tsconfig.json` et s'arrête sur la moindre erreur, après le tag et la sauvegarde (v2.1.25 perdue, numéro suivant). Avant de publier un patch qui touche `convex/` : `node node_modules/typescript/bin/tsc --noEmit -p convex/tsconfig.json`.
- (26/11) Dossier racine : `node_modules/.bin` vide → `npm run typecheck` répond « 'tsc' n'est pas reconnu » ; `npm install` le remet (fait le 26/11).
- (26/11) `v2` a ses `.cmd` normalisés, `master` les a encore en CRLF (jusqu'à la publication de v2.1.27) : reporter sur `v2` un patch de `master` qui touche un lanceur fait un conflit sur tout le fichier, sauf avec `git config merge.renormalize true` (posé tout seul par le hook de démarrage ; dans le doute : `git -c merge.renormalize=true cherry-pick …`).
