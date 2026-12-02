import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  extractClientIp,
  summarizeUserAgent,
  verifyAdminCredentials,
} from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit-log";

export async function POST(request: Request) {
  const ip = extractClientIp(request);
  const userAgent = summarizeUserAgent(request);

  try {
    const body = (await request.json()) as {
      username?: string;
      password?: string;
    };
    const username = (body.username ?? "").trim();
    const password = body.password ?? "";

    if (!verifyAdminCredentials(username, password)) {
      recordAuditLog({
        action: "ADMIN_LOGIN_FAILED",
        actor: username || "desconhecido",
        ip,
        userAgent,
        details: `Tentativa de login administrativo recusada para usuário "${username || "(vazio)"}".`,
        severity: "danger",
      });
      return NextResponse.json(
        { error: "Usuário ou senha de administrador inválidos." },
        { status: 401 }
      );
    }

    const token = createAdminSessionToken(username);
    recordAuditLog({
      action: "ADMIN_LOGIN",
      actor: username,
      ip,
      userAgent,
      details: "Administrador autenticado com sucesso no painel CETI.",
      severity: "success",
    });

    const response = NextResponse.json({
      authenticated: true,
      username,
    });

    response.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Erro ao processar login." },
      { status: 400 }
    );
  }
}
