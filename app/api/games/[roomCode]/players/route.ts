import { randomBytes } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "../../../../../utils/supabase/admin";
import { authorizePlayer, getRoom, hashCredential, PLAYER_SESSION_TTL_MS } from "../../../../../utils/multiplayer";
import { isSameOriginMutation } from "../../../../../utils/request-security";

export const runtime = "nodejs";

const AVATARS = ["🦁", "🐯", "🦊", "🐼", "🐸", "🦄", "🐙", "🦖", "🐵", "🐧", "🦉", "🐲"];
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(
  request: NextRequest,
  context: RouteContext<"/api/games/[roomCode]/players">
) {
  if (!isSameOriginMutation(request)) return fail("Request origin rejected.", 403);
  const { roomCode } = await context.params;
  const code = roomCode.toUpperCase();
  if (!/^[A-F0-9]{8}$/.test(code)) return fail("Enter a valid room code.", 400);

  let body: { displayName?: unknown; avatar?: unknown };
  try { body = await request.json(); } catch { return fail("Invalid request.", 400); }

  const displayName = typeof body.displayName === "string" ? body.displayName.trim() : "";
  if (displayName.length < 1 || displayName.length > 32 || /[\u0000-\u001f\u007f]/.test(displayName)) {
    return fail("Name must be 1–32 characters.", 400);
  }
  const avatar = typeof body.avatar === "string" && AVATARS.includes(body.avatar) ? body.avatar : AVATARS[0];

  const game = await getRoom(code);
  if (!game) return fail("That room code was not found.", 404);

  const current = await authorizePlayer(request, code);
  if (current?.player.game_id === game.id) {
    return NextResponse.json({
      player: { id: current.player.id, displayName: current.player.display_name, gameId: game.id },
      redirectTo: `/room/${code}`,
    });
  }

  const supabase = createAdminClient();
  const oldToken = request.cookies.get(`crb_player_${code}`)?.value;
  if (oldToken && /^[0-9a-f]{64}$/i.test(oldToken)) {
    const { data: old } = await supabase.from("player_sessions").select("revoked_at")
      .eq("token_hash", hashCredential(oldToken)).maybeSingle();
    if (old?.revoked_at) return fail("Your player session was removed by the host.", 403);
  }

  const token = randomBytes(32).toString("hex");
  const { data, error } = await supabase.rpc("pingo_register_player", {
    p_room_code: code,
    p_display_name: displayName,
    p_avatar: avatar,
    p_token_hash: hashCredential(token),
  });

  if (error) {
    const m = error.message.toLowerCase();
    const known: [string, number, string][] = [
      ["room_not_found", 404, "That room code was not found."],
      ["room_expired", 410, "This room has expired."],
      ["invalid_name", 400, "Name must be 1–32 characters."],
      ["room_full", 409, "This room is full."],
      ["room_not_accepting_players", 409, "This game already started."],
      ["duplicate key", 409, "That name is already in this room."],
    ];
    const hit = known.find(([key]) => m.includes(key));
    if (!hit) console.error("Player registration failed:", error);
    return fail(hit ? hit[2] : "Unable to join this game. Please try again.", hit ? hit[1] : 500);
  }

  const reg = Array.isArray(data) ? data[0] : data;
  if (!reg?.player_id) return fail("Unable to join this game.", 500);

  const response = NextResponse.json({
    player: { id: reg.player_id, displayName, avatar, gameId: reg.game_id },
    redirectTo: `/room/${code}`,
  }, { status: 201 });
  response.cookies.set({
    name: `crb_player_${code}`, value: token, httpOnly: true,
    secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/",
    maxAge: Math.floor(PLAYER_SESSION_TTL_MS / 1000),
  });
  return response;
}