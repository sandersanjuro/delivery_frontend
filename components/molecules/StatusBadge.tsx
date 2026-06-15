import { Badge } from "@/components/atoms/Badge";
import type { OrderStatus } from "@/types";

const statusConfig: Record<
  OrderStatus,
  { variant: "default" | "primary" | "success" | "warning" | "danger" | "info"; label: string }
> = {
  pending: { variant: "warning", label: "Pendente" },
  confirmed: { variant: "info", label: "Confirmado" },
  out_for_delivery: { variant: "primary", label: "Saiu para entrega" },
  ready_for_pickup: { variant: "primary", label: "Pronto para retirada" },
  delivered: { variant: "success", label: "Entregue" },
  completed: { variant: "success", label: "Concluído" },
  cancelled: { variant: "danger", label: "Cancelado" },
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  const config = statusConfig[status];
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
