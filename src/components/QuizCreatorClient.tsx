"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Trash2,
  Save,
  CheckCircle2,
  Clock,
  Zap,
  Sparkles,
  Loader2,
} from "lucide-react";
import type { QuestionType, Quiz, QuizQuestion } from "@/types/quiz";
import { ANSWER_STYLES } from "@/lib/quiz-ui";
import { soundEngine } from "@/lib/sound-engine";

interface QuizCreatorClientProps {
  initialQuiz?: Quiz | null;
}

function createEmptyQuestion(index: number): QuizQuestion {
  return {
    id: `draft-${Date.now()}-${index}`,
    text: "",
    type: "multiple_choice",
    options: ["", "", "", ""],
    correctIndex: 0,
    timeLimit: 20,
    pointsMultiplier: 1,
    explanation: "",
  };
}

export function QuizCreatorClient({ initialQuiz }: QuizCreatorClientProps) {
  const router = useRouter();
  const [title, setTitle] = useState(
    initialQuiz?.title ?? "Novo Quiz • CETI Helvídio Nunes"
  );
  const [description, setDescription] = useState(
    initialQuiz?.description ??
      "Quiz interativo criado para receber alunos visitantes no CETI Helvídio Nunes."
  );
  const [category, setCategory] = useState<Quiz["category"]>(
    initialQuiz?.category ?? "Institucional"
  );
  const [difficulty, setDifficulty] = useState<Quiz["difficulty"]>(
    initialQuiz?.difficulty ?? "Fácil"
  );
  const [questions, setQuestions] = useState<QuizQuestion[]>(
    initialQuiz?.questions?.length
      ? initialQuiz.questions
      : [createEmptyQuestion(1)]
  );
  const [activeIdx, setActiveIdx] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeQuestion = questions[activeIdx] ?? questions[0];

  const updateActiveQuestion = (patch: Partial<QuizQuestion>) => {
    setQuestions((prev) =>
      prev.map((q, idx) => (idx === activeIdx ? { ...q, ...patch } : q))
    );
  };

  const handleTypeChange = (type: QuestionType) => {
    soundEngine.click();
    if (type === "true_false") {
      updateActiveQuestion({
        type,
        options: ["Verdadeiro", "Falso"],
        correctIndex: activeQuestion.correctIndex > 1 ? 0 : activeQuestion.correctIndex,
      });
    } else {
      updateActiveQuestion({
        type,
        options:
          activeQuestion.options.length === 4
            ? activeQuestion.options
            : [
                activeQuestion.options[0] ?? "",
                activeQuestion.options[1] ?? "",
                "",
                "",
              ],
      });
    }
  };

  const handleOptionTextChange = (optIdx: number, value: string) => {
    const next = [...activeQuestion.options];
    next[optIdx] = value;
    updateActiveQuestion({ options: next });
  };

  const addQuestion = () => {
    soundEngine.click();
    setQuestions((prev) => [...prev, createEmptyQuestion(prev.length + 1)]);
    setActiveIdx(questions.length);
  };

  const removeQuestion = (idx: number) => {
    if (questions.length <= 1) return;
    soundEngine.click();
    setQuestions((prev) => prev.filter((_, i) => i !== idx));
    setActiveIdx((prev) => Math.max(0, prev >= idx ? prev - 1 : prev));
  };

  const handleSave = async () => {
    if (saving) return;
    setError(null);
    setSaving(true);

    try {
      const res = await fetch("/api/quizzes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: initialQuiz?.id,
          title,
          description,
          category,
          difficulty,
          accentColor: initialQuiz?.accentColor ?? "#7C3AED",
          icon: initialQuiz?.icon ?? "🎯",
          plays: initialQuiz?.plays ?? 0,
          createdBy: initialQuiz?.createdBy ?? "Professor CETI Helvídio Nunes",
          createdAt: initialQuiz?.createdAt,
          questions,
        }),
      });
      const data = (await res.json()) as { quiz?: Quiz; error?: string };
      if (!res.ok || !data.quiz) {
        setError(data.error ?? "Não foi possível salvar o quiz.");
        soundEngine.wrong();
        return;
      }
      soundEngine.correct();
      router.push("/quizzes");
      router.refresh();
    } catch {
      setError("Erro ao salvar o quiz. Tente novamente.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-6 sm:py-8 md:pb-16">
      {/* Top Studio Bar */}
      <div className="surface-card mb-6 flex flex-col justify-between gap-4 rounded-3xl p-5 sm:flex-row sm:items-center">
        <div className="flex-1 space-y-2">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#E21B3C] dark:text-rose-400">
            <Sparkles className="h-4 w-4" />
            <span>Estúdio Administrativo • CETI Helvídio Nunes</span>
          </div>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Título do Quiz"
            className="w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-2.5 font-[family-name:var(--font-display)] text-xl font-extrabold text-slate-900 focus:border-[#46178F] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-violet-400"
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Descrição breve para os visitantes..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-medium text-slate-700 focus:border-[#46178F] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:focus:border-violet-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as Quiz["category"])}
            className="rounded-xl border-2 border-slate-200 bg-white px-3 py-2.5 text-xs font-extrabold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <option value="Institucional">Institucional</option>
            <option value="Tecnologia">Tecnologia</option>
            <option value="ENEM & Cultura">ENEM & Cultura</option>
            <option value="Vida Escolar">Vida Escolar</option>
            <option value="Personalizado">Personalizado</option>
          </select>

          <select
            value={difficulty}
            onChange={(e) =>
              setDifficulty(e.target.value as Quiz["difficulty"])
            }
            className="rounded-xl border-2 border-slate-200 bg-white px-3 py-2.5 text-xs font-extrabold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <option value="Fácil">Fácil</option>
            <option value="Médio">Médio</option>
            <option value="Desafiador">Desafiador</option>
          </select>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="btn-tactile flex min-h-[46px] items-center gap-2 rounded-2xl bg-[#26890C] px-6 py-3 text-sm font-extrabold text-white disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>Salvar Quiz</span>
          </button>
        </div>
      </div>

      {error ? (
        <div className="mb-5 rounded-2xl border-2 border-rose-200 bg-rose-50 p-4 text-sm font-bold text-rose-800">
          {error}
        </div>
      ) : null}

      {/* 3-Column Kahoot Creator Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Slides List */}
        <aside className="surface-card rounded-3xl p-4 lg:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Perguntas ({questions.length})
            </span>
          </div>

          <div className="space-y-2">
            {questions.map((q, idx) => (
              <div
                key={q.id}
                className={`flex items-center justify-between gap-2 rounded-2xl border-2 p-3 transition ${
                  idx === activeIdx
                    ? "border-[#46178F] bg-violet-50"
                    : "border-slate-200 bg-slate-50 hover:bg-slate-100"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className="flex-1 text-left"
                >
                  <span className="block text-[11px] font-extrabold text-[#46178F]">
                    #{idx + 1} •{" "}
                    {q.type === "true_false" ? "V ou F" : "Múltipla"}
                  </span>
                  <span className="line-clamp-1 text-xs font-bold text-slate-900">
                    {q.text.trim() || "Sem enunciado..."}
                  </span>
                </button>
                {questions.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => removeQuestion(idx)}
                    aria-label="Remover pergunta"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-100 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addQuestion}
            className="btn-tactile mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#46178F] px-4 py-3 text-xs font-extrabold text-white"
          >
            <Plus className="h-4 w-4" />
            <span>Adicionar Pergunta</span>
          </button>
        </aside>

        {/* Center: Question Editor Stage */}
        <section className="surface-card rounded-3xl p-6 lg:col-span-6">
          <label className="mb-2 block text-xs font-extrabold uppercase tracking-wider text-slate-500">
            Enunciado da Pergunta #{activeIdx + 1}
          </label>
          <textarea
            rows={3}
            value={activeQuestion.text}
            onChange={(e) => updateActiveQuestion({ text: e.target.value })}
            placeholder="Digite a pergunta sobre o CETI Helvídio Nunes ou tema da aula..."
            className="w-full rounded-2xl border-2 border-slate-200 bg-slate-50 p-4 font-[family-name:var(--font-display)] text-lg font-bold text-slate-900 placeholder:text-slate-400 focus:border-[#46178F] focus:bg-white focus:outline-none"
          />

          <div className="mt-5">
            <span className="mb-2 block text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Alternativas (clique no ícone ✓ para marcar a correta)
            </span>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {activeQuestion.options.map((opt, idx) => {
                const style = ANSWER_STYLES[idx % ANSWER_STYLES.length];
                const isCorrect = activeQuestion.correctIndex === idx;
                return (
                  <div
                    key={idx}
                    className={`flex items-center gap-2.5 rounded-2xl border p-3 ${style.bg} ${style.border} ${
                      isCorrect ? "ring-4 ring-slate-900" : "opacity-90"
                    }`}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/25 text-base font-black text-white">
                      {style.shape}
                    </span>
                    <input
                      type="text"
                      value={opt}
                      disabled={activeQuestion.type === "true_false"}
                      onChange={(e) => handleOptionTextChange(idx, e.target.value)}
                      placeholder={`Alternativa ${style.label}`}
                      className="w-full bg-transparent text-sm font-bold text-white placeholder:text-white/70 focus:outline-none disabled:cursor-default"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.click();
                        updateActiveQuestion({ correctIndex: idx });
                      }}
                      title="Marcar como resposta correta"
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition ${
                        isCorrect
                          ? "bg-white text-[#26890C]"
                          : "bg-black/25 text-white/70 hover:bg-black/40"
                      }`}
                    >
                      <CheckCircle2 className="h-5 w-5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-5">
            <label className="mb-2 block text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Curiosidade / Explicação após a resposta (opcional)
            </label>
            <input
              type="text"
              value={activeQuestion.explanation ?? ""}
              onChange={(e) =>
                updateActiveQuestion({ explanation: e.target.value })
              }
              placeholder="Ex.: No CETI Helvídio Nunes temos laboratórios modernos e eletivas..."
              className="w-full rounded-xl border-2 border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#46178F] focus:bg-white focus:outline-none"
            />
          </div>
        </section>

        {/* Right: Settings Panel */}
        <aside className="surface-card space-y-5 rounded-3xl p-5 lg:col-span-3">
          <div>
            <span className="mb-2 block text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Tipo de Pergunta
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleTypeChange("multiple_choice")}
                className={`rounded-xl px-3 py-2.5 text-xs font-extrabold transition ${
                  activeQuestion.type === "multiple_choice"
                    ? "bg-[#46178F] text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                4 Opções
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange("true_false")}
                className={`rounded-xl px-3 py-2.5 text-xs font-extrabold transition ${
                  activeQuestion.type === "true_false"
                    ? "bg-[#46178F] text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                V ou F
              </button>
            </div>
          </div>

          <div>
            <span className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500">
              <Clock className="h-3.5 w-3.5 text-[#1368CE]" />
              Limite de Tempo
            </span>
            <div className="grid grid-cols-2 gap-2">
              {[10, 15, 20, 30].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => updateActiveQuestion({ timeLimit: sec })}
                  className={`rounded-xl py-2 text-xs font-extrabold transition ${
                    activeQuestion.timeLimit === sec
                      ? "bg-[#1368CE] text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {sec} segundos
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500">
              <Zap className="h-3.5 w-3.5 text-[#D89E00]" />
              Pontuação
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => updateActiveQuestion({ pointsMultiplier: 1 })}
                className={`rounded-xl py-2 text-xs font-extrabold transition ${
                  activeQuestion.pointsMultiplier === 1
                    ? "bg-[#D89E00] text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                Padrão (1x)
              </button>
              <button
                type="button"
                onClick={() => updateActiveQuestion({ pointsMultiplier: 2 })}
                className={`rounded-xl py-2 text-xs font-extrabold transition ${
                  activeQuestion.pointsMultiplier === 2
                    ? "bg-[#D89E00] text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                Dobro (2x)
              </button>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
