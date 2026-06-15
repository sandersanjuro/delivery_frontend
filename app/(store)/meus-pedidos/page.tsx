"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { StatusBadge } from "@/components/molecules/StatusBadge";
import { Spinner } from "@/components/atoms/Spinner";
import { Button } from "@/components/atoms/Button";
import { useRequireCustomer } from "@/hooks/useCustomerSession";
import { customerApi } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Order, OrderStatus } from "@/types";
import toast from "react-hot-toast";
import { ChevronRight, Package, Store, Truck } from "lucide-react";
import { cn } from "@/lib/utils";

type Filter = "all" | "active" | "done";

const activeStatuses: OrderStatus[] = [
  "pending",
  "confirmed",
  "out_for_delivery",
  "ready_for_pickup",
];

const doneStatuses: OrderStatus[] = ["delivered", "completed", "cancelled"];

function filterOrders(orders: Order[], filter: Filter): Order[] {
  if (filter === "active") {
    return orders.filter((o) => activeStatuses.includes(o.status));
  }
  if (filter === "done") {
    return orders.filter((o) => doneStatuses.includes(o.status));
  }
  return orders;
}

export default function MeusPedidosPage() {
  const { customer, hydrated } = useRequireCustomer();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>("all");

  const load = useCallback(() => {
    if (!customer) return;
    setLoading(true);
    customerApi
      .listOrders(customer.id)
      .then(setOrders)
      .catch(() => toast.error("Erro ao carregar pedidos"))
      .finally(() => setLoading(false));
  }, [customer]);

  useEffect(() => {
    if (customer) load();
  }, [customer, load]);

  if (!hydrated || !customer) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  }

  const filtered = filterOrders(orders, filter);

  const tabs: { id: Filter; label: string }[] = [
    { id: "all", label: "Todos" },
    { id: "active", label: "Em andamento" },
    { id: "done", label: "Finalizados" },
  ];

  return (
    <div className="mx-auto max-w-lg py-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">Meus pedidos</h1>
          <p className="text-sm text-muted mt-1">
            Acompanhe o status das suas compras
          </p>
        </div>

        <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={cn(
                "shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors",
                filter === tab.id
                  ? "bg-primary text-black"
                  : "bg-card border border-border text-muted"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <Spinner />
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center">
            <Package size={36} className="mx-auto text-muted mb-3" />
            <p className="text-muted text-sm mb-4">
              {orders.length === 0
                ? "Você ainda não fez nenhum pedido."
                : "Nenhum pedido nesta categoria."}
            </p>
            {orders.length === 0 && (
              <Link href="/">
                <Button variant="secondary">Ver produtos</Button>
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((order) => (
              <Link
                key={order.id}
                href={`/pedido/${order.id}`}
                className="block rounded-2xl border border-border bg-card p-4 hover:border-primary/40 transition-colors"
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <p className="font-semibold">{order.order_number}</p>
                    <p className="text-xs text-muted mt-0.5">
                      {formatDate(order.created_at)}
                    </p>
                  </div>
                  <StatusBadge status={order.status} />
                </div>

                <div className="flex items-center gap-2 text-sm text-muted mb-3">
                  {order.delivery_type === "delivery" ? (
                    <Truck size={16} className="shrink-0" />
                  ) : (
                    <Store size={16} className="shrink-0" />
                  )}
                  <span>{order.delivery_type_label}</span>
                  <span>·</span>
                  <span>{order.items.length} item(ns)</span>
                </div>

                <div className="flex items-center justify-between border-t border-border pt-3">
                  <span className="font-bold text-primary">
                    {formatCurrency(order.total)}
                  </span>
                  <span className="flex items-center gap-1 text-sm text-muted">
                    Ver detalhes
                    <ChevronRight size={16} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
  );
}
