# Relecture ultra du serveur V3 (30/11)

But : faire relire par `/code-review ultra` (agents dans le cloud, 1 essai gratuit) tout ce que la V3 change dans `convex/` **et** `src/core/`, contre la version en ligne (v2.1.63). On relit les deux dossiers ensemble : `convex/` importe beaucoup de `src/core/`, qui a aussi changé en V3. Relu seul, il mélangerait du code V3 et du code en ligne, et les agents signaleraient de faux bugs.

## Fait
- (18 h 20) Préparation : dossier à part `.wt-revue` ; `revue-base` (`fe8cacf`, poussée) = `v2` avec `convex/` + `src/core/` de `master` (v2.1.63) ; `revue-serveur` (`03b3478`, locale) = `v2`. 123 fichiers, 6 243 lignes.
- (≈ 18 h 30) Relecture lancée par Tom (`/ultrareview revue-base`, essai gratuit 1 sur 3), **terminée : 10 remarques** (7 « normal », 3 « nit »).
- Tom a dit « go » pour 1, 2, 3, 5, 6, puis « oui » pour 4, 7, 8, 9, 10. Corrigé dans `.wt-revue`, branche `fix-revue-v3` (partie d'`origin/v2`), **poussé directement sur `v2`** (avance rapide, pas de fusion) : `d1ec327` (1, 2, 3, 5, 6) puis `644a6cd` (4, 7, 8, 9, 10). `644a6cd` a été relu par un agent Sonnet indépendant : aucun bug réel.

## Les 10 remarques (numéros montrés à Tom ; fichier:ligne de la relecture → correction)
1. `convex/abo.ts:107` — `submitCard` supprime ou prend n'importe quel fichier `_storage` dont on lui donne l'id (photo de profil d'un autre…). Normal, sécurité. **Corrigée `d1ec327`** : `freshUpload` (abo.ts:106) = envoi de moins de 15 min, absent de `profileMedia` et de la carte d'un autre abonné ; sinon ni supprimé ni adopté.
2. `convex/packs.ts:429` — défis : un booster scellé d'avance (contenu déjà envoyé au client) comptait comme scellé « maintenant » → défi gagné d'avance. Normal, triche. **Corrigée `d1ec327`** (packs.ts:445, `pack.createdAt`). Effet joueur : après le départ d'un défi, le 1er booster ouvert de chaque sorte ne compte pas.
3. `src/core/packRegen.ts:40` (`convex/avent.ts:39`) — Avent sans plafond abonné (15 au lieu de 20). Normal. **Corrigée `d1ec327`**, puis passée à `regenOf` dans `644a6cd` (avent.ts:40).
4. `src/core/abo.ts:25` — fin d'abonnement / arrêt par l'équipe : recharge recalculée à 15 sur toute la période, jusqu'à 5 boosters perdus. Normal. **Corrigée `644a6cd`** : `regenOf` (src/core/abo.ts:34, par morceaux : 20 jusqu'à `subUntil`, 15 après) utilisé par TOUS les appels serveur ; `meView` (users.ts) envoie la réserve recalculée quand l'abonnement a fini depuis.
5. `convex/packs.ts:160` — boosters d'avance réservés, débités à l'ouverture : un retour au serveur V2 les ouvre gratuitement et laisse `packAhead` trop haut. Normal (« nit » à la vérif). **Corrigée en partie `d1ec327`** : `heldAhead` (packs.ts:54) recompte les vrais boosters d'avance avant un refus (prepareOne packs.ts:162, `debitPacks` games.ts:77, réserve d'événement comprise). **Reste** : un serveur V2 remis en ligne ouvre ces boosters gratuitement (au plus 1 par sorte et par joueur) ; impossible à empêcher depuis `v2`, il faudrait un patch `master`.
6. `convex/rappels.ts:53` — rappels « missions / cadeau » choisis sur `users.lastSeenAt`, que le battement n'écrit plus → push à des joueurs en jeu, oubli des partis. Normal. **Corrigée `d1ec327`** (+ compteur de lectures `644a6cd`) : table `presence`, nouvel index `presence.by_lastSeenAt` (schema.ts:948), rappels.ts:71 ; repli sur `users` si la table de présence est vide.
7. `convex/push.ts:53` — `streak` et `daily` forcés chez les joueurs V2 qui avaient tout décoché. Nit. **Corrigée `644a6cd`** (push.ts:44 : `[]` reste `[]`).
8. `convex/auctions.ts:173` — enchères ouvertes oubliées par `resyncRaritiesOpen` → carte rendue / donnée à l'ancienne étoile. Normal. **Corrigée `644a6cd`** (migrations.ts:263). Pas fait (comme pour le marché avant) : `remapCards` / `purgeCards` ne touchent ni enchères ni ventes du marché.
9. `convex/packs.ts:441` — boosters d'avance gardés pour toujours : au-delà de 300, `sealedAll` jamais « propre » → 3 relectures complètes de l'inventaire à chaque mise en ligne ; et cartes périmées dans ces boosters. Nit. **Corrigée `644a6cd`** : `fixSealed` (migrations.ts:104) corrige sur place les cartes des boosters scellés (étoiles, doublons, purge), jusqu'à 2 000 boosters.
10. `src/core/abo.ts:37` — erreurs de la carte Bebou en français seulement, cachées par `// i18n-ok`. Nit. **Corrigée `644a6cd`** : codes `abo.8` à `abo.12` (errFr.ts + en/errors.ts) ; abonnement.ts passe par `errMsg`.

Hors relecture, vu en corrigeant :
- `convex/dropShots.ts:67` — `attach` supprime n'importe quel fichier dont on lui donne l'id (même trou que le 1). **Déjà EN LIGNE** (`master`). **Pas corrigée** : patch v2.X.Y si Tom le veut.
- Relecture Sonnet de `644a6cd` : 5 remarques mineures. 2 écartées (réabonnement après coupure : `activate` calcule avec l'ancienne fin avant de la prolonger ; `scheduleReserveFull` : résultat identique), 1 corrigée (compteur de lectures des rappels), 2 laissées (booster vidé si TOUTES ses cartes sont purgées, quasi impossible ; `bebouCards` lue en entier à chaque envoi d'image, petite table).

## Vérifié
- `npm run typecheck` OK · `npx tsc -p convex --noEmit` OK · `npm run check:i18n` = 0.
- `npm run test:server` : 421 passent, **1 échec déjà là avant** : `catalogImports.test.ts` « bilan » (33 modules chargent le catalogue, max 32) ; mes imports n'en ajoutent aucun.
- Tests ajoutés : abo (fichier d'un autre, fin d'abonnement), challenges (booster d'avance), avent (abonné), packsAhead (compteur recompté), pushRappels (présence, tout décoché), retri (enchères), auditA808 + coutIO (boosters scellés corrigés, tampon posé).

## À vérifier par Tom
- Défi avec de vrais boosters sur le lien V3 : le 1er booster de chaque sorte après le départ ne compte pas (**accepté par Tom, 30/11**).

## Reste
- [ ] Lien V3 + staging (déploie l'index `presence.by_lastSeenAt`) : dossier racine à jour (`git pull --rebase --autostash`), puis `cmd.exe //c "C:\Users\Tom\Desktop\cardgamepriv\lanceurs\mettre-en-ligne-v2.cmd" < /dev/null`, lire `logs\`. Aucune migration nouvelle : `fixSealed` et les enchères passent dans les migrations déjà lancées par les lanceurs.
- [x] `catalogImports.test.ts` : seuil 32 → 33 (`lanceurAdmin.ts`, patch v2.1.63, fonctions internes de l'équipe), `67f22ae`, 4 tests OK.
- [ ] `dropShots.attach` : patch prod (Tom : oui, 30/11) — Tom lance `/patch` ; mise en ligne seulement après son accord.
- [x] Ménage (accord de Tom) : `.wt-revue` retiré, `revue-base`, `revue-serveur`, `fix-revue-v3` supprimées (aussi sur GitHub).
