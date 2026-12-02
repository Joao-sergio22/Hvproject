"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, Loader2, ShieldAlert, ArrowLeft } from "lucide-react";

interface AdminLoginFormProps {
  redirectTo?: string;
  heading?: string;
  subtitle?: string;
}

export function AdminLoginForm({
  redirectTo = "/create",
  heading = "Acesso Administrativo",
  subtitle = "Somente administradores do CETI Helvídio Nunes podem criar ou editar blocos de perguntas e acessar os logs em tempo real.",
}: AdminLoginFormProps) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = (await res.json()) as {
        authenticated?: boolean;
        error?: string;
      };
      if (!res.ok || !data.authenticated) {
        setError(data.error ?? "Credenciais inválidas.");
        return;
      }
      router.push(redirectTo);
      router.refresh();
    } catch {
      setError("Erro de conexão ao tentar entrar.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="surface-card mx-auto mb-20 max-w-md rounded-3xl p-6 sm:p-8 md:mb-0">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#46178F] text-white shadow-sm">
          <Lock className="h-5 w-5" />
        </div>
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#46178F] dark:text-violet-300">
            CETI Helvídio Nunes
          </span>
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-slate-900 dark:text-white">
            {heading}
          </h1>
        </div>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        {subtitle}
      </p>

      <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
        <strong>Visitante ou aluno?</strong> Você não precisa fazer login para
        jogar!{" "}
        <Link href="/" className="font-bold underline">
          Voltar para os quizzes
        </Link>
        .
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="admin-username"
            className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
          >
            Usuário Administrador
          </label>
          <input
            id="admin-username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="admin"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            enterKeyHint="next"
            required
            className="w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-base font-semibold text-slate-900 placeholder:text-slate-400 focus:border-[#46178F] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-violet-400"
          />
        </div>

        <div>
          <label
            htmlFor="admin-password"
            className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
          >
            Senha
          </label>
          <input
            id="admin-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            autoComplete="current-password"
            enterKeyHint="done"
            required
            className="w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-base font-semibold text-slate-900 placeholder:text-slate-400 focus:border-[#46178F] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-violet-400"
          />
        </div>

        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border-2 border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200"
          >
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
            <span>{error}</span>
          </div>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          className="btn-tactile flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#46178F] px-5 py-3.5 text-sm font-extrabold text-white disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Verificando...</span>
            </>
          ) : (
            <span>Entrar como Administrador</span>
          )}
        </button>
      </form>

      <div className="mt-5 border-t border-slate-100 pt-4 text-center dark:border-slate-800">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar ao início sem login
        </Link>
      </div>
    </div>
  );
}
