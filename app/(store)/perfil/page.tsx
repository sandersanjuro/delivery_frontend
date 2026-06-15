"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/atoms/Button";
import { Badge } from "@/components/atoms/Badge";
import { Spinner } from "@/components/atoms/Spinner";
import { useCustomerStore } from "@/stores/customerStore";
import { useRequireCustomer } from "@/hooks/useCustomerSession";
import { CustomerAddressesManager } from "@/components/organisms/CustomerAddressesManager";
import { formatPhone } from "@/lib/utils";
import { User, Mail, Phone, LogOut, Package } from "lucide-react";

export default function PerfilPage() {
  const router = useRouter();
  const { customer, hydrated } = useRequireCustomer();
  const clear = useCustomerStore((s) => s.clear);

  const handleLogout = () => {
    clear();
    router.push("/");
  };

  if (!hydrated || !customer) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md py-8">
        <div className="text-center mb-8">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 mb-4">
            <User size={32} className="text-primary" />
          </div>
          <h1 className="text-2xl font-bold mb-1">{customer.name}</h1>
          <Badge variant={customer.email_verified ? "success" : "warning"}>
            {customer.email_verified ? "Conta ativa" : "E-mail pendente"}
          </Badge>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-4 mb-6">
          <div className="flex items-center gap-3">
            <Phone size={18} className="text-muted shrink-0" />
            <div>
              <p className="text-xs text-muted">Telefone</p>
              <p className="font-medium">{formatPhone(customer.phone)}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Mail size={18} className="text-muted shrink-0" />
            <div>
              <p className="text-xs text-muted">E-mail</p>
              <p className="font-medium">{customer.email}</p>
            </div>
          </div>
        </div>

        <Link href="/meus-pedidos" className="block mb-6">
          <Button variant="secondary" fullWidth>
            <Package size={18} />
            Meus pedidos
          </Button>
        </Link>

        {customer.email_verified && (
          <CustomerAddressesManager customerId={customer.id} />
        )}

        {!customer.email_verified && (
          <Link href="/cadastro/verificar-email" className="block mb-4">
            <Button variant="secondary" fullWidth>
              Confirmar e-mail
            </Button>
          </Link>
        )}

        {customer.email_verified && !customer.has_password && (
          <Link href="/completar-senha" className="block mb-4">
            <Button variant="secondary" fullWidth>
              Definir senha
            </Button>
          </Link>
        )}

        <Button variant="ghost" onClick={handleLogout} fullWidth>
          <LogOut size={18} />
          Sair da conta
        </Button>
    </div>
  );
}
