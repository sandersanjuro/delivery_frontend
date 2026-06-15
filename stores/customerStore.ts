import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Customer } from "@/types";

type CustomerState = {
  customer: Customer | null;
  setCustomer: (customer: Customer) => void;
  clear: () => void;
};

export const useCustomerStore = create<CustomerState>()(
  persist(
    (set) => ({
      customer: null,
      setCustomer: (customer) => set({ customer }),
      clear: () => set({ customer: null }),
    }),
    { name: "delivery-customer" }
  )
);
