import JoinRoom from "./JoinRoom";

export default async function JoinPage({ params }: PageProps<"/join/[roomCode]">) {
  const { roomCode } = await params;
  return <JoinRoom roomCode={roomCode} />;
}
