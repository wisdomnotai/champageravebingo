import { NextRequest, NextResponse } from "next/server";
import { authorizeHost, PLAYER_LIMIT, MINIMUM_PLAYERS } from "../../../../../utils/multiplayer";
import { createAdminClient } from "../../../../../utils/supabase/admin";
import { getPublicAppUrl } from "../../../../../utils/app-url";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  context: RouteContext<"/api/games/[roomCode]/dashboard">
) {
  const { roomCode } = await context.params;
  const game = await authorizeHost(request, roomCode);
  if (!game) return NextResponse.json({ error: "Host access denied." }, { status: 401 });

  try {
    const supabase = createAdminClient();
    const [{ data: players, error: playersError }, { data: scores, error: scoresError }] = await Promise.all([
      supabase.from("players").select("id, display_name, status, joined_at").eq("game_id", game.id).eq("status", "active").order("joined_at"),
      supabase.from("player_scores").select("player_id, score, completed_squares, completed_lines, updated_at").eq("game_id", game.id).order("score", { ascending: false }),
    ]);
    if (playersError) throw playersError;
    if (scoresError) throw scoresError;

    const { data: recoveryRecord, error: recoveryError } = await supabase
      .from("host_recovery")
      .select("game_id")
      .eq("game_id", game.id)
      .maybeSingle();
    if (recoveryError) throw recoveryError;

    const { data: initialPublicState, error: stateError } = await supabase
      .from("game_public_state")
      .select("status, player_limit, minimum_players")
      .eq("game_id", game.id)
      .maybeSingle();
    if (stateError) throw stateError;
    let publicState = initialPublicState;
    if (!publicState) {
      const initialized = await supabase
        .from("game_public_state")
        .insert({ game_id: game.id, status: game.status })
        .select("status, player_limit, minimum_players")
        .single();
      if (initialized.error) throw initialized.error;
      publicState = initialized.data;
    }

    return NextResponse.json({
      game: { id: game.id, title: game.title, roomCode: game.room_code, boardSize: game.board_size, status: publicState?.status ?? game.status },
      players: players ?? [],
      scores: scores ?? [],
      playerLimit: publicState?.player_limit ?? PLAYER_LIMIT,
      minimumPlayers: publicState?.minimum_players ?? MINIMUM_PLAYERS,
      recoveryAvailable: Boolean(recoveryRecord),
      inviteUrl: `${getPublicAppUrl(request)}/join/${game.room_code}`,
    });
  } catch (error) {
    console.error("Host dashboard lookup failed:", error);
    return NextResponse.json({ error: "Unable to load the host dashboard." }, { status: 500 });
  }
}
