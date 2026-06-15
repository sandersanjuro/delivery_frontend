"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Logo } from "@/components/atoms/Logo";
import { useAuthStore } from "@/stores/authStore";
import { AdminOrderNotifications } from "@/components/organisms/AdminOrderNotifications";
import { AdminStoreToggle } from "@/components/organisms/AdminStoreToggle";
import { useAdminOrderQueueStore } from "@/stores/adminOrderQueueStore";
import {
  LayoutDashboard,
  Package,
  LogOut,
  Truck,
  MapPin,
  ScanLine,
  BarChart3,
  Receipt,
  PackagePlus,
  Search,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/admin/dashboard", label: "Dashboard", icon: BarChart3 },
  { href: "/admin", label: "Pedidos", icon: LayoutDashboard },
  { href: "/admin/caixa", label: "Caixa", icon: ScanLine },
  { href: "/admin/consulta-preco", label: "Preços", icon: Search },
  { href: "/admin/vendas", label: "Vendas", icon: Receipt },
  { href: "/admin/estoque", label: "Estoque", icon: PackagePlus },
  { href: "/admin/produtos", label: "Produtos", icon: Package },
  { href: "/admin/entregadores", label: "Entregadores", icon: Truck },
  { href: "/admin/retirada", label: "Retirada", icon: MapPin },
];

function isNavActive(pathname: string, href: string) {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLink({
  item,
  pathname,
  pendingOrders,
  onNavigate,
  className,
}: {
  item: (typeof navItems)[number];
  pathname: string;
  pendingOrders: number;
  onNavigate?: () => void;
  className?: string;
}) {
  const active = isNavActive(pathname, item.href);

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={cn(
        "flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors",
        active
          ? "bg-primary/10 text-primary"
          : "text-muted hover:bg-background hover:text-foreground",
        className
      )}
    >
      <item.icon size={18} className="shrink-0" />
      <span className="truncate">{item.label}</span>
      {item.href === "/admin" && pendingOrders > 0 && (
        <span className="ml-auto rounded-full bg-warning px-2 py-0.5 text-[10px] font-bold text-black">
          {pendingOrders}
        </span>
      )}
    </Link>
  );
}

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, logout } = useAuthStore();
  const pendingOrders = useAdminOrderQueueStore((s) => s.orderIds.length);

  const currentPage =
    navItems.find((item) => isNavActive(pathname, item.href))?.label ?? "Admin";

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [menuOpen]);

  const handleLogout = () => {
    logout();
    router.replace("/login");
  };

  return (
    <div className="flex min-h-screen">
      <aside className="hidden md:flex w-64 flex-col border-r border-border bg-card shrink-0">
        <div className="p-5 border-b border-border">
          <Logo size="sm" />
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.href}
              item={item}
              pathname={pathname}
              pendingOrders={pendingOrders}
            />
          ))}
        </nav>
        <div className="border-t border-border p-4 space-y-3">
          <AdminStoreToggle />
          <p className="text-sm font-medium truncate">{user?.name}</p>
          <p className="text-xs text-muted truncate">{user?.email}</p>
          <button
            onClick={handleLogout}
            className="mt-3 flex items-center gap-2 text-sm text-danger hover:underline"
          >
            <LogOut size={14} />
            Sair
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="md:hidden sticky top-0 z-40 flex items-center justify-between border-b border-border bg-card/95 backdrop-blur px-4 py-3 gap-3">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="rounded-xl border border-border p-2 text-foreground"
            aria-label="Abrir menu"
          >
            <Menu size={20} />
          </button>
          <div className="min-w-0 flex-1 text-center">
            <p className="text-sm font-semibold truncate">{currentPage}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <AdminStoreToggle compact />
            <button
              type="button"
              onClick={handleLogout}
              className="text-xs text-danger font-medium"
            >
              Sair
            </button>
          </div>
        </header>

        {menuOpen && (
          <div className="md:hidden fixed inset-0 z-50">
            <button
              type="button"
              className="absolute inset-0 bg-black/50"
              aria-label="Fechar menu"
              onClick={() => setMenuOpen(false)}
            />
            <aside className="absolute inset-y-0 left-0 flex w-[min(100%,20rem)] flex-col bg-card shadow-xl">
              <div className="flex items-center justify-between border-b border-border p-4">
                <Logo size="sm" />
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl border border-border p-2"
                  aria-label="Fechar menu"
                >
                  <X size={20} />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto p-3 space-y-1">
                {navItems.map((item) => (
                  <NavLink
                    key={item.href}
                    item={item}
                    pathname={pathname}
                    pendingOrders={pendingOrders}
                    onNavigate={() => setMenuOpen(false)}
                  />
                ))}
              </nav>
              <div className="border-t border-border p-4 space-y-2">
                <p className="text-sm font-medium truncate">{user?.name}</p>
                <p className="text-xs text-muted truncate">{user?.email}</p>
              </div>
            </aside>
          </div>
        )}

        <main className="flex-1 p-4 md:p-6 overflow-auto">
          <AdminOrderNotifications />
          {children}
        </main>
      </div>
    </div>
  );
}
