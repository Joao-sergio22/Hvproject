import { NextResponse } from "next/server";
import { addLeaderboardEntry, getLeaderboard, getQuizById } from "@/lib/store";
import { validateBrazilianName } from "@/lib/name-guardrail";
import { extractClientIp, summarizeUserAgent } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit-log";

export async function GET() {
  return NextResponse.json({ leaderboard: getLeaderboard(20) });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      playerName?: string;
      avatar?: string;
      quizId?: string;
      score?: number;
      correctCount?: number;
      totalQuestions?: number;
      mode?: "solo" | "live";
    };

    const validation = await validateBrazilianName(body.playerName ?? "", {
      useIbgeApi: true,
    });
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.reason || "Nome inválido." },
        { status: 400 }
      );
    }

    const quiz = body.quizId ? getQuizById(body.quizId) : undefined;
    const entry = addLeaderboardEntry({
      playerName: validation.normalizedName,
      avatar: body.avatar || "🎓",
      quizId: quiz?.id ?? body.quizId ?? "unknown",
      quizTitle: quiz?.title ?? "Quiz CETI Helvídio Nunes",
      score: Math.max(0, Math.round(Number(body.score) || 0)),
      correctCount: Math.max(0, Math.round(Number(body.correctCount) || 0)),
      totalQuestions: Math.max(1, Math.round(Number(body.totalQuestions) || 1)),
      mode: body.mode === "live" ? "live" : "solo",
    });

    recordAuditLog({
      action: "SCORE_RECORDED",
      actor: validation.normalizedName,
      ip: extractClientIp(request),
      userAgent: summarizeUserAgent(request),
      details: `Concluiu "${entry.quizTitle}" com ${entry.score.toLocaleString("pt-BR")} pts (${entry.correctCount}/${entry.totalQuestions} acertos).`,
      severity: "success",
    });

    return NextResponse.json({ entry }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Erro ao registrar pontuação." },
      { status: 500 }
    );
  }
}
