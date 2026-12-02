import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import type {
  LeaderboardEntry,
  LivePlayer,
  LiveRoom,
  Quiz,
  RoomStatus,
} from "@/types/quiz";
import { SEED_QUIZZES } from "./seed-quizzes";

interface PersistedData {
  quizzes: Quiz[];
  leaderboard: LeaderboardEntry[];
}

// On Vercel Serverless, process.cwd() is read-only; use /tmp automatically
const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), "ceti-helvidio-nunes")
  : path.join(process.cwd(), ".data");
const STORE_PATH = path.join(DATA_DIR, "store.json");

type RoomListener = (room: LiveRoom) => void;

interface GlobalStoreState {
  data: PersistedData | null;
  rooms: Map<string, LiveRoom>;
  listeners: Map<string, Set<RoomListener>>;
}

const globalForStore = globalThis as unknown as {
  __CETI_QUIZ_STORE__?: GlobalStoreState;
};

const state: GlobalStoreState =
  globalForStore.__CETI_QUIZ_STORE__ ??
  (globalForStore.__CETI_QUIZ_STORE__ = {
    data: null,
    rooms: new Map<string, LiveRoom>(),
    listeners: new Map<string, Set<RoomListener>>(),
  });

function loadPersistedData(): PersistedData {
  if (state.data) return state.data;

  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, "utf-8");
      const parsed = JSON.parse(raw) as PersistedData;
      if (Array.isArray(parsed.quizzes) && parsed.quizzes.length > 0) {
        state.data = {
          quizzes: parsed.quizzes,
          leaderboard: Array.isArray(parsed.leaderboard)
            ? parsed.leaderboard
            : [],
        };
        return state.data;
      }
    }
  } catch {
    // Fallback to seed data if file is unreadable
  }

  state.data = {
    quizzes: structuredClone(SEED_QUIZZES),
    leaderboard: [
      {
        id: "seed-lb-1",
        playerName: "Maria Eduarda",
        avatar: "🚀",
        quizId: "ceti-boas-vindas",
        quizTitle: "Conheça o CETI Helvídio Nunes!",
        score: 4850,
        correctCount: 5,
        totalQuestions: 5,
        mode: "solo",
        createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
      },
      {
        id: "seed-lb-2",
        playerName: "João Pedro",
        avatar: "🤖",
        quizId: "ceti-tech-futuro",
        quizTitle: "Tecnologia, IA & Futuro Profissional",
        score: 4120,
        correctCount: 4,
        totalQuestions: 4,
        mode: "live",
        createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
      },
      {
        id: "seed-lb-3",
        playerName: "Ana Clara",
        avatar: "🦉",
        quizId: "ceti-boas-vindas",
        quizTitle: "Conheça o CETI Helvídio Nunes!",
        score: 3920,
        correctCount: 4,
        totalQuestions: 5,
        mode: "solo",
        createdAt: new Date(Date.now() - 1000 * 60 * 20).toISOString(),
      },
    ],
  };

  persistData();
  return state.data;
}

function persistData(): void {
  if (!state.data) return;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(state.data, null, 2), "utf-8");
  } catch {
    // Ignore write errors in read-only environments
  }
}

// ---------- QUIZZES ----------

export function listQuizzes(): Quiz[] {
  return loadPersistedData().quizzes;
}

export function getQuizById(id: string): Quiz | undefined {
  return loadPersistedData().quizzes.find((q) => q.id === id);
}

export function saveQuiz(quiz: Quiz): Quiz {
  const db = loadPersistedData();
  const idx = db.quizzes.findIndex((q) => q.id === quiz.id);
  if (idx >= 0) {
    db.quizzes[idx] = quiz;
  } else {
    db.quizzes.unshift(quiz);
  }
  persistData();
  return quiz;
}

export function deleteQuiz(id: string): boolean {
  const db = loadPersistedData();
  const before = db.quizzes.length;
  db.quizzes = db.quizzes.filter((q) => q.id !== id);
  if (db.quizzes.length !== before) {
    persistData();
    return true;
  }
  return false;
}

export function incrementQuizPlays(id: string): void {
  const db = loadPersistedData();
  const quiz = db.quizzes.find((q) => q.id === id);
  if (quiz) {
    quiz.plays += 1;
    persistData();
  }
}

// ---------- LEADERBOARD ----------

export function getLeaderboard(limit = 20): LeaderboardEntry[] {
  const db = loadPersistedData();
  return [...db.leaderboard]
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function addLeaderboardEntry(
  entry: Omit<LeaderboardEntry, "id" | "createdAt">
): LeaderboardEntry {
  const db = loadPersistedData();
  const created: LeaderboardEntry = {
    ...entry,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  db.leaderboard.push(created);
  // Keep top 100 scores
  db.leaderboard.sort((a, b) => b.score - a.score);
  if (db.leaderboard.length > 100) {
    db.leaderboard = db.leaderboard.slice(0, 100);
  }
  incrementQuizPlays(entry.quizId);
  persistData();
  return created;
}

// ---------- LIVE ROOMS (PIN MULTIPLAYER) ----------

function generatePin(): string {
  for (let tries = 0; tries < 20; tries++) {
    const pin = String(Math.floor(100000 + Math.random() * 900000));
    if (!state.rooms.has(pin)) return pin;
  }
  return String(Date.now()).slice(-6);
}

function notifyRoom(pin: string): void {
  const room = state.rooms.get(pin);
  if (!room) return;
  const subs = state.listeners.get(pin);
  if (!subs) return;
  for (const fn of subs) {
    try {
      fn(room);
    } catch {
      // ignore subscriber errors
    }
  }
}

export function subscribeRoom(pin: string, listener: RoomListener): () => void {
  let subs = state.listeners.get(pin);
  if (!subs) {
    subs = new Set<RoomListener>();
    state.listeners.set(pin, subs);
  }
  subs.add(listener);
  return () => {
    subs?.delete(listener);
    if (subs && subs.size === 0) {
      state.listeners.delete(pin);
    }
  };
}

export function createLiveRoom(quizId: string): LiveRoom | null {
  const quiz = getQuizById(quizId);
  if (!quiz) return null;

  const pin = generatePin();
  const room: LiveRoom = {
    pin,
    quizId: quiz.id,
    quizTitle: quiz.title,
    hostToken: crypto.randomBytes(12).toString("hex"),
    status: "lobby",
    currentQuestionIndex: 0,
    questionStartedAt: null,
    players: {},
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  state.rooms.set(pin, room);
  return room;
}

export function getLiveRoom(pin: string): LiveRoom | undefined {
  return state.rooms.get(pin.trim());
}

export function joinLiveRoom(
  pin: string,
  playerName: string,
  avatar: string
): { room: LiveRoom; player: LivePlayer } | { error: string } {
  const room = state.rooms.get(pin.trim());
  if (!room) {
    return { error: "Sala não encontrada. Confira o PIN de 6 dígitos no telão." };
  }
  if (room.status === "finished") {
    return { error: "Esta partida já foi encerrada." };
  }

  // Prevent duplicate identical names in the same room
  const lower = playerName.toLowerCase();
  const existing = Object.values(room.players).find(
    (p) => p.name.toLowerCase() === lower
  );
  if (existing) {
    return { room, player: existing };
  }

  const player: LivePlayer = {
    id: crypto.randomUUID(),
    name: playerName,
    avatar,
    score: 0,
    streak: 0,
    correctCount: 0,
    lastPoints: 0,
    lastCorrect: null,
    answers: {},
    joinedAt: Date.now(),
  };

  room.players[player.id] = player;
  room.updatedAt = Date.now();
  notifyRoom(room.pin);
  return { room, player };
}

export function submitLiveAnswer(
  pin: string,
  playerId: string,
  optionIndex: number
): { ok: boolean; points?: number; error?: string } {
  const room = state.rooms.get(pin.trim());
  if (!room) return { ok: false, error: "Sala não encontrada." };
  if (room.status !== "question") {
    return { ok: false, error: "O tempo desta pergunta já encerrou." };
  }
  const player = room.players[playerId];
  if (!player) return { ok: false, error: "Jogador não encontrado na sala." };

  const qIndex = room.currentQuestionIndex;
  if (player.answers[qIndex]) {
    return { ok: true, points: player.answers[qIndex].points };
  }

  const quiz = getQuizById(room.quizId);
  if (!quiz) return { ok: false, error: "Quiz não encontrado." };
  const question = quiz.questions[qIndex];
  if (!question) return { ok: false, error: "Pergunta inválida." };

  const elapsedMs = Math.max(
    0,
    Date.now() - (room.questionStartedAt ?? Date.now())
  );
  const maxMs = question.timeLimit * 1000;
  const isCorrect = optionIndex === question.correctIndex;

  let points = 0;
  if (isCorrect) {
    const speedRatio = Math.max(0, 1 - elapsedMs / maxMs);
    const base = Math.round(500 + 500 * speedRatio);
    const streakBonus = Math.min(player.streak, 4) * 100;
    points = (base + streakBonus) * question.pointsMultiplier;
    player.score += points;
    player.streak += 1;
    player.correctCount += 1;
  } else {
    player.streak = 0;
  }

  player.lastPoints = points;
  player.lastCorrect = isCorrect;
  player.answers[qIndex] = { optionIndex, timeMs: elapsedMs, points };
  room.updatedAt = Date.now();
  notifyRoom(room.pin);

  return { ok: true, points };
}

export function advanceLiveRoom(
  pin: string,
  hostToken: string,
  action: "start" | "reveal" | "leaderboard" | "next" | "finish"
): { room?: LiveRoom; error?: string } {
  const room = state.rooms.get(pin.trim());
  if (!room) return { error: "Sala não encontrada." };
  if (room.hostToken !== hostToken) {
    return { error: "Sem permissão de anfitrião." };
  }

  const quiz = getQuizById(room.quizId);
  if (!quiz) return { error: "Quiz não encontrado." };

  if (action === "start") {
    room.status = "question";
    room.currentQuestionIndex = 0;
    room.questionStartedAt = Date.now();
  } else if (action === "reveal") {
    room.status = "reveal";
  } else if (action === "leaderboard") {
    room.status = "leaderboard";
  } else if (action === "next") {
    const nextIdx = room.currentQuestionIndex + 1;
    if (nextIdx >= quiz.questions.length) {
      room.status = "finished";
      saveLiveWinnersToLeaderboard(room, quiz);
    } else {
      room.currentQuestionIndex = nextIdx;
      room.status = "question";
      room.questionStartedAt = Date.now();
      for (const p of Object.values(room.players)) {
        p.lastCorrect = null;
        p.lastPoints = 0;
      }
    }
  } else if (action === "finish") {
    room.status = "finished";
    saveLiveWinnersToLeaderboard(room, quiz);
  }

  room.updatedAt = Date.now();
  notifyRoom(room.pin);
  return { room };
}

function saveLiveWinnersToLeaderboard(room: LiveRoom, quiz: Quiz): void {
  const players = Object.values(room.players);
  for (const p of players) {
    if (p.score > 0) {
      addLeaderboardEntry({
        playerName: p.name,
        avatar: p.avatar,
        quizId: quiz.id,
        quizTitle: quiz.title,
        score: p.score,
        correctCount: p.correctCount,
        totalQuestions: quiz.questions.length,
        mode: "live",
      });
    }
  }
}

export function serializeRoomForClient(room: LiveRoom, isHost: boolean) {
  const quiz = getQuizById(room.quizId);
  const currentQuestion = quiz?.questions[room.currentQuestionIndex] ?? null;
  const playersList = Object.values(room.players).sort(
    (a, b) => b.score - a.score
  );

  // Count how many players answered current question
  const answeredCount = playersList.filter(
    (p) => p.answers[room.currentQuestionIndex] !== undefined
  ).length;

  // Answer distribution for reveal screen
  const optionCounts: number[] = currentQuestion
    ? currentQuestion.options.map(() => 0)
    : [];
  if (room.status === "reveal" || isHost) {
    for (const p of playersList) {
      const ans = p.answers[room.currentQuestionIndex];
      if (ans && optionCounts[ans.optionIndex] !== undefined) {
        optionCounts[ans.optionIndex] += 1;
      }
    }
  }

  const revealCorrect =
    room.status === "reveal" ||
    room.status === "leaderboard" ||
    room.status === "finished" ||
    isHost;

  return {
    pin: room.pin,
    quizId: room.quizId,
    quizTitle: room.quizTitle,
    status: room.status as RoomStatus,
    currentQuestionIndex: room.currentQuestionIndex,
    totalQuestions: quiz?.questions.length ?? 0,
    questionStartedAt: room.questionStartedAt,
    answeredCount,
    totalPlayers: playersList.length,
    optionCounts,
    currentQuestion: currentQuestion
      ? {
          id: currentQuestion.id,
          text: currentQuestion.text,
          type: currentQuestion.type,
          options: currentQuestion.options,
          timeLimit: currentQuestion.timeLimit,
          pointsMultiplier: currentQuestion.pointsMultiplier,
          correctIndex: revealCorrect ? currentQuestion.correctIndex : null,
          explanation: revealCorrect ? currentQuestion.explanation : undefined,
        }
      : null,
    players: playersList.map((p) => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      score: p.score,
      streak: p.streak,
      correctCount: p.correctCount,
      lastPoints: p.lastPoints,
      lastCorrect: revealCorrect ? p.lastCorrect : null,
      hasAnsweredCurrent: p.answers[room.currentQuestionIndex] !== undefined,
    })),
    updatedAt: room.updatedAt,
  };
}
