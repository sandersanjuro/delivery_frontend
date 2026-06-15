"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuthStore } from "@/stores/authStore";
import { AdminLayout } from "@/components/templates/AdminLayout";
import { Spinner } from "@/components/atoms/Spinner";
import { usePersistHydrated } from "@/hooks/usePersistHydrated";

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const hydrated = usePersistHydrated();
  const isAuthenticated = useAuthStore((s) => !!s.token);
  const userRole = useAuthStore((s) => s.user?.role ?? null);
  const isLoginPage = pathname === "/admin/login";
  const isAdmin = userRole === null || userRole === "admin";

  useEffect(() => {
    if (!hydrated) return;

    if (!isAuthenticated && !isLoginPage) {
      router.replace("/login");
      return;
    }

    if (isAuthenticated && userRole === "delivery_driver" && !isLoginPage) {
      router.replace("/entregador");
    }
  }, [hydrated, isAuthenticated, userRole, isLoginPage, router]);

  if (isLoginPage) {
    return <>{children}</>;
  }

  if (!hydrated || !isAuthenticated || !isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner />
      </div>
    );
  }

  return <AdminLayout>{children}</AdminLayout>;
}
