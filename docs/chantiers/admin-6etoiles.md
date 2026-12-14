# Lanceur › Admin : atelier des 6★ (14/12, Hugo + Claude) — sur `v2`, pas de patch nécessaire

Un seul avis par carte, « Design OK » ou « À refaire », lu par tous les onglets (`outils/lanceur/`).

## Fait
- **6★ tirés** : toutes les 6★ déjà sorties (avant : 7 jours), une fois chacune ; compteur `cardMints`, gardé 12 h dans `.cache/`.
- **À revoir** : images changées depuis 7 jours, sans avis. **Design à refaire** : avis « à refaire » + images posées qui attendent le patch.
- **6★ à régler** : sans image, pas full art, floues, à refaire ; les plus sorties d'abord. Analyse : `scripts/atelier-6etoiles.mts` (30 s la première fois, puis en cache). Pokémon / armes détourés et Merveilles laissés de côté.
- Avis gardés dans `donnees/suivi/revues-images.json` (Git) ; « Design OK » aussi dans `designOk` (Convex, partagé). Une nouvelle image en ligne remet la carte dans « À revoir ».
- **Plus de « Valider »** : `images-validees.mjs` prend toute image posée ; `--fait` ne ferme que les cartes vraiment ré-illustrées (`--aussi id1,id2` pour Pokémon, LoL, Valorant, CS faits à la main).
- **Images perdues, cause** : « ✓ Corrigée » dans `/admin/` › Cartes à corriger fermait la ligne sans appliquer l'image. Refusé maintenant (`adminDash.setFix`) : **part avec le prochain patch**, d'ici là ne pas cliquer ce bouton.

## Vérifié
Comptes le 14/12 : 1 151 à juger, 48 à revoir, 758 à régler (181 pas full art, 656 floues, 0 sans image). Onglets et tiroir vus sur la vraie base dans Edge sans fenêtre. Pas essayé : envoi d'une image, « Retirer cette image ».

## Reste
- [ ] Prochain patch : reprendre `convex/adminDash.ts` (+ test) de `v2` sur la branche du patch
- [ ] Hugo : remettre une image sur Bellingham, Fort Boyard, Rémi Gaillard, « Je t'aimais… » (perdues le 30/11, notées « à refaire »)
- [ ] « Floue » est une estimation (largeur utile < 350 px ou peu de détails) : seuils dans le script
- [ ] À décider à deux : image posée à la main en ligne tout de suite, sans patch (le réparateur sait déjà le faire ; Tom avait choisi « au patch » le 30/11)
