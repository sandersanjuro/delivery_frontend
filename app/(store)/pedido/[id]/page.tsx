"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { StatusBadge } from "@/components/molecules/StatusBadge";
import { Spinner } from "@/components/atoms/Spinner";
import { orderApi } from "@/lib/api";
import { getEcho } from "@/lib/echo";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Order } from "@/types";
import { CheckCircle, Clock, Truck, Package } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  { status: "pending", label: "Recebido", icon: Clock },
  { status: "confirmed", label: "Confirmado", icon: CheckCircle },
  { status: "out_for_delivery", label: "A caminho", icon: Truck },
  { status: "ready_for_pickup", label: "Pronto", icon: Package },
  { status: "delivered", label: "Entregue", icon: CheckCircle },
  { status: "completed", label: "Concluído", icon: CheckCircle },
];

export default function PedidoPage() {
  const params = useParams();
  const orderId = Number(params.id);
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    orderApi
      .get(orderId)
      .then(setOrder)
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  }, [orderId]);

  useEffect(() => {
    if (!order) return;

    const echo = getEcho();
    if (!echo) return;

    const channel = echo.channel(`customer.${order.customer_id}`);
    channel.listen(".order.status_updated", (data: { order: { id: number; status: string; status_label: string } }) => {
      if (data.order.id === orderId) {
        orderApi.get(orderId).then(setOrder);
      }
    });

    return () => {
      echo.leave(`customer.${order.customer_id}`);
    };
  }, [order, orderId]);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="text-center py-20">
        <p className="text-muted">Pedido não encontrado</p>
      </div>
    );
  }

  const relevantSteps = STEPS.filter((s) => {
    if (order.delivery_type === "pickup") {
      return !["out_for_delivery", "delivered"].includes(s.status);
    }
    return !["ready_for_pickup", "completed"].includes(s.status);
  });

  const statusOrder = relevantSteps.map((s) => s.status);
  const currentIndex = statusOrder.indexOf(order.status);

  return (
    <div className="max-w-lg mx-auto py-4">
        <div className="text-center mb-8">
          <StatusBadge status={order.status} />
          <h1 className="text-2xl font-bold mt-3">
            Pedido {order.order_number}
          </h1>
          <p className="text-muted text-sm mt-1">
            {formatDate(order.created_at)}
          </p>
        </div>

        <div className="relative mb-8">
          {relevantSteps.map((step, index) => {
            const isActive = index <= currentIndex;
            const isCurrent = step.status === order.status;
            const Icon = step.icon;

            return (
              <div key={step.status} className="flex items-center gap-4 mb-4">
                <div
                  className={cn(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 transition-all",
                    isActive
                      ? "border-primary bg-primary text-black"
                      : "border-border bg-card text-muted",
                    isCurrent && "animate-pulse-ring"
                  )}
                >
                  <Icon size={18} />
                </div>
                <div>
                  <p
                    className={cn(
                      "font-medium",
                      isActive ? "text-foreground" : "text-muted"
                    )}
                  >
                    {step.label}
                  </p>
                  {isCurrent && (
                    <p className="text-xs text-primary">Status atual</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
          <h3 className="font-semibold">Resumo do pedido</h3>
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between text-sm">
              <span>
                {item.quantity}x {item.product_name}
              </span>
              <span>{formatCurrency(item.subtotal)}</span>
            </div>
          ))}
          <div className="border-t border-border pt-3 flex justify-between font-bold">
            <span>Total</span>
            <span className="text-primary">{formatCurrency(order.total)}</span>
          </div>
        </div>
    </div>
  );
}
