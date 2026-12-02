import { notFound } from "next/navigation";
import { getQuizById } from "@/lib/store";
import { Navbar } from "@/components/Navbar";
import { Scene3DBackground } from "@/components/Scene3DBackground";
import { SoloQuizPlayer } from "@/components/SoloQuizPlayer";

export const dynamic = "force-dynamic";

export default async function PlaySoloPage({
  params,
}: {
  params: Promise<{ quizId: string }>;
}) {
  const { quizId } = await params;
  const quiz = getQuizById(quizId);

  if (!quiz) {
    notFound();
  }

  return (
    <div className="relative min-h-screen">
      <Scene3DBackground />
      <Navbar />
      <SoloQuizPlayer quiz={quiz} />
    </div>
  );
}
