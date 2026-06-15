"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useDriverStore } from "@/stores/driverStore";
import { DriverLayout } from "@/components/templates/DriverLayout";
import { Spinner } from "@/components/atoms/Spinner";
import { usePersistHydrated } from "@/hooks/usePersistHydrated";

const publicPaths = ["/entregador/definir-senha"];

export default function EntregadorRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const hydrated = usePersistHydrated();
  const isAuthenticated = useDriverStore((s) => !!s.token);
  const isPublic = publicPaths.includes(pathname);

  useEffect(() => {
    if (!hydrated || isPublic) return;

    if (!isAuthenticated) {
      router.replace("/login");
    }
  }, [hydrated, isAuthenticated, isPublic, router]);

  if (isPublic) {
    return <>{children}</>;
  }

  if (!hydrated || !isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner />
      </div>
    );
  }

  return <DriverLayout>{children}</DriverLayout>;
}
