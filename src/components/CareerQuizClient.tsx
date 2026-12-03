"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { ArrowLeft, ArrowRight, Sparkles } from "lucide-react";
import {
  AREA_ORDER,
  AREA_PROFILES,
  CAREER_QUESTIONS,
  CAREER_STORAGE_KEY,
  computeCareerResult,
  type AreaKey,
  type CareerOption,
  type CareerResult,
  type StoredCareer,
} from "@/lib/career-quiz";
import { soundEngine } from "@/lib/sound-engine";

type Phase = "intro" | "pick" | "quiz" | "analyzing" | "result";

const OPTION_COLORS = ["bg-[#E21B3C]", "bg-[#1368CE]", "bg-[#D89E00]", "bg-[#26890C]"];
const OPTION_SHAPES = ["▲", "◆", "●", "■"];
const ADVANCE_MS = 260;
const ANALYZING_MS = 1500;
const REDIRECT_MS = 6000;

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function directResult(area: AreaKey): CareerResult {
  const scores = { front: 0, back: 0, data: 0, sec: 0, support: 0, design: 0 };
  scores[area] = 1;
  return { area, greeting: AREA_PROFILES[area].greeting, scores };
}

function celebrate(color: string) {
  if (prefersReducedMotion()) return;
  try {
    const colors = [color, "#FFD43B", "#ffffff", "#46178F"];
    confetti({ particleCount: 90, spread: 80, origin: { y: 0.45 }, colors });
    setTimeout(() => {
      confetti({ particleCount: 55, angle: 60, spread: 65, origin: { x: 0, y: 0.7 }, colors });
      confetti({ particleCount: 55, angle: 120, spread: 65, origin: { x: 1, y: 0.7 }, colors });
    }, 220);
  } catch {
    // confetti is decoration only
  }
}

export function CareerQuizClient({ nextPath }: { nextPath: string }) {
  const [phase, setPhase] = useState<Phase>("intro");
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<CareerOption[]>([]);
  const [pickedIdx, setPickedIdx] = useState<number | null>(null);
  const [result, setResult] = useState<CareerResult | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  const finish = useCallback((all: CareerOption[], direct?: AreaKey) => {
    const res = direct ? directResult(direct) : computeCareerResult(all);
    // Cookie libera o acesso aos quizzes (checado no middleware)
    document.cookie = `ceti-career=${res.area}; path=/; max-age=31536000; SameSite=Lax`;
    setPhase("analyzing");
    timer.current = setTimeout(() => {
      setResult(res);
      setPhase("result");
      soundEngine.fanfare();
      celebrate(AREA_PROFILES[res.area].color);
      try {
        const stored: StoredCareer = { area: res.area, greeting: res.greeting };
        localStorage.setItem(CAREER_STORAGE_KEY, JSON.stringify(stored));
      } catch {
        // storage can be blocked; the result screen still works
      }
    }, ANALYZING_MS);
  }, []);

  const pick = (idx: number) => {
    if (pickedIdx !== null) return;
    const option = CAREER_QUESTIONS[step].options[idx];
    setPickedIdx(idx);
    soundEngine.click();
    timer.current = setTimeout(() => {
      const next = [...answers, option];
      setAnswers(next);
      setPickedIdx(null);
      if (step + 1 >= CAREER_QUESTIONS.length) finish(next);
      else setStep(step + 1);
    }, ADVANCE_MS);
  };

  const goBack = () => {
    if (pickedIdx !== null) return;
    soundEngine.click();
    if (step === 0) {
      setPhase("intro");
      return;
    }
    setAnswers((a) => a.slice(0, -1));
    setStep(step - 1);
  };

  const total = CAREER_QUESTIONS.length;

  return (
    <main className="mx-auto flex min-h-[calc(100dvh-72px)] max-w-2xl flex-col justify-center px-4 pb-28 pt-6 sm:pt-10 md:pb-12">
      {phase === "intro" ? (
        <section className="animate-pop-in surface-card rounded-3xl p-6 text-center sm:p-9">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-[#46178F] text-4xl text-white shadow-sm">
            🚀
          </div>
          <h1 className="mt-5 font-[family-name:var(--font-display)] text-3xl font-extrabold leading-tight text-slate-900 dark:text-white sm:text-4xl">
            Descubra a sua área na tecnologia!
          </h1>
          <p className="mx-auto mt-3 max-w-md text-base leading-relaxed text-slate-600 dark:text-slate-300">
            São só {total} perguntas rápidas e divertidas. Não existe resposta
            certa: escolha o que mais combina com você.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {AREA_ORDER.map((k) => (
              <span
                key={k}
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-slate-200 bg-white px-3 py-1 text-xs font-extrabold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <span>{AREA_PROFILES[k].emoji}</span>
                {AREA_PROFILES[k].name}
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.click();
              setPhase("quiz");
            }}
            className="btn-tactile mt-7 flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-[#26890C] px-6 py-4 text-lg font-extrabold text-white"
          >
            Começar
            <ArrowRight className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.click();
              setPhase("pick");
            }}
            className="mt-4 inline-block min-h-[44px] px-3 py-2.5 text-sm font-bold text-slate-500 underline-offset-4 hover:underline dark:text-slate-400"
          >
            Já sei minha área
          </button>
        </section>
      ) : null}

      {phase === "pick" ? (
        <section className="animate-pop-in surface-card rounded-3xl p-5 sm:p-7">
          <h2 className="text-center font-[family-name:var(--font-display)] text-2xl font-extrabold text-slate-900 dark:text-white">
            Qual é a sua área?
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {AREA_ORDER.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  soundEngine.click();
                  finish([], k);
                }}
                className="btn-tactile flex min-h-[60px] items-center gap-3 rounded-2xl px-4 py-3 text-left text-base font-extrabold text-white"
                style={{ backgroundColor: AREA_PROFILES[k].color }}
              >
                <span className="text-2xl">{AREA_PROFILES[k].emoji}</span>
                {AREA_PROFILES[k].name}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setPhase("intro")}
            className="mx-auto mt-4 flex min-h-[44px] items-center gap-1.5 px-3 text-sm font-bold text-slate-500 dark:text-slate-400"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </button>
        </section>
      ) : null}

      {phase === "quiz" ? (
        <section aria-live="polite">
          <div className="mb-4 flex items-center gap-3">
            <button
              type="button"
              onClick={goBack}
              aria-label="Voltar"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-slate-200 bg-white text-slate-700 transition-transform active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div
              className="relative h-3 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={step + 1}
            >
              <div
                className="absolute inset-0 origin-left rounded-full bg-[#46178F] transition-transform duration-300 ease-out dark:bg-violet-400"
                style={{ transform: `scaleX(${(step + 1) / total})` }}
              />
            </div>
            <span className="w-12 shrink-0 text-right text-xs font-extrabold text-slate-500 dark:text-slate-400">
              {step + 1}/{total}
            </span>
          </div>

          <div key={step} className="animate-pop-in">
            <h2 className="surface-card rounded-3xl px-5 py-6 text-center font-[family-name:var(--font-display)] text-xl font-extrabold leading-snug text-slate-900 dark:text-white sm:text-2xl">
              {CAREER_QUESTIONS[step].prompt}
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-3">
              {CAREER_QUESTIONS[step].options.map((opt, idx) => {
                const picked = pickedIdx === idx;
                const dim = pickedIdx !== null && !picked;
                return (
                  <button
                    key={opt.text}
                    type="button"
                    onClick={() => pick(idx)}
                    className={`btn-tactile flex min-h-[64px] items-center gap-3 rounded-2xl ${OPTION_COLORS[idx]} px-4 py-3 text-left text-base font-extrabold text-white transition-opacity duration-150 ${
                      dim ? "opacity-40" : ""
                    } ${picked ? "ring-4 ring-slate-900 dark:ring-white" : ""}`}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/20 text-lg">
                      {OPTION_SHAPES[idx]}
                    </span>
                    <span className="flex-1 leading-snug">{opt.text}</span>
                    <span className="shrink-0 text-2xl" aria-hidden="true">
                      {opt.emoji}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      ) : null}

      {phase === "analyzing" ? (
        <section
          role="status"
          className="animate-pop-in surface-card rounded-3xl p-10 text-center"
        >
          <div className="animate-spin-slow mx-auto flex h-20 w-20 items-center justify-center text-5xl">
            ✨
          </div>
          <p className="mt-5 font-[family-name:var(--font-display)] text-xl font-extrabold text-slate-900 dark:text-white">
            Descobrindo a sua área...
          </p>
        </section>
      ) : null}

      {phase === "result" && result ? (
        <ResultView
          result={result}
          // Navegação completa (não router.push): o roteador do Next guarda em cache
          // o redirect que o middleware devolveu antes do quiz (prefetch dos links
          // do menu) e mandaria o aluno de volta para esta página.
          onContinue={() => window.location.assign(nextPath)}
        />
      ) : null}
    </main>
  );
}

function ResultView({
  result,
  onContinue,
}: {
  result: CareerResult;
  onContinue: () => void;
}) {
  const profile = AREA_PROFILES[result.area];
  const continueRef = useRef(onContinue);
  continueRef.current = onContinue;

  // Segue sozinho para os quizzes depois de curtir a vitória
  useEffect(() => {
    const t = setTimeout(() => continueRef.current(), REDIRECT_MS);
    return () => clearTimeout(t);
  }, []);
  const max = Math.max(...Object.values(result.scores), 1);
  const ranking = [...AREA_ORDER].sort(
    (a, b) => result.scores[b] - result.scores[a]
  );

  return (
    <section className="space-y-4">
      <div className="surface-card relative overflow-hidden rounded-3xl p-6 text-center sm:p-8">
        <div
          className="absolute inset-x-0 top-0 h-2.5"
          style={{ backgroundColor: profile.color }}
        />
        <p className="animate-rise text-xs font-extrabold uppercase tracking-widest text-slate-500 dark:text-slate-400">
          Sua área prioritária
        </p>

        <div className="relative mx-auto mt-4 flex h-32 w-32 items-center justify-center">
          <span
            className="animate-victory-ring absolute inset-0 rounded-full"
            style={{ backgroundColor: profile.color }}
          />
          <span
            className="animate-victory-badge relative flex h-28 w-28 items-center justify-center rounded-full text-6xl text-white shadow-lg"
            style={{ backgroundColor: profile.color }}
          >
            {profile.emoji}
          </span>
        </div>

        <h1
          className="animate-rise mt-5 font-[family-name:var(--font-display)] text-3xl font-extrabold leading-tight text-slate-900 dark:text-white sm:text-4xl"
          style={{ animationDelay: "250ms" }}
        >
          Olá, {result.greeting}!
        </h1>
        <p
          className="animate-rise mt-2 text-base font-bold"
          style={{ color: profile.color, animationDelay: "330ms" }}
        >
          {profile.tagline}
        </p>
        <p
          className="animate-rise mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-300"
          style={{ animationDelay: "410ms" }}
        >
          {profile.description}
          {result.device
            ? result.device === "mobile"
              ? " Você curte o celular, então seu caminho é o de aplicativos (Mobile)."
              : " Você curte sites no computador, então seu caminho é o de Web."
            : ""}
        </p>

        <ul
          className="animate-rise mx-auto mt-4 flex max-w-md flex-wrap justify-center gap-2"
          style={{ animationDelay: "490ms" }}
        >
          {profile.does.map((d) => (
            <li
              key={d}
              className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {d}
            </li>
          ))}
        </ul>

        <p
          className="animate-rise mx-auto mt-4 flex max-w-md items-start justify-center gap-2 rounded-2xl border-2 border-amber-200 bg-amber-50 p-3 text-left text-xs font-bold text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-100"
          style={{ animationDelay: "570ms" }}
        >
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{profile.next}</span>
        </p>
      </div>

      <div
        className="animate-rise surface-card rounded-3xl p-5"
        style={{ animationDelay: "650ms" }}
      >
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Seu perfil em todas as áreas
        </h2>
        <ul className="mt-3 space-y-2.5">
          {ranking.map((k) => (
            <li key={k} className="flex items-center gap-3 text-sm font-bold text-slate-700 dark:text-slate-200">
              <span className="w-28 shrink-0 truncate">
                {AREA_PROFILES[k].emoji} {AREA_PROFILES[k].name}
              </span>
              <span className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <span
                  className="absolute inset-0 origin-left rounded-full"
                  style={{
                    backgroundColor: AREA_PROFILES[k].color,
                    transform: `scaleX(${result.scores[k] / max})`,
                  }}
                />
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="animate-rise space-y-2" style={{ animationDelay: "730ms" }}>
        <button
          type="button"
          onClick={() => {
            soundEngine.click();
            onContinue();
          }}
          className="btn-tactile relative flex min-h-[56px] w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-[#26890C] px-6 py-4 text-base font-extrabold text-white"
        >
          <span
            aria-hidden="true"
            className="animate-countdown absolute inset-0 origin-left bg-white/20"
            style={{ animationDuration: `${REDIRECT_MS}ms` }}
          />
          <span className="relative">Ir para os quizzes</span>
          <ArrowRight className="relative h-5 w-5" />
        </button>
        <p className="text-center text-xs font-bold text-slate-500 dark:text-slate-400">
          Levando você para os quizzes automaticamente...
        </p>
      </div>
    </section>
  );
}
