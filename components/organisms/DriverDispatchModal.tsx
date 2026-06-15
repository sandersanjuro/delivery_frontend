"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/atoms/Button";
import { Spinner } from "@/components/atoms/Spinner";
import { deliveryDriverApi } from "@/lib/api";
import type { DeliveryDriver } from "@/types";
import { Truck, X } from "lucide-react";
import { cn } from "@/lib/utils";

export function DriverDispatchModal({
  orderNumber,
  onClose,
  onConfirm,
  loading,
}: {
  orderNumber: string;
  onClose: () => void;
  onConfirm: (driverId: number) => void;
  loading?: boolean;
}) {
  const [drivers, setDrivers] = useState<DeliveryDriver[]>([]);
  const [fetching, setFetching] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  useEffect(() => {
    deliveryDriverApi
      .list()
      .then((items) => setDrivers(items.filter((d) => d.is_active)))
      .finally(() => setFetching(false));
  }, []);

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-border bg-card animate-slide-up">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <h2 className="text-lg font-bold">Dar saída no pedido</h2>
            <p className="text-sm text-muted">{orderNumber}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-background"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-sm text-muted">
            Selecione o entregador. Você pode atribuir pedidos um a um — cada novo
            pedido entra na rota dele.
          </p>

          {fetching ? (
            <div className="flex justify-center py-8">
              <Spinner />
            </div>
          ) : drivers.length === 0 ? (
            <p className="text-sm text-warning text-center py-6">
              Nenhum entregador ativo cadastrado.
            </p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {drivers.map((driver) => (
                <button
                  key={driver.id}
                  type="button"
                  onClick={() => setSelectedId(driver.id)}
                  className={cn(
                    "w-full flex items-center gap-3 rounded-xl border p-4 text-left transition-all",
                    selectedId === driver.id
                      ? "border-primary bg-primary/10"
                      : "border-border bg-background hover:border-primary/30"
                  )}
                >
                  <div className="rounded-lg bg-primary/10 p-2 text-primary">
                    <Truck size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{driver.name}</p>
                    <p className="text-xs text-muted">{driver.email}</p>
                    {(driver.active_deliveries_count ?? 0) > 0 && (
                      <p className="text-xs text-primary font-medium mt-0.5">
                        {driver.active_deliveries_count} em rota agora
                      </p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={onClose} className="flex-1">
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={() => selectedId && onConfirm(selectedId)}
              loading={loading}
              disabled={!selectedId || drivers.length === 0}
              className="flex-1"
            >
              Confirmar saída
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
