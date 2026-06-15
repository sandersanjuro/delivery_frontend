import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { PaymentMethod } from "@/types";

export type PosCartCatalogItem = {
  type: "catalog";
  key: string;
  productId: number;
  name: string;
  barcode: string | null;
  unitPrice: number;
  quantity: number;
};

export type PosCartCustomItem = {
  type: "custom";
  key: string;
  name: string;
  unitPrice: number;
  quantity: number;
};

export type PosCartItem = PosCartCatalogItem | PosCartCustomItem;

type ProductInput = {
  id: number;
  name: string;
  barcode: string | null;
  price: number;
};

type PosCartState = {
  items: PosCartItem[];
  paymentMethod: PaymentMethod;
  amountPaid: string;
  notes: string;
  addProduct: (product: ProductInput) => void;
  addCustom: (name: string, unitPrice: number) => void;
  updateQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  setPaymentMethod: (method: PaymentMethod) => void;
  setAmountPaid: (value: string) => void;
  setNotes: (value: string) => void;
  clear: () => void;
  resetAfterSale: () => void;
  total: () => number;
};

export const usePosCartStore = create<PosCartState>()(
  persist(
    (set, get) => ({
      items: [],
      paymentMethod: "cash",
      amountPaid: "",
      notes: "",
      addProduct: (product) => {
        const key = `product-${product.id}`;
        const existing = get().items.find((i) => i.key === key);

        if (existing) {
          set({
            items: get().items.map((i) =>
              i.key === key ? { ...i, quantity: i.quantity + 1 } : i
            ),
          });
          return;
        }

        set({
          items: [
            ...get().items,
            {
              type: "catalog",
              key,
              productId: product.id,
              name: product.name,
              barcode: product.barcode,
              unitPrice: product.price,
              quantity: 1,
            },
          ],
        });
      },
      addCustom: (name, unitPrice) => {
        const key = `custom-${Date.now()}-${Math.random().toString(36).slice(2)}`;
        set({
          items: [
            ...get().items,
            {
              type: "custom",
              key,
              name: name.trim(),
              unitPrice,
              quantity: 1,
            },
          ],
        });
      },
      updateQuantity: (key, quantity) => {
        if (quantity < 1) {
          get().remove(key);
          return;
        }
        set({
          items: get().items.map((i) => (i.key === key ? { ...i, quantity } : i)),
        });
      },
      remove: (key) => {
        set({ items: get().items.filter((i) => i.key !== key) });
      },
      setPaymentMethod: (paymentMethod) => set({ paymentMethod }),
      setAmountPaid: (amountPaid) => set({ amountPaid }),
      setNotes: (notes) => set({ notes }),
      clear: () => set({ items: [], amountPaid: "", notes: "" }),
      resetAfterSale: () => set({ items: [], amountPaid: "", notes: "" }),
      total: () =>
        get().items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    }),
    { name: "delivery-pos-cart" }
  )
);
