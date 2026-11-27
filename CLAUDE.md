# CLAUDE.md

Aquest fitxer proporciona indicacions a Claude Code (claude.ai/code) quan treballa amb codi en aquest repositori.

## Idioma

Respon sempre en català, tant a la conversa com als comentaris del codi i als missatges de commit.

## Estat del projecte

Col·lecció de jocs HTML5. Punt d'entrada: `index.html` (menú de jocs). Jocs: l'Arkanoid a `games/arkanoid/` (`index.html`, lògica a `games/arkanoid/js/game.js`) i Starship a `games/starship/` (SPEC 13, lògica a `games/starship/js/game.js`). Codi comú a `shared/` (SPEC 12). Les specs antigues (01-11) citen rutes d'abans de la reorganització (`index.html`, `js/game.js`, `assets/`): són històriques.

## Estructura i com afegir un joc

- `index.html` — menú HTML/CSS (sense canvas). La llista surt de `window.GAMES` (`shared/games.js`); cada entrada enllaça a `games/<id>/index.html`. Sota la llista, l'enllaç «Puntuacions» (`scores/index.html`), darrer element del cicle ↑↓.
- `scores/index.html` — pàgina de només consulta (SPEC 14): una pestanya per joc de `GAMES` i una `<table>` HTML amb `Ranking.create( game.ranking ).entries` (#, Nom, Punts, columna extra, Data). ←→ canvien de pestanya, Escape torna al menú. Només llegeix de Supabase («Carregant…», i error amb botó «Reintentar»).
- `games/<id>/` — cada joc autocontingut, amb els seus assets i rutes relatives al seu `index.html`. Per tornar al menú: `../../index.html` (constant `GAME_MENU_URL` a cada joc).
- `shared/` — scripts clàssics (no ES modules, perquè ha de funcionar amb `file://`) que només exposen un objecte global i encapsulen la resta en una IIFE. No poden contenir res específic d'un joc: tot arriba per paràmetre.
  - **Persistència a Supabase (SPEC 17)**, sense `localStorage`. Ordre de càrrega a cada pàgina: CDN `@supabase/supabase-js@2.118.0` (UMD, global `supabase`), `shared/supabase-config.js`, `shared/db.js`, `shared/auth.js` i la resta de `shared/`. Esquema a `supabase/schema.sql` (idempotent, s'aplica a mà al SQL Editor): taules `players` (amb `user_id` cap a `auth.users`, `null` = jugador antic sense reclamar), `scores` i `player_contacts` (email real, ningú no la llegeix des del client), vista `ranking_best` (millor puntuació per jugador i joc) i funcions `link_player`, `touch_player` i `add_score( p_game_id, p_score, p_extra )`, l'única via d'escriptura i només per a `authenticated` (SPEC 18). `anon` i `authenticated` només llegeixen. Supabase concedeix per defecte tots els permisos a tots dos rols: cal revocar-los explícitament a cada taula o funció nova. En canvi, en aquest projecte `service_role` **no** té permisos per defecte: cal concedir-li explícitament els que facin servir les Edge Functions. Recuperació de contrasenya (SPEC 19): taules `password_resets` (hash SHA-256 del codi, caducitat, intents) i `password_reset_requests` (límit de peticions), i funció `password_reset_target( p_name )`, només per a `service_role`.
  - **Edge Functions** (`supabase/functions/<nom>/index.ts`, Deno, autònomes): es despleguen enganxant-les a l'editor del panell (sense CLI), amb «Verify JWT» desactivat (la clau publishable no és un JWT) i CORS obert (des de `file://` l'origen és `null`). `request-password-reset` (`{ name }` → sempre `{ ok: true }`, o 429; codi de 6 xifres, 15 min, límit 1/min i 5/hora, email per SMTP de Gmail amb `npm:nodemailer` pel port 465, perquè el 25 i el 587 estan bloquejats) i `reset-password` (`{ name, code, password }` → `{ ok: true }` o 400 `invalid_code`/`invalid_password`; 5 intents per codi). Secrets: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`. Els errors queden als logs de cada funció al panell.
  - `supabase-config.js` → `window.SUPABASE_CONFIG = { url, publishableKey, authEmailDomain }` (clau publishable `sb_publishable_…`, no l'`anon` legacy). **Versionat**: es publica a GitHub Pages i la clau publishable és pública per disseny (la seguretat la donen l'RLS i les funcions). Mai la clau secreta. Plantilla per a un altre projecte: `supabase-config.example.js`.
  - `db.js` → `window.Db`: `client` (o `null`) i `configError` (motiu si falta la llibreria o la configuració). Sessió només en memòria (`persistSession: false`).
  - `auth.js` → `window.Auth`: `signIn(name, password)`, `createAccount(name, email, password)` (crea o reclama el jugador), `signOut()`, `requestPasswordReset(name)` i `resetPassword(name, code, password)` (canvia la contrasenya i inicia la sessió), asíncrons. Cada jugador és un usuari d'Auth amb un email intern `p-<hex UTF-8 del nom en minúscules>@<authEmailDomain>`; el jugador només escriu la contrasenya. Errors amb `error.code`: `wrongPassword`, `nameTaken`, `network`, `emailConfirmationRequired`, `invalidCode`, `tooManyRequests`, `invalidPassword`, `server`.
  - `games.js` → `window.GAMES`: `{ id, label, ranking: { gameId, extraField, extraLabel } }` per joc. L'objecte `ranking` es passa tal qual a `Ranking.create()`. Els jocs **no** el llegeixen: creen el seu `Ranking` amb la seva pròpia configuració.
  - `ranking.js` → `Ranking.create({ gameId, maxEntries, extraField, extraLabel })`: `load()` i `add({ score, extra })` són **asíncrons** (rebutgen la promesa si falla la connexió; `add` desa la partida del jugador amb sessió, recarrega el Top i retorna l'entrada nova o `null`); `isEmpty`, `entries` i `drawTable(ctx, left, top, highlightEntry)` són síncrons sobre la còpia en memòria. Entrades `{ id, name, score, date, [extraField] }`. Els dos jocs fan servir `extraField: 'level'`.
  - `players.js` → `Players.create()`: `load()` és **asíncron**; `isEmpty`, `names` (ordenats per última partida), `hasAccount(name)`, `registeredName(name)` (grafia registrada o `null`) i `touch(name)` (el puja a dalt) són síncrons. Sense límit; noms sense distingir majúscules.
  - `player-select.js` → `PlayerSelect.create({ ctx, width, height, title, ranking, players, nameMaxLength, defaultName, onPlayerChosen, onExit })`: `start` (tanca la sessió anterior), `isPending`, `draw`, `handleKey`, `handleMouseMove` (retorna si ha consumit l'event), `handleClick`, `handleWheel(deltaY)` (ídem). La llista de jugadors surt de `players` (comuna a tots els jocs) i es desplaça a partir d'11 files (`LIST_VISIBLE_ROWS`); el rànquing que es dibuixa és el del joc. La llista acaba amb «Convidat» i «Nou jugador». Pantalles: `list`, `name`, `password` (jugador amb compte) i `email` → `newPassword` → `repeatPassword` (jugador nou o antic sense compte) i, amb F2 des de `password`, `resetCode` → `resetPassword` → `resetRepeat` (recuperació; Escape hi torna a `password`). Mentre espera el servidor mostra «Connectant…» i ignora l'entrada. `onPlayerChosen( name, { guest } )` rep la grafia registrada (o `defaultName` amb `guest: true` per al convidat, que no es registra). Escape a la primera pantalla crida `onExit()`. Els jocs hi deleguen mentre `gameState === 'choosePlayer'`.
- Els jocs comencen a `gameState = 'loading'` (`loadData()` carrega rànquing i jugadors; si falla, `'loadError'` i Enter reintenta). En acabar la partida desen amb `saveStatus` (`'saving'`/`'saved'`/`'error'`, R reintenta; `'guest'` si juga el convidat, que no desa) i `currentRun` descarta respostes d'una partida anterior. El botó «Jocs» també es mostra a la selecció de jugador (excepte mentre `playerSelect.isPending()`).
- El botó «Jocs», la pausa i el bucle de joc no són a `shared/`: Starship en té una còpia pròpia de l'Arkanoid (decisió de SPEC 13).
- Afegir un joc: crear `games/<id>/index.html` (carregant `../../shared/*.js` abans del seu codi si els fa servir); si fa servir `PlayerSelect`, ha de carregar també el CDN de Supabase, `supabase-config.js`, `db.js`, `auth.js`, `games.js` i `players.js`, crear `Players.create()`, passar `onExit` a `PlayerSelect`, no desar la partida si `guest` i afegir-ne l'entrada, amb la configuració del rànquing, a `GAMES` de `shared/games.js`. El `gameId` i `extraField` de `shared/games.js` han de coincidir amb els de `games/<id>/js/game.js` (`RANKING_GAME_ID`): si es canvia l'un, cal revisar l'altre (si no, la pàgina de puntuacions mostra un rànquing buit). **Cal afegir també el nou `id` al `CHECK` de `scores.game_id` a `supabase/schema.sql`** i tornar-lo a aplicar; si no, `add_score` falla.

## Specs implementades

Totes les specs de `specs/` (01-09) estan en estat `Implemented`:

1. **`01-nucli-jugable-mvp.md`** — nucli jugable: canvas 800x600, pala (teclat i ratolí), pilota amb rebot físic, un nivell fix de blocs (5x8), puntuació (10 punts/bloc), 3 vides, victòria/derrota, reinici amb Espai/Enter.
2. **`02-animacio-explosio-blocs.md`** — animació d'explosió de 4 frames (`EXPLOSION_FRAMES`, 150 ms) en destruir un bloc, purament visual, no bloqueja cap mecànica.
3. **`03-sons-i-sistema-de-nivells.md`** — sons de rebot i de trencament de bloc (tecla M per silenciar), 5 nivells amb graelles generades proceduralment (colors aleatoris per fila), blocs resistents (2 impactes) en nombre creixent per nivell (0/3/6/9/12), puntuació i vides acumulades entre nivells.
4. **`04-powerup-estrella-doble-pilota.md`** — 3 blocs per nivell porten un power-up ocult; en destruir-los cau una estrella groga que, si la pala la captura, activa una segona pilota; amb 2 pilotes actives els blocs valen el doble de punts; perdre una de les dues pilotes no descompta vida.
5. **`05-pausa-i-velocitat-pilota.md`** — velocitat inicial de la pilota reduïda a 3.2 (`BASE_BALL_SPEED_X/Y`); pausa amb P o Escape (`gameState = 'paused'`, overlay "PAUSA") i represa amb Espai o Enter.
6. **`06-estrella-vermella-pilota-de-foc.md`** — 3 blocs per nivell porten una estrella vermella; en capturar-la durant 15 s les pilotes són de foc: destrueixen qualsevol bloc d'un sol cop sense rebotar i deixen una estela vermella (`FIRE_DURATION_FRAMES`).
7. **`07-estrella-verda-vida-extra.md`** — 1 bloc per nivell porta una estrella verda (cau fent zigzag) que, capturada, suma 1 vida (`LIFE_POWERUP_BLOCKS_PER_LEVEL`).
8. **`08-nom-jugador-i-ranquing.md`** — pantalla inicial `enterName` per escriure el nom del jugador (màx. 10 caràcters, per defecte `ANÒNIM`) i rànquing Top 10 persistent a `localStorage` (`arkanoid:ranking:v1`), desat i mostrat en acabar la partida (victòria o derrota).
9. **`09-ranquing-inicial-i-seleccio-jugador.md`** — la pantalla inicial (`selectPlayer`) mostra la taula de puntuacions i permet triar un jugador existent (fletxes amunt/avall + Enter, o ratolí) o crear-ne un de nou; Escape a `enterName` torna a la selecció.

Millores posteriors (canvi directe, sense spec): la pilota s'accelera ×1.1 cada 30 s a partir dels 60 s de cada nivell (`updateLevelTimer`, comptador `levelFrames`; en perdre una vida la pilota torna a la velocitat base del nivell), i en superar un nivell s'atorga un bonus de temps de 200 punts menys 20 per cada 20 s (`calculateTimeBonus`), mostrat a la pantalla de nivell superat.

Ampliació a 10 nivells (canvi directe, sense spec): `TOTAL_LEVELS = 11`, amb 5 patrons nous a `LEVEL_PATTERNS` (`invertedPyramid`, `frame`, `columns`, `zigzag`, `cross`) per als nivells 6-10 i el nivell 11 amb la forma "67" (`sixtySeven`, mapa de bits `SIXTY_SEVEN_BITMAP`); els blocs resistents continuen creixent 3 per nivell.

Estrella blava (canvi directe, sense spec): 1 bloc per nivell la porta; en capturar-la durant 30 s la pilota va ×1.5 més ràpida i s'enganxa al centre de la pala en lloc de rebotar; Espai o clic de ratolí la dispara en línia recta cap amunt (`magnetModeActive`, `launchStuckBalls`). En perdre una vida o canviar de nivell l'efecte es cancel·la.

**Starship** (`13-joc-starship.md`, substitueix el placeholder «Properament»): nau en 2D (fletxes/WASD per `e.code`, taula `MOVE_KEYS`) que dispara mantenint Espai (`FIRE_COOLDOWN_FRAMES`) contra asteroides que cauen en vertical o en diagonal (rebot lateral) i es divideixen gran → 2 mitjans → 2 petits (20/50/100 punts, `ASTEROID_SIZES`). 3 vides (xoc amb la nau, 2 s d'invulnerabilitat), 5 nivells de 60 s amb dificultat a `LEVELS`, pausa i botó «Jocs» com a l'Arkanoid. Gràfics amb paths del canvas, sense assets ni sons. `endGame()` és l'únic punt que desa al rànquing.

**Power-ups de Starship** (`16-power-ups-starship.md`): 5 per nivell (`POWER_UPS_PER_LEVEL`: 2 tret triple, escut, vida extra, bomba). `createPowerUpSchedule()` genera en cada nivell 5 moments aleatoris (cap els darrers 10 s) i `spawnAsteroid()` fa portador (`asteroid.powerUp`) el primer gran que neix a partir de cada moment. `dropCarriedPowerUp()` és l'únic punt que crea un power-up (tret, xoc o bomba); `updatePowerUps()` el fa caure i el recull, i aplica els efectes (`collectPowerUp()`) fora del bucle. Tret triple (`tripleShotFrames`, 10 s, ±15°) i escut (`shieldFrames`, un xoc, màx. 30 s) reinicien la durada en tornar-los a agafar, es mantenen entre vides i nivells i només descompten a `update()` en estat `'playing'`. Vida extra fins a `MAX_LIVES = 5`; la bomba (`detonateBomb()`) destrueix tots els asteroides sencers sumant-ne els punts. Els trets són `{ x, y, vx, vy }` (`createBullet( angle )`). Icones amb `drawPowerUpIcon( type, x, y, size )`, reutilitzada al HUD.

**Jugadors compartits** (`15-jugadors-compartits-entre-jocs.md`): la llista de jugadors de la selecció és comuna a tots els jocs (`shared/players.js`, clau `players:v1`), ordenada per última partida i amb desplaçament a partir d'11 files; el rànquing continua sent per joc.

**Puntuacions i jugadors a Supabase** (`17-puntuacions-i-jugadors-a-supabase.md`): `localStorage` substituït per Supabase (vegeu `shared/` més amunt). Es desen totes les partides; el Top 10 mostra la millor de cada jugador. Sense connexió no es juga. Les dades antigues de `localStorage` s'ignoren. 
**Contrasenyes amb Supabase Auth** (`18-contrasenyes-jugadors-supabase-auth.md`): cada jugador té compte (email intern + contrasenya de mínim 6 caràcters, demanada a cada partida) i un email real privat a `player_contacts` per a la recuperació. Els jugadors antics es reclamen al primer ús. «Convidat» (`ANÒNIM`) juga sense contrasenya i no desa. Només el jugador autenticat desa les seves puntuacions. Des de la selecció de jugador es torna al menú de jocs amb Escape o el botó «Jocs». Cal «Confirm email» desactivat al panell.

**Recuperació de contrasenya per email** (`19-recuperacio-contrasenya-per-email.md`): F2 a la pantalla de contrasenya envia un codi de 6 xifres a l'email privat del jugador (Edge Function `request-password-reset`, SMTP de Gmail) i el jugador en defineix una de nova (`reset-password`) i entra a jugar. Missatge genèric (no revela si el jugador té email), codi de 15 min amb 5 intents, límit d'1 petició per minut i 5 per hora.

Per a properes funcionalitats, seguir el mateix flux: `/spec` per definir la spec a `specs/NN-slug.md`, marcar-la `Approved` manualment i després `/spec-impl NN-slug`.

## Stack

HTML5 Canvas + JavaScript pur (sense eines de build, sense framework, sense `package.json`). Starship ho dibuixa tot amb paths del canvas. El renderitzat de l'Arkanoid es basa en sprites, a partir d'un spritesheet propi del joc (rutes relatives a `games/arkanoid/`).

- `assets/spritesheet-breakout.png` — l'atles de sprites.
- `assets/spritesheet.js` — la taula de coordenades dels sprites (`SPRITES`, `EXPLOSION_FRAMES`) i les funcions auxiliars de càrrega/dibuix (`loadSpritesheet`, `drawSprite`, `drawFrame`). Cal carregar l'spritesheet de forma asíncrona amb `loadSpritesheet(cb)` abans de dibuixar res.
- `assets/sounds/*.mp3` — efectes de so (rebot de la pilota, trencament de bloc).

Convenció de noms dels sprites: els sprites de bloc es consulten com `block_<color>` (p. ex. `block_red`), que `drawSprite` resol contra `SPRITES.blocks[color]`. Colors de bloc/explosió disponibles: gray, red, yellow, cyan, magenta, hotpink, green.

## Flux de treball: desenvolupament basat en specs

Aquest repositori utilitza un flux de treball d'specs en dos passos (skills importades de `Klerith/fernando-skills`, registrades a `skills-lock.json`, definides a `.agents/skills/`):

1. **`/spec <descripció de la funcionalitat>`** — defineix una spec de forma interactiva mitjançant preguntes aclaridores, i després l'escriu a `specs/NN-slug.md` en estat `Draft`. Mai escriu codi.
2. **`/spec-impl <NN-slug>`** — implementa una spec que s'ha marcat manualment com `Approved`. Crea una branca de git `spec-NN-slug`, i després implementa el pla pas a pas, aturant-se per revisió després de cada pas. Mai fa commit automàticament.

Quan es demani construir una nova funcionalitat per al joc, cal prioritzar l'ús de `/spec` primer en lloc d'implementar directament, tret que l'usuari demani explícitament un canvi ràpid/directe.

El comportament de creació de branques de `/spec-impl` es controla amb `specs/.spec-config.yml` (`AutoCreateBranch`, per defecte `true`) — aquest fitxer es genera automàticament amb `/spec` la primera vegada que s'utilitza i no s'hauria d'editar manualment sense necessitat.

## Notes

- El repositori ja està inicialitzat amb git; cada spec s'ha implementat en la seva pròpia branca `spec-NN-slug` seguint el flux `/spec-impl`.
