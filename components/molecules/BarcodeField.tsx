"use client";

import { useState } from "react";
import { Button } from "@/components/atoms/Button";
import { BarcodeScannerModal } from "@/components/molecules/BarcodeScannerModal";
import { ScanLine } from "lucide-react";

type BarcodeFieldProps = {
  id?: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  helperText?: string;
};

export function BarcodeField({
  id = "barcode",
  label = "Código de Barras (EAN)",
  value,
  onChange,
  placeholder = "7891000100103",
  required,
  helperText = "Leitor USB, digitação ou câmera do celular",
}: BarcodeFieldProps) {
  const [scannerOpen, setScannerOpen] = useState(false);

  return (
    <>
      <div>
        <label htmlFor={id} className="text-sm font-medium text-foreground/80 mb-1.5 block">
          {label}
          {required && " *"}
        </label>
        <div className="flex gap-2">
          <input
            id={id}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            required={required}
            autoComplete="off"
            className="flex-1 rounded-xl border border-border bg-card px-4 py-3 font-mono text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          <Button
            type="button"
            variant="secondary"
            onClick={() => setScannerOpen(true)}
            title="Ler com câmera"
            className="shrink-0 px-3"
          >
            <ScanLine size={18} />
          </Button>
        </div>
        {helperText && (
          <p className="text-xs text-muted mt-1 flex items-center gap-1">
            <ScanLine size={12} />
            {helperText}
          </p>
        )}
      </div>

      <BarcodeScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetected={onChange}
      />
    </>
  );
}
