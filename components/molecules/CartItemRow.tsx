"use client";

import { formatCurrency } from "@/lib/utils";
import type { CartItem } from "@/types";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useCartStore } from "@/stores/cartStore";

export function CartItemRow({ item }: { item: CartItem }) {
  const { updateQuantity, removeItem } = useCartStore();

  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
      <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-background/50 text-2xl">
        🍺
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="font-medium truncate">{item.product.name}</h4>
        <p className="text-sm text-primary font-semibold">
          {formatCurrency(item.product.price)}
        </p>
      </div>
      <div className="flex items-center gap-1.5">
        <button
          onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-border hover:bg-card-hover"
        >
          <Minus size={14} />
        </button>
        <span className="w-6 text-center font-semibold">{item.quantity}</span>
        <button
          onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-border hover:bg-card-hover"
        >
          <Plus size={14} />
        </button>
        <button
          onClick={() => removeItem(item.product.id)}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-danger hover:bg-danger/10 ml-1"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}
