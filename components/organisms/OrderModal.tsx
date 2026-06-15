"use client";

import type { Order } from "@/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/molecules/StatusBadge";
import { Button } from "@/components/atoms/Button";
import { X, Printer, CheckCircle, MapPin, Phone, User, ChevronLeft, ChevronRight, Truck } from "lucide-react";

export function OrderModal({
  order,
  onClose,
  onConfirm,
  onPrint,
  onStatusChange,
  loading,
  queuePosition,
  queueTotal,
  onPrevious,
  onNext,
}: {
  order: Order;
  onClose: () => void;
  onConfirm: () => void;
  onPrint: () => void;
  onStatusChange: (status: string) => void;
  loading?: boolean;
  queuePosition?: number;
  queueTotal?: number;
  onPrevious?: () => void;
  onNext?: () => void;
}) {
  const showQueueNav = queueTotal !== undefined && queueTotal > 1;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-border bg-card animate-slide-up">
        <div className="sticky top-0 flex items-center justify-between border-b border-border bg-card px-5 py-4 rounded-t-3xl">
          <div>
            <h2 className="text-lg font-bold">Pedido {order.order_number}</h2>
            <p className="text-xs text-muted">{formatDate(order.created_at)}</p>
            {showQueueNav && (
              <p className="text-xs text-primary font-medium mt-0.5">
                {queuePosition} de {queueTotal} na fila
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-background"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div className="flex items-center justify-between">
            <StatusBadge status={order.status} />
            <span className="text-sm text-muted">{order.delivery_type_label}</span>
          </div>

          <div className="rounded-xl border border-border bg-background/50 p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <User size={16} className="text-muted" />
              <span>{order.customer_name}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Phone size={16} className="text-muted" />
              <span>{order.customer_phone}</span>
            </div>
            {order.driver_name && (
              <div className="flex items-center gap-2 text-sm text-primary">
                <Truck size={16} />
                <span>Entregador: {order.driver_name}</span>
              </div>
            )}
            {order.address_full && (
              <div className="flex items-start gap-2 text-sm">
                <MapPin size={16} className="text-muted mt-0.5" />
                <span>{order.address_full}</span>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-muted uppercase tracking-wider">
              Itens
            </h3>
            {order.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-lg bg-background/30 px-3 py-2"
              >
                <div>
                  <p className="text-sm font-medium">{item.product_name}</p>
                  {item.barcode && (
                    <p className="text-[10px] text-muted font-mono">
                      {item.barcode}
                    </p>
                  )}
                </div>
                <div className="text-right">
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

          {order.notes && (
            <div className="rounded-xl border border-border bg-background/30 p-3">
              <p className="text-xs text-muted mb-1">Observações</p>
              <p className="text-sm">{order.notes}</p>
            </div>
          )}

          <div className="rounded-xl border border-border p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted">Subtotal</span>
              <span>{formatCurrency(order.subtotal)}</span>
            </div>
            {order.delivery_fee > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted">Taxa de entrega</span>
                <span>{formatCurrency(order.delivery_fee)}</span>
              </div>
            )}
            <div className="flex justify-between text-lg font-bold border-t border-border pt-2">
              <span>Total</span>
              <span className="text-primary">{formatCurrency(order.total)}</span>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            {showQueueNav && (
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={onPrevious}
                  disabled={!onPrevious || queuePosition === 1}
                  className="flex-1"
                >
                  <ChevronLeft size={18} />
                  Anterior
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={onNext}
                  disabled={!onNext || queuePosition === queueTotal}
                  className="flex-1"
                >
                  Próximo
                  <ChevronRight size={18} />
                </Button>
              </div>
            )}
            {order.status === "pending" && (
              <Button onClick={onConfirm} loading={loading} fullWidth>
                <CheckCircle size={18} />
                Confirmar Pedido
              </Button>
            )}
            {(order.status === "confirmed" || order.status === "pending") && (
              <Button onClick={onPrint} variant="secondary" fullWidth>
                <Printer size={18} />
                Imprimir Cupom Fiscal
              </Button>
            )}
            {order.allowed_transitions
              .filter((t) => t.value !== "cancelled" && t.value !== "confirmed")
              .map((t) => (
                <Button
                  key={t.value}
                  variant="secondary"
                  onClick={() => onStatusChange(t.value)}
                  loading={loading}
                  fullWidth
                >
                  {t.value === "out_for_delivery" ? (
                    <>
                      <Truck size={18} />
                      Dar saída (escolher entregador)
                    </>
                  ) : (
                    <>Marcar como {t.label}</>
                  )}
                </Button>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
