# Admin hors du jeu + « 6★ tirés » (demande de Hugo)

_30/11/2026 — Tom + Claude (session cloud reliée au PC de Tom). Branche `patch-admin` (dossier `.wt-admin`, depuis `master`) ; reporté sur `v2`._

## Fait
- **Plus d'admin dans le jeu** : file des retours de l'équipe (onglet « File admin » des Suggestions, sondage compris), panneau « Admin » des Jeux (`#/jeux/admin`, alertes anti-abus), outils de test de l'Avent en ligne (gardés en démo / hors ligne), pastille « nouvelles suggestions ». Tout existait déjà dans `/admin/` (Retours, Alertes). L'accès anticipé des admins aux pages encore fermées (Forge, Jeux) reste : c'est du jeu.
- **`/admin/` utilisable partout** : connexion directe sur la page (Discord ou pseudo + mot de passe), même jeton que le jeu. Lien hors PC : `https://cardgamepriv.pages.dev/admin/` (V3 : `https://v2.cardgamepriv.pages.dev/admin/`).
- **Onglet « 6★ tirés »** (`src/admin/drops.ts`) : 6★ + secrètes des 7 derniers jours, jour par jour (Aujourd'hui, Hier, lundi 28…), carte peinte exactement comme l'image du bot Discord (`paintDropShot`), qui, heure, n°, 1re sortie ; recherche carte / joueur ; filtres 1re sortie / image proposée / validée. Fiche : « Changer l'image » (lien ou photo du téléphone) → le serveur copie l'image dans le stockage Convex → aperçu **avant / après** peint pareil → « Valider ». Retirer la validation possible.
- **Validation → patch** (choix de Tom : pas de changement en direct) : image validée = ligne de « Cartes à corriger » marquée validée. `scripts/images-validees.mjs` la télécharge dans `donnees/suivi/a-reillustrer-admin/` + `manifest.json` → `python scripts/reillustrer.py donnees/suivi/a-reillustrer-admin` (nouveau nom, cache monté) → patch → `node scripts/images-validees.mjs --fait v2.X.Y` (lignes « corrigées », photos retirées du stockage).
- **7 jours** : les lignes `dropShots` sont purgées après 7 jours (`purgeOld` : boosters → fil → drops ; elles n'étaient jamais purgées avant).
- **Lanceur Claude › Admin** (touche 5, `v2` seulement) : boutons vers chaque onglet de l'admin (fenêtre à part, même profil → connexion gardée), lien à copier pour le téléphone, file des images validées avec vignettes (lue par `--lister`, toutes les 5 min), « 1. Télécharger les images » et « 2. Session PATCH qui les applique » (ouvre `claude` dans `.wt-master` avec la consigne), lanceurs admin rangés (Donner, Joueurs, Exports, Discord, Une seule fois), confirmation avant chaque lancement, jamais `NE-PAS-LANCER-*`.

## Serveur (sans migration)
- `cardFixes` + `imageStorageId`, `validatedAt`, `validatedBy` (optionnels). Pas d'index ajouté (`by_creation_time`).
- `adminDash` : `drops6`, `imageUploadUrl`, `proposeImage` (action ; lien téléchargé par le serveur, 12 Mo max, png / jpg / webp / avif / gif), `validateImage`, internes `imagesToApply`, `markApplied`, `saveProposal`, `storageMeta`. `fixes` rend l'image du stockage. Coût : lecture à la demande seulement.

## Vérifié
- `tsc` app + `tsc -p convex` = 0 (`patch-admin` et `v2`), `check:i18n` = 0, `adminDrops.test.ts` (3 tests) + `adminDash.test.ts` + `events.test.ts` verts (dans la VM, binaires Linux de `.claude-tmp/tsx-linux/`).
- Lanceur : `serveur.mjs --sans-fenetre`, `/api/admin` répond (lanceurs listés), page 200, script de la page sans erreur de syntaxe.
- **Pas vu à l'écran** (session cloud) : la page admin, l'aperçu peint, le lanceur.

## À vérifier (Tom / Hugo)
- Après mise en ligne : `/admin/#drops` au téléphone — cartes peintes comme sur Discord, changer une image (lien puis photo), aperçu, valider.
- Si l'aperçu montre l'image brute au lieu de la carte : le stockage Convex refuse la lecture croisée → à corriger (proxy par une fonction HTTP).
- Connexion Discord depuis la fenêtre du lanceur, puis lanceur › Admin.

## Reste
- [x] (30/11 ≈ 17 h 42) **Publié en v2.1.61** (tag `v2.1.61`, `a335dea`) depuis `.wt-admin` : `patch-admin` fusionné, note joueur courte FR + EN, report sur `v2` (`ffaa6c0` + ours `6fd95c7`), sauvegarde, MP du bot envoyé — `v2.1.61.md`.
- [x] (30/11) `.wt-admin` retiré depuis le PC (`git worktree remove`) ; branches `patch-admin` et `patch-v2.1.61` sur GitHub.
- [ ] Tom + Hugo : les vérifs ci-dessus au téléphone ; Hugo : `git pull` de `v2` puis relancer le lanceur Claude pour la catégorie Admin.
