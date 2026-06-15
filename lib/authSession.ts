import { authApi, customerApi } from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { useCustomerStore } from "@/stores/customerStore";
import { useDriverStore } from "@/stores/driverStore";
import type { AdminUser, Customer } from "@/types";

export type UserRole = "admin" | "delivery_driver" | "customer";

export type UnifiedLoginResult =
  | { ok: true; role: "admin"; user: AdminUser }
  | { ok: true; role: "delivery_driver"; user: AdminUser }
  | { ok: true; role: "customer"; user: Customer }
  | { ok: false; code?: "password_not_set"; message: string };

function isUnauthorized(err: unknown): boolean {
  return (err as { response?: { status?: number } })?.response?.status === 401;
}

export function clearSessionExcept(role: UserRole) {
  if (role !== "admin") {
    useAuthStore.getState().logout();
  }
  if (role !== "delivery_driver") {
    useDriverStore.getState().logout();
  }
  if (role !== "customer") {
    useCustomerStore.getState().clear();
  }
}

export function getRedirectPathForRole(role: UserRole): string {
  switch (role) {
    case "admin":
      return "/admin";
    case "delivery_driver":
      return "/entregador";
    case "customer":
      return "/";
  }
}

export function getActiveSession(): { role: UserRole } | null {
  const admin = useAuthStore.getState();
  if (admin.token && admin.user?.role === "admin") {
    return { role: "admin" };
  }

  const driver = useDriverStore.getState();
  if (driver.token && driver.user?.role === "delivery_driver") {
    return { role: "delivery_driver" };
  }

  const customer = useCustomerStore.getState().customer;
  if (customer) {
    return { role: "customer" };
  }

  return null;
}

export async function unifiedLogin(
  email: string,
  password: string
): Promise<UnifiedLoginResult> {
  const normalizedEmail = email.trim().toLowerCase();

  try {
    const { token, user } = await authApi.login(normalizedEmail, password);

    if (user.role === "admin") {
      clearSessionExcept("admin");
      useAuthStore.getState().setAuth(token, user);
      return { ok: true, role: "admin", user };
    }

    if (user.role === "delivery_driver") {
      clearSessionExcept("delivery_driver");
      useDriverStore.getState().setAuth(token, user);
      return { ok: true, role: "delivery_driver", user };
    }

    return {
      ok: false,
      message: "Perfil de usuário não reconhecido. Entre em contato com o suporte.",
    };
  } catch (staffErr: unknown) {
    if (!isUnauthorized(staffErr)) {
      const message =
        (staffErr as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Erro ao entrar. Tente novamente.";
      return { ok: false, message };
    }
  }

  try {
    const customer = await customerApi.login({
      email: normalizedEmail,
      password,
    });
    clearSessionExcept("customer");
    useCustomerStore.getState().setCustomer(customer);
    return { ok: true, role: "customer", user: customer };
  } catch (customerErr: unknown) {
    const response = (
      customerErr as { response?: { data?: { message?: string; code?: string } } }
    )?.response?.data;

    if (response?.code === "password_not_set") {
      return {
        ok: false,
        code: "password_not_set",
        message: response.message || "Defina sua senha para continuar.",
      };
    }

    return {
      ok: false,
      message: response?.message || "E-mail ou senha incorretos",
    };
  }
}
