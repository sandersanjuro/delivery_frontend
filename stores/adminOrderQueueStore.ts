import { create } from "zustand";

type AdminOrderQueueState = {
  orderIds: number[];
  enqueue: (orderId: number) => void;
  remove: (orderId: number) => void;
  clear: () => void;
};

export const useAdminOrderQueueStore = create<AdminOrderQueueState>((set, get) => ({
  orderIds: [],
  enqueue: (orderId) => {
    const { orderIds } = get();
    if (orderIds.includes(orderId)) return;
    set({ orderIds: [...orderIds, orderId] });
  },
  remove: (orderId) => {
    set({ orderIds: get().orderIds.filter((id) => id !== orderId) });
  },
  clear: () => set({ orderIds: [] }),
}));
