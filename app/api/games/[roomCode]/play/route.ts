import { randomInt } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { authorizeHost, authorizePlayer, getRoom } from "../../../../../utils/multiplayer";
import { createAdminClient } from "../../../../../utils/supabase/admin";
import { isSameOriginMutation } from "../../../../../utils/request-security";

export const runtime = "nodejs";

type Winner = { playerId: string; name: string; avatar: string; prize: string | null };
type RaffleState = { winners?: Winner[]; spinId?: number; lastWinnerId?: string };

const json = (body: unknown, status = 200) => NextResponse.json(body, { status });

async function load(request: NextRequest, roomCode: string) {
  const game = await getRoom(roomCode);
  if (!game) return null;
  const [host, player] = await Promise.all([authorizeHost(request, roomCode), authorizePlayer(request, roomCode)]);
  if (!host && !(player && player.player.game_id === game.id)) return null;
  return { game, isHost: Boolean(host), playerId: player?.player.id ?? null };
}

export async function GET(request: NextRequest, context: RouteContext<"/api/games/[roomCode]/play">) {
  const { roomCode } = await context.params;
  const ctx = await load(request, roomCode);
  if (!ctx) return json({ error: "Join this room to play." }, 401);

  const supabase = createAdminClient();
  const [{ data: pub }, { data: players }, { data: prizes }] = await Promise.all([
    supabase.from("game_public_state").select("status, state").eq("game_id", ctx.game.id).maybeSingle(),
    supabase.from("players").select("id, display_name, avatar").eq("game_id", ctx.game.id).eq("status", "active").order("joined_at"),
    supabase.from("game_content").select("body").eq("game_id", ctx.game.id).eq("kind", "prize").order("position"),
  ]);

  return json({
    game: { id: ctx.game.id, title: ctx.game.title, roomCode: ctx.game.room_code, gameType: ctx.game.game_type ?? "bingo" },
    status: pub?.status ?? ctx.game.status,
    state: pub?.state ?? {},
    players: players ?? [],
    prizes: (prizes ?? []).map((p) => p.body),
    role: ctx.isHost ? "host" : "player",
    me: ctx.playerId,
  });
}

export async function POST(request: NextRequest, context: RouteContext<"/api/games/[roomCode]/play">) {
  if (!isSameOriginMutation(request)) return json({ error: "Request origin rejected." }, 403);
  const { roomCode } = await context.params;
  const ctx = await load(request, roomCode);
  if (!ctx?.isHost) return json({ error: "Only the host can do that." }, 403);

  let body: { action?: string };
  try { body = await request.json(); } catch { return json({ error: "Invalid request." }, 400); }

  const supabase = createAdminClient();
  const { data: pub } = await supabase.from("game_public_state").select("state").eq("game_id", ctx.game.id).maybeSingle();
  const state = (pub?.state ?? {}) as RaffleState;
  let next: RaffleState = state;

  if (ctx.game.game_type === "raffle" && body.action === "spin") {
    const [{ data: players }, { data: prizes }] = await Promise.all([
      supabase.from("players").select("id, display_name, avatar").eq("game_id", ctx.game.id).eq("status", "active"),
      supabase.from("game_content").select("body").eq("game_id", ctx.game.id).eq("kind", "prize").order("position"),
    ]);
    const won = new Set((state.winners ?? []).map((w) => w.playerId));
    const pool = (players ?? []).filter((p) => !won.has(p.id));
    if (!pool.length) return json({ error: "Everyone has already won. Reset to go again." }, 409);
    const pick = pool[randomInt(pool.length)];
    const winners = state.winners ?? [];
    next = {
      winners: [...winners, { playerId: pick.id, name: pick.display_name, avatar: pick.avatar ?? "🙂", prize: prizes?.[winners.length]?.body ?? null }],
      spinId: (state.spinId ?? 0) + 1,
      lastWinnerId: pick.id,
    };
  } else if (body.action === "reset") {
    next = { spinId: (state.spinId ?? 0) + 1 };
  } else {
    return json({ error: "Unknown action." }, 400);
  }

  const { error } = await supabase.from("game_public_state")
    .update({ state: next, updated_at: new Date().toISOString() }).eq("game_id", ctx.game.id);
  if (error) {
    console.error("Game action failed:", error);
    return json({ error: "Unable to update the game." }, 500);
  }
  return json({ state: next });
}