# Pour Hugo (et son Claude) : le Pack Télé de la sortie V3, ce soir 30/11

_Écrit le 30/11/2026 vers 17 h 45 par Tom + Claude. Tom : « Hugo est en train de le scraper, prépare tout à l'avance pour le Claude de Hugo »._

## Ce qui est déjà en place (rien à refaire)
- **Pause du jeu 20 h → 22 h** : v2.1.60 (écran « Sortie de la MAJ Noël ») + `launch:planLaunch` programmé sur Convex. L'équipe (Tom, Hugo) passe l'écran et joue normalement.
- L'écran de sortie et l'annonce « Version 3 » promettent aux joueurs un **Pack Télé** : booster du moment **du 30/11 22 h au 07/12 22 h**, « les cartes du petit écran », 1 offert puis 1 par heure (réserve 3, 5 abonnés), 2 500 pièces, taux d'événement (2 % de 6★, 4 % de 5★, 10 % de 4★ par carte). Tout ça vient du code V3 : il suffit que l'événement existe.
- Feuille de route complète de la soirée : `docs/chantiers/sortie-v3.md`.

## À faire (Claude de Hugo, dossier racine, branche `v2`)
1. **Cartes Télé dans le catalogue V3** : pipeline habituel (`donnees/` → `scripts/make-*.py`, ids figés dans `scripts/data/*-ids.json`, images sur R2), commit sur `v2`, push. Elles doivent être sur `v2` AVANT que la V3 parte en prod (`lanceurs/publier-patch.cmd`, prévu vers 20 h 30 - 21 h) : le serveur ne connaît que les cartes du code en ligne. Si elles arrivent après : patch `v2.1.6x` (`/patch`), puis l'événement.
2. **Le pool doit avoir des cartes de chaque étoile, 6★ comprises** : une étoile absente se replie sur la voisine (`packRoll.ts`), et les taux affichés (2 % de 6★) deviendraient faux. Viser plusieurs 6★ et 5★.
3. **Créer l'événement** une fois la V3 en ligne (le code V3 lit les cartes) : `https://cardgamepriv.pages.dev/admin/` (connexion Discord ou mot de passe) → Événements → nouveau :
   - Nom : `Pack Télé` · nom anglais : `TV Pack` (le mot « Télé » donne le sachet gris Télé)
   - Phrase (≤ 90 car.) : `Les cartes du petit écran, une semaine seulement.` · anglais : `Small-screen cards, for one week only.`
   - Teinte : **Télé gris `#8d919b`**
   - Début : **30/11/2026 22:00** · fin : **07/12/2026 22:00** (heure de Paris)
   - Contenu : les albums Télé (sous-thèmes `sub:…` ou groupe `group:…`) et/ou les cartes une à une
   - À l'enregistrement, le tableau de bord répond « « Pack Télé » créé (N cartes) » : noter N. Un seul événement à la fois (l'ancien « Noël » de test est fini, pas de conflit).
4. Vérifier avec l'équipe avant 22 h : boutique → bandeau « Booster du moment », fiche du booster (réserve, taux), une ouverture (compte équipe).
5. Prévenir Tom (MP du bot ou Discord) : nombre de cartes, nombre de 6★, heure de création.

Si une étape bloque (connexion, droits, cartes pas prêtes) : le dire tout de suite à Tom et Hugo, l'écran de sortie peut rester affiché plus longtemps (`npx convex run launch:setLaunch '{"at":"2026-11-30T22:30:00+01:00"}'`, après accord de Tom).

Puis marquer cette annonce comme vue :
```
node .claude/hooks/au-demarrage.mjs --vu 2026-11-30-pour-hugo-pack-tele
```
