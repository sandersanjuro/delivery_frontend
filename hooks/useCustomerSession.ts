"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useCustomerStore } from "@/stores/customerStore";
import type { Customer } from "@/types";

export function useCustomerHydrated() {
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const markHydrated = () => {
      if (!cancelled) setHydrated(true);
    };

    const persistApi = (
      useCustomerStore as typeof useCustomerStore & {
        persist?: {
          hasHydrated: () => boolean;
          onFinishHydration: (fn: () => void) => () => void;
          rehydrate: () => Promise<void> | void;
        };
      }
    ).persist;

    if (!persistApi) {
      markHydrated();
      return;
    }

    if (persistApi.hasHydrated()) {
      markHydrated();
      return;
    }

    const unsub = persistApi.onFinishHydration(markHydrated);
    void Promise.resolve(persistApi.rehydrate()).then(markHydrated);

    const timeout = window.setTimeout(markHydrated, 300);

    return () => {
      cancelled = true;
      unsub();
      window.clearTimeout(timeout);
    };
  }, []);

  return hydrated;
}

export function useRequireCustomer(redirectTo = "/login") {
  const router = useRouter();
  const hydrated = useCustomerHydrated();
  const customer = useCustomerStore((s) => s.customer);

  useEffect(() => {
    if (!hydrated || customer) return;
    router.replace(redirectTo);
  }, [hydrated, customer, router, redirectTo]);

  return {
    customer,
    hydrated,
    isAuthenticated: hydrated && customer !== null,
  };
}

export function useRequireVerifiedCustomer() {
  const router = useRouter();
  const { customer, hydrated, isAuthenticated } = useRequireCustomer();

  useEffect(() => {
    if (!hydrated || !customer || customer.email_verified) return;
    router.replace("/cadastro/verificar-email");
  }, [hydrated, customer, router]);

  return {
    customer: customer as Customer | null,
    hydrated,
    isReady: hydrated && isAuthenticated && customer?.email_verified === true,
  };
}
