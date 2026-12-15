import WaitingRoom from "./WaitingRoom";

export default async function RoomPage({ params }: PageProps<"/room/[roomCode]">) {
  const { roomCode } = await params;
  return <WaitingRoom roomCode={roomCode} />;
}
