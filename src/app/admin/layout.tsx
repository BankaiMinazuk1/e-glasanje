"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { RiDashboardLine, RiFileList3Line, RiGroupLine, RiHistoryLine, RiShieldUserLine, RiUserSettingsLine } from "@remixicon/react";
import { RequireRole } from "@/components/RequireRole";
import { cn } from "@/components/ui";

const NAV = [
  { href: "/admin", label: "Kontrolna tabla", icon: RiDashboardLine },
  { href: "/admin/korisnici", label: "Korisnici", icon: RiUserSettingsLine },
  { href: "/admin/ankete", label: "Ankete", icon: RiFileList3Line },
  { href: "/organizator/grupe", label: "Grupe", icon: RiGroupLine },
  { href: "/admin/log", label: "Revizioni log", icon: RiHistoryLine },
];

/** Layout administratorskog panela: bočni meni + sadržaj. Dostupno samo ulozi ADMIN. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <RequireRole roles={["ADMIN"]}>
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row">
        <aside className="lg:w-60 lg:shrink-0">
          <div className="mb-4 flex items-center gap-2 px-3 text-sm font-semibold text-slate-900">
            <RiShieldUserLine className="size-5 text-brand-600" /> Administracija
          </div>
          <nav className="flex gap-1 overflow-x-auto lg:flex-col">
            {NAV.map((item) => {
              const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                    active ? "bg-white text-brand-700 shadow-sm ring-1 ring-slate-200" : "text-slate-600 hover:bg-white/70 hover:text-slate-900",
                  )}
                >
                  <item.icon className="size-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </aside>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </RequireRole>
  );
}
