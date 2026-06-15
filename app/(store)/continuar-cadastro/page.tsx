"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Input } from "@/components/atoms/Input";
import { Button } from "@/components/atoms/Button";
import { Spinner } from "@/components/atoms/Spinner";
import { customerApi } from "@/lib/api";
import toast from "react-hot-toast";
import { Mail, CheckCircle } from "lucide-react";

function ContinuarCadastroContent() {
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") ?? "";
  const [email, setEmail] = useState(initialEmail);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error("Informe seu e-mail");
      return;
    }

    setLoading(true);
    try {
      const { message } = await customerApi.continueRegistration(
        email.trim().toLowerCase()
      );
      setSent(true);
      toast.success(message);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Erro ao enviar instruções";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="mx-auto max-w-md py-8">
        {sent ? (
          <div className="text-center">
            <CheckCircle size={64} className="text-success mx-auto mb-4" />
            <h1 className="text-2xl font-bold mb-2">Verifique seu e-mail</h1>
            <p className="text-muted text-sm mb-6">
              Se houver uma conta pendente para <strong>{email}</strong>, enviamos
              um novo link. Confira também a caixa de spam.
            </p>
            <p className="text-muted text-sm mb-8">
              O e-mail pode conter o link de confirmação de conta.
            </p>
            <Link href="/login">
              <Button fullWidth>Voltar ao login</Button>
            </Link>
          </div>
        ) : (
          <>
            <div className="text-center mb-8">
              <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 mb-4">
                <Mail size={32} className="text-primary" />
              </div>
              <h1 className="text-2xl font-bold mb-2">Continuar cadastro</h1>
              <p className="text-muted text-sm">
                Confirmou o e-mail mas não consegue entrar? Informe seu e-mail e
                enviaremos um novo link de confirmação.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                id="email"
                label="E-mail"
                placeholder="seu@email.com"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <Button type="submit" loading={loading} fullWidth size="lg">
                Enviar link
              </Button>
            </form>

            <p className="text-center text-sm text-muted mt-6">
              Já definiu a senha?{" "}
              <Link href="/login" className="text-primary font-medium hover:underline">
                Entrar
              </Link>
            </p>
          </>
        )}
      </div>

    </>
  );
}

export default function ContinuarCadastroPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      }
    >
      <ContinuarCadastroContent />
    </Suspense>
  );
}
