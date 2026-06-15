"use client";

import { useStoreStatus } from "@/contexts/StoreStatusContext";
import { Store } from "lucide-react";

export function StoreOfflineBanner() {
  const { isOnline, loading } = useStoreStatus();

  if (loading || isOnline) return null;

  return (
    <div className="mb-4 rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 flex items-start gap-3">
      <Store size={18} className="shrink-0 text-danger mt-0.5" />
      <div>
        <p className="text-sm font-semibold text-danger">Loja fechada no momento</p>
        <p className="text-xs text-muted mt-0.5">
          Você pode navegar pelo catálogo, mas novos pedidos online estão pausados.
        </p>
      </div>
    </div>
  );
}
