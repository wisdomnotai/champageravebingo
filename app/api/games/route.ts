
import { NextRequest, NextResponse } from "next/server";
import { createHash, randomBytes } from "crypto";
import { createAdminClient } from "../../../utils/supabase/admin";

export const runtime = "nodejs";

const generateRoomCode = () => {
  return randomBytes(4).toString("hex").toUpperCase();
};

const generateHostToken = () => {
  return randomBytes(32).toString("hex");
};

const hashToken = (token: string) => {
  return createHash("sha256").update(token).digest("hex");
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const title =
      typeof body.title === "string" ? body.title.trim() : "";

    const boardSize = Number(body.boardSize);

    const questions = body.questions;

    if (title.length < 2 || title.length > 80) {
      return NextResponse.json(
        { error: "Game title must be between 2 and 80 characters." },
        { status: 400 }
      );
    }

    if (![3, 4, 5].includes(boardSize)) {
      return NextResponse.json(
        { error: "Invalid board size." },
        { status: 400 }
      );
    }

    const totalSquares = boardSize * boardSize;

    if (
      !Array.isArray(questions) ||
      questions.length !== totalSquares ||
      questions.some(
        (question) =>
          typeof question !== "string" ||
          question.trim().length === 0 ||
          question.trim().length > 200
      )
    ) {
      return NextResponse.json(
        {
          error: `Please provide exactly ${totalSquares} valid questions.`,
        },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();
    const hostToken = generateHostToken();
    const hostTokenHash = hashToken(hostToken);

    let game = null;
    let lastError = null;

    for (let attempt = 0; attempt < 5; attempt++) {
      const roomCode = generateRoomCode();

      const { data, error } = await supabase
        .from("games")
        .insert({
          title,
          room_code: roomCode,
          board_size: boardSize,
          status: "waiting",
          host_token_hash: hostTokenHash,
        })
        .select("id, title, room_code, board_size, status, expires_at")
        .single();

      if (!error) {
        game = data;
        break;
      }

      lastError = error;

      if (error.code !== "23505") {
        break;
      }
    }

    if (!game) {
      console.error("Game creation failed:", lastError);

      return NextResponse.json(
        { error: "Unable to create your game. Please try again." },
        { status: 500 }
      );
    }

    const bingoItems = questions.map(
      (question: string, index: number) => ({
        game_id: game.id,
        question_text: question.trim(),
        position: index,
      })
    );

    const { error: questionsError } = await supabase
      .from("bingo_items")
      .insert(bingoItems);

    if (questionsError) {
      console.error("Question creation failed:", questionsError);

      await supabase
        .from("games")
        .delete()
        .eq("id", game.id);

      return NextResponse.json(
        { error: "Unable to save game questions. Please try again." },
        { status: 500 }
      );
    }

    // The multiplayer migration is applied separately after schema review.
    // Keep creation working against the pre-migration schema if this table is absent.
    const { error: publicStateError } = await supabase
      .from("game_public_state")
      .upsert({ game_id: game.id, status: game.status, updated_at: new Date().toISOString() });
    if (publicStateError) {
      console.warn("Multiplayer state was not initialized; apply the reviewed migration to enable multiplayer.");
    }

    const response = NextResponse.json(
      {
        success: true,
        game: {
          id: game.id,
          title: game.title,
          roomCode: game.room_code,
          boardSize: game.board_size,
          status: game.status,
          expiresAt: game.expires_at,
        },
      },
      { status: 201 }
    );

    response.cookies.set({
      name: `crb_host_${game.room_code}`,
      value: hostToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      expires: new Date(game.expires_at),
    });

    return response;
  } catch (error) {
    console.error("Unexpected game creation error:", error);

    return NextResponse.json(
      { error: "Something went wrong while creating your game." },
      { status: 500 }
    );
  }
}
