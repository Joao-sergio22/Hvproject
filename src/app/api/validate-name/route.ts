import { NextResponse } from "next/server";
import { validateBrazilianName } from "@/lib/name-guardrail";
import { extractClientIp, summarizeUserAgent } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit-log";

export async function POST(request: Request) {
  const ip = extractClientIp(request);
  const userAgent = summarizeUserAgent(request);

  try {
    const body = (await request.json()) as { name?: string };
    const rawName = (body.name ?? "").trim();
    const result = await validateBrazilianName(rawName, {
      useIbgeApi: true,
    });

    if (!result.valid && rawName) {
      recordAuditLog({
        action: "NAME_BLOCKED",
        actor: rawName.slice(0, 40),
        ip,
        userAgent,
        details: `Guardrail bloqueou "${rawName.slice(0, 40)}" [${result.code ?? "INVALID"}].`,
        severity: result.code === "PROFANITY" || result.code === "PRANK_OR_SLANG" ? "warning" : "info",
      });
    } else if (result.valid) {
      recordAuditLog({
        action: "NAME_VALIDATED",
        actor: result.normalizedName,
        ip,
        userAgent,
        details: `Nome real validado via ${result.source === "ibge" ? "IBGE" : "base local"}.`,
        severity: "info",
      });
    }

    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      {
        valid: false,
        normalizedName: "",
        code: "INVALID_FORMAT",
        reason: "Requisição inválida ao validar o nome.",
      },
      { status: 400 }
    );
  }
}
