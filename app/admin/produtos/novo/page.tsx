"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/atoms/Input";
import { Button } from "@/components/atoms/Button";
import { BarcodeField } from "@/components/molecules/BarcodeField";
import { productApi, categoryApi } from "@/lib/api";
import type { Category } from "@/types";
import toast from "react-hot-toast";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function NovoProdutoPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: "",
    barcode: "",
    sku: "",
    description: "",
    price: "",
    cost_price: "",
    stock: "0",
    min_stock: "0",
    unit: "un",
    volume_ml: "",
    brand: "",
    category_id: "",
    is_active: true,
    is_featured: false,
  });

  useEffect(() => {
    categoryApi.list().then(setCategories).catch(() => {});
  }, []);

  const update = (field: string, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await productApi.create({
        name: form.name,
        barcode: form.barcode || null,
        sku: form.sku || null,
        description: form.description || null,
        price: parseFloat(form.price),
        cost_price: form.cost_price ? parseFloat(form.cost_price) : null,
        stock: parseInt(form.stock),
        min_stock: parseInt(form.min_stock),
        unit: form.unit,
        volume_ml: form.volume_ml ? parseInt(form.volume_ml) : null,
        brand: form.brand || null,
        category_id: form.category_id ? parseInt(form.category_id) : null,
        is_active: form.is_active,
        is_featured: form.is_featured,
      });
      toast.success("Produto cadastrado!");
      router.push("/admin/produtos");
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Erro ao cadastrar produto";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <Link
        href="/admin/produtos"
        className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground mb-4"
      >
        <ArrowLeft size={16} />
        Voltar
      </Link>

      <h1 className="text-2xl font-bold mb-6">Novo Produto</h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Nome do produto *"
          value={form.name}
          onChange={(e) => update("name", e.target.value)}
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <BarcodeField
            value={form.barcode}
            onChange={(value) => update("barcode", value)}
            helperText="Leitor USB, digitação ou câmera do celular"
          />
          <Input
            label="SKU"
            value={form.sku}
            onChange={(e) => update("sku", e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-foreground/80 mb-1.5 block">
              Categoria
            </label>
            <select
              value={form.category_id}
              onChange={(e) => update("category_id", e.target.value)}
              className="w-full rounded-xl border border-border bg-card px-4 py-3 text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">Selecione...</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
          <Input
            label="Marca"
            value={form.brand}
            onChange={(e) => update("brand", e.target.value)}
          />
        </div>

        <Input
          label="Descrição"
          value={form.description}
          onChange={(e) => update("description", e.target.value)}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Input
            label="Preço de venda *"
            type="number"
            step="0.01"
            min="0"
            value={form.price}
            onChange={(e) => update("price", e.target.value)}
            required
          />
          <Input
            label="Preço de custo"
            type="number"
            step="0.01"
            min="0"
            value={form.cost_price}
            onChange={(e) => update("cost_price", e.target.value)}
          />
          <Input
            label="Volume (ml)"
            type="number"
            min="0"
            value={form.volume_ml}
            onChange={(e) => update("volume_ml", e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Input
            label="Estoque"
            type="number"
            min="0"
            value={form.stock}
            onChange={(e) => update("stock", e.target.value)}
          />
          <Input
            label="Estoque mínimo"
            type="number"
            min="0"
            value={form.min_stock}
            onChange={(e) => update("min_stock", e.target.value)}
          />
          <Input
            label="Unidade"
            value={form.unit}
            onChange={(e) => update("unit", e.target.value)}
          />
        </div>

        <div className="flex gap-6">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => update("is_active", e.target.checked)}
              className="rounded border-border"
            />
            <span className="text-sm">Produto ativo</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_featured}
              onChange={(e) => update("is_featured", e.target.checked)}
              className="rounded border-border"
            />
            <span className="text-sm">Destaque</span>
          </label>
        </div>

        <Button type="submit" loading={loading} size="lg">
          Cadastrar Produto
        </Button>
      </form>
    </div>
  );
}
