"use client";

import { useEffect, useState } from "react";
import { menu, type Categoria } from "@/data/menu";
import { crearCartaDemo } from "./demo";
import { crearCartaNube } from "./nube";
import type { AlmacenCarta, CartaGuardada, Zona } from "./tipo";

export { mensajePin } from "./tipo";
export type { AlmacenCarta, CartaGuardada, Zona };

let almacen: AlmacenCarta | null = null;

/** Siempre la misma lista vacía (para no redibujar sin motivo). */
const SIN_ZONAS: Zona[] = [];

export function obtenerCarta(): AlmacenCarta {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const clave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  almacen ??= url && clave ? crearCartaNube(url, clave) : crearCartaDemo();
  return almacen;
}

/** Copia de la última carta descargada: si se va el internet, la mesera sigue con precios al día. */
const CLAVE_COPIA = "comandas-chomys:carta-copia";

function leerCopia(): CartaGuardada | null {
  try {
    const v = localStorage.getItem(CLAVE_COPIA);
    return v ? (JSON.parse(v) as CartaGuardada) : null;
  } catch {
    return null;
  }
}

function guardarCopia(c: CartaGuardada) {
  try {
    localStorage.setItem(CLAVE_COPIA, JSON.stringify(c));
  } catch {
    // Sin almacenamiento: no pasa nada.
  }
}

/**
 * La carta siempre al día. Orden de prioridad:
 * 1) la de Supabase (y se actualiza sola cuando alguien la guarda),
 * 2) la última copia guardada en este celular,
 * 3) la carta inicial de `src/data/menu.ts`.
 */
export function useCarta() {
  const [carta, setCarta] = useState<CartaGuardada>({ categorias: menu, actualizado_en: "" });
  const [origen, setOrigen] = useState<"inicial" | "copia" | "servidor">("inicial");

  useEffect(() => {
    const almacen = obtenerCarta();
    let activo = true;

    const aplicar = (c: CartaGuardada, desde: "copia" | "servidor") => {
      if (!activo) return;
      setCarta((actual) => (c.actualizado_en >= actual.actualizado_en || desde === "servidor" ? c : actual));
      setOrigen(desde);
      if (desde === "servidor") guardarCopia(c);
    };

    async function descargar() {
      try {
        const c = await almacen.cargar();
        if (c) aplicar(c, "servidor");
      } catch {
        // Sin conexión: se queda con la copia o la carta inicial.
      }
    }

    Promise.resolve().then(() => {
      const copia = leerCopia();
      if (copia) aplicar(copia, "copia");
      descargar();
    });

    const dejar = almacen.suscribir((c) => aplicar(c, "servidor"));
    const alVolver = () => {
      if (document.visibilityState === "visible") descargar();
    };
    document.addEventListener("visibilitychange", alVolver);
    window.addEventListener("online", descargar);
    return () => {
      activo = false;
      dejar();
      document.removeEventListener("visibilitychange", alVolver);
      window.removeEventListener("online", descargar);
    };
  }, []);

  return {
    categorias: carta.categorias as Categoria[],
    zonas: carta.zonas ?? SIN_ZONAS,
    /** Hasta cuándo están en pausa las notificaciones (null = activas). */
    pausaHasta: carta.avisos_pausados_hasta ?? null,
    actualizado_en: carta.actualizado_en,
    origen,
  };
}
