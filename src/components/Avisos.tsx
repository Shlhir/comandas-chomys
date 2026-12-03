"use client";

import { useCallback, useState } from "react";
import { Icono } from "./Icono";

export type Aviso = { id: number; texto: string; tipo: "ok" | "error" | "listo" | "nuevo" };

/** Mensajitos que aparecen arriba unos segundos ("Enviado a cocina ✓"). */
export function useAvisos() {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const avisar = useCallback((texto: string, tipo: Aviso["tipo"] = "ok", ms = 3500) => {
    const id = Date.now() + Math.random();
    setAvisos((a) => [...a.slice(-2), { id, texto, tipo }]);
    setTimeout(() => setAvisos((a) => a.filter((x) => x.id !== id)), ms);
  }, []);
  return { avisos, avisar };
}

export function Avisos({ avisos }: { avisos: Aviso[] }) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2 px-3"
    >
      {avisos.map((a) => (
        <p
          key={a.id}
          className={`animate-entrar flex max-w-md items-center gap-2 rounded-2xl px-4 py-3 text-base font-semibold shadow-lg ${
            a.tipo === "error"
              ? "bg-brasa text-white"
              : a.tipo === "listo"
                ? "bg-hoja text-white"
                : a.tipo === "nuevo"
                  ? "bg-pollito text-tierra ring-2 ring-tierra/20"
                  : "bg-tierra text-maiz"
          }`}
        >
          <Icono nombre={a.tipo === "error" ? "cerrar" : a.tipo === "ok" ? "check" : "campana"} />
          {a.texto}
        </p>
      ))}
    </div>
  );
}
