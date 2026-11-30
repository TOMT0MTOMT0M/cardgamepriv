# Booster Télé : récolte (scripts/tele/scrap-tele.py)

1. `tele.xlsx` : 974 cartes, étoiles pré-notées par Claude (`etoiles.txt`) à corriger par Hugo (X = pas de carte) ; onglet « Déjà en jeu » : 43 cartes, on n'y touche pas. Sondage des joueurs : `votes.json` et colonne Remarque. `tele.csv` = la même liste.
2. `CHOISIR.html` (Chrome ou Edge) : choisir le dossier `donnees/tele`, cliquer l'image de chaque carte ; sinon Google Images puis Ctrl+V.
   Orange « à vérifier » = vignette Dailymotion ou recherche Commons, pas sûre. Le reste vient de la page exacte de l'émission ou de la personne.
3. `python scripts/tele/scrap-tele.py telecharge` : télécharge les choix dans `images/` (hors git).

Pour ajouter des cartes : `noms.txt` (Nom ; Émission ; Type), puis `liste`, `images`, `sortie`. Gemini donne des noms, jamais d'adresses.
Wikimedia : ≈ 10 requêtes par minute sans compte, ne pas accélérer. `CHOISIR.html` et `candidats.json` sont hors git : `images` puis `sortie` les refont.

**Notes de Hugo reçues (30/11)** : `tele-notes-hugo.xlsx` → `notes.json` (priment). 181 cartes 1★ à 3★ sans image sûre supprimées (`supprimees.csv`, pour les remettre : leur note dans `notes.json` à la place de « - »). Hugo choisit les images des 4★ à 6★ dans `CHOISIR.html`.

**Images (30/11)** : `choix.json` = choix de Hugo, `choix-auto.json` = choix de Claude (« attente » = rien de juste), `cadres.json` = cadrages forcés. `telecharge` puis `python scripts/tele/recadre.py <yunet.onnx>` : 717 cartes plein cadre dans `cartes/` (hors git, sur le PC de Hugo) ; 19 en attente d'image. Reste : valider les planches, ranger en albums, créer les cartes.

**Créées (30/11)** : `albums.py` + `installe.py` → base Etoiles, groupe « Télé » de la Pop, 12 albums, ids `pop-tele-…`.

**19 cartes 4★ / 5★ en attente d'image** : `EN-ATTENTE.md`.
