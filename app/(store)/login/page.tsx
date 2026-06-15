"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Logo } from "@/components/atoms/Logo";
import { Input } from "@/components/atoms/Input";
import { Button } from "@/components/atoms/Button";
import { customerApi } from "@/lib/api";
import {
  getActiveSession,
  getRedirectPathForRole,
  unifiedLogin,
} from "@/lib/authSession";
import { unlockNotificationSound } from "@/lib/notificationSound";
import toast from "react-hot-toast";
import { LogIn } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [needsPasswordSetup, setNeedsPasswordSetup] = useState(false);
  const [sendingLink, setSendingLink] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const finish = () => {
      if (cancelled) return;
      const session = getActiveSession();
      if (session) {
        router.replace(getRedirectPathForRole(session.role));
        return;
      }
      setCheckingSession(false);
    };

    const timeout = window.setTimeout(finish, 150);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error("Preencha e-mail e senha");
      return;
    }

    setLoading(true);
    setNeedsPasswordSetup(false);

    try {
      const result = await unifiedLogin(email, password);

      if (!result.ok) {
        if (result.code === "password_not_set") {
          setNeedsPasswordSetup(true);
        }
        toast.error(result.message);
        return;
      }

      if (result.role === "admin") {
        await unlockNotificationSound();
        toast.success("Bem-vindo ao painel administrativo!");
      } else if (result.role === "delivery_driver") {
        toast.success(`Bem-vindo, ${result.user.name.split(" ")[0]}!`);
      } else {
        toast.success(`Bem-vindo, ${result.user.name.split(" ")[0]}!`);
      }

      router.push(getRedirectPathForRole(result.role));
    } finally {
      setLoading(false);
    }
  };

  const handleSendPasswordLink = async () => {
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

  if (checkingSession) {
    return null;
  }

  return (
    <>
      <div className="mx-auto max-w-md py-8">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <Logo size="sm" />
          </div>
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 mb-4">
            <LogIn size={28} className="text-primary" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Entrar</h1>
          <p className="text-muted text-sm">
            Uma conta para todos os perfis — cliente, entregador ou administrador
          </p>
        </div>

        {needsPasswordSetup && (
          <div className="rounded-2xl border border-warning/30 bg-warning/10 p-4 mb-6 text-sm">
            <p className="text-warning mb-3">
              Sua conta existe, mas você ainda não definiu uma senha.
            </p>
            <Button
              variant="secondary"
              size="sm"
              fullWidth
              loading={sendingLink}
              onClick={handleSendPasswordLink}
            >
              Enviar link para definir senha
            </Button>
          </div>
        )}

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
          <Input
            id="password"
            label="Senha"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <Button type="submit" loading={loading} fullWidth size="lg">
            Entrar
          </Button>
        </form>

        <p className="text-center text-sm text-muted mt-6">
          Ainda não tem conta de cliente?{" "}
          <Link href="/cadastro" className="text-primary font-medium hover:underline">
            Criar conta
          </Link>
        </p>

        <p className="text-center text-sm text-muted mt-3">
          <Link
            href={
              email.trim()
                ? `/continuar-cadastro?email=${encodeURIComponent(email.trim().toLowerCase())}`
                : "/continuar-cadastro"
            }
            className="text-primary font-medium hover:underline"
          >
            Não consigo entrar / continuar cadastro
          </Link>
        </p>
      </div>

    </>
  );
}
