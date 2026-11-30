# Sortie de la V3 — « MAJ de Noël », lundi 30/11/2026 à 22 h

Demande de Tom (30/11, 17 h 25) : bloquer le site de 20 h à 22 h avec « SORTIE DE LA MAJ NOËL », le Pack Télé (booster 1 semaine, principe et taux), la musique et la neige du calendrier, les grands points de la V3 (nouveaux boosters, nouveaux succès, titres uniques d'albums avec Marvel MCU en exemple).

## Fait
- **v2.1.60 (version en ligne)** : écran de sortie (`src/game/views/launch.ts`, `src/game/launch.css`, textes FR + EN `game.views.launch.ts`) — compte à rebours, Pack Télé (règles + tableau des taux par carte, normal / Télé, recopiés de `dropRates.ts` de la V3 et vérifiés), nouveaux boosters (6 sachets aux teintes des thèmes), nouveaux succès (5 niveaux), titre unique « Avenger » (Marvel MCU, insigne du labo 048), « Et aussi » ; neige (immobile si animations réduites) ; musique de l'Avent (`aventMusic.ts`, bouton Musique, démarre au premier toucher) ; pendant la pause, une nouvelle version du site recharge la page seule (une fois par version) ; à 22 h : « C'est ouvert », l'écran s'efface. Équipe : passe l'écran (« Accès équipe »).
- `convex/launch.ts` : `launch:planLaunch { from, at }` programme `setLaunch` (pause automatique). Note de patch FR + EN « Ce soir 22 h ».
- Reporté sur `v2` (cherry-pick + `merge -s ours`), identique : l'écran reste le même une fois la V3 en ligne.
- **V3 (`v2`)** : annonce « 🎄 Version 3 : la mise à jour de Noël » mise en avant, `ANNOUNCE_ID = v3-0-2026-11-30` : la page des mises à jour s'ouvre une fois chez chacun après l'écran (`7f556f8`).
- **V3 (`v2`) — tour des nouveautés V3** (demande de Tom, 18 h) : d'office une fois par compte, après l'écran de sortie, à son rythme (bouton « Suivant ») ; 12 étapes qui montrent ET expliquent : Pack Télé et sa réserve, sachets par thème, succès à 5 niveaux (« Encaisser »), ouvertures à gagner (« L'utiliser »), titres uniques (le curseur ouvre « Succès d'albums »), Marché Acheter / Vendre + enchères / Mon activité + ♥ envies, amis + « Défier », Avent du 01/12, fin sur les mises à jour. Remplace le tour V2. Champ optionnel `users.v3TourSeenAt` (schéma : la sauvegarde de `publier-patch.cmd` couvre), `users:markV3TourSeen`, `admin:resetV3Tour '{"name":"…"}'` pour le rejouer, `?tourv3` en démo (`cb5ecc6`). Rejoué en entier en démo (390 px), 0 erreur.
- `package.json` / `package-lock.json` : dépendance `@typescript/typescript-linux-x64` ajoutée par erreur (Linux seulement, utilisée nulle part) annulée — le dossier racine est propre pour `publier-patch.cmd`.

## Vérifié
- v2.1.60 (`master`) : typecheck 0, `tsc -p convex` 0, `check:i18n` 0, `test:server` 52 fichiers / 328 tests ; rendu 390 px et 1 280 px (Chrome sans fenêtre), passage à zéro → écran retiré, jeu débloqué, toast « joyeux Noël » ; taux affichés = calcul sur `dropRates.ts` de la V3 ; en ligne : `version.json` = `376837c`, tâche Convex `setLaunch` en attente pour 20:00 (heure de Paris), ouverture à 22:00.
- V3 (`v2`, `cb5ecc6`) : typecheck 0, `tsc -p convex` 0, `check:i18n` 0, `test:server` 67 fichiers / 408 tests (+ test du tour V3 dans `launch.test.ts`) ; tour joué en entier en démo `?tourv3` (390 px) : 12 étapes, onglets touchés par le curseur, fin sur `#/maj`, 0 erreur.

## Pièges rencontrés
- Une autre session publiait v2.1.61 en même temps : `master` pris par `.wt-admin` → patch rebasé sur v2.1.61, `merge -s ours` refait sur `v2`. Les numéros sautent (60 publié après 61).
- Vite lancé depuis la racine surveille `.claude-tmp/` : un profil Chrome rangé là le bloque (« chargement… » sans fin) → profil Chrome dans le dossier temporaire de la session.
- Chrome sans fenêtre déclare « animations réduites » : la neige y est immobile (voulu), forcer `matchMedia` pour la voir bouger.

## Déroulé de la soirée
| Heure | Quoi | Qui |
|---|---|---|
| ≈ 18 h | v2.1.60 en ligne, puis `npx convex run launch:planLaunch '{"from":"2026-11-30T20:00:00+01:00","at":"2026-11-30T22:00:00+01:00"}'` | Claude (Tom a dit oui) |
| avant 20 h 30 | cartes Télé sur `v2` (annonce `.claude/annonces/2026-11-30-pour-hugo-pack-tele.md`) | Hugo + son Claude |
| 20 h | pause automatique : écran de sortie chez tous les joueurs, l'équipe passe | Convex |
| ≈ 20 h 30 | **V3 en prod** : `lanceurs/publier-patch.cmd` (envoie `master..v2`, tape PUBLIER, sauvegarde comprise). Arbre git propre exigé dans le dossier racine | Tom ou Hugo (« je publie la V3 ? » → oui) |
| après | créer l'événement « Pack Télé » dans `/admin/` (30/11 22 h → 07/12 22 h, teinte Télé `#8d919b`), vérifier boutique / fiche / ouverture avec un compte équipe | Hugo |
| 22 h | ouverture : écran effacé, annonce V3 ouverte une fois, Pack Télé ouvrable | automatique |

## Si ça déborde
- Repousser l'ouverture : `npx convex run launch:setLaunch '{"at":"2026-11-30T22:30:00+01:00"}'` (l'écran suit tout seul).
- Ouvrir tout de suite / annuler la pause : `npx convex run launch:setLaunch '{"at":null}'`. Avant 20 h, annuler la pause programmée : tableau de bord Convex → Schedules.
- La V3 n'est pas partie à 22 h : l'écran s'efface sur la V2, rien de cassé ; publier la V3 plus tard (la pastille « Mise à jour disponible » fera recharger).

## À vérifier par Tom
- Au téléphone vers 20 h (compte non-équipe ou navigation privée) : l'écran, la musique au premier toucher, la neige, le texte du Pack Télé.
- Après 22 h : le tour V3 se joue une fois (compte non-équipe), puis la page des mises à jour ; le Pack Télé est dans la boutique. Pour le revoir sur ton compte : `npx convex run admin:resetV3Tour '{"name":"<pseudo>"}'`.

## Reste
- [x] Hugo : cartes Télé — pas prêtes (scrap lent) ; Tom : V3 sans elles, Pack Télé vide « BIENTÔT »
- [x] V3 en prod : `v3.0.0` 20 h 28, `v3.0.1` 20 h 54, `v3.0.2` 21 h 10 (oui de Tom à chaque fois)
- [x] (30/11, tri avec Hugo) Événement « Pack Télé » 30/11 22 h → 07/12 22 h dans `/admin/` (Hugo) SANS contenu ; ajouter les albums Télé quand ils sont prêts (l'annonce part à ce moment-là)
- [x] (30/11, tri avec Hugo) Le texte « Pack Télé » de l'écran et des notes suppose ces dates : si l'événement change, corriger `launch.tvD` / la note V3
- [ ] Après la soirée : coût Convex à remesurer (`cout-convex.mjs`), `METTRE-EN-LIGNE-v2.1.60.cmd` reste dans `.wt-master` (non suivi)

## Soirée, session de Tom : retours intégrés puis V3 en prod (18 h 25 → 21 h 15)
**Fait** (5 agents en worktrees + Claude ; tout sur `v2` puis en prod) :
- Profil : panneaux Activité / Collection / Raretés / Univers et « Les autres » retirés ; onglets Tableau · Collection · **Amis** (amis acceptés seulement) · Activité · Classement · **Paramètres** (langue, son, vibrations, notifications, hors connexion, compte) ; haut (bannière → onglets) séparé du contenu, marges `--pf-pad` 16 / 24 px, fond débloqué sur les côtés.
- En-tête : « Amis » retiré (pastille des demandes sur l'avatar), « Abonnement » écrit avec néon si non abonné, FR | EN retiré une fois connecté. Abonnement : « Payer 5 € avec Wero » = lien de partage décodé du QR de Tom (`WERO_LINK`), QR sans nom sur PC (`public/wero-qr.png`), numéro copiable en repli, `format-detection`.
- Badges : 1 000 boosters = 3 sachets ; Radiant, Challenger, Maître des Cieux (parchemin SW), Requiem, volley, Pilier (katanas), Hokage (Konoha), Monarque (dagues), agitos. Insignes des 83 titres sortis du labo : `src/game/titleBadges.ts`.
- Succès d'albums : insigne, « Complète l'album X en premier », %, meneur parmi tous (`convex/titleRace.ts`, table `titleRace`, tenue par le cron du classement sans relire de collection ; 1er passage = remplissage complet ; lecture SANS jeton — le jeton faisait refuser la lecture). Succès classiques au même dessin ; les deux onglets triés du plus accompli au moins.
- Boutique / cartes : halo de la vitrine et lueur de la roue = teinte du sachet (`sachetGlow`) ; dos « Bébou » droit ; illustration 3D +15 % (`ART_GAIN`, cadre inchangé) ; booster du moment SANS cartes possible (« BIENTÔT », ouverture refusée, réserve qui se remplit, annonce à l'ajout des cartes) ; « Mes enchères de la semaine » dans Mon activité ; éclats `op-fly` (glace, étoile) qui s'écartent (`@property --r` retiré).
**Vérifié** : typecheck, `tsc -p convex`, `check:i18n` à 0 ; `test:server` 69 fichiers / 426 tests ; prod : 83 meneurs calculés, lecture avec jeton acceptée ; 3 publications « OK », MP du bot « Hugo : envoyé ».
**À vérifier par Tom** (rien vu à l'écran par Claude pour : meneur en ligne, tri, halo, enchères de la semaine, éclats, Wero, dos, +15 %) : au téléphone après rechargement. `ART_GAIN` réglable (1,08 / 1,25).
**Pièges** : `publier-patch.cmd` + `printf` : `set /p` ne lit que la 1re ligne d'un bloc → envoyer « PUBLIER » après « Downloaded snapshot export » (1re tentative annulée, sauvegarde en double). `publier-patch.cmd` emporte TOUT ce qui est poussé pendant qu'il tourne : `v3.0.2` a emporté `ff6d0b4` (récap saison 0, autre session). Un Chrome d'agent dont le profil est dans le worktree empêche de le supprimer (`.wt-nav`, `.wt-profil2` restent sur le disque). Le cron du classement passe toutes les 30 min (pas 10).

## Demandes de Hugo avant l’ouverture (30/11 soir, `14e8be8`, EN LIGNE en v3.0.1)
**Fait** : étoiles Warcraft (24 cartes) + Tarou Sakamoto 6★, Hélène → Vereesa Coursevent (base `Etoiles-8.xlsx` + régénération ; Outer Wilds était déjà 5★) ; musiques 6★ de 21 jeux + opening Sakamoto Days ; « Demander » : choix du doublon donné, envies d’abord (`deals.giveOptions`) ; marché 30 places, 50 abonnés et admins (`marketCapOf`, `users.marketCap`) ; ×5 / ×10 « Direct 4★ » : boosters sautés crédités en un appel (`creditMany`) ; saison 0 : ex æquo par ids (`SEASON_TIES`).
**Vérifié** (avant publication) : typecheck, `tsc -p convex`, `check:i18n`, `test:server` 69 fichiers / 426 tests (1 ignoré), `test:rolls`, build. v3.0.1 : tag posé, version servie `d0ac816` qui contient `14e8be8` (publication non lancée par la session de Hugo).
**À vérifier** : en jeu (cases dans EN-COURS) ; rendu et musiques ni vus ni écoutés. L’onglet de la saison en cours n’affiche pas l’ex æquo (seul le classement figé le fait).
**Piège** : la v3.0.0 est partie quelques instants avant le push de ces changements → v3.0.1. Plusieurs sessions poussaient sur `v2` : travail fait dans un dossier à part (`.wt-lot`, supprimé).
