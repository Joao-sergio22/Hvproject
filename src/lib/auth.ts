import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { AdminSession } from "@/types/quiz";

export const ADMIN_COOKIE_NAME = "ceti_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "ceti2026";
const SESSION_SECRET =
  process.env.SESSION_SECRET || "ceti-helvidio-nunes-2026-hmac-secret-key";

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payloadB64)
    .digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyAdminCredentials(
  username: string,
  password: string
): boolean {
  const cleanUser = username.trim().toLowerCase();
  const expectedUser = ADMIN_USERNAME.trim().toLowerCase();
  return (
    safeEqual(cleanUser, expectedUser) &&
    safeEqual(password, ADMIN_PASSWORD)
  );
}

export function createAdminSessionToken(username: string): string {
  const now = Date.now();
  const session: AdminSession = {
    username,
    role: "admin",
    iat: now,
    exp: now + SESSION_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(session), "utf-8").toString(
    "base64url"
  );
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function verifyAdminSessionToken(token: string): AdminSession | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [payloadB64, sig] = parts;
    const expectedSig = signPayload(payloadB64);
    if (!safeEqual(sig, expectedSig)) return null;

    const session = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf-8")
    ) as AdminSession;

    if (
      session.role !== "admin" ||
      typeof session.exp !== "number" ||
      Date.now() > session.exp
    ) {
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAdminSessionToken(token);
}

export function extractClientIp(request: Request): string {
  const headers = request.headers;
  const xff = headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first.replace(/^::ffff:/, "");
  }
  const realIp =
    headers.get("x-real-ip") ||
    headers.get("cf-connecting-ip") ||
    headers.get("x-client-ip");
  if (realIp) {
    return realIp.trim().replace(/^::ffff:/, "");
  }
  return "127.0.0.1";
}

export function summarizeUserAgent(request: Request): string {
  const ua = request.headers.get("user-agent") || "";
  if (!ua) return "Desconhecido";
  const isMobile = /Mobile|Android|iPhone|iPad/i.test(ua);
  let browser = "Navegador";
  if (/Edg\//i.test(ua)) browser = "Edge";
  else if (/Chrome\//i.test(ua)) browser = "Chrome";
  else if (/Firefox\//i.test(ua)) browser = "Firefox";
  else if (/Safari\//i.test(ua)) browser = "Safari";
  else if (/curl|node|undici/i.test(ua)) browser = "API/CLI";
  return `${browser} (${isMobile ? "Mobile" : "Desktop"})`;
}
