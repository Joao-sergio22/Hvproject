import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getQuizById, listQuizzes, saveQuiz } from "@/lib/store";
import { extractClientIp, getAdminSession, summarizeUserAgent } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit-log";
import type { Quiz } from "@/types/quiz";

export async function GET() {
  return NextResponse.json({ quizzes: listQuizzes() });
}

export async function POST(request: Request) {
  const ip = extractClientIp(request);
  const userAgent = summarizeUserAgent(request);
  const session = await getAdminSession();

  if (!session) {
    recordAuditLog({
      action: "UNAUTHORIZED_QUIZ_ATTEMPT",
      actor: "visitante (sem login)",
      ip,
      userAgent,
      details: "Tentativa bloqueada de criar/editar bloco de perguntas sem login de administrador.",
      severity: "danger",
    });
    return NextResponse.json(
      { error: "Apenas administradores autenticados podem criar ou editar quizzes." },
      { status: 401 }
    );
  }

  try {
    const body = (await request.json()) as Partial<Quiz>;

    if (!body.title?.trim()) {
      return NextResponse.json(
        { error: "Informe um título para o quiz." },
        { status: 400 }
      );
    }

    if (!Array.isArray(body.questions) || body.questions.length === 0) {
      return NextResponse.json(
        { error: "Adicione pelo menos 1 pergunta ao quiz." },
        { status: 400 }
      );
    }

    const sanitizedQuestions = body.questions.map((q, idx) => ({
      id: q.id || `q-${idx + 1}-${crypto.randomBytes(3).toString("hex")}`,
      text: (q.text ?? "").trim(),
      type: q.type === "true_false" ? ("true_false" as const) : ("multiple_choice" as const),
      options:
        q.type === "true_false"
          ? ["Verdadeiro", "Falso"]
          : (q.options ?? ["", "", "", ""]).slice(0, 4).map((o) => o.trim()),
      correctIndex: Math.max(0, Math.min(q.correctIndex ?? 0, q.type === "true_false" ? 1 : 3)),
      timeLimit: [10, 15, 20, 30].includes(Number(q.timeLimit))
        ? Number(q.timeLimit)
        : 20,
      pointsMultiplier: q.pointsMultiplier === 2 ? (2 as const) : (1 as const),
      explanation: q.explanation?.trim() || undefined,
    }));

    const hasInvalid = sanitizedQuestions.some(
      (q) => !q.text || q.options.some((opt) => !opt)
    );
    if (hasInvalid) {
      return NextResponse.json(
        { error: "Preencha o enunciado e todas as alternativas de cada pergunta." },
        { status: 400 }
      );
    }

    const quiz: Quiz = {
      id: body.id?.trim() || `quiz-${crypto.randomBytes(4).toString("hex")}`,
      title: body.title.trim(),
      description:
        body.description?.trim() ||
        "Quiz personalizado criado pela equipe do CETI Helvídio Nunes.",
      category: body.category || "Personalizado",
      difficulty: body.difficulty || "Médio",
      accentColor: body.accentColor || "#7C3AED",
      icon: body.icon || "🎯",
      plays: typeof body.plays === "number" ? body.plays : 0,
      createdBy: body.createdBy?.trim() || "Professor CETI Helvídio Nunes",
      createdAt: body.createdAt || new Date().toISOString(),
      questions: sanitizedQuestions,
    };

    const isEdit = Boolean(body.id && getQuizById(body.id));
    const saved = saveQuiz(quiz);

    recordAuditLog({
      action: isEdit ? "QUIZ_UPDATED" : "QUIZ_CREATED",
      actor: session.username,
      ip,
      userAgent,
      details: `${isEdit ? "Atualizou" : "Criou"} o quiz "${saved.title}" (${saved.questions.length} perguntas).`,
      severity: "success",
    });

    return NextResponse.json({ quiz: saved }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Erro ao salvar o quiz." },
      { status: 500 }
    );
  }
}
