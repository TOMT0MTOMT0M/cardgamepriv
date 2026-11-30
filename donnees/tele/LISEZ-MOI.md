# Booster Télé : récolte (scripts/tele/scrap-tele.py)

1. `tele.xlsx` : 729 cartes proposées, étoiles à corriger par Hugo (X = pas de carte). `tele.csv` = la même liste.
2. `CHOISIR.html` (Chrome ou Edge) : choisir le dossier `donnees/tele`, cliquer l'image de chaque carte ; sinon Google Images puis Ctrl+V.
   Orange « à vérifier » = vignette Dailymotion ou recherche Commons, pas sûre. Le reste vient de la page exacte de l'émission ou de la personne.
3. `python scripts/tele/scrap-tele.py telecharge` : télécharge les choix dans `images/` (hors git).

Pour ajouter des cartes : `noms.txt` (Nom ; Émission ; Type), puis `liste`, `images`, `sortie`. Gemini donne des noms, jamais d'adresses.
Wikimedia : ≈ 10 requêtes par minute sans compte, ne pas accélérer. `CHOISIR.html` et `candidats.json` sont hors git : `images` puis `sortie` les refont.
