"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { UserRole } from "@prisma/client";
import {
  ClipboardCheck,
  FileWarning,
  Gauge,
  Package,
  Truck,
  Users,
  KeyRound,
  ScrollText,
  UserCog,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const links = [
  ["/", "Dashboard", Gauge],
  ["/terceirizados", "Terceirizados", Users],
  ["/materiais", "Materiais", Package],
  ["/checklists", "Checklists", ClipboardCheck],
  ["/entregas", "Entregas", Truck],
  ["/pendencias", "Pendências", FileWarning],
] as const;

function NavLink({
  href,
  label,
  icon: Icon,
  active,
}: {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  active: boolean;
}) {
  return (
    <Link href={href}>
      <Button
        variant={active ? "secondary" : "ghost"}
        className={cn(
          "w-full justify-start gap-3 h-10 text-sm",
          active && "font-medium"
        )}
      >
        <Icon className="size-4" />
        {label}
      </Button>
    </Link>
  );
}

export function SidebarLinks({ role }: { role: UserRole }) {
  const pathname = usePathname();
  return (
    <nav className="flex-1 space-y-1" aria-label="Navegação principal">
      {links.map(([href, label, Icon]) => (
        <NavLink
          key={href}
          href={href}
          label={label}
          icon={Icon}
          active={href === "/" ? pathname === href : pathname.startsWith(href)}
        />
      ))}
      <p className="px-3 pt-4 pb-1 text-xs font-medium text-muted-foreground">Conta</p>
      <NavLink href="/minha-conta" label="Minha conta" icon={KeyRound} active={pathname.startsWith("/minha-conta")} />
      {role === "ADMIN" && (
        <>
          <p className="px-3 pt-4 pb-1 text-xs font-medium text-muted-foreground">Administração</p>
          <NavLink href="/administracao/usuarios" label="Usuários" icon={UserCog} active={pathname.startsWith("/administracao/usuarios")} />
          <NavLink href="/administracao/auditoria" label="Auditoria" icon={ScrollText} active={pathname.startsWith("/administracao/auditoria")} />
        </>
      )}
    </nav>
  );
}
