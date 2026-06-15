"use client";

import { useEffect, useState, useCallback } from "react";
import { ProductGrid } from "@/components/organisms/ProductGrid";
import { SearchBar } from "@/components/molecules/SearchBar";
import { categoryApi, productApi } from "@/lib/api";
import type { Category, Product } from "@/types";
import { cn } from "@/lib/utils";
import { Sparkles } from "lucide-react";

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const data = await productApi.list({
        category_id: selectedCategory ?? undefined,
        search: search || undefined,
      });
      setProducts(data);
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, search]);

  useEffect(() => {
    categoryApi.list().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(loadProducts, 300);
    return () => clearTimeout(timer);
  }, [loadProducts]);

  const featured = products.filter((p) => p.is_featured);

  return (
    <>
      <section className="mb-6 rounded-2xl bg-gradient-to-br from-primary/20 via-primary/5 to-transparent border border-primary/20 p-6">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles size={20} className="text-primary" />
          <span className="text-sm font-medium text-primary">Delivery de Bebidas</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold mb-2">
          Gelada e na sua porta! 🍻
        </h1>
        <p className="text-muted text-sm sm:text-base">
          Cervejas, refrigerantes, energéticos e muito mais. Entrega rápida ou retirada no local.
        </p>
      </section>

      <div className="mb-4">
        <SearchBar value={search} onChange={setSearch} />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-4 mb-4 scrollbar-hide">
        <button
          onClick={() => setSelectedCategory(null)}
          className={cn(
            "shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-all",
            selectedCategory === null
              ? "bg-primary text-black"
              : "bg-card border border-border text-muted hover:text-foreground"
          )}
        >
          Todos
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={cn(
              "shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-all",
              selectedCategory === cat.id
                ? "bg-primary text-black"
                : "bg-card border border-border text-muted hover:text-foreground"
            )}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {!search && !selectedCategory && featured.length > 0 && (
        <section className="mb-6">
          <h2 className="text-lg font-bold mb-3">⭐ Destaques</h2>
          <ProductGrid products={featured} />
        </section>
      )}

      <section>
        <h2 className="text-lg font-bold mb-3">
          {selectedCategory
            ? categories.find((c) => c.id === selectedCategory)?.name
            : search
              ? `Resultados para "${search}"`
              : "Todos os Produtos"}
        </h2>
        <ProductGrid
          products={
            !search && !selectedCategory
              ? products.filter((p) => !p.is_featured)
              : products
          }
          loading={loading}
        />
      </section>

    </>
  );
}
