-- DRAFT: read before running. Additive only, nothing is dropped or deleted.
-- Run AFTER 202612150001_multiplayer_draft.sql has been applied successfully.

begin;

alter table public.games
  add column if not exists game_type text not null default 'bingo',
  add column if not exists config jsonb not null default '{}'::jsonb;

alter table public.games drop constraint if exists games_game_type_check;
alter table public.games add constraint games_game_type_check
  check (game_type in ('bingo', 'raffle', 'quiz', 'truth_or_dare'));

alter table public.players
  add column if not exists avatar text not null default '🙂'
  check (char_length(avatar) between 1 and 8);

-- Live public state per room: current question, wheel result, whose turn, and so on.
-- Changes are announced by the existing crb_game_state_broadcast trigger.
alter table public.game_public_state
  add column if not exists state jsonb not null default '{}'::jsonb,
  add column if not exists round integer not null default 0;

-- Questions, truth and dare cards, prizes. Server-only (quiz answers live in data).
create table if not exists public.game_content (
  id uuid primary key default pg_catalog.gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  position integer not null check (position >= 0),
  kind text not null check (kind in ('question', 'truth', 'dare', 'prize')),
  body text not null check (char_length(body) between 1 and 300),
  data jsonb not null default '{}'::jsonb,
  unique (game_id, kind, position)
);
alter table public.game_content enable row level security;
revoke all on public.game_content from public, anon, authenticated;

-- Join function for every game type. Only bingo rooms get a bingo board.
create or replace function public.pingo_register_player(
  p_room_code text,
  p_display_name text,
  p_avatar text,
  p_token_hash text
) returns table(player_id uuid, game_id uuid, game_title text, room_status text, game_type text)
language plpgsql security definer set search_path = '' as $$
declare
  v_game public.games%rowtype;
  v_state public.game_public_state%rowtype;
  v_player_id uuid;
  v_items integer;
begin
  if p_room_code !~ '^[A-F0-9]{8}$' then raise exception 'INVALID_ROOM'; end if;
  if char_length(btrim(p_display_name)) not between 1 and 32 then raise exception 'INVALID_NAME'; end if;
  if p_token_hash !~ '^[0-9a-f]{64}$' then raise exception 'INVALID_SESSION'; end if;

  select g.* into v_game from public.games g where g.room_code = p_room_code for update;
  if not found then raise exception 'ROOM_NOT_FOUND'; end if;
  if v_game.expires_at is not null and v_game.expires_at <= now() then raise exception 'ROOM_EXPIRED'; end if;

  select s.* into v_state from public.game_public_state s where s.game_id = v_game.id for update;
  if not found and v_game.status = 'waiting' then
    insert into public.game_public_state(game_id, status) values (v_game.id, 'waiting') returning * into v_state;
  elsif not found then
    raise exception 'ROOM_STATE_MISSING';
  end if;
  if v_state.status <> 'waiting' then raise exception 'ROOM_NOT_ACCEPTING_PLAYERS'; end if;

  if (select count(*) from public.players p where p.game_id = v_game.id and p.status = 'active') >= v_state.player_limit then
    raise exception 'ROOM_FULL';
  end if;

  insert into public.players(game_id, display_name, avatar)
    values (v_game.id, btrim(p_display_name), coalesce(nullif(btrim(p_avatar), ''), '🙂'))
    returning id into v_player_id;
  insert into public.player_sessions(player_id, token_hash, expires_at)
    values (v_player_id, p_token_hash, coalesce(v_game.expires_at, now() + interval '24 hours'));

  if v_game.game_type = 'bingo' then
    select count(*) into v_items from public.bingo_items bi where bi.game_id = v_game.id;
    if v_items <> v_game.board_size * v_game.board_size then raise exception 'ROOM_QUESTIONS_INVALID'; end if;
    insert into public.player_board_squares(player_id, position, bingo_item_id)
      select v_player_id, (row_number() over (order by random()) - 1)::integer, bi.id
      from public.bingo_items bi where bi.game_id = v_game.id;
  end if;

  insert into public.player_scores(game_id, player_id) values (v_game.id, v_player_id);
  return query select v_player_id, v_game.id, v_game.title, v_game.status::text, v_game.game_type;
end $$;

revoke all on function public.pingo_register_player(text, text, text, text) from public, anon, authenticated;
grant execute on function public.pingo_register_player(text, text, text, text) to service_role;

commit;
