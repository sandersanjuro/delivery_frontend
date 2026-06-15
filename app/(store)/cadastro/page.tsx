"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Input } from "@/components/atoms/Input";
import { Button } from "@/components/atoms/Button";
import { customerApi } from "@/lib/api";
import { useCustomerStore } from "@/stores/customerStore";
import toast from "react-hot-toast";
import { UserPlus } from "lucide-react";

export default function CadastroPage() {
  const router = useRouter();
  const setCustomer = useCustomerStore((s) => s.setCustomer);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [emailConfirmation, setEmailConfirmation] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!name.trim()) newErrors.name = "Nome é obrigatório";
    if (!phone.trim()) newErrors.phone = "Telefone é obrigatório";
    if (!email.trim()) newErrors.email = "E-mail é obrigatório";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = "E-mail inválido";
    }
    if (!emailConfirmation.trim()) {
      newErrors.email_confirmation = "Confirme seu e-mail";
    } else if (email !== emailConfirmation) {
      newErrors.email_confirmation = "Os e-mails não conferem";
    }
    if (!password) {
      newErrors.password = "Senha é obrigatória";
    } else if (password.length < 6) {
      newErrors.password = "Senha deve ter no mínimo 6 caracteres";
    }
    if (!passwordConfirmation) {
      newErrors.password_confirmation = "Confirme sua senha";
    } else if (password !== passwordConfirmation) {
      newErrors.password_confirmation = "As senhas não conferem";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const { data: customer, message } = await customerApi.register({
        name: name.trim(),
        phone: phone.replace(/\D/g, ""),
        email: email.trim().toLowerCase(),
        email_confirmation: emailConfirmation.trim().toLowerCase(),
        password,
        password_confirmation: passwordConfirmation,
      });
      setCustomer(customer);
      toast.success(message);
      router.push("/cadastro/verificar-email");
    } catch (err: unknown) {
      const response = (err as { response?: { data?: { message?: string; errors?: Record<string, string[]> } } })?.response?.data;
      const fieldErrors = response?.errors;
      if (fieldErrors) {
        const mapped: Record<string, string> = {};
        Object.entries(fieldErrors).forEach(([key, msgs]) => {
          mapped[key] = msgs[0];
        });
        setErrors(mapped);
      }
      toast.error(response?.message || "Erro ao cadastrar");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="mx-auto max-w-md py-8">
        <div className="text-center mb-8">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 mb-4">
            <UserPlus size={32} className="text-primary" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Criar Conta</h1>
          <p className="text-muted text-sm">
            Cadastre-se para fazer pedidos. Enviaremos um e-mail para confirmar sua conta.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            id="name"
            label="Nome completo"
            placeholder="Seu nome completo"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={errors.name}
            required
          />
          <Input
            id="phone"
            label="Telefone (WhatsApp)"
            placeholder="(11) 99999-9999"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            error={errors.phone}
            required
          />
          <Input
            id="email"
            label="E-mail"
            placeholder="seu@email.com"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
            required
          />
          <Input
            id="email_confirmation"
            label="Confirmar e-mail"
            placeholder="seu@email.com"
            type="email"
            value={emailConfirmation}
            onChange={(e) => setEmailConfirmation(e.target.value)}
            error={errors.email_confirmation}
            required
          />
          <Input
            id="password"
            label="Senha"
            type="password"
            placeholder="Mínimo 6 caracteres"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            required
          />
          <Input
            id="password_confirmation"
            label="Confirmar senha"
            type="password"
            value={passwordConfirmation}
            onChange={(e) => setPasswordConfirmation(e.target.value)}
            error={errors.password_confirmation}
            required
          />
          <Button type="submit" loading={loading} fullWidth size="lg">
            Cadastrar
          </Button>
        </form>

        <p className="text-center text-sm text-muted mt-6">
          Já tem conta?{" "}
          <Link href="/login" className="text-primary font-medium hover:underline">
            Entrar
          </Link>
        </p>
      </div>

    </>
  );
}
