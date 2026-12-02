"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  Search,
  ShieldAlert,
  CheckCircle2,
  Info,
  AlertTriangle,
  Globe,
  Monitor,
  Clock,
} from "lucide-react";
import type { AuditLogEntry } from "@/types/quiz";

const ACTION_LABELS: Record<AuditLogEntry["action"], string> = {
  ADMIN_LOGIN: "Login Admin",
  ADMIN_LOGIN_FAILED: "Login Recusado",
  ADMIN_LOGOUT: "Logout Admin",
  QUIZ_CREATED: "Quiz Criado",
  QUIZ_UPDATED: "Quiz Editado",
  QUIZ_DELETED: "Quiz Excluído",
  UNAUTHORIZED_QUIZ_ATTEMPT: "Tentativa Bloqueada",
  ROOM_CREATED: "Sala Aberta",
  PLAYER_JOINED: "Aluno na Sala",
  SCORE_RECORDED: "Pontuação Salva",
  NAME_BLOCKED: "Nome Bloqueado",
  NAME_VALIDATED: "Nome Validado",
};

const FILTER_GROUPS = [
  { id: "all", label: "Todos" },
  { id: "security", label: "Segurança & Bloqueios" },
  { id: "quizzes", label: "Quizzes (Admin)" },
  { id: "players", label: "Alunos & Partidas" },
] as const;

export function AdminLogsClient({
  initialLogs,
}: {
  initialLogs: AuditLogEntry[];
}) {
  const [logs, setLogs] = useState<AuditLogEntry[]>(initialLogs);
  const [connected, setConnected] = useState(false);
  const [filter, setFilter] = useState<string>("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    let closed = false;
    const es = new EventSource("/api/logs/stream");

    es.onopen = () => {
      if (!closed) setConnected(true);
    };

    es.onmessage = (event) => {
      if (closed) return;
      try {
        const msg = JSON.parse(event.data) as
          | { type: "init"; logs: AuditLogEntry[] }
          | { type: "entry"; entry: AuditLogEntry };
        if (msg.type === "init" && Array.isArray(msg.logs)) {
          setLogs(msg.logs);
          setConnected(true);
        } else if (msg.type === "entry" && msg.entry) {
          setLogs((prev) => {
            if (prev.some((l) => l.id === msg.entry.id)) return prev;
            return [msg.entry, ...prev].slice(0, 250);
          });
        }
      } catch {
        // ignore parse errors
      }
    };

    es.onerror = () => {
      if (!closed) setConnected(false);
    };

    return () => {
      closed = true;
      es.close();
    };
  }, []);

  const filteredLogs = logs.filter((item) => {
    if (filter === "security") {
      if (
        ![
          "ADMIN_LOGIN",
          "ADMIN_LOGIN_FAILED",
          "ADMIN_LOGOUT",
          "UNAUTHORIZED_QUIZ_ATTEMPT",
          "NAME_BLOCKED",
        ].includes(item.action)
      ) {
        return false;
      }
    } else if (filter === "quizzes") {
      if (
        !["QUIZ_CREATED", "QUIZ_UPDATED", "QUIZ_DELETED"].includes(item.action)
      ) {
        return false;
      }
    } else if (filter === "players") {
      if (
        ![
          "ROOM_CREATED",
          "PLAYER_JOINED",
          "SCORE_RECORDED",
          "NAME_VALIDATED",
        ].includes(item.action)
      ) {
        return false;
      }
    }

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return (
        item.ip.toLowerCase().includes(q) ||
        item.actor.toLowerCase().includes(q) ||
        item.details.toLowerCase().includes(q) ||
        ACTION_LABELS[item.action].toLowerCase().includes(q)
      );
    }

    return true;
  });

  const severityBadge = (sev: AuditLogEntry["severity"]) => {
    if (sev === "danger")
      return {
        cls: "bg-rose-100 text-rose-800 border-rose-200",
        Icon: ShieldAlert,
      };
    if (sev === "warning")
      return {
        cls: "bg-amber-100 text-amber-900 border-amber-200",
        Icon: AlertTriangle,
      };
    if (sev === "success")
      return {
        cls: "bg-emerald-100 text-emerald-800 border-emerald-200",
        Icon: CheckCircle2,
      };
    return {
      cls: "bg-slate-100 text-slate-700 border-slate-200",
      Icon: Info,
    };
  };

  return (
    <main className="mx-auto max-w-7xl px-4 pb-28 pt-6 sm:px-6 sm:py-8 md:pb-16">
      <div className="surface-card rounded-3xl p-5 sm:p-8">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 sm:flex-row sm:items-center sm:pb-6">
          <div>
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold ${
                  connected
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300"
                    : "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    connected ? "animate-pulse bg-emerald-500" : "bg-amber-500"
                  }`}
                />
                {connected ? "AO VIVO (SSE)" : "Reconectando..."}
              </span>
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                {filteredLogs.length} eventos
              </span>
            </div>
            <h1 className="mt-2 flex items-center gap-2 font-[family-name:var(--font-display)] text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
              <Activity className="h-6 w-6 text-[#46178F] dark:text-violet-400" />
              Auditoria & Logs em Tempo Real
            </h1>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 sm:text-sm">
              Acompanhe ações administrativas, tentativas bloqueadas e o IP de
              cada usuário.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por IP, nome ou ação..."
              enterKeyHint="search"
              className="w-full rounded-xl border-2 border-slate-200 bg-white py-2.5 pl-10 pr-4 text-base font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#46178F] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:border-violet-400 sm:text-sm"
            />
          </div>
        </div>

        {/* Filter Pills */}
        <div className="mt-4 flex flex-wrap gap-2">
          {FILTER_GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setFilter(g.id)}
              className={`min-h-[36px] rounded-full px-4 py-1.5 text-xs font-extrabold transition ${
                filter === g.id
                  ? "bg-[#46178F] text-white shadow-sm"
                  : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>

        {/* Mobile Cards (< md) */}
        <div className="mt-5 space-y-3 md:hidden">
          {filteredLogs.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-slate-200 py-12 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
              Nenhum evento encontrado.
            </div>
          ) : (
            filteredLogs.map((entry) => {
              const { cls, Icon } = severityBadge(entry.severity);
              const dt = new Date(entry.timestamp);
              const timeStr = dt.toLocaleTimeString("pt-BR", {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
              });
              return (
                <div
                  key={entry.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-900/70"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${cls}`}
                    >
                      <Icon className="h-3 w-3" />
                      {ACTION_LABELS[entry.action]}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {timeStr}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-extrabold text-slate-900 dark:text-white">
                      {entry.actor}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-300 dark:bg-slate-950">
                      <Globe className="h-3 w-3" />
                      {entry.ip}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {entry.details}
                  </p>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Real-time Logs Table (md+) */}
        <div className="mt-6 hidden overflow-x-auto md:block">
          {filteredLogs.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-slate-200 py-14 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
              Nenhum evento encontrado para este filtro.
            </div>
          ) : (
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b-2 border-slate-200 text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-3 pr-4">Horário</th>
                  <th className="py-3 pr-4">Evento</th>
                  <th className="py-3 pr-4">Usuário / Ator</th>
                  <th className="py-3 pr-4">IP & Dispositivo</th>
                  <th className="py-3">Detalhes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredLogs.map((entry) => {
                  const { cls, Icon } = severityBadge(entry.severity);
                  const dt = new Date(entry.timestamp);
                  const timeStr = dt.toLocaleTimeString("pt-BR", {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                  });
                  const dateStr = dt.toLocaleDateString("pt-BR", {
                    day: "2-digit",
                    month: "2-digit",
                  });
                  return (
                    <tr
                      key={entry.id}
                      className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="whitespace-nowrap py-3.5 pr-4 text-xs font-semibold text-slate-600 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          {dateStr} {timeStr}
                        </span>
                      </td>
                      <td className="whitespace-nowrap py-3.5 pr-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-extrabold ${cls}`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          {ACTION_LABELS[entry.action]}
                        </span>
                      </td>
                      <td className="whitespace-nowrap py-3.5 pr-4 font-bold text-slate-900 dark:text-white">
                        {entry.actor}
                      </td>
                      <td className="whitespace-nowrap py-3.5 pr-4 text-xs">
                        <span className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2 py-0.5 font-mono font-bold text-emerald-300 dark:bg-slate-950">
                          <Globe className="h-3 w-3" />
                          {entry.ip}
                        </span>
                        <span className="mt-1 flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                          <Monitor className="h-3 w-3" />
                          {entry.userAgent}
                        </span>
                      </td>
                      <td className="py-3.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                        {entry.details}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </main>
  );
}
