"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardCheck,
  FileWarning,
  Gauge,
  Package,
  Truck,
  Users,
} from "lucide-react";

const links = [
  ["/", "Dashboard", Gauge],
  ["/terceirizados", "Terceirizados", Users],
  ["/materiais", "Materiais", Package],
  ["/checklists", "Checklists", ClipboardCheck],
  ["/entregas", "Entregas", Truck],
  ["/pendencias", "Pendências", FileWarning],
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
