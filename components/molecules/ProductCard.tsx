"use client";

import { formatCurrency } from "@/lib/utils";
import type { Product } from "@/types";
import { Minus, Plus, ShoppingCart } from "lucide-react";
import { Badge } from "@/components/atoms/Badge";
import { Button } from "@/components/atoms/Button";
import { useCartStore } from "@/stores/cartStore";
import { useStoreStatus } from "@/contexts/StoreStatusContext";

export function ProductCard({ product }: { product: Product }) {
  const { items, addItem, updateQuantity } = useCartStore();
  const { isOnline } = useStoreStatus();
  const cartItem = items.find((i) => i.product.id === product.id);
  const inCart = !!cartItem;

  return (
    <div className="group relative flex flex-col rounded-2xl border border-border bg-card p-4 transition-all hover:border-primary/30 hover:bg-card-hover hover:shadow-lg hover:shadow-primary/5">
      {product.is_featured && (
        <Badge variant="primary" className="absolute right-3 top-3">
          Destaque
        </Badge>
      )}

      <div className="mb-3 flex h-28 items-center justify-center rounded-xl bg-background/50">
        {product.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.image_url}
            alt={product.name}
            className="h-full w-full rounded-xl object-cover"
          />
        ) : (
          <span className="text-5xl">🍺</span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1">
        {product.brand && (
          <span className="text-xs font-medium uppercase tracking-wider text-muted">
            {product.brand}
          </span>
        )}
        <h3 className="font-semibold leading-tight line-clamp-2">
          {product.name}
        </h3>
        {product.volume_ml && (
          <span className="text-xs text-muted">
            {product.volume_ml >= 1000
              ? `${product.volume_ml / 1000}L`
              : `${product.volume_ml}ml`}
          </span>
        )}
        <div className="mt-auto flex items-end justify-between pt-3">
          <span className="text-lg font-bold text-primary">
            {formatCurrency(product.price)}
          </span>
          {product.stock <= 0 ? (
            <Badge variant="danger">Esgotado</Badge>
          ) : !isOnline ? (
            <Badge variant="warning">Loja fechada</Badge>
          ) : inCart ? (
            <div className="flex items-center gap-2 rounded-xl bg-background/80 p-1">
              <button
                onClick={() =>
                  updateQuantity(product.id, cartItem.quantity - 1)
                }
                className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-card"
              >
                <Minus size={16} />
              </button>
              <span className="w-6 text-center font-semibold">
                {cartItem.quantity}
              </span>
              <button
                onClick={() =>
                  updateQuantity(product.id, cartItem.quantity + 1)
                }
                className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-card"
              >
                <Plus size={16} />
              </button>
            </div>
          ) : (
            <Button
              size="sm"
              onClick={() => addItem(product)}
              className="!px-3"
              disabled={!isOnline}
            >
              <ShoppingCart size={16} />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
