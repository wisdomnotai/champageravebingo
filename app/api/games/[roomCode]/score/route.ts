import { NextRequest, NextResponse } from "next/server";
import { authorizePlayer } from "../../../../../utils/multiplayer";
import { createAdminClient } from "../../../../../utils/supabase/admin";
import { isSameOriginMutation } from "../../../../../utils/request-security";

export const runtime = "nodejs";

export async function POST(
  request: NextRequest,
  context: RouteContext<"/api/games/[roomCode]/score">
) {
  if (!isSameOriginMutation(request)) return NextResponse.json({ error: "Request origin rejected." }, { status: 403 });
  const { roomCode } = await context.params;
  const auth = await authorizePlayer(request, roomCode);
  if (!auth) return NextResponse.json({ error: "Your player session is invalid or has been removed." }, { status: 401 });

  let body: { position?: unknown };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!Number.isInteger(body.position) || (body.position as number) < 0 || (body.position as number) >= 25) {
    return NextResponse.json({ error: "Invalid square position." }, { status: 400 });
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase.rpc("crb_mark_square", {
    p_token_hash: auth.tokenHash,
    p_position: body.position,
  });
  if (error) {
    const message = error.message.toLowerCase();
    const removed = message.includes("player_removed");
    const status = removed || message.includes("session_invalid") ? 401 : message.includes("not_in_progress") ? 409 : 400;
    return NextResponse.json({ error: removed ? "You were removed from this game." : "Unable to mark that square." }, { status });
  }
  const score = Array.isArray(data) ? data[0] : data;
  return NextResponse.json({ score });
}
