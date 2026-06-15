"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/atoms/Button";
import { Spinner } from "@/components/atoms/Spinner";
import { customerApi } from "@/lib/api";
import { useCustomerStore } from "@/stores/customerStore";
import { CheckCircle, XCircle, Lock } from "lucide-react";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token");
  const setCustomer = useCustomerStore((s) => s.setCustomer);
  const [status, setStatus] = useState<"loading" | "success" | "password" | "error">("loading");
  const [message, setMessage] = useState("");
  const [setupToken, setSetupToken] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Link de verificação inválido.");
      return;
    }

    customerApi
      .verifyEmail(token)
      .then(({ data, message: msg, needs_password_setup, password_setup_token }) => {
        setCustomer(data);
        setMessage(msg);
        if (needs_password_setup && password_setup_token) {
          setSetupToken(password_setup_token);
          setStatus("password");
        } else {
          setStatus("success");
          setTimeout(() => router.push("/login"), 3000);
        }
      })
      .catch((err: unknown) => {
        const msg =
          (err as { response?: { data?: { message?: string } } })?.response?.data
            ?.message || "Não foi possível confirmar o e-mail.";
        setMessage(msg);
        setStatus("error");
      });
  }, [token, setCustomer, router]);

  return (
    <>
      <div className="mx-auto max-w-md py-12 text-center">
        {status === "loading" && (
          <>
            <Spinner className="mx-auto mb-4" />
            <p className="text-muted">Confirmando seu e-mail...</p>
          </>
        )}

        {status === "success" && (
          <>
            <CheckCircle size={64} className="text-success mx-auto mb-4" />
            <h1 className="text-2xl font-bold mb-2">E-mail confirmado!</h1>
            <p className="text-muted mb-6">{message}</p>
            <Link href="/login">
              <Button fullWidth size="lg">
                Fazer login
              </Button>
            </Link>
            <p className="text-sm text-muted mt-4">Redirecionando automaticamente...</p>
          </>
        )}

        {status === "password" && (
          <>
            <Lock size={64} className="text-primary mx-auto mb-4" />
            <h1 className="text-2xl font-bold mb-2">E-mail confirmado!</h1>
            <p className="text-muted mb-6">{message}</p>
            <Link href={`/definir-senha?token=${setupToken}`}>
              <Button fullWidth size="lg">
                Definir minha senha
              </Button>
            </Link>
          </>
        )}

        {status === "error" && (
          <>
            <XCircle size={64} className="text-danger mx-auto mb-4" />
            <h1 className="text-2xl font-bold mb-2">Falha na verificação</h1>
            <p className="text-muted mb-6">{message}</p>
            <Link href="/continuar-cadastro">
              <Button fullWidth>Reenviar confirmação</Button>
            </Link>
          </>
        )}
      </div>

    </>
  );
}

export default function VerificarEmailTokenPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
