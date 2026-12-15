import HostRecoveryForm from "./HostRecoveryForm";

export default async function HostRecoveryPage({ params }: PageProps<"/host/recover/[roomCode]">) {
  const { roomCode } = await params;
  return <HostRecoveryForm roomCode={roomCode} />;
}
