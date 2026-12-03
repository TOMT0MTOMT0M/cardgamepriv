# État de l'économie — 03/12 (Hugo + Claude)

Source : sauvegarde prod du 03/12 19 h 28 (`sauvegardes/avant-patch-v3.0.20-…zip`), table `coinTx` depuis l'économie v2 (01/12 0 h), soit 2,8 jours. Lecture seule.

## Stock
- **574 000 pièces** chez 40 comptes (≈ 2 300 boosters). Médiane 3 750, moyenne 14 300 : très concentré (les 3 premiers ont 266 000, soit 46 %). 13 joueurs ≥ 10 000.
- **471 000 étaient déjà là le 01/12** : le stock d'avant la nouvelle économie n'a pas été remis à zéro.

## Flux depuis le 01/12 (par jour)
| Entrées | /j | Sorties | /j |
|---|---|---|---|
| Succès | 61 000 (99 k → 39 k → 33 k) | Boutique (boosters à 250) | 110 000 |
| Ouverture de boosters | 59 000 | Roulette (mises) | 17 000 |
| Forge | 19 000 | Enchères | 1 900 |
| Avent + calendrier | 19 600 | Marché | joueur à joueur, neutre |
| Missions, hebdo | 3 700 | | |
| **Total** | **176 000** | **Total** | **140 000** |

- Net : +53 000 le 01/12, +66 000 le 02/12, **−16 000 le 03/12**. Le surplus vient surtout du **rattrapage des succès** (refonte V3), qui baisse chaque jour.
- 1 237 boosters achetés en pièces par 14 joueurs (le plus gros : 336 en 3 jours) ; 1 830 boosters ouverts par jour au total.

## Roulette
Personne n'a gagné depuis le 29/11 : **pot 75 000 + 8 000 de mises** au tirage de 20 h, +17 000 par jour. Couleur activée + bon numéro = pièces du pot **doublées** (créées par le jeu) : un gain aujourd'hui créerait ≈ 83 000 pièces (+15 % de la masse). La mise gratuite avec couleur (v3.0.21) rend ce cas plus fréquent.

## Pistes
1. **Ne pas monter `PACK_PRICE` tel quel** : c'est l'étalon, les succès, le calendrier et les seuils de la Forge montent avec (tout est rééchelonné, rien ne se resserre). Si on monte, séparer le prix de la boutique (ex. 400) du reste.
2. **Plafond d'achat en pièces par jour** (ex. 20 boosters) : touche les gros stocks sans pénaliser la médiane (un prix plus haut pèse surtout sur les petits).
3. **Plafonner le doublement du pot de la roulette** (ex. +10 000 max), ou pas de doublement sur la mise gratuite.
4. Nouvelles dépenses : cosmétiques en pièces (déjà dans « Reste à faire »).
5. Remesurer le 08/12 avec les taux : les succès rattrapés, le flux courant devrait être à l'équilibre.
