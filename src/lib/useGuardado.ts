"use client";

import { useCallback, useSyncExternalStore } from "react";

/** Un texto que se recuerda en este dispositivo (por ejemplo, el nombre de la mesera). */
export function useGuardado(clave: string): [string | null, (valor: string) => void] {
  const leer = useCallback(() => {
    try {
      return localStorage.getItem(clave) ?? "";
    } catch {
      return "";
    }
  }, [clave]);

  const suscribir = useCallback((aviso: () => void) => {
    window.addEventListener("storage", aviso);
    window.addEventListener("guardado-local", aviso);
    return () => {
      window.removeEventListener("storage", aviso);
      window.removeEventListener("guardado-local", aviso);
    };
  }, []);

  // En el servidor no hay localStorage: devuelve null ("todavía no se sabe").
  const valor = useSyncExternalStore(suscribir, leer, () => null);

  const guardar = useCallback(
    (nuevo: string) => {
      try {
        localStorage.setItem(clave, nuevo);
      } catch {
        // Sin almacenamiento disponible: se pierde al recargar, no pasa nada.
      }
      window.dispatchEvent(new Event("guardado-local"));
    },
    [clave]
  );

  return [valor, guardar];
}
