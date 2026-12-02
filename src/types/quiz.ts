export type QuestionType = "multiple_choice" | "true_false";

export interface QuizQuestion {
  id: string;
  text: string;
  type: QuestionType;
  options: string[];
  correctIndex: number;
  timeLimit: number; // seconds: 10 | 15 | 20 | 30
  pointsMultiplier: 1 | 2;
  explanation?: string;
}

export interface Quiz {
  id: string;
  title: string;
  description: string;
  category:
    | "Institucional"
    | "Tecnologia"
    | "ENEM & Cultura"
    | "Vida Escolar"
    | "Personalizado";
  difficulty: "Fácil" | "Médio" | "Desafiador";
  accentColor: string;
  icon: string;
  plays: number;
  createdBy: string;
  createdAt: string;
  questions: QuizQuestion[];
}

export interface LeaderboardEntry {
  id: string;
  playerName: string;
  avatar: string;
  quizId: string;
  quizTitle: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  mode: "solo" | "live";
  createdAt: string;
}

export type RoomStatus =
  | "lobby"
  | "question"
  | "reveal"
  | "leaderboard"
  | "finished";

export interface LivePlayer {
  id: string;
  name: string;
  avatar: string;
  score: number;
  streak: number;
  correctCount: number;
  lastPoints: number;
  lastCorrect: boolean | null;
  answers: Record<number, { optionIndex: number; timeMs: number; points: number }>;
  joinedAt: number;
}

export interface LiveRoom {
  pin: string;
  quizId: string;
  quizTitle: string;
  hostToken: string;
  status: RoomStatus;
  currentQuestionIndex: number;
  questionStartedAt: number | null;
  players: Record<string, LivePlayer>;
  createdAt: number;
  updatedAt: number;
}

export interface NameValidationResult {
  valid: boolean;
  normalizedName: string;
  source?: "ibge" | "local_db";
  ibgeFrequency?: number;
  reason?: string;
  code?:
    | "EMPTY"
    | "INVALID_FORMAT"
    | "PROFANITY"
    | "PRANK_OR_SLANG"
    | "NOT_REAL_NAME"
    | "OK";
}

export type AuditAction =
  | "ADMIN_LOGIN"
  | "ADMIN_LOGIN_FAILED"
  | "ADMIN_LOGOUT"
  | "QUIZ_CREATED"
  | "QUIZ_UPDATED"
  | "QUIZ_DELETED"
  | "UNAUTHORIZED_QUIZ_ATTEMPT"
  | "ROOM_CREATED"
  | "PLAYER_JOINED"
  | "SCORE_RECORDED"
  | "NAME_BLOCKED"
  | "NAME_VALIDATED";

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: AuditAction;
  actor: string;
  ip: string;
  userAgent: string;
  details: string;
  severity: "info" | "success" | "warning" | "danger";
}

export interface AdminSession {
  username: string;
  role: "admin";
  iat: number;
  exp: number;
}

