import { NextResponse } from "next/server";
import { createLiveRoom, serializeRoomForClient } from "@/lib/store";
import { extractClientIp, getAdminSession, summarizeUserAgent } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit-log";

export async function POST(request: Request) {
  const ip = extractClientIp(request);
  const userAgent = summarizeUserAgent(request);
  const session = await getAdminSession();

  try {
    const body = (await request.json()) as { quizId?: string };
    if (!body.quizId) {
      return NextResponse.json(
        { error: "Selecione um quiz para abrir a sala." },
        { status: 400 }
      );
    }

    const room = createLiveRoom(body.quizId);
    if (!room) {
      return NextResponse.json(
        { error: "Quiz não encontrado." },
        { status: 404 }
      );
    }

    recordAuditLog({
      action: "ROOM_CREATED",
      actor: session ? `${session.username} (Admin)` : "Anfitrião",
      ip,
      userAgent,
      details: `Abriu sala ao vivo PIN #${room.pin} para "${room.quizTitle}".`,
      severity: "info",
    });

    return NextResponse.json(
      {
        pin: room.pin,
        hostToken: room.hostToken,
        room: serializeRoomForClient(room, true),
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Não foi possível criar a sala ao vivo." },
      { status: 500 }
    );
  }
}
