# 17 - Puntuacions i jugadors a Supabase

**Estat:** tancat
**Depèn de:** SPEC 14, SPEC 15
**Data:** 2026-11-27

**Objectiu:** Substituir `localStorage` per una base de dades Supabase com a magatzem dels jugadors i de les puntuacions de tots els jocs, mantenint l'API dels mòduls `shared/ranking.js` i `shared/players.js` però fent asíncrones les operacions que hi accedeixen.

## Abast

**Dins de l'abast:**

- **Esquema SQL `supabase/schema.sql`** (idempotent, s'aplica a mà enganxant-lo al SQL Editor del panell de Supabase):
  - Taula `players` i taula `scores` (vegeu el model de dades), amb `CHECK`s de validació.
  - Vista `ranking_best`: la millor puntuació de cada jugador per joc (es manté la semàntica actual del rànquing: una fila per jugador).
  - Funcions `register_player( p_name )` i `add_score( p_game_id, p_player_name, p_score, p_extra )`, `security definer`, que són l'**única** via d'escriptura.
  - RLS activat a les dues taules: el rol `anon` només pot **llegir** (`select`) `players`, `scores` i `ranking_best`, i **executar** les dues funcions. Cap política d'`insert`/`update`/`delete` directa.
- **Configuració:**
  - `shared/supabase-config.example.js` (versionat): `window.SUPABASE_CONFIG = { url: 'https://<projecte>.supabase.co', publishableKey: '<clau-publishable>' };`
  - `shared/supabase-config.js` (el mateix format amb els valors reals) **ignorat** per un `.gitignore` nou a l'arrel.
- **Client Supabase:** `supabase-js` carregat per CDN com a script clàssic, amb versió exacta fixada: `https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.118.0/dist/umd/supabase.min.js` (global `supabase`).
- **Mòdul nou `shared/db.js`** (script clàssic, IIFE, objecte global `window.Db`): crea el client a partir de `window.SUPABASE_CONFIG` (sense sessió persistent: `auth: { persistSession: false }`). Exposa `Db.client` (o `null`) i `Db.configError` (text de l'error si falta la llibreria o la configuració).
- **`shared/ranking.js`** — mateix objecte `Ranking.create`, nova configuració `{ gameId, maxEntries = 10, extraField = null, extraLabel = null }` (`gameId` substitueix `storageKey`):
  - `load()` → `Promise<void>`: llegeix de `ranking_best` les `maxEntries` primeres del joc (`score desc, created_at asc`). Rebutja la promesa si hi ha error de xarxa/servidor o `Db.client` és `null`.
  - `add( { name, score, extra } )` → `Promise<entry | null>`: crida `add_score`, torna a carregar el Top i retorna l'entrada nova si hi ha entrat (coincidència per `id`), o `null`. Rebutja la promesa si falla.
  - `entries`, `isEmpty()`, `drawTable()` continuen **síncrons** sobre la còpia en memòria. Cada entrada és `{ id, name, score, date, [extraField]: extra }` (`date` en ms, de `created_at`), compatible amb la pàgina de puntuacions.
  - S'elimina `playerNames()` (ja no es feia servir) i tot el codi de `localStorage`.
- **`shared/players.js`** — mateix objecte `Players.create()`, ara sense paràmetres:
  - `load()` → `Promise<void>`: llegeix `players` ordenats per `last_played desc`.
  - `register( name )` → `Promise<string>`: crida `register_player` i retorna la grafia registrada; actualitza la llista en memòria (el jugador passa a dalt de tot).
  - `isEmpty()` i `names` continuen síncrons. S'elimina la importació des dels rànquings (`importFrom`) i tot el codi de `localStorage`.
- **`shared/player-select.js`**: en confirmar un jugador espera `players.register()`. Mentre la promesa està pendent mostra «Connectant…» i ignora el teclat i el ratolí; si falla, mostra «No s'ha pogut connectar amb el servidor» a la mateixa pantalla i el jugador pot tornar-ho a confirmar. `onPlayerChosen` només es crida quan `register` s'ha resolt.
- **`shared/games.js`**: la configuració `ranking` de cada joc passa a ser `{ gameId: '<id>', extraField: 'level', extraLabel: 'Nivell' }` (desapareix `storageKey`).
- **Jocs (`games/arkanoid/`, `games/starship/`)**:
  - `index.html` carrega, abans de la resta de `shared/`: l'script CDN de `supabase-js`, `../../shared/supabase-config.js` i `../../shared/db.js`.
  - `js/game.js`: `Ranking.create( { gameId: '<id>', … } )` i `Players.create()`.
  - Estats nous `gameState = 'loading'` i `'loadError'`. `initGame()` entra a `'loading'` (text «Connectant…» al canvas) i fa `Promise.all( [ ranking.load(), players.load() ] )`: si va bé → `promptForPlayer()`; si falla → `'loadError'` amb «No s'ha pogut connectar amb el servidor. Enter per reintentar» (o el text de `Db.configError` si n'hi ha). Enter a `'loadError'` torna a `'loading'` i reintenta.
  - En acabar la partida (`addRankingEntry()` a l'Arkanoid, `endGame()` a Starship): variable `saveStatus` (`'saving'` | `'saved'` | `'error'`). La pantalla final mostra «Desant puntuació…» mentre és `'saving'` i «No s'ha pogut desar la puntuació (R per reintentar)» si és `'error'`. La tecla R (només en estat final i amb `saveStatus === 'error'`) reintenta. Espai/Enter continuen començant una partida nova en qualsevol moment; si es fa amb la puntuació sense desar, es perd.
  - Un comptador de partida (`gameId` de sessió, p. ex. `currentRun`) evita que una resposta d'`add` d'una partida anterior modifiqui `lastRankingEntry` o `saveStatus` de la partida nova.
- **`scores/index.html`**: carrega l'script CDN, `../shared/supabase-config.js` i `../shared/db.js`; `renderTab()` espera `ranking.load()` mostrant «Carregant…» a la zona de la taula; si falla, «No s'ha pogut connectar amb el servidor» amb un botó/Enter per reintentar. Si l'usuari canvia de pestanya abans que arribi la resposta, la resposta antiga es descarta.
- Actualitzar `CLAUDE.md` (secció `shared/`: `db.js`, `supabase-config.js`, API asíncrona de `Ranking`/`Players`, nova configuració de `GAMES`, com afegir un joc: també cal afegir el seu `id` al `CHECK` de `scores.game_id`) i `README.md` (com crear el projecte Supabase, aplicar `supabase/schema.sql` i crear `shared/supabase-config.js`).

**Fora de l'abast (specs futures):**

- Contrasenyes i autenticació dels jugadors (Supabase Auth) — **SPEC 18**.
- Funcionament sense connexió / fallback a `localStorage` i sincronització posterior.
- Migrar les dades actuals de `localStorage` (`players:v1`, `arkanoid:ranking:v1`, `starship:ranking:v1`): s'ignoren i **no s'esborren**.
- Esborrar o reanomenar jugadors; panell d'administració.
- Estadístiques o historial de partides a la UI (l'historial queda desat, però no es mostra).
- Protecció contra puntuacions falses (qualsevol amb la clau publishable pot cridar `add_score`; es mitiga a SPEC 18).
- Supabase CLI, migracions versionades o entorns múltiples.

## Model de dades

`supabase/schema.sql`:

```sql
create table if not exists players (
  id          bigint generated always as identity primary key,
  name        text        not null check ( char_length( name ) between 1 and 10 ),
  last_played timestamptz not null default now(),
  created_at  timestamptz not null default now()
);
-- noms únics sense distingir majúscules (com a SPEC 15)
create unique index if not exists players_name_ci on players ( lower( name ) );

create table if not exists scores (
  id         bigint generated always as identity primary key,
  game_id    text        not null check ( game_id in ( 'arkanoid', 'starship' ) ),
  player_id  bigint      not null references players ( id ),
  score      integer     not null check ( score >= 0 ),
  extra      integer,
  created_at timestamptz not null default now()
);
create index if not exists scores_game_score on scores ( game_id, score desc, created_at );

-- millor puntuació de cada jugador per joc (en empat, la més antiga)
create or replace view ranking_best with ( security_invoker = true ) as
select distinct on ( s.game_id, s.player_id )
       s.id, s.game_id, p.name, s.score, s.extra, s.created_at
  from scores s
  join players p on p.id = s.player_id
 order by s.game_id, s.player_id, s.score desc, s.created_at asc;
```

Funcions (`security definer`, `set search_path = public`):

| Funció | Retorna | Comportament |
| --- | --- | --- |
| `register_player( p_name text )` | `text` (grafia registrada) | `insert … on conflict ( lower( name ) ) do update set last_played = now() returning name`. Atòmica: dos registres simultanis del mateix nom no dupliquen. |
| `add_score( p_game_id text, p_player_name text, p_score integer, p_extra integer )` | `bigint` (id de `scores`) | Busca el jugador per `lower( name )`; si no existeix, `raise exception`. Insereix la fila. |

Permisos: `alter table … enable row level security` a les dues taules; polítiques `for select to anon using ( true )`; `grant select` a `anon` sobre `players`, `scores`, `ranking_best`; `grant execute` a `anon` sobre les dues funcions; `revoke insert, update, delete` a `anon`.

Configuració del client (`shared/supabase-config.js`, no versionat):

```js
window.SUPABASE_CONFIG = { url: 'https://<projecte>.supabase.co', publishableKey: '<clau-publishable>' };
```

Configuració de rànquing a `shared/games.js`:

```js
{ id: 'arkanoid', label: 'Arkanoid', ranking: { gameId: 'arkanoid', extraField: 'level', extraLabel: 'Nivell' } }
```

Entrada de rànquing en memòria (sortida de `Ranking.entries`):

```js
{ id: 42, name: 'Joan', score: 1530, date: 1795000000000, level: 7 }
```

## Pla d'implementació

1. [x] Crear `supabase/schema.sql`, `shared/supabase-config.example.js`, `.gitignore` (amb `shared/supabase-config.js`) i `shared/db.js`. Verificar: aplicat l'esquema al projecte Supabase, des de la consola del navegador `Db.client.rpc( 'register_player', { p_name: 'Prova' } )` retorna `'Prova'` i un `insert` directe a `players` amb la clau publishable és rebutjat.
2. [x] Reescriure `shared/ranking.js` i `shared/players.js` amb l'API asíncrona; actualitzar `shared/games.js`. Adaptar `scores/index.html` (scripts, «Carregant…», error amb reintent, descart de respostes antigues). Verificar: la pàgina de puntuacions mostra les dades de Supabase (buides o inserides a mà amb `add_score`) i l'error si es posa una URL incorrecta a la configuració.
3. [x] `shared/player-select.js`: `register` asíncron amb «Connectant…» i error. Arkanoid: scripts a l'`index.html`, `Ranking.create( { gameId } )`, `Players.create()`, estats `'loading'`/`'loadError'` amb reintent, desat asíncron amb `saveStatus`, tecla R i `currentRun`. Verificar: una partida completa de l'Arkanoid desa la puntuació a Supabase i apareix ressaltada a la taula final.
4. [x] Starship: els mateixos canvis que el pas 3. Verificar: un jugador creat a l'Arkanoid apareix a la selecció de Starship (també en un altre navegador) i la puntuació de Starship es desa.
5. [x] Actualitzar `CLAUDE.md` i `README.md`.

## Criteris d'acceptació

- [x] `supabase/schema.sql` s'executa dues vegades seguides al SQL Editor sense errors.
- [x] Amb la clau publishable, `insert`/`update`/`delete` directes sobre `players` i `scores` fallen; `select` i les dues funcions funcionen.
- [x] `register_player( 'joan' )` amb «Joan» ja registrat retorna `'Joan'` i no crea cap fila nova.
- [x] `add_score` amb un `game_id` desconegut, una puntuació negativa o un jugador inexistent falla.
- [x] `shared/supabase-config.js` no apareix a `git status` i `shared/supabase-config.example.js` sí que és versionat.
- [x] En obrir un joc es veu «Connectant…» i després la selecció de jugador amb els jugadors de Supabase ordenats per última partida.
- [x] Sense xarxa (o amb una URL incorrecta) un joc mostra «No s'ha pogut connectar amb el servidor. Enter per reintentar» i, en restablir la connexió, Enter hi entra sense recarregar.
- [x] Sense `shared/supabase-config.js` el joc mostra un missatge que indica que falta la configuració, i no una pantalla negra.
- [x] Un jugador nou creat en un navegador apareix a la selecció d'un altre navegador (o d'una finestra privada).
- [x] En acabar una partida (guanyada o perduda) es desa una fila a `scores` i, si entra al Top 10, la taula final la ressalta.
- [x] El rànquing mostra una sola fila per jugador (la seva millor puntuació), com abans.
- [x] Si falla el desat, la pantalla final mostra «No s'ha pogut desar la puntuació (R per reintentar)» i R la desa en restablir la connexió.
- [x] Començar una partida nova mentre es desa l'anterior no altera la taula ni els missatges de la partida nova.
- [x] La pàgina de puntuacions mostra les dades de Supabase de cada joc, amb «Carregant…» i error amb reintent.
- [x] No queda cap referència a `localStorage` a `shared/ranking.js` ni a `shared/players.js`, i les claus antigues de `localStorage` no s'esborren.
- [x] Tot funciona obrint els fitxers amb `file://` (amb connexió a Internet).

## Decisions preses i descartades

- **Sí: dues specs (17 dades a Supabase, 18 contrasenyes).** Decisió de l'usuari; cada spec deixa el sistema funcional. **No:** tot en una.
- **Sí: Supabase Auth per a les contrasenyes (a SPEC 18).** Decisió de l'usuari; Supabase fa el hash i gestiona la sessió. **No:** taula pròpia amb bcrypt ni contrasenyes en text pla. Afecta aquesta spec: `players` es pensa per poder afegir-hi després una columna `user_id` cap a `auth.users`.
- **Sí: sense connexió no es juga (missatge + reintent).** Decisió de l'usuari. **No:** fallback a `localStorage` ni jugar com a convidat.
- **Sí: ignorar les dades de `localStorage`.** Decisió de l'usuari; els jugadors locals no tenen contrasenya. Les claus no s'esborren.
- **Sí: `shared/supabase-config.js` ignorat + `.example.js` versionat.** Decisió de l'usuari. La clau publishable és pública per disseny; la seguretat la donen RLS i les funcions.
- **Sí: `supabase-js` per CDN amb versió fixada.** Decisió de l'usuari; funciona amb `file://` i SPEC 18 en farà servir l'Auth. **No:** `fetch` directe a PostgREST.
- **Sí: `supabase/schema.sql` idempotent aplicat a mà.** Decisió de l'usuari. **No:** Supabase CLI.
- **Sí: es desen totes les partides; el Top 10 és una consulta.** Decisió de l'usuari. **No:** guardar només el Top 10.
- **Sí: el Top 10 mostra la millor puntuació de cada jugador (vista `ranking_best`).** Decisió de la spec: es manté el comportament actual de `Ranking.add` (una fila per jugador), ara que es desen totes les partides.
- **Sí: mateixos mòduls amb API asíncrona.** Decisió de l'usuari. **No:** mòduls nous en paral·lel. `entries`, `names` i `drawTable` continuen síncrons perquè el bucle de dibuix no espera promeses.
- **Sí: escriptura només per funcions `security definer`.** Decisió de la spec sobre les polítiques RLS acceptades per l'usuari (anon llegeix, crea jugadors, actualitza `last_played`, insereix puntuacions, mai esborra): les funcions donen exactament aquests permisos, de forma atòmica (`on conflict`) i sense obrir `update` genèric de columnes.
- **Sí: error de desat amb R per reintentar.** Decisió de l'usuari. **No:** reintents automàtics.
- **Sí: «Connectant…» i reintent amb Enter en entrar a un joc.** Decisió de l'usuari.

## Riscos identificats

| Risc | Mitigació |
| --- | --- |
| Qualsevol amb la clau publishable (visible al navegador) pot inserir puntuacions o jugadors falsos | `CHECK`s i escriptura només per funcions; risc acceptat fins a SPEC 18. |
| Pla gratuït de Supabase: el projecte es pausa després d'un temps d'inactivitat | Es veu com a error de connexió (missatge + reintent); documentar-ho a `README.md`. |
| El CDN no carrega (offline, bloquejador) i el global `supabase` no existeix | `Db.configError` amb missatge específic en lloc d'una excepció no controlada. |
| Peticions des de `file://` (origen `null`) | Supabase accepta CORS de qualsevol origen; verificar-ho als criteris d'acceptació. |
| Resposta d'un desat o d'una pestanya anterior que arriba tard | `currentRun` als jocs i descart per pestanya a `scores/index.html`. |
| `lower()` de Postgres i `toLocaleLowerCase( 'ca' )` del navegador poden diferir en casos estranys | Des d'ara la comparació la fa només el servidor (`register_player`, `add_score`). |
| Afegir un joc nou i oblidar el `CHECK` de `scores.game_id` | Documentar-ho a `CLAUDE.md` (com afegir un joc). |

## Decisions preses durant la implementació

- Pas 1: es revoca `execute` de `register_player` i `add_score` a `public` i només es concedeix a `anon`, perquè per defecte Postgres deixa executar les funcions a tothom. SPEC 18 haurà de concedir-lo també a `authenticated`.
- Es fa servir la clau **publishable** (`sb_publishable_…`) en lloc de l'`anon` legacy, perquè Supabase retira les claus legacy a principis del 2027. Al servidor actua amb el rol `anon`, de manera que l'esquema no canvia. Per això el camp de configuració es diu `publishableKey` i `supabase-js` puja a la 2.118.0 (la 2.45.4 és anterior a les claus noves).
- Pas 2: el reintent de la pàgina de puntuacions és un botó «Reintentar» que rep el focus, de manera que Enter el prem sense afegir cap tecla nova al `keydown`. Entre el pas 2 i els passos 3-4 els jocs no funcionen: encara fan servir l'API síncrona i no carreguen `db.js`.
