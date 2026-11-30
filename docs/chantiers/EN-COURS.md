# En cours — fichier de passation

Lu au début de chaque session (règle de CLAUDE.md), réécrit à la fin par `/cr`. Une page max.
_Mis à jour : 01/12/2026, /cr (Hugo : **v3.0.8 et v3.0.9 EN LIGNE**, dernier code `f8ba755`, master `6f2732f` ; saison 1 ouverte et contrôlée ; « Reste à faire » et chantiers triés, anciens dans `archive/` ; audit de cohérence appliqué ; taux baissés, vus avec Tom)._

## Chantiers ouverts

_Archivé le 30/11 : lignes déjà en ligne ou terminées dans `archive/chantiers-30-11.md`._

| Qui | Dossier / branche | Chantier | État |
|---|---|---|---|
| Hugo + Claude | racine / `v2` → `master` (`v3.0.8`, `v3.0.9`) | Télé + stickers Katowice ; audit de cohérence et taux de drop | EN LIGNE le 01/12 0 h 35 (`f8ba755`) — `v3.0.8.md`, `v3.0.9.md`, `coherence-01-12.md` |
| Hugo + Claude | racine / `v2` | contenu : oublis lots 5 à 7, cohérence, images, licences | voir « Reste à faire » — `oublis.md`, `coherence-themes.md`, `licences.md` |
| Tom + Claude | racine / `v2` | 3 ouvertures à coder (Pression, Cône, Fatigue) | choisies, pas commencées — `ouvertures-propositions.md` |
| Tom + Claude | en ligne (`v3.0.3`, `v3.0.4`) | récap et saison 0 | saison 1 ouverte à 0 h, contrôlée — `recap-saison-0.md` |
| Tom + Claude | en ligne (`v2.1.57`) | réparateur d'images automatique | 4 images à trancher, clé API à renouveler — `images-auto.md` |
| Tom + Claude | racine / `v2` | agent Claude, lanceur pleine page | attend la clé ; lanceur à relancer chez Tom — `agent-claude.md`, `outils-lanceur.md` |

## Reste à faire

_Tri complet avec Hugo le 30/11 à 23 h (36 points, un par un). L'ancienne liste, cases cochées et détails compris : `archive/reste-a-faire-30-11.md`._

### Au 01/12
- [x] (01/12 0 h 02, Claude) Saison 1 ouverte par le cron (`2026-12`, 0 h 00 min 49), `seasons:status` `rollover: false`, saison 0 close à 22 h (28 récompensés), 37 récaps
- [x] (01/12, Hugo : « tout est bon pour la saison 1 ») **Au réveil le 01/12** : God pack du 1er de la saison 0 (Hugo + Bébou Magizz ex æquo) et sa séquence ; onglet Événement cliquable sans recharger ; Avent, 1re case ouverte en vrai ; Forge « Rendement plein : encore 3 000 pièces », calendrier jour 1 = 250 ; plus d'onglet Contrats, `#/contrats` → Forge, mission « contrat » de la semaine « à récupérer » ; récap « N doublons · à forger ou à échanger »

### Jeu (V3)
- [ ] Coder les 3 ouvertures choisies par Tom : **Pression, Cône, Fatigue** (`ouvertures-propositions.md` ; succès `world-150`, `full-15`, `streak-21`), puis note « ouvertures » FR + EN quand les 5 sont là
- [ ] Cosmétiques à créer : titres niveau 5, cadre 30 000 cartes, fond 25 000 doublons, badge 365 jours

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
- [ ] 46 oublis à créer (`donnees/coherence/OUBLIS-48.xlsx`, Tristesse et Colère déjà en attente) : images à trouver ; taux à remesurer vers le 08/12
- [ ] Cohérence restante : intrus sans album, règles à trancher (cétacés, francophones non français, Ford Europe) — `coherence-themes.md` ; esport, titres et albums de musique pas relus
- [ ] Images fausses (Hugo, au fil des tirages) : onglet IMAGES de `donnees/coherence/COHERENCE-30-11.xlsx` (950) ; d'abord Peter Müller et Pogačar (6★), puis Donatello, Michelangelo, Max Mayfield, Boromir, Nick Wilde
- [ ] ≈ 70 nouvelles 6★ Pop / Gaming sans musique (Hugo : plus tard)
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
- [ ] Coût Convex à remesurer après la V3 (`cout-convex.mjs`) : fonctions à suivre et valeurs attendues dans l'archive, `convex-quota.md`
- [ ] Code des contrats à supprimer (`convex/contracts.ts` et ses appels)

## Vérifs à relancer
- `npm run typecheck` · `npm run test:server`
- Ouvertures (dès que `scripts/bake-tear/`, `src/core/tearBake*.ts` ou `bakeInterp.ts` change) : `node .cache/bake-ref/nonreg.mjs` (Déchirure recuite identique à l'octet ; le script vit dans `.cache/`, voir `ouvertures.md` s'il a disparu) · après `npm run bake:retrousse` : `npx esbuild scripts/bake-tear/check.mts --bundle --platform=node --format=esm --outfile=.cache/bake-check.mjs && node .cache/bake-check.mjs` (2 seuils d'étirement en échec connus) · `npm run check:i18n` · `npm run test:sound` (livre `ouvertures`) · voir une ouverture en démo : outils `.claude-tmp/outils-ouvertures/LISEZMOI.md` (`icecap.mjs`, `starcap.mjs`, `exitcap.mjs`, `fps.mjs`)

## Pièges connus
- (01/12, v3.0.9) Depuis la V3, un patch prod part par `lanceurs\publier-patch.cmd` (`master..v2`), numéro puis PUBLIER donnés par `< fichier` (`printf '3.0.X
PUBLIER

'`) et `BEBOU_NOTE` exporté ; le skill `/patch` parle encore de v2.X.Y. `convex/_generated` modifié après = fins de ligne, `git checkout`.
- (01/12, étoiles) Une carte déjà remboursée dont la jumelle baisse repasse en transfert (`make-etoiles.py`) : la mettre dans `NO_REMAP`. Empreinte `coutBoosters.test.ts` à changer à chaque changement d'étoiles. `dump-catalogue` : refaire l'esbuild APRÈS `make-etoiles.py`, sinon il relit l'ancien catalogue.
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
