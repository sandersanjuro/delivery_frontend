"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Spinner } from "@/components/atoms/Spinner";
import { customerApi } from "@/lib/api";
import { useRequireCustomer } from "@/hooks/useCustomerSession";
import toast from "react-hot-toast";

export default function CompletarSenhaPage() {
  const router = useRouter();
  const { customer, hydrated } = useRequireCustomer();

  useEffect(() => {
    if (!hydrated) return;

    if (!customer) {
      return;
    }

    if (!customer.email_verified) {
      router.replace("/cadastro/verificar-email");
      return;
    }

    if (customer.account_complete) {
      router.replace("/perfil");
      return;
    }

    customerApi
      .requestPasswordSetup(customer.id)
      .then((token) => {
        router.replace(`/definir-senha?token=${token}`);
      })
      .catch((err: unknown) => {
        const message =
          (err as { response?: { data?: { message?: string } } })?.response?.data
            ?.message || "Erro ao preparar definição de senha";
        toast.error(message);
        router.replace("/perfil");
      });
  }, [customer, hydrated, router]);

  return (
    <>
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <Spinner />
        <p className="text-muted text-sm">Preparando definição de senha...</p>
      </div>

    </>
  );
}
