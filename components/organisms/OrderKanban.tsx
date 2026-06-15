"use client";

import { useEffect, useState } from "react";
import type { Order, OrderStatus } from "@/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/molecules/StatusBadge";
import { Truck, Store, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

const FINISHED_STATUSES: OrderStatus[] = ["delivered", "completed"];

const KANBAN_COLUMNS: {
  id: OrderStatus;
  title: string;
  icon: React.ReactNode;
  color: string;
}[] = [
  {
    id: "pending",
    title: "Pendente",
    icon: <Clock size={16} />,
    color: "border-warning/50 bg-warning/5",
  },
  {
    id: "confirmed",
    title: "Confirmado",
    icon: <Store size={16} />,
    color: "border-blue-500/50 bg-blue-500/5",
  },
  {
    id: "out_for_delivery",
    title: "Saiu p/ Entrega",
    icon: <Truck size={16} />,
    color: "border-primary/50 bg-primary/5",
  },
  {
    id: "ready_for_pickup",
    title: "Pronto p/ Retirada",
    icon: <Store size={16} />,
    color: "border-primary/50 bg-primary/5",
  },
  {
    id: "delivered",
    title: "Entregue",
    icon: <Truck size={16} />,
    color: "border-success/50 bg-success/5",
  },
  {
    id: "completed",
    title: "Concluído",
    icon: <Store size={16} />,
    color: "border-success/50 bg-success/5",
  },
];

function OrderCard({
  order,
  isFinished,
  onOrderClick,
  onStatusChange,
}: {
  order: Order;
  isFinished: boolean;
  onOrderClick: (order: Order) => void;
  onStatusChange: (orderId: number, status: OrderStatus) => void;
}) {
  return (
    <div
      draggable={!isFinished}
      onDragStart={(e) => {
        e.dataTransfer.setData("orderId", String(order.id));
        e.dataTransfer.setData("currentStatus", order.status);
      }}
      onClick={() => onOrderClick(order)}
      className={cn(
        "cursor-pointer rounded-xl border border-border bg-card p-3 transition-all hover:border-primary/30 hover:shadow-md",
        order.status === "pending" && "animate-pulse-ring",
        isFinished && "opacity-90"
      )}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-mono text-muted">{order.order_number}</span>
        <StatusBadge status={order.status} />
      </div>
      <p className="font-medium text-sm">{order.customer_name}</p>
      <p className="text-xs text-muted mt-0.5">
        {order.delivery_type_label}
        {order.driver_name && ` · ${order.driver_name}`}
      </p>
      <div className="flex items-center justify-between mt-2 pt-2 border-t border-border/50">
        <span className="text-sm font-bold text-primary">{formatCurrency(order.total)}</span>
        <span className="text-[10px] text-muted">
          {formatDate(order.completed_at || order.created_at)}
        </span>
      </div>

      {order.allowed_transitions.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {order.allowed_transitions.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onStatusChange(order.id, t.value);
              }}
              className="rounded-lg bg-primary/10 px-2 py-1 text-[10px] font-medium text-primary hover:bg-primary/20 transition-colors"
            >
              → {t.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function OrderKanban({
  orders,
  onOrderClick,
  onStatusChange,
}: {
  orders: Order[];
  onOrderClick: (order: Order) => void;
  onStatusChange: (orderId: number, status: OrderStatus) => void;
}) {
  const activeColumns = KANBAN_COLUMNS.filter((col) => {
    if (col.id === "out_for_delivery") {
      const hasDelivery = orders.some((o) => o.delivery_type === "delivery");
      return hasDelivery || orders.length === 0;
    }
    if (col.id === "ready_for_pickup") {
      const hasPickup = orders.some((o) => o.delivery_type === "pickup");
      return hasPickup;
    }
    return true;
  }).filter((col) => {
    if (FINISHED_STATUSES.includes(col.id)) {
      return orders.some((o) => o.status === col.id);
    }
    return (
      orders.some((o) => o.status === col.id) ||
      ["pending", "confirmed"].includes(col.id)
    );
  });

  const [mobileColumn, setMobileColumn] = useState<OrderStatus>(
    activeColumns[0]?.id ?? "pending"
  );

  useEffect(() => {
    if (!activeColumns.some((c) => c.id === mobileColumn)) {
      setMobileColumn(activeColumns[0]?.id ?? "pending");
    }
  }, [activeColumns, mobileColumn]);

  const mobileCol = activeColumns.find((c) => c.id === mobileColumn) ?? activeColumns[0];
  const mobileOrders = orders.filter((o) => o.status === mobileCol?.id);
  const isMobileFinished = mobileCol ? FINISHED_STATUSES.includes(mobileCol.id) : false;

  return (
    <>
      <div className="md:hidden space-y-3">
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {activeColumns.map((column) => {
            const count = orders.filter((o) => o.status === column.id).length;
            return (
              <button
                key={column.id}
                type="button"
                onClick={() => setMobileColumn(column.id)}
                className={cn(
                  "shrink-0 rounded-full px-3 py-2 text-xs font-semibold border transition-colors",
                  mobileColumn === column.id
                    ? "border-primary bg-primary/15 text-primary"
                    : "border-border bg-card text-muted"
                )}
              >
                {column.title} ({count})
              </button>
            );
          })}
        </div>

        {mobileCol && (
          <div className={cn("rounded-2xl border p-3 space-y-2", mobileCol.color)}>
            <div className="flex items-center gap-2 px-1">
              {mobileCol.icon}
              <h3 className="font-semibold text-sm">{mobileCol.title}</h3>
            </div>
            {mobileOrders.length === 0 ? (
              <p className="text-xs text-muted text-center py-8">Nenhum pedido</p>
            ) : (
              mobileOrders.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  isFinished={isMobileFinished}
                  onOrderClick={onOrderClick}
                  onStatusChange={onStatusChange}
                />
              ))
            )}
          </div>
        )}
      </div>

      <div className="hidden md:flex gap-4 overflow-x-auto pb-4">
        {activeColumns.map((column) => {
          const columnOrders = orders.filter((o) => o.status === column.id);
          const isFinished = FINISHED_STATUSES.includes(column.id);

          return (
            <div
              key={column.id}
              className={cn(
                "flex min-w-[280px] flex-col rounded-2xl border",
                column.color,
                isFinished && "max-w-[300px]"
              )}
            >
              <div className="flex items-center gap-2 border-b border-border/50 px-4 py-3">
                {column.icon}
                <h3 className="font-semibold text-sm">{column.title}</h3>
                <span className="ml-auto rounded-full bg-background/50 px-2 py-0.5 text-xs font-medium">
                  {columnOrders.length}
                </span>
              </div>

              <div
                className={cn(
                  "flex flex-col gap-2 p-3 min-h-[120px]",
                  isFinished && "max-h-[360px] overflow-y-auto"
                )}
              >
                {columnOrders.length === 0 ? (
                  <p className="text-xs text-muted text-center py-6">Nenhum pedido</p>
                ) : (
                  columnOrders.map((order) => (
                    <OrderCard
                      key={order.id}
                      order={order}
                      isFinished={isFinished}
                      onOrderClick={onOrderClick}
                      onStatusChange={onStatusChange}
                    />
                  ))
                )}
              </div>

              <div
                className="flex-1 min-h-[24px]"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const orderId = Number(e.dataTransfer.getData("orderId"));
                  const currentStatus = e.dataTransfer.getData("currentStatus");
                  if (currentStatus !== column.id) {
                    onStatusChange(orderId, column.id);
                  }
                }}
              />
            </div>
          );
        })}
      </div>
    </>
  );
}
