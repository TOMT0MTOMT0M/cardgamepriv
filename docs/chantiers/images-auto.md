# Réparateur d'images automatique (30/11/2026, Tom + Claude) — patch v2.1.57

Demande de Tom : « l'outil de report des mauvaises images → un agent sur mes crédits API analyse ce qui ne va pas, trouve une autre image en apprenant de ses erreurs (mémoire intelligente) et remplace tout seul, sans mon aide ». Décisions de Tom : sur **Convex** (24 h/24) ; s'il **doute**, il ne touche à rien et envoie un MP ; **pas de plafond** fixé par nous, mais jamais bloqué ni de dépense pour rien (plafonds facultatifs prêts : `IMGFIX_MAX_COST_DAY` / `_MONTH`, non posés).

## Fait — EN LIGNE le 30/11 ≈ 17 h 10
- Tag `v2.1.57` (`c247534`), sauvegarde `avant-patch-v2.1.57-2026-11-30-1706.zip` ; sur `v2` : `8897dac` + ours `bae89e2`.
- `convex/imageAgent.ts` (file `imageJobs`, un passage à la fois, bail 10 min, mémoire `imageLessons` avec 13 leçons de départ, remplacements `imageFixes` dont « proposée », état `imageAgent`, tâche de 15 min) ; `convex/imageAgentRun.ts` (Node : Opus 5.5 + outils Commons / pages Wikipédia, Fandom, Liquipedia, web / recherche web ≤ 4 / regarder ≤ 16 images, contrôle indépendant JSON, recadrage `sharp`, R2 `art/auto/`, index `art/auto/fixes-<déploiement>.json`, MP du bot) ; `convex/imageAgentHttp.ts` (fiche signée : Publier, Annuler, Réessayer, Valider, Relancer ; journal avec mémoire, leçons supprimables).
- Publication auto seulement si contrôle OK + confiance ≥ 75 % + source reconnue (Wikimedia, Wikipédia, Liquipedia, Deezer, Apple, Steam, IGDB, TMDB) ; sinon proposée à Tom. Un joueur ne peut pas créer de leçon générale.
- Garde-fous : 4 passages et 2 remplacements par carte, 8 fiches / joueur / jour, 40 passages / jour ; coût compté après chaque appel ; appels bornés (action ≤ 10 min) ; crédits / clé → pause générale, reprise seule ; web public seulement (DNS vérifié à la connexion) ; Fandom (refus des robots) respecté ; sets écrits à la main → humains sans appel API.
- Jeu : `src/core/art/autoFix.ts`, `src/game/autoFixLoad.ts` (index R2, aucune lecture Convex), `themesCore` / `cardData` ; bouton 🖼 envoie l'image vue ; note FR + EN.
- Clés : AGENT_CLAUDE_KEY (donnée par Tom dans la session, ajoutée à `.env.local` racine) + R2 posées en prod (`wry-chicken-825`) et staging (`good-gull-939`) par `scripts/images-auto-cles.mjs`.
- 5 signalements d'avant le patch mis en file (import `imageJobs`) et traités : Lac Tanganyika ✅ (photo NASA HD), Malia Tate ✅ (actrice Shelley Hennig ; l'ancienne image montrait Derek Hale), Don Eladio 🟡 proposée (TVmaze), Dark Horse 🤔 (bonne pochette d'Amanda Marshall en 316 px seulement), Vincent Vega 🤔 (pas d'image libre du personnage) — 0,56 $ en tout, MP envoyés à Tom.

## Vérifié
- `typecheck`, `tsc -p convex`, `check:i18n` = 0, `test:server` master 51 fichiers / 325 tests, v2 66 / 405 ; essai à blanc des outils sur le vrai web (`scripts/images-auto-essai.mts`) ; relecture indépendante (agent Opus, 17 remarques, 16 corrigées).
- En prod : action Node chargée (`sharp`, SDK, R2), pages 403 sans signature, index servi en JSON par le site, 5 vrais passages, MP « TOM : envoyé », 2 images vues à l'œil (nettes, bien cadrées).

## À vérifier par Tom
- Les MP du bot : garder ou annuler Malia Tate (actrice hors rôle), publier ou non Don Eladio, décider Vincent Vega et Dark Horse.
- Au jeu : Lac Tanganyika et Malia Tate montrent la nouvelle image (après rechargement).
- **Renouveler la clé API** (passée en clair dans la session), la remettre dans `.env.local`, puis `node .wt-master/scripts/images-auto-cles.mjs prod` (et sans `prod` pour le staging) depuis la racine.

## 02/12 (Hugo + Claude) — « Réparer à la main » dans le lanceur (`fd2d070`, `v2`, aucun patch)
- **Fait** : bouton « ✍ Réparer à la main » sur les fiches du réparateur (À décider, Remplacées, Historique) → même tiroir que les 6★ tirés (lien ou photo, aperçu, Valider) → `cardFixes` → prochain patch (`images-validees.mjs` + `reillustrer.py` : nouveau fichier, qui passe devant le remplacement du bot). Étiquette « image à la main proposée / validée » sur la fiche. Pas de Convex touché : `outils/lanceur/serveur.mjs` lit `cardFixes` par `convex data` (vue `manuels`, 60 s) et garde l'adresse d'aperçu des envois dans `.claude-tmp/lanceur-apercus.json` (sinon lien d'origine).
- **Vérifié** : `node --check` serveur, syntaxe du script de la page, serveur d'essai `--sans-fenetre` : vue `manuels` lue (`{}`, aucune ligne ouverte), 25 fiches du bot. Pas de navigateur : rendu non vu.
- **À vérifier (Hugo)** : lanceur → Admin → Réparateur → « Réparer à la main » ouvre le tiroir ; envoyer un lien, valider, l'étiquette apparaît. Si « rouvre le lanceur » : le faire une fois.
- Piège : l'image du bot reste en ligne jusqu'au patch (« Remettre l'ancienne » pour la retirer tout de suite).

## Reste
- [x] (30/11, tri avec Hugo) Lien V3 : `lanceurs\mettre-en-ligne-v2.cmd` quand le dossier racine est propre.
- [ ] Captures Discord des tirages (`dropShots.ts`, `packs.ts`) : lire aussi les images corrigées.
- [ ] Intégrer les remplacements confirmés au catalogue lors d'un patch d'images (`reillustrer.py`), pour vider l'index.
