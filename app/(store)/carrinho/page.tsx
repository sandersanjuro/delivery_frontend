"use client";

import Link from "next/link";
import { CartItemRow } from "@/components/molecules/CartItemRow";
import { Button } from "@/components/atoms/Button";
import { useCartStore } from "@/stores/cartStore";
import { useCustomerStore } from "@/stores/customerStore";
import { useStoreStatus } from "@/contexts/StoreStatusContext";
import { formatCurrency } from "@/lib/utils";
import { ShoppingBag } from "lucide-react";

export default function CarrinhoPage() {
  const { items, total, clear } = useCartStore();
  const customer = useCustomerStore((s) => s.customer);
  const { isOnline } = useStoreStatus();

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <ShoppingBag size={64} className="text-muted mb-4" />
        <h2 className="text-xl font-bold mb-2">Carrinho vazio</h2>
        <p className="text-muted mb-6">Adicione bebidas ao seu carrinho</p>
        <Link href="/">
          <Button>Ver Produtos</Button>
        </Link>
      </div>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-bold mb-6">Meu Carrinho</h1>

      <div className="space-y-3 mb-6">
        {items.map((item) => (
          <CartItemRow key={item.product.id} item={item} />
        ))}
      </div>

      <div className="sticky bottom-0 rounded-2xl border border-border bg-card p-5 space-y-4">
        <div className="flex justify-between text-lg font-bold">
          <span>Total</span>
          <span className="text-primary">{formatCurrency(total())}</span>
        </div>

        <div className="flex flex-col gap-2">
          {customer && !customer.email_verified && (
            <div className="rounded-xl border border-warning/30 bg-warning/10 p-3 text-sm text-warning text-center">
              Confirme seu e-mail para continuar.{" "}
              <Link href="/cadastro/verificar-email" className="underline font-medium">
                Ver instruções
              </Link>
            </div>
          )}
          {customer ? (
            customer.email_verified ? (
              isOnline ? (
                <Link href="/checkout">
                  <Button fullWidth size="lg">
                    Finalizar Pedido
                  </Button>
                </Link>
              ) : (
                <Button fullWidth size="lg" disabled>
                  Loja fechada — pedidos pausados
                </Button>
              )
            ) : (
              <Link href="/cadastro/verificar-email">
                <Button fullWidth size="lg" variant="secondary">
                  Confirmar e-mail
                </Button>
              </Link>
            )
          ) : (
            <div className="flex flex-col gap-2">
              <Link href="/login">
                <Button fullWidth size="lg">
                  Entrar na conta
                </Button>
              </Link>
              <Link href="/cadastro">
                <Button fullWidth size="lg" variant="secondary">
                  Criar conta
                </Button>
              </Link>
            </div>
          )}
          <Button variant="ghost" onClick={clear} fullWidth>
            Limpar Carrinho
          </Button>
        </div>
      </div>

    </>
  );
}
