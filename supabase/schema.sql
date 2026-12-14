-- Esquema de la base de dades dels jocs (jugadors, comptes i puntuacions).
-- Idempotent: es pot executar diverses vegades des del SQL Editor del panell de Supabase.
-- anon i authenticated només poden llegir players, scores i ranking_best; l'escriptura passa
-- per les funcions link_player, touch_player i add_score, que només pot executar authenticated.

create table if not exists players (
  id          bigint generated always as identity primary key,
  name        text        not null check ( char_length( name ) between 1 and 10 ),
  last_played timestamptz not null default now(),
  created_at  timestamptz not null default now()
);
-- noms únics sense distingir majúscules
create unique index if not exists players_name_ci on players ( lower( name ) );

-- compte de Supabase Auth del jugador; null = jugador antic encara sense reclamar.
-- Si l'administrador esborra l'usuari, el jugador torna a quedar sense reclamar.
alter table players add column if not exists user_id uuid unique references auth.users ( id ) on delete set null;

create table if not exists scores (
  id         bigint generated always as identity primary key,
  game_id    text        not null check ( game_id in ( 'arkanoid', 'starship', 'plop' ) ),
  player_id  bigint      not null references players ( id ),
  score      integer     not null check ( score >= 0 ),
  extra      integer,
  created_at timestamptz not null default now()
);
-- «create table if not exists» no actualitza el CHECK d'una taula que ja existeix:
-- es recrea aquí perquè reaplicar l'script afegeixi els jocs nous.
alter table scores drop constraint if exists scores_game_id_check;
alter table scores add constraint scores_game_id_check
  check ( game_id in ( 'arkanoid', 'starship', 'plop' ) );
create index if not exists scores_game_score on scores ( game_id, score desc, created_at );

-- email real de contacte del jugador (per recuperar la contrasenya); ningú no el llegeix des del client
create table if not exists player_contacts (
  player_id  bigint primary key references players ( id ),
  email      text        not null check ( char_length( email ) between 3 and 254 ),
  updated_at timestamptz not null default now()
);

-- millor puntuació de cada jugador per joc (en empat, la més antiga)
create or replace view ranking_best with ( security_invoker = true ) as
select distinct on ( s.game_id, s.player_id )
       s.id, s.game_id, p.name, s.score, s.extra, s.created_at
  from scores s
  join players p on p.id = s.player_id
 order by s.game_id, s.player_id, s.score desc, s.created_at asc;

-- Funcions antigues, d'abans dels comptes (escriptura per nom sense autenticar)
drop function if exists register_player( text );
drop function if exists add_score( text, text, integer, integer );

-- Vincula un nom a l'usuari autenticat: crea el jugador si no existeix, el reclama si no
-- té compte, i desa l'email de contacte. Si el nom ja és de l'usuari, només actualitza l'email
-- (permet tornar a provar una creació que es va quedar a mitges). Retorna la grafia registrada.
create or replace function link_player( p_name text, p_email text )
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid    uuid := auth.uid();
  v_player players%rowtype;
  v_found  boolean;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  select * into v_player from players where lower( name ) = lower( p_name ) for update;
  v_found := found;

  if v_found and v_player.user_id is not null and v_player.user_id <> v_uid then
    raise exception 'name_taken';
  end if;

  if not v_found or v_player.user_id is null then
    if exists ( select 1 from players where user_id = v_uid ) then
      raise exception 'already_linked';
    end if;
    if not v_found then
      insert into players ( name, user_id ) values ( p_name, v_uid ) returning * into v_player;
    else
      update players set user_id = v_uid where id = v_player.id returning * into v_player;
    end if;
  end if;

  update players set last_played = now() where id = v_player.id;
  insert into player_contacts ( player_id, email ) values ( v_player.id, lower( btrim( p_email ) ) )
  on conflict ( player_id ) do update set email = excluded.email, updated_at = now();

  return v_player.name;
end;
$$;

-- Marca l'inici d'una partida del jugador autenticat i en retorna la grafia registrada
create or replace function touch_player()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
begin
  update players set last_played = now() where user_id = auth.uid() returning name into v_name;
  if v_name is null then
    raise exception 'no_player';
  end if;
  return v_name;
end;
$$;

-- Desa la puntuació d'una partida del jugador autenticat i retorna l'id de la fila nova
create or replace function add_score( p_game_id text, p_score integer, p_extra integer )
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_player_id bigint;
  v_score_id  bigint;
begin
  select id into v_player_id from players where user_id = auth.uid();
  if v_player_id is null then
    raise exception 'no_player';
  end if;

  insert into scores ( game_id, player_id, score, extra )
  values ( p_game_id, v_player_id, p_score, p_extra )
  returning id into v_score_id;
  return v_score_id;
end;
$$;

-- Permisos: lectura per a anon i authenticated, escriptura només a través de les funcions
alter table players         enable row level security;
alter table scores          enable row level security;
alter table player_contacts enable row level security;   -- sense cap política: ningú no la llegeix

drop policy if exists players_select_anon on players;
drop policy if exists players_select on players;
create policy players_select on players for select to anon, authenticated using ( true );

drop policy if exists scores_select_anon on scores;
drop policy if exists scores_select on scores;
create policy scores_select on scores for select to anon, authenticated using ( true );

-- Supabase concedeix per defecte tots els permisos a anon i authenticated: es revoquen explícitament
revoke insert, update, delete, truncate on players, scores from anon, authenticated;
revoke all on player_contacts from anon, authenticated;
grant select on players, scores, ranking_best to anon, authenticated;

revoke execute on function link_player( text, text ) from public, anon;
revoke execute on function touch_player() from public, anon;
revoke execute on function add_score( text, integer, integer ) from public, anon;
grant execute on function link_player( text, text ) to authenticated;
grant execute on function touch_player() to authenticated;
grant execute on function add_score( text, integer, integer ) to authenticated;

-- Recuperació de contrasenya per email (Edge Functions request-password-reset i reset-password).
-- Només hi accedeixen les funcions, amb la clau de servei.

-- codi de recuperació vigent de cada jugador (un codi nou substitueix l'anterior)
create table if not exists password_resets (
  player_id  bigint primary key references players ( id ) on delete cascade,
  code_hash  text        not null,          -- SHA-256 hex de '<player_id>:<codi>'
  expires_at timestamptz not null,          -- 15 minuts després de demanar-lo
  attempts   integer     not null default 0 -- codis incorrectes; amb 5 el codi deixa de valer
);

-- peticions de codi, per limitar-ne el nombre (1 per minut i 5 per hora per jugador)
create table if not exists password_reset_requests (
  id           bigint generated always as identity primary key,
  player_id    bigint      not null references players ( id ) on delete cascade,
  requested_at timestamptz not null default now()
);
create index if not exists password_reset_requests_player on password_reset_requests ( player_id, requested_at desc );

alter table password_resets         enable row level security;   -- sense cap política
alter table password_reset_requests enable row level security;   -- sense cap política
revoke all on password_resets, password_reset_requests from anon, authenticated;
-- les Edge Functions fan servir service_role, que en aquest projecte no té permisos per defecte
grant select on players, player_contacts to service_role;
grant select, insert, update, delete on password_resets, password_reset_requests to service_role;

-- Jugador, compte i email de contacte d'un nom (sense distingir majúscules), per a les funcions
create or replace function password_reset_target( p_name text )
returns table ( player_id bigint, name text, user_id uuid, email text )
language sql
stable
set search_path = public
as $$
  select p.id, p.name, p.user_id, c.email
    from players p
    left join player_contacts c on c.player_id = p.id
   where lower( p.name ) = lower( p_name );
$$;
revoke execute on function password_reset_target( text ) from public, anon, authenticated;
grant execute on function password_reset_target( text ) to service_role;
