import { randomBytes } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "../../../../../utils/supabase/admin";
import { authorizePlayer, getRoom, hashCredential, PLAYER_SESSION_TTL_MS } from "../../../../../utils/multiplayer";
import { isSameOriginMutation } from "../../../../../utils/request-security";

export const runtime = "nodejs";

export async function POST(
  request: NextRequest,
  context: RouteContext<"/api/games/[roomCode]/players">
) {
  if (!isSameOriginMutation(request)) return NextResponse.json({ error: "Request origin rejected." }, { status: 403 });
  const { roomCode } = await context.params;
  const normalizedCode = roomCode.toUpperCase();
  if (!/^[A-F0-9]{8}$/.test(normalizedCode)) {
    return NextResponse.json({ error: "Enter a valid room code." }, { status: 400 });
  }

  let body: { displayName?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const displayName = typeof body.displayName === "string" ? body.displayName.trim() : "";
  if (displayName.length < 1 || displayName.length > 32 || /[\u0000-\u001f\u007f]/.test(displayName)) {
    return NextResponse.json({ error: "Name must be 1–32 characters." }, { status: 400 });
  }

  const game = await getRoom(normalizedCode);
  if (!game) return NextResponse.json({ error: "That room code was not found." }, { status: 404 });
  const currentPlayer = await authorizePlayer(request, normalizedCode);
  if (currentPlayer?.player.game_id === game.id) {
    return NextResponse.json({
      player: { id: currentPlayer.player.id, displayName: currentPlayer.player.display_name, gameId: game.id },
      redirectTo: `/room/${normalizedCode}`,
    });
  }
  const oldToken = request.cookies.get(`crb_player_${normalizedCode}`)?.value;
  if (oldToken && /^[0-9a-f]{64}$/i.test(oldToken)) {
    const { data: oldSession } = await createAdminClient()
      .from("player_sessions")
      .select("revoked_at")
      .eq("token_hash", hashCredential(oldToken))
      .maybeSingle();
    if (oldSession?.revoked_at) {
      return NextResponse.json({ error: "Your player session was removed by the host." }, { status: 403 });
    }
  }

  const token = randomBytes(32).toString("hex");
  const supabase = createAdminClient();
  const { data, error } = await supabase.rpc("crb_register_player", {
    p_room_code: normalizedCode,
    p_display_name: displayName,
    p_token_hash: hashCredential(token),
  });

  if (error) {
    const message = error.message.toLowerCase();
    const status = message.includes("room_not_found") ? 404 :
      message.includes("room_expired") ? 410 :
      message.includes("invalid_name") ? 400 :
      message.includes("room_full") ? 409 :
      message.includes("room_not_accepting_players") ? 409 :
      message.includes("duplicate key") ? 409 : 500;
    const errorText = status === 404 ? "That room code was not found." :
      status === 410 ? "This room has expired." :
      message.includes("room_full") ? "This room is full." :
      message.includes("room_not_accepting_players") ? "This game is no longer accepting players." :
      message.includes("duplicate key") ? "That name is already in this room." :
      "Unable to join this game. Please try again.";
    if (status === 500) console.error("Player registration failed:", error);
    return NextResponse.json({ error: errorText }, { status });
  }

  const registration = Array.isArray(data) ? data[0] : data;
  if (!registration?.player_id) {
    return NextResponse.json({ error: "Unable to join this game." }, { status: 500 });
  }

  const response = NextResponse.json({
    player: { id: registration.player_id, displayName, gameId: registration.game_id },
    redirectTo: `/room/${normalizedCode}`,
  }, { status: 201 });
  response.cookies.set({
    name: `crb_player_${normalizedCode}`,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: Math.floor(PLAYER_SESSION_TTL_MS / 1000),
  });
  return response;
}
