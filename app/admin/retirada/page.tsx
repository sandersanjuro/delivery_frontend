"use client";

import { useEffect, useState } from "react";
import { storeApi } from "@/lib/api";
import { Button } from "@/components/atoms/Button";
import { Spinner } from "@/components/atoms/Spinner";
import { AddressForm } from "@/components/molecules/AddressForm";
import type { PickupAddress } from "@/types";
import type { AddressFields } from "@/lib/viacep";
import toast from "react-hot-toast";
import { MapPin } from "lucide-react";

const emptyAddress: AddressFields = {
  street: "",
  number: "",
  complement: "",
  neighborhood: "",
  city: "",
  state: "",
  zip_code: "",
};

function toFormAddress(data: PickupAddress): AddressFields {
  return {
    street: data.street ?? "",
    number: data.number ?? "",
    complement: data.complement ?? "",
    neighborhood: data.neighborhood ?? "",
    city: data.city ?? "",
    state: data.state ?? "",
    zip_code: data.zip_code ?? "",
  };
}

export default function AdminRetiradaPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [address, setAddress] = useState<AddressFields>(emptyAddress);

  useEffect(() => {
    storeApi
      .getPickupAddress()
      .then((data) => {
        setName(data.name ?? "");
        setAddress(toFormAddress(data));
      })
      .catch(() => toast.error("Erro ao carregar endereço de retirada"))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const { message } = await storeApi.updatePickupAddress({
        name: name.trim() || null,
        ...address,
        zip_code: address.zip_code.replace(/\D/g, ""),
      });
      toast.success(message);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Erro ao salvar endereço";
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="max-w-lg">
      <div className="flex items-center gap-3 mb-6">
        <MapPin size={24} className="text-primary" />
        <div>
          <h1 className="text-2xl font-bold">Ponto de retirada</h1>
          <p className="text-sm text-muted">
            Endereço exibido para clientes que escolherem retirada no local.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <AddressForm
          value={address}
          onChange={setAddress}
          showName
          name={name}
          onNameChange={setName}
        />

        <Button type="submit" loading={saving} size="lg">
          Salvar endereço
        </Button>
      </form>
    </div>
  );
}
