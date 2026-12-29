
# Joc de Arkanoid

Jocs fets amb HTML5 Canvas i JavaScript pur, sense dependències ni eines de build: un Arkanoid/Breakout, **Starship** (una nau que destrueix asteroides) i **Plop** (un joc de plataformes amb scroll horitzontal). Obre `index.html` en un navegador: és el menú de jocs, des d'on es tria el joc (o s'obre directament `games/<id>/index.html`). No cal cap servidor; funciona amb `file://`, però cal connexió a Internet: els jugadors i les puntuacions es desen a [Supabase](https://supabase.com) (vegeu «Configuració de Supabase»).

## Estructura

- `index.html` — menú de jocs (↑↓ per triar, Enter o clic per jugar), amb l'enllaç «Puntuacions» al final.
- `games/<id>/` — cada joc, autocontingut: `index.html`, el seu JavaScript i els seus assets. Ara hi ha `games/arkanoid/`, `games/starship/` i `games/plop/`.
- `scores/index.html` — pàgina de consulta dels rànquings de tots els jocs.
- `supabase/schema.sql` — esquema de la base de dades (taules, vista, funcions i permisos).
- `supabase/functions/` — Edge Functions de la recuperació de contrasenya (`request-password-reset` i `reset-password`).
- `shared/` — codi comú, carregat amb `<script>` clàssics:
  - `games.js` — llista de jocs del menú i configuració del rànquing de cadascun (`window.GAMES`).
  - `supabase-config.js` — URL i clau publishable del projecte Supabase. És versionat i es publica amb la web (GitHub Pages): aquesta clau és pública per disseny. Plantilla per a un altre projecte: `supabase-config.example.js`.
  - `db.js` — client de Supabase comú (`window.Db`).
  - `auth.js` — comptes dels jugadors amb Supabase Auth (`window.Auth`).
  - `ranking.js` — rànquing Top N de cada joc, desat a Supabase (`window.Ranking`).
  - `players.js` — llista de jugadors comuna a tots els jocs, desada a Supabase (`window.Players`).
  - `player-select.js` — pantalles de selecció de jugador, inici de sessió i creació del compte al canvas (`window.PlayerSelect`).

## Controls de l'Arkanoid

- **Fletxes esquerra/dreta** o **A/D**, o el **ratolí**, per moure la pala.
- **Espai** o **Enter** per reiniciar la partida des de les pantalles de victòria, "nivell superat" o derrota.
- **M** per silenciar/activar els efectes de so.
- **P** o **Escape** per posar el joc en pausa; **Espai** o **Enter** per continuar.
- **Espai** o **clic de ratolí** per disparar la pilota quan està enganxada a la pala (power-up magnètic).
- Botó **Jocs** (amb el ratolí) a la selecció de jugador, a la pausa i a les pantalles finals per tornar al menú de jocs.
- A la pantalla inicial: **fletxes amunt/avall** i **Enter** (o el **ratolí**) per triar jugador (la llista es desplaça amb les fletxes o la **roda del ratolí** quan hi ha més d'11 files); **Escape** a la llista per tornar al menú de jocs, i a les pantalles de nom, contrasenya o email per tornar a la llista.

## Funcionalitats de l'Arkanoid

- Pala i pilota amb física de rebot bàsica (l'angle de rebot a la pala depèn del punt d'impacte).
- 11 nivells amb graelles de blocs generades proceduralment (colors aleatoris per fila).
- Blocs resistents que necessiten dos impactes per destruir-se, en quantitat creixent per nivell.
- Animació d'explosió en destruir cada bloc.
- Efectes de so de rebot i de trencament de bloc, amb tecla de silenci.
- Bonus de temps en superar un nivell (200 punts menys 20 per cada 20 s) i pilota que s'accelera ×1.1 cada 30 s a partir dels 60 s de nivell.
- Power-ups que cauen en destruir certs blocs (la pala els captura):
  - **Estrella groga**: activa una segona pilota i dobla la puntuació mentre n'hi ha dues en joc.
  - **Estrella vermella**: durant 15 s les pilotes són de foc, destrueixen els blocs d'un sol cop sense rebotar i deixen una estela vermella.
  - **Estrella verda**: suma una vida extra.
  - **Estrella blava**: durant 30 s la pilota va ×1.5 més ràpida i s'enganxa a la pala; es dispara amb Espai o clic.
- Pausa del joc amb P o Escape.
- Nom de jugador i rànquing Top 10 desat a Supabase, amb selecció de jugador a la pantalla inicial. Els jugadors són comuns a tots els jocs: un jugador creat a un joc apareix a la selecció dels altres.
- Cada jugador té contrasenya (mínim 6 caràcters), que es demana a cada partida. En crear-lo es demana també un email, que es desa de manera privada per poder recuperar la contrasenya: a la pantalla de contrasenya, **F2** n'envia un codi de 6 xifres a aquest email (mira també el correu brossa) i, amb el codi, se'n tria una de nova. Els jugadors creats abans de les contrasenyes la defineixen el primer cop que es trien. L'opció **Convidat** juga sense contrasenya, però no en desa la puntuació.
- Puntuació i vides, amb estats de victòria (per nivell i final) i derrota.

## Starship

- **Fletxes** o **WASD** per moure la nau per tota la pantalla (8 direccions).
- Mantenir **Espai** per disparar.
- **V** per gastar una habilitat de bales teledirigides (vegeu «Qüestionari de províncies»).
- **P** o **Escape** per posar el joc en pausa; **Espai** o **Enter** per continuar o per passar de nivell.
- Botó **Jocs** (amb el ratolí) a la selecció de jugador, a la pausa i a les pantalles finals per tornar al menú.

Els asteroides cauen en vertical o en diagonal; en disparar-los, els grans es divideixen en 2 mitjans i els mitjans en 2 petits (20/50/100 punts). 3 vides: es perd una vida quan un asteroide toca la nau. 10 nivells de 60 s, cada un amb més asteroides i més ràpids. Els trets normals són blancs.

**Asteroides vermells:** a partir del nivell 5, una part dels asteroides grans (del 10 % al nivell 5 fins al 35 % al 10) és vermella: durant 10 s reboten a les 4 vores de la pantalla i després surten per baix. Es divideixen en fragments també vermells, valen el doble de punts (40/100/200) i no porten mai power-up. Rànquing Top 10 propi i la mateixa selecció de jugador que l'Arkanoid.

**Power-ups:** a cada nivell, 5 asteroides grans (sense cap marca que els distingeixi) amaguen un power-up que cau quan es destrueixen; la nau l'agafa tocant-lo. N'hi ha 2 de tret triple i 1 de cada un dels altres:

- **Tret triple** (groc): durant 10 s cada tret surt en 3 direccions, en ventall.
- **Escut** (cian): absorbeix un xoc sense perdre vida; dura com a màxim 30 s i parpelleja els darrers 3 s.
- **Vida extra** (verd): +1 vida, fins a un màxim de 5.
- **Bomba** (vermell): destrueix tots els asteroides en pantalla, sencers, i en suma els punts.

El tret triple i l'escut es mantenen en perdre una vida i en passar de nivell, i el HUD en mostra els segons restants sota la puntuació.

**Qüestionari de províncies:** als 30 s de cada nivell el joc s'atura i es fan 3 preguntes tipus test (A-D) sobre les províncies d'Espanya (capital, comunitat o quina província pertany a una comunitat), amb 20 s en total. Es respon amb **↑↓** i **Enter** o amb el ratolí. Encertar-les totes dona una habilitat; fallar-ne alguna o esgotar el temps en resta una. Al final es mostra la resposta correcta de cada pregunta. Amb **V** es gasta una habilitat i, durant 30 s, les bales (grogues) persegueixen l'asteroide més proper. Les habilitats s'acumulen durant la partida i el HUD les mostra sota la puntuació.

## Plop

- **Fletxes esquerra/dreta** o **A/D** per caminar.
- **Espai**, **fletxa amunt** o **W** per saltar des de terra: un toc curt fa un salt més baix que mantenir la tecla.
- Mantenir la tecla de salt mentre el personatge cau el fa **flotar** amb una fulla: baixa lentament, sense límit de temps, però no puja.
- **X**: absorbeix la capsa que hi ha davant (fins a 3 rajoles de distància). En pot portar 2.
- **C**: llança una capsa en línia recta cap on mira el personatge.
- **F**: amb el poder del foc, tira una bola de foc en línia recta cap on mira el personatge (una per pulsació).
- **Fletxa avall** o **S**, a sobre d'un tronc tallat amb el forat obert: baixa al túnel subterrani.
- **P** o **Escape** per posar el joc en pausa; **Espai** o **Enter** per continuar o per passar de nivell.
- Botó **Jocs** (amb el ratolí) a la selecció de jugador, a la pausa i a les pantalles finals per tornar al menú.

Un gla amb barret ha d'arribar a la bandera de la meta de cada un dels 5 nivells, cada vegada més llargs. La càmera el segueix en horitzontal. Cada nivell té 200 s. Es perd una vida en tocar unes punxes, en caure per un forat, en esgotar el temps o en tocar un escarabat de costat o per sota. Caure-li a sobre l'elimina (50 punts) i fa rebotar el personatge. En perdre una vida el nivell torna a començar des del principi (monedes i enemics inclosos), però la puntuació es manté. 3 vides, sense vides extra. Les monedes valen 10 punts i la meta 500, més 10 per segon que quedi. A partir del nivell 3 hi ha forats que només es poden creuar flotant. Rànquing Top 10 propi i la mateixa selecció de jugador que els altres jocs.

A tots els nivells hi ha **caselles sorpresa** daurades: picar-les per sota d'un salt dona monedes (10 punts per cop, fins a 5 cops) o fa sortir una **fulla de roure**, i un cop buides es tornen marrons. També hi ha **insectes voladors** que van i vénen fent ones sobre els forats i a prop de les plataformes: trepitjar-los val 100 punts, i tocar-los d'una altra manera fa perdre una vida. Els enemics eliminats deixen anar a vegades una fulla de roure, que cau a terra i desapareix al cap de 8 s. Agafar-la envolta el gla d'una aura verda durant 10 s, i durant aquest temps xocar amb qualsevol enemic l'elimina (les punxes, els forats i el temps continuen matant). L'efecte es perd en morir i en passar de nivell, i el temps que queda es veu sota la puntuació.

També hi ha **capses de fusta**, sòlides: s'hi pot pujar i, si es queden sense res a sota, cauen. El gla les absorbeix amb X i les llança amb C, també a l'aire. Una capsa llançada elimina el primer enemic que toca, amb els mateixos punts que trepitjar-lo, i es trenca; també es trenca contra parets, caselles i altres capses. **Mentre en porta alguna no pot flotar**: abans de creuar un forat llarg cal llançar-les, encara que sigui a l'aire. Com més en porta, més ample es veu, i el nombre surt a sota de la puntuació. Es perden en morir i en passar de nivell. No cal fer-ne servir cap per acabar els nivells.

A cada nivell, 4 de les caselles sorpresa fan sortir una **flama**. Agafar-la dona el **poder del foc** durant 15 s: el gla perd el barret, se li posen els pèls vermells i de punta, un anell taronja l'envolta i amb F es poden tirar tantes boles de foc com es vulgui, també a l'aire o portant capses. Cada bola elimina el primer enemic que toca, amb els mateixos punts que trepitjar-lo, i s'apaga; també s'apaga contra parets i caselles, però passa per davant de les capses de fusta. El poder pot coincidir amb el de la fulla, es perd en morir i en passar de nivell, i el temps que queda es veu a sota de la puntuació.

Als nivells 2, 4 i 5 hi ha un **tronc tallat** que porta a un **túnel subterrani** opcional, amb el doble de monedes que la superfície, forats i dos enemics nous. Els **cucs** s'arrosseguen per terra i valen 100 punts. Els **talps** surten i s'amaguen en un munt de terra, que tremola just abans, i valen 200 punts; només fan mal i només es poden eliminar quan són fora. Es vencen com la resta d'enemics: trepitjant-los, amb la fulla, amb foc o amb una capsa. No es pot tornar enrere: se'n surt saltant sobre el **bolet** del final, que impulsa el gla cap a un segon tronc, més endavant al nivell. El temps del nivell continua corrent, els poders i les capses es conserven, i el tronc d'entrada queda tapat. Si es perd la vida al túnel, el nivell torna a començar des del principi.

## Puntuacions

Des del menú, l'enllaç **Puntuacions** obre `scores/index.html`, una pàgina de només consulta amb una pestanya per joc i la taula del seu Top 10 (#, nom, punts, nivell i data). **Fletxes esquerra/dreta** o clic per canviar de joc; **Escape** o l'enllaç «Tornar al menú» per tornar.

Els rànquings es llegeixen de Supabase: el Top 10 mostra la millor puntuació de cada jugador, però es desen totes les partides.

## Configuració de Supabase

1. Crea un projecte a [supabase.com](https://supabase.com).
2. Al **SQL Editor** del panell, enganxa i executa `supabase/schema.sql` (es pot tornar a executar sense problemes).
3. Copia `shared/supabase-config.example.js` a `shared/supabase-config.js` i omple-hi la **Project URL** (Project Settings → Data API) i la clau **publishable** `sb_publishable_…` (Project Settings → API Keys). No facis servir mai la clau secreta: aquest fitxer el llegeix el navegador. `authEmailDomain` és el domini dels emails interns dels comptes (no reben mai correus); deixa el de la plantilla.
4. A **Authentication → Sign In / Providers → Email**: proveïdor actiu, altes d'usuaris permeses i **«Confirm email» desactivat** (si no, no es poden crear jugadors).

5. **Recuperació de contrasenya per email** (amb un compte de Gmail):
   - Al compte de Google, activa la **verificació en dos passos** i crea una **contrasenya d'aplicació** a [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords) (16 lletres; es mostra un sol cop).
   - A **Edge Functions → Secrets**, afegeix `SMTP_HOST` = `smtp.gmail.com`, `SMTP_PORT` = `465`, `SMTP_USER` = l'adreça de Gmail, `SMTP_PASSWORD` = la contrasenya d'aplicació (sense espais) i `SMTP_FROM` = `Jocs <adreça@gmail.com>`. Ha de ser el port 465: les Edge Functions no poden sortir pel 25 ni pel 587.
   - A **Edge Functions → Deploy a new function → Via Editor**, crea `request-password-reset` i `reset-password` enganxant-hi el contingut de `supabase/functions/<nom>/index.ts`, i a la configuració de cadascuna **desactiva «Verify JWT»**.
   - Si l'email no arriba, mira els **Logs** de la funció `request-password-reset` al panell.

**Pla B si falla la recuperació:** l'administrador pot canviar una contrasenya des del **SQL Editor**:

```sql
update auth.users set encrypted_password = extensions.crypt( 'nova-contrasenya', extensions.gen_salt( 'bf' ) )
 where id = ( select user_id from players where name = 'Joan' );
```

Si s'esborra l'usuari a **Authentication → Users**, el jugador torna a quedar sense contrasenya i el primer que el triï la pot definir de nou.

Sense connexió (o si falta la configuració) els jocs mostren un missatge d'error i permeten reintentar amb Enter; si una puntuació no s'ha pogut desar, la pantalla final ho indica i es pot reintentar amb R. Al pla gratuït, Supabase pausa els projectes inactius: si de cop no connecta, reactiva'l des del panell.

## Desenvolupament

Aquest projecte s'ha construït seguint un flux de treball basat en specs: cada funcionalitat es defineix primer a `specs/NN-slug.md` (comanda `/spec`) i, un cop aprovada, s'implementa pas a pas amb `/spec-impl`. Les specs (01-21) són a `specs/`. Vegeu `CLAUDE.md` per als detalls del flux i l'historial de specs implementades.
