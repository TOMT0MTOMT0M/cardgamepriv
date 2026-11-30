# Chantier Télé + patchs v3.0.5 → v3.0.7 (Hugo + Claude, 30/11/2026)

## Fait
- **Récolte** `scripts/tele/` (Wikipédia, Wikidata, Commons, TVmaze, Dailymotion, Openverse, Deezer ; ≈ 10 requêtes/min chez Wikimedia) : mode d'emploi `donnees/tele/LISEZ-MOI.md`.
- **v3.0.5** (`b94904f`, 21 h 49) : 717 cartes `pop-tele-…`, groupe « Télé » de la Pop, 12 albums, 74 × 6★ plein cadre. Événement « Télé » (`group:tele`) lancé à 22 h, fin 07/12 22 h.
- **v3.0.6** (`3d95e56`) : réserve et durée du booster du moment dans l'en-tête (bandeau retiré), podium d'une saison passée au vrai rang (ex æquo), `abo:cliActivate` (Tom et Hugo : 12 mois, hors note de patch).
- **v3.0.7** (`055b4e4`) : choix de la carte reçue (`deals.getOptions`, `chooseGet`) et « Composer moi-même » ; couleur du pseudo, cadrage photo / bannière (`cosmetics.nameColor`, `avatarPos`, `bannerPos`) ; couleur du profil autour des boutons et de la vitrine ; récap dans Classement › Saison ; gros tirages continus ; notes de patch par type ; musiques des 6★ Télé ; « J'ai payé » jamais grisé.
- Bébou Magizz (saison 0) : récompenses de 1er bien reçues (God pack ouvert à 22 h 04, compteurs OK) ; seul l'affichage du podium était faux.

## Vérifié
typecheck, `tsc -p convex`, `test:server` 431, `check:i18n` 0 ; catalogue avant / après : 0 carte perdue, 0 nom, étoile ou numéro changé ; démo (360 → 1280 px).

## À vérifier par Tom ou Hugo
- En jeu : en-tête du téléphone, bouton récap, cadrage au pincement, échanges, rendu des cartes Télé.
- Musiques doutées : Fort Boyard (reprise), C'est pas sorcier (Boogie Body), Drucker (reprise), Intervilles (Shanana).

## Reste
- [ ] 19 cartes 4★ / 5★ sans image : `donnees/tele/EN-ATTENTE.md`.
- [ ] Musiques de téléréalité : Hugo au cas par cas (pas de musique de repli).
- [x] (30/11, tri avec Hugo) Bébou Magizz : activer l'abonnement si payé ; destinataire Wero vide dans l'admin.
- [ ] Séries de fiction télé françaises prévues et pas faites : Nos chers voisins, Soda, Ici tout commence, Demain nous appartient (bloc « Séries TV »).
- [x] (30/11, sur `v2`) TPMP est rangé dans « Info & journalistes » (devrait être « Émissions & magazines »).
- [x] (30/11, sur `v2`) Titres coupés en 6★ : Incroyable Talent, TPMP, Cauchemar en cuisine (image horizontale).

## Pièges
- Avant de publier, `npx convex run seasons:status` (ou toute lecture qui dépend du nouveau code) dit si une autre publication est en cours : le tag n'arrive qu'à la fin.
- `.wt-master` local en retard : `git -C .wt-master merge --ff-only origin/master` avant `publier-patch.cmd` ; `convex/_generated` modifié = fins de ligne.
- Heredoc Bash : les `\b` et les apostrophes se perdent, écrire les scripts avec Write.

## Le booster d'événement (Tom, 30/11 ; en ligne)
- 1 semaine (7 jours par défaut dans `/admin/` → Événements ; bouton « 1 semaine ») ; **un événement par mois**, la Télé est le premier.
- 1 booster offert par heure, réserve de 3 ; **5 pour les abonnés et les 2 admins** (`isAdmin` : Tom et Hugo), `eventCapOf` dans `src/core/events.ts`.
- Prix : 2 500 pièces = 10 × un booster (`EVENT_PACK_PRICE`), achat un par un.
- **Taux propres** (`EVENT_SLOT_WEIGHTS` / `EVENT_GUARANTEED_WEIGHTS`, `src/core/dropRates.ts`) — part des cartes tirées :

  | | 6★ Mythique | 5★ Légendaire | 4★ Épique | 3★ | 2★ | 1★ |
  |---|---|---|---|---|---|---|
  | booster normal | 0,5 % | 2 % | 7 % | 22,3 % | 21,6 % | 46,6 % |
  | **booster d'événement** | **2 %** | **4 %** | **10 %** | 23,4 % | 21,6 % | 39 % |

  Au moins une 6★ dans ≈ 1 booster sur 10 (au lieu de 1 sur 40), une 5★ ou mieux dans ≈ 1 sur 4. Pity, god pack : inchangés. La fiche du booster affiche ces taux toute seule (`packTrueOdds`).

## À ne pas oublier
- `scripts/controle-joueurs.mjs` (chance des joueurs) suppose les taux normaux : un joueur qui ouvre beaucoup de boosters d'événement y paraîtra chanceux.
