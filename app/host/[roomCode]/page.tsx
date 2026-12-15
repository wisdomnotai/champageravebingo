import HostDashboard from "./HostDashboard";

export default async function HostDashboardPage({ params }: PageProps<"/host/[roomCode]">) {
  const { roomCode } = await params;
  return <HostDashboard roomCode={roomCode} />;
}
