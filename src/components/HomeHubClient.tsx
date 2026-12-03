"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import confetti from "canvas-confetti";
import {
  Play,
  Presentation,
  Trophy,
  ShieldCheck,
  ShieldAlert,
  Cpu,
  BookOpen,
  Users,
  Rocket,
  Clock,
  HelpCircle,
  Pencil,
  Trash2,
  Loader2,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Lock,
  PlusSquare,
  Activity,
  ChevronRight,
} from "lucide-react";
import type { LeaderboardEntry, NameValidationResult, Quiz } from "@/types/quiz";
import { Tilt3DCard } from "./Tilt3DCard";
import { soundEngine } from "@/lib/sound-engine";
import {
  AREA_PROFILES,
  CAREER_STORAGE_KEY,
  type StoredCareer,
} from "@/lib/career-quiz";

interface HomeHubClientProps {
  initialQuizzes: Quiz[];
  initialLeaderboard: LeaderboardEntry[];
  isAdmin: boolean;
}

const SCHOOL_PILLARS = [
  {
    icon: BookOpen,
    title: "Tempo Integral Acolhedor",
    desc: "Orientação de estudos, refeições balanceadas e acompanhamento pedagógico próximo.",
    accent: "bg-[#46178F]",
  },
  {
    icon: Cpu,
    title: "Formação Técnica & Digital",
    desc: "Laboratórios equipados, projetos de tecnologia e preparação real para o mercado.",
    accent: "bg-[#1368CE]",
  },
  {
    icon: Users,
    title: "Protagonismo Juvenil",
    desc: "Eletivas escolhidas pelos alunos, clubes de interesse, esporte, arte e Projeto de Vida.",
    accent: "bg-[#26890C]",
  },
  {
    icon: Rocket,
    title: "Rumo ao ENEM & Universidade",
    desc: "Oficinas de redação, simulados interativos e apoio constante para grandes aprovações.",
    accent: "bg-[#D89E00]",
  },
] as const;

const CATEGORIES = [
  "Todos",
  "Institucional",
  "Tecnologia",
  "ENEM & Cultura",
  "Vida Escolar",
  "Personalizado",
] as const;

const WARMUP_OPTIONS = [
  { label: "Centro Estadual de Tempo Integral", correct: true, shape: "▲", color: "bg-[#E21B3C]" },
  { label: "Colégio de Esportes e Torneios", correct: false, shape: "◆", color: "bg-[#1368CE]" },
  { label: "Centro de Estudos de Trânsito", correct: false, shape: "●", color: "bg-[#D89E00]" },
  { label: "Clube Escolar de Teatro", correct: false, shape: "■", color: "bg-[#26890C]" },
] as const;

export function HomeHubClient({
  initialQuizzes,
  initialLeaderboard,
  isAdmin,
}: HomeHubClientProps) {
  const router = useRouter();
  const [quizzes, setQuizzes] = useState<Quiz[]>(initialQuizzes);
  const [selectedCategory, setSelectedCategory] = useState<string>("Todos");
  const [hostingQuizId, setHostingQuizId] = useState<string | null>(null);
  const [deletingQuizId, setDeletingQuizId] = useState<string | null>(null);

  // Interactive Hero Warm-up Question
  const [warmupPicked, setWarmupPicked] = useState<number | null>(null);

  // Interactive Guardrail Tester
  const [testName, setTestName] = useState("");
  const [testingName, setTestingName] = useState(false);
  const [testResult, setTestResult] = useState<NameValidationResult | null>(
    null
  );

  const topEntry = initialLeaderboard[0];

  // Área descoberta no quiz inicial (salva neste aparelho)
  const [career, setCareer] = useState<StoredCareer | null>(null);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(CAREER_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as StoredCareer;
      if (parsed.area in AREA_PROFILES) setCareer(parsed);
    } catch {
      // ignore corrupted storage
    }
  }, []);

  const filteredQuizzes =
    selectedCategory === "Todos"
      ? quizzes
      : quizzes.filter((q) => q.category === selectedCategory);

  const handleOpenLiveRoom = async (quizId: string) => {
    if (hostingQuizId) return;
    soundEngine.click();
    setHostingQuizId(quizId);
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quizId }),
      });
      const data = (await res.json()) as {
        pin?: string;
        hostToken?: string;
      };
      if (data.pin && data.hostToken) {
        sessionStorage.setItem(`hostToken:${data.pin}`, data.hostToken);
        router.push(`/host/${data.pin}`);
      }
    } finally {
      setHostingQuizId(null);
    }
  };

  const handleDeleteQuiz = async (quiz: Quiz) => {
    if (!isAdmin || deletingQuizId) return;
    if (!window.confirm(`Deseja excluir o quiz "${quiz.title}"?`)) return;
    setDeletingQuizId(quiz.id);
    try {
      const res = await fetch(`/api/quizzes/${quiz.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setQuizzes((prev) => prev.filter((q) => q.id !== quiz.id));
        soundEngine.click();
      }
    } finally {
      setDeletingQuizId(null);
    }
  };

  const handleWarmupPick = (idx: number) => {
    setWarmupPicked(idx);
    if (WARMUP_OPTIONS[idx].correct) {
      soundEngine.correct();
      try {
        confetti({ particleCount: 50, spread: 55, origin: { y: 0.55 } });
      } catch {
        // ignore
      }
    } else {
      soundEngine.wrong();
    }
  };

  const runGuardrailTest = async (sample?: string) => {
    const value = (sample ?? testName).trim();
    if (!value) return;
    setTestName(value);
    setTestingName(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/validate-name", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: value }),
      });
      const data = (await res.json()) as NameValidationResult;
      setTestResult(data);
      if (data.valid) soundEngine.correct();
      else soundEngine.wrong();
    } finally {
      setTestingName(false);
    }
  };

  return (
    <main className="mx-auto max-w-7xl space-y-12 px-4 pb-28 pt-6 sm:space-y-16 sm:px-6 sm:pt-12 md:pb-20">
      {/* Saudação da área descoberta no quiz inicial */}
      {career ? (
        <div
          className="animate-pop-in -mb-4 flex min-h-[56px] items-center gap-3 rounded-2xl border-2 bg-white px-4 py-3 text-sm font-extrabold text-slate-900 dark:bg-slate-900 dark:text-white sm:-mb-8"
          style={{ borderColor: AREA_PROFILES[career.area].color }}
        >
          <span className="text-2xl">{AREA_PROFILES[career.area].emoji}</span>
          <span className="flex-1">Olá, {career.greeting}!</span>
        </div>
      ) : null}

      {/* INTERACTIVE SPLIT HERO */}
      <section className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="space-y-5 sm:space-y-6 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border-2 border-[#46178F]/20 bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#46178F] shadow-sm dark:border-violet-500/30 dark:bg-slate-900 dark:text-violet-300">
            <span>🎓 Visita Escolar • Ensino Médio em Tempo Integral</span>
          </div>

          <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold leading-[1.12] tracking-tight text-slate-900 dark:text-white sm:text-5xl lg:text-6xl">
            Conheça o{" "}
            <span className="text-[#46178F] underline decoration-amber-400 decoration-4 underline-offset-4 dark:text-violet-300">
              CETI Helvídio Nunes
            </span>{" "}
            jogando ao vivo.
          </h1>

          <p className="max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
            Participe sem precisar criar conta: basta
            escolher um quiz abaixo, informar seu nome real brasileiro e testar
            seus conhecimentos sobre a nossa escola!
          </p>

          {/* Primary Play CTA */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/play/ceti-boas-vindas"
              onClick={() => soundEngine.click()}
              className="btn-tactile flex min-h-[52px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#26890C] px-6 py-3.5 text-sm font-extrabold text-white"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Jogar Agora</span>
            </Link>
          </div>

          {/* Quick shortcuts: surface everything on the page without scrolling */}
          <nav
            aria-label="Atalhos da página"
            className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
          >
            <a
              href="#hall-da-fama"
              onClick={() => soundEngine.click()}
              className="inline-flex min-h-[44px] shrink-0 snap-start items-center gap-2 rounded-full border-2 border-amber-300 bg-amber-50 px-4 text-xs font-extrabold text-amber-900 transition-transform active:scale-[0.97] dark:border-amber-500/50 dark:bg-amber-950/50 dark:text-amber-200"
            >
              <Trophy className="h-4 w-4" />
              <span>
                Hall da Fama
                {topEntry ? (
                  <span className="font-semibold opacity-80">
                    {" "}
                    • {topEntry.playerName.split(" ")[0]} lidera
                  </span>
                ) : null}
              </span>
              <ChevronRight className="h-3.5 w-3.5" />
            </a>
            <a
              href="#quizzes"
              onClick={() => soundEngine.click()}
              className="inline-flex min-h-[44px] shrink-0 snap-start items-center gap-2 rounded-full border-2 border-slate-300 bg-white px-4 text-xs font-extrabold text-slate-800 transition-transform active:scale-[0.97] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <Play className="h-4 w-4" />
              <span>Todos os quizzes ({quizzes.length})</span>
            </a>
            <a
              href="#escola"
              onClick={() => soundEngine.click()}
              className="inline-flex min-h-[44px] shrink-0 snap-start items-center gap-2 rounded-full border-2 border-slate-300 bg-white px-4 text-xs font-extrabold text-slate-800 transition-transform active:scale-[0.97] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <BookOpen className="h-4 w-4" />
              <span>Conheça a escola</span>
            </a>
          </nav>

          {/* Admin Quick Bar if logged in */}
          {isAdmin ? (
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Link
                href="/create"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#E21B3C] px-4 py-2 text-xs font-extrabold text-white shadow-sm"
              >
                <PlusSquare className="h-4 w-4" />
                Criar Novo Bloco de Perguntas
              </Link>
              <Link
                href="/admin/logs"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-extrabold text-white shadow-sm dark:bg-slate-800"
              >
                <Activity className="h-4 w-4 text-emerald-400" />
                Ver Logs e IPs em Tempo Real
              </Link>
            </div>
          ) : null}
        </div>

        {/* Right: Playable Interactive Warm-up Card */}
        <div className="lg:col-span-5">
          <Tilt3DCard maxTilt={5} className="surface-card rounded-3xl p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-amber-100 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">
                ⚡ Aquecimento Interativo
              </span>
              <span className="text-xs font-bold text-slate-400">
                Toque para testar
              </span>
            </div>

            <h2 className="mt-3.5 font-[family-name:var(--font-display)] text-base font-extrabold leading-snug text-slate-900 dark:text-white sm:text-lg">
              O que significa a sigla CETI no nome da nossa escola?
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {WARMUP_OPTIONS.map((opt, idx) => {
                const picked = warmupPicked === idx;
                const revealed = warmupPicked !== null;
                let stateClass = "opacity-100";
                if (revealed) {
                  if (opt.correct) stateClass = "ring-4 ring-slate-900 dark:ring-white";
                  else if (picked) stateClass = "opacity-80";
                  else stateClass = "opacity-40";
                }
                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => handleWarmupPick(idx)}
                    className={`btn-tactile flex min-h-[52px] items-center gap-2.5 rounded-xl ${opt.color} ${stateClass} px-3.5 py-3 text-left text-xs font-extrabold text-white`}
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-black/20 text-sm">
                      {opt.shape}
                    </span>
                    <span className="leading-tight">{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {warmupPicked !== null ? (
              <div
                className={`animate-pop-in mt-4 flex flex-col justify-between gap-2.5 rounded-2xl border-2 p-3.5 text-xs font-bold sm:flex-row sm:items-center ${
                  WARMUP_OPTIONS[warmupPicked].correct
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-100"
                    : "border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-100"
                }`}
              >
                <div className="flex items-center gap-2">
                  {WARMUP_OPTIONS[warmupPicked].correct ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <XCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                  )}
                  <span>
                    {WARMUP_OPTIONS[warmupPicked].correct
                      ? "Acertou! Centro Estadual de Tempo Integral!"
                      : "Quase! A certa é Centro Estadual de Tempo Integral."}
                  </span>
                </div>
                <Link
                  href="/play/ceti-boas-vindas"
                  className="shrink-0 rounded-lg bg-slate-900 px-3 py-2 text-center text-white dark:bg-white dark:text-slate-900"
                >
                  Quiz completo →
                </Link>
              </div>
            ) : null}
          </Tilt3DCard>
        </div>
      </section>

      {/* QUIZZES CATALOG */}
      <section id="quizzes" className="scroll-mt-20 space-y-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
              Quizzes da Visita • CETI Helvídio Nunes
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Escolha um bloco para jogar no seu celular ou apresentar no telão
              com PIN
            </p>
          </div>

          <div className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  soundEngine.click();
                }}
                className={`min-h-[38px] shrink-0 snap-start rounded-full px-4 py-1.5 text-xs font-extrabold transition ${
                  selectedCategory === cat
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                    : "border border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2">
          {filteredQuizzes.map((quiz, qIdx) => (
            <div
              key={`${selectedCategory}-${quiz.id}`}
              style={{ animationDelay: `${Math.min(qIdx, 5) * 40}ms` }}
              className="animate-pop-in-stagger surface-card flex flex-col justify-between overflow-hidden rounded-3xl"
            >
              {/* Colored top strip */}
              <div
                className="h-2.5 w-full"
                style={{ backgroundColor: quiz.accentColor }}
              />

              <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl text-white shadow-sm"
                        style={{ backgroundColor: quiz.accentColor }}
                      >
                        {quiz.icon}
                      </div>
                      <div>
                        <span className="inline-block rounded-md bg-slate-100 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                          {quiz.category} • {quiz.difficulty}
                        </span>
                        <h3 className="mt-1 font-[family-name:var(--font-display)] text-lg font-extrabold text-slate-900 dark:text-white">
                          {quiz.title}
                        </h3>
                      </div>
                    </div>

                    {isAdmin ? (
                      <div className="flex items-center gap-1.5">
                        <Link
                          href={`/create?edit=${quiz.id}`}
                          title="Editar quiz (Admin)"
                          className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <Pencil className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDeleteQuiz(quiz)}
                          disabled={deletingQuizId === quiz.id}
                          title="Excluir quiz (Admin)"
                          className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-slate-200 bg-white text-slate-600 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ) : null}
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {quiz.description}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-bold text-slate-500">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      <HelpCircle className="h-3.5 w-3.5 text-[#1368CE] dark:text-blue-400" />
                      {quiz.questions.length} perguntas
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      <Users className="h-3.5 w-3.5 text-[#26890C] dark:text-emerald-400" />
                      {quiz.plays} jogadas
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      <Clock className="h-3.5 w-3.5 text-[#D89E00] dark:text-amber-400" />~
                      {Math.max(1, Math.ceil((quiz.questions.length * 25) / 60))}{" "}
                      min
                    </span>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-2.5">
                  <Link
                    href={`/play/${quiz.id}`}
                    onClick={() => soundEngine.click()}
                    className="btn-tactile flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-[#26890C] px-3 py-3 text-sm font-extrabold text-white"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>Jogar Solo</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleOpenLiveRoom(quiz.id)}
                    disabled={hostingQuizId === quiz.id}
                    className="btn-tactile flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-[#46178F] px-3 py-3 text-sm font-extrabold text-white disabled:opacity-60"
                  >
                    {hostingQuizId === quiz.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Presentation className="h-4 w-4" />
                    )}
                    <span>Telão (PIN)</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* HALL OF FAME (+ guardrail tester, admin only) */}
      <section
        id="hall-da-fama"
        className="scroll-mt-20 grid grid-cols-1 gap-6 lg:grid-cols-12"
      >
        {/* Hall of Fame */}
        <div
          className={`surface-card rounded-3xl p-5 sm:p-6 ${
            isAdmin ? "lg:col-span-7" : "lg:col-span-12"
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-slate-900 dark:text-white">
                Hall da Fama dos Visitantes
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Melhores pontuações validadas no CETI Helvídio Nunes
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-2.5">
            {initialLeaderboard.length === 0 ? (
              <p className="rounded-2xl bg-slate-50 p-6 text-center text-sm text-slate-500 dark:bg-slate-900 dark:text-slate-400">
                Ainda não há pontuações. Seja o primeiro a jogar!
              </p>
            ) : (
              initialLeaderboard.slice(0, 6).map((entry, idx) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 px-3.5 py-3 dark:border-slate-800 dark:bg-slate-900/70"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                        idx === 0
                          ? "bg-amber-400 text-slate-950"
                          : idx === 1
                            ? "bg-slate-300 text-slate-950"
                            : idx === 2
                              ? "bg-orange-300 text-slate-950"
                              : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span className="shrink-0 text-xl">{entry.avatar}</span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                        {entry.playerName}
                      </p>
                      <p className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {entry.quizTitle} • {entry.correctCount}/
                        {entry.totalQuestions} acertos
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="font-[family-name:var(--font-display)] text-base font-extrabold text-[#26890C] dark:text-emerald-400">
                      {entry.score.toLocaleString("pt-BR")}
                    </span>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      pts
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Guardrail Demo — admin only, never shown to students */}
        {isAdmin ? (
        <div className="surface-card flex flex-col justify-between rounded-3xl p-5 sm:p-6 lg:col-span-5">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-xl font-extrabold text-slate-900 dark:text-white">
                  Filtro de Nomes Reais (IBGE)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ambiente escolar seguro contra apelidos e piadas
                </p>
              </div>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Todo visitante tem o nome validado na{" "}
              <strong className="text-slate-900 dark:text-white">
                API oficial do IBGE
              </strong>{" "}
              + filtro anti-trocadilhos antes de aparecer no telão. Experimente:
            </p>

            <div className="mt-3.5 flex flex-wrap gap-1.5">
              {[
                "Maria Clara",
                "João Pedro",
                "gente boa",
                "Super Gamer",
              ].map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => runGuardrailTest(example)}
                  className="min-h-[34px] rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700 transition active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  &ldquo;{example}&rdquo;
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                runGuardrailTest();
              }}
              className="mt-4 flex gap-2"
            >
              <input
                type="text"
                value={testName}
                onChange={(e) => setTestName(e.target.value)}
                placeholder="Digite um nome para testar..."
                enterKeyHint="search"
                className="w-full rounded-xl border-2 border-slate-200 bg-white px-3.5 py-2.5 text-base font-semibold text-slate-900 placeholder:text-slate-400 focus:border-[#46178F] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-violet-400"
              />
              <button
                type="submit"
                disabled={testingName || !testName.trim()}
                className="min-h-[44px] shrink-0 rounded-xl bg-[#46178F] px-4 py-2.5 text-xs font-extrabold text-white disabled:opacity-50"
              >
                {testingName ? "..." : "Validar"}
              </button>
            </form>

            {testResult ? (
              <div
                className={`animate-pop-in mt-4 flex items-start gap-2.5 rounded-2xl border-2 p-3.5 text-xs ${
                  testResult.valid
                    ? "border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-100"
                    : "border-rose-200 bg-rose-50 text-rose-950 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-100"
                }`}
              >
                {testResult.valid ? (
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                )}
                <div>
                  <p className="font-extrabold">
                    {testResult.valid
                      ? `Aceito: ${testResult.normalizedName}`
                      : "Bloqueado pelo Guardrail"}
                  </p>
                  <p className="mt-0.5 opacity-90">
                    {testResult.valid
                      ? testResult.source === "ibge"
                        ? `Confirmado no Censo IBGE (${testResult.ibgeFrequency?.toLocaleString(
                            "pt-BR"
                          )} registros).`
                        : "Confirmado na base de nomes brasileiros."
                      : testResult.reason}
                  </p>
                </div>
              </div>
            ) : null}
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs dark:border-slate-800">
            <span className="font-semibold text-slate-500 dark:text-slate-400">
              Criação restrita a administradores
            </span>
            <Link
              href={isAdmin ? "/create" : "/admin/login"}
              className="inline-flex items-center gap-1 font-extrabold text-[#46178F] hover:underline dark:text-violet-300"
            >
              <Lock className="h-3.5 w-3.5" />
              {isAdmin ? "Abrir Estúdio" : "Login Admin"}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
        ) : null}
      </section>

      {/* SCHOOL SHOWCASE */}
      <section id="escola" className="scroll-mt-20 space-y-4">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-slate-900 dark:text-white">
            Por que estudar no CETI Helvídio Nunes?
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Conheça os pilares que transformam o dia a dia dos nossos estudantes
          </p>
        </div>

        <div className="-mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
          {SCHOOL_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="surface-card w-[78%] shrink-0 snap-start rounded-2xl p-5 text-left sm:w-auto"
              >
                <div
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${pillar.accent} text-white shadow-sm`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-3.5 font-[family-name:var(--font-display)] text-base font-extrabold text-slate-900 dark:text-white">
                  {pillar.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {pillar.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
