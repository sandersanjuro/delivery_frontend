"use client";

import { Header } from "@/components/organisms/Header";
import { StoreOfflineBanner } from "@/components/organisms/StoreOfflineBanner";
import { StoreStatusProvider } from "@/contexts/StoreStatusContext";

export function CustomerLayout({ children }: { children: React.ReactNode }) {
  return (
    <StoreStatusProvider>
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-4">
          <StoreOfflineBanner />
          {children}
        </main>
      </div>
    </StoreStatusProvider>
  );
}
