import { NextResponse } from "next/server";
import { deleteQuiz, getQuizById } from "@/lib/store";
import { extractClientIp, getAdminSession, summarizeUserAgent } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit-log";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const quiz = getQuizById(id);
  if (!quiz) {
    return NextResponse.json({ error: "Quiz não encontrado." }, { status: 404 });
  }
  return NextResponse.json({ quiz });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ip = extractClientIp(request);
  const userAgent = summarizeUserAgent(request);
  const session = await getAdminSession();
  const { id } = await context.params;

  if (!session) {
    recordAuditLog({
      action: "UNAUTHORIZED_QUIZ_ATTEMPT",
      actor: "visitante (sem login)",
      ip,
      userAgent,
      details: `Tentativa bloqueada de excluir o quiz "${id}" sem login de administrador.`,
      severity: "danger",
    });
    return NextResponse.json(
      { error: "Apenas administradores podem excluir quizzes." },
      { status: 401 }
    );
  }

  const existing = getQuizById(id);
  const ok = deleteQuiz(id);
  if (!ok) {
    return NextResponse.json({ error: "Quiz não encontrado." }, { status: 404 });
  }

  recordAuditLog({
    action: "QUIZ_DELETED",
    actor: session.username,
    ip,
    userAgent,
    details: `Excluiu o quiz "${existing?.title ?? id}".`,
    severity: "warning",
  });

  return NextResponse.json({ deleted: true });
}
