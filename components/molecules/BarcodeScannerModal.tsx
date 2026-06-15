"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/atoms/Button";
import { Camera, X } from "lucide-react";

type BarcodeScannerModalProps = {
  open: boolean;
  onClose: () => void;
  onDetected: (barcode: string) => void;
  title?: string;
};

export function BarcodeScannerModal({
  open,
  onClose,
  onDetected,
  title = "Ler código de barras",
}: BarcodeScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [supported, setSupported] = useState(true);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;

    setError(null);
    setSupported(typeof window !== "undefined" && "BarcodeDetector" in window);

    if (typeof window === "undefined" || !("BarcodeDetector" in window)) {
      return;
    }

    let cancelled = false;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const detector = new (window as any).BarcodeDetector({
      formats: ["ean_13", "ean_8", "code_128", "code_39", "upc_a", "upc_e"],
    });

    const stop = () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    };

    const scan = async () => {
      if (cancelled || !videoRef.current) return;

      try {
        const codes = await detector.detect(videoRef.current);
        if (codes.length > 0) {
          const value = codes[0].rawValue as string;
          if (value) {
            onDetected(value);
            onClose();
            stop();
            return;
          }
        }
      } catch {
        // ignore frame errors
      }

      rafRef.current = requestAnimationFrame(scan);
    };

    navigator.mediaDevices
      .getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().then(() => {
            rafRef.current = requestAnimationFrame(scan);
          });
        }
      })
      .catch(() => {
        setError("Não foi possível acessar a câmera. Verifique as permissões.");
      });

    return () => {
      cancelled = true;
      stop();
    };
  }, [open, onClose, onDetected]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />
      <div
        role="dialog"
        aria-labelledby={titleId}
        className="relative w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-border bg-card overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 id={titleId} className="font-semibold">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 hover:bg-background"
            aria-label="Fechar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-4 space-y-3">
          {!supported ? (
            <div className="rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-muted">
              <p className="font-medium text-foreground mb-1">Câmera indisponível neste navegador</p>
              <p>
                Use o leitor USB no computador ou digite o código manualmente. No celular,
                prefira o Chrome para Android.
              </p>
            </div>
          ) : (
            <>
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-black">
                <video ref={videoRef} className="h-full w-full object-cover" playsInline muted />
                <div className="pointer-events-none absolute inset-8 rounded-xl border-2 border-primary/80" />
              </div>
              <p className="text-xs text-muted text-center flex items-center justify-center gap-1">
                <Camera size={14} />
                Aponte para o código de barras do produto
              </p>
              {error && <p className="text-sm text-danger text-center">{error}</p>}
            </>
          )}

          <Button type="button" variant="ghost" fullWidth onClick={onClose}>
            Cancelar
          </Button>
        </div>
      </div>
    </div>
  );
}
