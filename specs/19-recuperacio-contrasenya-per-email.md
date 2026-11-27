# 19 - Recuperació de contrasenya per email

**Estat:** tancat
**Depèn de:** SPEC 17, SPEC 18
**Data:** 2026-11-27

**Objectiu:** Permetre que un jugador que ha oblidat la contrasenya en defineixi una de nova des de la pantalla de contrasenya del joc, amb un codi de 6 xifres enviat per email (SMTP de Gmail) a l'email privat desat a `player_contacts`.

## Abast

**Dins de l'abast:**

- **Dues Edge Functions de Supabase** (Deno, TypeScript), versionades a `supabase/functions/<nom>/index.ts` i enganxades a l'editor d'Edge Functions del panell (sense CLI). Amb **«Verify JWT» desactivat**: la clau publishable no és un JWT. CORS obert (`Access-Control-Allow-Origin: *`, perquè des de `file://` l'origen és `null`) i resposta a `OPTIONS`. Fan servir el client d'administració (`SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`, disponibles per defecte a les funcions).
  - **`request-password-reset`** — cos `{ name }`. Busca el jugador amb compte i el seu email de contacte. Aplica el límit d'**1 petició per minut i 5 per hora** per jugador. Genera un codi de 6 xifres (`crypto.getRandomValues`), en desa el hash i l'envia per email. Respon **sempre** `{ ok: true }` si el nom no existeix, no té compte o no té email (missatge genèric). Si se supera el límit, respon `429` `{ error: 'too_many_requests' }`.
  - **`reset-password`** — cos `{ name, code, password }`. Valida la contrasenya (6-72 caràcters) i el codi: ha d'existir, no estar caducat (15 min) i no haver superat els 5 intents. Cada codi incorrecte suma un intent. Si és correcte, canvia la contrasenya amb `auth.admin.updateUserById( user_id, { password } )`, esborra el codi i respon `{ ok: true }`. Errors: `400` `{ error: 'invalid_code' }` (incorrecte, caducat, esgotat o inexistent, sense distingir-los) o `{ error: 'invalid_password' }`.
- **Enviament per SMTP** amb `npm:nodemailer` pel **port 465 (TLS directe)**: les Edge Functions no poden sortir pels ports 25 ni 587. Configuració per secrets de la funció: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`. Exemple documentat: Gmail (`smtp.gmail.com`, 465, contrasenya d'aplicació).
  - Assumpte: «Codi per recuperar la contrasenya».
  - Cos (text pla, en català): «Hola <nom>, el teu codi per canviar la contrasenya és 123456. Caduca en 15 minuts. Si no l'has demanat, ignora aquest correu.»
- **Esquema (`supabase/schema.sql`, idempotent):** taules `password_resets` (codi vigent) i `password_reset_requests` (registre de peticions per al límit), amb RLS i cap política, i `revoke all` a `anon` i `authenticated`. Només hi accedeixen les funcions, amb la clau de servei.
- **`shared/auth.js`:** dos mètodes nous:
  - `requestPasswordReset( name )` → `Promise<void>`;
  - `resetPassword( name, code, password )` → `Promise<string>`: canvia la contrasenya i després fa `signIn( name, password )`. Retorna la grafia registrada.

  Fan servir `Db.client.functions.invoke`. Errors nous: `'invalidCode'` i `'tooManyRequests'`, a més de `'network'` i `'server'`.
- **`shared/player-select.js`:**
  - La pantalla `'password'` afegeix l'ajuda «F2: he oblidat la contrasenya». F2 crida `requestPasswordReset` («Connectant…») i passa a la pantalla nova `'resetCode'`.
  - **`'resetCode'`**: «Si <nom> té email, s'hi ha enviat un codi», i entrada de 6 xifres (només dígits). Ajudes «F2: envia un altre codi» i «Esc per tornar». Enter amb 6 xifres passa a `'resetPassword'`.
  - **`'resetPassword'`** i **`'resetRepeat'`**: nova contrasenya, dues vegades, emmascarada, amb les mateixes validacions que a SPEC 18. En confirmar crida `resetPassword`. Si va bé, s'entra a jugar amb aquest jugador (`onPlayerChosen( name, { guest: false } )`).
  - Errors:
    - `invalidCode` → torna a `'resetCode'` amb «Codi incorrecte o caducat»;
    - `tooManyRequests` → «Massa peticions: espera una mica i torna-ho a provar»;
    - `network` i `server` → missatge i reintent amb Enter.
  - Escape des de `'resetCode'`, `'resetPassword'` o `'resetRepeat'` torna a la pantalla de contrasenya del mateix jugador.
- Actualitzar `CLAUDE.md` i `README.md`: crear les funcions al panell, desactivar «Verify JWT», configurar els secrets SMTP i la contrasenya d'aplicació de Gmail. També es treu la instrucció SQL de restablir contrasenyes a mà, que passa a ser només el pla B.

**Fora de l'abast (specs futures):**

- Canviar la contrasenya o l'email des del joc amb la sessió iniciada.
- Recuperació per a jugadors sense compte (no en necessiten: el primer que els tria defineix la contrasenya, SPEC 18).
- Confirmar o verificar l'email.
- Emails en HTML, plantilles o altres idiomes.
- Proveïdors d'email per API (Brevo, Resend) i la Supabase CLI.
- Tancar les sessions obertes en altres navegadors en canviar la contrasenya (no hi ha sessions persistents, SPEC 18).

## Model de dades

Afegits a `supabase/schema.sql`:

```sql
-- codi de recuperació vigent de cada jugador (un codi nou substitueix l'anterior)
create table if not exists password_resets (
  player_id  bigint primary key references players ( id ) on delete cascade,
  code_hash  text        not null,          -- SHA-256 hex de '<player_id>:<codi>'
  expires_at timestamptz not null,          -- now() + 15 minuts
  attempts   integer     not null default 0 -- codis incorrectes; amb 5 el codi deixa de valer
);

-- peticions de codi, per limitar-ne el nombre (1/minut i 5/hora per jugador)
create table if not exists password_reset_requests (
  id           bigint generated always as identity primary key,
  player_id    bigint      not null references players ( id ) on delete cascade,
  requested_at timestamptz not null default now()
);
create index if not exists password_reset_requests_player on password_reset_requests ( player_id, requested_at desc );

alter table password_resets         enable row level security;   -- sense cap política
alter table password_reset_requests enable row level security;   -- sense cap política
revoke all on password_resets, password_reset_requests from anon, authenticated;
```

Contracte de les funcions (`POST`, JSON):

| Funció | Cos | Respostes |
| --- | --- | --- |
| `request-password-reset` | `{ name }` | `200 { ok: true }` · `429 { error: 'too_many_requests' }` · `500 { error: 'server' }` |
| `reset-password` | `{ name, code, password }` | `200 { ok: true }` · `400 { error: 'invalid_code' \| 'invalid_password' }` · `500 { error: 'server' }` |

Secrets de les funcions: `SMTP_HOST`, `SMTP_PORT` (465), `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`.

## Pla d'implementació

1. [x] Taules a `supabase/schema.sql` i funció `supabase/functions/request-password-reset/index.ts` (límit, codi, hash i email). Verificar, amb els secrets SMTP configurats i una pàgina de proves al scratchpad (`Db.client.functions.invoke`):
   - un jugador amb compte rep l'email amb el codi i hi ha una fila a `password_resets`;
   - un nom inexistent també respon `{ ok: true }` i no envia res;
   - la segona petició dins del mateix minut respon 429.
2. [x] Funció `supabase/functions/reset-password/index.ts`. Verificar amb la pàgina de proves:
   - un codi incorrecte respon `invalid_code` i suma un intent;
   - el codi bo canvia la contrasenya (`Auth.signIn` amb la nova funciona i amb l'antiga no) i esborra la fila;
   - un codi caducat (posant `expires_at` en el passat per SQL) o amb 5 intents respon `invalid_code`.
3. [x] `shared/auth.js` (`requestPasswordReset`, `resetPassword`) i `shared/player-select.js` (F2 i les pantalles `'resetCode'`, `'resetPassword'` i `'resetRepeat'`). Verificar el flux complet a l'Arkanoid i a Starship.
4. [x] Actualitzar `CLAUDE.md` i `README.md`.

## Criteris d'acceptació

- [x] `supabase/schema.sql` s'executa dues vegades seguides sense errors, i ni `anon` ni `authenticated` poden llegir `password_resets` ni `password_reset_requests`.
- [x] Les dues funcions responen des de `file://` (CORS) amb la clau publishable i «Verify JWT» desactivat.
- [x] A la pantalla de contrasenya, F2 envia un email al compte de Gmail de prova amb un codi de 6 xifres, i el joc mostra «Si <nom> té email, s'hi ha enviat un codi».
- [x] La taula només conté el hash del codi, no el codi.
- [x] Amb el codi correcte i una contrasenya nova vàlida, s'entra a jugar. Després, la contrasenya antiga ja no funciona i la nova sí.
- [x] Un codi incorrecte mostra «Codi incorrecte o caducat». Després de 5 intents incorrectes, ni el codi bo funciona.
- [x] Un codi de més de 15 minuts no funciona.
- [x] Demanar un segon codi abans d'un minut mostra «Massa peticions…». Un codi nou invalida l'anterior.
- [x] Demanar un codi per a un nom inexistent dona la mateixa resposta que per a un d'existent i no envia res.
- [x] La nova contrasenya passa les mateixes validacions que a SPEC 18 (mínim 6 caràcters, repetida, emmascarada).
- [x] Escape des de les pantalles de recuperació torna a la pantalla de contrasenya del jugador.
- [x] Sense xarxa, demanar o validar el codi mostra «No s'ha pogut connectar amb el servidor» i es pot reintentar.
- [x] El flux funciona igual a l'Arkanoid i a Starship.

## Decisions preses i descartades

- **Sí: Edge Functions amb l'API d'administració d'Auth.** Decisió de l'usuari; és la via suportada per canviar contrasenyes. **No:** funcions SQL amb `pg_net` escrivint `auth.users` directament.
- **Sí: SMTP propi (Gmail amb contrasenya d'aplicació) pel port 465.** Decisió de l'usuari. Les Edge Functions bloquegen els ports 25 i 587. **No:** Brevo ni Resend.
- **Sí: codi de 6 xifres, 15 minuts, 5 intents.** Decisió de l'usuari. **No:** enllaç (no funciona amb `file://`) ni codi alfanumèric.
- **Sí: s'inicia des de la pantalla de contrasenya (F2).** Decisió de l'usuari. **No:** opció a la llista.
- **Sí: missatge genèric després de demanar el codi.** Decisió de l'usuari: no es revela si el jugador té email ni quin és. **No:** email emmascarat.
- **Sí: límit d'1 petició per minut i 5 per hora per jugador; un codi nou invalida l'anterior.** Decisió de l'usuari.
- **Sí: codi al repo i enganxat al panell.** Decisió de l'usuari, coherent amb `schema.sql`. **No:** Supabase CLI.
- **Sí: «Verify JWT» desactivat.** Decisió de la spec: la clau publishable no és un JWT. La protecció la fan el límit de peticions i el codi.
- **Sí: després de canviar la contrasenya s'inicia sessió i s'entra a jugar.** Decisió de la spec: és el que volia fer el jugador quan l'ha oblidada.
- **Sí: `invalid_code` sense distingir incorrecte, caducat o esgotat.** Decisió de la spec: no dona pistes a qui prova codis.

## Riscos identificats

| Risc | Mitigació |
| --- | --- |
| Gmail rebutja l'inici de sessió SMTP (sense verificació en dos passos o sense contrasenya d'aplicació) | El README explica com crear la contrasenya d'aplicació; la funció respon `500` i registra l'error als logs de la funció. |
| L'email arriba a la carpeta de correu brossa | Documentar-ho al README («mira el correu brossa»). |
| `npm:nodemailer` no funciona al runtime de les Edge Functions | Es comprova al pas 1. Alternativa: `denomailer`, amb la mateixa configuració. |
| Les funcions no tenen `SUPABASE_SERVICE_ROLE_KEY` amb les claus noves de Supabase | Es comprova al pas 1. Si cal, es configura un secret propi amb la clau secreta (`sb_secret_…`). |
| Algú fa spam de codis a l'email d'un jugador | Límit d'1 per minut i 5 per hora per jugador. Límit diari de Gmail (~500). |
| El límit de peticions revela que un nom existeix (només els existents donen 429) | Risc acceptat: el nom ja és públic a la llista de jugadors. |
| Força bruta del codi (10⁶ combinacions) | 5 intents per codi i 5 codis per hora: com a molt 25 intents per hora i jugador. |

## Decisions preses durant la implementació

- Pas 1: funció SQL auxiliar `password_reset_target( p_name )` (jugador, compte i email sense distingir majúscules), executable només per `service_role`. Evita construir un `ilike` amb un nom que arriba de fora, que podria contenir `%` o `_`.
- Pas 1: un nom buit o de més de 10 caràcters també respon `{ ok: true }` sense fer res.
- Pas 1: versions fixades a la funció: `npm:@supabase/supabase-js@2.118.0` i `npm:nodemailer@6.9.16`.
- Pas 1: es concedeixen explícitament a `service_role` els permisos que fan servir les funcions (lectura de `players` i `player_contacts`, i lectura i escriptura de les taules de recuperació). En aquest projecte `service_role` no els té per defecte i les funcions fallaven amb `permission denied for table players`.
- Pas 2: si Auth rebutja la contrasenya nova (`weak_password`), es respon `invalid_password` i el codi continua vigent. Les dues funcions són autònomes, sense fitxers compartits, perquè es puguin enganxar per separat a l'editor del panell.
- Pas 3: si F2 a la pantalla de contrasenya respon `tooManyRequests`, igualment es passa a la pantalla del codi (amb el missatge), perquè el darrer codi enviat continua valent.
- Pas 3: `Auth` afegeix el codi d'error `'invalidPassword'` (resposta `invalid_password` de `reset-password`), que es mostra amb el mateix missatge de longitud mínima.
- Pas 3: la pantalla del codi accepta només dígits i Enter no fa res fins que n'hi ha 6.
