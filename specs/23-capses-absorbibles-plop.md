# 23 - Capses que el Plop absorbeix i llança

**Estat:** approved
**Depèn de:** SPEC 21 i SPEC 22
**Data:** 2026-12-27

**Objectiu:** Afegir a Plop capses de fusta sòlides que el personatge pot absorbir a distància (fins a 2) i llançar en línia recta per eliminar enemics, a canvi de no poder flotar mentre en porta.

## Abast

**Dins de l'abast:**

### Capses al nivell

- Caràcter nou `c` al mapa. És un objecte diferent de les caselles sorpresa `?` i `!` de SPEC 22, que no canvien.
- La capsa ocupa una rajola sencera (40×40) i és **sòlida**: s'hi pot pujar i barra el pas al personatge i als escarabats, que giren en trobar-la. Els voladors la travessen, com les rajoles.
- **Gravetat:** si la cel·la de sota queda lliure, la capsa cau rajola a rajola fins a trobar suport. En una pila, absorbir la de baix fa baixar la de dalt.
- Una capsa no cau sobre el personatge ni sobre un escarabat viu: espera que la cel·la de sota quedi lliure. Mai no fa mal.
- Si cau per sota del mapa, desapareix.
- Les capses tornen al seu lloc en reiniciar el nivell.
- **Aspecte:** caixa de fusta amb marc i travesser en diagonal, dibuixada amb paths del canvas. S'ha de distingir de les caselles daurades i de les caselles buides marrons.

### Absorbir (tecla X)

- Cada pulsació de `KeyX` absorbeix com a màxim una capsa. L'autorepetició del teclat no compta.
- Capsa triada: la més propera que compleixi totes aquestes condicions.
  - És davant del personatge, segons `player.facing`.
  - La distància horitzontal entre vores és de com a màxim `ABSORB_RANGE` (3 rajoles).
  - El solapament vertical amb la hitbox del personatge és d'almenys mitja rajola.
  - No hi ha cap rajola sòlida ni casella entremig, a la fila de la capsa.
- Si dues capses són a la mateixa distància, es tria la de més solapament vertical.
- Es pot absorbir des de terra o a l'aire.
- El personatge porta com a màxim `MAX_CARRIED_CRATES` (2) capses. Amb 2 capses, o sense cap capsa a l'abast, la tecla no fa res.
- La capsa deixa de ser sòlida i compta com a portada en el moment de la pulsació. L'animació de xuclat (`ABSORB_FRAMES`, la capsa s'encongeix cap al personatge) és només visual.

### Llançar (tecla C)

- Cada pulsació de `KeyC` llança una capsa, sense autorepetició. Sense capses no fa res.
- La capsa surt del centre del personatge, cap on mira, en línia recta horitzontal i sense gravetat, a `THROWN_CRATE_SPEED`.
- Es pot llançar des de terra o a l'aire.
- La capsa llançada fa `THROWN_CRATE_SIZE` (28×28), menys que la capsa del nivell, i no és sòlida.
- **Contra un enemic** (escarabat o volador): l'elimina i la capsa es trenca. Una capsa elimina un sol enemic.
  - Dona els mateixos punts que trepitjar-lo (50 o 100).
  - Pot deixar anar la fulla amb la probabilitat de SPEC 22, perquè passa per `defeatEnemy()`.
- **Contra una rajola, una casella o una altra capsa:** només es trenca la capsa llançada. No activa les caselles `?` ni `!`, ni trenca la capsa del nivell.
- Travessa monedes, punxes, fulles i la meta sense cap efecte.
- En sortir de la zona visible desapareix.
- En trencar-se es veuen uns fragments durant `CRATE_BREAK_FRAMES`, només visuals.

### Efecte de portar capses

- **No es pot flotar:** amb 1 o 2 capses, mantenir la tecla de salt mentre es baixa no frena la caiguda. La velocitat i el salt no canvien.
- Absorbir una capsa mentre es flota atura la flotació.
- Llançar l'última capsa a l'aire permet tornar a flotar de seguida, si es manté la tecla de salt.
- **Plop inflat:** el personatge es dibuixa un `CARRIED_CRATE_SCALE` (50 %) més ample per cada capsa, centrat i amb els peus al mateix lloc. La hitbox no canvia.
- **HUD:** una icona de capsa per cada una que porta, a l'esquerra, a la tercera línia. La segona queda reservada a l'efecte de fulla. Sense capses no es mostra res.
- Les capses que porta es perden en morir i en passar de nivell.

### Nivells

- Capses als 5 nivells de `games/plop/js/levels.js`, com a munició opcional:

  | Nivell | Capses `c` | Piles de 2 incloses |
  | --- | --- | --- |
  | 1 | 3 | 0 |
  | 2 | 4 | 1 |
  | 3 | 5 | 1 |
  | 4 | 6 | 1 |
  | 5 | 7 | 2 |

- Regles de col·locació:
  - Cada capsa té terra o una altra capsa a sota. Les piles són de 2 com a màxim.
  - 3 files lliures sobre la capsa més alta, perquè s'hi pugui passar per sobre saltant.
  - Cap rajola sòlida als costats, ni punxes ni forats a menys de 2 columnes.
  - Mai sota una casella `?` o `!`, ni a menys de 2 columnes de `P` o de `F`.
  - Cap enemic `e` a sobre d'una capsa ni tancat entre dues capses.
  - A prop dels enemics, perquè tinguin utilitat.
- Tots els nivells s'han de poder completar sense absorbir cap capsa.

### Documentació

- `CLAUDE.md`: apartat nou dins de la secció de Plop, amb el caràcter `c`, els noms del codi i les regles de col·locació.
- `README.md`: tecles X i C, capses i restricció de flotar.

**Fora de l'abast (specs futures):**

- Capses que tallin el camí i calgui absorbir, o trencaclosques amb capses.
- Empènyer capses, deixar-les a terra o tornar a agafar una capsa llançada.
- Capses amb contingut (monedes, fulla) o de tipus diferents.
- Absorbir enemics, monedes o caselles.
- Controls configurables, ratolí o tàctil.
- Sons i sprites nous.
- Canvis a l'Arkanoid, a Starship, a `shared/` o a Supabase.

## Model de dades

`games/plop/js/levels.js`: caràcter nou als mapes.

| Caràcter | Significat |
| --- | --- |
| `c` | capsa que es pot absorbir (sòlida, cau amb gravetat) |

Estat nou a `games/plop/js/game.js`. El codi fa servir `crate` per a les capses, perquè `boxes` ja són les caselles de SPEC 22:

```js
let crates;            // { col, row, offsetY, vy }; offsetY <= 0: desplaçament visual mentre cau
let carriedCrates;     // 0..MAX_CARRIED_CRATES
let thrownCrates;      // { x, y, vx }; x/y = cantonada superior esquerra
let absorbedCrates;    // { x, y, frames } animació de xuclat (només visual)
let crateBreaks;       // { x, y, frames } fragments (només visual)
let absorbRequested;   // s'ha premut X des de l'últim update
let throwRequested;    // s'ha premut C des de l'últim update
```

Constants (valors inicials, ajustables en implementar):

```js
const ABSORB_KEY = 'KeyX';
const THROW_KEY = 'KeyC';
const MAX_CARRIED_CRATES = 2;
const ABSORB_RANGE = 3 * TILE_SIZE;
const ABSORB_FRAMES = 12;
const THROWN_CRATE_SIZE = 28;
const THROWN_CRATE_SPEED = 10;         // px/frame
const CRATE_BREAK_FRAMES = 20;
const CARRIED_CRATE_SCALE = 0.5;       // amplada extra del dibuix per capsa
```

Convencions:

- `parseLevel()` continua sent pura i retorna també `crates`. Les capses **no** es marquen a `tiles`, perquè es mouen i desapareixen.
- `isSolidTile( row, col )` retorna també `true` si hi ha una capsa a la cel·la. Així el personatge, els escarabats i les fulles hi xoquen sense codi nou de col·lisions.
- En caure, la capsa ocupa de seguida la cel·la de sota (`row++`) i `offsetY` anima el recorregut. La col·lisió sempre és sobre la graella.
- `loadLevel()` assigna `crates` abans de `placeEnemy()`, i reinicia tot l'estat nou.

## Pla d'implementació

1. [x] Constants i estat nous. `parseLevel()` reconeix `c`, `loadLevel()` en copia el resultat i `isSolidTile()` té en compte les capses. Dibuix amb `drawCrates()`. L'herba de `drawTiles()` es decideix amb `tiles`, perquè no canviï sota una capsa. Capses provisionals al nivell 1: una de sola i una pila de 2. Verificar: s'hi pot pujar, barren el pas i els escarabats hi giren.
2. [x] Absorbir amb X: petició al `keydown` només en `'playing'` i sense `e.repeat`, tria de la capsa, límit de 2, animació de xuclat i icones al HUD (`drawCrateIcon()`). Verificar: absorbeix davant i no darrere, i no travessa parets.
3. [x] Gravetat de les capses amb `updateCrates()`: caiguda per cel·les, espera si hi ha el personatge o un escarabat a sota i pèrdua per sota del mapa. Verificar amb la pila provisional.
4. [x] Llançar amb C: `updateThrownCrates()` amb moviment recte, trencament contra sòlids, fragments i desaparició fora de la zona visible.
5. [x] Impacte de les capses llançades contra escarabats i voladors amb `defeatEnemy()`: un sol enemic per capsa.
6. [x] Portar capses: sense flotació a `updatePlayer()`, dibuix inflat a `drawPlayer()` i pèrdua de les capses a `killPlayer()` i `loadLevel()`.
7. [x] Nivells: treure les capses provisionals, col·locar les definitives segons la taula i passar un comprovador d'accessibilitat fora del repositori, com a SPEC 22, amb les capses com a sòlids fixos i també sense capses.
8. [x] Actualitzar `CLAUDE.md` i `README.md`.

Ordre a `update()`: personatge → absorbir i llançar → capses → caselles → enemics → voladors → capses llançades → power-ups → monedes → meta → enemics i voladors (contacte) → mort.

## Criteris d'acceptació

- [ ] El joc carrega sense errors a la consola.
- [ ] El personatge pot caminar per sobre d'una capsa i hi xoca pels costats; els escarabats giren en trobar-la.
- [ ] Prémer X amb una capsa davant a 3 rajoles o menys la fa desaparèixer del nivell i afegeix una icona al HUD.
- [ ] Prémer X amb la capsa darrere, a més de 3 rajoles o darrere d'una paret no fa res.
- [ ] Amb 2 capses, prémer X no absorbeix cap més capsa.
- [ ] Mantenir premuda X o C només fa una acció.
- [ ] En absorbir la capsa de baix d'una pila, la de dalt cau i queda a terra.
- [ ] Una capsa no cau mentre el personatge o un escarabat és a la cel·la de sota.
- [ ] Prémer C llança una capsa en línia recta cap on mira el personatge i treu una icona del HUD.
- [ ] Prémer C sense capses no fa res.
- [ ] Una capsa llançada elimina un escarabat (+50) o un volador (+100) i es trenca; un segon enemic darrere del primer sobreviu.
- [ ] Una capsa llançada es trenca contra una rajola, una casella o una altra capsa, sense activar la casella ni trencar l'altra capsa.
- [ ] Una capsa llançada que surt de la zona visible no elimina enemics fora de pantalla.
- [ ] Amb alguna capsa, mantenir la tecla de salt mentre es cau no frena la caiguda.
- [ ] Llançar l'última capsa a l'aire amb la tecla de salt premuda fa flotar el personatge.
- [ ] El personatge es veu més ample amb 1 capsa i encara més amb 2, amb els peus a la mateixa alçada.
- [ ] En morir i en passar de nivell, el personatge no porta cap capsa i les del nivell són al seu lloc inicial.
- [ ] En pausa, les capses llançades i les que cauen no es mouen, i X i C no fan res.
- [ ] Els 5 nivells tenen les capses de la taula i es poden completar sense absorbir-ne cap.
- [ ] Sense fer servir X ni C, monedes, caselles, fulla, enemics, meta i rànquing funcionen com abans.
- [ ] L'Arkanoid i Starship funcionen igual que abans.

## Decisions preses i descartades

- **Sí: objecte nou i sòlid.** Decisió de l'usuari. **No:** reutilitzar les caselles `?` i `!`; **no:** capses que es travessen.
- **Sí: aspirar a distància amb una tecla.** Decisió de l'usuari. **No:** absorbir només tocant-la; **no:** automàtic en tocar-la.
- **Sí: 2 capses com a màxim.** Decisió de l'usuari. **No:** 1, 3 o sense límit.
- **Sí: X absorbeix i C llança.** Decisió de l'usuari. Amb capacitat 2 calen dues tecles, perquè amb una sola seria ambigu què fer quan se'n porta una.
- **Sí: trajectòria recta i horitzontal.** Decisió de l'usuari: és previsible. **No:** arc amb gravetat; **no:** lliscar per terra.
- **Sí: un enemic per capsa, i la capsa es trenca.** Decisió de l'usuari. **No:** travessar enemics; **no:** recuperar la capsa.
- **Sí: els mateixos punts que trepitjar.** Decisió de l'usuari. **No:** el doble ni la meitat.
- **Sí: gravetat a les capses.** Decisió de l'usuari. Permet piles. **No:** capses fixes a l'aire.
- **Sí: portar capses impedeix flotar.** Decisió de l'usuari: la munició té un cost. **No:** anar més lent; **no:** només efecte visual.
- **Sí: capses perdudes en morir i en passar de nivell.** Decisió de l'usuari, com l'efecte de fulla. **No:** conservar-les.
- **Sí: munició opcional, de 3 a 7 per nivell.** Decisió de l'usuari. **No:** obstacles obligatoris; **no:** només a partir del nivell 3.
- **Sí: HUD i Plop inflat.** Decisió de l'usuari. **No:** capses dibuixades sobre el cap.
- **Sí: inflar escalant el dibuix en horitzontal.** Decisió de la spec: no cal tocar l'spritesheet i la hitbox es manté, de manera que els salts no canvien.
- **Sí: es pot absorbir i llançar a l'aire.** Decisió de la spec: cal per tocar voladors i per tornar a flotar sobre un forat.
- **Sí: caiguda per cel·les.** Decisió de la spec: evita col·lisions amb capses a mig camí. **No:** física contínua amb rectangles.
- **Sí: les capses que cauen esperen i no fan mal.** Decisió de la spec: evita aixafar o encallar el personatge. **No:** eliminar enemics deixant-los caure una capsa a sobre.
- **Sí: la capsa llançada desapareix fora de la zona visible.** Decisió de la spec: no s'eliminen enemics que el jugador no veu.

## Decisions preses durant la implementació

- **Una capsa que cau sobre una fulla la puja a sobre** (pas 3). La fulla es recol·loca contra la rajola més baixa que toca i, si no, quedaria tancada dins de la capsa sense poder-se recollir.
- **`CARRIED_CRATE_SCALE` passa del 12 % al 50 %.** Decisió de l'usuari: vol que s'infli més en absorbir una capsa.
- **Cap capsa a la columna del costat d'una casella** (pas 7). Ho complien les regles, però la casella feia incòmode el salt per sobre de la capsa.

## Riscos identificats

| Risc | Mitigació |
| --- | --- |
| El jugador arriba a un forat llarg amb capses i no pot flotar | C sempre permet desfer-se'n, també a l'aire o contra una paret. Es documenta al `README.md` i es veu al HUD i al personatge. |
| Una capsa tanca un pas o fa impossible un salt | Regles de col·locació i comprovador d'accessibilitat amb i sense capses. |
| Un escarabat queda suspès a l'aire en absorbir la capsa que trepitja | Cap capsa té terreny al costat a la mateixa alçada ni cap enemic a sobre, de manera que no hi poden pujar. |
| Des de terra, la hitbox (44 px) també toca 4 px de la fila de sobre i es podria triar la capsa de dalt d'una pila | Solapament vertical mínim de mitja rajola. |
| Els enemics són massa fàcils a distància | Poques capses, un enemic per capsa i sense flotació; el nombre es pot ajustar al pas 7. |
| Les capses es confonen amb les caselles buides, també marrons | Dibuix de fusta clara amb marc i diagonal. |

## Què **no** entra en aquesta spec

- Capses obligatòries per avançar, trencaclosques o capses que s'empenyen.
- Deixar capses a terra o recuperar les llançades.
- Capses amb contingut o de tipus diferents.
- Absorbir res que no siguin capses.
- Sons, sprites nous o controls configurables.
- Canvis a l'Arkanoid, a Starship, a `shared/` o a Supabase.
