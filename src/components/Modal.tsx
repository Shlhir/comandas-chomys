"use client";

import { useEffect, useRef } from "react";
import { Icono } from "./Icono";

type Props = {
  titulo: string;
  alCerrar: () => void;
  children: React.ReactNode;
  pie?: React.ReactNode;
  ancho?: "sm" | "lg";
};

/** Ventana encima de la pantalla. En celular sale desde abajo. */
export function Modal({ titulo, alCerrar, children, pie, ancho = "sm" }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const cerrarRef = useRef(alCerrar);
  useEffect(() => {
    cerrarRef.current = alCerrar;
  });

  useEffect(() => {
    const anterior = document.activeElement as HTMLElement | null;
    // Enfoca la ventana, salvo que un campo de adentro ya tenga el foco.
    if (!ref.current?.contains(document.activeElement)) ref.current?.focus();
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && cerrarRef.current();
    document.addEventListener("keydown", tecla);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", tecla);
      document.body.style.overflow = "";
      anterior?.focus();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-noche/60 sm:items-center sm:p-4" onClick={alCerrar}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={`animate-subir flex max-h-[92vh] max-h-[92dvh] w-full flex-col rounded-t-3xl bg-papel text-tierra shadow-2xl outline-none sm:rounded-3xl ${
          ancho === "lg" ? "sm:max-w-2xl" : "sm:max-w-md"
        }`}
      >
        <div className="flex shrink-0 items-center gap-3 border-b border-linea px-5 py-4">
          <h2 className="letrero text-2xl text-madera-oscura">{titulo}</h2>
          <button
            type="button"
            onClick={alCerrar}
            className="ml-auto grid size-11 place-items-center rounded-full bg-maiz text-tierra-suave hover:bg-linea"
            aria-label="Cerrar"
          >
            <Icono nombre="cerrar" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-5 py-4 [touch-action:pan-y]">{children}</div>
        {pie && <div className="shrink-0 border-t border-linea px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{pie}</div>}
      </div>
    </div>
  );
}
