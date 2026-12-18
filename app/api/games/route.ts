import { NextRequest, NextResponse } from "next/server";
import { createHash, randomBytes } from "crypto";
import { createAdminClient } from "../../../utils/supabase/admin";
import { isSameOriginMutation } from "../../../utils/request-security";

export const runtime = "nodejs";

const GAME_TYPES = ["bingo", "raffle", "quiz", "truth_or_dare"] as const;
const KINDS: Record<string, string[]> = { bingo: [], raffle: ["prize"], quiz: [], truth_or_dare: ["truth", "dare"] };
const MONTH_MS = 30 * 24 * 60 * 60 * 1000;
const sha = (value: string) => createHash("sha256").update(value).digest("hex");
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(request: NextRequest) {
  if (!isSameOriginMutation(request)) return bad("Request origin rejected.", 403);
  try {
    const body = await request.json();
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const gameType = body.gameType ?? "bingo";
    if (title.length < 2 || title.length > 80) return bad("Room name must be between 2 and 80 characters.");
    if (!GAME_TYPES.includes(gameType)) return bad("Unknown game type.");

    const isBingo = gameType === "bingo";
    const boardSize = isBingo ? Number(body.boardSize) : 3; // non-bingo rooms keep a placeholder board size
    if (isBingo) {
      const q = body.questions;
      if (![3, 4, 5].includes(boardSize)) return bad("Invalid board size.");
      if (!Array.isArray(q) || q.length !== boardSize ** 2 ||
        q.some((x) => typeof x !== "string" || !x.trim() || x.trim().length > 200)) {
        return bad(`Please provide exactly ${boardSize ** 2} valid statements.`);
      }
    }

    const items: { kind: string; body: string }[] = isBingo ? [] : Array.isArray(body.items) ? body.items : [];
    if (items.length > 100 || items.some((i) =>
      !KINDS[gameType].includes(i?.kind) || typeof i.body !== "string" || !i.body.trim() || i.body.trim().length > 300)) {
      return bad("Some of your cards are invalid.");
    }

    const supabase = createAdminClient();
    const hostToken = randomBytes(32).toString("hex");
    const recoveryCode = randomBytes(16).toString("hex").toUpperCase();

    let game = null;
    let lastError = null;
    for (let attempt = 0; attempt < 5 && !game; attempt++) {
      const { data, error } = await supabase
        .from("games")
        .insert({
          title, room_code: randomBytes(4).toString("hex").toUpperCase(), board_size: boardSize,
          status: "waiting", host_token_hash: sha(hostToken), game_type: gameType,
        })
        .select("id, title, room_code, board_size, status, expires_at, game_type")
        .single();
      if (!error) game = data;
      else { lastError = error; if (error.code !== "23505") break; }
    }
    if (!game) {
      console.error("Game creation failed:", lastError);
      return bad("Unable to create your room. Please try again.", 500);
    }

    const rollback = async (message: string, cause: unknown) => {
      console.error(message, cause);
      await supabase.from("games").delete().eq("id", game.id);
      return bad(`${message} Please try again.`, 500);
    };

    if (isBingo) {
      const { error } = await supabase.from("bingo_items").insert(
        body.questions.map((q: string, position: number) => ({ game_id: game.id, question_text: q.trim(), position })));
      if (error) return rollback("Unable to save your statements.", error);
    } else if (items.length) {
      const counts: Record<string, number> = {};
      const { error } = await supabase.from("game_content").insert(items.map((i) => {
        counts[i.kind] = (counts[i.kind] ?? -1) + 1;
        return { game_id: game.id, kind: i.kind, body: i.body.trim(), position: counts[i.kind] };
      }));
      if (error) return rollback("Unable to save your cards.", error);
    }

    const { error: stateError } = await supabase
      .from("game_public_state")
      .upsert({ game_id: game.id, status: game.status, updated_at: new Date().toISOString() });
    if (stateError) console.warn("Apply the multiplayer migrations to enable joining.", stateError.message);

    const expires = game.expires_at ?? new Date(Date.now() + MONTH_MS).toISOString();
    const { error: recoveryError } = await supabase.from("host_recovery")
      .insert({ game_id: game.id, token_hash: sha(recoveryCode.toLowerCase()), expires_at: expires });

    const response = NextResponse.json({
      success: true,
      game: {
        id: game.id, title: game.title, roomCode: game.room_code, boardSize: game.board_size,
        status: game.status, gameType: game.game_type, expiresAt: game.expires_at,
      },
      recoveryCode: recoveryError ? null : recoveryCode,
    }, { status: 201 });

    response.cookies.set({
      name: `crb_host_${game.room_code}`, value: hostToken, httpOnly: true,
      secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", expires: new Date(expires),
    });
    return response;
  } catch (error) {
    console.error("Unexpected game creation error:", error);
    return bad("Something went wrong while creating your room.", 500);
  }
}