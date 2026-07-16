"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { UserRole } from "@/shared/types/enums";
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
  Settings,
  Boxes,
} from "lucide-react";

const links = [
  { href: "/", label: "Dashboard", icon: Gauge },
  { href: "/terceirizados", label: "Terceirizados", icon: Users },
  { href: "/materiais", label: "Materiais", icon: Package },
  { href: "/catalogo", label: "Catálogo", icon: Boxes },
  { href: "/checklists", label: "Checklists", icon: ClipboardCheck },
  { href: "/entregas", label: "Entregas", icon: Truck },
  { href: "/pendencias", label: "Pendências", icon: FileWarning },
] as const;

export function SidebarLinks({ role }: { role: UserRole }) {
  const pathname = usePathname();
  return (
    <nav className="sidebar-links" aria-label="Navegação principal">
      {links.map(({ href, label, icon: Icon }) => {
        const active =
          href === "/" ? pathname === href : pathname.startsWith(href);
        return (
          <Link key={href} href={href} className={active ? "active" : ""}>
            <Icon className="size-4" />
            <span>{label}</span>
          </Link>
        );
      })}
      <div className="sidebar-section-label">Conta</div>
      <Link href="/minha-conta" className={pathname.startsWith("/minha-conta") ? "active" : ""}>
        <KeyRound className="size-4" />
        <span>Minha conta</span>
      </Link>
      {role === "ADMIN" && (
        <>
          <div className="sidebar-section-label">Administração</div>
          <Link href="/administracao/usuarios" className={pathname.startsWith("/administracao/usuarios") ? "active" : ""}>
            <UserCog className="size-4" />
            <span>Usuários</span>
          </Link>
          <Link href="/administracao/auditoria" className={pathname.startsWith("/administracao/auditoria") ? "active" : ""}>
            <ScrollText className="size-4" />
            <span>Auditoria</span>
          </Link>
          <Link href="/configuracoes/decisoes" className={pathname.startsWith("/configuracoes/decisoes") ? "active" : ""}>
            <Settings className="size-4" />
            <span>Decisões de domínio</span>
          </Link>
        </>
      )}
    </nav>
  );
}
