"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  RiAddLine,
  RiArrowDownSLine,
  RiCloseLine,
  RiDashboardLine,
  RiLogoutBoxRLine,
  RiMenuLine,
  RiShieldUserLine,
  RiUserLine,
} from "@remixicon/react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { Avatar, LinkButton, cn } from "@/components/ui";
import { ROLE_LABEL } from "@/lib/format";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-bold tracking-tight text-slate-900">
      <span className="flex size-8 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-violet-600 text-white shadow-sm">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M5 12l4 4L19 6" />
        </svg>
      </span>
      <span className="text-lg">Glasaj</span>
    </Link>
  );
}

/**
 * Navigacioni meni. Prikazuje stavke prema ulozi korisnika, a ime i padajući
 * meni prijavljenog korisnika ili dugmad za prijavu i registraciju.
 */
export function Navbar() {
  const { user, loading, logout } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // zatvaranje padajućeg menija klikom van njega
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  // zatvaranje menija pri promeni stranice
  const [prevPath, setPrevPath] = useState(pathname);
  if (prevPath !== pathname) {
    setPrevPath(pathname);
    setMobileOpen(false);
    setMenuOpen(false);
  }

  const links = [
    { href: "/ankete", label: "Istraži ankete", show: true },
    { href: "/moja-glasanja", label: "Moja glasanja", show: !!user },
    { href: "/organizator", label: "Moje ankete", show: user?.role === "ORGANIZER" || user?.role === "ADMIN" },
    { href: "/organizator/grupe", label: "Grupe", show: user?.role === "ORGANIZER" || user?.role === "ADMIN" },
    { href: "/admin", label: "Administracija", show: user?.role === "ADMIN" },
  ].filter((l) => l.show);

  const isActive = (href: string) =>
    href === "/organizator" ? pathname === href || pathname.startsWith("/organizator/ankete") : pathname.startsWith(href);

  async function handleLogout() {
    await logout();
    toast("Odjavili ste se.", "info");
    router.push("/");
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/80 backdrop-blur-lg">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Logo />
          <div className="hidden items-center gap-1 lg:flex">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive(l.href) ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                )}
              >
                {l.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {loading ? (
            <div className="h-9 w-24 animate-pulse rounded-xl bg-slate-100" />
          ) : user ? (
            <>
              {(user.role === "ORGANIZER" || user.role === "ADMIN") && (
                <LinkButton href="/organizator/ankete/nova" size="sm" className="hidden sm:inline-flex">
                  <RiAddLine className="size-4" /> Nova anketa
                </LinkButton>
              )}
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setMenuOpen((o) => !o)}
                  className="flex items-center gap-2 rounded-xl p-1 pr-2 hover:bg-slate-100"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                >
                  <Avatar firstName={user.firstName} lastName={user.lastName} />
                  <span className="hidden text-left sm:block">
                    <span className="block text-sm font-medium leading-tight text-slate-800">
                      {user.firstName} {user.lastName}
                    </span>
                    <span className="block text-xs leading-tight text-slate-500">{ROLE_LABEL[user.role]}</span>
                  </span>
                  <RiArrowDownSLine className="size-4 text-slate-400" />
                </button>
                {menuOpen && (
                  <div className="animate-in absolute right-0 mt-2 w-56 overflow-hidden rounded-xl bg-white py-1 shadow-lg ring-1 ring-slate-200" role="menu">
                    <div className="border-b border-slate-100 px-4 py-2.5">
                      <p className="truncate text-sm font-medium text-slate-800">{user.email}</p>
                    </div>
                    <MenuLink href="/moja-glasanja" icon={<RiDashboardLine className="size-4" />}>Moja glasanja</MenuLink>
                    <MenuLink href="/profil" icon={<RiUserLine className="size-4" />}>Profil</MenuLink>
                    {user.role === "ADMIN" && (
                      <MenuLink href="/admin" icon={<RiShieldUserLine className="size-4" />}>Administracija</MenuLink>
                    )}
                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-rose-600 hover:bg-rose-50"
                      role="menuitem"
                    >
                      <RiLogoutBoxRLine className="size-4" /> Odjava
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <LinkButton href="/prijava" variant="ghost" size="sm">Prijava</LinkButton>
              <LinkButton href="/registracija" size="sm">Registracija</LinkButton>
            </>
          )}
          <button
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Meni"
          >
            {mobileOpen ? <RiCloseLine className="size-5" /> : <RiMenuLine className="size-5" />}
          </button>
        </div>
      </nav>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "block rounded-lg px-3 py-2 text-sm font-medium",
                isActive(l.href) ? "bg-brand-50 text-brand-700" : "text-slate-700 hover:bg-slate-100",
              )}
            >
              {l.label}
            </Link>
          ))}
          {(user?.role === "ORGANIZER" || user?.role === "ADMIN") && (
            <Link href="/organizator/ankete/nova" className="block rounded-lg px-3 py-2 text-sm font-medium text-brand-700">
              + Nova anketa
            </Link>
          )}
        </div>
      )}
    </header>
  );
}

function MenuLink({ href, icon, children }: { href: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50" role="menuitem">
      {icon}
      {children}
    </Link>
  );
}
