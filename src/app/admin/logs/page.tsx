import { getAdminSession } from "@/lib/auth";
import { listAuditLogs } from "@/lib/audit-log";
import { Navbar } from "@/components/Navbar";
import { Scene3DBackground } from "@/components/Scene3DBackground";
import { AdminLoginForm } from "@/components/AdminLoginForm";
import { AdminLogsClient } from "@/components/AdminLogsClient";

export const dynamic = "force-dynamic";

export default async function AdminLogsPage() {
  const session = await getAdminSession();

  return (
    <div className="relative min-h-screen">
      <Scene3DBackground />
      <Navbar />
      {session ? (
        <AdminLogsClient initialLogs={listAuditLogs(150)} />
      ) : (
        <main className="px-4 py-14">
          <AdminLoginForm
            redirectTo="/admin/logs"
            heading="Logs em Tempo Real"
            subtitle="Faça login como administrador para monitorar ações, bloqueios do guardrail e IPs em tempo real."
          />
        </main>
      )}
    </div>
  );
}
