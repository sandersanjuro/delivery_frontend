import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AdminUser } from "@/types";

type AuthState = {
  token: string | null;
  user: AdminUser | null;
  setAuth: (token: string, user: AdminUser) => void;
  logout: () => void;
  isAuthenticated: () => boolean;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      setAuth: (token, user) => {
        localStorage.setItem("admin_token", token);
        set({ token, user });
      },
      logout: () => {
        localStorage.removeItem("admin_token");
        set({ token: null, user: null });
      },
      isAuthenticated: () => !!get().token,
    }),
    { name: "delivery-auth" }
  )
);
