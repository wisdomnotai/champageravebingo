import { NextRequest, NextResponse } from "next/server";
import { authorizeHost, MINIMUM_PLAYERS } from "../../../../../utils/multiplayer";
import { createAdminClient } from "../../../../../utils/supabase/admin";
import { isSameOriginMutation } from "../../../../../utils/request-security";

export const runtime = "nodejs";

export async function POST(
  request: NextRequest,
  context: RouteContext<"/api/games/[roomCode]/start">
) {
  if (!isSameOriginMutation(request)) return NextResponse.json({ error: "Request origin rejected." }, { status: 403 });
  const { roomCode } = await context.params;
  const host = await authorizeHost(request, roomCode);
  if (!host) return NextResponse.json({ error: "Host access denied." }, { status: 401 });

  const supabase = createAdminClient();
  const [{ count, error: countError }, { data: state, error: stateError }] = await Promise.all([
    supabase.from("players").select("id", { count: "exact", head: true }).eq("game_id", host.id).eq("status", "active"),
    supabase.from("game_public_state").select("minimum_players").eq("game_id", host.id).maybeSingle(),
  ]);
  if (countError || stateError) {
    console.error("Player count failed:", countError);
    return NextResponse.json({ error: "Unable to verify players." }, { status: 500 });
  }
  const minimumPlayers = state?.minimum_players ?? MINIMUM_PLAYERS;
  if ((count ?? 0) < minimumPlayers) {
    return NextResponse.json({ error: `At least ${minimumPlayers} players must join before starting.` }, { status: 409 });
  }

  const { error } = await supabase.rpc("crb_start_game", { p_game_id: host.id });
  if (error) {
    console.error("Game start failed:", error);
    return NextResponse.json({ error: "Unable to start the game. Refresh and try again." }, { status: 409 });
  }
  return NextResponse.json({ success: true, redirectTo: `/game/${host.room_code}` });
}
