import { NextRequest, NextResponse } from "next/server";
import { authorizePlayer, getRoom } from "../../../../../utils/multiplayer";
import { createAdminClient } from "../../../../../utils/supabase/admin";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  context: RouteContext<"/api/games/[roomCode]/me">
) {
  const { roomCode } = await context.params;
  const auth = await authorizePlayer(request, roomCode);
  if (!auth) return NextResponse.json({ error: "Your player session is invalid or has been removed." }, { status: 401 });

  const game = await getRoom(roomCode);
  if (!game || game.id !== auth.player.game_id) return NextResponse.json({ error: "Room not found." }, { status: 404 });

  const supabase = createAdminClient();
  const [{ data: squares, error: squaresError }, { data: publicState }, { data: score }] = await Promise.all([
    supabase.from("player_board_squares").select("position, bingo_item_id, completed_at").eq("player_id", auth.player.id).order("position"),
    supabase.from("game_public_state").select("status").eq("game_id", game.id).maybeSingle(),
    supabase.from("player_scores").select("score, completed_squares, completed_lines").eq("player_id", auth.player.id).maybeSingle(),
  ]);
  if (squaresError) {
    console.error("Player board lookup failed:", squaresError);
    return NextResponse.json({ error: "Unable to load your board." }, { status: 500 });
  }

  const itemIds = (squares ?? []).map((square) => square.bingo_item_id);
  const { data: items, error: itemsError } = await supabase.from("bingo_items").select("id, question_text").in("id", itemIds);
  if (itemsError) {
    console.error("Board question lookup failed:", itemsError);
    return NextResponse.json({ error: "Unable to load your board questions." }, { status: 500 });
  }
  const itemText = new Map((items ?? []).map((item) => [item.id, item.question_text]));

  return NextResponse.json({
    game: { id: game.id, title: game.title, roomCode: game.room_code, boardSize: game.board_size, status: publicState?.status ?? game.status },
    player: { id: auth.player.id, displayName: auth.player.display_name },
    board: (squares ?? []).map((square) => ({
      position: square.position,
      question: itemText.get(square.bingo_item_id) ?? "",
      completed: Boolean(square.completed_at),
    })),
    score: score ?? { score: 0, completed_squares: 0, completed_lines: 0 },
  });
}
