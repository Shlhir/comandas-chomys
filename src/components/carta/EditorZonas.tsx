"use client";

import { useState } from "react";
import type { Zona } from "@/lib/carta";
import { nuevoId } from "@/lib/id";
import { Icono } from "../Icono";

type Props = { base: Zona[]; guardando: boolean; alGuardar: (zonas: Zona[]) => void };

type Fila = { id: string; nombre: string; precio: string };

const aFilas = (zonas: Zona[]): Fila[] => zonas.map((z) => ({ id: z.id, nombre: z.nombre, precio: String(z.precio) }));

function leerPrecio(texto: string): number | null {
  const t = texto.trim().replace(",", ".");
  return /^\d{1,3}(\.\d{1,2})?$/.test(t) ? Number(t) : null;
}

/** Zonas de delivery con su costo de envío. */
export function EditorZonas({ base, guardando, alGuardar }: Props) {
  const [filas, setFilas] = useState<Fila[]>(() => aFilas(base));
  const [baseUsada, setBaseUsada] = useState(base);
  const [error, setError] = useState<string | null>(null);

  // Si se guardaron zonas desde otro celular y aquí no hay cambios, se cargan solas.
  if (base !== baseUsada) {
    const sinCambios = JSON.stringify(filas) === JSON.stringify(aFilas(baseUsada));
    setBaseUsada(base);
    if (sinCambios) setFilas(aFilas(base));
  }

  const hayCambios = JSON.stringify(filas) !== JSON.stringify(aFilas(base));

  function cambiar(i: number, cambio: Partial<Fila>) {
    setError(null);
    setFilas((f) => f.map((x, j) => (j === i ? { ...x, ...cambio } : x)));
  }

  function guardar() {
    const zonas: Zona[] = [];
    for (const f of filas) {
      const precio = leerPrecio(f.precio);
      if (!f.nombre.trim()) return setError("Hay una zona sin nombre.");
      if (precio === null) return setError(`Revisa el precio de «${f.nombre.trim()}».`);
      zonas.push({ id: f.id, nombre: f.nombre.trim().slice(0, 40), precio });
    }
    alGuardar(zonas);
  }

  return (
    <main className="mx-auto max-w-3xl px-3 pt-4 pb-36 sm:px-5">
      <p className="rounded-2xl bg-papel px-4 py-3 text-sm text-tierra-suave shadow-sm">
        Al anotar un delivery se elige la zona y su costo de envío se suma solo a la cuenta. Si una dirección no entra en
        ninguna zona, se puede escribir «Otro monto».
      </p>

      <ul className="mt-4 space-y-2">
        {filas.map((f, i) => (
          <li key={f.id} className="flex items-center gap-2 rounded-2xl bg-papel p-2 shadow-sm">
            <input
              value={f.nombre}
              onChange={(e) => cambiar(i, { nombre: e.target.value })}
              placeholder="Nombre de la zona"
              aria-label="Nombre de la zona"
              maxLength={40}
              className="h-11 min-w-0 flex-1 rounded-xl border-2 border-linea bg-white px-3 outline-none focus:border-madera"
            />
            <label className="flex items-center gap-1">
              <span className="text-sm font-semibold text-tierra-suave">S/</span>
              <input
                value={f.precio}
                onChange={(e) => cambiar(i, { precio: e.target.value })}
                inputMode="decimal"
                aria-label={`Costo de envío a ${f.nombre || "esta zona"}`}
                className={`cifras h-11 w-20 rounded-xl border-2 bg-white px-2 text-right text-lg font-semibold outline-none ${
                  leerPrecio(f.precio) === null ? "border-brasa" : "border-linea focus:border-madera"
                }`}
              />
            </label>
            <button
              type="button"
              onClick={() => setFilas((x) => x.filter((_, j) => j !== i))}
              className="grid size-11 shrink-0 place-items-center rounded-xl text-brasa hover:bg-brasa-clara"
              aria-label={`Borrar zona ${f.nombre}`}
            >
              <Icono nombre="basura" />
            </button>
          </li>
        ))}
      </ul>
      {filas.length === 0 && (
        <p className="mt-3 rounded-2xl border-2 border-dashed border-linea py-6 text-center text-tierra-suave">
          Todavía no hay zonas. Agrega la primera.
        </p>
      )}
      <button
        type="button"
        onClick={() => setFilas((f) => [...f, { id: nuevoId().slice(0, 8), nombre: "", precio: "" }])}
        className="mt-3 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-madera/50 font-semibold text-madera hover:bg-papel"
      >
        <Icono nombre="mas" /> Agregar zona
      </button>

      {(hayCambios || error) && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t-4 border-madera bg-papel px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgb(0_0_0/0.12)]">
          <div className="mx-auto max-w-3xl">
            {error && (
              <p className="mb-2 text-sm text-brasa" aria-live="assertive">
                {error}
              </p>
            )}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setFilas(aFilas(base));
                  setError(null);
                }}
                className="boton flex-1 bg-maiz text-tierra sm:flex-none"
              >
                Descartar
              </button>
              <button
                type="button"
                onClick={guardar}
                disabled={guardando || !hayCambios}
                className="boton flex-[2] bg-hoja text-lg text-white sm:flex-none sm:px-8"
              >
                <Icono nombre="check" /> {guardando ? "Guardando…" : "Guardar zonas"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
