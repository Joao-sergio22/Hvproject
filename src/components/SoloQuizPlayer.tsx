"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import confetti from "canvas-confetti";
import {
  Flame,
  Trophy,
  Clock,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  Home,
} from "lucide-react";
import type { Quiz } from "@/types/quiz";
import { ANSWER_STYLES } from "@/lib/quiz-ui";
import { NameGuardrailInput } from "./NameGuardrailInput";
import { soundEngine } from "@/lib/sound-engine";

interface SoloQuizPlayerProps {
  quiz: Quiz;
}

type Stage = "register" | "countdown" | "question" | "feedback" | "finished";

export function SoloQuizPlayer({ quiz }: SoloQuizPlayerProps) {
  const [stage, setStage] = useState<Stage>("register");
  const [playerName, setPlayerName] = useState("");
  const [avatar, setAvatar] = useState("🚀");
  const [countdown, setCountdown] = useState(3);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(quiz.questions[0]?.timeLimit ?? 20);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [lastPoints, setLastPoints] = useState(0);
  const [savedScore, setSavedScore] = useState(false);

  const questionStartRef = useRef<number>(Date.now());
  const currentQuestion = quiz.questions[currentIdx];

  // Countdown 3-2-1
  useEffect(() => {
    if (stage !== "countdown") return;
    if (countdown <= 0) {
      questionStartRef.current = Date.now();
      setTimeLeft(quiz.questions[0]?.timeLimit ?? 20);
      setStage("question");
      return;
    }
    soundEngine.tick(countdown === 1);
    const timer = setTimeout(() => setCountdown((c) => c - 1), 750);
    return () => clearTimeout(timer);
  }, [stage, countdown, quiz.questions]);

  const handleSelectOption = useCallback(
    (optionIndex: number | null) => {
      if (stage !== "question" || !currentQuestion) return;

      const elapsedMs = Math.max(0, Date.now() - questionStartRef.current);
      const maxMs = currentQuestion.timeLimit * 1000;
      const isCorrect =
        optionIndex !== null && optionIndex === currentQuestion.correctIndex;

      setSelectedOption(optionIndex);

      if (isCorrect) {
        const speedRatio = Math.max(0, 1 - elapsedMs / maxMs);
        const base = Math.round(500 + 500 * speedRatio);
        const streakBonus = Math.min(streak, 4) * 100;
        const pts = (base + streakBonus) * currentQuestion.pointsMultiplier;
        setScore((s) => s + pts);
        setStreak((st) => st + 1);
        setCorrectCount((c) => c + 1);
        setLastPoints(pts);
        soundEngine.correct();
      } else {
        setStreak(0);
        setLastPoints(0);
        soundEngine.wrong();
      }

      setStage("feedback");
    },
    [stage, currentQuestion, streak]
  );

  // Question countdown timer
  useEffect(() => {
    if (stage !== "question") return;
    if (timeLeft <= 0) {
      handleSelectOption(null);
      return;
    }
    if (timeLeft <= 5) {
      soundEngine.tick(true);
    }
    const timer = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(timer);
  }, [stage, timeLeft, handleSelectOption]);

  // Keyboard shortcuts 1-4 during question
  useEffect(() => {
    if (stage !== "question" || !currentQuestion) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < currentQuestion.options.length) {
        handleSelectOption(idx);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stage, currentQuestion, handleSelectOption]);

  const handleNext = useCallback(async () => {
    soundEngine.click();
    const nextIdx = currentIdx + 1;
    if (nextIdx >= quiz.questions.length) {
      setStage("finished");
      soundEngine.fanfare();
      try {
        confetti({
          particleCount: 110,
          spread: 80,
          origin: { y: 0.6 },
        });
      } catch {
        // ignore confetti errors
      }

      if (!savedScore) {
        setSavedScore(true);
        fetch("/api/leaderboard", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            playerName,
            avatar,
            quizId: quiz.id,
            score,
            correctCount,
            totalQuestions: quiz.questions.length,
            mode: "solo",
          }),
        }).catch(() => {});
      }
      return;
    }

    setCurrentIdx(nextIdx);
    setSelectedOption(null);
    setTimeLeft(quiz.questions[nextIdx].timeLimit);
    questionStartRef.current = Date.now();
    setStage("question");
  }, [
    currentIdx,
    quiz.questions,
    quiz.id,
    savedScore,
    playerName,
    avatar,
    score,
    correctCount,
  ]);

  // Enter / Space shortcut to advance after feedback
  useEffect(() => {
    if (stage !== "feedback") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stage, handleNext]);

  const handleReplay = () => {
    soundEngine.click();
    setCurrentIdx(0);
    setScore(0);
    setStreak(0);
    setCorrectCount(0);
    setSelectedOption(null);
    setSavedScore(false);
    setCountdown(3);
    setStage("countdown");
  };

  if (stage === "register") {
    return (
      <main className="mx-auto max-w-xl px-4 pb-16 pt-6 sm:pt-12">
        <div className="surface-card animate-pop-in rounded-3xl p-5 sm:p-8">
          <div className="flex items-center gap-3">
            <div
              className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl text-2xl text-white shadow-sm sm:h-14 sm:w-14 sm:text-3xl"
              style={{ backgroundColor: quiz.accentColor }}
            >
              {quiz.icon}
            </div>
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#46178F] dark:text-violet-300">
                Modo Visitante • {quiz.questions.length} perguntas
              </span>
              <h1 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-slate-900 dark:text-white sm:text-2xl">
                {quiz.title}
              </h1>
            </div>
          </div>

          <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
            {quiz.description}
          </p>

          <div className="mt-5">
            <NameGuardrailInput
              ctaLabel="Começar Quiz Agora!"
              onValidated={({ playerName: validName, avatar: chosenAvatar }) => {
                setPlayerName(validName);
                setAvatar(chosenAvatar);
                setCountdown(3);
                setStage("countdown");
              }}
            />
          </div>
        </div>
      </main>
    );
  }

  if (stage === "countdown") {
    return (
      <main className="flex min-h-[75dvh] flex-col items-center justify-center px-4 text-center">
        <p className="text-sm font-extrabold uppercase tracking-widest text-[#46178F] dark:text-violet-300">
          Prepare-se, {avatar} {playerName}!
        </p>
        <div
          key={countdown}
          className="animate-pop-in mt-6 flex h-36 w-36 items-center justify-center rounded-full bg-[#46178F] font-[family-name:var(--font-display)] text-7xl font-black text-white shadow-xl"
        >
          {countdown > 0 ? countdown : "JÁ!"}
        </div>
      </main>
    );
  }

  if (stage === "finished") {
    const accuracy = Math.round((correctCount / quiz.questions.length) * 100);
    return (
      <main className="mx-auto max-w-2xl px-4 pb-16 pt-8 sm:pt-12">
        <div className="surface-card animate-pop-in rounded-3xl p-6 text-center sm:p-8">
          <div className="mx-auto flex h-18 w-18 items-center justify-center rounded-3xl bg-amber-400 text-4xl shadow-md sm:h-20 sm:w-20">
            <Trophy className="h-9 w-9 text-slate-950 sm:h-10 sm:w-10" />
          </div>

          <h1 className="mt-4 font-[family-name:var(--font-display)] text-2xl font-extrabold text-slate-900 dark:text-white sm:text-4xl">
            Parabéns, {avatar} {playerName}!
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Você completou{" "}
            <strong className="text-slate-900 dark:text-white">
              {quiz.title}
            </strong>{" "}
            e sua pontuação foi salva no Hall da Fama!
          </p>

          <div className="mt-6 grid grid-cols-3 gap-2.5 sm:mt-8 sm:gap-3">
            <div className="rounded-2xl border-2 border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-900 sm:p-4">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                Pontuação
              </span>
              <p className="mt-1 font-[family-name:var(--font-display)] text-xl font-extrabold text-[#26890C] dark:text-emerald-400 sm:text-3xl">
                {score.toLocaleString("pt-BR")}
              </p>
            </div>
            <div className="rounded-2xl border-2 border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-900 sm:p-4">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                Acertos
              </span>
              <p className="mt-1 font-[family-name:var(--font-display)] text-xl font-extrabold text-[#1368CE] dark:text-blue-400 sm:text-3xl">
                {correctCount}/{quiz.questions.length}
              </p>
            </div>
            <div className="rounded-2xl border-2 border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-900 sm:p-4">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                Precisão
              </span>
              <p className="mt-1 font-[family-name:var(--font-display)] text-xl font-extrabold text-[#D89E00] dark:text-amber-400 sm:text-3xl">
                {accuracy}%
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row">
            <button
              type="button"
              onClick={handleReplay}
              className="btn-tactile flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#46178F] px-6 py-3.5 text-sm font-extrabold text-white"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Jogar Novamente</span>
            </button>
            <Link
              href="/quizzes"
              className="btn-tactile flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-slate-200 bg-white px-6 py-3.5 text-sm font-extrabold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <Home className="h-4 w-4" />
              <span>Voltar ao Portal CETI</span>
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // QUESTION & FEEDBACK STAGE — optimized for 1-screen mobile thumb gameplay
  const progressPct = ((currentIdx + 1) / quiz.questions.length) * 100;
  const isCorrect =
    selectedOption !== null && selectedOption === currentQuestion.correctIndex;

  return (
    <main className="mx-auto max-w-4xl px-3.5 pb-12 pt-4 sm:px-4 sm:py-8">
      {/* Top HUD */}
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 sm:mb-5">
        <div className="flex items-center gap-2 rounded-full border-2 border-slate-200 bg-white px-3 py-1.5 text-xs font-extrabold text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white sm:px-4 sm:py-2 sm:text-sm">
          <span>{avatar}</span>
          <span className="max-w-[120px] truncate sm:max-w-none">{playerName}</span>
          {streak >= 2 ? (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-extrabold text-amber-800 dark:bg-amber-900/50 dark:text-amber-300">
              <Flame className="h-3.5 w-3.5 text-orange-500" />
              {streak}x
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <div
            className={`flex items-center gap-1 rounded-full px-3.5 py-1.5 font-[family-name:var(--font-display)] text-sm font-extrabold shadow-sm sm:px-4 sm:py-2 sm:text-base ${
              timeLeft <= 5 && stage === "question"
                ? "animate-pulse bg-[#E21B3C] text-white"
                : "border-2 border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>{timeLeft}s</span>
          </div>

          <div className="rounded-full bg-[#26890C] px-3.5 py-1.5 font-[family-name:var(--font-display)] text-sm font-extrabold text-white shadow-sm sm:px-4 sm:py-2 sm:text-base">
            {score.toLocaleString("pt-BR")} pts
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800 sm:mb-5 sm:h-2.5">
        <div
          className="h-full rounded-full bg-[#46178F] transition-all duration-300 dark:bg-violet-500"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Question Card */}
      <div className="surface-card rounded-3xl p-4 text-center sm:p-8">
        <div className="flex items-center justify-center gap-2 text-[11px] font-extrabold uppercase tracking-widest text-[#46178F] dark:text-violet-300 sm:text-xs">
          <span>
            Pergunta {currentIdx + 1} de {quiz.questions.length}
          </span>
          {currentQuestion.pointsMultiplier === 2 ? (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">
              ⚡ 2x Pontos!
            </span>
          ) : null}
        </div>

        <h2 className="mt-2.5 font-[family-name:var(--font-display)] text-lg font-extrabold leading-snug text-slate-900 dark:text-white sm:mt-3 sm:text-3xl">
          {currentQuestion.text}
        </h2>
      </div>

      {/* Immediate Feedback Banner — rendered RIGHT ABOVE answers so it's always visible without scrolling */}
      {stage === "feedback" ? (
        <div
          role="status"
          aria-live="polite"
          className={`animate-pop-in mt-4 rounded-3xl border-2 p-4 shadow-md sm:mt-5 sm:p-5 ${
            isCorrect
              ? "border-emerald-300 bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-950/70"
              : "border-rose-300 bg-rose-50 dark:border-rose-700 dark:bg-rose-950/70"
          }`}
        >
          <div className="flex flex-col items-start justify-between gap-3.5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              {isCorrect ? (
                <CheckCircle2 className="mt-0.5 h-7 w-7 shrink-0 text-[#26890C] dark:text-emerald-400 sm:h-8 sm:w-8" />
              ) : (
                <XCircle className="mt-0.5 h-7 w-7 shrink-0 text-[#E21B3C] dark:text-rose-400 sm:h-8 sm:w-8" />
              )}
              <div>
                <p className="font-[family-name:var(--font-display)] text-lg font-extrabold text-slate-900 dark:text-white sm:text-xl">
                  {isCorrect
                    ? `Resposta Correta! +${lastPoints.toLocaleString("pt-BR")} pts!`
                    : selectedOption === null
                      ? "Tempo esgotado!"
                      : "Resposta incorreta!"}
                </p>
                {!isCorrect ? (
                  <p className="mt-1 text-xs font-bold text-emerald-800 dark:text-emerald-300 sm:text-sm">
                    ✓ Certa:{" "}
                    {currentQuestion.options[currentQuestion.correctIndex]}
                  </p>
                ) : null}
                {currentQuestion.explanation ? (
                  <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-200 sm:text-sm">
                    💡 {currentQuestion.explanation}
                  </p>
                ) : null}
              </div>
            </div>

            <button
              type="button"
              onClick={handleNext}
              className="btn-tactile flex min-h-[48px] w-full shrink-0 items-center justify-center gap-2 rounded-2xl bg-slate-900 px-6 py-3 text-sm font-extrabold text-white dark:bg-white dark:text-slate-950 sm:w-auto"
            >
              <span>
                {currentIdx + 1 >= quiz.questions.length
                  ? "Ver Resultado Final"
                  : "Próxima Pergunta"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : null}

      {/* Answer Buttons Grid — thumb-friendly on mobile */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:mt-5 sm:grid-cols-2 sm:gap-4">
        {currentQuestion.options.map((opt, idx) => {
          const style = ANSWER_STYLES[idx % ANSWER_STYLES.length];
          const isRevealed = stage === "feedback";
          const isThisCorrect = idx === currentQuestion.correctIndex;
          const isThisSelected = idx === selectedOption;

          let opacityClass = "opacity-100";
          if (isRevealed) {
            if (isThisCorrect) opacityClass = "ring-4 ring-slate-900 dark:ring-white scale-[1.01]";
            else if (isThisSelected) opacityClass = "opacity-75 ring-2 ring-rose-300";
            else opacityClass = "opacity-35";
          }

          return (
            <button
              key={idx}
              type="button"
              disabled={isRevealed}
              onClick={() => handleSelectOption(idx)}
              className={`btn-3d flex min-h-[68px] items-center gap-3.5 rounded-2xl border ${style.bg} ${style.border} ${opacityClass} p-4 text-left text-white transition-all sm:min-h-24 sm:gap-4 sm:p-5`}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-black/25 text-lg font-black sm:h-11 sm:w-11 sm:text-xl">
                {style.shape}
              </span>
              <span className="flex-1 text-sm font-extrabold leading-snug sm:text-lg">
                {opt}
              </span>
              {isRevealed && isThisCorrect ? (
                <CheckCircle2 className="h-6 w-6 shrink-0 text-white sm:h-7 sm:w-7" />
              ) : null}
              {isRevealed && isThisSelected && !isThisCorrect ? (
                <XCircle className="h-6 w-6 shrink-0 text-white sm:h-7 sm:w-7" />
              ) : null}
            </button>
          );
        })}
      </div>
    </main>
  );
}
