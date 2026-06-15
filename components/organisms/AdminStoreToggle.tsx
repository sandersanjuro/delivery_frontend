"use client";

import { useEffect, useState } from "react";
import { storeApi } from "@/lib/api";
import toast from "react-hot-toast";
import { Power } from "lucide-react";
import { cn } from "@/lib/utils";

export function AdminStoreToggle({ compact = false }: { compact?: boolean }) {
  const [isOnline, setIsOnline] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    storeApi
      .getStatus()
      .then((s) => setIsOnline(s.is_online))
      .catch(() => setIsOnline(true));
  }, []);

  if (isOnline === null) return null;

  const toggle = async () => {
    setLoading(true);
    try {
      const { data, message } = await storeApi.updateStatus(!isOnline);
      setIsOnline(data.is_online);
      toast.success(message);
    } catch {
      toast.error("Erro ao atualizar status da loja");
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void toggle()}
      disabled={loading}
      className={cn(
        "flex items-center gap-2 rounded-xl border font-semibold transition-colors",
        compact ? "p-2" : "px-3 py-2 text-xs",
        isOnline
          ? "border-success/40 bg-success/10 text-success"
          : "border-danger/40 bg-danger/10 text-danger"
      )}
      title={isOnline ? "Loja online" : "Loja offline"}
    >
      <Power size={14} />
      {!compact && (loading ? "..." : isOnline ? "Loja online" : "Loja offline")}
    </button>
  );
}
