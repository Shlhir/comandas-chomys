"use client";

import { hora } from "@/lib/formato";
import { useAhora } from "@/lib/usePedidos";
import { Icono } from "./Icono";

/** ¿Siguen en pausa las notificaciones a esta hora? */
export function enPausa(hasta: string | null | undefined, ahora: number): hasta is string {
  return !!hasta && new Date(hasta).getTime() > ahora;
}

/** Franja que recuerda que las notificaciones están en pausa (modo pruebas). */
export function FranjaPausa({ hasta }: { hasta: string | null | undefined }) {
  const ahora = useAhora(20_000);
  if (!enPausa(hasta, ahora)) return null;
  return (
    <p role="status" className="flex items-center justify-center gap-2 bg-brasa px-3 py-1.5 text-center text-sm font-semibold text-white">
      <Icono nombre="silencio" className="size-4 shrink-0" />
      Avisos en pausa hasta las {hora(hasta)}: nadie recibe notificaciones.
    </p>
  );
}
