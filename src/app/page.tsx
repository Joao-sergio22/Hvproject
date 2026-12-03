import { CareerQuizClient } from "@/components/CareerQuizClient";
import { Navbar } from "@/components/Navbar";
import { Scene3DBackground } from "@/components/Scene3DBackground";

// Só aceita caminhos internos (evita redirecionamento para sites externos)
function safeNext(value: string | string[] | undefined): string {
  const v = Array.isArray(value) ? value[0] : value;
  if (v && v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\")) {
    return v;
  }
  return "/quizzes";
}

export default async function CareerQuizPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  return (
    <div className="relative min-h-dvh">
      <Scene3DBackground />
      <Navbar />
      <CareerQuizClient nextPath={safeNext(next)} />
    </div>
  );
}
