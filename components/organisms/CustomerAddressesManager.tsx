"use client";

import { useCallback, useEffect, useState } from "react";
import { Input } from "@/components/atoms/Input";
import { Button } from "@/components/atoms/Button";
import { Badge } from "@/components/atoms/Badge";
import { Spinner } from "@/components/atoms/Spinner";
import { AddressForm } from "@/components/molecules/AddressForm";
import { customerApi } from "@/lib/api";
import { fieldsToAddressPayload } from "@/lib/address";
import type { AddressFields } from "@/lib/viacep";
import type { CustomerAddress } from "@/types";
import toast from "react-hot-toast";
import { MapPin, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

const emptyAddress: AddressFields = {
  street: "",
  number: "",
  complement: "",
  neighborhood: "",
  city: "",
  state: "",
  zip_code: "",
};

export function CustomerAddressesManager({ customerId }: { customerId: number }) {
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [label, setLabel] = useState("");
  const [address, setAddress] = useState<AddressFields>(emptyAddress);
  const [isDefault, setIsDefault] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    customerApi
      .listAddresses(customerId)
      .then(setAddresses)
      .catch(() => toast.error("Erro ao carregar endereços"))
      .finally(() => setLoading(false));
  }, [customerId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { message } = await customerApi.createAddress(
        customerId,
        fieldsToAddressPayload(address, {
          label: label.trim() || null,
          is_default: isDefault || addresses.length === 0,
        })
      );
      toast.success(message);
      setShowForm(false);
      setLabel("");
      setAddress(emptyAddress);
      setIsDefault(false);
      load();
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Erro ao salvar endereço";
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (addressId: number) => {
    if (!confirm("Remover este endereço?")) return;
    try {
      const { message } = await customerApi.deleteAddress(customerId, addressId);
      toast.success(message);
      load();
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Erro ao remover endereço";
      toast.error(message);
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-5 mb-6">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <MapPin size={18} className="text-primary" />
          <h2 className="font-semibold">Meus endereços</h2>
        </div>
        {!showForm && (
          <Button type="button" size="sm" variant="secondary" onClick={() => setShowForm(true)}>
            <Plus size={16} />
            Novo
          </Button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-6">
          <Spinner />
        </div>
      ) : addresses.length === 0 && !showForm ? (
        <p className="text-sm text-muted mb-4">
          Nenhum endereço salvo. Adicione para agilizar seus pedidos.
        </p>
      ) : (
        <div className="space-y-3 mb-4">
          {addresses.map((item) => (
            <div
              key={item.id}
              className="flex items-start justify-between gap-3 rounded-xl border border-border bg-background p-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  {item.label && (
                    <span className="text-sm font-medium">{item.label}</span>
                  )}
                  {item.is_default && <Badge variant="primary">Padrão</Badge>}
                </div>
                <p className="text-sm text-muted leading-relaxed">{item.full_address}</p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(item.id)}
                className="shrink-0 rounded-lg p-2 text-muted hover:bg-danger/10 hover:text-danger transition-colors"
                aria-label="Remover endereço"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSave} className="space-y-4 border-t border-border pt-4">
          <Input
            id="address-label"
            label="Apelido (opcional)"
            placeholder="Casa, Trabalho..."
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
          <AddressForm value={address} onChange={setAddress} />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="rounded border-border"
            />
            Definir como endereço padrão
          </label>
          <div className="flex gap-2">
            <Button type="submit" loading={saving} fullWidth>
              Salvar endereço
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setShowForm(false);
                setLabel("");
                setAddress(emptyAddress);
              }}
            >
              Cancelar
            </Button>
          </div>
        </form>
      )}

      {addresses.length === 0 && !showForm && (
        <Button type="button" variant="secondary" fullWidth onClick={() => setShowForm(true)}>
          <Plus size={16} />
          Adicionar endereço
        </Button>
      )}
    </div>
  );
}

export function DeliveryAddressSelector({
  customerId,
  selectedId,
  onSelect,
  newAddress,
  onNewAddressChange,
  useNewAddress,
  onUseNewAddressChange,
  newLabel,
  onNewLabelChange,
}: {
  customerId: number;
  selectedId: number | null;
  onSelect: (id: number) => void;
  newAddress: AddressFields;
  onNewAddressChange: (value: AddressFields) => void;
  useNewAddress: boolean;
  onUseNewAddressChange: (value: boolean) => void;
  newLabel: string;
  onNewLabelChange: (value: string) => void;
}) {
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    customerApi
      .listAddresses(customerId)
      .then((items) => {
        if (cancelled) return;
        setAddresses(items);
        if (items.length === 0) {
          onUseNewAddressChange(true);
          return;
        }
        const defaultAddress = items.find((a) => a.is_default) ?? items[0];
        onSelect(defaultAddress.id);
      })
      .catch(() => toast.error("Erro ao carregar endereços"))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customerId]);

  if (loading) {
    return (
      <div className="flex justify-center py-6">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {addresses.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => {
            onSelect(item.id);
            onUseNewAddressChange(false);
          }}
          className={cn(
            "w-full rounded-xl border p-4 text-left transition-all",
            !useNewAddress && selectedId === item.id
              ? "border-primary bg-primary/10"
              : "border-border bg-card hover:border-primary/30"
          )}
        >
          <div className="flex items-center gap-2 mb-1">
            {item.label && <span className="text-sm font-medium">{item.label}</span>}
            {item.is_default && <Badge variant="primary">Padrão</Badge>}
          </div>
          <p className="text-sm text-muted leading-relaxed">{item.full_address}</p>
        </button>
      ))}

      <button
        type="button"
        onClick={() => onUseNewAddressChange(true)}
        className={cn(
          "w-full rounded-xl border p-4 text-left transition-all",
          useNewAddress
            ? "border-primary bg-primary/10"
            : "border-border bg-card hover:border-primary/30"
        )}
      >
        <span className="text-sm font-medium">+ Usar outro endereço</span>
      </button>

      {useNewAddress && (
        <div className="space-y-3 rounded-xl border border-border bg-card p-4">
          <Input
            id="checkout-address-label"
            label="Apelido (opcional)"
            placeholder="Casa, Trabalho..."
            value={newLabel}
            onChange={(e) => onNewLabelChange(e.target.value)}
          />
          <AddressForm value={newAddress} onChange={onNewAddressChange} />
        </div>
      )}
    </div>
  );
}
