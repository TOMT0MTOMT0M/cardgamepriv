# V3 — dos unique des cartes « Autocollant » (30/11/2026, Tom + Claude, `.wt-dos-cartes` / `dos-cartes` → `v2`)

Demande de Tom : refaire le dos des cartes dans la langue des nouveaux sachets, UN seul dos pour toutes les cartes,
simple et bien moins coûteux. Puis : pas de logo, le mot « Bébou », une couleur qui n'est celle d'aucun sachet.

## Fait
- `bdc8bb2` — `src/core/art/back.ts` réécrit (encre à plat, rayures ton sur ton, filet, un autocollant au centre) ;
  `createBackMaterial` : `MeshStandardNodeMaterial`, une lecture de texture (fini : 2 textures, relief, anisotropie,
  velours, guillochis) ; `BackArt` sans `masks` ; `generateBackArt(scale, release)` ; `themedBacks` rend le même dos
  pour toutes les cartes (plus de dos par thème peint et envoyé au GPU en cours d'ouverture) ; doublure 2D des 6★
  (`mythic/runtime.ts`) sur la même peinture ; note V3 FR + EN.
- `57919af` — fond crème `#fbf4e2` (le papier des autocollants, commun à tous les sachets) et pastille noire « Bébou »
  en Matcha World (police du nom moulé des sachets, rendue en capitales). La police est ajoutée aux polices attendues
  (`loadFonts`) et le dos est repeint si elle arrive après la première peinture.
- Poussé sur `v2`, lien V3 mis à jour (`mettre-en-ligne-v2.cmd`, 18 h 48, `=== OK ===`, HEAD `80a6589`).

## Mesures (Chrome sans fenêtre, WebGPU, GPU du PC de Tom, 390 × 844, 3 tours, banc `_hors-site/dos/bench.html`)
| | avant | après (1er lot, dos turquoise à patte) |
|---|---|---|
| GPU par passe, une carte plein écran | 0,103 ms | 0,057 ms (−44 %) |
| GPU par passe, 10 cartes | 0,078 ms | 0,047 ms (−40 %) |
| Peinture d'un dos | ≈ 5,5 ms (16 ms le premier) | ≈ 1 ms (4,5 ms le premier) |
| Textures par dos | 2 | 1 |
Non re-mesuré après `57919af` : même matériau, même texture unique, seule la peinture change (un texte en plus).

## Vérifié
- `npm run typecheck` et `npm run check:i18n` à 0 ; `test:server` non lancé (rien dans `convex/`).
- Une ouverture de booster en démo (Chrome sans fenêtre, WebGPU) : dos affiché, aucune erreur console.

## À vérifier par Tom (lien V3, téléphone)
- Ouverture d'un booster : dos crème, pastille « BÉBOU » nette (le crème tire sur le beige sous l'éclairage).
- Visionneuse de la collection (retourner une carte).
- Ouverture d'une 6★ : raccord doublure 2D / carte 3D (l'assombrissement de la doublure est resté celui réglé pour l'alu).
- Duel : le dos se transforme à partir de ce matériau.

## Reste
- [x] (30/11, tri avec Hugo) Avis de Tom (couleur, pastille) — tout se règle dans `src/core/art/back.ts` (`BACK`, `paintBack`).
- [ ] Retirer `.wt-dos-cartes` et la branche `dos-cartes` une fois validé (banc et captures : `.wt-dos-cartes/.claude-tmp/dos/`, `_hors-site/dos/`, hors git).

## Pièges
- Fond noir (essai) : la carte disparaît sur les fonds sombres du jeu.
- Toiles accélérées : la peinture est différée ; pour chronométrer une génération, relire un pixel (`getImageData`).
- `document.fonts.check('… "Matcha World"')` répondait `false` alors que le dos était bien peint dans la police : cause non trouvée ; dans ce cas le dos est simplement repeint une fois de plus.
- La racine portait des commits non poussés d'une autre session : la prévenir (SendMessage) avant de lancer `mettre-en-ligne-v2.cmd`, qui publie tout ce que le dossier contient.
