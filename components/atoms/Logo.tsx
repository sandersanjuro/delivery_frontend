import { Beer } from "lucide-react";

export function Logo({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const sizes = {
    sm: { icon: 20, text: "text-lg" },
    md: { icon: 28, text: "text-2xl" },
    lg: { icon: 36, text: "text-3xl" },
  };

  return (
    <div className="flex items-center gap-2">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary shadow-lg shadow-primary/30">
        <Beer size={sizes[size].icon} className="text-black" />
      </div>
      <span className={`font-bold ${sizes[size].text}`}>
        Bebida<span className="text-primary">Já</span>
      </span>
    </div>
  );
}
