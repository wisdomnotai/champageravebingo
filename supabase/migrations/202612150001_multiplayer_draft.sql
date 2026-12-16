-- DRAFT ONLY — do not apply before validating against the actual Supabase schema.
-- See docs/MULTIPLAYER-DATABASE.md. Additive: does not modify existing game/question rows.
-- Assumptions checked below: games.id and bingo_items.id are UUID; expected columns exist.

begin;

do $$
declare
  games_id_type text;
  items_id_type text;
  items_game_id_type text;
  missing_columns text[];
begin
  if to_regclass('public.games') is null then
    raise exception 'Preflight failed: public.games does not exist';
  end if;
  if to_regclass('public.bingo_items') is null then
    raise exception 'Preflight failed: public.bingo_items does not exist';
  end if;

  select data_type into games_id_type
    from information_schema.columns
    where table_schema = 'public' and table_name = 'games' and column_name = 'id';
  select data_type into items_id_type
    from information_schema.columns
    where table_schema = 'public' and table_name = 'bingo_items' and column_name = 'id';
  select data_type into items_game_id_type
    from information_schema.columns
    where table_schema = 'public' and table_name = 'bingo_items' and column_name = 'game_id';

  if games_id_type is distinct from 'uuid' then
    raise exception 'Preflight failed: expected games.id UUID; found %', games_id_type;
  end if;
  if items_id_type is distinct from 'uuid' then
    raise exception 'Preflight failed: expected bingo_items.id UUID; found %', items_id_type;
  end if;
  if items_game_id_type is distinct from 'uuid' then
    raise exception 'Preflight failed: expected bingo_items.game_id UUID; found %', items_game_id_type;
  end if;
  if (select data_type from information_schema.columns where table_schema='public' and table_name='games' and column_name='board_size') not in ('smallint', 'integer') then
    raise exception 'Preflight failed: games.board_size must be a small integer type';
  end if;
  if (select data_type from information_schema.columns where table_schema='public' and table_name='games' and column_name='expires_at') not in ('timestamp with time zone', 'timestamp without time zone') then
    raise exception 'Preflight failed: games.expires_at must be a timestamp type';
  end if;
  if (select data_type from information_schema.columns where table_schema='public' and table_name='games' and column_name='room_code') not in ('text', 'character varying', 'character') then
    raise exception 'Preflight failed: games.room_code must be a character type';
  end if;

  if not exists (
    select 1 from pg_index i
    join pg_class t on t.oid = i.indrelid
    join pg_namespace n on n.oid = t.relnamespace
    join pg_attribute a on a.attrelid = t.oid and a.attname = 'id'
    where n.nspname = 'public' and t.relname = 'games'
      and i.indisunique and i.indisvalid and i.indpred is null and i.indnkeyatts = 1 and i.indkey[0] = a.attnum
  ) then raise exception 'Preflight failed: games.id must have a single-column unique or primary-key index'; end if;

  if not exists (
    select 1 from pg_index i
    join pg_class t on t.oid = i.indrelid
    join pg_namespace n on n.oid = t.relnamespace
    join pg_attribute a on a.attrelid = t.oid and a.attname = 'id'
    where n.nspname = 'public' and t.relname = 'bingo_items'
      and i.indisunique and i.indisvalid and i.indpred is null and i.indnkeyatts = 1 and i.indkey[0] = a.attnum
  ) then raise exception 'Preflight failed: bingo_items.id must have a single-column unique or primary-key index'; end if;

  select array_agg(required.column_name) into missing_columns
  from (values
    ('games','title'), ('games','room_code'), ('games','board_size'),
    ('games','status'), ('games','host_token_hash'), ('games','expires_at'),
    ('bingo_items','game_id'), ('bingo_items','question_text'), ('bingo_items','position')
  ) as required(table_name, column_name)
  where not exists (
    select 1 from information_schema.columns c
    where c.table_schema = 'public'
      and c.table_name = required.table_name
      and c.column_name = required.column_name
  );
  if missing_columns is not null then
    raise exception 'Preflight failed: expected existing columns missing: %', missing_columns;
  end if;
end $$;

-- Preserve the existing create API's unique-room-code collision retry contract.
do $$
begin
  if not exists (
    select 1 from pg_index i
    join pg_class t on t.oid = i.indrelid
    join pg_namespace n on n.oid = t.relnamespace
    join pg_attribute a on a.attrelid = t.oid and a.attname = 'room_code'
    where n.nspname = 'public' and t.relname = 'games'
      and i.indisunique and i.indisvalid and i.indpred is null and i.indnkeyatts = 1 and i.indkey[0] = a.attnum
  ) then
    execute 'create unique index games_room_code_multiplayer_uidx on public.games (room_code)';
  end if;
end $$;
create index if not exists bingo_items_game_id_multiplayer_idx on public.bingo_items (game_id);

create table public.game_public_state (
  game_id uuid primary key references public.games(id) on delete cascade,
  status text not null check (status in ('waiting', 'in_progress', 'completed')),
  minimum_players integer not null default 2 check (minimum_players > 0),
  player_limit integer not null default 50 check (player_limit >= minimum_players and player_limit <= 200),
  points_per_square integer not null default 10 check (points_per_square >= 0),
  points_per_line integer not null default 30 check (points_per_line >= 0),
  first_line_bonus integer not null default 100 check (first_line_bonus >= 0),
  updated_at timestamptz not null default now()
);

-- Store recovery credentials separately so existing games columns need not change.
create table public.host_recovery (
  game_id uuid primary key references public.games(id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null,
  failed_attempts integer not null default 0 check (failed_attempts >= 0),
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);

create table public.players (
  id uuid primary key default pg_catalog.gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 32),
  status text not null default 'active' check (status in ('active', 'removed')),
  joined_at timestamptz not null default now(),
  removed_at timestamptz,
  unique (id, game_id)
);

create unique index players_active_name_per_game_uidx
  on public.players (game_id, lower(display_name)) where status = 'active';
create index players_game_joined_idx on public.players (game_id, joined_at) where status = 'active';

create table public.player_sessions (
  player_id uuid primary key references public.players(id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz
);

create table public.player_board_squares (
  player_id uuid not null references public.players(id) on delete cascade,
  position integer not null check (position >= 0),
  bingo_item_id uuid not null references public.bingo_items(id) on delete restrict,
  completed_at timestamptz,
  primary key (player_id, position),
  unique (player_id, bingo_item_id)
);

create table public.player_scores (
  game_id uuid not null references public.games(id) on delete cascade,
  player_id uuid not null,
  score integer not null default 0 check (score >= 0),
  completed_squares integer not null default 0 check (completed_squares >= 0),
  completed_lines integer not null default 0 check (completed_lines >= 0),
  first_line_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (player_id),
  foreign key (player_id, game_id) references public.players(id, game_id) on delete cascade
);
create index player_scores_leaderboard_idx on public.player_scores (game_id, score desc, updated_at asc);

alter table public.game_public_state enable row level security;
alter table public.host_recovery enable row level security;
alter table public.players enable row level security;
alter table public.player_sessions enable row level security;
alter table public.player_board_squares enable row level security;
alter table public.player_scores enable row level security;

-- Keep multiplayer tables inaccessible to browser roles.
-- All reads and writes go through the server using the Supabase service-role client.
drop policy if exists "public can read game status" on public.game_public_state;
drop policy if exists "public can read roster" on public.players;
drop policy if exists "public can read leaderboard" on public.player_scores;

revoke all on public.game_public_state,
  public.host_recovery,
  public.players,
  public.player_sessions,
  public.player_board_squares,
  public.player_scores
from public, anon, authenticated;

-- Registration locks the game row, enforces capacity/status/name uniqueness, and creates a randomized board atomically.
create or replace function public.crb_register_player(
  p_room_code text,
  p_display_name text,
  p_token_hash text
) returns table(player_id uuid, game_id uuid, game_title text, room_status text)
language plpgsql security definer set search_path = '' as $$
declare
  v_game public.games%rowtype;
  v_state public.game_public_state%rowtype;
  v_player_id uuid;
  v_board_count integer;
begin
  if p_room_code !~ '^[A-F0-9]{8}$' then raise exception 'INVALID_ROOM'; end if;
  if char_length(btrim(p_display_name)) not between 1 and 32 then raise exception 'INVALID_NAME'; end if;
  if p_token_hash !~ '^[0-9a-f]{64}$' then raise exception 'INVALID_SESSION'; end if;

  select * into v_game from public.games where room_code = p_room_code for update;
  if not found then raise exception 'ROOM_NOT_FOUND'; end if;
  if v_game.expires_at is not null and v_game.expires_at <= now() then raise exception 'ROOM_EXPIRED'; end if;
  select * into v_state from public.game_public_state where game_id = v_game.id for update;
  if not found and v_game.status = 'waiting' then
    insert into public.game_public_state(game_id, status) values (v_game.id, 'waiting') returning * into v_state;
  elsif not found then
    raise exception 'ROOM_STATE_MISSING';
  end if;
  if v_state.status <> 'waiting' then raise exception 'ROOM_NOT_ACCEPTING_PLAYERS'; end if;

  select count(*) into v_board_count from public.bingo_items where bingo_items.game_id = v_game.id;
  if v_board_count <> v_game.board_size * v_game.board_size then
    raise exception 'ROOM_QUESTIONS_INVALID';
  end if;
  if (select count(*) from public.players p where p.game_id = v_game.id and p.status = 'active') >= v_state.player_limit then
    raise exception 'ROOM_FULL';
  end if;

  insert into public.players(game_id, display_name)
    values (v_game.id, btrim(p_display_name)) returning id into v_player_id;
  insert into public.player_sessions(player_id, token_hash, expires_at)
    values (v_player_id, p_token_hash, coalesce(v_game.expires_at, now() + interval '24 hours'));

  insert into public.player_board_squares(player_id, position, bingo_item_id)
  select v_player_id, (row_number() over (order by random()) - 1)::integer, bi.id
  from public.bingo_items bi where bi.game_id = v_game.id;

  insert into public.player_scores(game_id, player_id) values (v_game.id, v_player_id);
  return query select v_player_id, v_game.id, v_game.title, v_game.status::text;
end $$;

-- Score mutations are server-only, session-bound, serialized per game, and idempotent by position.
create or replace function public.crb_mark_square(p_token_hash text, p_position integer)
returns table(score integer, completed_squares integer, completed_lines integer, newly_completed boolean)
language plpgsql security definer set search_path = '' as $$
declare
  v_player public.players%rowtype;
  v_session public.player_sessions%rowtype;
  v_state public.game_public_state%rowtype;
  v_board_size integer;
  v_game_status text;
  v_points_per_square integer;
  v_points_per_line integer;
  v_first_line_bonus integer;
  v_rows integer;
  v_lines integer := 0;
  v_prev_lines integer;
  v_first_bonus integer := 0;
  v_completed integer;
  v_line integer[];
  v_line_number integer;
  v_newly boolean;
begin
  select ps.* into v_session from public.player_sessions ps
    where ps.token_hash = p_token_hash and ps.revoked_at is null and ps.expires_at > now();
  if not found then raise exception 'PLAYER_SESSION_INVALID'; end if;
  select p.* into v_player from public.players p where p.id = v_session.player_id and p.status = 'active' for update;
  if not found then raise exception 'PLAYER_REMOVED'; end if;

  perform pg_advisory_xact_lock(hashtextextended(v_player.game_id::text, 0));
  select g.board_size into v_board_size from public.games g where g.id = v_player.game_id;
  select s.* into v_state from public.game_public_state s where s.game_id = v_player.game_id for update;
  v_game_status := v_state.status;
  v_points_per_square := v_state.points_per_square;
  v_points_per_line := v_state.points_per_line;
  v_first_line_bonus := v_state.first_line_bonus;
  if v_game_status is distinct from 'in_progress' then raise exception 'GAME_NOT_IN_PROGRESS'; end if;
  if p_position < 0 or p_position >= v_board_size * v_board_size then raise exception 'INVALID_POSITION'; end if;

  update public.player_board_squares s set completed_at = now()
    where s.player_id = v_player.id and s.position = p_position and s.completed_at is null;
  get diagnostics v_rows = row_count;
  v_newly := v_rows = 1;
  if not v_newly then
    return query select ps.score, ps.completed_squares, ps.completed_lines, false
      from public.player_scores ps where ps.player_id = v_player.id;
    return;
  end if;

  select ps.completed_lines into v_prev_lines from public.player_scores ps where ps.player_id = v_player.id;
  select count(*) into v_completed from public.player_board_squares s
    where s.player_id = v_player.id and s.completed_at is not null;

  for v_line_number in 0..(v_board_size * 2 + 1) loop
    if v_line_number < v_board_size then
      select array_agg(v_line_number * v_board_size + generated.pos) into v_line
        from generate_series(0, v_board_size - 1) as generated(pos);
    elsif v_line_number < v_board_size * 2 then
      select array_agg(generated.pos * v_board_size + (v_line_number - v_board_size)) into v_line
        from generate_series(0, v_board_size - 1) as generated(pos);
    elsif v_line_number = v_board_size * 2 then
      select array_agg(generated.pos * v_board_size + generated.pos) into v_line
        from generate_series(0, v_board_size - 1) as generated(pos);
    else
      select array_agg(generated.pos * v_board_size + (v_board_size - 1 - generated.pos)) into v_line
        from generate_series(0, v_board_size - 1) as generated(pos);
    end if;
    if not exists (
      select 1 from unnest(v_line) as line_cell(pos)
      left join public.player_board_squares s on s.player_id = v_player.id and s.position = line_cell.pos
      where s.completed_at is null
    ) then v_lines := v_lines + 1; end if;
  end loop;

  if coalesce(v_prev_lines, 0) = 0 and v_lines > 0 and not exists (
    select 1 from public.player_scores ps where ps.game_id = v_player.game_id and ps.first_line_at is not null
  ) then
    v_first_bonus := v_first_line_bonus;
  end if;

  insert into public.player_scores(game_id, player_id, score, completed_squares, completed_lines, first_line_at, updated_at)
  values (v_player.game_id, v_player.id, v_completed * v_points_per_square + v_lines * v_points_per_line + v_first_bonus,
    v_completed, v_lines, case when v_first_bonus > 0 then now() else null end, now())
  on conflict (player_id) do update set
    score = excluded.score,
    completed_squares = excluded.completed_squares,
    completed_lines = excluded.completed_lines,
    first_line_at = coalesce(public.player_scores.first_line_at, excluded.first_line_at),
    updated_at = now();

  return query select ps.score, ps.completed_squares, ps.completed_lines, v_newly
    from public.player_scores ps where ps.player_id = v_player.id;
end $$;

create or replace function public.crb_start_game(p_game_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
  v_minimum integer;
  v_status text;
begin
  perform 1
  from public.games g
  where g.id = p_game_id
  for update;

  if not found then
    raise exception 'ROOM_NOT_FOUND';
  end if;

  select s.minimum_players, s.status
  into v_minimum, v_status
  from public.game_public_state s
  where s.game_id = p_game_id
  for update;

  if not found then
    raise exception 'ROOM_STATE_MISSING';
  end if;

  select count(*)
  into v_count
  from public.players p
  where p.game_id = p_game_id
    and p.status = 'active';

  if v_count < v_minimum then
    raise exception 'NOT_ENOUGH_PLAYERS';
  end if;

  if v_status <> 'waiting' then
    raise exception 'GAME_NOT_WAITING';
  end if;

  update public.game_public_state
  set status = 'in_progress',
      updated_at = now()
  where game_id = p_game_id;

  update public.games
  set status = 'in_progress'
  where id = p_game_id;
end;
$$;

create or replace function public.crb_remove_player(p_game_id uuid, p_player_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_status text;
begin
  perform 1 from public.games where id = p_game_id for update;
  if not found then raise exception 'ROOM_NOT_FOUND'; end if;
  select status into v_status from public.game_public_state where game_id = p_game_id for update;
  if v_status = 'completed' then raise exception 'GAME_COMPLETED'; end if;
  update public.players set status = 'removed', removed_at = now()
    where id = p_player_id and game_id = p_game_id and status = 'active';
  if not found then raise exception 'PLAYER_NOT_FOUND'; end if;
  update public.player_sessions set revoked_at = now() where player_id = p_player_id and revoked_at is null;
end $$;

create or replace function public.crb_complete_game(p_game_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text;
begin
  perform 1
  from public.games g
  where g.id = p_game_id
  for update;

  if not found then
    raise exception 'ROOM_NOT_FOUND';
  end if;

  select s.status
  into v_status
  from public.game_public_state s
  where s.game_id = p_game_id
  for update;

  if not found or v_status <> 'in_progress' then
    raise exception 'GAME_NOT_IN_PROGRESS';
  end if;

  update public.game_public_state
  set status = 'completed',
      updated_at = now()
  where game_id = p_game_id;

  update public.games
  set status = 'completed'
  where id = p_game_id;
end;
$$;

create or replace function public.crb_recover_host(
  p_game_id uuid,
  p_recovery_hash text,
  p_new_host_hash text,
  p_new_recovery_hash text
) returns boolean language plpgsql security definer set search_path = '' as $$
declare v_recovery public.host_recovery%rowtype;
begin
  select * into v_recovery from public.host_recovery where game_id = p_game_id for update;
  if not found or v_recovery.expires_at <= now()
     or (v_recovery.locked_until is not null and v_recovery.locked_until > now()) then
    return false;
  end if;
  if v_recovery.token_hash <> p_recovery_hash then
    update public.host_recovery
      set failed_attempts = failed_attempts + 1,
          locked_until = case when failed_attempts + 1 >= 5 then now() + interval '15 minutes' else locked_until end,
          updated_at = now()
      where game_id = p_game_id;
    return false;
  end if;
  update public.games set host_token_hash = p_new_host_hash where id = p_game_id;
  update public.host_recovery set token_hash = p_new_recovery_hash, failed_attempts = 0,
      locked_until = null, expires_at = least(v_recovery.expires_at, now() + interval '30 days'), updated_at = now()
    where game_id = p_game_id;
  return true;
end $$;

revoke all on function public.crb_register_player(text, text, text) from public, anon, authenticated;
revoke all on function public.crb_recover_host(uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.crb_mark_square(text, integer) from public, anon, authenticated;
revoke all on function public.crb_start_game(uuid) from public, anon, authenticated;
revoke all on function public.crb_remove_player(uuid, uuid) from public, anon, authenticated;
revoke all on function public.crb_complete_game(uuid) from public, anon, authenticated;
grant execute on function public.crb_register_player(text, text, text) to service_role;
grant execute on function public.crb_mark_square(text, integer) to service_role;
grant execute on function public.crb_start_game(uuid) to service_role;
grant execute on function public.crb_remove_player(uuid, uuid) to service_role;
grant execute on function public.crb_complete_game(uuid) to service_role;
grant execute on function public.crb_recover_host(uuid, text, text, text) to service_role;

-- Broadcast only a minimal room-change notification.
-- Never broadcast player records, scores, questions, board contents, or credentials.
create or replace function public.crb_broadcast_room_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_game_id uuid;
begin
  if TG_OP = 'DELETE' then
    v_game_id := (to_jsonb(OLD) ->> 'game_id')::uuid;
  else
    v_game_id := (to_jsonb(NEW) ->> 'game_id')::uuid;
  end if;

  if v_game_id is not null then
    perform realtime.send(
      jsonb_build_object('changed', true),
      'room_changed',
      'crb-room:' || v_game_id::text,
      false
    );
  end if;

  return null;
end;
$$;

drop trigger if exists crb_players_broadcast on public.players;
create trigger crb_players_broadcast
after insert or update or delete on public.players
for each row execute function public.crb_broadcast_room_change();

drop trigger if exists crb_scores_broadcast on public.player_scores;
create trigger crb_scores_broadcast
after insert or update or delete on public.player_scores
for each row execute function public.crb_broadcast_room_change();

drop trigger if exists crb_game_state_broadcast on public.game_public_state;
create trigger crb_game_state_broadcast
after insert or update or delete on public.game_public_state
for each row execute function public.crb_broadcast_room_change();

revoke all on function public.crb_broadcast_room_change()
from public, anon, authenticated;

commit;
