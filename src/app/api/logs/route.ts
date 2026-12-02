import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { listAuditLogs } from "@/lib/audit-log";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: "Acesso restrito a administradores." },
      { status: 401 }
    );
  }
  return NextResponse.json({ logs: listAuditLogs(200) });
}
