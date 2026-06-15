"use client";

import { ProductPriceLookup } from "@/components/organisms/ProductPriceLookup";

export default function ConsultaPrecoPage() {
  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Consulta de preço</h1>
        <p className="text-sm text-muted mt-1">
          Busca rápida por nome, marca ou código — ideal quando o cliente pergunta no balcão
        </p>
      </div>

      <ProductPriceLookup autoFocus />
    </div>
  );
}
