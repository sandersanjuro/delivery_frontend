"use client";

import { Search } from "lucide-react";
import { Input } from "@/components/atoms/Input";

export function SearchBar({
  value,
  onChange,
  placeholder = "Buscar bebidas...",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="relative">
      <Search
        size={18}
        className="absolute left-4 top-1/2 -translate-y-1/2 text-muted"
      />
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="pl-11"
      />
    </div>
  );
}
