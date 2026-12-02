import { Navbar } from "@/components/Navbar";
import { Scene3DBackground } from "@/components/Scene3DBackground";
import { HostRoomClient } from "@/components/HostRoomClient";

export default async function HostRoomPage({
  params,
}: {
  params: Promise<{ pin: string }>;
}) {
  const { pin } = await params;

  return (
    <div className="relative min-h-screen">
      <Scene3DBackground />
      <Navbar />
      <HostRoomClient pin={pin} />
    </div>
  );
}
