import Image from "next/image";
import { CircleUserRound } from "lucide-react";
import type { Session } from "next-auth";
import { SidebarLinks } from "@/components/sidebar-links";
import { LogoutButton } from "@/components/logout-button";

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
          <Image src="/identidade/brasao-rs.jpg" width={42} height={46} alt="Brasão do Rio Grande do Sul" priority />
          <div>
            <strong>FISCCON</strong>
            <span>Serviços Gerais<br />Casa Civil RS</span>
          </div>
        </div>
        <SidebarLinks role={session.user.role} />
        <div className="sidebar-user">
          <CircleUserRound className="size-8" color="#16865d" />
          <div>
            <strong>{session.user.name}</strong>
            <span>{session.user.role}</span>
          </div>
          <LogoutButton />
        </div>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}
