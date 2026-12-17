
import { NextRequest, NextResponse } from "next/server";
import {
  authorizeHost,
  PLAYER_LIMIT,
  MINIMUM_PLAYERS,
} from "../../../../../utils/multiplayer";
import { createAdminClient } from "../../../../../utils/supabase/admin";
import { getPublicAppUrl } from "../../../../../utils/app-url";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  context: RouteContext<"/api/games/[roomCode]/dashboard">
) {
  try {
    const { roomCode } = await context.params;

    const game = await authorizeHost(request, roomCode);

    if (!game) {
      return NextResponse.json(
        { error: "Host access denied. Your host session is unavailable." },
        { status: 401 }
      );
    }

    const supabase = createAdminClient();

    const [
      { data: players, error: playersError },
      { data: scores, error: scoresError },
      { data: publicState, error: stateError },
    ] = await Promise.all([
      supabase
        .from("players")
        .select("id, display_name, status, joined_at")
        .eq("game_id", game.id)
        .eq("status", "active")
        .order("joined_at"),

      supabase
        .from("player_scores")
        .select(
          "player_id, score, completed_squares, completed_lines, updated_at"
        )
        .eq("game_id", game.id)
        .order("score", { ascending: false }),

      supabase
        .from("game_public_state")
        .select("status, player_limit, minimum_players")
        .eq("game_id", game.id)
        .maybeSingle(),
    ]);

    if (playersError) throw playersError;
    if (scoresError) throw scoresError;
    if (stateError) throw stateError;

    return NextResponse.json({
      game: {
        id: game.id,
        title: game.title,
        roomCode: game.room_code,
        boardSize: game.board_size,
        status: publicState?.status ?? game.status,
      },
      players: players ?? [],
      scores: scores ?? [],
      playerLimit: publicState?.player_limit ?? PLAYER_LIMIT,
      minimumPlayers: publicState?.minimum_players ?? MINIMUM_PLAYERS,
      inviteUrl: `${getPublicAppUrl(request)}/join/${game.room_code}`,
    });
  } catch (error) {
    console.error("Host dashboard lookup failed:", error);

    return NextResponse.json(
      { error: "Unable to load the host dashboard." },
      { status: 500 }
    );
  }
}
