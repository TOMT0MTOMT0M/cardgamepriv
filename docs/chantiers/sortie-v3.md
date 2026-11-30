# Sortie de la V3 — « MAJ de Noël », lundi 30/11/2026 à 22 h

Demande de Tom (30/11, 17 h 25) : bloquer le site de 20 h à 22 h avec « SORTIE DE LA MAJ NOËL », le Pack Télé (booster 1 semaine, principe et taux), la musique et la neige du calendrier, les grands points de la V3 (nouveaux boosters, nouveaux succès, titres uniques d'albums avec Marvel MCU en exemple).

## Fait
- **v2.1.60 (version en ligne)** : écran de sortie (`src/game/views/launch.ts`, `src/game/launch.css`, textes FR + EN `game.views.launch.ts`) — compte à rebours, Pack Télé (règles + tableau des taux par carte, normal / Télé, recopiés de `dropRates.ts` de la V3 et vérifiés), nouveaux boosters (6 sachets aux teintes des thèmes), nouveaux succès (5 niveaux), titre unique « Avenger » (Marvel MCU, insigne du labo 048), « Et aussi » ; neige (immobile si animations réduites) ; musique de l'Avent (`aventMusic.ts`, bouton Musique, démarre au premier toucher) ; pendant la pause, une nouvelle version du site recharge la page seule (une fois par version) ; à 22 h : « C'est ouvert », l'écran s'efface. Équipe : passe l'écran (« Accès équipe »).
- `convex/launch.ts` : `launch:planLaunch { from, at }` programme `setLaunch` (pause automatique). Note de patch FR + EN « Ce soir 22 h ».
- Reporté sur `v2` (cherry-pick + `merge -s ours`), identique : l'écran reste le même une fois la V3 en ligne.
- **V3 (`v2`)** : annonce « 🎄 Version 3 : la mise à jour de Noël » mise en avant, `ANNOUNCE_ID = v3-0-2026-11-30` : la page des mises à jour s'ouvre une fois chez chacun après l'écran (`7f556f8`).
- **V3 (`v2`) — tour des nouveautés V3** (demande de Tom, 18 h) : d'office une fois par compte, après l'écran de sortie, à son rythme (bouton « Suivant ») ; 12 étapes qui montrent ET expliquent : Pack Télé et sa réserve, sachets par thème, succès à 5 niveaux (« Encaisser »), ouvertures à gagner (« L'utiliser »), titres uniques (le curseur ouvre « Succès d'albums »), Marché Acheter / Vendre + enchères / Mon activité + ♥ envies, amis + « Défier », Avent du 01/12, fin sur les mises à jour. Remplace le tour V2. Champ optionnel `users.v3TourSeenAt` (schéma : la sauvegarde de `publier-patch.cmd` couvre), `users:markV3TourSeen`, `admin:resetV3Tour '{"name":"…"}'` pour le rejouer, `?tourv3` en démo (`cb5ecc6`). Rejoué en entier en démo (390 px), 0 erreur.
- `package.json` / `package-lock.json` : dépendance `@typescript/typescript-linux-x64` ajoutée par erreur (Linux seulement, utilisée nulle part) annulée — le dossier racine est propre pour `publier-patch.cmd`.
- Vérifié : typecheck 0, `tsc -p convex` 0, `check:i18n` 0, `test:server` 52 fichiers / 328 tests ; rendu 390 px et 1 280 px (Chrome sans fenêtre), passage à zéro → écran retiré, jeu débloqué, toast « joyeux Noël ».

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
