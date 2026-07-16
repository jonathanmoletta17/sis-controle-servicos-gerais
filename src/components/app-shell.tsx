import Image from "next/image";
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
    <div className="min-h-screen flex">
      <aside className="hidden md:flex flex-col w-60 shrink-0 bg-card border-r border-border h-screen sticky top-0">
        <div className="p-5 border-b border-border flex items-center gap-2">
          <Image
            src="/identidade/brasao-rs.jpg"
            width={42}
            height={46}
            alt="Brasão do Rio Grande do Sul"
            className="object-contain shrink-0"
            priority
          />
          <div className="flex flex-col leading-tight">
            <span className="text-sm font-semibold">FISCCON</span>
            <span className="text-xs text-muted-foreground">Serviços Gerais · Casa Civil RS</span>
          </div>
        </div>

        <div className="flex-1 p-3 overflow-y-auto">
          <SidebarLinks role={session.user.role} />
        </div>

        <div className="p-3 border-t border-border flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-sm font-medium truncate">{session.user.name}</div>
            <div className="text-xs text-muted-foreground truncate">{session.user.role}</div>
          </div>
          <LogoutButton />
        </div>
      </aside>
      <main className="flex-1 min-w-0 p-6 md:p-10">{children}</main>
    </div>
  );
}
