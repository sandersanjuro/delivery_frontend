import type { CustomerAddress } from "@/types";
import type { AddressFields } from "./viacep";
import { formatCep } from "./viacep";

export function addressToFields(address: CustomerAddress): AddressFields {
  return {
    street: address.street,
    number: address.number,
    complement: address.complement ?? "",
    neighborhood: address.neighborhood,
    city: address.city,
    state: address.state,
    zip_code: formatCep(address.zip_code),
  };
}

export function fieldsToAddressPayload(
  fields: AddressFields,
  options?: { label?: string | null; is_default?: boolean }
) {
  return {
    label: options?.label ?? null,
    street: fields.street,
    number: fields.number,
    complement: fields.complement || null,
    neighborhood: fields.neighborhood,
    city: fields.city,
    state: fields.state.toUpperCase(),
    zip_code: fields.zip_code.replace(/\D/g, ""),
    is_default: options?.is_default ?? false,
  };
}
