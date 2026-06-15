"use client";

import { useState } from "react";
import { Input } from "@/components/atoms/Input";
import { Spinner } from "@/components/atoms/Spinner";
import {
  type AddressFields,
  fetchViaCep,
  formatCep,
  viaCepToAddress,
} from "@/lib/viacep";
import toast from "react-hot-toast";

type AddressFormProps = {
  value: AddressFields;
  onChange: (value: AddressFields) => void;
  showName?: boolean;
  name?: string;
  onNameChange?: (name: string) => void;
  disabled?: boolean;
};

export function AddressForm({
  value,
  onChange,
  showName = false,
  name = "",
  onNameChange,
  disabled = false,
}: AddressFormProps) {
  const [loadingCep, setLoadingCep] = useState(false);

  const update = (partial: Partial<AddressFields>) => {
    onChange({ ...value, ...partial });
  };

  const handleCepChange = (raw: string) => {
    update({ zip_code: formatCep(raw) });
  };

  const handleCepLookup = async (cep: string) => {
    const digits = cep.replace(/\D/g, "");

    if (digits.length !== 8) {
      return;
    }

    setLoadingCep(true);
    try {
      const data = await fetchViaCep(digits);

      if (!data) {
        toast.error("CEP não encontrado.");
        return;
      }

      update(viaCepToAddress(data));
    } catch {
      toast.error("Erro ao buscar CEP.");
    } finally {
      setLoadingCep(false);
    }
  };

  return (
    <div className="space-y-3">
      {showName && (
        <Input
          label="Nome do local"
          placeholder="Ex: BebidaJá Centro"
          value={name}
          onChange={(e) => onNameChange?.(e.target.value)}
          disabled={disabled}
        />
      )}

      <div className="relative">
        <Input
          label="CEP"
          placeholder="00000-000"
          value={value.zip_code}
          onChange={(e) => handleCepChange(e.target.value)}
          onBlur={(e) => handleCepLookup(e.target.value)}
          disabled={disabled || loadingCep}
          required
        />
        {loadingCep && (
          <div className="absolute right-3 top-9">
            <Spinner className="h-4 w-4" />
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2">
          <Input
            label="Rua"
            value={value.street}
            onChange={(e) => update({ street: e.target.value })}
            disabled={disabled}
            required
          />
        </div>
        <Input
          label="Número"
          value={value.number}
          onChange={(e) => update({ number: e.target.value })}
          disabled={disabled}
          required
        />
      </div>

      <Input
        label="Complemento"
        value={value.complement}
        onChange={(e) => update({ complement: e.target.value })}
        disabled={disabled}
      />

      <Input
        label="Bairro"
        value={value.neighborhood}
        onChange={(e) => update({ neighborhood: e.target.value })}
        disabled={disabled}
        required
      />

      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2">
          <Input
            label="Cidade"
            value={value.city}
            onChange={(e) => update({ city: e.target.value })}
            disabled={disabled}
            required
          />
        </div>
        <Input
          label="UF"
          value={value.state}
          onChange={(e) => update({ state: e.target.value.toUpperCase() })}
          maxLength={2}
          disabled={disabled}
          required
        />
      </div>
    </div>
  );
}
