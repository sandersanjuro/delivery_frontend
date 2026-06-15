import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AdminUser } from "@/types";

type DriverState = {
  token: string | null;
  user: AdminUser | null;
  setAuth: (token: string, user: AdminUser) => void;
  logout: () => void;
  isAuthenticated: () => boolean;
};

export const useDriverStore = create<DriverState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      setAuth: (token, user) => {
        localStorage.setItem("driver_token", token);
        set({ token, user });
      },
      logout: () => {
        localStorage.removeItem("driver_token");
        set({ token: null, user: null });
      },
      isAuthenticated: () => !!get().token,
    }),
    { name: "delivery-driver" }
  )
);
