"use client";

import { useState } from "react";
import { Input } from "@/components/atoms/Input";
import { Button } from "@/components/atoms/Button";
import { Lock } from "lucide-react";

export function SetPasswordForm({
  onSubmit,
  loading,
  submitLabel = "Definir senha",
}: {
  onSubmit: (password: string, confirmation: string) => void;
  loading?: boolean;
  submitLabel?: string;
}) {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    if (password.length < 6) {
      newErrors.password = "Mínimo de 6 caracteres";
    }
    if (password !== confirmation) {
      newErrors.password_confirmation = "As senhas não conferem";
    }

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    onSubmit(password, confirmation);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        id="password"
        label="Nova senha"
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
        placeholder="Repita a senha"
        value={confirmation}
        onChange={(e) => setConfirmation(e.target.value)}
        error={errors.password_confirmation}
        required
      />
      <Button type="submit" loading={loading} fullWidth size="lg">
        <Lock size={18} />
        {submitLabel}
      </Button>
    </form>
  );
}
