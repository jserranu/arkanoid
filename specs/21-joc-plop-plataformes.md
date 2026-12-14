# 21 - Joc Plop: plataformes amb scroll horitzontal

**Estat:** Implemented
**Depèn de:** SPEC 12, SPEC 13, SPEC 14, SPEC 17, SPEC 18
**Data:** 2026-12-12

**Objectiu:** Afegir el joc «Plop» a `games/plop/`, un joc de plataformes amb scroll horitzontal en què el jugador porta un gla (spritesheet propi) que corre, salta i flota a través de 5 nivells fins a la meta, evitant forats, punxes i enemics i recollint monedes.

## Abast

**Dins de l'abast:**

### Joc i menú

- **Joc nou** a `games/plop/index.html` + `games/plop/js/game.js` + `games/plop/js/levels.js`. Canvas 800×600, mateix fons de pàgina que els altres jocs.
- **Menú**: entrada `{ id: 'plop', label: 'Plop', ranking: { gameId: 'plop', extraField: 'level', extraLabel: 'Nivell' } }` a `GAMES` de `shared/games.js`. La pàgina de puntuacions (SPEC 14) hi afegeix la pestanya sola.
- **Supabase**: afegir `'plop'` al `CHECK` de `scores.game_id` a `supabase/schema.sql`. L'usuari torna a aplicar l'script al SQL Editor (si no, `add_score` falla).

### Personatge i spritesheet

- L'spritesheet de l'usuari (`pip_spritesheet.png`, 384×576) es copia a `games/plop/assets/spritesheet-plop.png`. Té frames de 64×64 en una graella de 6 columnes × 9 files:
  - Fila 0: quiet (4 frames). Fila 1: caminar (6). Fila 2: saltar (3). Fila 3: flotar amb fulla (4). Mirant a la dreta.
  - Fila 4: mort (6 frames), sense direcció.
  - Files 5-8: les mateixes animacions que les files 0-3, mirant a l'esquerra (mirall exacte, verificat píxel a píxel).
- El personatge mira cap a l'última direcció en què s'ha mogut i fa servir la fila corresponent; no es gira cap imatge amb el canvas.
- La resta de gràfics (rajoles, enemics, monedes, punxes, meta, fons) es dibuixen amb paths del canvas, com a Starship.

### Controls i física

- `←`/`→` o `A`/`D` (per `e.code`, taula de tecles com `MOVE_KEYS` de Starship) mouen el personatge. Velocitat horitzontal constant, sense inèrcia.
- `Espai`, `↑` o `W` salten si el personatge és a terra. **Salt variable**: deixar anar la tecla mentre puja talla la velocitat vertical (salt més baix).
- **Flotar**: amb la tecla de salt premuda a l'aire i baixant (`vy > 0`), la velocitat de caiguda es limita a `FLOAT_FALL_SPEED`. Es fa servir l'animació de flotar. **Sense límit de durada**: flota mentre la tecla estigui premuda. No fa pujar.
- Gravetat constant, velocitat de caiguda màxima `MAX_FALL_SPEED`. Col·lisions AABB contra les rajoles sòlides, resolent primer l'eix X i després l'Y. Topar amb el sostre atura la pujada.
- El personatge no pot sortir per l'esquerra (x = 0) ni per la dreta del nivell.
- `P`/`Escape` pausa (com a Starship). `preventDefault()` per a `Espai` i fletxes.

### Càmera i nivells

- Cada nivell és un mapa de rajoles de 40×40 px (`TILE_SIZE`), de 15 files (600 px d'alt) i més ample que el canvas. La càmera només es mou en horitzontal: centra el personatge i queda limitada a `[0, ampladaNivell − 800]`. El personatge pot tornar enrere.
- **5 nivells** dissenyats a mà a `games/plop/js/levels.js` (constant global `LEVELS`, array de 5 mapes de text de 15 línies d'igual longitud). Caràcters:

  | Caràcter | Significat |
  | --- | --- |
  | `.` | buit |
  | `#` | terra / bloc sòlid |
  | `o` | moneda |
  | `e` | enemic (posició inicial) |
  | `^` | punxes (ocupen la meitat inferior de la rajola, no són sòlides) |
  | `P` | posició inicial del personatge (exactament una per nivell) |
  | `F` | meta (bandera; exactament una per nivell) |

- Els forats són columnes sense terra a la fila inferior. Caure per sota del canvas mata el personatge.
- Dificultat creixent: el nivell 1 és ample de ~120 rajoles i sense punxes; el 5, de ~200, amb més enemics, punxes i forats. A partir del nivell 3 hi ha forats que només es poden superar flotant. Tots els nivells s'han de poder completar.

### Enemics, monedes, punxes i meta

- **Enemics caminants**: es mouen en horitzontal a `ENEMY_SPEED` i giren en topar amb una paret o en arribar a la vora d'una plataforma (no hi cauen). Afectats per la gravetat només en néixer (es col·loquen sobre terra).
- **Trepitjar**: si el personatge toca un enemic baixant (`vy > 0`, també flotant) i la seva base és per sobre de la meitat de l'enemic, l'enemic desapareix, suma 50 punts i el personatge rebota cap amunt (`STOMP_BOUNCE_SPEED`). Qualsevol altre contacte mata el personatge.
- **Monedes**: tocar-les les recull i suma 10 punts.
- **Punxes**: tocar-les mata el personatge.
- **Meta**: tocar la bandera supera el nivell.

### Vides, temps i puntuació

- **3 vides** (`INITIAL_LIVES`), sense vides extra.
- **Temps**: compte enrere de 200 s per nivell (`LEVEL_TIME_FRAMES`). A 0, el personatge mor.
- **Morir** (enemic, punxes, forat o temps): estat `'dying'`, s'atura el joc i es reprodueix l'animació de mort (fila 4) al lloc de la mort; després resta una vida. Amb vides restants, el nivell **torna a començar des de l'inici**: monedes i enemics reapareixen, el temps torna a 200 s i la puntuació es manté. Amb 0 vides → `'lost'`.
- **Superar el nivell**: +500 punts de meta i +10 punts per segon sencer restant. Estat `'levelComplete'` («Nivell N superat», amb el bonus de temps), Espai/Enter (sense `e.repeat`) passa al següent. Superar el nivell 5 → `'won'`.
- **HUD** (fix, no es desplaça amb la càmera): puntuació, «Nivell N», temps restant i vides.

### Partida, rànquing i navegació (com Starship)

- Mateix cicle que Starship: `'loading'` (carrega rànquing, jugadors **i l'spritesheet**; si falla, `'loadError'` i Enter reintenta), `'choosePlayer'` amb `PlayerSelect` (`title: 'PLOP'`), `'playing'`, `'paused'` (overlay «PAUSA»), `'dying'`, `'levelComplete'`, `'won'`, `'lost'`.
- Rànquing amb `Ranking.create({ gameId: 'plop', extraField: 'level', extraLabel: 'Nivell', ... })` (`RANKING_GAME_ID = 'plop'`). `endGame()` és l'únic punt que desa, amb `saveStatus` i `currentRun` com a Starship; el convidat no desa.
- Botó «Jocs» a la selecció de jugador, `'paused'`, `'won'` i `'lost'`, copiat de Starship (`GAME_MENU_URL = '../../index.html'`).
- Actualitzar `CLAUDE.md` i `README.md` (joc nou i controls).

**Fora de l'abast (specs futures):**

- Sons i tecla `M`.
- Sprites per a rajoles, enemics, monedes, meta o fons (es dibuixen amb el canvas).
- Punts de control a mig nivell.
- Power-ups, vides extra, enemics que disparen, caps finals.
- Doble salt i inhalar o atacar enemics.
- Scroll vertical, pendents, plataformes mòbils, aigua.
- Control amb ratolí, tàctil o gamepad.
- Editor de nivells.
- Extreure a `shared/` el bucle, la pausa o el botó «Jocs».
- Canvis a l'Arkanoid, a Starship o als fitxers de `shared/` (excepte afegir l'entrada a `shared/games.js`).

## Model de dades

Nova entrada a `GAMES` (`shared/games.js`) i nou valor `'plop'` al `CHECK` de `scores.game_id`. Les partides es desen a `scores` amb `extra = level` (nivell en què s'ha acabat; 5 en guanyar), com Starship.

`games/plop/js/levels.js`:

```js
const LEVELS = [
  [ // nivell 1: 15 línies de la mateixa longitud
    '..........................................',
    // ...
    '..P.....o.o.o.......e..............F......',
    '##########...######################.######'
  ],
  // nivells 2-5
];
```

Estat global de `games/plop/js/game.js` (noms orientatius):

```js
// gameState: 'loading', 'loadError', 'choosePlayer', 'playing', 'paused', 'dying', 'levelComplete', 'won', 'lost'
let player = { x, y, vx, vy, onGround, facing: 'right'|'left', animation: 'idle'|'walk'|'jump'|'float', animFrame, animFrames };
let tiles;          // matriu [fila][columna] de booleans sòlids, a partir de LEVELS[level-1]
let coins = [];     // { x, y, collected }
let enemies = [];   // { x, y, vx, alive }
let spikes = [];    // { x, y }
let goal;           // { x, y }
let cameraX;
let score, lives, level, levelFrames;
let dyingFrames;    // frames de l'animació de mort
let jumpHeld;       // tecla de salt premuda
```

Constants (valors inicials, ajustables en implementar):

```js
const CANVAS_WIDTH = 800, CANVAS_HEIGHT = 600, FPS = 60;
const TILE_SIZE = 40;
const TOTAL_LEVELS = 5;
const INITIAL_LIVES = 3;
const LEVEL_TIME_FRAMES = 200 * FPS;
const GRAVITY = 0.5;              // px/frame²
const MAX_FALL_SPEED = 12;
const FLOAT_FALL_SPEED = 1;
const JUMP_SPEED = 12;            // ~3,6 rajoles d'alçada (11 a l'esborrany inicial)
const JUMP_CUT_FACTOR = 0.4;      // en deixar anar la tecla pujant
const PLAYER_SPEED = 4;
const PLAYER_HITBOX = { width: 30, height: 44 };   // dins del frame de 64×64, centrada a baix
const ENEMY_SPEED = 1.2;
const STOMP_BOUNCE_SPEED = 8;
const COIN_POINTS = 10, ENEMY_POINTS = 50, GOAL_POINTS = 500, TIME_BONUS_PER_SECOND = 10;
const SPRITE_SIZE = 64;
const SPRITESHEET_URL = 'assets/spritesheet-plop.png';
const ANIMATIONS = {   // fila per direcció, nombre de frames, frames de joc per frame d'animació
  idle:  { right: 0, left: 5, frames: 4, ticks: 12 },
  walk:  { right: 1, left: 6, frames: 6, ticks: 6 },
  jump:  { right: 2, left: 7, frames: 3, ticks: 8 },
  float: { right: 3, left: 8, frames: 4, ticks: 8 },
  death: { row: 4, frames: 6, ticks: 10 }
};
const RANKING_GAME_ID = 'plop';
const GAME_MENU_URL = '../../index.html';
```

Convencions: origen a dalt a l'esquerra; coordenades del món en px (la càmera resta `cameraX` en dibuixar); velocitats en px/frame.

## Pla d'implementació

1. [x] Copiar `pip_spritesheet.png` a `games/plop/assets/spritesheet-plop.png`. Crear `games/plop/index.html` (UTF-8, `lang="ca"`, mateix ordre de scripts que Starship: CDN de Supabase, `supabase-config.js`, `db.js`, `auth.js`, `games.js`, `players.js`, `ranking.js`, `player-select.js`, `js/levels.js`, `js/game.js`) i `js/game.js` amb el bucle i el fons. Afegir `plop` a `shared/games.js` i al `CHECK` de `supabase/schema.sql`. Verificar: el menú obre Plop sense errors.
2. [x] `levels.js` amb el nivell 1 i parser del mapa (rajoles, monedes, enemics, punxes, `P`, `F`). Dibuix de les rajoles amb càmera fixa. Partida temporalment directa a `'playing'`.
3. [x] Personatge: càrrega de l'spritesheet, física (gravetat, moviment, col·lisions AABB, salt variable), animacions quiet/caminar/saltar segons la direcció.
4. [x] Flotar (tecla de salt premuda baixant) amb `FLOAT_FALL_SPEED` i animació de flotar.
5. [x] Càmera horitzontal limitada al nivell; límits esquerre i dret del personatge.
6. [x] Monedes, meta i HUD (puntuació, nivell, temps, vides).
7. [x] Mort per forat, punxes i temps: estat `'dying'` amb l'animació de mort, pèrdua de vida, reinici del nivell i `'lost'`.
8. [x] Enemics: moviment, gir a parets i vores, trepitjar (+50 i rebot) i mort per contacte lateral.
9. [x] `'levelComplete'` amb bonus de meta i de temps, nivells 2-5 a `levels.js` i `'won'` en superar el 5.
10. [x] Pausa i botó «Jocs», copiats de Starship.
11. [x] `'loading'`/`'loadError'` (incloent l'spritesheet), `PlayerSelect`, `Ranking`, `endGame()` amb `saveStatus`/`currentRun` i taula final, com a Starship.
12. [x] Actualitzar `CLAUDE.md` i `README.md`.

## Criteris d'acceptació

- [ ] El menú mostra «Plop» i l'obre amb `file://` sense errors a la consola; la pàgina de puntuacions té la pestanya «Plop».
- [ ] Amb `schema.sql` reaplicat, una partida de Plop d'un jugador autenticat es desa a `scores` amb `game_id = 'plop'`.
- [ ] El personatge es dibuixa amb l'spritesheet: animació de quiet, caminar, saltar i flotar, mirant a la dreta o a l'esquerra segons l'última direcció.
- [ ] `←`/`→` i `A`/`D` mouen el personatge; `Espai`, `↑` i `W` salten només des de terra.
- [ ] Un toc curt de salt fa un salt visiblement més baix que mantenir la tecla.
- [ ] Mantenir la tecla de salt mentre baixa fa caure lentament amb l'animació de flotar, sense límit de temps; deixar-la anar torna a la caiguda normal.
- [ ] El personatge no travessa terra, parets ni sostres i no surt per l'esquerra ni per la dreta del nivell.
- [ ] La càmera segueix el personatge en horitzontal i no mostra res fora dels límits del nivell; el HUD no es desplaça.
- [ ] Recollir una moneda suma 10 punts i la fa desaparèixer.
- [ ] Caure sobre un enemic l'elimina, suma 50 punts i fa rebotar el personatge; tocar-lo de costat o per sota fa perdre una vida.
- [ ] Els enemics giren en topar amb una paret i en arribar a la vora d'una plataforma.
- [ ] Tocar punxes, caure per un forat o esgotar els 200 s reprodueix l'animació de mort i resta una vida.
- [ ] Després de perdre una vida el nivell torna a començar: monedes i enemics reapareixen, el temps torna a 200 s i la puntuació no canvia.
- [ ] Amb 0 vides la partida passa a `'lost'`, es desa (excepte el convidat) i es mostra la taula amb l'entrada ressaltada.
- [ ] Tocar la meta suma 500 punts més 10 per segon restant i mostra «Nivell N superat»; Espai/Enter comença el nivell següent.
- [ ] Hi ha 5 nivells; a partir del nivell 3 hi ha almenys un forat que només se supera flotant; tots es poden completar.
- [ ] Superar el nivell 5 porta a `'won'` i desa la partida amb `level: 5`.
- [ ] `P`/`Escape` pausa i Espai/Enter reprèn; durant la pausa res es mou ni el temps avança.
- [ ] El botó «Jocs» apareix a la selecció de jugador, `'paused'`, `'won'` i `'lost'` i porta al menú; la partida abandonada des de la pausa no es desa.
- [ ] Si falla la càrrega (Supabase o spritesheet) es mostra l'error i Enter reintenta.
- [ ] L'Arkanoid i Starship funcionen igual que abans.

## Decisions preses i descartades

- **Sí: personatge original (gla amb barret) amb l'spritesheet de l'usuari.** **No:** Kirby ni cap altre personatge o nivell de jocs existents; el gènere de plataformes sí.
- **Sí: nom «Plop», carpeta `games/plop/`, `gameId` `'plop'`.** Decisió de l'usuari.
- **Sí: files 5-8 de l'spritesheet per mirar a l'esquerra.** Verificat que són el mirall exacte de les 0-3. **No:** girar la imatge amb `ctx.scale(-1, 1)`.
- **Sí: rajoles, enemics, monedes i meta amb paths del canvas.** Decisió de l'usuari; l'spritesheet només té el personatge.
- **Sí: scroll horitzontal amb nivells de mapes de text.** Decisió de l'usuari. **No:** pantalles fixes. **No:** scroll vertical.
- **Sí: córrer, salt variable i flotar sense límit.** Decisió de l'usuari. **No:** doble salt; **no:** límit de 2 s al vol (els forats llargs es dissenyen comptant que es pot flotar indefinidament).
- **Sí: Espai/↑/W per saltar i flotar amb la mateixa tecla.** Decisió de l'usuari. **No:** tecles separades Z/X.
- **Sí: 5 nivells, superats tocant la meta.** Decisió de l'usuari.
- **Sí: enemics caminants, monedes, forats, punxes i temps límit.** Decisió de l'usuari.
- **Sí: 200 s per nivell, 10 punts per segon restant.** Decisió de l'usuari.
- **Sí: moneda 10, enemic 50, meta 500.** Decisió de l'usuari.
- **Sí: en morir es reprèn a l'inici del nivell amb la puntuació mantinguda.** Decisió de l'usuari. **No:** punt de control. Tornar a agafar les monedes després de morir costa una vida, per això no es resten.
- **Sí: com Starship pel que fa a vides, rànquing a Supabase, selecció de jugador, pausa i botó «Jocs», sense sons.** Decisió de l'usuari.
- **Sí: els enemics giren a les vores de les plataformes.** Decisió de la spec: fa el comportament previsible i evita que caiguin pels forats.
- **Sí: el personatge pot tornar enrere.** Decisió de la spec, més senzill que bloquejar la càmera.
- **Sí: l'spritesheet es carrega a `'loading'`.** Així no hi ha cap estat en què es dibuixi el personatge sense imatge.
- **Sí: dibuixar el frame de 64×64 a mida real amb una hitbox més petita.** Escalar pixel art a mides no enteres en desdibuixa els píxels.

## Decisions preses durant la implementació

- `schema.sql`: a més d'afegir `'plop'` al `CHECK` del `create table`, es recrea la restricció `scores_game_id_check` amb `alter table ... drop constraint if exists` + `add constraint`, perquè `create table if not exists` no actualitza el `CHECK` d'una taula que ja existeix i reaplicar l'script no hauria tingut cap efecte.
- `levels.js` es crea al pas 1 amb `LEVELS = []` perquè `index.html` ja el carrega i no hi hagi cap 404 a la consola.
- Fons: degradat vertical de cel (`SKY_TOP_COLOR` → `SKY_BOTTOM_COLOR`), dibuixat a cada frame.
- `parseLevel( map )` és pura (retorna `{ tiles, coins, enemies, spikes, start, goal, width }`) i `loadLevel()` en copia el resultat a l'estat global; així reiniciar el nivell en morir (pas 7) és tornar a cridar `loadLevel()`. Les posicions dels elements són la cantonada superior esquerra de la seva rajola.
- Rajoles: terra marró amb vora fosca i una franja d'herba de 8 px a les que no tenen cap rajola sòlida a sobre. Només es dibuixen les columnes visibles.
- Nivell 1 (120 rajoles): terra de 2 files, 3 forats de 3 rajoles, dues plataformes, un obstacle de 2 rajoles, una escala que porta a una plataforma alta, 19 monedes i 3 enemics.
- `JUMP_SPEED` passa d'11 a 12 (salt de ~144 px, 3,6 rajoles). La hitbox fa 44 px d'alt, i per passar per sota d'una plataforma calen 2 rajoles lliures (80 px). Amb el terra a la fila 13, les plataformes doncs han de ser a la fila 10 o més amunt, a 3 rajoles del terra (120 px). Amb 11, el salt arribava a ~121 px, massa just.
- Regla de disseny de nivells: les plataformes sota les quals s'ha de poder passar tenen 2 files lliures a sota, i cap plataforma no és a més de 3 rajoles per sobre del punt des d'on s'hi salta.
- Col·lisions: el rang de rajoles tocades es calcula amb `Math.ceil( (y + alçada) / TILE_SIZE ) - 1` (i igual per a X). Amb `floor( y + alçada - 1 )` no es detectaven penetracions de menys d'1 px, i `onGround` alternava entre cert i fals sobre les plataformes.
- Salt: es demana amb el `keydown` d'una tecla de salt sense `e.repeat` (`jumpRequested`) i només s'aplica si el personatge és a terra. Mantenir la tecla no encadena salts. El tall del salt variable es fa al `keyup` si no queda cap altra tecla de salt premuda i `vy < 0`.
- Animació de salt: no es cicla. El frame es tria per `vy`: 0 en pujar, 1 al punt més alt (`|vy| ≤ JUMP_APEX_SPEED`) i 2 en baixar.
- El frame de 64×64 es dibuixa centrat en horitzontal sobre la hitbox i amb la fila 62 del frame (`SPRITE_FOOT_Y`, on acaben els peus a l'spritesheet) a la base de la hitbox. `imageSmoothingEnabled = false`.
- Flotar (`player.floating`) es decideix a cada frame després d'aplicar la gravetat: a l'aire, `vy > 0` i una tecla de salt premuda. Per tant, mantenir la tecla des del salt hi enllaça sol en passar el punt més alt, i caure d'una vora amb la tecla premuda també flota. L'animació de flotar es cicla com la de quiet i la de caminar.
- Càmera: `cameraX` s'arrodoneix a píxels sencers perquè rajoles i personatge es desplacin igual, sense tremolor d'1 px. `loadLevel()` la recol·loca en carregar el nivell. Els límits laterals del personatge s'apliquen després de les col·lisions, i per dalt pot sortir del canvas.
- Monedes: el·lipse daurada (`COIN_RADIUS` 10) centrada a la rajola, amb una ratlla vertical. Es recullen quan la hitbox del personatge toca el quadrat que circumscriu la moneda.
- Meta: pal blanc de 3 rajoles d'alt que puja des de la base de la rajola `F`, amb un banderí vermell. La zona que cal tocar és una franja de 16 px d'ample al voltant del pal (`GOAL_HIT_WIDTH`), de tota l'alçada del pal.
- HUD: text blanc amb contorn blau fosc (es llegeix sobre el cel). «Punts: N» a l'esquerra, «Nivell N · S s» al centre i, a la dreta, una icona per vida (frame de quiet a 32×32, meitat exacta del frame). El temps restant s'arrodoneix cap amunt (`getRemainingSeconds()`): mostra 200 en començar i 0 només quan s'ha esgotat.
- `levelFrames` només avança a `update()` en `'playing'`.
- Mort (`killPlayer()` → `'dying'` → `updateDying()`): l'animació de 6 frames × 10 ticks es queda a l'últim frame, i el joc espera 30 frames més (`DEATH_HOLD_FRAMES`, 1,5 s en total). Llavors resta la vida, que el HUD mostra en aquell moment, i torna a cridar `loadLevel()` o passa a `'lost'`. `checkDeath()` va després de `checkGoal()`, de manera que tocar la meta i morir al mateix frame compta com a meta.
- Forat: el personatge mor quan la hitbox surt del tot per sota del canvas (`y > CANVAS_HEIGHT`). Per poder veure l'animació, es recol·loca amb els peus a la vora inferior del canvas.
- Punxes: tres triangles grisos a la meitat inferior de la rajola. La zona mortal és aquesta meitat inferior amb 4 px menys a cada costat (`SPIKE_INSET`), perquè tocar-ne la punta del dibuix de lluny no mati.
- Enemics: escarabat lila de 32×26 (closca en cúpula, ulls que miren cap on camina i dues potes que alternen). Disseny propi, no inspirat en cap enemic de jocs existents.
  - `placeEnemy()`, a `loadLevel()`, el centra a la seva rajola i el baixa fins al primer terra que té a sota: és la «gravetat només en néixer». Comença caminant cap a l'esquerra.
  - Gira si el punt de davant (després de moure's) és una rajola sòlida a l'alçada del cos, si no hi ha terra a sota d'aquest punt o si surt del nivell.
- Ordre a `update()`: personatge → enemics → monedes → meta → `checkEnemies()` → `checkDeath()`. Trepitjar posa `vy = -STOMP_BOUNCE_SPEED`; amb la tecla de salt premuda el personatge flota quan torna a baixar.
- `completeLevel()` suma la meta i el bonus de temps (segons sencers restants, `floor`) i desa `lastTimeBonus = { seconds, points }` per a l'overlay. Al nivell 5 passa directament a `'won'`, sense la pantalla de nivell superat, com Starship.
- Overlay «Nivell N superat» (`drawOverlayText()`): fons negre semitransparent, línies «Meta: +500», «Temps: S s × 10 = +X» i «Prem Espai o Enter per continuar». Espai/Enter sense `e.repeat` (`startNextLevel()`).
- Nivells 2-5 generats amb un script fora del repositori que escriu `levels.js` sencer (el nivell 1 hi surt idèntic), amb forats que només es creuen flotant de 8-9 (nivell 3), 10-11 (nivell 4) i 9-12 rajoles (nivell 5). Els nivells 4 i 5 tenen replans de terra elevat de 2-3 rajoles i llits de punxes amb plataformes a sobre.
- Verificació dels nivells amb un comprovador d'accessibilitat (fora del repositori). Fa una cerca en amplada sobre les posicions dempeus i, des de cada una, simula amb el `updatePlayer()` real combinacions de direcció (6-900 frames) i de salt (sense salt, toc curt, mig, fins al punt més alt i mantingut, que vol dir flotar). Els enemics s'ignoren. Resultat: els 5 nivells es poden completar flotant; l'1 i el 2 també sense flotar; el 3, el 4 i el 5 no.
- Pausa: `P`/`Escape` només des de `'playing'`; Espai/Enter sense `e.repeat` la treuen. `jumpRequested` només es marca en `'playing'`, perquè l'Espai que treu la pausa no faci saltar el personatge en reprendre. El tall del salt variable continua aplicant-se al `keyup` encara que sigui en pausa: deixar anar la tecla durant la pausa escurça el salt en reprendre, com si s'hagués deixat anar jugant.
- Botó «Jocs» a `(664, 52)`, 8 px més avall que a Starship, perquè no toqui les icones de vida del HUD (32 px d'alt). Mateix dibuix que a Starship, amb la font Arial de Plop.
- Càrrega: `loadSpritesheet()` retorna una promesa i entra al `Promise.all` de `loadData()` amb el rànquing i els jugadors. Si ja s'ha carregat en un intent anterior, es resol de seguida i no es torna a demanar. Si falla, l'error porta `spritesheet: true` i el missatge és «No s'han pogut carregar els gràfics del joc»; si falla Supabase, el mateix missatge que Starship.
- `createInitialState()` (com a Starship) reinicia puntuació, vides, nivell, `saveStatus` i `currentRun` i crida `loadLevel()`. Es crida a `initGame()` abans de `loadData()` i en tornar a jugar des de `'won'`/`'lost'`, de manera que el nivell 1 es veu enfosquit darrere de la càrrega i de la selecció de jugador. Mentre es carrega, el personatge i les vides del HUD no es dibuixen perquè encara no hi ha imatge (es mantenen les guardes `if ( !spritesheet )`).
- `endGame()` és l'únic punt que desa: el criden `completeLevel()` al nivell 5 (`'won'`, `extra: 5`) i `updateDying()` amb 0 vides (`'lost'`). Taula final, missatges de `saveStatus` i R per reintentar copiats de Starship, amb la font Arial de Plop.

## Riscos identificats

| Risc | Mitigació |
| --- | --- |
| Travessar rajoles a velocitat alta (tunneling) | `MAX_FALL_SPEED` < `TILE_SIZE` i resolució de col·lisions per eixos a cada frame. |
| Nivells impossibles o massa fàcils amb el vol il·limitat | Els valors de física es fixen abans de dissenyar els nivells 2-5, i cada nivell es prova sencer. |
| Morir en trepitjar un enemic a la cantonada | Prioritzar el trepitjar quan `vy > 0` i la base del personatge és per sobre de la meitat de l'enemic. |
| Oblidar reaplicar `schema.sql` | Recordar-ho a l'usuari en implementar; sense això el desament mostra `saveStatus = 'error'`. |
| Imatges amb `file://` (canvas «tainted») | Només es dibuixa la imatge, no se'n llegeixen píxels amb `getImageData`. |
| Espai/fletxes fan scroll de la pàgina | `preventDefault()` al `keydown`. |

## Què **no** entra en aquesta spec

- Sons, punts de control, power-ups, doble salt, scroll vertical o plataformes mòbils.
- Sprites per a res que no sigui el personatge.
- Control amb ratolí, tàctil o gamepad, i editor de nivells.
- Refactor del codi comú entre jocs.
