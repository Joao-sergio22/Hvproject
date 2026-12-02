import { NextResponse } from "next/server";
import {
  advanceLiveRoom,
  getLiveRoom,
  joinLiveRoom,
  serializeRoomForClient,
  submitLiveAnswer,
} from "@/lib/store";
import { validateBrazilianName } from "@/lib/name-guardrail";
import { extractClientIp, summarizeUserAgent } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit-log";

export async function GET(
  request: Request,
  context: { params: Promise<{ pin: string }> }
) {
  const { pin } = await context.params;
  const room = getLiveRoom(pin);
  if (!room) {
    return NextResponse.json(
      { error: "Sala não encontrada." },
      { status: 404 }
    );
  }

  const url = new URL(request.url);
  const hostToken = url.searchParams.get("hostToken");
  const isHost = Boolean(hostToken && hostToken === room.hostToken);

  return NextResponse.json({ room: serializeRoomForClient(room, isHost) });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ pin: string }> }
) {
  const { pin } = await context.params;
  try {
    const body = (await request.json()) as {
      type?: "join" | "answer" | "advance";
      playerName?: string;
      avatar?: string;
      playerId?: string;
      optionIndex?: number;
      hostToken?: string;
      action?: "start" | "reveal" | "leaderboard" | "next" | "finish";
    };

    if (body.type === "join") {
      // Server-side Brazilian real name guardrail enforcement
      const validation = await validateBrazilianName(body.playerName ?? "", {
        useIbgeApi: true,
      });
      if (!validation.valid) {
        return NextResponse.json(
          {
            error:
              validation.reason ??
              "Nome inválido. Use seu nome real brasileiro.",
            validation,
          },
          { status: 400 }
        );
      }

      const joined = joinLiveRoom(
        pin,
        validation.normalizedName,
        body.avatar || "🎓"
      );
      if ("error" in joined) {
        return NextResponse.json({ error: joined.error }, { status: 404 });
      }
      recordAuditLog({
        action: "PLAYER_JOINED",
        actor: validation.normalizedName,
        ip: extractClientIp(request),
        userAgent: summarizeUserAgent(request),
        details: `Entrou na sala ao vivo PIN #${pin} ("${joined.room.quizTitle}").`,
        severity: "info",
      });
      return NextResponse.json({
        player: joined.player,
        validation,
        room: serializeRoomForClient(joined.room, false),
      });
    }

    if (body.type === "answer") {
      if (!body.playerId || typeof body.optionIndex !== "number") {
        return NextResponse.json(
          { error: "Resposta inválida." },
          { status: 400 }
        );
      }
      const res = submitLiveAnswer(pin, body.playerId, body.optionIndex);
      if (!res.ok) {
        return NextResponse.json({ error: res.error }, { status: 400 });
      }
      const room = getLiveRoom(pin);
      return NextResponse.json({
        ok: true,
        points: res.points,
        room: room ? serializeRoomForClient(room, false) : null,
      });
    }

    if (body.type === "advance") {
      if (!body.hostToken || !body.action) {
        return NextResponse.json(
          { error: "Ação de anfitrião inválida." },
          { status: 400 }
        );
      }
      const res = advanceLiveRoom(pin, body.hostToken, body.action);
      if (res.error || !res.room) {
        return NextResponse.json(
          { error: res.error ?? "Erro ao avançar sala." },
          { status: 403 }
        );
      }
      return NextResponse.json({
        room: serializeRoomForClient(res.room, true),
      });
    }

    return NextResponse.json({ error: "Ação desconhecida." }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: "Erro interno ao processar sala." },
      { status: 500 }
    );
  }
}
