"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/atoms/Input";
import { DeliveryAddressSelector } from "@/components/organisms/CustomerAddressesManager";
import { Button } from "@/components/atoms/Button";
import { Spinner } from "@/components/atoms/Spinner";
import { useCartStore } from "@/stores/cartStore";
import { useRequireVerifiedCustomer } from "@/hooks/useCustomerSession";
import { customerApi, orderApi, storeApi } from "@/lib/api";
import { useStoreStatus } from "@/contexts/StoreStatusContext";
import { fieldsToAddressPayload } from "@/lib/address";
import { formatCurrency } from "@/lib/utils";
import type { DeliveryType, PickupAddress } from "@/types";
import type { AddressFields } from "@/lib/viacep";
import toast from "react-hot-toast";
import { Truck, Store, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";

const DELIVERY_FEE = 5.0;

const emptyAddress: AddressFields = {
  street: "",
  number: "",
  complement: "",
  neighborhood: "",
  city: "",
  state: "",
  zip_code: "",
};

export default function CheckoutPage() {
  const router = useRouter();
  const { items, total, clear } = useCartStore();
  const { customer, hydrated, isReady } = useRequireVerifiedCustomer();
  const { isOnline } = useStoreStatus();
  const [deliveryType, setDeliveryType] = useState<DeliveryType>("delivery");
  const [loading, setLoading] = useState(false);
  const [notes, setNotes] = useState("");
  const [pickupAddress, setPickupAddress] = useState<PickupAddress | null>(null);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [newAddress, setNewAddress] = useState<AddressFields>(emptyAddress);

  useEffect(() => {
    storeApi
      .getPickupAddress()
      .then(setPickupAddress)
      .catch(() => toast.error("Erro ao carregar local de retirada"));
  }, []);

  if (!hydrated || !customer || !isReady) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  }

  const deliveryFee = deliveryType === "delivery" ? DELIVERY_FEE : 0;
  const orderTotal = total() + deliveryFee;
  const pickupAvailable = pickupAddress?.is_configured ?? false;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isOnline) {
      toast.error("A loja está fechada no momento. Tente novamente mais tarde.");
      return;
    }

    if (deliveryType === "pickup" && !pickupAvailable) {
      toast.error("Retirada indisponível no momento.");
      return;
    }

    setLoading(true);

    try {
      let addressId: number | null = null;

      if (deliveryType === "delivery") {
        if (useNewAddress) {
          const { data: saved } = await customerApi.createAddress(
            customer.id,
            fieldsToAddressPayload(newAddress, {
              label: newLabel.trim() || null,
              is_default: false,
            })
          );
          addressId = saved.id;
        } else if (!selectedAddressId) {
          toast.error("Selecione um endereço de entrega.");
          setLoading(false);
          return;
        } else {
          addressId = selectedAddressId;
        }
      }

      const order = await orderApi.create({
        customer_id: customer.id,
        delivery_type: deliveryType,
        address_id: addressId,
        delivery_fee: deliveryFee,
        notes: notes || null,
        items: items.map((i) => ({
          product_id: i.product.id,
          quantity: i.quantity,
        })),
      });

      clear();
      toast.success("Pedido realizado com sucesso!");
      router.push(`/pedido/${order.id}`);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Erro ao criar pedido";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <h1 className="text-2xl font-bold mb-6">Finalizar Pedido</h1>

      <form onSubmit={handleSubmit} className="space-y-6 max-w-lg mx-auto">
        <div>
          <h2 className="text-sm font-semibold text-muted uppercase tracking-wider mb-3">
            Tipo de entrega
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setDeliveryType("delivery")}
              className={cn(
                "flex flex-col items-center gap-2 rounded-2xl border p-4 transition-all",
                deliveryType === "delivery"
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-card hover:border-primary/30"
              )}
            >
              <Truck size={24} />
              <span className="font-medium text-sm">Entrega</span>
              <span className="text-xs text-muted">
                +{formatCurrency(DELIVERY_FEE)}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setDeliveryType("pickup")}
              disabled={!pickupAvailable}
              className={cn(
                "flex flex-col items-center gap-2 rounded-2xl border p-4 transition-all",
                deliveryType === "pickup"
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-card hover:border-primary/30",
                !pickupAvailable && "opacity-50 cursor-not-allowed"
              )}
            >
              <Store size={24} />
              <span className="font-medium text-sm">Retirada</span>
              <span className="text-xs text-muted">Grátis</span>
            </button>
          </div>
        </div>

        {deliveryType === "delivery" && (
          <div>
            <div className="flex items-center gap-2 mb-3">
              <MapPin size={18} className="text-primary" />
              <h2 className="text-sm font-semibold">Endereço de entrega</h2>
            </div>
            <DeliveryAddressSelector
              customerId={customer.id}
              selectedId={selectedAddressId}
              onSelect={setSelectedAddressId}
              newAddress={newAddress}
              onNewAddressChange={setNewAddress}
              useNewAddress={useNewAddress}
              onUseNewAddressChange={setUseNewAddress}
              newLabel={newLabel}
              onNewLabelChange={setNewLabel}
            />
          </div>
        )}

        {deliveryType === "pickup" && (
          <div className="rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center gap-2 mb-2">
              <Store size={18} className="text-primary" />
              <h2 className="text-sm font-semibold">Local de retirada</h2>
            </div>
            {pickupAddress?.is_configured ? (
              <p className="text-sm text-muted leading-relaxed">
                {pickupAddress.full_address}
              </p>
            ) : (
              <p className="text-sm text-warning">
                O ponto de retirada ainda não foi configurado pelo administrador.
              </p>
            )}
          </div>
        )}

        <Input
          label="Observações"
          placeholder="Ex: Tocar o interfone, gelo extra..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />

        <div className="rounded-2xl border border-border bg-card p-4 space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted">Subtotal</span>
            <span>{formatCurrency(total())}</span>
          </div>
          {deliveryFee > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-muted">Taxa de entrega</span>
              <span>{formatCurrency(deliveryFee)}</span>
            </div>
          )}
          <div className="flex justify-between text-lg font-bold border-t border-border pt-2">
            <span>Total</span>
            <span className="text-primary">{formatCurrency(orderTotal)}</span>
          </div>
        </div>

        <Button
          type="submit"
          loading={loading}
          fullWidth
          size="lg"
          disabled={!isOnline || (deliveryType === "pickup" && !pickupAvailable)}
        >
          {isOnline ? "Confirmar Pedido" : "Loja fechada"}
        </Button>
      </form>

    </>
  );
}
