"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { getEcho } from "@/lib/echo";
import {
  isNotificationSoundUnlocked,
  playNewOrderAlert,
  unlockNotificationSound,
} from "@/lib/notificationSound";
import toast from "react-hot-toast";
import { Bell } from "lucide-react";
import { useAdminOrderQueueStore } from "@/stores/adminOrderQueueStore";

export const ADMIN_ORDER_CREATED_EVENT = "admin:order-created";
export const ADMIN_ORDERS_UPDATED_EVENT = "admin:orders-updated";

export function AdminOrderNotifications() {
  const pathname = usePathname();
  const router = useRouter();
  const onCaixa = pathname === "/admin/caixa";
  const [newOrderAlert, setNewOrderAlert] = useState(false);
  const [soundReady, setSoundReady] = useState(false);
  const queueCount = useAdminOrderQueueStore((s) => s.orderIds.length);
  const enqueue = useAdminOrderQueueStore((s) => s.enqueue);

  useEffect(() => {
    void unlockNotificationSound().then(setSoundReady);
  }, []);

  useEffect(() => {
    const enableSound = () => {
      void unlockNotificationSound().then(setSoundReady);
    };

    window.addEventListener("pointerdown", enableSound, { once: true });
    window.addEventListener("keydown", enableSound, { once: true });

    return () => {
      window.removeEventListener("pointerdown", enableSound);
      window.removeEventListener("keydown", enableSound);
    };
  }, []);

  useEffect(() => {
    const echo = getEcho();
    if (!echo) return;

    const channel = echo.channel("orders");

    channel.listen(".order.created", (data: { order: { id: number; order_number?: string } }) => {
      void playNewOrderAlert();
      setNewOrderAlert(true);
      enqueue(data.order.id);

      const label = data.order.order_number
        ? `Novo pedido ${data.order.order_number}!`
        : "Novo pedido recebido!";

      const waiting = useAdminOrderQueueStore.getState().orderIds.length;
      toast.success(
        onCaixa
          ? `${label} — caixa preservado (${waiting} na fila)`
          : waiting > 1
            ? `${label} (${waiting} na fila)`
            : label,
        { duration: onCaixa ? 8000 : 5000 }
      );

      window.dispatchEvent(
        new CustomEvent(ADMIN_ORDER_CREATED_EVENT, {
          detail: { orderId: data.order.id },
        })
      );

      setTimeout(() => setNewOrderAlert(false), 4000);
    });

    channel.listen(".order.status_updated", () => {
      window.dispatchEvent(new CustomEvent(ADMIN_ORDERS_UPDATED_EVENT));
    });

    return () => {
      echo.leave("orders");
    };
  }, [enqueue, onCaixa]);

  const goToOrders = () => {
    router.push("/admin");
  };

  return (
    <>
      {newOrderAlert && (
        <div className="fixed top-3 right-3 z-[100] flex items-center gap-2 rounded-xl bg-warning/95 border border-warning px-4 py-3 text-black shadow-lg animate-pulse-ring max-w-sm">
          <Bell size={18} className="shrink-0" />
          <span className="text-sm font-semibold">
            {onCaixa ? "Pedido online na fila!" : "Novo pedido!"}
            {queueCount > 1 && ` (${queueCount})`}
          </span>
          {onCaixa ? (
            <button
              type="button"
              onClick={goToOrders}
              className="ml-1 shrink-0 rounded-lg bg-black/10 px-2 py-1 text-xs font-medium hover:bg-black/20"
              title="Ou pressione F2"
            >
              F2 / Ver pedidos
            </button>
          ) : (
            <Link
              href="/admin"
              className="ml-2 shrink-0 rounded-lg bg-black/10 px-2 py-1 text-xs font-medium hover:bg-black/20"
            >
              Ver
            </Link>
          )}
        </div>
      )}

      {!soundReady && !isNotificationSoundUnlocked() && !onCaixa && (
        <div className="mb-4">
          <button
            type="button"
            onClick={() => void unlockNotificationSound().then(setSoundReady)}
            className="w-full rounded-xl border border-primary/40 bg-primary/10 px-4 py-3 text-sm font-medium text-primary hover:bg-primary/20 transition-colors"
          >
            🔊 Clique aqui para ativar o som de buzina de moto nos novos pedidos
          </button>
        </div>
      )}
    </>
  );
}
