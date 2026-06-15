"use client";

import { useCallback, useEffect, useState } from "react";
import { Spinner } from "@/components/atoms/Spinner";
import { Button } from "@/components/atoms/Button";
import { StatusBadge } from "@/components/molecules/StatusBadge";
import { reportApi } from "@/lib/api";
import type { Order, SalesReport } from "@/types";
import {
  formatCurrency,
  formatDate,
  paymentMethodLabels,
  startOfMonth,
  toDateInputValue,
} from "@/lib/utils";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";

const channelOptions = [
  { value: "", label: "Todos os canais" },
  { value: "counter", label: "Balcão" },
  { value: "delivery", label: "Delivery" },
  { value: "pickup", label: "Retirada" },
];

const paymentOptions = [
  { value: "", label: "Todas as formas" },
  { value: "cash", label: "Dinheiro" },
  { value: "pix", label: "PIX" },
  { value: "debit", label: "Débito" },
  { value: "credit", label: "Crédito" },
];

function SaleRow({ order }: { order: Order }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 p-4 text-left hover:bg-background/50"
      >
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{order.order_number}</p>
          <p className="text-sm text-muted">{order.customer_name}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-full bg-background px-2 py-0.5 text-xs">
            {order.delivery_type_label}
          </span>
          {order.payment_method_label && (
            <span className="text-xs text-muted">{order.payment_method_label}</span>
          )}
          <span className="font-bold text-primary">{formatCurrency(order.total)}</span>
          <span className="text-xs text-muted">
            {formatDate(order.completed_at || order.created_at)}
          </span>
        </div>
      </button>

      {open && (
        <div className="border-t border-border px-4 py-3 space-y-2 bg-background/30">
          <div className="flex items-center gap-2">
            <StatusBadge status={order.status} />
          </div>
          {order.items.map((item) => (
            <div key={item.id} className="flex justify-between text-sm">
              <span>
                {item.quantity}x {item.product_name}
              </span>
              <span>{formatCurrency(item.subtotal)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminVendasPage() {
  const [from, setFrom] = useState(startOfMonth());
  const [to, setTo] = useState(toDateInputValue());
  const [deliveryType, setDeliveryType] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [page, setPage] = useState(1);
  const [report, setReport] = useState<SalesReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const type = new URLSearchParams(window.location.search).get("delivery_type");
    if (type) setDeliveryType(type);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await reportApi.listSales({
        from,
        to,
        delivery_type: deliveryType || undefined,
        payment_method: paymentMethod || undefined,
        page,
      });
      setReport(data);
    } catch {
      toast.error("Erro ao carregar vendas");
    } finally {
      setLoading(false);
    }
  }, [from, to, deliveryType, paymentMethod, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const applyFilters = async () => {
    setPage(1);
    setLoading(true);
    try {
      const data = await reportApi.listSales({
        from,
        to,
        delivery_type: deliveryType || undefined,
        payment_method: paymentMethod || undefined,
        page: 1,
      });
      setReport(data);
    } catch {
      toast.error("Erro ao carregar vendas");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Vendas realizadas</h1>
        <p className="text-sm text-muted mt-1">
          Balcão, delivery e retirada com filtros por data
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label className="text-xs text-muted block mb-1">De</label>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-xs text-muted block mb-1">Até</label>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-xs text-muted block mb-1">Canal</label>
          <select
            value={deliveryType}
            onChange={(e) => setDeliveryType(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
          >
            {channelOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs text-muted block mb-1">Pagamento</label>
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
          >
            {paymentOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end">
          <Button type="button" fullWidth onClick={applyFilters} loading={loading}>
            Filtrar
          </Button>
        </div>
      </div>

      {report && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-border bg-card p-4">
            <p className="text-xs text-muted">Total filtrado</p>
            <p className="text-2xl font-bold text-primary">
              {formatCurrency(report.summary.total_revenue)}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4">
            <p className="text-xs text-muted">Vendas</p>
            <p className="text-2xl font-bold">{report.pagination.total}</p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4">
            <p className="text-xs text-muted">Ticket médio</p>
            <p className="text-2xl font-bold">
              {report.pagination.total > 0
                ? formatCurrency(report.summary.total_revenue / report.pagination.total)
                : formatCurrency(0)}
            </p>
          </div>
        </div>
      )}

      {loading && !report ? (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      ) : report && report.items.length === 0 ? (
        <p className="text-center text-muted py-16">Nenhuma venda encontrada no período.</p>
      ) : (
        <div className="space-y-3">
          {report?.items.map((order) => (
            <SaleRow key={order.id} order={order} />
          ))}
        </div>
      )}

      {report && report.pagination.last_page > 1 && (
        <div className="flex items-center justify-center gap-3">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Anterior
          </Button>
          <span className="text-sm text-muted">
            Página {report.pagination.page} de {report.pagination.last_page}
          </span>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={page >= report.pagination.last_page}
            onClick={() => setPage((p) => p + 1)}
          >
            Próxima
          </Button>
        </div>
      )}

      {report && report.summary.payment_methods.length > 0 && deliveryType === "counter" && (
        <div className="rounded-2xl border border-border bg-card p-4">
          <h2 className="font-semibold mb-3 text-sm">Formas de pagamento (balcão)</h2>
          <div className="flex flex-wrap gap-2">
            {report.summary.payment_methods.map((row) => (
              <span
                key={row.payment_method}
                className={cn("rounded-full bg-background px-3 py-1 text-xs")}
              >
                {paymentMethodLabels[row.payment_method] || row.payment_method}:{" "}
                {formatCurrency(row.revenue)} ({row.order_count})
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
