"use client";

import { useState } from "react";
import { ShieldCheck, ShieldAlert, Loader2, ArrowRight } from "lucide-react";
import type { NameValidationResult } from "@/types/quiz";
import { PLAYER_AVATARS } from "@/lib/quiz-ui";
import { soundEngine } from "@/lib/sound-engine";

interface NameGuardrailInputProps {
  ctaLabel: string;
  onValidated: (payload: {
    playerName: string;
    avatar: string;
    validation: NameValidationResult;
  }) => void | Promise<void>;
  externalError?: string | null;
  submitting?: boolean;
}

export function NameGuardrailInput({
  ctaLabel,
  onValidated,
  externalError,
  submitting = false,
}: NameGuardrailInputProps) {
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState<string>(PLAYER_AVATARS[0]);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<NameValidationResult | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (checking || submitting) return;

    setChecking(true);
    setResult(null);

    try {
      const res = await fetch("/api/validate-name", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = (await res.json()) as NameValidationResult;
      setResult(data);

      if (!data.valid) {
        soundEngine.wrong();
        return;
      }

      soundEngine.correct();
      await onValidated({
        playerName: data.normalizedName,
        avatar,
        validation: data,
      });
    } catch {
      setResult({
        valid: false,
        normalizedName: "",
        reason: "Erro ao validar o nome. Tente novamente.",
      });
    } finally {
      setChecking(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
      {/* Guardrail info pill */}
      <div className="flex items-start gap-2.5 rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-950 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-100">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
        <p className="leading-relaxed">
          <strong className="font-extrabold">
            Identificação com Nome Real (IBGE):
          </strong>{" "}
          Não precisa criar conta! Basta informar seu{" "}
          <strong>nome real brasileiro</strong> (ex.: <em>Maria Clara</em>,{" "}
          <em>João Pedro</em>). Apelidos e trocadilhos são bloqueados.
        </p>
      </div>

      {/* Avatar Picker */}
      <div>
        <span className="mb-2 block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-400">
          Escolha seu avatar
        </span>
        <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
          {PLAYER_AVATARS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setAvatar(item);
                soundEngine.click();
              }}
              className={`flex h-12 items-center justify-center rounded-xl border-2 text-2xl transition-all active:scale-95 ${
                avatar === item
                  ? "scale-105 border-[#46178F] bg-violet-100 dark:border-violet-400 dark:bg-violet-900/50"
                  : "border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/80"
              }`}
              aria-label={`Selecionar avatar ${item}`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {/* Name Input */}
      <div>
        <label
          htmlFor="student-real-name"
          className="mb-2 block text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-400"
        >
          Seu nome real (Nome ou Nome e Sobrenome)
        </label>
        <input
          id="student-real-name"
          type="text"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (result) setResult(null);
          }}
          placeholder="Ex.: Gabriel Silva ou Ana Beatriz"
          maxLength={45}
          autoComplete="given-name"
          enterKeyHint="go"
          className="w-full rounded-2xl border-2 border-slate-200 bg-white px-4 py-3.5 text-base font-bold text-slate-900 placeholder:text-slate-400 focus:border-[#46178F] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-violet-400"
        />
      </div>

      {/* Validation feedback */}
      {result && !result.valid ? (
        <div
          role="alert"
          className="animate-pop-in flex items-start gap-2.5 rounded-2xl border-2 border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-100"
        >
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
          <div>
            <p className="font-extrabold text-rose-800 dark:text-rose-200">
              Nome bloqueado pelo Guardrail
            </p>
            <p className="mt-0.5 text-xs text-rose-700 dark:text-rose-200/90">
              {result.reason}
            </p>
          </div>
        </div>
      ) : null}

      {result && result.valid ? (
        <div className="animate-pop-in flex items-center gap-2 rounded-2xl border-2 border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-100">
          <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <span>
            Nome validado: <strong>{result.normalizedName}</strong>{" "}
            {result.source === "ibge"
              ? `(Base oficial IBGE${
                  result.ibgeFrequency
                    ? ` • ${result.ibgeFrequency.toLocaleString("pt-BR")} registros`
                    : ""
                })`
              : "(Base de Nomes Brasileiros)"}
          </span>
        </div>
      ) : null}

      {externalError ? (
        <div
          role="alert"
          className="animate-pop-in flex items-start gap-2.5 rounded-2xl border-2 border-rose-200 bg-rose-50 p-3.5 text-sm font-semibold text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-100"
        >
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
          <span>{externalError}</span>
        </div>
      ) : null}

      <button
        type="submit"
        disabled={checking || submitting || !name.trim()}
        className="btn-tactile flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#26890C] px-6 py-4 text-base font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-50"
      >
        {checking || submitting ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>Validando nome real...</span>
          </>
        ) : (
          <>
            <span>{ctaLabel}</span>
            <ArrowRight className="h-5 w-5" />
          </>
        )}
      </button>
    </form>
  );
}
