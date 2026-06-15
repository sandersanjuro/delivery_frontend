"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { OrderKanban } from "@/components/organisms/OrderKanban";
import { OrderModal } from "@/components/organisms/OrderModal";
import { FiscalReceipt, printReceipt } from "@/components/organisms/FiscalReceipt";
import { DriverDispatchModal } from "@/components/organisms/DriverDispatchModal";
import {
  ADMIN_ORDER_CREATED_EVENT,
  ADMIN_ORDERS_UPDATED_EVENT,
} from "@/components/organisms/AdminOrderNotifications";
import { Spinner } from "@/components/atoms/Spinner";
import { orderApi } from "@/lib/api";
import { useAdminOrderQueueStore } from "@/stores/adminOrderQueueStore";
import type { Order, OrderStatus } from "@/types";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { Button } from "@/components/atoms/Button";
import { Eye, EyeOff, Archive } from "lucide-react";

const BOARD_PREFS_KEY = "delivery-admin-orders-board";

type BoardPrefs = {
  includeFinished: boolean;
  finishedDays: number;
};

function loadBoardPrefs(): BoardPrefs {
  if (typeof window === "undefined") {
    return { includeFinished: false, finishedDays: 1 };
  }
  try {
    const raw = localStorage.getItem(BOARD_PREFS_KEY);
    if (!raw) return { includeFinished: false, finishedDays: 1 };
    return JSON.parse(raw) as BoardPrefs;
  } catch {
    return { includeFinished: false, finishedDays: 1 };
  }
}

function saveBoardPrefs(prefs: BoardPrefs) {
  localStorage.setItem(BOARD_PREFS_KEY, JSON.stringify(prefs));
}

export default function AdminDashboardPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [hiddenFinishedCount, setHiddenFinishedCount] = useState(0);
  const [includeFinished, setIncludeFinished] = useState(false);
  const [finishedDays, setFinishedDays] = useState(1);
  const [prefsReady, setPrefsReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [dispatchOrder, setDispatchOrder] = useState<Order | null>(null);
  const initialOpenDone = useRef(false);
  const queueIds = useAdminOrderQueueStore((s) => s.orderIds);
  const removeFromQueue = useAdminOrderQueueStore((s) => s.remove);
  const enqueue = useAdminOrderQueueStore((s) => s.enqueue);

  const loadOrders = useCallback(async () => {
    try {
      const { orders: data, meta } = await orderApi.list({
        include_finished: includeFinished,
        finished_days: finishedDays,
      });
      setOrders(data);
      setHiddenFinishedCount(meta?.hidden_finished_count ?? 0);

      const pendingIds = data
        .filter((o) => o.status === "pending")
        .map((o) => o.id);

      pendingIds.forEach((id) => enqueue(id));

      const { orderIds, remove } = useAdminOrderQueueStore.getState();
      orderIds.forEach((id) => {
        if (!pendingIds.includes(id)) remove(id);
      });
    } catch {
      toast.error("Erro ao carregar pedidos");
    } finally {
      setLoading(false);
    }
  }, [enqueue, includeFinished, finishedDays]);

  useEffect(() => {
    const prefs = loadBoardPrefs();
    setIncludeFinished(prefs.includeFinished);
    setFinishedDays(prefs.finishedDays);
    setPrefsReady(true);
  }, []);

  useEffect(() => {
    if (!prefsReady) return;
    saveBoardPrefs({ includeFinished, finishedDays });
  }, [includeFinished, finishedDays, prefsReady]);

  const openOrder = useCallback(async (orderId: number) => {
    try {
      const order = await orderApi.get(orderId);
      setSelectedOrder(order);
    } catch {
      toast.error("Erro ao carregar pedido");
    }
  }, []);

  const openNextInQueue = useCallback(
    (afterOrderId?: number) => {
      const ids = useAdminOrderQueueStore.getState().orderIds;
      if (ids.length === 0) {
        setSelectedOrder(null);
        return;
      }

      const currentIndex = afterOrderId ? ids.indexOf(afterOrderId) : -1;
      const nextId = ids[currentIndex + 1] ?? ids[0];
      void openOrder(nextId);
    },
    [openOrder]
  );

  useEffect(() => {
    if (!prefsReady) return;
    loadOrders();
  }, [loadOrders, prefsReady]);

  useEffect(() => {
    if (loading || initialOpenDone.current || queueIds.length === 0) return;
    initialOpenDone.current = true;
    void openOrder(queueIds[0]);
  }, [loading, queueIds, openOrder]);

  useEffect(() => {
    const onOrderCreated = (event: Event) => {
      const orderId = (event as CustomEvent<{ orderId: number }>).detail.orderId;
      loadOrders();

      if (!selectedOrder) {
        void openOrder(orderId);
      }
    };

    const onOrdersUpdated = () => {
      loadOrders();
    };

    window.addEventListener(ADMIN_ORDER_CREATED_EVENT, onOrderCreated);
    window.addEventListener(ADMIN_ORDERS_UPDATED_EVENT, onOrdersUpdated);

    return () => {
      window.removeEventListener(ADMIN_ORDER_CREATED_EVENT, onOrderCreated);
      window.removeEventListener(ADMIN_ORDERS_UPDATED_EVENT, onOrdersUpdated);
    };
  }, [loadOrders, openOrder, selectedOrder]);

  const handleStatusChange = async (
    orderId: number,
    status: OrderStatus,
    driverId?: number
  ) => {
    const order =
      orders.find((o) => o.id === orderId) ??
      (selectedOrder?.id === orderId ? selectedOrder : null);

    if (
      status === "out_for_delivery" &&
      order?.delivery_type === "delivery" &&
      !driverId
    ) {
      setDispatchOrder(order);
      return;
    }

    setActionLoading(true);
    try {
      const updated = await orderApi.updateStatus(orderId, status, driverId);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? updated : o))
      );

      if (status !== "pending") {
        removeFromQueue(orderId);
      }

      if (selectedOrder?.id === orderId) {
        if (status === "pending") {
          setSelectedOrder(updated);
        } else if (status === "confirmed") {
          setTimeout(() => printReceipt(updated), 500);
          openNextInQueue(orderId);
        } else {
          setSelectedOrder(updated);
          if (status !== "out_for_delivery") {
            openNextInQueue(orderId);
          }
        }
      }

      const message =
        status === "out_for_delivery" && updated.driver_name
          ? `Saída com ${updated.driver_name}`
          : `Status atualizado: ${updated.status_label}`;
      toast.success(message);

      if (dispatchOrder?.id === orderId) {
        setDispatchOrder(null);
      }
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Erro ao atualizar status";
      toast.error(message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDispatchConfirm = (driverId: number) => {
    if (!dispatchOrder) return;
    void handleStatusChange(dispatchOrder.id, "out_for_delivery", driverId);
  };

  const handleConfirm = async () => {
    if (!selectedOrder) return;
    const nextStatus = selectedOrder.allowed_transitions[0]?.value;
    if (nextStatus) {
      await handleStatusChange(selectedOrder.id, nextStatus);
    }
  };

  const queueIndex = selectedOrder
    ? queueIds.indexOf(selectedOrder.id)
    : -1;
  const queuePosition = queueIndex >= 0 ? queueIndex + 1 : undefined;

  const goToQueueOrder = (index: number) => {
    const orderId = queueIds[index];
    if (orderId) void openOrder(orderId);
  };

  const activeCount = orders.filter(
    (o) => !["delivered", "completed"].includes(o.status)
  ).length;

  if (loading || !prefsReady) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Pedidos</h1>
          <p className="text-muted text-sm">
            {activeCount} em andamento
            {!includeFinished && hiddenFinishedCount > 0 && (
              <span> · {hiddenFinishedCount} finalizado(s) oculto(s)</span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-border overflow-hidden text-xs">
            <button
              type="button"
              onClick={() => setFinishedDays(1)}
              className={cn(
                "px-3 py-2 font-medium transition-colors",
                finishedDays === 1 ? "bg-primary/15 text-primary" : "bg-card text-muted"
              )}
            >
              Hoje
            </button>
            <button
              type="button"
              onClick={() => setFinishedDays(7)}
              className={cn(
                "px-3 py-2 font-medium transition-colors border-l border-border",
                finishedDays === 7 ? "bg-primary/15 text-primary" : "bg-card text-muted"
              )}
            >
              7 dias
            </button>
          </div>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setIncludeFinished((v) => !v)}
          >
            {includeFinished ? <EyeOff size={16} /> : <Eye size={16} />}
            {includeFinished ? "Ocultar finalizados" : "Mostrar finalizados"}
          </Button>

          <Link href="/admin/vendas">
            <Button type="button" variant="ghost" size="sm">
              <Archive size={16} />
              Histórico de vendas
            </Button>
          </Link>
        </div>
      </div>

      {!includeFinished && hiddenFinishedCount > 0 && (
        <div className="mb-4 rounded-xl border border-border bg-card px-4 py-3 text-sm text-muted flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>
            <strong className="text-foreground">{hiddenFinishedCount}</strong> pedido(s)
            entregue/concluído nos últimos {finishedDays === 1 ? "hoje" : "7 dias"} —
            ocultos para manter o quadro limpo
          </span>
          <button
            type="button"
            onClick={() => setIncludeFinished(true)}
            className="text-primary text-xs font-semibold hover:underline shrink-0"
          >
            Exibir finalizados
          </button>
        </div>
      )}

      <div className="mb-4">
        <p className="text-muted text-sm">Arraste os cards para alterar o status</p>
      </div>

      {queueIds.length > 0 && (
        <div className="mb-4 rounded-2xl border border-warning/40 bg-warning/10 p-4">
          <p className="text-sm font-semibold text-warning mb-2">
            {queueIds.length} pedido(s) aguardando confirmação
          </p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {queueIds.map((orderId, index) => {
              const order = orders.find((o) => o.id === orderId);
              const isActive = selectedOrder?.id === orderId;

              return (
                <button
                  key={orderId}
                  type="button"
                  onClick={() => goToQueueOrder(index)}
                  className={cn(
                    "shrink-0 rounded-xl border px-3 py-2 text-left transition-colors",
                    isActive
                      ? "border-primary bg-primary/15 text-primary"
                      : "border-border bg-card hover:border-primary/30"
                  )}
                >
                  <p className="text-xs font-semibold">
                    {order?.order_number ?? `#${orderId}`}
                  </p>
                  <p className="text-[10px] text-muted">
                    {index + 1}º na fila
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <OrderKanban
        orders={orders}
        onOrderClick={(order) => {
          if (order.status === "pending") enqueue(order.id);
          void openOrder(order.id);
        }}
        onStatusChange={handleStatusChange}
      />

      {dispatchOrder && (
        <DriverDispatchModal
          orderNumber={dispatchOrder.order_number}
          onClose={() => setDispatchOrder(null)}
          onConfirm={handleDispatchConfirm}
          loading={actionLoading}
        />
      )}

      {selectedOrder && (
        <>
          <OrderModal
            order={selectedOrder}
            onClose={() => setSelectedOrder(null)}
            onConfirm={handleConfirm}
            onPrint={() => printReceipt(selectedOrder)}
            onStatusChange={(status) =>
              handleStatusChange(selectedOrder.id, status as OrderStatus)
            }
            loading={actionLoading}
            queuePosition={queuePosition}
            queueTotal={queueIds.length > 0 ? queueIds.length : undefined}
            onPrevious={
              queueIndex > 0 ? () => goToQueueOrder(queueIndex - 1) : undefined
            }
            onNext={
              queueIndex >= 0 && queueIndex < queueIds.length - 1
                ? () => goToQueueOrder(queueIndex + 1)
                : undefined
            }
          />
          <FiscalReceipt order={selectedOrder} />
        </>
      )}
    </div>
  );
}
