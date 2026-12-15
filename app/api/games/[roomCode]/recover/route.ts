import { randomBytes } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getRoom, hashCredential } from "../../../../../utils/multiplayer";
import { isSameOriginMutation } from "../../../../../utils/request-security";
import { createAdminClient } from "../../../../../utils/supabase/admin";

export const runtime = "nodejs";

export async function POST(request: NextRequest, context: RouteContext<"/api/games/[roomCode]/recover">) {
  if (!isSameOriginMutation(request)) return NextResponse.json({ error: "Request origin rejected." }, { status: 403 });
  const { roomCode } = await context.params;
  const game = await getRoom(roomCode);
  if (!game) return NextResponse.json({ error: "Room not found." }, { status: 404 });

  let body: { recoveryCode?: unknown };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const recoveryCode = typeof body.recoveryCode === "string" ? body.recoveryCode.trim().toUpperCase() : "";
  if (!/^[0-9A-F]{32}$/.test(recoveryCode)) {
    return NextResponse.json({ error: "Enter the 32-character recovery code." }, { status: 400 });
  }

  const hostToken = randomBytes(32).toString("hex");
  const nextRecoveryCode = randomBytes(16).toString("hex").toUpperCase();
  const supabase = createAdminClient();
  const { data: recovered, error } = await supabase.rpc("crb_recover_host", {
    p_game_id: game.id,
    p_recovery_hash: hashCredential(recoveryCode.toLowerCase()),
    p_new_host_hash: hashCredential(hostToken),
    p_new_recovery_hash: hashCredential(nextRecoveryCode.toLowerCase()),
  });
  if (error) {
    console.error("Host recovery failed:", error);
    return NextResponse.json({ error: "Host recovery is temporarily unavailable." }, { status: 503 });
  }
  if (recovered !== true) {
    return NextResponse.json({ error: "That recovery code is invalid, expired or temporarily locked." }, { status: 401 });
  }

  const response = NextResponse.json({ success: true, recoveryCode: nextRecoveryCode });
  response.cookies.set({
    name: `crb_host_${game.room_code}`,
    value: hostToken,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    expires: game.expires_at ? new Date(game.expires_at) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
  });
  return response;
}
