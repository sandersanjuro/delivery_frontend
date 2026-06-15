"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/atoms/Button";
import { Spinner } from "@/components/atoms/Spinner";
import { StatusBadge } from "@/components/molecules/StatusBadge";
import { deliveryDriverApi } from "@/lib/api";
import { getEcho } from "@/lib/echo";
import { openWazeNavigation } from "@/lib/waze";
import { useDriverStore } from "@/stores/driverStore";
import { formatCurrency } from "@/lib/utils";
import type { DriverDashboard, Order } from "@/types";
import toast from "react-hot-toast";
import {
  MapPin,
  Package,
  Phone,
  Truck,
  Wallet,
  CheckCircle2,
  Navigation,
  Sparkles,
  ShoppingBag,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Tab = "active" | "recent";

function OrderCard({
  order,
  position,
  totalInRoute,
  isNew,
  onComplete,
  completing,
}: {
  order: Order;
  position?: number;
  totalInRoute?: number;
  isNew?: boolean;
  onComplete?: () => void;
  completing?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border bg-card p-4 space-y-3 transition-all",
        isNew
          ? "border-warning/60 bg-warning/5 ring-2 ring-warning/30"
          : "border-border"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {position !== undefined && totalInRoute !== undefined && totalInRoute > 1 && (
            <p className="text-[10px] font-semibold uppercase tracking-wide text-primary mb-1">
              Entrega {position} de {totalInRoute}
            </p>
          )}
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-semibold">{order.order_number}</p>
            {isNew && (
              <span className="inline-flex items-center gap-1 rounded-full bg-warning/20 px-2 py-0.5 text-[10px] font-bold text-warning">
                <Sparkles size={10} />
                Nova
              </span>
            )}
          </div>
          <p className="text-sm text-muted">{order.customer_name}</p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      {order.address_full && (
        <div className="flex items-start gap-2 text-sm">
          <MapPin size={16} className="shrink-0 mt-0.5 text-primary" />
          <span className="text-muted leading-relaxed">{order.address_full}</span>
        </div>
      )}

      {order.customer_phone && (
        <div className="flex items-center gap-2 text-sm text-muted">
          <Phone size={16} />
          <a href={`tel:${order.customer_phone}`} className="hover:text-primary">
            {order.customer_phone}
          </a>
        </div>
      )}

      <div className="rounded-xl border border-border bg-background/40 p-3 space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
          <ShoppingBag size={14} />
          Itens do pedido ({order.items.length})
        </div>
        {order.items.length === 0 ? (
          <p className="text-sm text-muted">Nenhum item listado</p>
        ) : (
          <div className="space-y-2">
            {order.items.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 rounded-lg bg-card px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium leading-snug">{item.product_name}</p>
                  {item.barcode && (
                    <p className="text-[10px] text-muted font-mono mt-0.5">{item.barcode}</p>
                  )}
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm">
                    {item.quantity}x {formatCurrency(item.unit_price)}
                  </p>
                  <p className="text-xs font-semibold text-primary">
                    {formatCurrency(item.subtotal)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-border p-3 space-y-1.5 text-sm">
        <div className="flex justify-between">
          <span className="text-muted">Subtotal</span>
          <span>{formatCurrency(order.subtotal)}</span>
        </div>
        {order.delivery_fee > 0 && (
          <div className="flex justify-between">
            <span className="text-muted">Taxa de entrega (seu ganho)</span>
            <span className="font-medium text-primary">
              {formatCurrency(order.delivery_fee)}
            </span>
          </div>
        )}
        <div className="flex justify-between border-t border-border pt-1.5 font-semibold">
          <span>Total do pedido</span>
          <span>{formatCurrency(order.total)}</span>
        </div>
        {order.payment_method_label && (
          <p className="text-xs text-muted pt-1">
            Pagamento: {order.payment_method_label}
            {order.payment_method === "cash" &&
              order.change_amount != null &&
              order.change_amount > 0 && (
                <span> · Troco: {formatCurrency(order.change_amount)}</span>
              )}
          </p>
        )}
      </div>

      {order.notes && (
        <p className="text-xs text-muted bg-background rounded-lg p-2">
          Obs: {order.notes}
        </p>
      )}

      {order.address_full && (
        <Button
          type="button"
          variant="secondary"
          fullWidth
          onClick={() => openWazeNavigation(order.address_full!)}
        >
          <Navigation size={18} />
          Abrir no Waze
        </Button>
      )}

      {onComplete && (
        <Button
          fullWidth
          loading={completing}
          variant="success"
          onClick={onComplete}
        >
          <CheckCircle2 size={18} />
          Marcar como entregue
        </Button>
      )}
    </div>
  );
}

export default function EntregadorDashboardPage() {
  const driver = useDriverStore((s) => s.user);
  const [data, setData] = useState<DriverDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<Tab>("active");
  const [actionId, setActionId] = useState<number | null>(null);
  const [newOrderIds, setNewOrderIds] = useState<Set<number>>(new Set());
  const knownActiveIdsRef = useRef<Set<number>>(new Set());
  const initialLoadDoneRef = useRef(false);

  const markNewOrders = useCallback((activeOrders: Order[]) => {
    if (!initialLoadDoneRef.current) {
      knownActiveIdsRef.current = new Set(activeOrders.map((o) => o.id));
      initialLoadDoneRef.current = true;
      return;
    }

    const freshIds = activeOrders
      .map((o) => o.id)
      .filter((id) => !knownActiveIdsRef.current.has(id));

    if (freshIds.length > 0) {
      setNewOrderIds((prev) => {
        const next = new Set(prev);
        freshIds.forEach((id) => next.add(id));
        return next;
      });

      freshIds.forEach((id) => {
        window.setTimeout(() => {
          setNewOrderIds((prev) => {
            const next = new Set(prev);
            next.delete(id);
            return next;
          });
        }, 45_000);
      });
    }

    knownActiveIdsRef.current = new Set(activeOrders.map((o) => o.id));
  }, []);

  const load = useCallback(
    async (options?: { silent?: boolean }) => {
      const silent = options?.silent ?? false;
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const dashboard = await deliveryDriverApi.getDashboard();
        markNewOrders(dashboard.active);
        setData(dashboard);
        if (dashboard.active.length > 0) {
          setTab("active");
        }
      } catch {
        toast.error("Erro ao carregar entregas");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [markNewOrders]
  );

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!driver?.id) return;

    const echo = getEcho();
    if (!echo) return;

    const channel = echo.channel(`driver.${driver.id}`);

    channel.listen(
      ".order.status_updated",
      (event: {
        order: { id: number; status: string; order_number: string };
      }) => {
        if (event.order.status === "out_for_delivery") {
          toast.success(`Nova entrega na sua rota: ${event.order.order_number}`, {
            duration: 7000,
          });
        }
        void load({ silent: true });
      }
    );

    return () => {
      echo.leave(`driver.${driver.id}`);
    };
  }, [driver?.id, load]);

  const handleComplete = async (orderId: number) => {
    setActionId(orderId);
    try {
      const { message } = await deliveryDriverApi.completeDelivery(orderId);
      toast.success(message);
      setNewOrderIds((prev) => {
        const next = new Set(prev);
        next.delete(orderId);
        return next;
      });
      await load({ silent: true });
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Erro ao concluir entrega";
      toast.error(message);
    } finally {
      setActionId(null);
    }
  };

  if (loading && !data) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  }

  const dashboard = data!;
  const activeCount = dashboard.active.length;
  const activeFeesTotal = dashboard.active.reduce((sum, o) => sum + o.delivery_fee, 0);

  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: "active", label: "Em rota", count: activeCount },
    { id: "recent", label: "Concluídas", count: dashboard.recent.length },
  ];

  const currentOrders = tab === "active" ? dashboard.active : dashboard.recent;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Minhas entregas</h1>
        <p className="text-sm text-muted mt-1">
          O admin pode ir atribuindo pedidos a você — todos aparecem aqui na rota
        </p>
        {refreshing && (
          <p className="text-xs text-muted mt-1 animate-pulse">Atualizando...</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-border bg-card p-4 col-span-2">
          <div className="flex items-center gap-2 text-sm text-muted mb-1">
            <Wallet size={16} className="text-primary" />
            Ganhos hoje
          </div>
          <p className="text-3xl font-bold text-primary">
            {formatCurrency(dashboard.earnings.today)}
          </p>
          <p className="text-xs text-muted mt-1">
            {dashboard.counts.today_deliveries} entrega(s) concluída(s) hoje
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-xs text-muted mb-1">Esta semana</p>
          <p className="text-lg font-bold">{formatCurrency(dashboard.earnings.week)}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-xs text-muted mb-1">Este mês</p>
          <p className="text-lg font-bold">{formatCurrency(dashboard.earnings.month)}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary/10 p-2 text-primary">
            <Truck size={20} />
          </div>
          <div>
            <p className="text-sm text-muted">Em rota agora</p>
            <p className="text-xl font-bold">{dashboard.counts.active}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-sm text-muted">Total ganho</p>
          <p className="text-xl font-bold text-primary">
            {formatCurrency(dashboard.earnings.total)}
          </p>
        </div>
      </div>

      {activeCount > 0 && tab === "active" && (
        <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4 space-y-1">
          <p className="text-sm font-semibold text-primary">
            {activeCount === 1
              ? "1 entrega em rota"
              : `${activeCount} entregas na sua rota`}
          </p>
          <p className="text-xs text-muted">
            {activeCount > 1
              ? "Entregue na ordem da lista. Novos pedidos entram no fim da rota."
              : "Quando o admin atribuir mais pedidos, eles aparecem aqui automaticamente."}
          </p>
          {activeCount > 1 && (
            <p className="text-xs font-medium text-primary pt-1">
              Taxas desta rota: {formatCurrency(activeFeesTotal)}
            </p>
          )}
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              "shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors",
              tab === t.id
                ? "bg-primary text-white"
                : "bg-card border border-border text-muted"
            )}
          >
            {t.label} ({t.count})
          </button>
        ))}
      </div>

      {currentOrders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center">
          <Package size={32} className="mx-auto text-muted mb-3" />
          <p className="text-muted text-sm">
            {tab === "active"
              ? "Nenhuma entrega atribuída a você no momento."
              : "Nenhuma entrega concluída ainda."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {currentOrders.map((order, index) => (
            <OrderCard
              key={order.id}
              order={order}
              position={tab === "active" ? index + 1 : undefined}
              totalInRoute={tab === "active" ? activeCount : undefined}
              isNew={tab === "active" && newOrderIds.has(order.id)}
              onComplete={
                tab === "active" ? () => handleComplete(order.id) : undefined
              }
              completing={actionId === order.id}
            />
          ))}
        </div>
      )}
    </div>
  );
}
