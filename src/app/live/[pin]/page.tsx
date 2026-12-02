import { Navbar } from "@/components/Navbar";
import { Scene3DBackground } from "@/components/Scene3DBackground";
import { LivePlayerClient } from "@/components/LivePlayerClient";

export default async function LivePlayerPage({
  params,
}: {
  params: Promise<{ pin: string }>;
}) {
  const { pin } = await params;

  return (
    <div className="relative min-h-screen">
      <Scene3DBackground />
      <Navbar />
      <LivePlayerClient pin={pin} />
    </div>
  );
}
