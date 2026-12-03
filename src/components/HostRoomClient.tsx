"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import confetti from "canvas-confetti";
import {
  Users,
  Play,
  ArrowRight,
  Trophy,
  Clock,
  Copy,
  Check,
  ShieldCheck,
  Home,
  Loader2,
} from "lucide-react";
import { ANSWER_STYLES } from "@/lib/quiz-ui";
import { soundEngine } from "@/lib/sound-engine";

interface HostRoomState {
  pin: string;
  quizId: string;
  quizTitle: string;
  status: "lobby" | "question" | "reveal" | "leaderboard" | "finished";
  currentQuestionIndex: number;
  totalQuestions: number;
  questionStartedAt: number | null;
  answeredCount: number;
  totalPlayers: number;
  optionCounts: number[];
  currentQuestion: {
    id: string;
    text: string;
    type: "multiple_choice" | "true_false";
    options: string[];
    timeLimit: number;
    pointsMultiplier: 1 | 2;
    correctIndex: number | null;
    explanation?: string;
  } | null;
  players: Array<{
    id: string;
    name: string;
    avatar: string;
    score: number;
    streak: number;
    correctCount: number;
    hasAnsweredCurrent: boolean;
  }>;
}

export function HostRoomClient({ pin }: { pin: string }) {
  const [room, setRoom] = useState<HostRoomState | null>(null);
  const [hostToken, setHostToken] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(20);
  const [copied, setCopied] = useState(false);
  const [advancing, setAdvancing] = useState(false);

  useEffect(() => {
    const token = sessionStorage.getItem(`hostToken:${pin}`);
    setHostToken(token);
  }, [pin]);

  useEffect(() => {
    if (!hostToken) return;
    let closed = false;

    const applyRoom = (parsed: HostRoomState) => {
      if (closed) return;
      setRoom((prev) => {
        if (prev?.status !== "finished" && parsed.status === "finished") {
          soundEngine.fanfare();
          try {
            confetti({ particleCount: 140, spread: 90, origin: { y: 0.6 } });
          } catch {
            // ignore
          }
        }
        return parsed;
      });
    };

    const pollRoom = async () => {
      try {
        const res = await fetch(
          `/api/rooms/${pin}?hostToken=${encodeURIComponent(hostToken)}`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const data = (await res.json()) as { room?: HostRoomState };
        if (data.room) applyRoom(data.room);
      } catch {
        // ignore
      }
    };

    const es = new EventSource(
      `/api/rooms/${pin}/stream?hostToken=${encodeURIComponent(hostToken)}`
    );
    es.onmessage = (event) => {
      try {
        applyRoom(JSON.parse(event.data) as HostRoomState);
      } catch {
        // ignore
      }
    };
    es.onerror = () => {
      pollRoom();
    };

    const pollInterval = setInterval(pollRoom, 1500);
    return () => {
      closed = true;
      es.close();
      clearInterval(pollInterval);
    };
  }, [pin, hostToken]);

  const sendAction = useCallback(
    async (action: "start" | "reveal" | "leaderboard" | "next" | "finish") => {
      if (!hostToken || advancing) return;
      soundEngine.click();
      setAdvancing(true);
      try {
        const res = await fetch(`/api/rooms/${pin}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "advance",
            hostToken,
            action,
          }),
        });
        const data = (await res.json()) as { room?: HostRoomState };
        if (data.room) setRoom(data.room);
      } finally {
        setAdvancing(false);
      }
    },
    [hostToken, pin, advancing]
  );

  // Auto-reveal as soon as all connected players have answered
  useEffect(() => {
    if (
      room &&
      room.status === "question" &&
      room.totalPlayers > 0 &&
      room.answeredCount >= room.totalPlayers
    ) {
      sendAction("reveal");
    }
  }, [room?.status, room?.totalPlayers, room?.answeredCount, sendAction]);

  // Host question timer synced to questionStartedAt
  useEffect(() => {
    if (!room || room.status !== "question" || !room.currentQuestion) return;
    const startedAt = room.questionStartedAt ?? Date.now();
    const limit = room.currentQuestion.timeLimit;

    const update = () => {
      const elapsedSec = Math.floor((Date.now() - startedAt) / 1000);
      const remaining = Math.max(0, limit - elapsedSec);
      setTimeLeft(remaining);
      if (remaining === 0) {
        sendAction("reveal");
      }
    };

    update();
    const interval = setInterval(update, 500);
    return () => clearInterval(interval);
  }, [room?.status, room?.currentQuestionIndex, room?.questionStartedAt, room?.currentQuestion, sendAction]);

  const copyPin = () => {
    navigator.clipboard?.writeText(pin).catch(() => {});
    setCopied(true);
    soundEngine.click();
    setTimeout(() => setCopied(false), 1800);
  };

  if (!hostToken) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="surface-card rounded-3xl p-8">
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-slate-900">
            Sessão de Anfitrião não encontrada
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Abra uma nova sala ao vivo a partir do Portal CETI Helvídio Nunes.
          </p>
          <Link
            href="/quizzes"
            className="btn-tactile mt-6 inline-flex items-center gap-2 rounded-2xl bg-[#46178F] px-6 py-3 text-sm font-extrabold text-white"
          >
            Voltar ao Início
          </Link>
        </div>
      </main>
    );
  }

  if (!room) {
    return (
      <main className="flex min-h-[70vh] flex-col items-center justify-center gap-3 text-slate-600">
        <Loader2 className="h-8 w-8 animate-spin text-[#46178F]" />
        <p className="text-sm font-bold">Preparando telão da sala {pin}...</p>
      </main>
    );
  }

  // LOBBY SCREEN (PROJECTOR)
  if (room.status === "lobby") {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10">
        <div className="surface-card rounded-3xl p-8 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-800">
            <ShieldCheck className="h-4 w-4" />
            Guardrail IBGE Ativo • Apenas Nomes Reais Brasileiros
          </span>

          <h1 className="mt-4 font-[family-name:var(--font-display)] text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {room.quizTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Acesse <strong className="text-slate-900">/join</strong> no celular e digite o PIN abaixo:
          </p>

          <div className="mt-6 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <div className="rounded-3xl border-4 border-[#46178F] bg-slate-900 px-10 py-5 shadow-xl">
              <span className="block text-xs font-extrabold uppercase tracking-widest text-amber-300">
                PIN DA SALA
              </span>
              <span className="font-[family-name:var(--font-display)] text-5xl font-black tracking-[0.2em] text-white sm:text-6xl">
                {room.pin}
              </span>
            </div>

            <button
              type="button"
              onClick={copyPin}
              className="btn-tactile flex items-center gap-2 rounded-2xl border-2 border-slate-200 bg-white px-5 py-4 text-sm font-extrabold text-slate-800"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-[#26890C]" /> Copiado!
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" /> Copiar PIN
                </>
              )}
            </button>
          </div>

          {/* Connected Players */}
          <div className="mt-10">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-slate-100 pb-4">
              <span className="flex items-center gap-2 text-sm font-extrabold text-slate-800">
                <Users className="h-4 w-4 text-[#1368CE]" />
                Alunos Conectados ({room.players.length})
              </span>
              <button
                type="button"
                onClick={() => sendAction("start")}
                disabled={advancing}
                className="btn-tactile flex items-center gap-2 rounded-2xl bg-[#26890C] px-7 py-3 text-sm font-extrabold text-white disabled:opacity-60"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Iniciar Quiz ({room.totalQuestions} perguntas)</span>
              </button>
            </div>

            {room.players.length === 0 ? (
              <div className="py-12 text-slate-500">
                <p className="text-base font-bold text-slate-700">
                  Aguardando alunos visitantes entrarem com o PIN...
                </p>
                <p className="mt-1 text-xs">
                  Dica: abra{" "}
                  <Link
                    href={`/join?pin=${room.pin}`}
                    target="_blank"
                    className="font-extrabold text-[#46178F] underline"
                  >
                    /join?pin={room.pin}
                  </Link>{" "}
                  em outra aba ou no celular para testar ao vivo!
                </p>
              </div>
            ) : (
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                {room.players.map((p) => (
                  <div
                    key={p.id}
                    className="animate-pop-in flex items-center gap-2 rounded-2xl border-2 border-slate-200 bg-slate-50 px-4 py-2.5 text-base font-extrabold text-slate-900 shadow-sm"
                  >
                    <span className="text-xl">{p.avatar}</span>
                    <span>{p.name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    );
  }

  // QUESTION & REVEAL (PROJECTOR)
  if (
    (room.status === "question" || room.status === "reveal") &&
    room.currentQuestion
  ) {
    const q = room.currentQuestion;
    const maxCount = Math.max(1, ...room.optionCounts);

    return (
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <span className="rounded-full border-2 border-slate-200 bg-white px-4 py-2 text-sm font-extrabold text-slate-800">
            PIN {room.pin} • Pergunta {room.currentQuestionIndex + 1} de{" "}
            {room.totalQuestions}
          </span>

          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 rounded-full bg-blue-100 px-4 py-2 text-sm font-extrabold text-blue-900">
              <Users className="h-4 w-4" />
              {room.answeredCount}/{room.totalPlayers} responderam
            </span>

            {room.status === "question" ? (
              <span
                className={`flex items-center gap-1.5 rounded-full px-5 py-2 font-[family-name:var(--font-display)] text-lg font-black text-white ${
                  timeLeft <= 5 ? "animate-pulse bg-[#E21B3C]" : "bg-[#46178F]"
                }`}
              >
                <Clock className="h-5 w-5" />
                {timeLeft}s
              </span>
            ) : null}
          </div>
        </div>

        <div className="surface-card rounded-3xl p-5 text-center sm:p-8">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-slate-900 dark:text-white sm:text-4xl">
            {q.text}
          </h2>
        </div>

        {/* Reveal Bar Chart */}
        {room.status === "reveal" ? (
          <div className="surface-card animate-pop-in mt-6 rounded-3xl p-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {q.options.map((_, idx) => {
                const style = ANSWER_STYLES[idx % ANSWER_STYLES.length];
                const count = room.optionCounts[idx] ?? 0;
                const heightPct = Math.max(12, Math.round((count / maxCount) * 100));
                const isRight = idx === q.correctIndex;
                return (
                  <div key={idx} className="flex flex-col items-center">
                    <span className="mb-2 text-sm font-extrabold text-slate-900">
                      {count} {isRight ? "✓" : ""}
                    </span>
                    <div className="flex h-28 w-full items-end rounded-xl bg-slate-100 p-2">
                      <div
                        className={`w-full rounded-lg transition-all duration-500 ${style.bar} ${
                          isRight ? "ring-2 ring-slate-900" : "opacity-55"
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="mt-2 text-sm font-black text-slate-700">
                      {style.shape}
                    </span>
                  </div>
                );
              })}
            </div>
            {q.explanation ? (
              <p className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center text-sm font-medium text-slate-800">
                💡 {q.explanation}
              </p>
            ) : null}
          </div>
        ) : null}

        {/* Host instruction banner */}
        {room.status === "question" ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-violet-200 bg-violet-50 px-4 py-3 text-xs text-slate-800">
            <span>
              📺 <strong>Modo Telão (Anfitrião):</strong> os alunos respondem
              pelo celular em <strong>/join</strong> usando o PIN{" "}
              <strong>{room.pin}</strong>.
            </span>
            {room.totalPlayers === 0 ? (
              <Link
                href={`/play/${room.quizId}`}
                className="rounded-lg bg-[#26890C] px-3 py-1.5 font-extrabold text-white"
              >
                Quer responder aqui? Ir para Modo Solo →
              </Link>
            ) : null}
          </div>
        ) : null}

        {/* Answer Options Display */}
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {q.options.map((opt, idx) => {
            const style = ANSWER_STYLES[idx % ANSWER_STYLES.length];
            const isRight = room.status === "reveal" && idx === q.correctIndex;
            const dimmed = room.status === "reveal" && idx !== q.correctIndex;

            return (
              <div
                key={idx}
                className={`flex min-h-24 items-center gap-4 rounded-2xl border ${style.bg} ${style.border} p-5 text-white transition-all ${
                  isRight ? "ring-4 ring-slate-900 scale-[1.01]" : ""
                } ${dimmed ? "opacity-35" : ""}`}
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-black/25 text-2xl font-black">
                  {style.shape}
                </span>
                <span className="text-lg font-extrabold">{opt}</span>
              </div>
            );
          })}
        </div>

        {/* Host Controls */}
        <div className="mt-6 flex justify-end gap-3">
          {room.status === "question" ? (
            <button
              type="button"
              onClick={() => sendAction("reveal")}
              className="btn-tactile rounded-2xl bg-slate-900 px-6 py-3.5 text-sm font-extrabold text-white"
            >
              Encerrar Tempo e Revelar
            </button>
          ) : (
            <button
              type="button"
              onClick={() => sendAction("next")}
              className="btn-tactile flex items-center gap-2 rounded-2xl bg-[#26890C] px-7 py-3.5 text-sm font-extrabold text-white"
            >
              <span>
                {room.currentQuestionIndex + 1 >= room.totalQuestions
                  ? "Mostrar Pódio Final"
                  : "Próxima Pergunta"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </main>
    );
  }

  // PODIUM / FINISHED
  const top3 = room.players.slice(0, 3);
  return (
    <main className="mx-auto max-w-4xl px-4 py-12 text-center">
      <div className="surface-card animate-pop-in rounded-3xl p-8">
        <Trophy className="mx-auto h-16 w-16 text-amber-500" />
        <h1 className="mt-4 font-[family-name:var(--font-display)] text-4xl font-black text-slate-900">
          Pódio Oficial • CETI Helvídio Nunes
        </h1>
        <p className="mt-1 text-sm text-slate-600">{room.quizTitle}</p>

        {top3.length === 0 ? (
          <p className="py-10 text-slate-500">Nenhum jogador pontuou nesta sala.</p>
        ) : (
          <div className="mt-10 grid grid-cols-1 items-end gap-4 sm:grid-cols-3">
            {[top3[1], top3[0], top3[2]].map((p, visualIdx) => {
              if (!p) return <div key={visualIdx} className="hidden sm:block" />;
              const place = visualIdx === 1 ? 1 : visualIdx === 0 ? 2 : 3;
              const heightClass =
                place === 1 ? "sm:h-56" : place === 2 ? "sm:h-44" : "sm:h-36";
              const bgClass =
                place === 1
                  ? "bg-amber-400 text-slate-950"
                  : place === 2
                    ? "bg-slate-300 text-slate-950"
                    : "bg-orange-400 text-white";

              return (
                <div
                  key={p.id}
                  className={`flex flex-col items-center justify-between rounded-3xl ${bgClass} ${heightClass} p-5 shadow-lg`}
                >
                  <span className="text-4xl">{p.avatar}</span>
                  <div>
                    <p className="font-[family-name:var(--font-display)] text-xl font-black">
                      {place}º {p.name}
                    </p>
                    <p className="text-sm font-extrabold opacity-90">
                      {p.score.toLocaleString("pt-BR")} pts
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <Link
          href="/quizzes"
          className="btn-tactile mt-10 inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-7 py-4 text-sm font-extrabold text-white"
        >
          <Home className="h-4 w-4" />
          <span>Voltar ao Portal CETI</span>
        </Link>
      </div>
    </main>
  );
}
