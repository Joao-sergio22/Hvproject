"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Gamepad2, Hash } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Scene3DBackground } from "@/components/Scene3DBackground";
import { NameGuardrailInput } from "@/components/NameGuardrailInput";

function JoinFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pin, setPin] = useState(
    (searchParams.get("pin") ?? "").replace(/\D/g, "").slice(0, 6)
  );
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleJoin = async ({
    playerName,
    avatar,
  }: {
    playerName: string;
    avatar: string;
  }) => {
    const cleanPin = pin.replace(/\D/g, "");
    if (cleanPin.length !== 6) {
      setError("Digite o PIN de 6 dígitos exibido no telão.");
      return;
    }

    setJoining(true);
    setError(null);

    try {
      const res = await fetch(`/api/rooms/${cleanPin}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "join",
          playerName,
          avatar,
        }),
      });
      const data = (await res.json()) as {
        player?: { id: string; name: string; avatar: string };
        error?: string;
      };

      if (!res.ok || !data.player) {
        setError(data.error ?? "Não foi possível entrar na sala.");
        return;
      }

      sessionStorage.setItem(
        `livePlayer:${cleanPin}`,
        JSON.stringify({
          id: data.player.id,
          name: data.player.name,
          avatar: data.player.avatar,
        })
      );
      router.push(`/live/${cleanPin}`);
    } catch {
      setError("Erro de conexão. Verifique se o PIN está correto.");
    } finally {
      setJoining(false);
    }
  };

  return (
    <main className="mx-auto max-w-xl px-4 pb-28 pt-6 sm:pt-12 md:pb-16">
      <div className="surface-card animate-pop-in rounded-3xl p-5 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#46178F] text-white shadow-sm">
            <Gamepad2 className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#46178F] dark:text-violet-300">
              CETI Helvídio Nunes • Ao Vivo
            </span>
            <h1 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-slate-900 dark:text-white">
              Entrar na Sala com PIN
            </h1>
          </div>
        </div>

        <div className="mt-5">
          <label
            htmlFor="room-pin-input"
            className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-400"
          >
            <Hash className="h-3.5 w-3.5 text-[#46178F] dark:text-violet-300" />
            PIN da Sala (6 dígitos no telão)
          </label>
          <input
            id="room-pin-input"
            type="text"
            inputMode="numeric"
            enterKeyHint="next"
            value={pin}
            onChange={(e) => {
              setPin(e.target.value.replace(/\D/g, "").slice(0, 6));
              if (error) setError(null);
            }}
            placeholder="000000"
            className="w-full rounded-2xl border-2 border-slate-200 bg-slate-50 px-4 py-4 text-center font-[family-name:var(--font-display)] text-3xl font-black tracking-[0.35em] text-slate-900 placeholder:text-slate-300 focus:border-[#46178F] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-600 dark:focus:border-violet-400"
          />
        </div>

        <div className="mt-5">
          <NameGuardrailInput
            ctaLabel="Entrar na Partida Ao Vivo"
            onValidated={handleJoin}
            externalError={error}
            submitting={joining}
          />
        </div>
      </div>
    </main>
  );
}

export default function JoinPage() {
  return (
    <div className="relative min-h-screen">
      <Scene3DBackground />
      <Navbar />
      <Suspense
        fallback={
          <div className="py-20 text-center text-sm text-slate-500">
            Carregando...
          </div>
        }
      >
        <JoinFormContent />
      </Suspense>
    </div>
  );
}
