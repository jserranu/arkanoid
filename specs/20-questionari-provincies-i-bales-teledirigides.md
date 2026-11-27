# 20 - Qüestionari de províncies, bales teledirigides, nivells 6-10 i asteroides vermells a Starship

**Estat:** tancat
**Depèn de:** SPEC 13, SPEC 16 (i reprèn el patró de SPEC 10)
**Data:** 2026-11-27

**Objectiu:** Aturar Starship a la meitat de cada nivell per fer un qüestionari de 3 preguntes tipus test (A-D) sobre les províncies d'Espanya en 20 s, de manera que encertar-les totes doni una habilitat acumulable (tecla `V`: bales teledirigides durant 30 s) i fallar-ne alguna n'hi resti una; i ampliar el joc a 10 nivells amb asteroides vermells que reboten a les 4 vores a partir del nivell 5.

## Abast

**Dins de l'abast:**

### Qüestionari i bales teledirigides

- **Nou estat `gameState = 'quiz'`**, que congela el joc com `'paused'`: `update()` no mou nau, trets, asteroides ni power-ups; no avancen `levelFrames`, `tripleShotFrames`, `shieldFrames`, la invulnerabilitat, el nou efecte teledirigit ni el rebot dels asteroides vermells. El joc es veu congelat al fons.
- **Disparador:** un sol cop per nivell (tots els nivells), quan `levelFrames` arriba a `LEVEL_DURATION_FRAMES / 2` (30 s). Si en aquell fotograma la nau perd l'última vida, no hi ha qüestionari (la partida ja ha acabat).
- **Qüestionari:** 3 preguntes (`QUIZ_QUESTION_COUNT`), una cada cop, amb un temporitzador global de 20 s per a totes tres (`QUIZ_TIME_FRAMES`) visible, i «Pregunta N/3». Cada pregunta té 4 opcions etiquetades A, B, C, D, en ordre aleatori, una de correcta.
- **Tipus de pregunta** (a l'atzar per a cada pregunta), generades a partir de la taula `PROVINCES`:
  - `'capital'`: «Quina és la capital de {província}?» → 4 capitals. Només es pregunta per províncies amb capital de nom diferent del de la província (Biscaia → Bilbao, Astúries → Oviedo…).
  - `'community'`: «A quina comunitat pertany {província}?» → 4 comunitats.
  - `'provinceOf'`: «Quina d'aquestes províncies pertany a {comunitat}?» → 1 província de la comunitat i 3 d'altres comunitats.
  - Els distractors surten de la mateixa taula i són tots diferents de la resposta i entre ells.
  - No es fa cap pregunta trivial: no són mai subjecte de `'community'` ni de `'provinceOf'` les comunitats d'una sola província (Madrid, Múrcia, Navarra, La Rioja, Astúries, Cantàbria, Illes Balears) ni Ceuta i Melilla.
  - **Ceuta i Melilla** són a la taula com a ciutats autònomes (la seva «comunitat» és «Ceuta»/«Melilla»): poden sortir com a distractor (comunitat o territori) però mai com a subjecte d'una pregunta.
  - Dins del mateix qüestionari no es repeteix cap subjecte (província o comunitat preguntada).
- **Entrada:**
  - `↑`/`↓` mouen la selecció entre A-D (circular); `Enter` confirma l'opció seleccionada. En cada pregunta nova la selecció torna a A.
  - Ratolí: passar per sobre d'una opció la selecciona; clic la confirma.
  - Qualsevol altra tecla s'ignora, incloses `Espai`, `M`, `P`, `Escape` i `V`. El qüestionari no es pot pausar. El botó «Jocs» no es mostra.
  - Les tecles premudes durant el qüestionari no s'afegeixen a `keysPressed`, i `keysPressed` es buida en començar-lo (en tornar al joc, la nau no es mou sola per les fletxes de navegació).
- En confirmar, es passa directament a la pregunta següent sense indicar si era correcta.
- **Resultat:** en respondre la tercera, o en esgotar-se els 20 s, pantalla de resultat amb les 3 preguntes, cadascuna marcada ✓ o ✗ (errada o sense respondre) i, a **totes**, la resposta correcta a sota. Missatge:
  - Les 3 correctes dins del temps: «Correcte! +1 habilitat».
  - Alguna errada o temps esgotat: «Error! −1 habilitat» (o «Error! Sense habilitats per perdre» si el comptador és 0; mai baixa de 0).
- Després d'un bloqueig d'entrada de 30 fotogrames (`QUIZ_RESULT_LOCK_FRAMES`), `Enter` (sense `e.repeat`) o un clic reprenen la partida (`gameState = 'playing'`).
- **Habilitats:** comptador `skillCount` (≥ 0). +1 per qüestionari superat, −1 per qüestionari fallat (mínim 0). S'acumulen entre nivells i vides; una partida nova (`createInitialState()`) comença a 0. No es desen enlloc.
- **Tecla `V`** (només a `'playing'`, sense `e.repeat`): si `skillCount > 0` i l'efecte no està actiu, gasta 1 habilitat i activa les bales teledirigides durant 30 s (`homingFrames = HOMING_DURATION_FRAMES`). Amb l'efecte actiu o amb 0 habilitats, s'ignora.
- **Bales teledirigides:** cada tret creat mentre `homingFrames > 0` porta `homing: true` (també els dos laterals del tret triple) i el conserva fins que desapareix, encara que l'efecte s'acabi. A cada fotograma, una bala teledirigida tria l'asteroide més proper que tingui per sobre (`asteroid.y < bullet.y`) i gira la seva direcció com a màxim `HOMING_TURN_RATE` radians cap a ell, mantenint `BULLET_SPEED`. Sense cap objectiu, continua recta. La col·lisió és la mateixa que la dels trets normals.
- **Colors dels trets:** les bales teledirigides són **grogues** (`HOMING_BULLET_COLOR = '#ffeb3b'`) i les normals passen a ser **blanques** (`BULLET_COLOR = '#fff'`).
- **Durada de l'efecte** com els power-ups de SPEC 16: es manté en perdre una vida i en passar de nivell; el comptador només baixa a `update()` en `'playing'` (no en pausa, qüestionari ni «Nivell N superat»).
- **HUD:** a l'esquerra, sota la puntuació, una línia fixa amb un requadre amb una «V» (`SKILL_ICON_COLOR`) seguit de `skillCount` i, amb l'efecte actiu, els segons restants entre parèntesis (p. ex. `V 2 (25 s)`). Les línies d'efectes de SPEC 16 (tret triple, escut) passen a dibuixar-se a sota.
- **Dades de províncies** a un fitxer nou `games/starship/js/provinces.js` amb la constant global `PROVINCES`, carregat a `games/starship/index.html` abans de `js/game.js`. Noms en català (Biscaia, Osca, Saragossa, A Corunya, Sant Sebastià…): 50 províncies + Ceuta i Melilla.

### Nivells 6-10

- `TOTAL_LEVELS = 10`. Els nivells 6-10 continuen la progressió de `LEVELS` (60 s, 5 power-ups i qüestionari com els altres):

  | Nivell | `spawnIntervalFrames` | `minSpeed` | `maxSpeed` |
  | --- | --- | --- | --- |
  | 6 | 44 | 3.0 | 4.0 |
  | 7 | 40 | 3.3 | 4.3 |
  | 8 | 36 | 3.6 | 4.6 |
  | 9 | 32 | 3.9 | 4.9 |
  | 10 | 28 | 4.2 | 5.2 |

- La victòria («Has guanyat!») arriba en superar el nivell 10. El rànquing desa el nivell com fins ara.

### Asteroides vermells

- **Aparició:** a partir del nivell 5 (inclòs), cada asteroide gran que neix és vermell amb probabilitat `RED_ASTEROID_BASE_CHANCE + RED_ASTEROID_CHANCE_PER_LEVEL * ( level - RED_ASTEROID_FIRST_LEVEL )`: 10 % al nivell 5, +5 % per nivell, 35 % al nivell 10. Abans del nivell 5 no n'hi ha cap.
- Un asteroide vermell **no porta mai power-up**: si toca assignar-ne un del calendari, el moment queda pendent per al gran següent que no sigui vermell.
- **Rebot:** durant 10 s des que neix (`RED_ASTEROID_BOUNCE_FRAMES`), rebota a les 4 vores del canvas (esquerra, dreta, dalt i baix). Passats els 10 s deixa de rebotar a baix i surt per baix com els altres; continua rebotant als costats i a dalt (perquè no quedi mai fora de la pantalla per dalt). El rebot de dalt només s'aplica si es mou cap amunt (`vy < 0`), de manera que l'asteroide que neix per sobre del canvas hi pot entrar.
- El comptador de rebot només avança en `'playing'`.
- **Divisió:** es divideix com els altres (gran → 2 mitjans → 2 petits); els fragments també són vermells i hereten el temps de rebot que li quedava.
- **Punts:** el doble que un asteroide gris de la mateixa mida (40/100/200), tant per tret com per bomba. Un xoc amb la nau no dona punts, com fins ara.
- **Visual:** mateixa forma irregular, contorn vermell (`RED_ASTEROID_COLOR`).
- En acabar el nivell s'esborren, com la resta d'asteroides.

### Documentació

- Actualitzar `CLAUDE.md` (paràgraf de Starship) i `README.md` (Starship).

**Fora de l'abast (specs futures):**

- Preguntes d'altres temes (geografia física, banderes, mapa) o dificultat creixent del qüestionari per nivell.
- Més d'un qüestionari per nivell; temps per pregunta en lloc de global.
- Feedback immediat després de cada resposta.
- Respondre amb les tecles A-D o amb `Espai`.
- Persistir les habilitats a Supabase o entre partides; canvis al rànquing o a la pàgina de puntuacions.
- Altres habilitats o un menú per triar-les.
- Altres tipus d'asteroides, o asteroides vermells que facin res més que rebotar.
- Sons o animacions nous.
- Canvis a l'Arkanoid o a `shared/`.

## Model de dades

Sense persistència nova (res a Supabase ni `localStorage`).

Fitxer nou `games/starship/js/provinces.js`:

```js
// province: nom de la província; capital; community: comunitat autònoma (o ciutat autònoma)
const PROVINCES = [
  { province: 'Biscaia', capital: 'Bilbao', community: 'País Basc' },
  { province: 'Lleida', capital: 'Lleida', community: 'Catalunya' },
  // … 50 províncies
  { province: 'Ceuta', capital: 'Ceuta', community: 'Ceuta' },
  { province: 'Melilla', capital: 'Melilla', community: 'Melilla' }
];
```

Constants noves o modificades a `games/starship/js/game.js` (valors inicials, ajustables en implementar):

```js
const TOTAL_LEVELS = 10;                  // abans 5; LEVELS amb 5 entrades noves
const BULLET_COLOR = '#fff';              // abans groc
const QUIZ_QUESTION_COUNT = 3;
const QUIZ_TIME_FRAMES = 20 * FPS;
const QUIZ_RESULT_LOCK_FRAMES = 30;
const QUIZ_TRIGGER_FRAME = LEVEL_DURATION_FRAMES / 2;
const QUIZ_OPTION_LABELS = [ 'A', 'B', 'C', 'D' ];
const AUTONOMOUS_CITIES = [ 'Ceuta', 'Melilla' ];
const HOMING_DURATION_FRAMES = 30 * FPS;
const HOMING_TURN_RATE = 0.08;            // radians/frame
const HOMING_BULLET_COLOR = '#ffeb3b';
const SKILL_ICON_COLOR = '#ff9800';
const RED_ASTEROID_FIRST_LEVEL = 5;
const RED_ASTEROID_BASE_CHANCE = 0.10;
const RED_ASTEROID_CHANCE_PER_LEVEL = 0.05;
const RED_ASTEROID_BOUNCE_FRAMES = 10 * FPS;
const RED_ASTEROID_POINTS_FACTOR = 2;
const RED_ASTEROID_COLOR = '#ef5350';
```

Estat global nou o modificat:

```js
// gameState: nou valor 'quiz'
let skillCount;           // habilitats acumulades (>= 0)
let homingFrames;         // frames restants de l'efecte teledirigit (0 = inactiu)
let quizDoneThisLevel;    // true un cop disparat el qüestionari d'aquest nivell
let quiz = null;
// quiz = {
//   questions: [ { text, options: [ 4 strings ], answer: 0..3, given: null | 0..3 } ],
//   index: 0,                 // pregunta actual
//   selected: 0,              // opció seleccionada (0..3)
//   framesRemaining,          // QUIZ_TIME_FRAMES
//   phase: 'answering' | 'result',
//   success: false,
//   resultLockFrames: 0
// }
// bullets[i]: { x, y, vx, vy, homing }
// asteroids[i]: + red (boolean), bounceFrames (frames de rebot a baix que queden; 0 als grisos)
```

Funcions noves (noms orientatius): `generateQuizQuestions()`, `startQuiz()`, `updateQuiz()`, `handleQuizKey( e )`, `submitQuizAnswer( option )`, `finishQuiz()`, `getQuizOptionAt( x, y )`, `drawQuizScreen()`, `activateHoming()`, `steerHomingBullet( bullet )`, `drawSkillsHud()`, `getRedAsteroidChance()`, `getAsteroidPoints( asteroid )`.

## Pla d'implementació

1. [x] **Dades:** crear `games/starship/js/provinces.js` amb les 52 entrades en català i carregar-lo a `games/starship/index.html` abans de `js/game.js`. Verificar a la consola que `PROVINCES.length === 52` i que cada comunitat de la taula té almenys una província.
2. [x] **Estat:** constants i variables noves; `skillCount = 0`, `homingFrames = 0`, `quiz = null`, `quizDoneThisLevel = false` a `createInitialState()`; `quizDoneThisLevel = false` a `startNextLevel()`. Sense canvi de comportament.
3. [x] **Generador:** `generateQuizQuestions()` segons les regles de l'abast. Verificar a la consola, cridant-la molts cops, que no hi ha preguntes trivials, ni Ceuta/Melilla com a subjecte, ni opcions repetides, ni subjectes repetits dins d'un qüestionari, i que la resposta és sempre correcta.
4. [x] **HUD d'habilitats:** `drawSkillsHud()` sota la puntuació i les línies d'efectes desplaçades a sota. Comprovar amb `skillCount = 2` a la consola.
5. [x] **Efecte teledirigit:** tecla `V`, `homingFrames` que decreix a `update()`, `homing` a `createBullet()`, gir a `updateBullets()`, eliminació també per baix, color al dibuix i segons al HUD. Prova: `skillCount = 2` a la consola; `V` activa 30 s, segona `V` s'ignora, funciona amb el tret triple, es manté en perdre vida i en passar de nivell, i la pausa congela el temps.
6. [x] **Estat `'quiz'`, fase de resposta:** `startQuiz()` disparat des de `updateLevelTimer()` a `QUIZ_TRIGGER_FRAME` si `!quizDoneThisLevel` (buidant `keysPressed`); `updateQuiz()` a `update()` abans del `return`; `drawQuizScreen()` des de `drawOverlay()` (pregunta, opcions A-D amb la seleccionada ressaltada, temps, «Pregunta N/3»); `handleQuizKey( e )` com a branca prioritària del `keydown` (abans de `keysPressed`); ratolí (hover i clic) a les opcions. Botó «Jocs» amagat.
7. [x] **Resultat:** `finishQuiz()` (±1 habilitat, mínim 0), fase `'result'` amb ✓/✗ i resposta correcta a les errades, bloqueig de 30 fotogrames i represa amb `Enter` o clic. Cobrir: tot correcte, una errada, temps esgotat, i fallar amb `skillCount = 0`.
8. [x] **Documentació (qüestionari):** actualitzar `CLAUDE.md` i `README.md`.
9. [x] **Colors i resultat:** `BULLET_COLOR = '#fff'` i `HOMING_BULLET_COLOR = '#ffeb3b'`; `drawQuizResult()` mostra la resposta correcta sota totes les preguntes (també les ✓). Verificar al navegador.
10. [x] **Nivells 6-10:** `TOTAL_LEVELS = 10` i 5 entrades noves a `LEVELS`. Verificar (amb `level = 9` a la consola, per exemple) que el nivell 10 és l'últim i dona la victòria.
11. [x] **Asteroides vermells, aparició i rebot:** `red` i `bounceFrames` a `createAsteroid()`; `spawnAsteroid()` fa vermell el gran amb `getRedAsteroidChance()` i no li assigna power-up; `updateAsteroids()` fa rebotar els vermells a dalt sempre i a baix mentre `bounceFrames > 0`, i decrementa `bounceFrames`; `drawAsteroids()` amb contorn vermell. Verificar amb `level = 5` a la consola.
12. [x] **Asteroides vermells, divisió i punts:** `splitAsteroid()` passa `red` i `bounceFrames` als fragments; `getAsteroidPoints()` (×2 als vermells) a `handleBulletHits()` i `detonateBomb()`. Verificar punts per tret i per bomba.
13. [x] **Documentació (nivells i vermells):** actualitzar `CLAUDE.md` i `README.md` (10 nivells, asteroides vermells, colors dels trets, respostes a totes les preguntes).
14. [x] **Revisió final:** jugar amb `file://` (amb salts de nivell per consola): un qüestionari per nivell, habilitats acumulades, vermells a partir del nivell 5, victòria al nivell 10, pèrdua de totes les vides (partida nova a 0 habilitats), rànquing que es desa com fins ara i cap error a la consola.

## Criteris d'acceptació

- [x] Als 30 s de cada nivell (els 10) el joc s'atura i apareix el qüestionari, amb el joc congelat al fons; només un cop per nivell.
- [x] Durant el qüestionari no avancen el temps del nivell, els efectes (tret triple, escut, teledirigit), la invulnerabilitat ni el rebot dels vermells; en reprendre continuen des d'on eren.
- [x] Es mostren 3 preguntes, una cada cop, amb 4 opcions A-D, «Pregunta N/3» i els segons restants (des de 20, per a totes tres).
- [x] Surten els tres tipus de pregunta (capital, comunitat, província d'una comunitat), totes amb una sola resposta correcta i 4 opcions diferents.
- [x] Cap pregunta és trivial: no es pregunta la capital d'una província amb el mateix nom, ni la comunitat d'una província d'una comunitat uniprovincial, ni per una comunitat uniprovincial; Ceuta i Melilla només surten com a opcions.
- [x] `↑`/`↓` mouen la selecció de manera circular i `Enter` confirma; passar el ratolí per sobre d'una opció la selecciona i el clic la confirma.
- [x] Durant el qüestionari `Espai`, `M`, `P`, `Escape` i `V` no tenen efecte, no es pot pausar i el botó «Jocs» no es mostra; en tornar al joc la nau no es mou sola.
- [x] Encertar les 3 dins del temps mostra «Correcte! +1 habilitat» i `skillCount` augmenta en 1.
- [x] Una errada o el temps esgotat mostra «Error! −1 habilitat» i `skillCount` baixa en 1 sense passar de 0 (amb 0, «Error! Sense habilitats per perdre»).
- [x] La pantalla de resultat llista les 3 preguntes amb ✓/✗ i la resposta correcta sota cadascuna (també les encertades); no es pot descartar durant els primers 30 fotogrames; després `Enter` o un clic reprenen la partida.
- [x] Amb `skillCount > 0`, `V` en joc el decrementa en 1 i durant 30 s les bales noves (també les del tret triple) giren progressivament cap a l'asteroide més proper que tenen per sobre i són grogues; les bales normals són blanques.
- [x] `V` amb l'efecte actiu o amb 0 habilitats no gasta res ni allarga el temps.
- [x] L'efecte es manté en perdre una vida i en passar de nivell; el seu comptador no avança en pausa, al qüestionari ni a «Nivell N superat».
- [x] Les bales teledirigides que surten per qualsevol vora del canvas s'eliminen.
- [x] El HUD mostra sempre `V` + nombre d'habilitats i, amb l'efecte actiu, els segons restants; les línies del tret triple i l'escut continuen visibles a sota sense solapar-se.
- [x] El joc té 10 nivells de 60 s amb la dificultat de la taula; en superar el 10 es mostra «Has guanyat!».
- [x] Als nivells 1-4 no surt cap asteroide vermell; a partir del 5 n'hi ha, en proporció creixent, i mai deixen caure power-ups.
- [x] Un asteroide vermell rebota a les 4 vores durant 10 s; després surt per baix i no queda mai fora de la pantalla per dalt.
- [x] Els fragments d'un vermell són vermells, continuen rebotant el temps que li quedava al pare i donen el doble de punts (40/100/200), també amb la bomba.
- [x] Una partida nova comença amb 0 habilitats i sense efecte teledirigit.
- [x] El rànquing de Starship es desa com fins ara i l'Arkanoid no canvia.
- [x] Sense errors a la consola en jugar amb `file://`.

## Decisions preses i descartades

- **Sí: 3 preguntes, 20 s en total, cal encertar-les totes; fallar resta 1 habilitat.** Decisió de l'usuari, adaptant SPEC 10 (confirmat de nou: 20 s per a les 3, no per pregunta). **No:** una sola pregunta ni preguntes sense límit de temps; **No:** fallar sense penalització.
- **Sí: preguntes de capital, comunitat i província d'una comunitat, generades d'una taula.** Decisió de l'usuari. **No:** banc fix de preguntes escrites a mà.
- **Sí: excloure les preguntes trivials** (capital amb el mateix nom, comunitats uniprovincials). Una pregunta que conté la resposta no aporta res. Conseqüència: les preguntes de capital tenen pocs subjectes possibles (~10), compensat pels altres dos tipus.
- **Sí: Ceuta i Melilla a la taula, només com a opcions.** Decisió de l'usuari; no són províncies ni pertanyen a cap comunitat, i preguntar-ne la comunitat o la capital seria trivial.
- **Sí: navegació `↑`/`↓` + `Enter` i ratolí.** Decisió de l'usuari. **No:** tecles A-D directes; **No:** `Espai` per confirmar (és la tecla de disparar i es pot tenir premuda en començar el qüestionari).
- **Sí: resultat al final, amb la resposta correcta de totes les preguntes.** Decisió de l'usuari (primer només a les errades, després ampliat a totes). **No:** feedback després de cada pregunta; **No:** amagar les respostes correctes com a SPEC 10.
- **Sí: disparador als 30 s, en tots els nivells.** Decisió de l'usuari; a Starship els nivells són per temps, no per blocs.
- **Sí: efecte teledirigit amb la mateixa durada i regles que els power-ups de SPEC 16** (es manté entre vides i nivells; `V` amb l'efecte actiu s'ignora). Decisió de l'usuari. **No:** cancel·lar-lo en perdre vida com la pala doble de l'Arkanoid.
- **Sí: gir progressiu cap a l'asteroide més proper per sobre.** Decisió de l'usuari; sembla un míssil i no és infal·lible. **No:** anar directe a l'objectiu.
- **Sí: el caràcter teledirigit és de cada bala (`homing`)**, fixat en crear-la, perquè l'efecte no canviï a mig vol quan s'acaben els 30 s.
- **Sí: bales teledirigides grogues i normals blanques.** Decisió de l'usuari; les normals eren grogues i calia distingir-les. **No:** totes grogues; **No:** teledirigides taronja (proposta inicial).
- **Sí: taula de províncies a `games/starship/js/provinces.js`, en català.** Decisió de l'usuari; separa dades de lògica. La resta continua a `game.js`, sense tocar `shared/`.
- **Sí: habilitats no persistents.** Coherent amb SPEC 10; cap canvi a l'esquema de Supabase.
- **Sí: nivells 6-10 i asteroides vermells dins d'aquesta spec.** Decisió de l'usuari. **No:** una spec nova per a aquesta part (proposta descartada).
- **Sí: nivells 6-10 que continuen la progressió** (interval −4 frames i velocitat +0,3 per nivell). Decisió de l'usuari. **No:** repetir la dificultat del nivell 5.
- **Sí: vermells des del nivell 5, del 10 % al 35 %.** Decisió de l'usuari. **No:** començar al 6; **No:** proporció fixa.
- **Sí: rebot a les 4 vores durant 10 s i després surten per baix.** Decisió de l'usuari; evita que s'acumulin. **No:** rebotar fins que es destrueixen.
- **Sí: el rebot de dalt no caduca.** Decisió de la spec: si s'acabés amb l'asteroide pujant, sortiria per dalt i no s'eliminaria mai (el filtre només elimina per baix).
- **Sí: fragments vermells que hereten el temps de rebot, i punts ×2.** Decisió de l'usuari. **No:** fragments grisos; **No:** punts normals.
- **Sí: els vermells no porten power-up.** Decisió de la spec, perquè el power-up no quedi atrapat rebotant i el calendari de SPEC 16 no en perdi cap.

## Decisions preses durant la implementació

- Las Palmas (→ Las Palmas de Gran Canària) i Castelló (→ Castelló de la Plana) es pregunten com a capital: el nom no és idèntic al de la província i l'usuari ha decidit incloure-les.
- Els enunciats contrauen la preposició amb l'article (`withPreposition()` i `PLACE_ARTICLES`): «la capital d'Astúries», «de les Illes Balears», «pertany al País Basc», «a la Comunitat Valenciana», «a les Canàries». Sense això els textos tenien errors de català.
- Nou ajudant `shuffled()` per barrejar opcions i tipus; `createPowerUpSchedule()` manté la seva barreja pròpia per no tocar codi fora del pas.
- Al pas 6, perquè el joc quedés funcional, `finishQuiz()` ja aplica el ±1 d'habilitat i torna directament a `'playing'`; el pas 7 hi afegeix la fase `'result'`.
- Durant el qüestionari, `handleQuizKey()` fa `preventDefault()` de fletxes, `Enter` i `Espai` perquè la pàgina no es desplaci.
- `quiz.skillLost` (camp nou) recorda si el qüestionari fallat ha restat una habilitat, per triar entre «−1 habilitat» i «Sense habilitats per perdre» després d'actualitzar `skillCount`.
- A la pantalla de resultat, «Prem Enter per continuar» només apareix quan s'acaba el bloqueig de 30 fotogrames.

## Riscos identificats

| Risc | Mitigació |
| --- | --- |
| Les fletxes de navegació del qüestionari queden a `keysPressed` i la nau es mou sola en tornar | `handleQuizKey` va abans de `keysPressed.add`, i `startQuiz()` buida `keysPressed`. |
| L'`Enter` de l'última resposta descarta el resultat sense veure'l | `QUIZ_RESULT_LOCK_FRAMES` i ignorar `e.repeat`. |
| Una bala teledirigida gira cap avall i no surt mai per dalt | El filtre de `updateBullets()` també elimina les que surten per baix; a més, només persegueix asteroides que té per sobre. |
| Generador amb pocs candidats (capitals) entra en bucle buscant subjectes no repetits | Triar el subjecte d'una llista filtrada sense els ja usats; si un tipus no té candidats, triar-ne un altre. |
| Noms en català ambigus o incorrectes a la taula | Revisar la taula sencera al pas 1 abans de fer-la servir. |
| Xoc mortal al mateix fotograma del disparador | `update()` ja surt abans d'`updateLevelTimer()` si `gameState` ha deixat de ser `'playing'`. |
| Les línies del HUD (habilitats + 2 efectes) se solapen amb asteroides o el text central | Línies a l'esquerra amb la mateixa alçada que SPEC 16; comprovar-ho al pas 4. |
| L'asteroide vermell que neix per sobre del canvas rebota a dalt abans d'entrar | El rebot de dalt només s'aplica amb `vy < 0`. |
| Un vermell queda enganxat a una vora (rebota cada fotograma) | Invertir la velocitat només si es mou cap a la vora (mateix patró que el rebot lateral actual). |
| Un vermell rebotant a baix és difícil d'esquivar a la zona de la nau | Acceptat: és la dificultat que aporten; dura com a màxim 10 s. |
| Massa asteroides als nivells 9-10 (interval 28-32 frames + vermells rebotant) | Valors ajustables a `LEVELS`; revisar-ho al pas 14. |
| El rànquing o la pàgina de puntuacions assumeixen 5 nivells | Només desen i mostren el número de nivell; comprovar-ho al pas 14. |
