"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { deliveryDriverApi } from "@/lib/api";
import { Button } from "@/components/atoms/Button";
import { Spinner } from "@/components/atoms/Spinner";
import { Badge } from "@/components/atoms/Badge";
import type { DeliveryDriver } from "@/types";
import { Plus, Truck } from "lucide-react";
import toast from "react-hot-toast";

export default function AdminEntregadoresPage() {
  const [drivers, setDrivers] = useState<DeliveryDriver[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () => {
    deliveryDriverApi
      .list()
      .then(setDrivers)
      .catch(() => toast.error("Erro ao carregar entregadores"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { message } = await deliveryDriverApi.create({ name, email });
      toast.success(message);
      setName("");
      setEmail("");
      setShowForm(false);
      load();
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Erro ao cadastrar entregador";
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Entregadores</h1>
          <p className="text-muted text-sm">{drivers.length} cadastrados</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)} className="w-full sm:w-auto">
          <Plus size={18} />
          Novo Entregador
        </Button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-border bg-card p-5 mb-6 space-y-4 max-w-lg"
        >
          <h2 className="font-semibold flex items-center gap-2">
            <Truck size={18} className="text-primary" />
            Cadastrar entregador
          </h2>
          <p className="text-sm text-muted">
            O entregador receberá um e-mail para confirmar e definir a senha.
          </p>
          <input
            className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm"
            placeholder="Nome completo"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <input
            className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm"
            placeholder="E-mail"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <div className="flex gap-2">
            <Button type="submit" loading={saving}>
              Enviar convite
            </Button>
            <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>
              Cancelar
            </Button>
          </div>
        </form>
      )}

      <div className="rounded-2xl border border-border overflow-hidden">
        <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[480px]">
          <thead>
            <tr className="border-b border-border bg-card">
              <th className="text-left p-4 font-medium text-muted">Nome</th>
              <th className="text-left p-4 font-medium text-muted">E-mail</th>
              <th className="text-center p-4 font-medium text-muted">Status</th>
            </tr>
          </thead>
          <tbody>
            {drivers.map((driver) => (
              <tr key={driver.id} className="border-b border-border/50">
                <td className="p-4 font-medium">{driver.name}</td>
                <td className="p-4 text-muted">{driver.email}</td>
                <td className="p-4 text-center">
                  <Badge variant={driver.is_active ? "success" : "warning"}>
                    {driver.is_active ? "Ativo" : "Aguardando senha"}
                  </Badge>
                </td>
              </tr>
            ))}
            {drivers.length === 0 && (
              <tr>
                <td colSpan={3} className="p-8 text-center text-muted">
                  Nenhum entregador cadastrado
                </td>
              </tr>
            )}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}
