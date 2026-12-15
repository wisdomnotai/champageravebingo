# ChampagneRaveBingo multiplayer database proposal

> **Status: draft only.** The repository has no schema dump and no authorized database introspection tool is connected. The SQL migration is an additive proposal with preflight assertions, is not verified against the deployed database, and must not be run until compared with an actual schema export and approved.

## A. Existing schema evidence

The only database queries in the codebase are in `app/api/games/route.ts`.

- `games`: the create API inserts `title`, `room_code`, `board_size`, `status`, and `host_token_hash`; it selects `id`, those fields, plus `expires_at`; it deletes rows by `id` if question insertion fails. The route treats Postgres error `23505` as a room-code collision.
- `bingo_items`: the route inserts `game_id`, `question_text`, and `position`. It assigns the newly returned `games.id` as each item's `game_id`.
- The API therefore assumes a parent/child relationship in application code. The repository does **not** prove the database has a foreign key or reveal any column type, nullability, default, unique constraint, index, cascade behavior, RLS policy, trigger, or Realtime publication.
- Host auth already uses a 32-byte random credential, stores its SHA-256 hash in `games.host_token_hash`, and returns the raw value only in an HTTP-only `crb_host_<ROOM>` cookie. Do not treat the room code as host authorization.
- The browser homepage bingo and sample leaderboard are hard-coded/local demo data, not game scoring or persistence. No gameplay, player, score, or leaderboard storage exists in the repository.

## B. Proposed additive architecture

Do not duplicate `games` or `bingo_items`; preserve them and add narrowly scoped multiplayer tables, assuming preflight confirms `games.id` is UUID and current columns remain compatible.

| Table | Purpose / important columns |
| --- | --- |
| `game_public_state` | Realtime-safe room state: `game_id` PK/FK, `status`, configurable `minimum_players`, `player_limit`, scoring values, `updated_at`. Deliberately excludes `host_token_hash` and bingo question content. This table is authoritative for multiplayer status, avoiding unverified status constraints on `games`. |
| `host_recovery` | Private one-time recovery hash per game, expiry, failed-attempt count, lock time, and updated time. Browser roles receive no access. |
| `players` | Public, safe roster rows: UUID `id`, `game_id`, `display_name`, `status` (`active`/`removed`), `joined_at`, `removed_at`. Partial unique index on `(game_id, lower(display_name))` for active players. |
| `player_sessions` | Private identity credentials: `player_id` PK/FK, SHA-256 `token_hash`, expiry/revocation. Never grant client reads. |
| `player_board_squares` | Per-player randomized board: `player_id`, zero-based `position`, `bingo_item_id`, `completed_at`; unique player-position and player-question constraints. Never expose another player's board/session to the browser. |
| `player_scores` | Realtime-safe leaderboard source: `game_id`, `player_id`, derived `score`, completed square count, line count, first-line award marker, `updated_at`; one row per player. |

Relationships: `games 1—1 game_public_state`, `games 1—many players`, `players 1—1 player_sessions`, `players 1—many player_board_squares`, `players 1—1 player_scores`, and board squares reference existing `bingo_items`. Draft defaults are min 2 eligible players to start, max 50 active players; keep these named/configurable in server code and migration functions.

### Provisional scoring configuration

The supplied provisional rules are 10 points per marked square, 30 per completed horizontal/vertical/diagonal line, plus 100 to the first player in a room to complete any line. These are configuration constants; score writes must happen in a server-only Postgres function called by server code, not trust client scores. A transaction/game lock and unique board positions prevent duplicate square/line awards. The browser only reads scores for the shared leaderboard.

## C. Existing schema changes

The proposal does not rename/drop/rewrite existing tables or existing rows. It expects existing `games.id`, `games.status`, `games.title`, `games.board_size`, `games.room_code`, `games.host_token_hash`, `games.expires_at`, and `bingo_items.id`, `bingo_items.game_id`, `bingo_items.question_text`, `bingo_items.position` to have compatible semantics. **These expectations need comparison with the export.** The current draft asserts UUID IDs and required columns, checks ID uniqueness, and adds a unique `games.room_code` index only if no full single-column unique index already exists. If `bingo_items.id` is not UUID or game IDs are not UUID, adjust the draft FK types before use. The current creation route's separate inserts are not transactional; migration does not alter that flow.

## D. Migration artifact

`supabase/migrations/202612150001_multiplayer_draft.sql` is additive and begins with schema assertions. It creates new tables, indexes, policies and server functions, plus the required unique room-code index if absent; it never runs automatically here. Do not run until the actual schema is available, assertions have been reviewed against it, and the migration is approved. A duplicate room code will make the proposed unique index fail safely (the transaction rolls back); resolve duplicates only with explicit approval and a preservation plan.

## E. Security and Realtime plan

- Keep `SUPABASE_SECRET_KEY` in server-only modules. The admin client bypasses RLS, so every API must authenticate and validate before any privileged operation.
- Host APIs hash the HTTP-only room-specific cookie and compare it to `games.host_token_hash` on the server. Missing/invalid token is 401/403. No host cookie values or hashes are returned to clients. Creation returns a separate one-time recovery code only if its hash is stored; recovery rotates both the host cookie token and recovery code, with database attempt throttling.
- Joining generates a random player session token; only its hash is stored. The raw token lives in an HTTP-only, SameSite=Strict cookie. Server endpoints validate it against `player_sessions` and require `players.status='active'`.
- Use a server-only transactional registration function to lock the game, enforce waiting status, 50 active-player cap, and case-insensitive active-name uniqueness, then build a shuffled board from existing bingo items.
- Database functions serialize joins, starts, removals and score calculations under game locks. Scoring is calculated in the database from completed squares and unique lines; the first-line bonus is transactionally assigned once per game.
- Host remove/start endpoints validate the host cookie. Remove revokes the player session and changes roster status; start uses a conditional waiting→in_progress update and validates the 2-player minimum in the same transaction.
- RLS is enabled on all new tables. Browser roles receive SELECT only on intentionally public roster, public game state and score columns. Sessions and individual boards have no browser policies/grants. No client INSERT/UPDATE/DELETE policies are added. RPCs are server-only (execute granted to `service_role`, not `anon`/`authenticated`). Existing `games` and `bingo_items` RLS is left untouched until inspected.
- Add only safe tables (`game_public_state`, `players`, `player_scores`) to `supabase_realtime`. Never publish `games` (which contains the host hash) or private session/board tables. Subscribe by `game_id`; clients use the publishable key and RLS-constrained SELECT.
- Realtime provides UI updates, not authorization. All mutations and score calculations remain server validated.
- State-changing browser endpoints require matching `Origin` or `Sec-Fetch-Site: same-origin`, in addition to `SameSite=Strict` cookies.

## Implemented against the proposed contract (not yet database-verified)

Routes now added in source: host dashboard `/host/[roomCode]`, join `/join/[roomCode]`, waiting room `/room/[roomCode]`, gameplay `/game/[roomCode]`, room leaderboard `/leaderboard/[roomCode]`, plus `/leaderboard` code lookup. Server APIs cover safe room snapshots, host dashboard, registration, session-bound board reads/marks, player removal, start, and completion. Browser updates subscribe only to the safe public tables. The existing homepage remains unchanged; existing creation still writes games/questions and sets its host cookie, then attempts safe-state initialization without making legacy game creation fail when the multiplayer table is not installed.

These flows are **not verified operationally** until the reviewed migration is corrected, approved, and applied to a matching database. In particular, type relationships and existing status/expiry semantics remain unknown. The draft's public `USING (true)` SELECT policies expose roster, scores, and public state across all games to anon/authenticated roles. A room-scoped Realtime authorization design is still required; do not deploy those policies as-is. Anonymous identities are represented by HTTP-only bearer cookies; removal revokes the existing session. As with any no-account system, clearing cookies allows a new identity while the room accepts players; permanent bans need identity/anti-abuse measures. Public room lookups also need rate limiting before production.

Production invite URL rules: `NEXT_PUBLIC_APP_URL` is mandatory in production and must be the canonical HTTPS origin. Vercel Preview deployments use `VERCEL_URL` over that canonical value. Local development uses the incoming local origin. Never use an incoming localhost origin in production.

## Unverified items / Phase 2 requirements

Before finalizing or executing the draft migration, compare with a schema-only Supabase export covering table definitions/types, constraints/indexes, RLS policies/grants, triggers/functions, extensions, and `supabase_realtime` publication membership. No data rows or credentials are needed. Do not disable RLS or run destructive changes to resolve a mismatch. The current migration was corrected for malformed recovery/removal/completion function bodies but remains a draft and still requires SQL validation, schema review, a room-scoped Realtime/RLS design, and explicit approval before running.
