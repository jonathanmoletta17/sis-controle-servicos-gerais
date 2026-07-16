import Image from "next/image";
import { CircleUserRound } from "lucide-react";
import type { Session } from "next-auth";
import { SidebarLinks } from "@/components/sidebar-links";
import { LogoutButton } from "@/components/logout-button";

const ROLE_LABEL: Record<string, string> = {
  ADMIN: "Administrador",
  FISCAL: "Fiscal",
  OPERATOR: "Operador",
  READER: "Leitura",
};

export function AppShell({
  session,
  children,
}: {
  session: Session;
  children: React.ReactNode;
}) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brasao-rs.jpg"
            alt="Brasão do Estado do Rio Grande do Sul"
            width={42}
            height={46}
            priority
          />
          <div>
            <strong>Serviços Gerais</strong>
            <span>
              Casa Civil RS<br />
              Contrato 004/2026
            </span>
          </div>
        </div>
        <SidebarLinks role={session.user.role as any} />
        <div className="sidebar-user">
          <CircleUserRound className="size-8" color="#16865d" />
          <div>
            <strong>{session.user.name}</strong>
            <span>{ROLE_LABEL[(session.user as any).role] || (session.user as any).role}</span>
          </div>
          <LogoutButton />
        </div>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}
