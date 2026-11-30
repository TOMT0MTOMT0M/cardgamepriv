# Relecture ultra du serveur V3 (30/11)

But : faire relire par `/code-review ultra` (agents dans le cloud, 1 essai gratuit) tout ce que la V3 change dans `convex/` **et** `src/core/`, contre la version en ligne (v2.1.63). On relit les deux dossiers ensemble : `convex/` importe beaucoup de `src/core/`, qui a aussi changé en V3. Relu seul, il mélangerait du code V3 et du code en ligne, et les agents signaleraient de faux bugs.

## Fait (session Tom + Claude, 30/11 ≈ 18 h 20)
- Dossier à part `.wt-revue` (ignoré par git via `/.wt-*/`). Le dossier racine n'a pas été touché.
- `revue-base` (`fe8cacf`, **poussée sur GitHub**) : `v2` (`b5cbf92`), avec `convex/` et `src/core/` remis comme `master` (= v2.1.63, en ligne), sauf `convex/*.test.ts` et `src/core/sets/`, qui restent V3.
- `revue-serveur` (`03b3478`, locale) : `convex/` et `src/core/` remis comme `v2`.

## Vérifié
- `master` = `origin/master` = tag `v2.1.63`.
- `git diff --shortstat revue-base` depuis `revue-serveur` : **123 fichiers, +5 110 / −1 133 = 6 243 lignes** (limite 8 000).
- `revue-serveur` est identique à `v2`. Le seul commit arrivé depuis sur `v2` (`48f0c2c`, outils) ne touche ni `convex/` ni `src/core/`.

## À faire par Tom
- Dans `C:\Users\Tom\Desktop\cardgamepriv\.wt-revue` : `claude update`, puis `claude`, puis `/code-review ultra revue-base`. Il faut nommer la base : la branche par défaut de GitHub est la vieille `feat/phase-1-boucle-principale`.
- Fenêtre de confirmation : il faut y lire ≈ 123 fichiers et ≈ 6 200 lignes. Sinon, Échap : aucun essai n'est décompté avant le démarrage.
- Durée : 15 à 25 min. `/tasks` montre où elle en est.

## Reste
- [ ] Lancer la relecture (Tom), idéalement avant la V3 en prod.
- [ ] Corriger les bugs confirmés sur `v2`, dans le dossier racine. Les chemins sont les mêmes que sur `v2`.
- [ ] Ménage : `git worktree remove .wt-revue`, `git branch -D revue-base revue-serveur`, `git push origin --delete revue-base`.
