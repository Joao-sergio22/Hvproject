"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import confetti from "canvas-confetti";
import {
  CheckCircle2,
  XCircle,
  Clock,
  Trophy,
  Home,
  Loader2,
  Flame,
} from "lucide-react";
import { ANSWER_STYLES } from "@/lib/quiz-ui";
import { soundEngine } from "@/lib/sound-engine";

interface SerializedRoom {
  pin: string;
  quizTitle: string;
  status: "lobby" | "question" | "reveal" | "leaderboard" | "finished";
  currentQuestionIndex: number;
  totalQuestions: number;
  questionStartedAt: number | null;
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
    lastPoints: number;
    lastCorrect: boolean | null;
    hasAnsweredCurrent: boolean;
  }>;
}

export function LivePlayerClient({ pin }: { pin: string }) {
  const [room, setRoom] = useState<SerializedRoom | null>(null);
  const [player, setPlayer] = useState<{
    id: string;
    name: string;
    avatar: string;
  } | null>(null);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [answerError, setAnswerError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const stored = sessionStorage.getItem(`livePlayer:${pin}`);
    if (stored) {
      try {
        setPlayer(JSON.parse(stored));
      } catch {
        // ignore
      }
    }
  }, [pin]);

  // Connect via SSE + 1.5s polling fallback so results always appear reliably
  useEffect(() => {
    let closed = false;

    const applyRoom = (nextRoom: SerializedRoom) => {
      if (closed) return;
      setRoom((prev) => {
        if (
          prev &&
          prev.currentQuestionIndex !== nextRoom.currentQuestionIndex
        ) {
          setSelectedOption(null);
          setAnswerError(null);
        }
        if (prev?.status === "question" && nextRoom.status === "reveal") {
          const me = nextRoom.players.find((p) => p.id === player?.id);
          if (me?.lastCorrect) soundEngine.correct();
          else soundEngine.wrong();
        }
        if (prev?.status !== "finished" && nextRoom.status === "finished") {
          soundEngine.fanfare();
          try {
            confetti({ particleCount: 90, spread: 75, origin: { y: 0.65 } });
          } catch {
            // ignore
          }
        }
        return nextRoom;
      });
    };

    const pollRoom = async () => {
      try {
        const res = await fetch(`/api/rooms/${pin}`, { cache: "no-store" });
        if (res.status === 404) {
          setNotFound(true);
          return;
        }
        if (!res.ok) return;
        const data = (await res.json()) as { room?: SerializedRoom };
        if (data.room) applyRoom(data.room);
      } catch {
        // ignore transient network errors
      }
    };

    const es = new EventSource(`/api/rooms/${pin}/stream`);
    es.onmessage = (event) => {
      try {
        const nextRoom = JSON.parse(event.data) as SerializedRoom;
        applyRoom(nextRoom);
      } catch {
        // ignore parse errors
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
  }, [pin, player?.id]);

  const myState = room?.players.find((p) => p.id === player?.id) ?? null;
  const myRank = room
    ? room.players.findIndex((p) => p.id === player?.id) + 1
    : 0;

  const handleAnswer = async (optionIndex: number) => {
    if (!player || !room || room.status !== "question") return;
    if (selectedOption !== null || myState?.hasAnsweredCurrent || submitting)
      return;

    soundEngine.click();
    setSelectedOption(optionIndex);
    setAnswerError(null);
    setSubmitting(true);

    try {
      const res = await fetch(`/api/rooms/${pin}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "answer",
          playerId: player.id,
          optionIndex,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        room?: SerializedRoom;
      };
      if (!res.ok) {
        setSelectedOption(null);
        setAnswerError(data.error ?? "Não foi possível registrar sua resposta.");
        return;
      }
      if (data.room) {
        setRoom(data.room);
      }
    } catch {
      setSelectedOption(null);
      setAnswerError("Erro de conexão ao enviar resposta. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  if (notFound) {
    return (
      <main className="mx-auto max-w-md px-4 py-12 text-center">
        <div className="surface-card rounded-3xl p-6 sm:p-8">
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-slate-900 dark:text-white">
            Sala não encontrada
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Confira o PIN de 6 dígitos no telão e tente novamente.
          </p>
          <Link
            href="/join"
            className="btn-tactile mt-6 inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#46178F] px-6 py-3 text-sm font-extrabold text-white"
          >
            Digitar outro PIN
          </Link>
        </div>
      </main>
    );
  }

  if (!player) {
    return (
      <main className="mx-auto max-w-md px-4 py-12 text-center">
        <div className="surface-card rounded-3xl p-6 sm:p-8">
          <h1 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-slate-900 dark:text-white">
            Identifique-se para entrar na sala {pin}
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Valide seu nome real brasileiro para participar.
          </p>
          <Link
            href={`/join?pin=${pin}`}
            className="btn-tactile mt-6 inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#26890C] px-6 py-3 text-sm font-extrabold text-white"
          >
            Validar Nome e Entrar
          </Link>
        </div>
      </main>
    );
  }

  if (!room) {
    return (
      <main className="flex min-h-[70dvh] flex-col items-center justify-center gap-3 text-slate-600 dark:text-slate-300">
        <Loader2 className="h-8 w-8 animate-spin text-[#46178F] dark:text-violet-400" />
        <p className="text-sm font-bold">Conectando à sala {pin}...</p>
      </main>
    );
  }

  // LOBBY
  if (room.status === "lobby") {
    return (
      <main className="mx-auto max-w-lg px-4 py-10 text-center">
        <div className="surface-card animate-pop-in rounded-3xl p-6 sm:p-8">
          <span className="inline-block rounded-full bg-emerald-100 px-4 py-1 text-xs font-extrabold uppercase tracking-wider text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
            Conectado à Sala #{room.pin}
          </span>
          <div className="mt-5 text-6xl">{player.avatar}</div>
          <h1 className="mt-4 font-[family-name:var(--font-display)] text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
            Você entrou, {player.name}!
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Olhe para o telão! Aguardando o professor iniciar{" "}
            <strong className="text-slate-900 dark:text-white">
              {room.quizTitle}
            </strong>
            ...
          </p>
          <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-slate-100 px-4 py-2 text-xs font-bold text-[#46178F] dark:bg-slate-800 dark:text-violet-300">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>{room.players.length} participante(s) na sala</span>
          </div>
        </div>
      </main>
    );
  }

  // QUESTION
  if (room.status === "question" && room.currentQuestion) {
    const answered = selectedOption !== null || Boolean(myState?.hasAnsweredCurrent);

    return (
      <main className="mx-auto max-w-2xl px-3.5 py-4 sm:px-4 sm:py-6">
        <div className="mb-3.5 flex items-center justify-between gap-2 text-xs font-extrabold text-slate-700 dark:text-slate-200">
          <span className="max-w-[130px] truncate rounded-full border border-slate-200 bg-white px-3 py-1 dark:border-slate-700 dark:bg-slate-900">
            {player.avatar} {player.name}
          </span>
          <span className="rounded-full bg-[#46178F] px-3 py-1 text-white">
            {room.currentQuestionIndex + 1}/{room.totalQuestions}
          </span>
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
            {(myState?.score ?? 0).toLocaleString("pt-BR")} pts
          </span>
        </div>

        <div className="surface-card rounded-3xl p-4 text-center sm:p-5">
          <h2 className="font-[family-name:var(--font-display)] text-base font-extrabold text-slate-900 dark:text-white sm:text-xl">
            {room.currentQuestion.text}
          </h2>
        </div>

        {answerError ? (
          <div className="mt-3 rounded-2xl border-2 border-rose-200 bg-rose-50 p-3 text-center text-sm font-bold text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
            {answerError}
          </div>
        ) : null}

        {answered ? (
          <div className="surface-card animate-pop-in mt-5 rounded-3xl p-8 text-center sm:p-10">
            <Clock className="mx-auto h-12 w-12 animate-pulse text-[#46178F] dark:text-violet-400" />
            <h3 className="mt-4 font-[family-name:var(--font-display)] text-2xl font-extrabold text-slate-900 dark:text-white">
              Resposta enviada!
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Aguarde o telão revelar o resultado...
            </p>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {room.currentQuestion.options.map((opt, idx) => {
              const style = ANSWER_STYLES[idx % ANSWER_STYLES.length];
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleAnswer(idx)}
                  className={`btn-tactile flex min-h-[70px] items-center gap-3.5 rounded-2xl border ${style.bg} ${style.border} p-4 text-left text-white sm:min-h-24 sm:p-5`}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-black/25 text-lg font-black sm:h-11 sm:w-11 sm:text-xl">
                    {style.shape}
                  </span>
                  <span className="text-sm font-extrabold leading-snug sm:text-base">
                    {opt}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </main>
    );
  }

  // REVEAL OR LEADERBOARD
  if (room.status === "reveal" || room.status === "leaderboard") {
    const correct = myState?.lastCorrect === true;
    return (
      <main className="mx-auto max-w-lg px-4 py-10 text-center">
        <div
          className={`surface-card animate-pop-in rounded-3xl border-2 p-6 sm:p-8 ${
            correct
              ? "border-emerald-300 bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-950/70"
              : "border-rose-300 bg-rose-50 dark:border-rose-700 dark:bg-rose-950/70"
          }`}
        >
          {correct ? (
            <CheckCircle2 className="mx-auto h-14 w-14 text-[#26890C] dark:text-emerald-400 sm:h-16 sm:w-16" />
          ) : (
            <XCircle className="mx-auto h-14 w-14 text-[#E21B3C] dark:text-rose-400 sm:h-16 sm:w-16" />
          )}

          <h2 className="mt-4 font-[family-name:var(--font-display)] text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
            {correct ? "Resposta Correta!" : "Não foi dessa vez!"}
          </h2>

          {room.currentQuestion && room.currentQuestion.correctIndex !== null ? (
            <p className="mt-2 text-sm font-extrabold text-emerald-800 dark:text-emerald-300">
              ✓ Resposta certa:{" "}
              {room.currentQuestion.options[room.currentQuestion.correctIndex]}
            </p>
          ) : null}

          {room.currentQuestion?.explanation ? (
            <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
              💡 {room.currentQuestion.explanation}
            </p>
          ) : null}

          {correct ? (
            <p className="mt-3 text-lg font-extrabold text-[#26890C] dark:text-emerald-400">
              +{(myState?.lastPoints ?? 0).toLocaleString("pt-BR")} pontos
            </p>
          ) : null}

          {(myState?.streak ?? 0) >= 2 ? (
            <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">
              <Flame className="h-4 w-4 text-orange-500" />
              Sequência de {myState?.streak}x!
            </div>
          ) : null}

          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
            <p>
              Sua posição atual:{" "}
              <strong className="text-slate-900 dark:text-white">
                #{myRank}
              </strong>{" "}
              de {room.players.length}
            </p>
            <p className="mt-1">
              Total:{" "}
              <strong className="text-[#26890C] dark:text-emerald-400">
                {(myState?.score ?? 0).toLocaleString("pt-BR")} pts
              </strong>
            </p>
          </div>

          <p className="mt-5 text-xs font-semibold text-slate-500 dark:text-slate-400">
            Aguarde o professor avançar no telão...
          </p>
        </div>
      </main>
    );
  }

  // FINISHED
  return (
    <main className="mx-auto max-w-lg px-4 py-10 text-center">
      <div className="surface-card animate-pop-in rounded-3xl p-6 sm:p-8">
        <Trophy className="mx-auto h-16 w-16 text-amber-500" />
        <h1 className="mt-4 font-[family-name:var(--font-display)] text-3xl font-extrabold text-slate-900 dark:text-white">
          Fim de Jogo!
        </h1>
        <p className="mt-2 text-base font-bold text-[#46178F] dark:text-violet-300">
          {player.avatar} {player.name} — {myRank}º lugar!
        </p>
        <p className="mt-1 font-[family-name:var(--font-display)] text-3xl font-black text-[#26890C] dark:text-emerald-400">
          {(myState?.score ?? 0).toLocaleString("pt-BR")} pts
        </p>
        <Link
          href="/quizzes"
          className="btn-tactile mt-8 inline-flex min-h-[50px] items-center gap-2 rounded-2xl bg-slate-900 px-6 py-3.5 text-sm font-extrabold text-white dark:bg-white dark:text-slate-950"
        >
          <Home className="h-4 w-4" />
          <span>Voltar ao Portal CETI</span>
        </Link>
      </div>
    </main>
  );
}
