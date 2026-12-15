import RoomLeaderboard from "./RoomLeaderboard";

export default async function RoomLeaderboardPage({ params }: PageProps<"/leaderboard/[roomCode]">) {
  const { roomCode } = await params;
  return <RoomLeaderboard roomCode={roomCode} />;
}
