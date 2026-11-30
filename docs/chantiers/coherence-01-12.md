# Audit de cohérence (30/11 → 01/12, Hugo + Claude) — sur `v2`, PAS en ligne

- Sources : `donnees/coherence/COHERENCE-30-11.xlsx` (proposition), `etoiles-corrige-hugo.xlsx` (notes de Hugo, vide = accepté).
- Base `Etoiles-8.xlsx` : 2 790 étoiles, 25 noms, 13 cartes retirées (12 remboursées `REFUND_01_12`, `pop-wankil-studio` transférée à `pop-wankil`).
- Londres : `geo-london` gardée, renommée « Londres », dans Capitales, 5★. Kevin Owens : `spt-kevin-steen` gardée, renommée « Kevin Owens », 5★ (Hugo : « garder 2 »).
- Excel : la ligne « Scott Levy / Raven » pointait sur Raven de Fullmetal Alchemist (erreur de Claude) : c'est `spt-raven` qui est retirée.
- 64 cadrages de visage (`faceFocus.json`), 9 types de Pokémon 6★, cache `bebou-cartes-v18`, note FR + EN.
- Publication : `resyncRarities` (collections), `remapCards`, `purgeCards` (remboursement) : tous déjà dans `mettre-en-ligne-prod.cmd`. Pas de schéma.

## Reste
- [ ] Oui de Hugo (et de Tom) puis `/patch`.
- [ ] Oublis : 45 cartes à créer avec une image (notes : Hugo dans l'onglet OUBLIS, « choisi » = Claude note).
- [ ] Images de l'onglet IMAGES : Hugo au fil des tirages. Trouvées depuis : Pogačar (photo d'un joueur d'esport), Donatello et Michelangelo (Tortues Ninja : portraits de la Renaissance), Max Mayfield (présentateur météo), Boromir (tableau), Nick Wilde (cosplay), Peter Müller (officier allemand, urgent).
- [ ] ≈ 70 nouvelles 6★ Pop / Gaming sans musique.
