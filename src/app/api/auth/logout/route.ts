import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  extractClientIp,
  getAdminSession,
  summarizeUserAgent,
} from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit-log";

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (session) {
    recordAuditLog({
      action: "ADMIN_LOGOUT",
      actor: session.username,
      ip: extractClientIp(request),
      userAgent: summarizeUserAgent(request),
      details: "Administrador encerrou a sessão.",
      severity: "info",
    });
  }

  const response = NextResponse.json({ authenticated: false });
  response.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
