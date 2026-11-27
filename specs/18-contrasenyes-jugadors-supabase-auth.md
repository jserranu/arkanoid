# 18 - Contrasenyes dels jugadors amb Supabase Auth

**Estat:** tancat
**Depèn de:** SPEC 15, SPEC 17
**Data:** 2026-11-27

**Objectiu:** Protegir cada jugador amb una contrasenya gestionada per Supabase Auth, de manera que només el jugador autenticat pugui jugar amb el seu nom i desar-ne les puntuacions, i desar un email real de contacte per a la futura recuperació de contrasenya.

## Abast

**Dins de l'abast:**

- **Comptes amb email sintètic.** Cada jugador amb compte és un usuari de Supabase Auth amb un email intern derivat del nom: `p-<hex>@<authEmailDomain>`, on `<hex>` és la codificació hexadecimal UTF-8 de `name.toLowerCase()` (10 caràcters → com a màxim 60 xifres; la part local de l'email queda per sota de 64). El jugador mai no veu ni escriu aquest email: per iniciar sessió tria el nom i escriu la contrasenya.
- **Email real privat.** En crear un jugador (o en reclamar-ne un d'existent) es demana un email real, que es desa a la taula `player_contacts`, que ni `anon` ni `authenticated` poden llegir. En aquesta spec no s'envia cap correu ni es confirma l'email (només es valida el format).
- **Contrasenya:** mínim 6 caràcters (el mínim per defecte de Supabase), màxim 72 (el límit de bcrypt), qualsevol caràcter imprimible. En crear-la es demana dues vegades. Es demana **cada vegada** que es tria un jugador; la sessió de Supabase només viu en memòria (`persistSession: false`, ja és així des de SPEC 17) i es tanca (`signOut`) en tornar a la selecció de jugador.
- **Esquema (`supabase/schema.sql`, continua sent idempotent):**
  - `players.user_id uuid unique references auth.users ( id )`, opcional: `null` = jugador creat a SPEC 17 encara sense reclamar.
  - Taula nova `player_contacts` (vegeu el model de dades), amb RLS i cap política.
  - Funció nova `link_player( p_name, p_email )` (només `authenticated`): crea el jugador de l'usuari autenticat, o el reclama si existeix sense `user_id`, i desa l'email.
  - Funció nova `touch_player()` (només `authenticated`): actualitza `last_played` del jugador de l'usuari autenticat i en retorna la grafia registrada.
  - `add_score( p_game_id, p_score, p_extra )` (només `authenticated`): ja no rep el nom, fa servir el jugador d'`auth.uid()`.
  - S'eliminen `register_player( text )` i `add_score( text, text, integer, integer )`.
  - Polítiques de lectura de `players` i `scores` també per a `authenticated` (amb sessió, les consultes es fan amb aquest rol). `anon` es queda només amb lectura.
- **Configuració:** `window.SUPABASE_CONFIG` afegeix `authEmailDomain` (per defecte a la plantilla: `'jugadors.invalid'`). També s'actualitza `shared/supabase-config.example.js`.
- **Mòdul nou `shared/auth.js`** (script clàssic, IIFE, global `window.Auth`, depèn de `Db`):
  - `signIn( name, password )` → `Promise<string>`: inicia sessió i crida `touch_player()`. Retorna la grafia registrada.
  - `createAccount( name, email, password )` → `Promise<string>`: `signUp` i després `link_player`. Si `signUp` diu que l'usuari ja existeix (un intent anterior que es va quedar a mitges), prova `signIn` amb la mateixa contrasenya i continua amb `link_player`.
  - `signOut()` → `Promise<void>` (no falla mai cap a fora).
  - Errors normalitzats amb `error.code`: `'wrongPassword'`, `'nameTaken'`, `'network'`.
- **`shared/players.js`:** `load()` llegeix també `user_id`. Nou mètode `hasAccount( name )` (comparació sense distingir majúscules). S'elimina `register()`. Nou mètode `touch( name )` que mou el nom a dalt de la llista en memòria.
- **`shared/player-select.js`:**
  - **Opció fixa «Convidat»** a la llista, just abans de «Nou jugador». Juga com a `ANÒNIM` sense contrasenya i sense registrar-se a `players`. A l'entrada del nom, un nom buit també juga com a convidat (abans era `defaultName` registrat).
  - **Jugador amb compte** → pantalla nova `'password'` («Contrasenya de <nom>», caràcters emmascarats amb `•`). Enter fa `Auth.signIn`. Si falla, «Contrasenya incorrecta» o «No s'ha pogut connectar amb el servidor» i es pot tornar a provar. Escape torna a la llista.
  - **Jugador sense compte** (de SPEC 17) i **nou jugador** → pantalles noves `'email'` («El teu email (per recuperar la contrasenya)»), `'newPassword'` i `'repeatPassword'`. Enter a l'última pantalla fa `Auth.createAccount`. En un jugador existent sense compte, el títol diu «<nom> encara no té contrasenya: crea-la».
  - **Validacions al client:** email amb format `x@y.z`, sense espais, màxim 254 caràcters. Contrasenya de 6 a 72 caràcters. Les dues contrasenyes han de coincidir. Un nom nou que ja existeix a la llista amb compte → «Aquest nom ja té propietari», i es torna a l'entrada del nom.
  - Escape des de `'email'`, `'newPassword'` o `'repeatPassword'` torna a la pantalla d'origen (llista o entrada del nom), descartant el que s'ha escrit.
  - Mentre s'espera el servidor: «Connectant…» i s'ignora l'entrada, com a SPEC 17.
  - `onPlayerChosen( name, { guest } )`: `guest` és `true` per al convidat.
  - `start()` crida `Auth.signOut()` per tancar la sessió de la partida anterior.
- **Jocs (`games/arkanoid/`, `games/starship/`):**
  - `index.html` carrega `../../shared/auth.js` (després de `db.js`).
  - `startWithPlayer( name, { guest } )` desa `playerIsGuest`.
  - En acabar la partida d'un convidat no es crida `ranking.add`. La pantalla final mostra «Partida de convidat: la puntuació no es desa» en lloc dels missatges de desat.
- **`shared/ranking.js`:** `add( { score, extra } )` ja no rep el nom i crida `add_score( p_game_id, p_score, p_extra )` (el jugador el posa el servidor a partir de la sessió).
- **Tornar a la selecció de jocs des de la selecció de jugador** (afegit durant la implementació, a petició de l'usuari):
  - `PlayerSelect.create` rep un paràmetre nou `onExit`. Escape a la llista de jugadors (o a l'entrada del nom quan no hi ha cap jugador i no hi ha llista) crida `onExit()`. A les pantalles de nom, contrasenya i email, Escape continua tornant a la llista.
  - Els jocs passen `onExit: returnToGameSelector`, i el botó «Jocs» (`GAMES_BUTTON`, el mateix de la pausa i de les pantalles finals) també es mostra i es pot clicar mentre `gameState === 'choosePlayer'`. Mentre s'espera el servidor («Connectant…») no respon.
- Actualitzar `CLAUDE.md` i `README.md`. Al README s'afegeix la configuració d'Auth al panell (proveïdor Email actiu, «Confirm email» desactivat, altes permeses) i com restableix l'administrador una contrasenya (Authentication → Users).

**Fora de l'abast (specs futures):**

- Recuperació de contrasenya per email (codi, SMTP propi) — **SPEC 19**. Mentrestant, l'administrador la restableix des del panell.
- Confirmar l'email, canviar la contrasenya o l'email des del joc, i tancar la sessió explícitament (es tanca sola en tornar a la selecció).
- Recordar la sessió entre partides o recàrregues.
- Comptador propi d'intents fallits o bloqueig: es confia en els límits d'Auth de Supabase.
- Esborrar jugadors o comptes.
- Evitar que un jugador autenticat faci trampes amb la seva pròpia puntuació (la puntuació la calcula el client).
- Canvis a `scores/index.html` (continua llegint `ranking_best` com a `anon`).

## Model de dades

Canvis a `supabase/schema.sql`:

```sql
alter table players add column if not exists user_id uuid unique references auth.users ( id );

-- email real de contacte (recuperació de contrasenya, SPEC 19); ningú el llegeix des del client
create table if not exists player_contacts (
  player_id  bigint primary key references players ( id ),
  email      text        not null check ( char_length( email ) between 3 and 254 ),
  updated_at timestamptz not null default now()
);
alter table player_contacts enable row level security;   -- sense cap política
revoke all on player_contacts from anon, authenticated;
```

Funcions (`security definer`, `set search_path = public`, `execute` revocat a `public` i concedit **només a `authenticated`**):

| Funció | Retorna | Comportament |
| --- | --- | --- |
| `link_player( p_name text, p_email text )` | `text` (grafia registrada) | Si l'usuari ja té jugador, error. Si no existeix cap jugador amb `lower( name )` → l'insereix amb `user_id = auth.uid()`. Si existeix amb `user_id is null` → hi posa `auth.uid()` (reclamació). Si existeix amb un altre `user_id` → `raise exception 'name_taken'`. Fa upsert de `player_contacts` (email en minúscules) i actualitza `last_played`. |
| `touch_player()` | `text` | `update players set last_played = now() where user_id = auth.uid() returning name`. Error si no n'hi ha cap. |
| `add_score( p_game_id text, p_score integer, p_extra integer )` | `bigint` | Insereix a `scores` amb el `player_id` d'`auth.uid()`. Error si l'usuari no té jugador. |

Es fan `drop function if exists register_player( text )` i `drop function if exists add_score( text, text, integer, integer )`.

Polítiques: `players_select` i `scores_select` `for select to anon, authenticated using ( true )`, que substitueixen les `*_select_anon` de SPEC 17. `grant select` sobre `players`, `scores` i `ranking_best` a `anon` i `authenticated`. Cap `insert`/`update`/`delete` directe per a cap dels dos rols.

Configuració del client:

```js
window.SUPABASE_CONFIG = { url: '…', publishableKey: 'sb_publishable_…', authEmailDomain: 'jugadors.invalid' };
```

Llista de jugadors en memòria (`shared/players.js`): `[{ name: 'Joan', hasAccount: true }, …]`, ordenada per `last_played desc`. `names` continua retornant només els noms.

## Pla d'implementació

1. [x] `supabase/schema.sql` (columna, taula, funcions, polítiques, `drop` de les funcions antigues); `authEmailDomain` a la plantilla; `shared/auth.js`. Verificar amb una pàgina de proves al scratchpad:
   - `createAccount` d'un nom nou crea l'usuari a Authentication i la fila a `players` amb `user_id`;
   - `signIn` amb la contrasenya bona retorna el nom, i amb una de dolenta dona `wrongPassword`;
   - `add_score` amb sessió desa la fila, i sense sessió falla;
   - `player_contacts` no es pot llegir amb cap dels dos rols.
2. [x] `shared/players.js` (`hasAccount`, `touch`, sense `register`) i `shared/player-select.js`: opció «Convidat», nom buit = convidat, pantalla `'password'` per a jugadors amb compte, `signOut` a `start()` i nova signatura d'`onPlayerChosen`. Els jugadors sense compte i els nous encara no es poden crear (es mostra «Pendent»). Entre aquest pas i el 4, els jocs carreguen `auth.js` però no tracten el convidat (desar la partida d'un convidat falla amb el missatge d'error de desat).
3. [x] `shared/player-select.js`: pantalles `'email'`, `'newPassword'` i `'repeatPassword'` amb les validacions, `Auth.createAccount` per a jugadors nous i per reclamar-ne d'existents, i error «Aquest nom ja té propietari».
4. [x] `shared/ranking.js` (`add` sense nom). Arkanoid i Starship: carregar `auth.js`, `startWithPlayer( name, { guest } )`, no desar la partida del convidat i mostrar-ho a la pantalla final.
5. [x] Tornar a la selecció de jocs: `onExit` a `shared/player-select.js`, botó «Jocs» a la selecció de jugador de l'Arkanoid i de Starship. Verificar: Escape a la llista i clic a «Jocs» porten a `index.html` des dels dos jocs.
6. [x] Actualitzar `CLAUDE.md` i `README.md`.

## Criteris d'acceptació

- [x] `supabase/schema.sql` s'executa dues vegades seguides sense errors damunt d'una base de dades de SPEC 17 amb dades.
- [x] Sense sessió, `add_score` i `link_player` fallen; `register_player` ja no existeix.
- [x] `player_contacts` no es pot llegir ni amb la clau publishable ni amb un usuari autenticat.
- [x] Crear el jugador «Marta» amb email i contrasenya crea un usuari a Authentication (email `p-…@jugadors.invalid`), una fila a `players` amb `user_id` i una a `player_contacts` amb l'email real.
- [x] Triar «Marta» demana la contrasenya. Amb la bona, es juga i la puntuació es desa. Amb una de dolenta surt «Contrasenya incorrecta» i es pot reintentar.
- [x] Un jugador de SPEC 17 sense compte, en triar-lo, demana email i contrasenya (dues vegades). Després té `user_id` i conserva les puntuacions anteriors.
- [x] Crear un jugador nou amb el nom d'un jugador amb compte (encara que sigui en majúscules diferents) mostra «Aquest nom ja té propietari».
- [x] Contrasenyes de menys de 6 caràcters, contrasenyes que no coincideixen i emails sense format vàlid es rebutgen amb un missatge, sense cridar el servidor.
- [x] La contrasenya es mostra emmascarada amb `•`.
- [x] Escape a les pantalles de contrasenya i email torna a la pantalla d'origen.
- [x] «Convidat» i el nom buit juguen com a `ANÒNIM` sense demanar res. No es crea cap fila a `players` ni a `scores`, i la pantalla final diu «Partida de convidat: la puntuació no es desa».
- [x] En acabar una partida i tornar a jugar, es torna a demanar la contrasenya (la sessió anterior s'ha tancat).
- [x] En recarregar la pàgina no queda cap sessió (cal tornar a escriure la contrasenya).
- [x] La pàgina de puntuacions continua funcionant sense sessió.
- [x] A la selecció de jugador de tots dos jocs, Escape a la llista i el botó «Jocs» tornen al menú de jocs; a les pantalles de nom, contrasenya i email, Escape torna a la llista.
- [x] Sense xarxa, iniciar sessió o crear un jugador mostra «No s'ha pogut connectar amb el servidor» i es pot reintentar.

## Decisions preses i descartades

- **Sí: reclamar els jugadors de SPEC 17 al primer ús.** Decisió de l'usuari; es conserven les puntuacions. **No:** esborrar-ho tot ni bloquejar-los. Risc acceptat: el primer que el tria se'l queda.
- **Sí: contrasenya cada vegada que es tria un jugador, sense sessió persistent.** Decisió de l'usuari (ordinador compartit). **No:** recordar la sessió.
- **Sí: `ANÒNIM` com a convidat sense contrasenya que no desa puntuacions, i opció fixa «Convidat» a la llista.** Decisió de l'usuari.
- **Sí: mínim 6 caràcters, demanada dues vegades en crear-la.** Decisió de l'usuari (mínim per defecte de Supabase).
- **Sí: email real en crear el jugador, per a la recuperació.** Decisió de l'usuari. **No:** que la recuperació la faci l'administrador com a solució definitiva.
- **Sí: email sintètic a Auth i email real a una taula privada.** Decisió de l'usuari. El jugador només escriu la contrasenya i no cal codi de servidor. **No:** email real com a email d'Auth amb una Edge Function per traduir nom → email (límits d'Auth compartits per una sola IP). **No:** escriure email i contrasenya a cada login.
- **Sí: recuperació en una spec a part (SPEC 19).** Decisió de l'usuari. Requereix SMTP propi: l'SMTP per defecte de Supabase només envia a membres de l'equip del projecte.
- **Sí: sense confirmar l'email.** Decisió de l'usuari; cal desactivar «Confirm email» al panell.
- **Sí: només el jugador autenticat desa puntuacions (`add_score` amb `auth.uid()`).** Decisió de l'usuari. Tanca el risc de puntuacions falses de SPEC 17 per a noms aliens.
- **Sí: contrasenya incorrecta → missatge i reintent, sense bloqueig propi.** Decisió de l'usuari; els límits d'Auth de Supabase fan de fre.
- **Sí: botó «Jocs» i Escape per tornar al menú des de la selecció de jugador.** Decisió de l'usuari (ampliació durant la implementació). La URL del menú no és a `shared/` (el component no pot contenir res específic dels jocs): per això el callback `onExit`.
- **Sí: una sola funció `link_player` per crear i reclamar.** Decisió de la spec: és el mateix cas (vincular un nom a l'usuari autenticat), resolt de forma atòmica al servidor.
- **Sí: email sintètic en hexadecimal del nom en minúscules.** Decisió de la spec: els noms poden tenir accents i espais, que no són vàlids a la part local d'un email. El domini és configurable (`authEmailDomain`) per si Supabase rebutja el de per defecte.

## Riscos identificats

| Risc | Mitigació |
| --- | --- |
| Supabase rebutja el domini `jugadors.invalid` com a email no vàlid | És configurable (`authEmailDomain`); es comprova al pas 1 i, si cal, es canvia per un domini propi. |
| `signUp` va bé però `link_player` falla (xarxa): queda un usuari d'Auth sense jugador | `createAccount` en tornar-ho a provar detecta «usuari ja existent», fa `signIn` i torna a cridar `link_player`. |
| El primer que tria un jugador de SPEC 17 se'l queda | Risc acceptat per l'usuari; l'administrador pot desvincular-lo des del panell (`user_id = null` i esborrar l'usuari). |
| «Confirm email» actiu al panell: `signUp` no retorna sessió i `link_player` falla | Documentar-ho al README; `createAccount` dona un error específic si `signUp` no retorna sessió. |
| La sessió caduca durant una partida llarga (1 h per defecte) | `supabase-js` renova el token en memòria (`autoRefreshToken`); si el desat falla, R per reintentar (SPEC 17). |
| Diferències entre `toLowerCase()` del client (email sintètic) i `lower()` de Postgres (nom únic) | L'email sintètic sempre el calcula el client amb la mateixa funció; la unicitat del nom la garanteix el servidor. |
| Un jugador `ANÒNIM` creat a SPEC 17 conviu amb el convidat `ANÒNIM` | Es tracta com qualsevol jugador sense compte; al rànquing poden aparèixer files seves antigues. |

## Decisions preses durant la implementació

- Pas 1: `players.user_id` amb `on delete set null`: si l'administrador esborra l'usuari d'Auth, el jugador torna a quedar sense reclamar en lloc de bloquejar l'esborrat.
- Pas 1: `link_player` és idempotent per al mateix usuari (si el nom ja és seu, només actualitza l'email). Així `createAccount` pot tornar a provar una creació que es va quedar a mitges. Si l'usuari ja té un altre jugador, error `already_linked`.
- Pas 1: a més dels codis de la spec, `Auth` retorna `'emailConfirmationRequired'` (si «Confirm email» està actiu) i `'server'` per a qualsevol altre error del servidor.
- Pas 1: es revoca `execute` de les funcions a `public` **i a `anon`**, perquè Supabase el concedeix per defecte a `anon` i `authenticated`.
- Afegit a l'abast i al pas 4 (aprovat per l'usuari durant el pas 1): `Ranking.add` sense nom, perquè la spec no recollia que el nou `add_score` ja no el rep. Des que s'aplica l'esquema del pas 1 fins al pas 4, els jocs no poden registrar jugadors ni desar puntuacions.
- Pas 2: el `<script>` d'`auth.js` als `index.html` dels jocs s'afegeix ja en aquest pas (no al 4), perquè `PlayerSelect.start()` crida `Auth.signOut()`.
- Pas 2: `Players` exposa també `registeredName( name )` (grafia registrada o `null`), que farà servir el pas 3 per detectar noms existents.
- Pas 3: si les dues contrasenyes no coincideixen, es tornen a demanar totes dues (es torna a `'newPassword'`). Si el servidor respon `nameTaken`, es torna a la pantalla d'origen amb el missatge; amb qualsevol altre error, es queda a `'repeatPassword'` i Enter ho torna a provar.
- Pas 3: escriure a l'entrada del nom un nom existent sense compte el reclama amb la grafia registrada (com triar-lo de la llista).
- Pas 3: a les pantalles de text el títol del joc puja 20 px per deixar lloc a la línia d'introducció de la creació del compte («Nou jugador: …» o «… encara no té contrasenya: crea-la»).
- Pas 4: la partida del convidat es representa amb un valor nou de `saveStatus`, `'guest'`, i els missatges de la pantalla final passen a una taula (`SAVE_STATUS_MESSAGES`/`SAVE_STATUS_COLORS`) a cada joc. R continua actuant només amb `'error'`.
- Pas 5: `PlayerSelect` exposa `isPending()` perquè el joc amagui i desactivi el botó «Jocs» mentre s'espera el servidor. Les ajudes de la llista i de l'entrada del nom sense jugadors diuen «Esc per tornar als jocs».
