# 16 - Power-ups de Starship

**Estat:** tancat
**Depèn de:** SPEC 13
**Data:** 2026-11-12

**Objectiu:** Afegir a Starship quatre power-ups (tret triple, escut, vida extra i bomba) que amaguen 5 asteroides grans per nivell i que la nau agafa tocant-los quan cauen.

## Abast

**Dins de l'abast:**

- **Quatre tipus de power-up**, tots dibuixats amb paths del canvas (icones pròpies, sense assets):
  - **Tret triple** (`'tripleShot'`): durant 10 s cada tret surt triple, en ventall (central + ±15°). La cadència no canvia.
  - **Escut** (`'shield'`): bombolla al voltant de la nau que absorbeix **un sol** xoc, amb un màxim de 30 s. Si en 30 s no hi ha cap xoc, desapareix. En absorbir un xoc: l'asteroide es destrueix sense punts (com un xoc normal), l'escut es gasta, la nau **no perd vida** i té els 2 s d'invulnerabilitat i parpelleig habituals.
  - **Vida extra** (`'extraLife'`): +1 vida a l'instant, amb un màxim de 5 vides (`MAX_LIVES`). Amb 5 vides, agafar-la no fa res (desapareix igualment).
  - **Bomba** (`'bomb'`): a l'instant destrueix tots els asteroides en pantalla, sencers (sense dividir-se), sumant els punts de la seva mida (20/50/100).
- **Repartiment fix per nivell:** 5 power-ups per nivell — 2 tret triple, 1 escut, 1 vida extra, 1 bomba. En començar cada nivell (inclòs el primer) es genera un calendari de 5 moments aleatoris dins del nivell, cadascun amb un tipus (barrejats a l'atzar). El primer asteroide gran que neix a partir de cada moment en queda **portador** (`asteroid.powerUp`). Els portadors **no es distingeixen visualment** (sorpresa).
- **Caiguda:** quan un asteroide portador es destrueix dins la pantalla —per un tret (en dividir-se el gran), per una bomba o per un xoc amb la nau (amb o sense escut)— apareix el seu power-up a la posició de l'asteroide i cau en vertical a velocitat lenta constant. Els fragments mitjans i petits no porten mai power-up.
- **Recollida:** la nau agafa un power-up quan el seu cercle (`SHIP_HIT_RADIUS`) toca el del power-up (`POWER_UP_RADIUS`), també durant la invulnerabilitat. Els trets travessen els power-ups sense afectar-los.
- **Pèrdua:** el power-up es perd si l'asteroide portador surt per baix sense ser destruït, si el power-up que cau surt per baix, o si s'acaba el nivell (asteroides i power-ups en caiguda s'esborren, com ja passa amb asteroides i trets).
- **Efectes amb durada (tret triple, escut):**
  - Agafar-ne un del mateix tipus mentre està actiu **reinicia** el comptador a la durada sencera (l'escut, a més, continua sense gastar).
  - Tret triple i escut poden estar actius alhora.
  - Els efectes **es mantenen** en perdre una vida i en passar de nivell. Durant `'paused'` i `'levelComplete'` el comptador no avança.
  - Una partida nova (`createInitialState()`) comença sense cap efecte actiu.
- **Visual:**
  - Power-up en caiguda: icona pròpia de cada tipus dins d'un cercle de radi `POWER_UP_RADIUS` — tret triple: tres traços en ventall, groc; escut: silueta d'escut, cian; vida extra: silueta de la nau, verd; bomba: bola amb metxa, vermell.
  - Escut actiu: cercle cian al voltant de la nau, que parpelleja els darrers 3 s.
  - HUD: sota la puntuació (a l'esquerra), una línia per efecte amb durada actiu: icona petita + segons restants (p. ex. «8 s»). Les vides (fins a 5) continuen a la dreta.
- Actualitzar `CLAUDE.md` (paràgraf de Starship) i `README.md` (power-ups de Starship).

**Fora de l'abast (specs futures):**

- Altres power-ups (cadència ràpida, alentir el temps, punts dobles…).
- Sons.
- Bomba emmagatzemable activada amb una tecla.
- Animació d'explosió o flaix de pantalla en detonar la bomba.
- Pista visual dels asteroides portadors.
- Probabilitat de caiguda aleatòria o repartiment creixent per nivell.
- Canvis a l'Arkanoid, a `shared/`, al rànquing o a la pàgina de puntuacions.

## Model de dades

No hi ha persistència nova: res es desa a `localStorage`.

Constants noves a `games/starship/js/game.js` (valors inicials, ajustables en implementar):

```js
const MAX_LIVES = 5;
const POWER_UP_RADIUS = 12;
const POWER_UP_FALL_SPEED = 1.5;                         // px/frame
const TRIPLE_SHOT_DURATION_FRAMES = 10 * FPS;
const TRIPLE_SHOT_SPREAD_ANGLE = Math.PI / 12;           // 15°
const SHIELD_DURATION_FRAMES = 30 * FPS;
const SHIELD_RADIUS = 26;                                // radi del cercle dibuixat
const SHIELD_WARNING_FRAMES = 3 * FPS;                   // parpelleja els darrers 3 s
const POWER_UPS_PER_LEVEL = [ 'tripleShot', 'tripleShot', 'shield', 'extraLife', 'bomb' ];
const POWER_UP_LAST_ASSIGN_FRAME = LEVEL_DURATION_FRAMES - 10 * FPS; // cap assignació els darrers 10 s
const POWER_UP_TYPES = {
  tripleShot: { color: '#ffeb3b' },
  shield:     { color: '#4dd0e1' },
  extraLife:  { color: '#66bb6a' },
  bomb:       { color: '#ef5350' }
};
```

Estat global nou o modificat:

```js
let powerUpSchedule;      // [{ frame, type }] ordenat per frame; es buida a mesura que s'assigna
let powerUps;             // power-ups en caiguda: { x, y, type }
let tripleShotFrames;     // frames restants del tret triple (0 = inactiu)
let shieldFrames;         // frames restants de l'escut (0 = inactiu o gastat)
// asteroids[i].powerUp: tipus que porta (només asteroides grans) o null
// bullets[i]: { x, y, vx, vy } — abans { x, y }; el tret central té vx = 0
```

## Pla d'implementació

1. [x] **Trets amb direcció:** `bullets` passa a `{ x, y, vx, vy }`; moviment, dibuix (segment orientat segons la direcció) i eliminació en sortir per dalt o pels costats. Sense canvi de comportament visible.
2. [x] **Calendari i portadors:** estat `powerUpSchedule`, `powerUps`, `tripleShotFrames`, `shieldFrames` a `createInitialState()`; funció que genera el calendari del nivell (5 moments aleatoris entre 0 i `POWER_UP_LAST_ASSIGN_FRAME`, tipus de `POWER_UPS_PER_LEVEL` barrejats) cridada en començar la partida i a `startNextLevel()`; `spawnAsteroid()` assigna `powerUp` al gran que neix quan `levelFrames` ha arribat al moment següent.
3. [x] **Caiguda i recollida:** funció única de destrucció de portador que crea el power-up (cridada des de `handleBulletHits()` i `handleShipHit()`); moviment, eliminació per baix, col·lisió amb la nau i dibuix com a cercle del color del tipus. Neteja de `powerUps` a `updateLevelTimer()` en acabar el nivell. Encara sense efectes (agafar-lo només el fa desaparèixer).
4. [x] **Icones dels power-ups:** dibuix de les quatre icones dins del cercle (tres traços en ventall, silueta d'escut, silueta de la nau, bola amb metxa).
5. [x] **Vida extra i bomba:** +1 vida fins a `MAX_LIVES`; la bomba destrueix tots els asteroides sencers sumant-ne els punts i deixant caure els power-ups dels portadors.
6. [x] **Tret triple:** `updateBullets()` dispara 3 trets en ventall mentre `tripleShotFrames > 0`; comptador que decreix a `update()` i es reinicia en agafar-ne un altre.
7. [x] **Escut:** `handleShipHit()` gasta l'escut en lloc d'una vida (asteroide destruït sense punts, invulnerabilitat de 2 s); caducitat als 30 s; reinici en agafar-ne un altre; dibuix del cercle amb parpelleig els darrers 3 s.
8. [x] **HUD:** línies d'efectes actius (icona + segons) sota la puntuació; comprovar que 5 vides caben a la dreta.
9. [x] Actualitzar `CLAUDE.md` i `README.md`.

## Criteris d'acceptació

- [x] A cada nivell cauen exactament 5 power-ups si es destrueixen tots els asteroides portadors: 2 tret triple, 1 escut, 1 vida extra, 1 bomba (comprovable comptant-los o amb un `console.log` temporal del calendari).
- [x] Cap asteroide mitjà o petit deixa caure un power-up; els portadors no es distingeixen dels altres grans.
- [x] Un power-up surt quan el seu portador es destrueix per un tret, per una bomba o per un xoc amb la nau.
- [x] Un portador que surt per baix o un power-up no recollit que surt per baix es perd; en acabar el nivell no en queda cap en pantalla.
- [x] Amb el tret triple, cada tret surt en 3 direccions (central i ±15°) durant 10 s, amb la mateixa cadència de 4 trets/s; després torna a ser simple.
- [x] Agafar un segon tret triple amb el primer actiu torna a posar el comptador del HUD a 10 s.
- [x] Amb l'escut actiu, el primer xoc no resta vida, destrueix l'asteroide sense punts, fa desaparèixer l'escut i la nau parpelleja 2 s; el xoc següent (fora de la invulnerabilitat) ja resta vida.
- [x] Sense cap xoc, l'escut desapareix als 30 s i parpelleja els darrers 3 s.
- [x] La vida extra suma 1 vida; amb 5 vides no en suma cap més i el HUD en mostra 5.
- [x] La bomba fa desaparèixer tots els asteroides en pantalla sense fragments i suma 20/50/100 punts per cadascun segons la mida.
- [x] El tret triple i l'escut actius continuen (amb el temps que els quedava) després de perdre una vida i en començar el nivell següent; durant la pausa i a «Nivell N superat» el seu comptador no avança.
- [x] Una partida nova comença sense efectes actius i amb 3 vides.
- [x] El HUD mostra, sota la puntuació, la icona i els segons restants de cada efecte actiu.
- [x] La puntuació final amb power-ups es desa al rànquing `starship:ranking:v1` com fins ara; l'Arkanoid no canvia.
- [x] Sense errors a la consola en jugar els 5 nivells amb `file://`.

## Decisions preses i descartades

- **Sí: tret triple, escut, vida extra i bomba.** Decisió de l'usuari. **No:** cadència ràpida, alentir el temps ni punts dobles (es poden afegir en una spec futura).
- **Sí: quantitat fixa per nivell (2+1+1+1) a asteroides grans en moments aleatoris.** Decisió de l'usuari, inspirada en els blocs amb power-up de l'Arkanoid; com que a Starship els asteroides neixen dinàmicament, el portador és el primer gran que neix després de cada moment del calendari. **No:** probabilitat aleatòria per asteroide destruït, ni power-ups que apareixen sols, ni quantitat creixent per nivell.
- **Sí: cap assignació els darrers 10 s del nivell**, perquè el portador tingui temps de baixar i ser destruït abans que el nivell acabi.
- **Sí: escut d'un sol xoc amb màxim de 30 s.** Decisió de l'usuari. **No:** invulnerabilitat total de 30 s, ni asteroides que reboten a l'escut.
- **Sí: el xoc absorbit dona 2 s d'invulnerabilitat.** Decisió de l'usuari; evita perdre una vida just després de gastar l'escut.
- **Sí: màxim 5 vides.** Decisió de l'usuari; a més, limita les icones del HUD.
- **Sí: la bomba dona els punts de la mida i destrueix els asteroides sencers.** Decisió de l'usuari. **No:** bomba sense punts ni bomba emmagatzemable.
- **Sí: el power-up cau sempre que el portador es destrueix dins la pantalla**, sigui per tret, bomba o xoc. Decisió de l'usuari.
- **Sí: portadors sense pista visual.** Decisió de l'usuari, com els blocs de l'Arkanoid.
- **Sí: reiniciar el comptador en agafar-ne un d'igual; efectes que es mantenen entre vides i nivells.** Decisió de l'usuari. **No:** acumular durades, ni cancel·lar els efectes en perdre vida o canviar de nivell (a diferència de l'estrella blava de l'Arkanoid).
- **Sí: icones dibuixades amb paths del canvas.** Decisió de l'usuari. **No:** cercles amb lletra.
- **Sí: es recull també durant la invulnerabilitat; els trets no afecten els power-ups.** Decisió de la spec perquè agafar-los sigui previsible.
- **Sí: tot dins de `games/starship/js/game.js`.** Coherent amb SPEC 13; res a `shared/`.

## Decisions preses durant la implementació

- El pas 3 original (caiguda, recollida i icones) passava de 50 línies: s'ha partit en 3 (caiguda i recollida, amb un cercle del color del tipus) i 4 (icones); els passos següents s'han renumerat.
- La bomba destrueix tots els asteroides de la llista, inclòs un de gran que acabi de néixer just per sobre del canvas en el mateix frame: és un cas d'un sol frame i així no cal cap filtre de visibilitat.

## Riscos identificats

| Risc | Mitigació |
| --- | --- |
| Un portador assignat tard no arriba a ser destruït abans que acabi el nivell i el power-up es perd | `POWER_UP_LAST_ASSIGN_FRAME` deixa 10 s de marge; és acceptable que un portador no destruït es perdi. |
| Dos moments del calendari molt junts sense cap gran nou entre ells | `spawnAsteroid()` assigna un sol power-up per asteroide; el moment pendent passa al gran següent, de manera que cap es perd per aquest motiu. |
| Canviar `bullets` a `{ x, y, vx, vy }` trenca la col·lisió o el dibuix | Pas 1 aïllat i sense canvi de comportament; la col·lisió continua usant la punta `x, y`. |
| Els trets diagonals surten pels costats i no s'eliminen | El filtre d'eliminació comprova també els límits laterals. |
| La bomba dins del mateix frame que un xoc o un tret modifica `asteroids` mentre s'itera | La bomba s'aplica en recollir el power-up, fora dels bucles de col·lisió, i reconstrueix la llista. |
