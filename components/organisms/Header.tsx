"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShoppingCart, User, Package } from "lucide-react";
import { Logo } from "@/components/atoms/Logo";
import { useCartStore } from "@/stores/cartStore";
import { useCustomerStore } from "@/stores/customerStore";

export function Header() {
  const [mounted, setMounted] = useState(false);
  const itemCount = useCartStore((s) => s.itemCount());
  const customer = useCustomerStore((s) => s.customer);

  useEffect(() => {
    setMounted(true);
  }, []);

  const displayCustomer = mounted ? customer : null;
  const displayItemCount = mounted ? itemCount : 0;

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/">
          <Logo size="sm" />
        </Link>

        <div className="flex items-center gap-3">
          {displayCustomer && (
            <Link
              href="/meus-pedidos"
              className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm hover:bg-card transition-colors"
            >
              <Package size={18} />
              <span className="hidden sm:inline">Pedidos</span>
            </Link>
          )}

          <Link
            href={displayCustomer ? "/perfil" : "/login"}
            className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm hover:bg-card transition-colors"
          >
            <User size={18} />
            <span className="hidden sm:inline">
              {displayCustomer ? displayCustomer.name.split(" ")[0] : "Entrar"}
            </span>
          </Link>

          <Link
            href="/carrinho"
            className="relative flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-black hover:bg-primary-light transition-colors"
          >
            <ShoppingCart size={18} />
            <span className="hidden sm:inline">Carrinho</span>
            {displayItemCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-danger text-[10px] font-bold text-white">
                {displayItemCount}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
