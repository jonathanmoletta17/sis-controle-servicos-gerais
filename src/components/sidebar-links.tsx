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

const links = [
  ["/", "Dashboard", Gauge],
  ["/terceirizados", "Terceirizados", Users],
  ["/materiais", "Materiais", Package],
  ["/checklists", "Checklists", ClipboardCheck],
  ["/entregas", "Entregas", Truck],
  ["/pendencias", "Pendências", FileWarning],
] as const;

export function SidebarLinks({ role }: { role: UserRole }) {
  const pathname = usePathname();
  return (
    <nav className="sidebar-links" aria-label="Navegação principal">
      {links.map(([href, label, Icon]) => {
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
      <Link href="/minha-conta" className={pathname.startsWith("/minha-conta") ? "active" : ""}><KeyRound className="size-4" /><span>Minha conta</span></Link>
      {role === "ADMIN" && <>
        <div className="sidebar-section-label">Administração</div>
        <Link href="/administracao/usuarios" className={pathname.startsWith("/administracao/usuarios") ? "active" : ""}><UserCog className="size-4" /><span>Usuários</span></Link>
        <Link href="/administracao/auditoria" className={pathname.startsWith("/administracao/auditoria") ? "active" : ""}><ScrollText className="size-4" /><span>Auditoria</span></Link>
      </>}
    </nav>
  );
}
