# Récap de la saison 0 (« Wrapped ») + saison figée à minuit — 30/11/2026

Demande de Tom (30/11 soir) : récap simple et visuel façon Spotify / YouTube / Deezer Wrapped à la première connexion,
revu depuis le profil ; saison 0 figée et saison 1 lancée à minuit. Décisions de Tom : montré **dès minuit** (classement
final), « jours de connexion » = **jours où le joueur a obtenu une carte**.

## Fait — EN LIGNE `v3.0.3` (30/11 21 h 17, `de05a93` ; code `ff6d0b4`)
- **Serveur** `convex/seasonRecap.ts` + table `seasonRecaps` (optionnelle, une ligne par joueur et saison, `seenAt`) :
  `build` (un joueur par passage : sa collection + sa ligne `rankRows`, rien qui charge le catalogue) puis `finish`
  (part des joueurs battus aux boosters, place en complétion) ; `mine` (lecture ponctuelle), `markSeen`.
  Lancé par `seasons.advance` à la clôture de `2026-11`. Recalcul à la main : `npx convex run seasonRecap:build '{"key":"2026-11"}'` (garde les « vu »).
- **Cron des saisons à l'heure pile** (`crons.hourly`, minute 0 UTC) : clôture à 0 h 00 de Paris (avant : n'importe quand entre 0 h et 1 h).
- **Contenu** (`src/core/seasonRecap.ts`) : rang final / joueurs classés, cartes gagnées, récompense (God pack), boosters
  ouverts + « plus que X % », jours joués + plus grosse journée + série, cartes différentes + % + place en complétion +
  thème favori, 6★ possédées (12 montrées en vraies cartes) + 5★ + Bébous secrets, plus belle carte, échanges.
- **Jeu** : `views/recap.ts` + `recap.css` (8 diapos, barres qui se remplissent `RECAP.diapo`, toucher gauche/droite,
  appui long = pause, Échap / retour), `recapOnce.ts` (une fois, après la visite V3, `?recap` pour tester), bouton
  « Récap saison 0 » au profil (sa ligne au-dessus des onglets), démo = récap tiré de la sauvegarde. Note FR + EN (Décembre 2026).

## v3.0.4 (30/11 21 h 43, `b60be3d`, publié par `publier-patch.cmd`, oui de Tom) — demandes de Hugo (Discord 21 h 22)
- **Saison 0 figée à 22 h** au lieu de minuit : `SEASON_CLOSE_AT['2026-11']` (`src/core/seasons.ts`) ; le cron horaire de
  22 h ferme la saison (classement recalculé, récompenses, récaps calculés dans la foulée) SANS ouvrir la suivante.
  Creux 22 h → minuit : rien ne compte. À 0 h, `status` voit « pas de saison ouverte, aucune pour ce mois » → lignes
  recalculées puis saison `2026-12` ouverte (points de départ = minuit). Test : `convex/seasons.test.ts` (gain du creux
  absent des deux saisons).
- Onglet Saison : compte à rebours jusqu'à la clôture avancée ; pendant le creux « La suivante démarre dans … » (`lb.nextSoon`).
- Note de patch : récap daté du 30 nov., « figé à 22 h, saison 1 à minuit ».
- **Succès d'albums : filtres** « En tête » (titre à moi, ou titre libre dont je mène la course `titleRace`) et « ♥ Je
  veux » (titres dont l'ensemble croise un album / une famille voulus, `wishFams`) — `views/succes.ts`.
- Vérifs : typecheck, `tsc -p convex`, `test:server` 430/430, `check:i18n` = 0. Filtres pas vus à l'écran par Claude.

## Vérifié (v3.0.3)
- `npm run typecheck`, `npx tsc -p convex --noEmit`, `npm run test:server` 430/430 (dont `convex/seasonRecap.test.ts` : clôture → récaps, lecture, vu, recalcul), `check:i18n` = 0.
- Démo en Chrome sans fenêtre (390 px) : diapos, cascade des 6★, résumé, bouton du profil. Illustrations absentes dans le worktree (cartes en « ? ») : rendu réel des 6★ pas vu.
- En ligne après `v3.0.3` : `seasonRecap:mine` répond, `recap-*.js` / `recapOnce-*.js` / `recap-*.css` servis (200).

## À vérifier par Tom
- À 0 h 05 : bouton « Récap saison 0 » sur ton profil, récap ouvert tout seul au rechargement ; Hugo et Bébou Magizz 1ers ex æquo.
- Au téléphone : défilement, toucher, 6★ avec leurs vraies images, résumé lisible.

## Reste
- [x] (01/12 0 h 02 : OK) Contrôle à minuit (sinon `seasonRecap:build` à la main, voir plus haut).
- Limite connue : `packOpens` gardés 2 jours → jours joués comptés par les dates de la collection (un jour sans carte nouvelle ni retirée échappe au compte).
- `v3.0.2` (autre session, 21 h 10) était partie SANS ce code alors que Git la compte : piège noté dans `EN-COURS.md`.
