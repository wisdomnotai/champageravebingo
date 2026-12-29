import { randomInt } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { authorizeHost, authorizePlayer, getRoom } from "../../../../../utils/multiplayer";
import { createAdminClient } from "../../../../../utils/supabase/admin";
import { isSameOriginMutation } from "../../../../../utils/request-security";

export const runtime = "nodejs";

type Winner = { playerId: string; name: string; avatar: string; prize: string | null };
type State = {
  spinId?: number;
  // raffle
  winners?: Winner[]; lastWinnerId?: string;
  // truth or dare
  turn?: string; phase?: "idle" | "choose" | "card"; card?: { kind: string; text: string }; used?: string[];
};

const TRUTHS = ["What’s your most embarrassing moment?", "Who here would you call at 3am?", "What’s a lie you got away with?",
  "What’s the last thing you searched on your phone?", "Which person here do you trust least with a secret?", "What’s your biggest fear?",
  "Have you ever pretended to like a gift?", "What’s your most useless talent?", "Who was your first crush?", "What’s the worst date you’ve been on?"];
const DARES = ["Do your best dance for 15 seconds.", "Talk like a news reader until your next turn.", "Sing your next sentence.",
  "Do your best impression of someone here.", "Let the group pick a word you can’t say for 3 rounds.", "Speak in an accent until your next turn.",
  "Show the last photo in your gallery.", "Give everyone a compliment.", "Do 10 jumping jacks.", "Make up a rap about the person on your left."];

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
  if (!ctx) return json({ error: "Join this room to play." }, 401);

  let body: { action?: string; kind?: string };
  try { body = await request.json(); } catch { return json({ error: "Invalid request." }, 400); }

  const supabase = createAdminClient();
  const { data: pub } = await supabase.from("game_public_state").select("state").eq("game_id", ctx.game.id).maybeSingle();
  const state = (pub?.state ?? {}) as State;
  const type = ctx.game.game_type;
  let next: State = state;

  const activePlayers = async () =>
    (await supabase.from("players").select("id, display_name, avatar").eq("game_id", ctx.game.id).eq("status", "active")).data ?? [];

  if (body.action === "choose" && type === "truth_or_dare") {
    if (!ctx.isHost && ctx.playerId !== state.turn) return json({ error: "It’s not your turn." }, 403);
    if (state.phase !== "choose") return json({ error: "Not ready yet." }, 409);
    const kind = body.kind === "dare" ? "dare" : "truth";
    const { data: custom } = await supabase.from("game_content").select("body").eq("game_id", ctx.game.id).eq("kind", kind).order("position");
    const all = custom?.length ? custom.map((c) => c.body) : kind === "dare" ? DARES : TRUTHS;
    const used = state.used ?? [];
    let pool = all.filter((t) => !used.includes(`${kind}:${t}`));
    let usedNext = used;
    if (!pool.length) { pool = all; usedNext = used.filter((u) => !u.startsWith(`${kind}:`)); }
    const text = pool[randomInt(pool.length)];
    next = { ...state, phase: "card", card: { kind, text }, used: [...usedNext, `${kind}:${text}`] };
  } else if (!ctx.isHost) {
    return json({ error: "Only the host can do that." }, 403);
  } else if (type === "raffle" && body.action === "spin") {
    const [players, { data: prizes }] = await Promise.all([
      activePlayers(),
      supabase.from("game_content").select("body").eq("game_id", ctx.game.id).eq("kind", "prize").order("position"),
    ]);
    const won = new Set((state.winners ?? []).map((w) => w.playerId));
    const pool = players.filter((p) => !won.has(p.id));
    if (!pool.length) return json({ error: "Everyone has already won. Reset to go again." }, 409);
    const pick = pool[randomInt(pool.length)];
    const winners = state.winners ?? [];
    next = {
      winners: [...winners, { playerId: pick.id, name: pick.display_name, avatar: pick.avatar ?? "🙂", prize: prizes?.[winners.length]?.body ?? null }],
      spinId: (state.spinId ?? 0) + 1,
      lastWinnerId: pick.id,
    };
  } else if (type === "truth_or_dare" && body.action === "spin") {
    const players = await activePlayers();
    if (!players.length) return json({ error: "No players yet." }, 409);
    const pool = players.length > 1 ? players.filter((p) => p.id !== state.turn) : players;
    next = { ...state, turn: pool[randomInt(pool.length)].id, phase: "choose", card: undefined, spinId: (state.spinId ?? 0) + 1 };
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