import { listQuizzes, getLeaderboard } from "@/lib/store";
import { getAdminSession } from "@/lib/auth";
import { HomeHubClient } from "@/components/HomeHubClient";
import { Navbar } from "@/components/Navbar";
import { Scene3DBackground } from "@/components/Scene3DBackground";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [quizzes, leaderboard, session] = await Promise.all([
    Promise.resolve(listQuizzes()),
    Promise.resolve(getLeaderboard(10)),
    getAdminSession(),
  ]);

  return (
    <div className="relative min-h-screen">
      <Scene3DBackground />
      <Navbar />
      <HomeHubClient
        initialQuizzes={quizzes}
        initialLeaderboard={leaderboard}
        isAdmin={Boolean(session)}
      />
    </div>
  );
}
