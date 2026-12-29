import { getRoom } from "../../../utils/multiplayer";
import RaffleGame from "./RaffleGame";
import TruthOrDareGame from "./TruthOrDareGame";
import GameBoard from "./GameBoard";

export default async function GamePage({ params }: { params: Promise<{ roomCode: string }> }) {
  const { roomCode } = await params;
  const code = roomCode.toUpperCase();
  const game = await getRoom(code);

  if (game?.game_type === "raffle") return <RaffleGame roomCode={code} />;
  if (game?.game_type === "truth_or_dare") return <TruthOrDareGame roomCode={code} />;
  if (game && game.game_type && game.game_type !== "bingo") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#170B3B] px-6 text-center text-[#FBF4E6]">
        <p className="text-2xl font-extrabold">This game is coming soon. Stay tuned!</p>
      </main>
    );
  }
  return <GameBoard roomCode={code} />;
}