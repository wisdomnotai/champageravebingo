import { NextResponse } from "next/server";
import { createAdminClient } from "../../../../utils/supabase/admin";
import { getRoom } from "../../../../utils/multiplayer";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: RouteContext<"/api/games/[roomCode]">
) {
  try {
    const { roomCode } = await context.params;
    const game = await getRoom(roomCode);
    if (!game) return NextResponse.json({ error: "Room not found." }, { status: 404 });

    const supabase = createAdminClient();
    const [{ data: publicState, error: stateError }, { data: players, error: playersError }, { data: scores, error: scoresError }] =
      await Promise.all([
        supabase.from("game_public_state").select("status, player_limit, minimum_players").eq("game_id", game.id).maybeSingle(),
        supabase.from("players").select("id, display_name, avatar, status, joined_at").eq("game_id", game.id).eq("status", "active").order("joined_at"),
        supabase.from("player_scores").select("player_id, score, completed_squares, completed_lines, updated_at").eq("game_id", game.id).order("score", { ascending: false }),
      ]);

    if (stateError || playersError || scoresError) throw stateError ?? playersError ?? scoresError;
    return NextResponse.json({
      game: {
        id: game.id, title: game.title, roomCode: game.room_code, boardSize: game.board_size,
        gameType: game.game_type ?? "bingo", status: publicState?.status ?? game.status,
      },
      players: players ?? [],
      scores: scores ?? [],
      playerLimit: publicState?.player_limit ?? 50,
      minimumPlayers: publicState?.minimum_players ?? 2,
    });
  } catch (error) {
    console.error("Public game lookup failed:", error);
    return NextResponse.json({ error: "Unable to load this game right now." }, { status: 500 });
  }
}