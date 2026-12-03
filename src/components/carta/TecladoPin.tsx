"use client";

import { useEffect, useState } from "react";
import { Icono } from "../Icono";

type Props = {
  titulo: string;
  texto: string;
  /** Devuelve un mensaje de error, o null si salió bien. */
  alEnviar: (pin: string) => Promise<string | null>;
};

const MAX = 6;
const MIN = 4;

/** Teclado numérico grande para escribir el PIN (también funciona con el teclado de la PC). */
export function TecladoPin({ titulo, texto, alEnviar }: Props) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(valor = pin) {
    if (valor.length < MIN || enviando) return;
    setEnviando(true);
    const e = await alEnviar(valor);
    setEnviando(false);
    setError(e);
    if (e) setPin("");
  }

  function tocar(d: string) {
    setError(null);
    setPin((p) => (p.length < MAX ? p + d : p));
  }

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (/^[0-9]$/.test(e.key)) {
        setError(null);
        setPin((p) => (p.length < MAX ? p + e.key : p));
      }
      else if (e.key === "Backspace") setPin((p) => p.slice(0, -1));
      else if (e.key === "Enter") document.getElementById("pin-ok")?.click();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, []);

  const teclas = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

  return (
    <div className="mx-auto flex max-w-xs flex-col items-center px-4 pt-8 pb-10 text-center">
      <span className="grid size-16 place-items-center rounded-2xl bg-madera text-maiz shadow-md">
        <Icono nombre="candado" className="size-8" />
      </span>
      <h2 className="letrero mt-4 text-3xl text-madera-oscura">{titulo}</h2>
      <p className="mt-1 text-sm text-tierra-suave">{texto}</p>

      <div className="mt-6 flex h-6 items-center gap-3" aria-label={`${pin.length} números escritos`} role="status">
        {Array.from({ length: Math.max(MIN, pin.length) }, (_, i) => (
          <span
            key={i}
            className={`size-4 rounded-full border-2 border-madera transition ${i < pin.length ? "scale-110 bg-madera" : ""}`}
          />
        ))}
      </div>
      <p className="mt-3 min-h-6 text-sm font-semibold text-brasa" aria-live="assertive">
        {error}
      </p>

      <div className="mt-2 grid w-full grid-cols-3 gap-3">
        {teclas.map((d) => (
          <button key={d} type="button" onClick={() => tocar(d)} className="boton h-16 bg-papel text-2xl text-tierra">
            {d}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setPin((p) => p.slice(0, -1))}
          className="boton h-16 bg-maiz text-tierra-suave"
          aria-label="Borrar un número"
        >
          <Icono nombre="flecha" />
        </button>
        <button type="button" onClick={() => tocar("0")} className="boton h-16 bg-papel text-2xl text-tierra">
          0
        </button>
        <button
          id="pin-ok"
          type="button"
          onClick={() => enviar()}
          disabled={pin.length < MIN || enviando}
          className="boton h-16 bg-hoja text-white"
          aria-label="Aceptar"
        >
          {enviando ? "…" : <Icono nombre="check" className="size-7" />}
        </button>
      </div>
    </div>
  );
}
