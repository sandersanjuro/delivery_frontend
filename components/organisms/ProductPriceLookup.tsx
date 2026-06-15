"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { productApi } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";
import type { Product } from "@/types";
import { Search, Package, Barcode } from "lucide-react";
import { cn } from "@/lib/utils";
import { Spinner } from "@/components/atoms/Spinner";
import { Badge } from "@/components/atoms/Badge";

type ProductPriceLookupProps = {
  compact?: boolean;
  autoFocus?: boolean;
  onAddToCart?: (product: Product) => void;
  addToCartLabel?: string;
};

export function ProductPriceLookup({
  compact = false,
  autoFocus = false,
  onAddToCart,
  addToCartLabel = "Adicionar ao caixa",
}: ProductPriceLookupProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [selected, setSelected] = useState<Product | null>(null);
  const [loading, setLoading] = useState(false);

  const search = useCallback(async (term: string) => {
    const trimmed = term.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSelected(null);
      return;
    }

    setLoading(true);
    try {
      const items = await productApi.list({ search: trimmed });
      setResults(items);
      if (items.length === 1) {
        setSelected(items[0]);
      } else {
        setSelected(null);
      }
    } catch {
      setResults([]);
      setSelected(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void search(query), 280);
    return () => window.clearTimeout(timer);
  }, [query, search]);

  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus();
    }
  }, [autoFocus]);

  const pick = (product: Product) => {
    setSelected(product);
    setQuery(product.name);
    setResults([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && results.length > 0) {
      e.preventDefault();
      pick(results[0]);
    }
    if (e.key === "Escape") {
      setQuery("");
      setResults([]);
      setSelected(null);
    }
  };

  const clear = () => {
    setQuery("");
    setResults([]);
    setSelected(null);
    inputRef.current?.focus();
  };

  return (
    <div className={cn("space-y-3 min-w-0", !compact && "max-w-2xl")}>
      <div
        className={cn(
          "rounded-2xl border p-3 sm:p-4",
          compact ? "border-border bg-card" : "border-primary/30 bg-primary/5"
        )}
      >
        <label className="flex items-center gap-2 text-sm font-medium mb-2">
          <Search size={18} className={compact ? "text-muted" : "text-primary"} />
          Consulta rápida de preço
        </label>
        <div className="relative">
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (selected && e.target.value !== selected.name) {
                setSelected(null);
              }
            }}
            onKeyDown={handleKeyDown}
            placeholder="Digite o nome, marca ou código..."
            className={cn(
              "w-full rounded-xl border border-border bg-card px-4 py-3 pr-10 focus:outline-none focus:ring-2 focus:ring-primary/40",
              compact ? "text-base" : "text-lg"
            )}
            autoComplete="off"
          />
          {loading && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
              <Spinner className="h-5 w-5 border-2" />
            </div>
          )}
        </div>
        {!compact && (
          <p className="text-xs text-muted mt-2">
            Busque pelo nome quando o cliente perguntar o preço · Enter seleciona o primeiro
            resultado
          </p>
        )}
      </div>

      {results.length > 0 && !selected && (
        <div className="rounded-2xl border border-border bg-card overflow-hidden divide-y divide-border max-h-64 overflow-y-auto">
          {results.map((product) => (
            <button
              key={product.id}
              type="button"
              onClick={() => pick(product)}
              className="w-full flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-3 px-3 sm:px-4 py-3 text-left hover:bg-background transition-colors"
            >
              <div className="min-w-0 w-full">
                <p className="font-medium text-sm sm:text-base leading-snug break-words">{product.name}</p>
                <p className="text-xs text-muted">
                  {product.brand && `${product.brand} · `}
                  Est: {product.stock}
                  {product.barcode && ` · ${product.barcode}`}
                </p>
              </div>
              <span className="text-base sm:text-lg font-bold text-primary shrink-0 self-end sm:self-auto">
                {formatCurrency(product.price)}
              </span>
            </button>
          ))}
        </div>
      )}

      {query.trim().length >= 2 && !loading && results.length === 0 && !selected && (
        <p className="text-sm text-muted text-center py-4">Nenhum produto encontrado.</p>
      )}

      {selected && (
        <div className="rounded-2xl border border-primary/40 bg-card p-4 sm:p-5 space-y-3 sm:space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              {selected.brand && (
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                  {selected.brand}
                </p>
              )}
              <h2 className="text-lg sm:text-xl font-bold leading-tight break-words">{selected.name}</h2>
              {selected.volume_ml && (
                <p className="text-sm text-muted mt-1">
                  {selected.volume_ml >= 1000
                    ? `${selected.volume_ml / 1000}L`
                    : `${selected.volume_ml}ml`}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={clear}
              className="text-xs text-muted hover:text-foreground shrink-0"
            >
              Nova busca
            </button>
          </div>

          <div className="rounded-xl bg-primary/10 px-4 py-4 sm:py-5 text-center">
            <p className="text-xs text-muted mb-1">Preço de venda</p>
            <p className={cn("font-bold text-primary", compact ? "text-3xl" : "text-4xl")}>
              {formatCurrency(selected.price)}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-background px-3 py-2">
              <p className="text-xs text-muted flex items-center gap-1">
                <Package size={12} />
                Estoque
              </p>
              <p className="font-semibold mt-0.5">
                {selected.stock} {selected.unit}
                {selected.stock <= selected.min_stock && (
                  <Badge variant="warning" className="ml-2 text-[10px]">
                    Baixo
                  </Badge>
                )}
              </p>
            </div>
            {selected.barcode && (
              <div className="rounded-xl bg-background px-3 py-2">
                <p className="text-xs text-muted flex items-center gap-1">
                  <Barcode size={12} />
                  Código
                </p>
                <p className="font-mono text-xs mt-1 break-all">{selected.barcode}</p>
              </div>
            )}
          </div>

          {onAddToCart && selected.stock > 0 && (
            <button
              type="button"
              onClick={() => onAddToCart(selected)}
              className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-black hover:bg-primary-light transition-colors"
            >
              {addToCartLabel}
            </button>
          )}

          {selected.stock <= 0 && (
            <p className="text-center text-sm text-danger font-medium">Produto esgotado</p>
          )}
        </div>
      )}
    </div>
  );
}
