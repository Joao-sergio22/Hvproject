"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  GraduationCap,
  Gamepad2,
  PlusSquare,
  Volume2,
  VolumeX,
  Compass,
  Shield,
  Activity,
  LogOut,
  Trophy,
  LayoutGrid,
} from "lucide-react";
import { soundEngine } from "@/lib/sound-engine";
import { ThemeToggle } from "./ThemeToggle";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [muted, setMuted] = useState(false);
  const [adminUser, setAdminUser] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/session", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { authenticated?: boolean; username?: string }) => {
        if (active) {
          setAdminUser(d.authenticated ? (d.username ?? "admin") : null);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
    if (!next) soundEngine.click();
  };

  const handleLogout = async () => {
    soundEngine.click();
    await fetch("/api/auth/logout", { method: "POST" });
    setAdminUser(null);
    router.push("/");
    router.refresh();
  };

  // Hide mobile bottom tab bar during active timed quiz gameplay so thumbs don't mis-tap
  const hideMobileTabs =
    pathname.startsWith("/play/") ||
    pathname.startsWith("/live/") ||
    pathname.startsWith("/host/");

  return (
    <>
      <header className="safe-top sticky top-0 z-40 border-b-2 border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-[#131622]/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3.5 py-2.5 sm:px-6 sm:py-3">
          {/* School Crest Brand */}
          <Link
            href="/"
            className="group flex items-center gap-2.5 focus:outline-none"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#46178F] text-white shadow-sm transition-transform active:scale-95">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <span className="block font-[family-name:var(--font-display)] text-sm font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-lg">
                CETI Helvídio Nunes
              </span>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-[#46178F] dark:text-violet-300 sm:text-[11px]">
                Quizzes Interativos
              </span>
            </div>
          </Link>

          {/* Desktop Navigation + Quick Controls */}
          <nav className="flex items-center gap-1.5 sm:gap-2">
            <Link
              href="/"
              className={`hidden items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-extrabold transition md:flex ${
                pathname === "/"
                  ? "bg-[#46178F] text-white"
                  : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
              }`}
            >
              <Compass className="h-4 w-4" />
              <span>Início</span>
            </Link>

            <Link
              href="/quizzes"
              className={`hidden items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-extrabold transition md:flex ${
                pathname.startsWith("/quizzes")
                  ? "bg-[#46178F] text-white"
                  : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
              <span>Quizzes</span>
            </Link>

            <Link
              href="/join"
              className={`hidden items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-extrabold transition md:flex ${
                pathname.startsWith("/join") || pathname.startsWith("/live")
                  ? "bg-[#26890C] text-white"
                  : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900/50"
              }`}
            >
              <Gamepad2 className="h-4 w-4" />
              <span>Entrar com PIN</span>
            </Link>

            {adminUser ? (
              <>
                <Link
                  href="/create"
                  className={`hidden items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-extrabold transition md:flex ${
                    pathname.startsWith("/create")
                      ? "bg-[#E21B3C] text-white"
                      : "bg-rose-50 text-rose-800 hover:bg-rose-100 dark:bg-rose-950/60 dark:text-rose-300"
                  }`}
                >
                  <PlusSquare className="h-4 w-4" />
                  <span>Criar Quiz</span>
                </Link>

                <Link
                  href="/admin/logs"
                  className={`hidden items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-extrabold transition md:flex ${
                    pathname.startsWith("/admin/logs")
                      ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                      : "bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                  }`}
                >
                  <Activity className="h-4 w-4" />
                  <span>Logs</span>
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  title={`Sair (${adminUser})`}
                  aria-label="Sair da conta admin"
                  className="flex h-10 items-center gap-1 rounded-xl border-2 border-slate-200 bg-white px-2.5 text-xs font-extrabold text-slate-700 transition active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <LogOut className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                  <span className="hidden lg:inline">Sair</span>
                </button>
              </>
            ) : (
              <Link
                href="/admin/login"
                className={`hidden h-10 items-center gap-1.5 rounded-xl border-2 px-3 text-xs font-extrabold transition md:flex ${
                  pathname.startsWith("/admin")
                    ? "border-[#46178F] bg-[#46178F] text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                }`}
              >
                <Shield className="h-3.5 w-3.5" />
                <span>Admin</span>
              </Link>
            )}

            <ThemeToggle />

            <button
              type="button"
              onClick={toggleSound}
              title={muted ? "Ativar sons" : "Silenciar sons"}
              aria-label={muted ? "Ativar sons" : "Silenciar sons"}
              className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-slate-200 bg-white text-slate-700 transition active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {muted ? (
                <VolumeX className="h-4 w-4 text-rose-600 dark:text-rose-400" />
              ) : (
                <Volume2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              )}
            </button>
          </nav>
        </div>
      </header>

      {/* Mobile-First Native Bottom Tab Bar */}
      {!hideMobileTabs ? (
        <nav
          aria-label="Navegação principal mobile"
          className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t-2 border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-[#131622]/95 md:hidden"
        >
          <div className="mx-auto grid max-w-md grid-cols-5 gap-1 px-2 py-1.5">
            <Link
              href="/"
              className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-extrabold transition active:scale-95 ${
                pathname === "/"
                  ? "bg-[#46178F]/10 text-[#46178F] dark:bg-violet-500/20 dark:text-violet-300"
                  : "text-slate-600 dark:text-slate-400"
              }`}
            >
              <Compass className="h-5 w-5" />
              <span>Início</span>
            </Link>

            <Link
              href="/join"
              className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-extrabold transition active:scale-95 ${
                pathname.startsWith("/join")
                  ? "bg-emerald-500/15 text-[#26890C] dark:text-emerald-300"
                  : "text-slate-600 dark:text-slate-400"
              }`}
            >
              <Gamepad2 className="h-5 w-5" />
              <span>PIN</span>
            </Link>

            <Link
              href="/quizzes#hall-da-fama"
              className="flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-extrabold text-amber-700 transition active:scale-95 dark:text-amber-300"
            >
              <Trophy className="h-5 w-5" />
              <span>Ranking</span>
            </Link>

            {adminUser ? (
              <>
                <Link
                  href="/create"
                  className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-extrabold transition active:scale-95 ${
                    pathname.startsWith("/create")
                      ? "bg-rose-500/15 text-[#E21B3C] dark:text-rose-300"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  <PlusSquare className="h-5 w-5" />
                  <span>Criar</span>
                </Link>

                <Link
                  href="/admin/logs"
                  className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-extrabold transition active:scale-95 ${
                    pathname.startsWith("/admin/logs")
                      ? "bg-slate-900/10 text-slate-900 dark:bg-white/15 dark:text-white"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  <Activity className="h-5 w-5" />
                  <span>Logs</span>
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/quizzes"
                  className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-extrabold transition active:scale-95 ${
                    pathname === "/quizzes"
                      ? "bg-emerald-500/15 text-[#26890C] dark:text-emerald-300"
                      : "text-[#26890C] dark:text-emerald-400"
                  }`}
                >
                  <LayoutGrid className="h-5 w-5" />
                  <span>Quizzes</span>
                </Link>

                <Link
                  href="/admin/login"
                  className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-extrabold transition active:scale-95 ${
                    pathname.startsWith("/admin")
                      ? "bg-[#46178F]/10 text-[#46178F] dark:bg-violet-500/20 dark:text-violet-300"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  <Shield className="h-5 w-5" />
                  <span>Admin</span>
                </Link>
              </>
            )}
          </div>
        </nav>
      ) : null}
    </>
  );
}
