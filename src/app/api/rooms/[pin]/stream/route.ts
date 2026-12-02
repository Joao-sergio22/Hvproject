import { getLiveRoom, serializeRoomForClient, subscribeRoom } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(
  request: Request,
  context: { params: Promise<{ pin: string }> }
) {
  const { pin } = await context.params;
  const room = getLiveRoom(pin);

  if (!room) {
    return new Response(JSON.stringify({ error: "Sala não encontrada." }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  const url = new URL(request.url);
  const hostToken = url.searchParams.get("hostToken");
  const isHost = Boolean(hostToken && hostToken === room.hostToken);

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      const send = (payload: unknown) => {
        try {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(payload)}\n\n`)
          );
        } catch {
          // Stream closed
        }
      };

      // Send initial snapshot immediately
      send(serializeRoomForClient(room, isHost));

      const unsubscribe = subscribeRoom(room.pin, (updatedRoom) => {
        send(serializeRoomForClient(updatedRoom, isHost));
      });

      const heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(": keepalive\n\n"));
        } catch {
          clearInterval(heartbeat);
        }
      }, 15000);

      request.signal.addEventListener("abort", () => {
        clearInterval(heartbeat);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // already closed
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
