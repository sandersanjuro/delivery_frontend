"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Logo } from "@/components/atoms/Logo";
import { SetPasswordForm } from "@/components/organisms/SetPasswordForm";
import { Spinner } from "@/components/atoms/Spinner";
import { deliveryDriverApi } from "@/lib/api";
import toast from "react-hot-toast";
import type { DeliveryDriver } from "@/types";
import { Truck } from "lucide-react";

function EntregadorDefinirSenhaContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token");
  const [driver, setDriver] = useState<DeliveryDriver | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!token) {
      setFetching(false);
      return;
    }
    deliveryDriverApi
      .getByToken(token)
      .then(setDriver)
      .catch(() => setDriver(null))
      .finally(() => setFetching(false));
  }, [token]);

  const handleSubmit = async (password: string, confirmation: string) => {
    if (!token) return;
    setLoading(true);
    try {
      const { message } = await deliveryDriverApi.setPassword({
        token,
        password,
        password_confirmation: confirmation,
      });
      toast.success(message);
      router.push("/login");
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Erro ao definir senha";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner />
      </div>
    );
  }

  if (!token || !driver) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="text-center max-w-sm">
          <Logo size="md" />
          <p className="text-muted mt-6">Link inválido ou expirado.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <Logo size="md" />
          <div className="inline-flex items-center gap-2 mt-4 text-primary text-sm font-medium">
            <Truck size={18} />
            Área do Entregador
          </div>
          <h1 className="text-2xl font-bold mt-3 mb-1">Olá, {driver.name}!</h1>
          <p className="text-muted text-sm">{driver.email}</p>
          <p className="text-muted text-sm mt-2">
            Defina sua senha para confirmar o cadastro
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-6">
          <SetPasswordForm
            onSubmit={handleSubmit}
            loading={loading}
            submitLabel="Confirmar e entrar"
          />
        </div>
        <p className="text-center text-sm text-muted mt-6">
          Já definiu a senha?{" "}
          <Link href="/login" className="text-primary font-medium hover:underline">
            Fazer login
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function EntregadorDefinirSenhaPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Spinner />
        </div>
      }
    >
      <EntregadorDefinirSenhaContent />
    </Suspense>
  );
}
