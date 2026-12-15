import { NextRequest, NextResponse } from "next/server";
import { authorizeHost } from "../../../../../utils/multiplayer";
import { createAdminClient } from "../../../../../utils/supabase/admin";
import { isSameOriginMutation } from "../../../../../utils/request-security";

export const runtime = "nodejs";

export async function POST(request: NextRequest, context: RouteContext<"/api/games/[roomCode]/complete">) {
  if (!isSameOriginMutation(request)) return NextResponse.json({ error: "Request origin rejected." }, { status: 403 });
  const { roomCode } = await context.params;
  const host = await authorizeHost(request, roomCode);
  if (!host) return NextResponse.json({ error: "Host access denied." }, { status: 401 });

  const { error } = await createAdminClient().rpc("crb_complete_game", { p_game_id: host.id });
  if (error) {
    console.error("Game completion failed:", error);
    return NextResponse.json({ error: "Unable to complete this game right now." }, { status: 409 });
  }
  return NextResponse.json({ success: true });
}
