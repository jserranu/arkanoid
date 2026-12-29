# 25 - Túnels subterranis a Plop

**Estat:** tancat

**Depèn de:** SPEC 21, SPEC 22, SPEC 23 i SPEC 24
**Data:** 2026-12-28

**Objectiu:** Afegir als nivells 2, 4 i 5 de Plop un túnel subterrani opcional, amb talps, cucs i moltes monedes, on s'entra per un tronc tallat i d'on només se surt amb el bolet del final.

## Abast

**Dins de l'abast:**

### Tronc d'entrada

- Un per nivell als nivells 2, 4 i 5. Fa 2 rajoles d'amplada i 1 d'alçada, és sòlid i s'hi puja saltant.
- **Entrar:** amb el personatge a terra sobre el tronc i el centre de la hitbox dins de la seva amplada, prémer `ArrowDown` o `KeyS`. L'autorepetició del teclat no compta.
- En qualsevol altre lloc, la tecla no fa res.
- **Un sol ús:** després d'entrar-hi queda tapat amb fustes i ja no serveix. Torna a estar obert en reiniciar el nivell.
- **Aspecte:** tronc tallat amb escorça, anells i un forat fosc a dalt, dibuixat amb paths del canvas.

### Tronc de sortida

- Un per nivell, més endavant que el d'entrada. Té la mateixa mida i també és sòlid.
- No serveix mai per entrar. S'ha de distingir del d'entrada: té brots verds i no es veu cap forat.
- El tram de superfície entre els dos troncs fa entre 40 i 80 columnes. Es pot fer a peu, i també s'hi pot tornar enrere després de sortir del túnel.

### Túnel

- És un mapa a part, amb la mateixa física, càmera horitzontal i mida de rajola que la superfície.
- **Aspecte:** fons fosc, terra sense herba i sostre de terra.
- **Contingut:** terra, plataformes, forats, monedes, talps, cucs i un bolet al final.
- **No hi ha** caselles (`?`, `!`, `*`), capses, punxes, escarabats, voladors ni meta.
- **Sense marxa enrere:** només se'n surt pel bolet, o morint.
- El rellotge del nivell (200 s) hi continua corrent.
- La superfície queda congelada mentrestant: en tornar-hi, enemics, monedes, caselles, capses i power-ups són tal com estaven.

### Bolet de sortida

- Al final de cada túnel, de 2 rajoles d'amplada i 1 d'alçada, sòlid, sota un pou obert al sostre.
- En posar-s'hi a sobre, impulsa el personatge cap amunt pel pou sense prémer cap tecla.
- El personatge surt disparat del tronc de sortida, amb la velocitat d'un salt normal, i el jugador en recupera el control.

### Transició

- Entrar i sortir fan una animació curta amb fosa a negre, de `TRANSITION_FRAMES` (1 s) en total.
- En entrar, el personatge s'enfonsa dins del tronc. En sortir, puja pel pou.
- Mentre dura no corre el rellotge ni els comptadors de fulla i foc, no es mou res més, no es pot morir i no es pot posar pausa.

### Talps

- Fixos en un munt de terra, que no és sòlid. Repeteixen un cicle de tres fases:
  - `hidden`: amagat. No fa mal i res no el pot eliminar.
  - `warning`: el munt tremola per avisar. Tampoc no fa mal ni se'l pot eliminar.
  - `out`: ha tret el cos. Es comporta com qualsevol enemic.
- Els talps d'un mateix túnel no van tots sincronitzats: el punt inicial del cicle depèn de la columna.
- Eliminar-lo dona 200 punts.

### Cucs

- S'arrosseguen per terra a `WORM_SPEED`, més lents que els escarabats, i giren davant de parets, vores i límits del mapa.
- El dibuix s'estira i s'encongeix en avançar. La hitbox no canvia.
- Eliminar-lo dona 100 punts.

### Regles comunes dels enemics del túnel

- S'eliminen trepitjant-los (amb rebot), amb l'efecte de fulla, amb una bola de foc o amb una capsa llançada.
- Qualsevol altre contacte mata el personatge.
- Passen per `defeatEnemy()`: poden deixar anar una fulla amb la probabilitat de SPEC 22.

### Efectes i mort

- **En entrar i en sortir es conserven** l'efecte de fulla, el poder del foc i les capses que porta. Portant capses continua sense poder flotar.
- Les boles de foc i les capses que encara volen desapareixen en canviar de zona. Els power-ups del túnel es perden en sortir-ne.
- **Morir al túnel** funciona com a la superfície: resta una vida i el nivell torna a començar sencer, a la superfície, amb la puntuació mantinguda.

### Mapes

| Nivell | Llargada del túnel | Monedes (mínim) | Cucs | Talps | Forats |
| --- | --- | --- | --- | --- | --- |
| 2 | 60 | 50 | 3 | 2 | 1 |
| 4 | 80 | 70 | 4 | 4 | 2 |
| 5 | 100 | 78 | 6 | 5 | 3 |

- El mínim de monedes és el doble de les `o` de la superfície del mateix nivell (25, 35 i 39). Les de les caselles `?` no compten.
- **Regles del túnel:**
  - 15 files, amb terra a les files 13 i 14 i almenys 3 files de sostre, excepte al pou.
  - Com a mínim 5 files lliures sobre qualsevol terra per on cal passar.
  - Forats de 4 rajoles com a màxim: cap no obliga a flotar, perquè s'hi pot entrar portant capses.
  - Cap plataforma a més de 3 rajoles del punt de salt.
  - Cap enemic a menys de 5 columnes de l'inici ni a menys de 3 del bolet.
  - Cap talp a menys de 2 columnes d'un forat.
  - Totes les monedes s'han de poder agafar.
- **Regles dels troncs a la superfície:**
  - Terra pla a la fila 13 i res més a les files 7-12, en 2 columnes a cada costat del tronc.
  - Cap volador `v` a menys de 6 columnes del tronc de sortida.
  - Per fer-los lloc s'insereixen columnes de terra pla, fins a 8 per tronc. La resta del mapa no es toca, i els nivells 2, 4 i 5 queden una mica més llargs.
- Tots els nivells s'han de poder completar sense baixar al túnel.

### Documentació

- `CLAUDE.md`: apartat nou a la secció de Plop, amb els caràcters, els noms del codi i les regles dels mapes.
- `README.md`: tecla per entrar al tronc, túnels, talps, cucs i bolet.

**Fora de l'abast (specs futures):**

- Túnels als nivells 1 i 3, o més d'un túnel per nivell.
- Punxes, caselles, capses o voladors dins del túnel.
- Punt de control a l'entrada del túnel.
- Talps que persegueixen el personatge o cucs que pengen del sostre.
- Bolets a la superfície.
- Càmera vertical.
- Sons, sprites nous, controls configurables, ratolí o tàctil.
- Canvis a l'Arkanoid, a Starship, a `shared/` o a Supabase.

## Model de dades

`games/plop/js/levels.js`: mapes nous i caràcters nous.

```js
// Mapes dels túnels, per número de nivell; mateix format que LEVELS
const TUNNELS = { 2: [ /* 15 línies */ ], 4: [ /* … */ ], 5: [ /* … */ ] };
```

| Caràcter | On | Significat |
| --- | --- | --- |
| `TT` | `LEVELS` | tronc d'entrada (dues cel·les seguides, sòlid) |
| `SS` | `LEVELS` | tronc de sortida (dues cel·les seguides, sòlid) |
| `BB` | `TUNNELS` | bolet de sortida (dues cel·les seguides, sòlid) |
| `t` | `TUNNELS` | talp |
| `w` | `TUNNELS` | cuc |

`P` marca l'inici del túnel. `#`, `.` i `o` signifiquen el mateix que a `LEVELS`.

Estat nou a `games/plop/js/game.js`:

```js
let area = 'surface';      // 'surface' | 'tunnel'
let surfaceState = null;   // estat de la superfície guardat mentre s'és al túnel
let entryTrunk;            // { col, row, used } o null
let exitTrunk;             // { col, row } o null
let mushroom;              // { col, row } o null
let moles;                 // { x, y, phase, phaseFrames, alive }; phase: 'hidden' | 'warning' | 'out'
let worms;                 // { x, y, vx, alive }
let transition = null;     // { type: 'enter' | 'exit', frames }
let enterRequested = false;   // s'ha premut una tecla d'ENTER_KEYS des de l'últim update
```

`gameState` té un valor nou: `'transition'`.

Constants (valors inicials, ajustables en implementar):

```js
const ENTER_KEYS = [ 'ArrowDown', 'KeyS' ];
const TRANSITION_FRAMES = 1 * FPS;     // la zona canvia a la meitat, amb la pantalla negra
const MOLE_WIDTH = 32;
const MOLE_HEIGHT = 30;
const MOLE_HIDDEN_FRAMES = 1.5 * FPS;
const MOLE_WARNING_FRAMES = 0.5 * FPS;
const MOLE_OUT_FRAMES = 1.5 * FPS;
const MOLE_POINTS = 200;
const WORM_WIDTH = 36;
const WORM_HEIGHT = 26;
const WORM_SPEED = 0.7;                // els escarabats van a 1.2
const WORM_POINTS = 100;
```

Convencions:

- `parseLevel()` continua sent pura i llegeix tant `LEVELS` com `TUNNELS`. Troncs i bolet es marquen a `tiles`, com les caselles, però tenen dibuix propi.
- `surfaceState` guarda les referències de rajoles, amplada, monedes, enemics, voladors, punxes, caselles, capses, power-ups, troncs i meta. En sortir es restauren tal qual.
- Al túnel, `goal` és `null`: `checkGoal()` i `drawGoal()` ho han de tenir en compte.
- `loadLevel()` sempre carrega la superfície i reinicia tot l'estat nou.
- La lògica de gir d'`updateEnemies()` es comparteix entre escarabats i cucs, amb la mida per paràmetre.
- Un talp que no és a la fase `out` s'ignora a `checkEnemyContacts()` i a `hitEnemyWithProjectile()`.

## Pla d'implementació

1. [x] Troncs a la superfície: `parseLevel()` reconeix `TT` i `SS`, són sòlids i es dibuixen. Troncs provisionals al nivell 1. Verificar: s'hi pot pujar i els escarabats hi giren.
2. [x] Canvi de zona: `TUNNELS` amb un túnel provisional curt per al nivell 1, `surfaceState`, entrada amb `ENTER_KEYS`, fons i terra del túnel. El canvi és immediat. Verificar: s'entra al túnel, s'hi camina i morir torna a l'inici del nivell.
3. [x] Bolet: `BB`, impuls en posar-s'hi a sobre, sortida pel tronc `SS`, restauració de la superfície i tronc d'entrada tapat. Verificar que la superfície és tal com s'havia deixat.
4. [x] Transició: `gameState = 'transition'`, animacions d'entrada i de sortida i fosa a negre. Verificar que el rellotge i els comptadors no avancen.
5. [x] Cucs: `w`, moviment compartit amb els escarabats, dibuix, contacte i projectils. Verificar que els escarabats es comporten igual que abans.
6. [x] Talps: `t`, cicle de fases, dibuix del munt i del talp, contacte i projectils només a la fase `out`.
7. [x] Mapes: treure els elements provisionals del nivell 1, inserir els troncs als nivells 2, 4 i 5 i dissenyar els tres túnels. Comprovar les regles i l'accessibilitat, també de les monedes, amb scripts fora del repositori, com a les specs anteriors.
8. [x] Actualitzar `CLAUDE.md`, `README.md` i la llegenda de caràcters de `levels.js`.

Ordre a `update()`: personatge → entrar al tronc o bolet → absorbir i llançar → tirar foc → capses → caselles → enemics → cucs → talps → voladors → capses llançades → boles de foc → power-ups → monedes → meta → contacte amb enemics → mort. Si comença una transició, la resta de passos del frame no s'executen.

## Criteris d'acceptació

- [x] El joc carrega sense errors a la consola.
- [x] Els nivells 2, 4 i 5 tenen un tronc d'entrada i un de sortida; els nivells 1 i 3 no en tenen cap.
- [x] Prémer ↓ o S a sobre del tronc d'entrada porta al túnel.
- [x] Prémer ↓ o S al costat del tronc, a l'aire, sobre el tronc de sortida o en qualsevol altre lloc no fa res.
- [x] Al túnel no hi ha cap casella, capsa, punxa, escarabat, volador ni meta.
- [x] Des de l'inici del túnel no es pot tornar a la superfície.
- [x] Posar-se sobre el bolet impulsa el personatge i el fa sortir pel tronc de sortida.
- [x] En sortir, les monedes agafades, els enemics eliminats i les caselles buides de la superfície continuen igual.
- [x] Després de sortir, el tronc d'entrada es veu tapat i no s'hi pot tornar a entrar.
- [x] Durant la transició el rellotge i els comptadors de fulla i foc no baixen, i P no posa pausa.
- [x] Al túnel el rellotge del nivell continua baixant, i en arribar a 0 es perd una vida.
- [x] La pausa funciona dins del túnel i atura talps i cucs.
- [x] Un cuc gira en trobar una paret o una vora.
- [x] Un talp amagat o que avisa no fa mal, i ni les boles de foc ni les capses el toquen.
- [x] El munt tremola abans que surti el talp.
- [x] Trepitjar un cuc suma 100 punts, i trepitjar un talp que ha sortit en suma 200, tots dos amb rebot.
- [x] La fulla, les boles de foc i les capses llançades eliminen cucs i talps que han sortit, amb els mateixos punts.
- [x] Tocar un cuc o un talp que ha sortit de costat, sense la fulla, fa perdre una vida.
- [x] Entrar al túnel amb fulla, foc o capses els conserva, i sortir-ne també.
- [x] Morir al túnel, per un enemic, un forat o el temps, resta una vida i reinicia el nivell a la superfície, amb el tronc d'entrada obert.
- [x] Els túnels tenen la llargada, els enemics, els forats i el mínim de monedes de la taula.
- [x] Totes les monedes dels túnels es poden agafar, i els túnels es poden acabar portant 2 capses.
- [x] Els 5 nivells es poden completar sense baixar a cap túnel.
- [x] Sense entrar als túnels, monedes, caselles, fulla, foc, capses, enemics, meta i rànquing funcionen com abans.
- [x] L'Arkanoid i Starship funcionen igual que abans.

## Decisions preses i descartades

- **Sí: túnels als nivells 2, 4 i 5.** Decisió de l'usuari. **No:** tots 5; **no:** 3, 4 i 5; **no:** només 2 i 4.
- **Sí: sortida més endavant.** Decisió de l'usuari: el túnel és un camí alternatiu. **No:** tornar pel mateix tronc; **no:** sortir directament a la meta.
- **Sí: sortida amb un bolet que impulsa.** Decisió de l'usuari. **No:** entrar sol en un tronc; **no:** prémer una tecla.
- **Sí: talps que surten i s'amaguen.** Decisió de l'usuari. **No:** talps que caminen o que persegueixen el personatge.
- **Sí: cucs que s'arrosseguen per terra.** Decisió de l'usuari. **No:** cucs al sostre.
- **Sí: cuc 100 i talp 200.** Decisió de l'usuari: el risc de baixar té premi. **No:** 50 i 100; **no:** 50 tots dos.
- **Sí: el doble de monedes que la superfície.** Decisió de l'usuari. **No:** només superar-la; **no:** només més densitat.
- **Sí: forats, però no punxes.** Decisió de l'usuari.
- **Sí: cap casella, tampoc de foc, i cap capsa.** Decisió de l'usuari.
- **Sí: es conserva tot en entrar.** Decisió de l'usuari. **No:** perdre les capses o els efectes.
- **Sí: morir torna a l'inici del nivell.** Decisió de l'usuari, com ara. **No:** punt de control.
- **Sí: un sol ús.** Decisió de l'usuari. **No:** tornar-hi a entrar.
- **Sí: animació amb fosa.** Decisió de l'usuari. **No:** canvi immediat.
- **Sí: el mateix rellotge.** Decisió de l'usuari. **No:** aturar-lo; **no:** temps extra.
- **Sí: túnels de 60, 80 i 100 rajoles.** Decisió de l'usuari. **No:** més curts ni més llargs.
- **Sí: talps i cucs poden deixar anar fulles.** Decisió de l'usuari.
- **Sí: `KeyS` a més de la fletxa avall.** Decisió de la spec: el joc ja accepta WASD per a la resta de moviments.
- **Sí: el túnel és un mapa a part.** Decisió de la spec. **No:** files noves sota el nivell, perquè caldria càmera vertical i els forats deixarien de matar.
- **Sí: superfície congelada.** Decisió de la spec: no hi ha canvis que el jugador no veu.
- **Sí: inserir columnes per als troncs.** Decisió de la spec: gairebé no hi ha llocs lliures ben situats, i moure elements podria trencar les regles de les specs anteriors.
- **Sí: forats de 4 rajoles com a màxim al túnel.** Decisió de la spec: portant capses no es pot flotar.

## Decisions preses durant la implementació

- **Troncs provisionals al nivell 1** (pas 1): entrada a les columnes 39-40 i sortida a les 54-55. Al costat d'una casella no es pot pujar al tronc, perquè la casella tapa el salt; la regla de 2 columnes lliures ja ho evita als mapes definitius.
- **`applyAreaState()` i `captureAreaState()`** (pas 2): `loadLevel()` es parteix perquè nivell, túnel i superfície guardada es posin en joc amb el mateix codi. L'estat té la mateixa forma que el resultat de `parseLevel()`.
- **L'impuls de sortida es dona en acabar la transició** (pas 4). Si es donés abans, deixar anar la tecla de salt durant la fosa el tallaria, com en un salt curt. Fins llavors el personatge no es veu a la superfície.
- **F, C, X i Espai premuts durant la transició no compten** (pas 4): no queden pendents per quan es reprèn el joc.
- **`MOLE_PHASES` en lloc de tres constants de durada** (pas 6): cada fase té la durada i la fase següent, amb els mateixos valors de la spec.
- **El talp fa mal des del primer frame de la fase `out`** (pas 6), encara que l'animació de sortir duri 8 frames. L'avís és la fase `warning`.
- **El munt es queda quan el talp mor** (pas 6), sense cap efecte.
- **Troncs als mapes definitius** (pas 7), primera columna: nivell 2, 46 i 114; nivell 4, 69 i 125; nivell 5, 46 i 101. S'insereixen 6 columnes per tronc: els nivells passen a fer 152, 192 i 212 rajoles.
- **Monedes dels túnels** (pas 7): 50, 71 i 89.
- **Sota les plataformes del túnel hi ha 2 files lliures** (pas 7), com a la superfície. El mínim de 5 files es compleix passant-hi per sobre.
- **Comprovació dels mapes** (pas 7), amb el codi real del moviment i sense tenir en compte els enemics: portant 2 capses s'arriba a totes les monedes i al bolet de cada túnel. A la superfície s'arriba al tronc i a la meta, i des de la sortida es pot tornar enrere.

## Riscos identificats

| Risc | Mitigació |
| --- | --- |
| En canviar de zona es perd o es barreja estat de la superfície | `surfaceState` agrupa tot l'estat de la zona i el pas 3 verifica que es restaura. |
| Trepitjar un cuc a velocitat màxima (12 px/frame) compta com a contacte lateral | `WORM_HEIGHT` de 26 px, com els escarabats: la meitat superior fa més de 12 px. |
| Un talp surt just a sota del personatge | La fase `warning` avisa mig segon abans. |
| En sortir hi ha un enemic a sobre del tronc | Cap `v` a menys de 6 columnes, i els escarabats no poden pujar al tronc. |
| Els túnels donen molts punts i les puntuacions antigues queden per sota | S'accepta: el rànquing no es reinicia. |
| Compartir el moviment amb els cucs canvia els escarabats | El pas 5 inclou tornar a provar els escarabats. |
| El sostre fa impossible un salt necessari | Mínim de 5 files lliures i comprovador d'accessibilitat. |

## Què **no** entra en aquesta spec

- Túnels als nivells 1 i 3, o més d'un per nivell.
- Punxes, caselles, capses o voladors al túnel.
- Punts de control o càmera vertical.
- Altres comportaments de talps i cucs.
- Sons, sprites nous o controls configurables.
- Canvis a l'Arkanoid, a Starship, a `shared/` o a Supabase.
