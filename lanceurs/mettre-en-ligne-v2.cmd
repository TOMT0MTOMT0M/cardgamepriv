@echo off
rem ============================================================================================================
rem  MISE EN LIGNE V2 (lien admin) - double-clic. NE TOUCHE JAMAIS LA PROD (ni le site des joueurs, ni leur base).
rem   1. npm install
rem   2. code Convex -> deploiement de STAGING (.env.v2.local), migrations idempotentes dessus
rem   3. build en mode v2 (bandeau "V2 - test", jeu reserve a l'equipe)
rem   4. images NOUVELLES -> R2 (bucket partage : une image remplacee attend le patch prod)
rem   5. Cloudflare Pages, branche v2 -> https://v2.cardgamepriv.pages.dev
rem  Prerequis (une fois) : creer-staging-v2.cmd. Journal : logs\mettre-en-ligne-v2.log
rem ============================================================================================================
cd /d "%~dp0.."
if not exist logs mkdir logs
set LOG=%~dp0..\logs\mettre-en-ligne-v2.log
echo === %date% %time% === > "%LOG%"
if not exist ".env.v2.local" ( echo Pas de .env.v2.local : lance d'abord creer-staging-v2.cmd & pause & exit /b 1 )
for /f "usebackq delims=" %%b in (`git rev-parse --abbrev-ref HEAD`) do set BRANCHE=%%b
echo [branche %BRANCHE%] >> "%LOG%"
if "%BRANCHE%"=="v2" goto :go
echo.
echo NOTE : tu es sur la branche "%BRANCHE%" (le lien V2 montre normalement la branche v2).
set /p OK=Tape OUI puis Entree pour publier quand meme "%BRANCHE%" sur le lien V2 (autre chose = annuler) : 
if /i not "%OK%"=="OUI" ( echo Annule. & pause & exit /b 0 )
:go
rem (25/11) garde-fou a deux : lien V3 et staging communs, on ne publie pas sans le travail deja pousse par l'autre
git fetch origin --quiet >> "%LOG%" 2>&1
set RETARD=0
for /f "usebackq delims=" %%n in (`git rev-list --count HEAD..origin/%BRANCHE% 2^>nul`) do set RETARD=%%n
if not "%RETARD%"=="0" goto :retard
for /f "usebackq delims=" %%n in (`node scripts\staging-v2.mjs name`) do set V2=%%n
if "%V2%"=="" ( echo Deploiement de staging introuvable (.env.v2.local) & goto :err )
echo [staging %V2%] >> "%LOG%"
echo [1/5] npm install...
call npm install --no-audit --no-fund >> "%LOG%" 2>&1 || goto :err
echo [2/5] serveur Convex de staging (%V2%)...
call node scripts\staging-v2.mjs deploy >> "%LOG%" 2>&1 || goto :err
call npx convex run --deployment %V2% migrations:resyncRarities >> "%LOG%" 2>&1 || goto :err
call npx convex run --deployment %V2% migrations:resyncRaritiesOpen >> "%LOG%" 2>&1 || goto :err
rem (24/11, V3) doublons de la base Etoiles : transferes sur la carte gardee avant la purge
call npx convex run --deployment %V2% migrations:remapCards >> "%LOG%" 2>&1 || goto :err
call npx convex run --deployment %V2% migrations:purgeCards >> "%LOG%" 2>&1 || goto :err
rem (V2 fluidite, lot 4) gros tirages marques pour l'index by_big (idempotent)
call npx convex run --deployment %V2% migrations:markBigPulls >> "%LOG%" 2>&1 || goto :err
rem (audit perf 12/11) presence : une carte publique par joueur (idempotent)
call npx convex run --deployment %V2% migrations:backfillPresence >> "%LOG%" 2>&1 || goto :err
rem (audit perf 12/11) envies par carte : index inverse des listes d'envies (idempotent, par lots)
call npx convex run --deployment %V2% migrations:backfillWishes >> "%LOG%" 2>&1 || goto :err
rem (version anglaise, lot 4) anciens messages du fil et du journal des pieces : code + parametres (idempotent, par lots)
call npx convex run --deployment %V2% migrations:i18nMessages >> "%LOG%" 2>&1 || goto :err
rem (v2.1.18) photos de profil importees : recopiees dans avatarUrl, lu par tous les ecrans (idempotent)
call npx convex run --deployment %V2% migrations:applyAvatarMedia >> "%LOG%" 2>&1 || goto :err
rem (26/11) retention : boosters ouverts et fil d'activite de plus de 30 jours retires (idempotent, par lots ; aussi en cron)
call npx convex run --deployment %V2% migrations:purgeOld >> "%LOG%" 2>&1 || goto :err
rem (16/12, Battle) Pack Battle / Battle Royale encore ouverts : annules (rien n'est debite avant le depart ; idempotent)
call npx convex run --deployment %V2% migrations:closeOldGames >> "%LOG%" 2>&1 || goto :err
call npx convex run --deployment %V2% admin:setModerators >> "%LOG%" 2>&1
echo [3/5] build (mode v2)...
for /f "usebackq delims=" %%s in (`git rev-parse --short HEAD`) do set BEBOU_SHA=%%s
call npx tsc --noEmit >> "%LOG%" 2>&1 || goto :err
call npx vite build --mode v2 >> "%LOG%" 2>&1 || goto :err
rem (17/11) comparateur live / V3 (/miroir/) : copies de demo de master et de v2 ; un echec ne bloque pas la mise en ligne
echo      comparateur live / V3...
call node scripts\miroir\build.mjs >> "%LOG%" 2>&1 || echo      comparateur NON construit : voir logs\mettre-en-ligne-v2.log
echo [4/5] images nouvelles vers R2...
call node scripts/r2-sync.mjs --dist --nouvelles-seulement >> "%LOG%" 2>&1 || goto :err
echo [5/5] Cloudflare Pages (branche v2)...
call npx --yes wrangler pages deploy dist --project-name=cardgamepriv --branch=v2 --commit-dirty=true >> "%LOG%" 2>&1 || goto :err
echo === OK === >> "%LOG%"
echo.
echo LIEN V2 MIS A JOUR : https://v2.cardgamepriv.pages.dev/jeu/  (labo : lien prod seulement, https://cardgamepriv.pages.dev/)
echo Comparateur live / V3 : https://v2.cardgamepriv.pages.dev/miroir/
echo Connexion avec un compte equipe (Tom, Hugo). Le site des joueurs n'a pas bouge.
pause
exit /b 0
:err
echo === ECHEC (code %errorlevel%) === >> "%LOG%"
echo.
echo ECHEC : voir logs\mettre-en-ligne-v2.log
pause
exit /b 1
:retard
echo GitHub a %RETARD% commit^(s^) de plus sur %BRANCHE% : git pull --rebase d'abord >> "%LOG%"
echo.
echo ARRET : GitHub a %RETARD% commit^(s^) de plus sur %BRANCHE% que ce dossier.
echo Fais d'abord : git pull --rebase --autostash  -  sinon tu effaces le travail de l'autre sur le lien V3.
pause
exit /b 1
