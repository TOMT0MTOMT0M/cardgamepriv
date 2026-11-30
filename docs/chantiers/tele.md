# Booster Télé (événement de décembre) — préparé pour Hugo (30/11, Tom + Claude)

Tom (30/11) : « ne scrap rien du tout, juste prépare pour Hugo ». **Aucune carte Télé n'a été cherchée ni créée** : le
scraping et les étoiles, c'est la session de Hugo. Ce qui est prêt, c'est le booster (code sur `v2`, lien V3).

## Le booster d'événement (fait, `v2`)
- 1 semaine (7 jours par défaut dans `/admin/` → Événements ; bouton « 1 semaine ») ; **un événement par mois**, la Télé est le premier.
- 1 booster offert par heure, réserve de 3 ; **5 pour les abonnés et les 2 admins** (`isAdmin` : Tom et Hugo), `eventCapOf` dans `src/core/events.ts`.
- Prix : 2 500 pièces = 10 × un booster (`EVENT_PACK_PRICE`), achat un par un.
- **Taux propres** (`EVENT_SLOT_WEIGHTS` / `EVENT_GUARANTEED_WEIGHTS`, `src/core/dropRates.ts`) — part des cartes tirées :

  | | 6★ Mythique | 5★ Légendaire | 4★ Épique | 3★ | 2★ | 1★ |
  |---|---|---|---|---|---|---|
  | booster normal | 0,5 % | 2 % | 7 % | 22,3 % | 21,6 % | 46,6 % |
  | **booster d'événement** | **2 %** | **4 %** | **10 %** | 23,4 % | 21,6 % | 39 % |

  Au moins une 6★ dans ≈ 1 booster sur 10 (au lieu de 1 sur 40), une 5★ ou mieux dans ≈ 1 sur 4. Pity, god pack : inchangés. La fiche du booster affiche ces taux toute seule (`packTrueOdds`).

## Ce que la session de Hugo fait (cartes Télé)
1. **Périmètre** (Hugo, 30/11, sorti des lots 6 et 7 de `oublis.md`) : jeux télé et émissions (Koh-Lanta, Fort Boyard, Star Academy…), séries de fiction télé françaises absentes (Nos chers voisins, Soda, Ici tout commence, Demain nous appartient), Casimir. Liste complète : à Hugo.
2. **Déjà en jeu, à ne pas recréer** : 278 séries TV du bloc « Séries TV » de Pop Culture (Caméra Café, Kaamelott, Plus belle la vie, Fais pas ci fais pas ça, Hélène et les Garçons…). Aucun jeu ni aucune émission télé aujourd'hui.
3. **Où les ranger** (proposition, à trancher par Hugo) : un nouveau bloc « Émissions TV » dans Pop Culture (`POP_GROUPS`, généré par `scripts/make-pop.py`), une émission = un album (comme une franchise) ; les séries de fiction vont dans « Séries TV ».
4. **Méthode des oublis** (`oublis.md`) : Excel pré-noté `donnees/oublis/lot-8-tele.xlsx` (Étoiles, Carte, Album, Genre, Remarque) → Hugo corrige les étoiles → patch Pop (numéros à partir du plus grand existant, `LATER` dans `make-pop.py`) + lignes dans `Etoiles-8.xlsx` → images (planche relue) → `7-compare.py`.
5. **Composition** : pour que les taux du booster aient un sens, il faut des cartes à chaque étoile, dont des 6★ (sinon le tirage retombe sur l'étoile voisine). Repère : une trentaine de cartes au moins, quelques 6★ et 5★.

## Mettre l'événement en route (quand les cartes sont en ligne)
- `/admin/` → Événements → Nouvel événement : nom « Télé » (le sachet prend le thème Télé gris tout seul), contenu = le bloc / les albums Télé, début, 1 semaine.
- Le booster à réserve et les taux ci-dessus ne sont que sur la **V3** (`v2`). Si la V3 n'est pas sortie à la date de l'événement : le booster du moment de la version en ligne marche, mais avec les taux et la réserve normale → à décider avec Tom.

## À ne pas oublier
- `scripts/controle-joueurs.mjs` (chance des joueurs) suppose les taux normaux : un joueur qui ouvre beaucoup de boosters d'événement y paraîtra chanceux.
