"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Spinner } from "@/components/atoms/Spinner";
import { Button } from "@/components/atoms/Button";
import { reportApi } from "@/lib/api";
import type { BusinessDashboard } from "@/types";
import {
  formatCurrency,
  startOfMonth,
  toDateInputValue,
} from "@/lib/utils";
import toast from "react-hot-toast";
import {
  TrendingUp,
  Store,
  Truck,
  ScanLine,
  Package,
  AlertTriangle,
  ShoppingBag,
  Clock,
} from "lucide-react";
import { cn } from "@/lib/utils";

function KpiCard({
  title,
  value,
  subtitle,
  icon,
  accent = "primary",
}: {
  title: string;
  value: string;
  subtitle?: string;
  icon: React.ReactNode;
  accent?: "primary" | "success" | "warning";
}) {
  const colors = {
    primary: "bg-primary/10 text-primary",
    success: "bg-success/10 text-success",
    warning: "bg-warning/10 text-warning",
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs text-muted font-medium uppercase tracking-wide">{title}</p>
          <p className="text-2xl font-bold mt-1">{value}</p>
          {subtitle && <p className="text-xs text-muted mt-1">{subtitle}</p>}
        </div>
        <div className={cn("rounded-xl p-2.5", colors[accent])}>{icon}</div>
      </div>
    </div>
  );
}

function ChannelBar({
  label,
  count,
  revenue,
  total,
  icon,
}: {
  label: string;
  count: number;
  revenue: number;
  total: number;
  icon: React.ReactNode;
}) {
  const pct = total > 0 ? Math.round((revenue / total) * 100) : 0;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="flex items-center gap-2 font-medium">
          {icon}
          {label}
        </span>
        <span className="text-muted">
          {count} vendas · {formatCurrency(revenue)}
        </span>
      </div>
      <div className="h-2 rounded-full bg-background overflow-hidden">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  const [from, setFrom] = useState(startOfMonth());
  const [to, setTo] = useState(toDateInputValue());
  const [data, setData] = useState<BusinessDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const dashboard = await reportApi.getDashboard({ from, to });
      setData(dashboard);
    } catch {
      toast.error("Erro ao carregar dashboard");
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    void load();
  }, [load]);

  const setPreset = (preset: "today" | "week" | "month") => {
    const today = new Date();
    if (preset === "today") {
      setFrom(toDateInputValue(today));
      setTo(toDateInputValue(today));
      return;
    }
    if (preset === "week") {
      const weekAgo = new Date(today);
      weekAgo.setDate(today.getDate() - 6);
      setFrom(toDateInputValue(weekAgo));
      setTo(toDateInputValue(today));
      return;
    }
    setFrom(startOfMonth(today));
    setTo(toDateInputValue(today));
  };

  if (loading && !data) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  }

  const summary = data!.summary;
  const totalRevenue = summary.total_revenue;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-muted mt-1">Visão geral do seu negócio</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={() => setPreset("today")}>
            Hoje
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => setPreset("week")}>
            7 dias
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => setPreset("month")}>
            Mês
          </Button>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 flex flex-col sm:flex-row gap-3 sm:items-end">
        <div className="flex-1">
          <label className="text-xs text-muted block mb-1">De</label>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
        <div className="flex-1">
          <label className="text-xs text-muted block mb-1">Até</label>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
        <Button type="button" onClick={() => void load()} loading={loading}>
          Atualizar
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Faturamento"
          value={formatCurrency(totalRevenue)}
          subtitle={`${summary.order_count} vendas no período`}
          icon={<TrendingUp size={20} />}
        />
        <KpiCard
          title="Balcão"
          value={formatCurrency(summary.counter.revenue)}
          subtitle={`${summary.counter.order_count} vendas no caixa`}
          icon={<ScanLine size={20} />}
        />
        <KpiCard
          title="Delivery"
          value={formatCurrency(summary.delivery.revenue)}
          subtitle={`${summary.delivery.order_count} entregas`}
          icon={<Truck size={20} />}
          accent="success"
        />
        <KpiCard
          title="Pedidos pendentes"
          value={String(summary.pending_orders)}
          subtitle="Aguardando confirmação agora"
          icon={<Clock size={20} />}
          accent="warning"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <h2 className="font-semibold">Vendas por canal</h2>
          <ChannelBar
            label="Balcão"
            count={summary.counter.order_count}
            revenue={summary.counter.revenue}
            total={totalRevenue}
            icon={<ScanLine size={16} />}
          />
          <ChannelBar
            label="Delivery"
            count={summary.delivery.order_count}
            revenue={summary.delivery.revenue}
            total={totalRevenue}
            icon={<Truck size={16} />}
          />
          <ChannelBar
            label="Retirada"
            count={summary.pickup.order_count}
            revenue={summary.pickup.revenue}
            total={totalRevenue}
            icon={<Store size={16} />}
          />
          <div className="border-t border-border pt-3 flex justify-between text-sm">
            <span className="text-muted">Taxas de entrega</span>
            <span className="font-semibold">{formatCurrency(summary.delivery_fees)}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="font-semibold mb-4">Produtos mais vendidos</h2>
          {data!.top_products.length === 0 ? (
            <p className="text-sm text-muted">Nenhuma venda no período.</p>
          ) : (
            <div className="space-y-3">
              {data!.top_products.map((item, index) => (
                <div key={`${item.product_name}-${index}`} className="flex justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{item.product_name}</p>
                    <p className="text-xs text-muted">{item.quantity} un.</p>
                  </div>
                  <p className="text-sm font-semibold text-primary shrink-0">
                    {formatCurrency(item.revenue)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold flex items-center gap-2">
              <AlertTriangle size={18} className="text-warning" />
              Estoque baixo
            </h2>
            <Link href="/admin/estoque" className="text-xs text-primary hover:underline">
              Dar entrada
            </Link>
          </div>
          {data!.low_stock.length === 0 ? (
            <p className="text-sm text-muted">Nenhum produto abaixo do mínimo.</p>
          ) : (
            <div className="space-y-2">
              {data!.low_stock.map((product) => (
                <div
                  key={product.id}
                  className="flex items-center justify-between rounded-xl bg-background px-3 py-2 text-sm"
                >
                  <span className="truncate">{product.name}</span>
                  <span className="text-warning font-semibold shrink-0 ml-2">
                    {product.stock} / mín. {product.min_stock}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="font-semibold mb-4">Acesso rápido</h2>
          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/admin/vendas?delivery_type=counter"
              className="rounded-xl border border-border bg-background p-3 text-sm hover:border-primary/30 transition-colors"
            >
              <ScanLine size={18} className="text-primary mb-1" />
              Vendas balcão
            </Link>
            <Link
              href="/admin/vendas?delivery_type=delivery"
              className="rounded-xl border border-border bg-background p-3 text-sm hover:border-primary/30 transition-colors"
            >
              <Truck size={18} className="text-primary mb-1" />
              Vendas delivery
            </Link>
            <Link
              href="/admin/caixa"
              className="rounded-xl border border-border bg-background p-3 text-sm hover:border-primary/30 transition-colors"
            >
              <ShoppingBag size={18} className="text-primary mb-1" />
              Frente de caixa
            </Link>
            <Link
              href="/admin/produtos/novo"
              className="rounded-xl border border-border bg-background p-3 text-sm hover:border-primary/30 transition-colors"
            >
              <Package size={18} className="text-primary mb-1" />
              Novo produto
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
