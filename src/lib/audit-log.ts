import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import type { AuditAction, AuditLogEntry } from "@/types/quiz";

// On Vercel Serverless, process.cwd() is read-only; use /tmp automatically
const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), "ceti-helvidio-nunes")
  : path.join(process.cwd(), ".data");
const LOGS_PATH = path.join(DATA_DIR, "audit-logs.json");
const MAX_LOGS = 500;

type LogListener = (entry: AuditLogEntry) => void;

interface GlobalLogState {
  logs: AuditLogEntry[] | null;
  listeners: Set<LogListener>;
}

const globalForLogs = globalThis as unknown as {
  __CETI_AUDIT_LOGS__?: GlobalLogState;
};

const logState: GlobalLogState =
  globalForLogs.__CETI_AUDIT_LOGS__ ??
  (globalForLogs.__CETI_AUDIT_LOGS__ = {
    logs: null,
    listeners: new Set<LogListener>(),
  });

function loadLogs(): AuditLogEntry[] {
  if (logState.logs) return logState.logs;
  try {
    if (fs.existsSync(LOGS_PATH)) {
      const parsed = JSON.parse(
        fs.readFileSync(LOGS_PATH, "utf-8")
      ) as AuditLogEntry[];
      if (Array.isArray(parsed)) {
        logState.logs = parsed;
        return logState.logs;
      }
    }
  } catch {
    // ignore read errors
  }
  logState.logs = [];
  return logState.logs;
}

function persistLogs(): void {
  if (!logState.logs) return;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(
      LOGS_PATH,
      JSON.stringify(logState.logs, null, 2),
      "utf-8"
    );
  } catch {
    // ignore write errors
  }
}

export function listAuditLogs(limit = 150): AuditLogEntry[] {
  return loadLogs().slice(0, limit);
}

export function recordAuditLog(params: {
  action: AuditAction;
  actor: string;
  ip: string;
  userAgent: string;
  details: string;
  severity?: AuditLogEntry["severity"];
}): AuditLogEntry {
  const logs = loadLogs();
  const entry: AuditLogEntry = {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    action: params.action,
    actor: params.actor,
    ip: params.ip,
    userAgent: params.userAgent,
    details: params.details,
    severity: params.severity ?? "info",
  };

  logs.unshift(entry);
  if (logs.length > MAX_LOGS) {
    logs.length = MAX_LOGS;
  }
  persistLogs();

  for (const listener of logState.listeners) {
    try {
      listener(entry);
    } catch {
      // ignore subscriber errors
    }
  }

  return entry;
}

export function subscribeAuditLogs(listener: LogListener): () => void {
  logState.listeners.add(listener);
  return () => {
    logState.listeners.delete(listener);
  };
}
