"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Logo } from "@/components/atoms/Logo";
import { useDriverStore } from "@/stores/driverStore";
import { LayoutDashboard, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [{ href: "/entregador", label: "Entregas", icon: LayoutDashboard }];

export function DriverLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useDriverStore();

  const handleLogout = () => {
    logout();
    router.replace("/login");
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-10 border-b border-border bg-card/95 backdrop-blur px-4 py-3">
        <div className="mx-auto flex max-w-lg items-center justify-between">
          <Logo size="sm" />
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 text-sm text-danger"
          >
            <LogOut size={16} />
            Sair
          </button>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-lg px-4 py-5">{children}</main>

      <nav className="sticky bottom-0 border-t border-border bg-card md:hidden">
        <div className="mx-auto flex max-w-lg">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-1 flex-col items-center gap-1 py-3 text-xs font-medium",
                pathname === item.href ? "text-primary" : "text-muted"
              )}
            >
              <item.icon size={20} />
              {item.label}
            </Link>
          ))}
        </div>
      </nav>

      <div className="hidden md:block border-t border-border bg-card px-4 py-3 text-center text-xs text-muted">
        {user?.name} · {user?.email}
      </div>
    </div>
  );
}
