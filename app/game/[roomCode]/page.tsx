import GameBoard from "./GameBoard";

export default async function GamePage({ params }: PageProps<"/game/[roomCode]">) {
  const { roomCode } = await params;
  return <GameBoard roomCode={roomCode} />;
}
