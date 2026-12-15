import { NextRequest, NextResponse } from "next/server";
import { authorizeHost } from "../../../../../../utils/multiplayer";
import { createAdminClient } from "../../../../../../utils/supabase/admin";
import { isSameOriginMutation } from "../../../../../../utils/request-security";

export const runtime = "nodejs";

export async function DELETE(
  request: NextRequest,
  context: RouteContext<"/api/games/[roomCode]/players/[playerId]">
) {
  if (!isSameOriginMutation(request)) return NextResponse.json({ error: "Request origin rejected." }, { status: 403 });
  const { roomCode, playerId } = await context.params;
  const host = await authorizeHost(request, roomCode);
  if (!host) return NextResponse.json({ error: "Host access denied." }, { status: 401 });
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(playerId)) {
    return NextResponse.json({ error: "Invalid player." }, { status: 400 });
  }

  const supabase = createAdminClient();
  const { error } = await supabase.rpc("crb_remove_player", { p_game_id: host.id, p_player_id: playerId });
  if (error) {
    const status = error.message.toLowerCase().includes("player_not_found") ? 404 : 500;
    if (status === 500) console.error("Player removal failed:", error);
    return NextResponse.json({ error: status === 404 ? "Player not found." : "Unable to remove this player." }, { status });
  }
  return NextResponse.json({ success: true });
}
