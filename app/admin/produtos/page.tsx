"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { productApi } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";
import type { Product } from "@/types";
import { Button } from "@/components/atoms/Button";
import { Spinner } from "@/components/atoms/Spinner";
import { Badge } from "@/components/atoms/Badge";
import { Plus, Barcode, PackagePlus } from "lucide-react";

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    productApi
      .list()
      .then(setProducts)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Produtos</h1>
          <p className="text-muted text-sm">{products.length} produtos cadastrados</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/estoque">
            <Button variant="secondary">
              <PackagePlus size={18} />
              Entrada estoque
            </Button>
          </Link>
          <Link href="/admin/produtos/novo">
            <Button>
              <Plus size={18} />
              Novo Produto
            </Button>
          </Link>
        </div>
      </div>

      <div className="rounded-2xl border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-card">
                <th className="text-left p-4 font-medium text-muted">Produto</th>
                <th className="text-left p-4 font-medium text-muted">Código de Barras</th>
                <th className="text-left p-4 font-medium text-muted">Marca</th>
                <th className="text-right p-4 font-medium text-muted">Preço</th>
                <th className="text-right p-4 font-medium text-muted">Estoque</th>
                <th className="text-center p-4 font-medium text-muted">Status</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr
                  key={product.id}
                  className="border-b border-border/50 hover:bg-card/50 transition-colors"
                >
                  <td className="p-4">
                    <div className="font-medium">{product.name}</div>
                    {product.volume_ml && (
                      <div className="text-xs text-muted">
                        {product.volume_ml >= 1000
                          ? `${product.volume_ml / 1000}L`
                          : `${product.volume_ml}ml`}
                      </div>
                    )}
                  </td>
                  <td className="p-4">
                    {product.barcode ? (
                      <div className="flex items-center gap-1.5 font-mono text-xs">
                        <Barcode size={14} className="text-muted" />
                        {product.barcode}
                      </div>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                  <td className="p-4 text-muted">{product.brand || "—"}</td>
                  <td className="p-4 text-right font-semibold text-primary">
                    {formatCurrency(product.price)}
                  </td>
                  <td className="p-4 text-right">
                    <span
                      className={
                        product.stock <= product.min_stock
                          ? "text-danger font-medium"
                          : ""
                      }
                    >
                      {product.stock}
                    </span>
                  </td>
                  <td className="p-4 text-center">
                    <Badge variant={product.is_active ? "success" : "danger"}>
                      {product.is_active ? "Ativo" : "Inativo"}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
