import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { Navbar } from "@/components/Navbar";
import { Scene3DBackground } from "@/components/Scene3DBackground";
import { AdminLoginForm } from "@/components/AdminLoginForm";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const session = await getAdminSession();
  const { next } = await searchParams;
  const target = next && next.startsWith("/") ? next : "/create";

  if (session) {
    redirect(target);
  }

  return (
    <div className="relative min-h-screen">
      <Scene3DBackground />
      <Navbar />
      <main className="px-4 py-14">
        <AdminLoginForm redirectTo={target} />
      </main>
    </div>
  );
}
