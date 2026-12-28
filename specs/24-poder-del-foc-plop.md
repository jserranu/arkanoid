# 24 - Poder del foc a Plop

**Estat:** tancat

**Depèn de:** SPEC 21, SPEC 22 i SPEC 23
**Data:** 2026-12-28

**Objectiu:** Afegir a Plop caselles «?» que deixen anar una insígnia de foc, que durant 15 s permet tirar boles de foc amb la tecla F per eliminar enemics a distància.

## Abast

**Dins de l'abast:**

### Casella de foc

- Caràcter nou `*` al mapa. És una casella sorpresa més de SPEC 22: sòlida, es pica per sota i, plena, es dibuixa amb el mateix «?» que les altres.
- El primer cop deixa anar la insígnia de foc a sobre seu i la casella queda buida.
- Es torna a omplir en reiniciar el nivell.
- Les caselles de monedes (`?`) i de fulla (`!`) no canvien.

### Insígnia de foc

- **Aspecte:** una flama taronja amb l'interior groc, sense cercle ni escut, dibuixada amb paths del canvas.
- **Comportament:** el mateix que la fulla de SPEC 22. Surt amb un saltet, cau amb gravetat, dura 8 s, parpelleja els darrers 3 s i es perd si cau per un forat.
- **Només surt de les caselles `*`.** Els enemics eliminats continuen deixant anar només fulles.
- **Recollir-la** activa el poder durant `FIRE_DURATION_FRAMES` (15 s). Agafar-ne una altra amb el poder actiu torna el comptador a 15 s; no s'acumula.

### Poder del foc

- `fireFrames` només baixa a `update()` en `'playing'`: no baixa en pausa.
- Es perd en morir i en passar de nivell.
- **Conviu amb la fulla:** cada efecte té el seu comptador i tots dos poden estar actius alhora.
- **Conviu amb les capses:** es pot tirar foc portant-ne. F tira foc i C llança capses, de manera independent. Portar capses continua impedint flotar.
- **Aura taronja** al voltant del personatge, més gran que la verda i dibuixada a sota. Amb tots dos efectes es veuen totes dues. Parpelleja els darrers `FIRE_WARNING_FRAMES` (2 s).
- **Pèls de punta:** en agafar la flama, el barret salta enlaire i s'esvaeix, i el personatge té els cabells vermells i de punta mentre dura el poder. En acabar-se o en morir, torna a portar el barret. És només visual: la hitbox no canvia.
- **HUD:** icona de la flama i segons restants, arrodonits cap amunt, a la quarta línia de l'esquerra. La segona línia queda per a la fulla i la tercera per a les capses. Sense el poder no es mostra res.

### Boles de foc (tecla F)

- Cada pulsació de `KeyF` amb el poder actiu tira una bola. L'autorepetició del teclat no compta.
- No hi ha límit de boles en pantalla ni temps d'espera entre boles.
- Sense el poder actiu, la tecla no fa res.
- La bola surt del centre del personatge, cap on mira, en línia recta horitzontal i sense gravetat, a `FIREBALL_SPEED`.
- Es pot tirar des de terra o a l'aire, també flotant.
- **Contra un enemic** (escarabat o volador): l'elimina i la bola s'apaga. Una bola elimina un sol enemic.
  - Dona els mateixos punts que trepitjar-lo (50 o 100).
  - Pot deixar anar una fulla amb la probabilitat de SPEC 22, perquè passa per `defeatEnemy()`.
- **Contra una rajola o una casella:** la bola s'apaga. No activa cap casella.
- **Contra una capsa del nivell:** la bola hi passa per davant i continua. Ni la capsa ni la bola canvien, i la bola es dibuixa per sobre de la capsa.
- Travessa monedes, punxes, power-ups, capses llançades, altres boles i la meta sense cap efecte.
- En sortir de la zona visible desapareix, sense eliminar enemics de fora de pantalla.
- Les boles que ja volen quan s'acaba el poder continuen el seu recorregut.
- En apagar-se es veu un esclat curt durant `FIREBALL_HIT_FRAMES`, només visual.
- El foc mai no fa mal al personatge.

### Nivells

- **4 caselles `*` a cada un dels 5 nivells** de `games/plop/js/levels.js`, repartides al llarg del recorregut.
- Regles de col·locació, les mateixes que les de les altres caselles:
  - A la fila 10, amb la fila 9 lliure o amb una moneda.
  - Files 11 i 12 sense rajoles, punxes ni capses a sota.
  - Terra a la fila 13 en ±2 columnes.
  - Cap rajola sòlida, casella ni capsa a la columna del costat.
  - Cap `P` ni `F` a menys de 3 columnes.
- A més, almenys 3 columnes entre una casella `*` i qualsevol altra casella, i com a mínim 15 columnes entre dues caselles `*`.
- Tots els nivells s'han de poder completar sense agafar cap insígnia.

### Documentació

- `CLAUDE.md`: apartat nou a la secció de Plop, amb el caràcter `*`, els noms del codi i les regles de col·locació.
- `README.md`: tecla F i poder del foc.

**Fora de l'abast (specs futures):**

- Cremar capses, punxes o altres elements del nivell.
- Enemics resistents al foc o que en tirin.
- Boles que reboten, que cauen o que travessen enemics.
- Que els enemics deixin anar insígnies de foc.
- Altres insígnies o poders (gel, vida extra…).
- Sons i sprites nous.
- Controls configurables, ratolí o tàctil.
- Canvis a l'Arkanoid, a Starship, a `shared/` o a Supabase.

## Model de dades

`games/plop/js/levels.js`: caràcter nou als mapes.

| Caràcter | Significat |
| --- | --- |
| `*` | casella de foc (sòlida, un sol cop) |

Canvis en estructures existents de `games/plop/js/game.js`:

```js
let boxes;      // type: 'coins' | 'powerUp' | 'fire'
let powerUps;   // { x, y, vy, frames, type }; type: 'leaf' | 'fire'
```

Estat nou:

```js
let fireFrames = 0;     // frames restants del poder del foc (0 = inactiu)
let fireballs;          // { x, y, vx }; x/y = cantonada superior esquerra
let fireballHits;       // { x, y, frames } esclat en apagar-se (només visual); x/y = centre
let fireRequests = 0;   // pulsacions de FIRE_KEY des de l'últim update
```

Constants (valors inicials, ajustables en implementar):

```js
const FIRE_KEY = 'KeyF';
const FIRE_DURATION_FRAMES = 15 * FPS;
const FIRE_WARNING_FRAMES = 2 * FPS;
const FIREBALL_SIZE = 16;
const FIREBALL_SPEED = 9;              // px/frame, més del doble que el personatge
const FIREBALL_HIT_FRAMES = 12;
const FIRE_AURA_RADIUS = 48;           // la de fulla fa 36
```

Convencions:

- `spawnPowerUp( centerX, centerY, type )` continua sent l'únic punt que crea power-ups. `defeatEnemy()` hi passa `'leaf'`.
- Les boles xoquen només amb `tiles`, que inclou les caselles i no les capses. No poden fer servir `rectTouchesSolid()`, perquè té en compte les capses.
- La cerca de l'enemic tocat de `hitEnemyWithCrate()` es generalitza per a qualsevol projectil i la comparteixen capses i boles.
- `fireRequests` és un comptador i no un booleà, perquè cap pulsació es perdi si n'arriben dues entre dos frames.
- `loadLevel()` reinicia tot l'estat nou i `killPlayer()` posa `fireFrames` a 0.

## Pla d'implementació

1. [x] Casella i insígnia: `parseLevel()` reconeix `*`, `spawnPowerUp()` rep el tipus, `hitBoxFromBelow()` crea la insígnia i `drawPowerUps()` dibuixa la flama amb `drawFireIcon( centerX, centerY, size )`. Casella `*` provisional al nivell 1. Verificar: en picar-la surt la flama, i la fulla funciona com abans.
2. [x] Poder: `fireFrames` en recollir la insígnia, compte enrere, pèrdua en morir i en canviar de nivell, aura taronja i línia del HUD. Verificar amb la fulla activa alhora.
3. [x] Tirar amb F: petició al `keydown` només en `'playing'` i sense `e.repeat`, `updateFireballs()` amb moviment recte, xoc amb rajoles i caselles, pas per davant de les capses, esclat i desaparició fora de la zona visible.
4. [x] Impacte contra escarabats i voladors: generalitzar la cerca de `hitEnemyWithCrate()` i cridar `defeatEnemy()`. Verificar que les capses llançades continuen funcionant igual.
5. [x] Nivells: treure la casella provisional i col·locar-ne 4 per nivell segons les regles. Comprovar les regles amb un script i l'accessibilitat amb un comprovador, tots dos fora del repositori, com a SPEC 22 i SPEC 23.
6. [x] Actualitzar `CLAUDE.md`, `README.md` i la llegenda de caràcters de `levels.js`.
7. [x] Pèls vermells de punta i barret que salta en agafar el foc, també a `CLAUDE.md` i `README.md`.

Ordre a `update()`: personatge → absorbir i llançar → tirar foc → capses → caselles → enemics → voladors → capses llançades → boles de foc → power-ups → monedes → meta → enemics i voladors (contacte) → mort.

## Criteris d'acceptació

- [x] El joc carrega sense errors a la consola.
- [x] Una casella `*` plena es veu igual que les caselles `?` i `!`.
- [x] Picar per sota una casella `*` fa sortir una flama a sobre seu i la casella queda buida.
- [x] La flama cau fins a terra, parpelleja els darrers 3 s i desapareix als 8 s si no s'agafa.
- [x] Agafar la flama mostra l'aura taronja i la icona amb `15 s` al HUD.
- [x] En agafar la flama el barret salta i surten els pèls vermells de punta en totes les animacions; en acabar-se el poder torna el barret.
- [x] El poder s'acaba al cap de 15 s i l'aura parpelleja els darrers 2 s.
- [x] Agafar una altra flama amb el poder actiu torna el comptador a 15 s.
- [x] Amb el poder actiu, cada pulsació de F tira una bola en línia recta cap on mira el personatge.
- [x] Mantenir F premuda només tira una bola; prémer-la 5 vegades seguides en tira 5.
- [x] Sense el poder, F no fa res.
- [x] Una bola elimina un escarabat (+50) o un volador (+100) i s'apaga; un segon enemic darrere del primer sobreviu.
- [x] Una bola s'apaga contra una rajola o una casella, sense activar la casella.
- [x] Una bola passa per davant d'una capsa del nivell, es veu per sobre seu i pot eliminar un enemic que hi hagi darrere.
- [x] Una bola que surt de la zona visible no elimina enemics de fora de pantalla.
- [x] Amb la fulla i el foc actius es veuen les dues aures i els dos comptadors, i tots dos efectes funcionen.
- [x] Portant capses, F tira foc i C llança capses.
- [x] En morir i en passar de nivell, el poder, les boles i les insígnies de terra desapareixen.
- [x] En pausa, el comptador i les boles no avancen, i F no fa res.
- [x] Els enemics eliminats només deixen anar fulles.
- [x] Cada nivell té exactament 4 caselles `*`, i tots es poden completar sense agafar cap insígnia.
- [x] Sense agafar cap insígnia, monedes, caselles, fulla, capses, enemics, meta i rànquing funcionen com abans.
- [x] L'Arkanoid i Starship funcionen igual que abans.

## Decisions preses i descartades

- **Sí: caselles de foc pròpies amb el mateix «?».** Decisió de l'usuari: no treuen monedes ni fulles. **No:** foc a l'atzar a les caselles de fulla; **no:** foc a l'últim cop de les de monedes.
- **Sí: 15 segons.** Decisió de l'usuari. Reiniciables i no acumulables, com la fulla (decisió de la spec).
- **Sí: tecla F.** Decisió de l'usuari. **No:** V; **no:** compartir la C amb les capses.
- **Sí: trajectòria recta horitzontal.** Decisió de l'usuari. **No:** boles que boten per terra.
- **Sí: una bola per pulsació, sense límit en pantalla.** Decisió de l'usuari. **No:** màxim de 2 boles; **no:** ràfega mantenint la tecla.
- **Sí: un enemic per bola, amb els punts de trepitjar-lo.** Decisió de l'usuari. **No:** travessar enemics.
- **Sí: les boles passen per davant de les capses.** Decisió de l'usuari. **No:** apagar-s'hi; **no:** cremar-les.
- **Sí: foc i fulla alhora.** Decisió de l'usuari. **No:** que l'últim substitueixi l'altre.
- **Sí: es perd en morir i en passar de nivell.** Decisió de l'usuari, com la fulla i les capses. **No:** conservar-lo entre nivells.
- **Sí: 4 caselles a cada nivell.** Decisió de l'usuari. **No:** 1, 1, 1, 2, 2 com les de fulla.
- **Sí: insígnia en forma de flama sola.** Decisió de l'usuari. **No:** medalla ni escut.
- **Sí: aura taronja.** Decisió de l'usuari. **No:** flames sobre el cap; **no:** només HUD.
- **Sí: es pot tirar foc portant capses.** Decisió de l'usuari.
- **Sí: caràcter `*`.** Decisió de la spec: `f` es confondria amb la meta `F`.
- **Sí: els enemics no deixen anar foc.** Decisió de la spec: amb 4 caselles per nivell ja n'hi ha prou.
- **Sí: la bola desapareix fora de la zona visible.** Decisió de la spec, com les capses llançades.

## Decisions preses durant la implementació

- **Al pas 1, recollir la insígnia només la fa desaparèixer**: el poder arriba al pas 2.
- **Casella `*` provisional a la columna 14 de la fila 10 del nivell 1**, al costat de les altres dues per poder-les comparar. Es treu o es recol·loca al pas 5.
- **L'aura taronja és un anell** (pas 2). Amb un degradat ple, l'aura verda no es veia quan tots dos efectes eren actius, encara que la taronja fos més gran i a sota. `drawLeafAura()` passa a ser `drawAura()`, comuna als dos efectes.
- **`rectTouchesSolid()` accepta la funció que decideix què és sòlid** (pas 3). Les boles hi passen `isFixedTile()`, que ignora les capses, i no cal duplicar el recorregut de la graella.
- **`hitEnemyWithCrate()` passa a ser `hitEnemyWithProjectile( projectile, size )`** (pas 4), comuna a les capses llançades i a les boles de foc.
- **Columnes de les caselles `*`** (pas 5): nivell 1: 14, 37, 70 i 106; nivell 2: 17, 45, 70 i 101; nivell 3: 16, 51, 77 i 125; nivell 4: 14, 76, 108 i 145; nivell 5: 73, 94, 134 i 165. Al nivell 5 no n'hi ha cap abans de la 73 perquè gairebé no hi ha columnes vàlides.
- **Comprovador refet amb el codi real del moviment** (pas 5): als 5 nivells, amb capses i sense, s'arriba a la meta, es pot picar cada casella `*` i es pot pujar a agafar la flama. Ignora enemics i voladors.
- **Pèls vermells de punta sense barret** (pas 7, afegit durant la implementació). Decisió de l'usuari, a l'estil d'un guerrer de l'espai de Bola de Drac. Es dibuixen per codi (`HAIR_PIXELS`) i es retalla el barret amb `HAT_LINES`: no cal tocar l'spritesheet. Flotant no es veuen els braços alçats, perquè al dibuix original són a sobre del barret.

## Riscos identificats

| Risc | Mitigació |
| --- | --- |
| Amb 4 insígnies per nivell i boles sense límit, el joc pot ser massa fàcil | 15 columnes com a mínim entre caselles `*`. Punxes, forats i temps continuen matant. La durada i el nombre de caselles es poden ajustar en provar-ho. |
| Les caselles noves són sòlides i poden tallar un salt | Regles de col·locació i comprovador d'accessibilitat. Una revisió prèvia dels mapes indica que hi ha columnes vàlides per a 4 caselles a cada nivell. |
| Generalitzar la cerca d'enemics trenca les capses llançades | El pas 4 inclou tornar a provar les capses contra escarabats i voladors. |
| L'aura taronja tapa la verda | Radi més gran i dibuixada a sota de la verda. |

## Què **no** entra en aquesta spec

- Cremar capses o altres elements del nivell.
- Enemics resistents al foc o que en tirin.
- Boles que reboten, cauen o travessen enemics.
- Altres poders o insígnies.
- Sons, sprites nous o controls configurables.
- Canvis a l'Arkanoid, a Starship, a `shared/` o a Supabase.
