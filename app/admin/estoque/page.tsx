"use client";

import { useState } from "react";
import Link from "next/link";
import { Input } from "@/components/atoms/Input";
import { Button } from "@/components/atoms/Button";
import { BarcodeField } from "@/components/molecules/BarcodeField";
import { productApi } from "@/lib/api";
import type { Product } from "@/types";
import toast from "react-hot-toast";
import { ArrowLeft, PackagePlus, Search } from "lucide-react";

export default function EstoqueEntradaPage() {
  const [barcode, setBarcode] = useState("");
  const [search, setSearch] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [product, setProduct] = useState<Product | null>(null);
  const [results, setResults] = useState<Product[]>([]);
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(false);

  const selectProduct = (item: Product) => {
    setProduct(item);
    setBarcode(item.barcode || "");
    setResults([]);
    setSearch(item.name);
  };

  const lookupBarcode = async (code: string) => {
    const trimmed = code.trim();
    if (!trimmed) return;

    setSearching(true);
    try {
      const found = await productApi.findByBarcode(trimmed);
      selectProduct(found);
      toast.success(`Produto encontrado: ${found.name}`);
    } catch {
      toast.error("Produto não encontrado com este código");
    } finally {
      setSearching(false);
    }
  };

  const handleSearch = async () => {
    if (!search.trim()) return;

    setSearching(true);
    try {
      const items = await productApi.list({ search: search.trim() });
      setResults(items);
      if (items.length === 1) {
        selectProduct(items[0]);
      } else if (items.length === 0) {
        toast.error("Nenhum produto encontrado");
      }
    } catch {
      toast.error("Erro na busca");
    } finally {
      setSearching(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = parseInt(quantity, 10);
    if (!product && !barcode.trim()) {
      toast.error("Selecione ou leia um produto");
      return;
    }
    if (Number.isNaN(qty) || qty < 1) {
      toast.error("Informe uma quantidade válida");
      return;
    }

    setLoading(true);
    try {
      const { data, message } = await productApi.addStockEntry({
        product_id: product?.id,
        barcode: product ? undefined : barcode.trim(),
        quantity: qty,
      });
      setProduct(data);
      toast.success(message);
      setQuantity("1");
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Erro ao registrar entrada";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto">
      <Link
        href="/admin/produtos"
        className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground mb-4"
      >
        <ArrowLeft size={16} />
        Produtos
      </Link>

      <div className="mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <PackagePlus size={24} className="text-primary" />
          Entrada de estoque
        </h1>
        <p className="text-sm text-muted mt-1">
          Produto já cadastrado — leia o código ou busque pelo nome
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <BarcodeField
          value={barcode}
          onChange={(value) => {
            setBarcode(value);
            if (product && value !== product.barcode) {
              setProduct(null);
            }
          }}
          helperText="Leia com a câmera do celular ou leitor USB"
        />

        <Button
          type="button"
          variant="secondary"
          fullWidth
          loading={searching}
          onClick={() => void lookupBarcode(barcode)}
        >
          Buscar pelo código
        </Button>

        <div className="space-y-2">
          <Input
            label="Buscar produto cadastrado"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Nome, marca ou código..."
          />
          <Button type="button" variant="ghost" fullWidth loading={searching} onClick={() => void handleSearch()}>
            <Search size={16} />
            Pesquisar
          </Button>
        </div>

        {results.length > 1 && (
          <div className="rounded-xl border border-border divide-y divide-border overflow-hidden">
            {results.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => selectProduct(item)}
                className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-background text-sm"
              >
                <span className="font-medium">{item.name}</span>
                <span className="text-muted">Est: {item.stock}</span>
              </button>
            ))}
          </div>
        )}

        {product && (
          <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4">
            <p className="font-semibold">{product.name}</p>
            <p className="text-sm text-muted mt-1">
              Estoque atual: <strong>{product.stock}</strong> {product.unit}
            </p>
            {product.barcode && (
              <p className="text-xs font-mono text-muted mt-1">{product.barcode}</p>
            )}
          </div>
        )}

        <Input
          label="Quantidade de entrada *"
          type="number"
          min="1"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          required
        />

        <Button type="submit" loading={loading} size="lg" fullWidth>
          Confirmar entrada
        </Button>
      </form>
    </div>
  );
}
