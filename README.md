# ChampagneRaveBingo

A Next.js App Router multiplayer bingo experience. The homepage contains an interactive local demo; game rooms are created by the host flow and the multiplayer routes use server-validated Supabase APIs.

## Existing database contract and multiplayer proposal

The game-creation API currently writes `games(title, room_code, board_size, status, host_token_hash)` and selects `id`, `expires_at`; it writes `bingo_items(game_id, question_text, position)`. These are repository code assumptions, not a verified export of the deployed schema.

Read [the multiplayer database proposal](docs/MULTIPLAYER-DATABASE.md) before applying [the draft SQL migration](supabase/migrations/202612150001_multiplayer_draft.sql). The migration is **not verified or applied**. It has preflight assertions and is additive, but must be compared to an actual schema-only Supabase export, adjusted if needed, and explicitly approved before execution. Do not run it on production yet.

The proposed additions are `game_public_state`, `host_recovery`, `players`, `player_sessions`, `player_board_squares`, and `player_scores`; the draft also establishes the room-code unique index if absent. Existing games/questions are not deleted or rewritten. The migration remains unverified and is not approved to run.

## Environment

Keep these variables set in local `.env.local` and in Vercel project settings:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY` — server only; never rename this with a `NEXT_PUBLIC_` prefix or expose it in browser code.
- `NEXT_PUBLIC_APP_URL` — required for production canonical invite links, e.g. `https://champagneravebingo.vercel.app`. For Vercel Preview deployments, the app uses the per-deployment `VERCEL_URL` over this production URL. Local development uses the current request origin.

Do not commit `.env.local` or secret values.

## Run locally

1. Install dependencies with `npm install`.
2. Start the app using `npm run dev` and open `http://localhost:3000`.
3. Until the migration is verified and approved, the existing host game-creation flow can still create games, but multiplayer dashboard/join operations depend on the proposed tables and functions and cannot be considered operational.
4. After schema review, explicit migration approval, and applying the migration in a development Supabase project, test with two separate browser profiles/devices:
	- Create a room from `/host`; verify navigation to its private `/host/[roomCode]` dashboard.
	- Copy the invite URL and join from a second browser at `/join/[roomCode]` with a distinct name.
	- Join a second player; verify both host and players see roster changes without refreshing.
	- Try a duplicate name and the 50-player cap boundary; verify server-side rejection.
	- Start from the host dashboard; verify the waiting room countdown and individual randomized boards.
	- Mark squares, complete a row/column/diagonal, and confirm the 10/30/100 provisional scoring values in the shared `/leaderboard/[roomCode]` view.
	- Remove a player from the host dashboard; verify their original session is rejected and the active roster/leaderboard updates.
	- End the game and confirm completed status and final leaderboard.
	- Test host-only endpoints from an unauthenticated browser and confirm they reject the request.
5. Run `npm run lint` and `npm run build` before deploying.

## Current implementation boundary

The app code is written against the proposed multiplayer schema, but **no live database operations have been verified** because the repository contains no schema export and no remote database-inspection integration. Host recovery is issued only when the draft `host_recovery` table is present. The draft's public SELECT RLS policies are not room-scoped and can expose roster/score rows across rooms; do not deploy those policies as-is. Realtime room-scoped authorization needs a reviewed solution before production. Add deployment-level rate limiting for room-code lookup/join. Anonymous player sessions are cookie identities; deleting cookies can create a new identity, so permanent person-level bans across browsers require an additional verified identity/anti-abuse mechanism.
