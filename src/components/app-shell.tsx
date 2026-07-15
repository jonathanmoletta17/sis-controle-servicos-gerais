import { Building2, CircleUserRound } from "lucide-react";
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
          <div className="brand-mark small">
            <Building2 className="size-5" />
          </div>
          <div>
            <strong>Serviços Gerais</strong>
            <span>Casa Civil RS</span>
          </div>
        </div>
        <SidebarLinks />
        <div className="sidebar-user">
          <CircleUserRound className="size-8 text-emerald-300" />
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
