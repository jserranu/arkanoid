-- Esquema de la base de dades dels jocs (jugadors i puntuacions).
-- Idempotent: es pot executar diverses vegades des del SQL Editor del panell de Supabase.
-- El rol anon només pot llegir les taules i executar les funcions register_player i add_score,
-- que són l'única via d'escriptura.

create table if not exists players (
  id          bigint generated always as identity primary key,
  name        text        not null check ( char_length( name ) between 1 and 10 ),
  last_played timestamptz not null default now(),
  created_at  timestamptz not null default now()
);
-- noms únics sense distingir majúscules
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

-- Registra un jugador (o n'actualitza last_played si ja existeix sense distingir majúscules)
-- i retorna la grafia registrada. Atòmica: dos registres simultanis del mateix nom no dupliquen.
create or replace function register_player( p_name text )
returns text
language sql
security definer
set search_path = public
as $$
  insert into players ( name ) values ( p_name )
  on conflict ( ( lower( name ) ) ) do update set last_played = now()
  returning name;
$$;

-- Desa la puntuació d'una partida d'un jugador ja registrat i retorna l'id de la fila nova
create or replace function add_score( p_game_id text, p_player_name text, p_score integer, p_extra integer )
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_player_id bigint;
  v_score_id  bigint;
begin
  select id into v_player_id from players where lower( name ) = lower( p_player_name );
  if v_player_id is null then
    raise exception 'Jugador inexistent: %', p_player_name;
  end if;

  insert into scores ( game_id, player_id, score, extra )
  values ( p_game_id, v_player_id, p_score, p_extra )
  returning id into v_score_id;
  return v_score_id;
end;
$$;

-- Permisos: lectura per a anon i escriptura només a través de les funcions
alter table players enable row level security;
alter table scores  enable row level security;

drop policy if exists players_select_anon on players;
create policy players_select_anon on players for select to anon using ( true );

drop policy if exists scores_select_anon on scores;
create policy scores_select_anon on scores for select to anon using ( true );

revoke insert, update, delete, truncate on players, scores from anon;
grant select on players, scores, ranking_best to anon;

revoke execute on function register_player( text ) from public;
revoke execute on function add_score( text, text, integer, integer ) from public;
grant execute on function register_player( text ) to anon;
grant execute on function add_score( text, text, integer, integer ) to anon;
