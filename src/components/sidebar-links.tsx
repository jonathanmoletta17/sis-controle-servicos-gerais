"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Boxes,
  ClipboardCheck,
  FileWarning,
  Gauge,
  PackageCheck,
  ScrollText,
  Settings2,
  Truck,
  Users,
} from "lucide-react";

const links = [
  ["/", "Visão geral", Gauge],
  ["/catalogo", "Catálogo", Boxes],
  ["/obrigacoes", "Obrigações", ScrollText],
  ["/competencias", "Competências", ClipboardCheck],
  ["/recebimentos", "Recebimentos", Truck],
  ["/estoque", "Estoque", PackageCheck],
  ["/conformidade", "Conformidade", FileWarning],
  ["/colaboradores", "Colaboradores", Users],
  ["/configuracoes/decisoes", "Decisões", Settings2],
] as const;

export function SidebarLinks() {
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
    </nav>
  );
}
