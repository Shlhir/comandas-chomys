"use client";

import { useCallback, useEffect, useState } from "react";
import { desbloquearSonido } from "@/lib/sonido";
import { Icono } from "./Icono";

/**
 * Los navegadores no dejan sonar una página hasta que alguien la toca.
 * `activar` se llama desde un toque: habilita el sonido y, de paso, mantiene
 * la pantalla encendida (útil para la tablet de cocina).
 */
export function useSonidoYPantalla() {
  const [activo, setActivo] = useState(false);

  useEffect(() => {
    if (!activo) return;
    let bloqueo: WakeLockSentinel | null = null;
    const pedir = async () => {
      try {
        bloqueo = (await navigator.wakeLock?.request("screen")) ?? null;
      } catch {
        // Si el navegador no lo permite, la pantalla se apagará como siempre.
      }
    };
    pedir();
    const alVolver = () => {
      if (document.visibilityState === "visible") pedir();
    };
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      document.removeEventListener("visibilitychange", alVolver);
      bloqueo?.release().catch(() => {});
    };
  }, [activo]);

  const activar = useCallback(async () => {
    // Aunque el navegador no permita sonido, se continúa (la pantalla igual funciona).
    const ok = await desbloquearSonido();
    setActivo(true);
    return ok;
  }, []);

  return { activo, activar };
}

export function IconoSonidoActivo({ oscuro = false }: { oscuro?: boolean }) {
  return (
    <span
      className={`grid size-10 place-items-center rounded-full ${oscuro ? "bg-white/10 text-pollito" : "bg-papel/70 text-hoja"}`}
      title="Sonido activado"
    >
      <Icono nombre="campana" />
      <span className="sr-only">Sonido activado</span>
    </span>
  );
}

export function BotonSonido() {
  const { activo, activar } = useSonidoYPantalla();
  if (activo) return <IconoSonidoActivo />;
  return (
    <button type="button" onClick={activar} className="boton min-h-10 animate-pulse bg-brasa px-3 text-sm text-white">
      <Icono nombre="silencio" className="size-4" />
      <span className="min-[400px]:hidden">Sonido</span>
      <span className="hidden min-[400px]:inline">Activar sonido</span>
    </button>
  );
}
