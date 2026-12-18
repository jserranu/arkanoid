# 22 - Power-up de fulla, enemics voladors i caselles sorpresa a Plop

**Estat:** Implemented
**Depèn de:** SPEC 21 (i reprèn el patró de power-ups temporitzats de SPEC 16)
**Data:** 2026-12-18

**Objectiu:** Afegir a Plop un power-up de fulla de roure (deixat anar a l'atzar pels enemics eliminats o per caselles especials) que durant 10 s permet matar enemics xocant-hi, enemics voladors que fan ones en una franja fixa i caselles que, picades per sota, donen monedes o el power-up.

## Abast

**Dins de l'abast:**

### Power-up «fulla de roure»

- **Un sol tipus de power-up.** Icona: fulla de roure verda dibuixada amb paths del canvas.
- **Origen:**
  - Cada enemic eliminat (escarabat o volador, trepitjat o per xoc amb l'efecte actiu) té una probabilitat `POWER_UP_DROP_CHANCE` (25 %) de deixar-lo anar al centre de l'enemic.
  - Les caselles de power-up (`!`) el deixen anar un cop (vegeu més avall).
- **Comportament un cop aparegut:** surt amb un petit salt cap amunt (`POWER_UP_POP_SPEED`), cau amb gravetat i xoca amb les rajoles sòlides (es queda a sobre del terra; sense moviment horitzontal). Si cau per sota del canvas, es perd.
- **Durada a terra:** `POWER_UP_LIFETIME_FRAMES` (8 s). Els darrers `POWER_UP_BLINK_FRAMES` (3 s) parpelleja; després desapareix.
- **Recollir-lo:** la hitbox del personatge el toca. Activa l'efecte durant `LEAF_DURATION_FRAMES` (10 s); tornar-lo a agafar amb l'efecte actiu reinicia la durada (no s'acumula).
- **Efecte (`leafFrames > 0`):** qualsevol contacte amb un enemic (escarabat o volador) l'elimina amb els mateixos punts que trepitjar-lo (50 o 100).
  - Si el contacte compleix la condició de trepitjar de SPEC 21, és un trepig normal, amb rebot.
  - Si no, l'enemic mor sense que el personatge reboti.
  - Les punxes, els forats i el temps continuen matant.
- **Durada:** `leafFrames` només baixa a `update()` en `'playing'` (no en pausa, `'dying'` ni `'levelComplete'`). L'efecte es perd en morir i en passar de nivell. Els power-ups que hi ha al terra desapareixen en reiniciar o canviar de nivell.
- **Aspecte del personatge amb l'efecte actiu:** aura verda semitransparent al voltant del gla (sense canviar l'spritesheet), que parpelleja els darrers `LEAF_WARNING_FRAMES` (2 s).
- **HUD:** amb l'efecte actiu, a l'esquerra sota la puntuació, la icona de la fulla seguida dels segons restants (arrodonits cap amunt, p. ex. `7 s`). Sense l'efecte no es mostra res.

### Enemics voladors

- Caràcter nou `v` al mapa. Disseny propi dibuixat amb paths del canvas (insecte volador amb ales que bateguen), de `FLYER_WIDTH` × `FLYER_HEIGHT` (32×24), no inspirat en cap enemic de jocs existents.
- **Moviment:** neix centrat a la seva rajola. Va i ve en horitzontal a `FLYER_SPEED` dins d'una franja de ±`FLYER_RANGE` (3 rajoles) al voltant del punt inicial, i gira als extrems. A la vegada fa una ona vertical sinusoidal d'amplitud `FLYER_AMPLITUDE` (20 px) i període `FLYER_WAVE_FRAMES` (90 frames).
- **Vola:** travessa les rajoles sòlides i no l'afecta la gravetat. Pot sortir de la franja visible per dalt del nivell sense problema; mai surt del nivell per l'esquerra ni per la dreta (la franja es retalla a `[0, levelWidth]`).
- **Trepitjar-lo:** mateixa regla que els escarabats (el personatge baixa, `vy > 0`, i la seva base és per sobre de la meitat del volador): l'elimina, suma `FLYER_POINTS` (100) i el personatge rebota. Qualsevol altre contacte mata, excepte amb l'efecte de fulla actiu.
- Pot deixar anar el power-up en morir (mateixa probabilitat).
- Reapareix, com els escarabats, en reiniciar el nivell.

### Caselles sorpresa

- Dos caràcters nous al mapa, tots dos rajoles **sòlides** (el personatge i els escarabats hi poden caminar per sobre i hi xoquen pels costats):
  - `?` **casella de monedes**: cada cop per sota dona 1 moneda (+`COIN_POINTS`, 10) fins a `COIN_BOX_HITS` (5) cops; després queda buida.
  - `!` **casella de power-up**: el primer cop per sota deixa anar el power-up a sobre seu i queda buida.
- **Picar per sota:** quan el personatge puja (`vy < 0`) i el cap topa amb la base d'una casella. Si el cap en toca dues, només compta la que té més a sota el centre horitzontal del personatge. El xoc atura la pujada com un sostre normal.
- **Animació:** la casella fa un salt de `BOX_BUMP_FRAMES` (8 frames, 6 px amunt i torna). La moneda d'una casella `?` surt cap amunt i desapareix sola (`BOX_COIN_FRAMES`, 0,5 s); els punts se sumen en el moment del cop.
- **Aspecte:** casella plena daurada amb un signe (`?` o `!` no distingibles entre ells: el jugador no sap què hi ha fins que la pica; totes dues es dibuixen amb `?`). Casella buida: marró apagat, sense signe. Una casella buida continua sent sòlida i picar-la no fa res.
- Les caselles es tornen a omplir en reiniciar el nivell (com les monedes).

### Nivells

- Els 5 nivells de `games/plop/js/levels.js` incorporen voladors i caselles, a tots els nivells, en nombre creixent:

  | Nivell | Voladors `v` | Caselles `?` | Caselles `!` |
  | --- | --- | --- | --- |
  | 1 | 2 | 3 | 1 |
  | 2 | 3 | 3 | 1 |
  | 3 | 4 | 4 | 1 |
  | 4 | 5 | 4 | 2 |
  | 5 | 6 | 5 | 2 |

- Voladors col·locats sobre forats, a prop de plataformes on cal pujar i als trams que cal saltar.
- Caselles a una alçada a la qual s'arriba saltant des de terra (fila 9 o 10 amb el terra a la fila 13) i amb 2 files lliures a sota, segons la regla de disseny de SPEC 21.
- Tots els nivells s'han de continuar podent completar: es torna a passar el comprovador d'accessibilitat de SPEC 21 (fora del repositori; ignora enemics) després d'afegir les caselles, que són sòlides.

### Documentació

- Actualitzar `CLAUDE.md` (secció de Plop) i `README.md` (elements nous del joc).

**Fora de l'abast (specs futures):**

- Altres tipus de power-up (vida extra, imant de monedes, invulnerabilitat a punxes…).
- Caselles trencables o que matin l'enemic que hi ha a sobre en picar-les.
- Voladors que persegueixen el jugador, que disparen o que apareixen periòdicament sense posició al mapa.
- Sons.
- Sprites per als elements nous (tot amb paths del canvas).
- Comptador de monedes al HUD o vides per monedes.
- Canvis a l'Arkanoid, a Starship o a `shared/`.

## Model de dades

`games/plop/js/levels.js`: caràcters nous als mapes.

| Caràcter | Significat |
| --- | --- |
| `v` | enemic volador (posició inicial, centre de la franja) |
| `?` | casella de monedes (sòlida) |
| `!` | casella de power-up (sòlida) |

Estat nou a `games/plop/js/game.js` (noms orientatius):

```js
let flyers;      // { x, y, startX, baseY, vx, waveFrame, alive }; x/y = cantonada superior esquerra
let boxes;       // { col, row, type: 'coins'|'powerUp', hitsLeft, bumpFrames }
let boxCoins;    // { x, y, frames } monedes que surten d'una casella (només visuals)
let powerUps;    // { x, y, vy, frames } fulles al món; frames = frames que porta a terra/a l'aire
let leafFrames;  // frames restants de l'efecte de fulla (0 = inactiu)
```

- `parseLevel()` continua sent pura i retorna també `flyers` i `boxes`. Les caselles marquen `tiles[row][col] = true`.
- `loadLevel()` copia `flyers` i `boxes`, buida `powerUps` i `boxCoins` i posa `leafFrames = 0`.

Constants (valors inicials, ajustables en implementar):

```js
const POWER_UP_DROP_CHANCE = 0.25;
const POWER_UP_SIZE = 24;
const POWER_UP_POP_SPEED = 6;
const POWER_UP_LIFETIME_FRAMES = 8 * FPS;
const POWER_UP_BLINK_FRAMES = 3 * FPS;
const LEAF_DURATION_FRAMES = 10 * FPS;
const LEAF_WARNING_FRAMES = 2 * FPS;
const FLYER_WIDTH = 32, FLYER_HEIGHT = 24;
const FLYER_SPEED = 1.5;
const FLYER_RANGE = 3 * TILE_SIZE;
const FLYER_AMPLITUDE = 20;
const FLYER_WAVE_FRAMES = 90;
const FLYER_POINTS = 100;
const COIN_BOX_HITS = 5;
const BOX_BUMP_FRAMES = 8, BOX_BUMP_HEIGHT = 6;
const BOX_COIN_FRAMES = 0.5 * FPS;
```

## Pla d'implementació

1. [x] Constants i estat nous. `parseLevel()` reconeix `v`, `?` i `!` (caselles sòlides) i `loadLevel()` en copia el resultat i reinicia `powerUps`, `boxCoins` i `leafFrames`. Dibuix estàtic de les caselles (plena/buida). Afegir provisionalment un `?` i un `!` al nivell 1 per provar. Verificar: el joc funciona igual i les caselles es veuen i són sòlides.
2. [x] Picar caselles per sota a la resolució de l'eix Y del personatge: tria de la casella, animació de salt, `?` dona moneda (+10, moneda que surt i desapareix) fins a 5 cops i queda buida; `!` queda buida (el power-up arriba al pas 3).
3. [x] Power-ups al món: `spawnPowerUp( x, y )`, salt inicial, gravetat i col·lisió amb les rajoles, durada de 8 s amb parpelleig, pèrdua per forat, dibuix de la fulla i recollida. Les caselles `!` en creen un. Recollir-lo posa `leafFrames = LEAF_DURATION_FRAMES`.
4. [x] Efecte de fulla: compte enrere només en `'playing'`, aura verda amb parpelleig final, HUD (icona + segons) i `checkEnemies()` amb l'efecte actiu (trepig normal o mort de l'enemic sense rebot). Es perd en morir i en `startNextLevel()`.
5. [x] Probabilitat de deixar anar el power-up en eliminar un escarabat (trepitjat o per xoc).
6. [x] Voladors: moviment en franja amb ona sinusoidal, dibuix amb ales animades, trepitjar (+100 i rebot), mort per contacte, mort per xoc amb la fulla i probabilitat de power-up. Ordre a `update()`: personatge → enemics → voladors → power-ups → monedes → meta → enemics i voladors (contacte) → mort.
7. [x] Nivells: afegir voladors i caselles als 5 nivells segons la taula de l'abast (substituint les proves del pas 1) i tornar a passar el comprovador d'accessibilitat.
8. [x] Actualitzar `CLAUDE.md` i `README.md`.

## Criteris d'acceptació

- [ ] Picar per sota una casella `?` suma 10 punts i fa sortir una moneda; al 5è cop queda buida i picar-la més no suma res.
- [ ] Picar per sota una casella `!` fa sortir la fulla, que cau a sobre de la casella; la casella queda buida.
- [ ] Les caselles plenes `?` i `!` es veuen iguals; les buides es veuen diferents de les plenes.
- [ ] Les caselles són sòlides: el personatge i els escarabats hi caminen per sobre i hi xoquen pels costats.
- [ ] Picar una casella atura la pujada del personatge i fa l'animació de salt de la casella.
- [ ] En eliminar enemics, aproximadament 1 de cada 4 deixa anar una fulla al seu lloc.
- [ ] La fulla cau amb gravetat fins al terra, parpelleja els darrers 3 s i desapareix als 8 s si no s'agafa; si cau per un forat es perd.
- [ ] Agafar la fulla mostra l'aura verda al personatge i la icona amb el temps restant al HUD; l'efecte dura 10 s i parpelleja els darrers 2 s.
- [ ] Amb l'efecte actiu, tocar un escarabat o un volador de costat o per sota l'elimina, suma els seus punts i el personatge no mor ni rebota.
- [ ] Amb l'efecte actiu, les punxes, els forats i el temps continuen matant.
- [ ] Agafar una fulla amb l'efecte actiu torna el comptador a 10 s.
- [ ] L'efecte i les fulles de terra desapareixen en morir i en passar de nivell; durant la pausa el comptador no avança.
- [ ] Els voladors van i vénen en horitzontal ±3 rajoles fent ones, travessen les rajoles i no surten del nivell.
- [ ] Trepitjar un volador l'elimina, suma 100 punts i fa rebotar el personatge; tocar-lo d'una altra manera sense l'efecte fa perdre una vida.
- [ ] En reiniciar el nivell, voladors, escarabats i caselles tornen a l'estat inicial.
- [ ] Els 5 nivells tenen voladors i caselles segons la taula, i tots es poden completar.
- [ ] Sense tocar res de nou, el joc es comporta com abans (moviment, monedes, meta, rànquing, pausa, botó «Jocs»).
- [ ] L'Arkanoid i Starship funcionen igual que abans.

## Decisions preses i descartades

- **Sí: un sol tipus de power-up (fulla de roure, matar enemics xocant).** Decisió de l'usuari. **No:** diversos tipus aleatoris (més definició; una altra spec si cal).
- **Sí: 25 % de probabilitat per enemic eliminat.** Decisió de l'usuari. **No:** sempre (l'efecte estaria actiu gairebé sempre). **No:** enemics marcats al mapa.
- **Sí: 10 s, reiniciables, visibles al HUD.** Decisió de l'usuari, com els power-ups de SPEC 16. **No:** fins a morir; **no:** un sol xoc.
- **Sí: l'efecte es perd en passar de nivell.** Decisió de l'usuari: cada nivell comença net (a diferència de Starship).
- **Sí: aspecte de fulla de roure i aura verda.** Decisió de l'usuari, coherent amb el tema del gla. **No:** escut d'espines, estrella.
- **Sí: amb l'efecte, xocar dona els mateixos punts.** Decisió de l'usuari. **No:** punts dobles; **no:** invulnerabilitat a punxes.
- **Sí: si el contacte amb l'efecte és un trepig, es fa amb rebot.** Decisió de la spec: no canvia el control que el jugador ja coneix.
- **Sí: voladors amb ona sinusoidal en una franja fixa amb anada i tornada.** Decisió de l'usuari. Previsible per al disseny de nivells. **No:** avançar sempre cap a l'esquerra; **no:** aparició periòdica; **no:** perseguir el jugador.
- **Sí: els voladors travessen rajoles.** Decisió de la spec: volen, i així no cal resoldre col·lisions per a ells.
- **Sí: voladors trepitjables, 100 punts.** Decisió de l'usuari: són més difícils que els escarabats.
- **Sí: el power-up cau amb gravetat i dura 8 s.** Decisió de l'usuari. **No:** flotar quiet; **no:** quedar-se fins a reiniciar.
- **Sí: caselles de monedes (5 cops) i caselles de power-up (1 cop).** Decisió de l'usuari.
- **Sí: `?` i `!` es dibuixen iguals.** Decisió de la spec: la sorpresa és el que fa interessant picar-les; el caràcter del mapa només distingeix el contingut.
- **Sí: caselles sòlides també buides.** Decisió de la spec: no canvien la forma del nivell un cop picades, i l'accessibilitat verificada no depèn de l'estat.
- **Sí: voladors i caselles a tots els nivells, en nombre creixent.** Decisió de l'usuari.
- **No: matar l'escarabat que hi ha a sobre d'una casella en picar-la.** Fora de l'abast.

## Decisions preses durant la implementació

- Caselles: `tiles` continua sent de booleans (les caselles hi són `true`) i `drawTiles()` se les salta amb `findBox( row, col )`; les dibuixa `drawBoxes()`, després de les rajoles. Una rajola de terra just a sota d'una casella no té herba, perquè té una rajola sòlida a sobre.
- Caselles de prova del pas 1 al nivell 1: `?` a la columna 8 i `!` a la 10 de la fila 10, sobre les monedes inicials. Es treuen o es recol·loquen al pas 7.
- Voladors: `parseLevel()` ja els deixa centrats a la rajola (`startX`, `baseY`) i comencen cap a l'esquerra (`vx = -FLYER_SPEED`), com els escarabats.
- Picar: `hitBoxFromBelow()` es crida des de la resolució de l'eix Y de `movePlayer()` només amb `vy < 0`. Entre les caselles de la fila tocada tria la de centre més proper al centre horitzontal del personatge. Una casella buida no fa l'animació de salt.
- Animació de salt de la casella: desplaçament `BOX_BUMP_HEIGHT · sin(π · bumpFrames / BOX_BUMP_FRAMES)`. La moneda d'una casella `?` puja 1,5 rajoles girant (amplada `|cos|`) i es dibuixa abans de la casella, de manera que en surt per darrere. `updateBoxes()` va just després de `updatePlayer()`.
- Fulles: `spawnPowerUp( centerX, centerY )` és l'únic punt que en crea. Si neix dins d'una rajola sòlida, es puja a sobre de la rajola. Una casella `!` la crea just a sobre seu. Col·lisió només vertical (no es mou en horitzontal) amb `rectTouchesSolid()`, un helper genèric nou; `collidesWithTiles()` del personatge queda igual. La fulla es recull a `updatePowerUps()`, que va després de `updateEnemies()`.
- Parpelleig de la fulla: 8 frames visible / 8 invisible (`POWER_UP_BLINK_TICKS`). Dibuix amb `drawLeafIcon( x, y, size )`: el·lipse i tres parells de lòbuls circulars, inclinada 30°, amb nervi central. Es reutilitzarà al HUD.
- Efecte de fulla: `leafFrames` baixa a l'inici de `update()` en `'playing'`. `killPlayer()` el posa a 0, perquè l'aura no es vegi durant l'animació de mort. `loadLevel()` també el posa a 0 (ja ho feia des del pas 1), cosa que cobreix el canvi de nivell.
- Aura: degradat radial verd de radi `LEAF_AURA_RADIUS` (36 px) centrat a la hitbox i dibuixat sota el sprite. Parpelleja amb el mateix ritme que la fulla a terra (`POWER_UP_BLINK_TICKS`). HUD: icona de 24 px i «N s» a la segona línia de l'esquerra (`HUD_LINE_HEIGHT` 32 px).
- `defeatEnemy( enemy, width, height, points )` és l'únic punt on mor un enemic: suma els punts i, amb `Math.random() < POWER_UP_DROP_CHANCE`, crida `spawnPowerUp()` al centre de l'enemic. Rep les mides perquè també la facin servir els voladors (pas 6). El rebot del trepig continua a `checkEnemies()`.
- Contacte: `checkEnemies()` crida `checkEnemyContacts( list, width, height, points )` primer per als escarabats i després per als voladors. És la mateixa regla de trepig, fulla o mort per a tots dos, i el bucle s'atura quan el personatge mor.
- Voladors: `updateFlyers()` mou en horitzontal i gira en arribar als límits de la franja `[max(0, startX − FLYER_RANGE), min(levelWidth − FLYER_WIDTH, startX + FLYER_RANGE)]`. La `y` es calcula a cada frame com `baseY + FLYER_AMPLITUDE · sin(2π · waveFrame / FLYER_WAVE_FRAMES)`. Dibuix propi: cos ovalat taronja amb dues ratlles fosques, un ull cap on vola i dues ales translúcides que bateguen (`FLYER_FLAP_SPEED`).
- Volador de prova al nivell 1 (fila 10, columna 15), al costat de les caselles de prova. Es recol·loca al pas 7.
- Nivells: caselles generades amb un script fora del repositori, que treu els elements de prova i col·loca cada casella a la columna vàlida més propera a la desitjada. Columna vàlida: fila 10 lliure, fila 9 lliure o amb moneda, files 11-12 sense rajoles ni punxes, terra a la fila 13 en ±2 columnes, cap rajola sòlida al costat i ni `P` ni `F` a prop. Totes les caselles són a la fila 10: a la 9 no es podria pujar a sobre des de terra per agafar la fulla d'una `!`.
- Voladors: a la fila 10 sobre els forats curts, a la fila 12 al mig dels forats que es creuen flotant (el personatge que hi baixa flotant els trepitja) i a prop de les plataformes. Posicions: nivell 1 `?`8 `!`10 `?`50 `?`110, `v` (10,60) (6,84); nivell 2 `?`8 `!`40 `?`75 `?`126, `v` (10,50) (10,113) (8,58); nivell 3 `?`8 `!`34 `?`62 `?`94 `?`140, `v` (10,20) (12,44) (10,73) (12,104); nivell 4 `?`8 `!`28 `?`70 `!`87 `?`120 `?`154, `v` (10,19) (12,50) (10,81) (12,135) (10,161); nivell 5 `?`8 `!`29 `?`46 `?`83 `!`107 `?`141 `?`180, `v` (10,15) (12,38) (12,66) (10,89) (12,124) (10,159).
- Comprovador d'accessibilitat refet (l'original de SPEC 21 no s'havia conservat): BFS sobre posicions dempeus (x discretitzada a 8 px) que simula el `updatePlayer()` real amb direcció en dues fases i salt sense premer, toc de 4 o 10 frames, fins al punt més alt o mantingut (flotant). Ignora enemics i voladors. Resultat: els 5 nivells es poden completar, abans i després del canvi. El pas dels voladors s'ha de provar jugant.

## Riscos identificats

| Risc | Mitigació |
| --- | --- |
| Les caselles noves (sòlides) tallen un camí o fan un salt impossible | Regla de 2 files lliures a sota i comprovador d'accessibilitat de SPEC 21 sobre els 5 nivells. |
| Voladors massa durs als forats llargs on cal flotar | Franja i amplitud ajustables; col·locar-los de manera que hi hagi una finestra de pas a cada període de l'ona i provar-los jugant. |
| Picar dues caselles a la vegada | Només compta la que té a sota el centre horitzontal del personatge. |
| La fulla queda dins d'una rajola en sortir d'un enemic a prop d'una paret | Col·lisió de la fulla amb rajoles per eixos com el personatge; si apareix dins d'una rajola sòlida, es col·loca a sobre. |
| El parpelleig de l'aura es confon amb el de la fulla a terra | Aura al voltant del personatge i icona al HUD amb el temps restant. |
| El nombre d'enemics eliminats és baix i la fulla gairebé no surt | Les caselles `!` garanteixen 1-2 fulles per nivell. |

## Què **no** entra en aquesta spec

- Altres power-ups, sons o sprites nous.
- Caselles trencables o que afectin l'enemic de sobre.
- Voladors perseguidors, que disparin o que apareguin sense posició al mapa.
- Comptador de monedes al HUD.
- Canvis a l'Arkanoid, a Starship o a `shared/`.
