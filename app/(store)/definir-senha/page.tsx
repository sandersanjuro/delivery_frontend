"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { SetPasswordForm } from "@/components/organisms/SetPasswordForm";
import { Input } from "@/components/atoms/Input";
import { Button } from "@/components/atoms/Button";
import { Spinner } from "@/components/atoms/Spinner";
import { customerApi } from "@/lib/api";
import { useCustomerStore } from "@/stores/customerStore";
import toast from "react-hot-toast";
import { Lock, Mail } from "lucide-react";

function DefinirSenhaContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token");
  const setCustomer = useCustomerStore((s) => s.setCustomer);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [sendingLink, setSendingLink] = useState(false);

  useEffect(() => {
    if (!token) {
      return;
    }
  }, [token]);

  const handleSubmit = async (password: string, confirmation: string) => {
    if (!token) return;

    setLoading(true);
    try {
      const { data, message } = await customerApi.setPassword({
        token,
        password,
        password_confirmation: confirmation,
      });
      setCustomer(data);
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

  const handleRequestLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error("Informe seu e-mail");
      return;
    }

    setSendingLink(true);
    try {
      const { message } = await customerApi.continueRegistration(
        email.trim().toLowerCase()
      );
      toast.success(message);
      router.push(
        `/continuar-cadastro?email=${encodeURIComponent(email.trim().toLowerCase())}`
      );
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Erro ao enviar link";
      toast.error(message);
    } finally {
      setSendingLink(false);
    }
  };

  if (!token) {
    return (
      <div className="mx-auto max-w-md py-8">
          <div className="text-center mb-8">
            <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 mb-4">
              <Mail size={32} className="text-primary" />
            </div>
            <h1 className="text-2xl font-bold mb-2">Link expirado ou ausente</h1>
            <p className="text-muted text-sm">
              Informe seu e-mail para receber um novo link de definição de senha.
            </p>
          </div>

          <form onSubmit={handleRequestLink} className="space-y-4">
            <Input
              id="email"
              label="E-mail"
              placeholder="seu@email.com"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Button type="submit" loading={sendingLink} fullWidth size="lg">
              Enviar novo link
            </Button>
          </form>

          <p className="text-center text-sm text-muted mt-6">
            <Link href="/login" className="text-primary font-medium hover:underline">
              Voltar ao login
            </Link>
          </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md py-8">
      <div className="text-center mb-8">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 mb-4">
            <Lock size={32} className="text-primary" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Defina sua senha</h1>
          <p className="text-muted text-sm">
            Crie uma senha para acessar sua conta com segurança
          </p>
        </div>
        <SetPasswordForm onSubmit={handleSubmit} loading={loading} />
        <p className="text-center text-sm text-muted mt-6">
          Já tem senha?{" "}
          <Link href="/login" className="text-primary font-medium hover:underline">
            Entrar
          </Link>
        </p>
    </div>
  );
}

export default function DefinirSenhaPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      }
    >
      <DefinirSenhaContent />
    </Suspense>
  );
}
