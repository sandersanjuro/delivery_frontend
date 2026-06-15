"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/atoms/Button";
import { useCustomerStore } from "@/stores/customerStore";
import { customerApi } from "@/lib/api";
import toast from "react-hot-toast";
import { Mail, CheckCircle } from "lucide-react";

export default function VerificarEmailPage() {
  const customer = useCustomerStore((s) => s.customer);
  const [resending, setResending] = useState(false);

  const handleResend = async () => {
    if (!customer) return;
    setResending(true);
    try {
      const { message } = await customerApi.resendVerification(customer.id);
      toast.success(message);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Erro ao reenviar e-mail";
      toast.error(message);
    } finally {
      setResending(false);
    }
  };

  if (customer?.email_verified) {
    return (
      <div className="mx-auto max-w-md py-12 text-center">
        <CheckCircle size={64} className="text-success mx-auto mb-4" />
        <h1 className="text-2xl font-bold mb-2">E-mail confirmado!</h1>
        <p className="text-muted mb-6">Sua conta está ativa. Faça login para pedir.</p>
        <Link href="/login">
          <Button fullWidth>Fazer login</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md py-12 text-center">
        <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 mb-4">
          <Mail size={32} className="text-primary" />
        </div>
        <h1 className="text-2xl font-bold mb-2">Verifique seu e-mail</h1>
        <p className="text-muted text-sm mb-2">
          Enviamos um link de confirmação para:
        </p>
        <p className="font-medium text-primary mb-6">{customer?.email}</p>
        <p className="text-muted text-sm mb-8">
          Clique no link do e-mail para ativar sua conta. Depois é só entrar com seu e-mail e senha.
        </p>

        <div className="space-y-3">
          <Button
            variant="secondary"
            onClick={handleResend}
            loading={resending}
            fullWidth
          >
            Reenviar e-mail de confirmação
          </Button>
          <Link href="/login">
            <Button variant="ghost" fullWidth>
              Já confirmei — ir para login
            </Button>
          </Link>
        </div>
    </div>
  );
}
