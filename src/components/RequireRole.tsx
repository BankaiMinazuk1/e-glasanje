"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { RiLockLine } from "@remixicon/react";
import type { UserRole } from "@/shared/types";
import { useAuth } from "./providers/AuthProvider";
import { EmptyState, LinkButton, PageLoader } from "./ui";

/**
 * Zaštita stranica na frontendu: ako korisnik nije prijavljen, preusmerava ga
 * na prijavu; ako nema potrebnu ulogu, prikazuje poruku.
 *
 * VAŽNO: ovo je samo za korisničko iskustvo. Prava zaštita je na serveru:
 * svaka API ruta ponovo proverava token i ulogu.
 */
export function RequireRole({ roles, children }: { roles?: UserRole[]; children: ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) router.replace(`/prijava?next=${encodeURIComponent(pathname)}`);
  }, [loading, user, router, pathname]);

  if (loading || !user) return <PageLoader />;

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <EmptyState
          icon={<RiLockLine className="size-10" />}
          title="Nemate pristup ovoj stranici"
          description="Ova stranica je dostupna samo korisnicima sa odgovarajućom ulogom."
          action={<LinkButton href="/">Na početnu</LinkButton>}
        />
      </div>
    );
  }
  return <>{children}</>;
}
