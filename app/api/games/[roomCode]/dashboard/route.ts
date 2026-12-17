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
        { error: "Host access denied." },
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
        .select("*")
        .eq("game_id", game.id),

      supabase
        .from("player_scores")
        .select("*")
        .eq("game_id", game.id)
        .order("score", { ascending: false }),

      supabase
        .from("game_public_state")
        .select("status, player_limit, minimum_players")
        .eq("game_id", game.id)
        .maybeSingle(),
    ]);

    if (playersError) {
      console.error("Players query error:", playersError);
      throw playersError;
    }

    if (scoresError) {
      console.error("Scores query error:", scoresError);
      throw scoresError;
    }

    if (stateError) {
      console.error("Public state query error:", stateError);
      throw stateError;
    }

    const activePlayers = (players ?? []).filter(
      (player) => player.status === "active"
    );

    return NextResponse.json({
      game: {
        id: game.id,
        title: game.title,
        roomCode: game.room_code,
        boardSize: game.board_size,
        status: publicState?.status ?? game.status,
      },
      players: activePlayers,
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