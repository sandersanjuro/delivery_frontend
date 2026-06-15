"use client";

import { CustomerLayout } from "@/components/templates/CustomerLayout";

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return <CustomerLayout>{children}</CustomerLayout>;
}
