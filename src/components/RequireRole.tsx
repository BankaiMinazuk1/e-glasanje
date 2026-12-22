"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { RiLockLine } from "@remixicon/react";
import type { UserRole } from "@/shared/types";
import { useAuth } from "./providers/AuthProvider";
import { EmptyState, LinkButton, PageLoader } from "./ui";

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
