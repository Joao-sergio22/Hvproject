import { getQuizById } from "@/lib/store";
import { getAdminSession } from "@/lib/auth";
import { Navbar } from "@/components/Navbar";
import { Scene3DBackground } from "@/components/Scene3DBackground";
import { QuizCreatorClient } from "@/components/QuizCreatorClient";
import { AdminLoginForm } from "@/components/AdminLoginForm";

export const dynamic = "force-dynamic";

export default async function CreateQuizPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const session = await getAdminSession();
  const { edit } = await searchParams;
  const initialQuiz = edit ? getQuizById(edit) ?? null : null;

  return (
    <div className="relative min-h-screen">
      <Scene3DBackground />
      <Navbar />
      {session ? (
        <QuizCreatorClient initialQuiz={initialQuiz} />
      ) : (
        <main className="px-4 py-14">
          <AdminLoginForm
            redirectTo={edit ? `/create?edit=${encodeURIComponent(edit)}` : "/create"}
            heading="Estúdio Restrito ao Admin"
            subtitle="A criação e edição de novos blocos de perguntas é exclusiva para administradores do CETI Helvídio Nunes."
          />
        </main>
      )}
    </div>
  );
}
