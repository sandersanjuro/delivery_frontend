"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { FiscalReceipt, printReceipt } from "@/components/organisms/FiscalReceipt";
import { productApi, posApi } from "@/lib/api";
import { usePosCartStore } from "@/stores/posCartStore";
import { useAdminOrderQueueStore } from "@/stores/adminOrderQueueStore";
import { formatCurrency } from "@/lib/utils";
import type { Order } from "@/types";
import toast from "react-hot-toast";
import { Minus, Plus, ScanLine, Trash2, ShoppingBag, Bell } from "lucide-react";
import { ProductPriceLookup } from "@/components/organisms/ProductPriceLookup";
import { cn } from "@/lib/utils";

const paymentOptions = [
  { id: "cash" as const, label: "Dinheiro" },
  { id: "pix" as const, label: "PIX" },
  { id: "debit" as const, label: "Débito" },
  { id: "credit" as const, label: "Crédito" },
];

export default function CaixaPage() {
  const router = useRouter();
  const barcodeRef = useRef<HTMLInputElement>(null);
  const [barcode, setBarcode] = useState("");
  const [scanning, setScanning] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customPrice, setCustomPrice] = useState("");
  const [loading, setLoading] = useState(false);
  const [lastSale, setLastSale] = useState<Order | null>(null);

  const items = usePosCartStore((s) => s.items);
  const paymentMethod = usePosCartStore((s) => s.paymentMethod);
  const amountPaid = usePosCartStore((s) => s.amountPaid);
  const notes = usePosCartStore((s) => s.notes);
  const addProduct = usePosCartStore((s) => s.addProduct);
  const addCustom = usePosCartStore((s) => s.addCustom);
  const updateQuantity = usePosCartStore((s) => s.updateQuantity);
  const remove = usePosCartStore((s) => s.remove);
  const clear = usePosCartStore((s) => s.clear);
  const resetAfterSale = usePosCartStore((s) => s.resetAfterSale);
  const setPaymentMethod = usePosCartStore((s) => s.setPaymentMethod);
  const setAmountPaid = usePosCartStore((s) => s.setAmountPaid);
  const setNotes = usePosCartStore((s) => s.setNotes);
  const total = usePosCartStore((s) => s.total);
  const pendingOrders = useAdminOrderQueueStore((s) => s.orderIds.length);

  const cartTotal = total();
  const paidValue = parseFloat(amountPaid.replace(",", ".")) || 0;
  const change = paymentMethod === "cash" ? Math.max(0, paidValue - cartTotal) : 0;

  useEffect(() => {
    barcodeRef.current?.focus();
  }, []);

  const goToOrders = () => {
    router.push("/admin");
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "F2") return;
      e.preventDefault();
      goToOrders();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);

  const handleBarcodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = barcode.trim();
    if (!code) return;

    setScanning(true);
    try {
      const product = await productApi.findByBarcode(code);
      addProduct(product);
      toast.success(`${product.name} adicionado`);
      setBarcode("");
      barcodeRef.current?.focus();
    } catch {
      toast.error("Produto não encontrado");
      barcodeRef.current?.select();
    } finally {
      setScanning(false);
    }
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const price = parseFloat(customPrice.replace(",", "."));
    if (!customName.trim() || Number.isNaN(price) || price < 0) {
      toast.error("Informe nome e preço do item avulso");
      return;
    }
    addCustom(customName, price);
    toast.success("Item avulso adicionado");
    setCustomName("");
    setCustomPrice("");
    barcodeRef.current?.focus();
  };

  const handleFinalize = async () => {
    if (items.length === 0) {
      toast.error("Adicione itens à venda");
      return;
    }

    if (paymentMethod === "cash" && paidValue < cartTotal) {
      toast.error("Valor recebido insuficiente");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        items: items.map((item) =>
          item.type === "catalog"
            ? { product_id: item.productId, quantity: item.quantity }
            : {
                product_name: item.name,
                unit_price: item.unitPrice,
                quantity: item.quantity,
              }
        ),
        payment_method: paymentMethod,
        amount_paid: paymentMethod === "cash" ? paidValue : undefined,
        notes: notes || null,
      };

      const { data, message } = await posApi.createSale(payload);
      toast.success(message);
      setLastSale(data);
      resetAfterSale();
      setTimeout(() => printReceipt(data), 300);
      barcodeRef.current?.focus();
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Erro ao registrar venda";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full min-w-0 max-w-6xl pb-24 sm:pb-4 lg:pb-0">
      <div className="mb-4 sm:mb-6">
        <h1 className="text-xl sm:text-2xl font-bold">Frente de Caixa</h1>
        <p className="text-sm text-muted mt-1">
          Leia o código de barras ou adicione itens avulsos (cigarro, gelo, etc.)
        </p>
        <p className="hidden md:block text-xs text-muted mt-1">
          Atalho:{" "}
          <kbd className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px]">
            F2
          </kbd>{" "}
          abre pedidos sem recarregar a página (carrinho salvo)
        </p>
        {items.length > 0 && (
          <p className="text-xs text-primary mt-2 font-medium">
            Rascunho salvo automaticamente · {items.length} item(ns) no carrinho
          </p>
        )}
      </div>

      {pendingOrders > 0 && (
        <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-warning/40 bg-warning/10 px-4 py-3">
          <div className="flex items-center gap-2 text-sm">
            <Bell size={16} className="text-warning shrink-0" />
            <span>
              <strong>{pendingOrders}</strong> pedido(s) online aguardando — seu caixa
              continua salvo
            </span>
          </div>
          <button
            type="button"
            onClick={goToOrders}
            className="shrink-0 rounded-lg bg-warning/20 px-3 py-1.5 text-xs font-semibold text-black hover:bg-warning/30 text-center"
          >
            Atender pedidos (F2)
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3 space-y-3 sm:space-y-4 min-w-0">
          <ProductPriceLookup
            compact
            onAddToCart={(product) => {
              addProduct(product);
              toast.success(`${product.name} adicionado ao caixa`);
              barcodeRef.current?.focus();
            }}
          />

          <form
            onSubmit={handleBarcodeSubmit}
            className="rounded-2xl border border-primary/30 bg-primary/5 p-3 sm:p-4"
          >
            <label className="flex items-center gap-2 text-sm font-medium mb-2">
              <ScanLine size={18} className="text-primary shrink-0" />
              Código de barras
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                ref={barcodeRef}
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                placeholder="Passe o leitor ou digite o código..."
                className="min-w-0 flex-1 rounded-xl border border-border bg-card px-3 sm:px-4 py-3 text-base sm:text-lg font-mono focus:outline-none focus:ring-2 focus:ring-primary/40"
                autoComplete="off"
              />
              <Button type="submit" loading={scanning} className="w-full sm:w-auto sm:shrink-0">
                Adicionar
              </Button>
            </div>
          </form>

          <form
            onSubmit={handleAddCustom}
            className="rounded-2xl border border-border bg-card p-3 sm:p-4 space-y-3"
          >
            <p className="text-sm font-medium">Item avulso (sem cadastro)</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                id="custom-name"
                label="Descrição"
                placeholder="Ex: Gelo 5kg, Cigarro..."
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
              />
              <Input
                id="custom-price"
                label="Preço (R$)"
                type="text"
                inputMode="decimal"
                placeholder="0,00"
                value={customPrice}
                onChange={(e) => setCustomPrice(e.target.value)}
              />
              <div className="flex items-end">
                <Button type="submit" variant="secondary" fullWidth>
                  Incluir avulso
                </Button>
              </div>
            </div>
          </form>

          <div className="rounded-2xl border border-border bg-card overflow-hidden min-w-0">
            <div className="flex items-center justify-between gap-2 border-b border-border px-3 sm:px-4 py-3">
              <div className="flex items-center gap-2 font-semibold text-sm sm:text-base min-w-0">
                <ShoppingBag size={18} className="shrink-0" />
                <span className="truncate">Carrinho ({items.length})</span>
              </div>
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={clear}
                  className="text-xs text-danger hover:underline"
                >
                  Limpar tudo
                </button>
              )}
            </div>

            {items.length === 0 ? (
              <p className="p-8 text-center text-sm text-muted">
                Escaneie um produto ou adicione item avulso
              </p>
            ) : (
              <div className="divide-y divide-border">
                {items.map((item) => (
                  <div
                    key={item.key}
                    className="p-3 sm:p-4 space-y-2 sm:space-y-0 sm:flex sm:items-center sm:gap-3"
                  >
                    <div className="flex items-start justify-between gap-2 sm:min-w-0 sm:flex-1">
                      <div className="min-w-0">
                        <p className="font-medium text-sm sm:text-base leading-snug break-words">
                          {item.name}
                        </p>
                        <p className="text-xs text-muted mt-0.5">
                          {item.type === "custom" ? "Avulso" : "Cadastrado"}
                          {item.type === "catalog" && item.barcode
                            ? ` · ${item.barcode}`
                            : ""}
                        </p>
                      </div>
                      <p className="font-semibold text-primary shrink-0 sm:hidden">
                        {formatCurrency(item.unitPrice * item.quantity)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 sm:shrink-0">
                      <div className="flex items-center gap-1.5 sm:gap-2">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, item.quantity - 1)}
                          className="rounded-lg border border-border p-2 sm:p-1.5 hover:bg-background"
                          aria-label="Diminuir quantidade"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="w-8 text-center font-medium">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, item.quantity + 1)}
                          className="rounded-lg border border-border p-2 sm:p-1.5 hover:bg-background"
                          aria-label="Aumentar quantidade"
                        >
                          <Plus size={14} />
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="hidden sm:block text-right w-20 lg:w-24">
                          <p className="font-semibold text-primary text-sm">
                            {formatCurrency(item.unitPrice * item.quantity)}
                          </p>
                          <p className="text-[10px] text-muted">
                            {formatCurrency(item.unitPrice)} un.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => remove(item.key)}
                          className="text-muted hover:text-danger p-2 sm:p-1"
                          aria-label="Remover item"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-2 min-w-0">
          <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 lg:sticky lg:top-4 shadow-sm lg:shadow-none">
            <p className="text-sm text-muted mb-1">Total da venda</p>
            <p className="text-3xl sm:text-4xl font-bold text-primary mb-4 sm:mb-5">
              {formatCurrency(cartTotal)}
            </p>

            <p className="text-sm font-medium mb-2">Forma de pagamento</p>
            <div className="grid grid-cols-2 gap-2 mb-4">
              {paymentOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPaymentMethod(opt.id)}
                  className={cn(
                    "rounded-xl border px-2 sm:px-3 py-3 sm:py-2.5 text-sm font-medium transition-colors",
                    paymentMethod === opt.id
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border hover:border-primary/30"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {paymentMethod === "cash" && (
              <div className="mb-4">
                <Input
                  id="amount-paid"
                  label="Valor recebido (R$)"
                  type="text"
                  inputMode="decimal"
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                  placeholder="0,00"
                />
                {paidValue >= cartTotal && cartTotal > 0 && (
                  <p className="text-sm text-success mt-2 font-medium">
                    Troco: {formatCurrency(change)}
                  </p>
                )}
              </div>
            )}

            <Input
              id="pos-notes"
              label="Observações (opcional)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mb-4"
            />

            <Button
              fullWidth
              size="lg"
              loading={loading}
              disabled={items.length === 0}
              onClick={handleFinalize}
              className="hidden sm:flex"
            >
              Finalizar venda
            </Button>
          </div>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur p-3 sm:hidden">
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] uppercase tracking-wide text-muted">Total</p>
            <p className="text-xl font-bold text-primary truncate">
              {formatCurrency(cartTotal)}
            </p>
            <p className="text-[10px] text-muted truncate">
              {paymentOptions.find((o) => o.id === paymentMethod)?.label}
              {items.length > 0 && ` · ${items.length} item(ns)`}
            </p>
          </div>
          <Button
            size="lg"
            loading={loading}
            disabled={items.length === 0}
            onClick={handleFinalize}
            className="shrink-0 min-w-[9.5rem]"
          >
            Finalizar
          </Button>
        </div>
      </div>

      {lastSale && <FiscalReceipt order={lastSale} />}
    </div>
  );
}
