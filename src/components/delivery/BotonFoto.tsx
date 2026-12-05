"use client";

import { useRef, useState } from "react";
import { obtenerAlmacen } from "@/lib/almacen";
import { comprimirFoto } from "@/lib/delivery";
import { Icono } from "../Icono";

type Props = {
  /** true: abre la cámara directo (repartidor). false: deja elegir de la galería (captura de WhatsApp). */
  camara?: boolean;
  texto: string;
  alSubir: (url: string) => void | Promise<void>;
  alError: (mensaje: string) => void;
  className?: string;
};

/** Botón que toma (o elige) una foto, la achica y la guarda en el servidor. */
export function BotonFoto({ camara = true, texto, alSubir, alError, className = "" }: Props) {
  const entrada = useRef<HTMLInputElement>(null);
  const [subiendo, setSubiendo] = useState(false);

  return (
    <>
      <input
        ref={entrada}
        type="file"
        accept="image/*"
        {...(camara ? { capture: "environment" as const } : {})}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={async (e) => {
          const archivo = e.target.files?.[0];
          e.target.value = "";
          if (!archivo) return;
          setSubiendo(true);
          try {
            const foto = await comprimirFoto(archivo);
            const url = await obtenerAlmacen().subirFoto(foto);
            await alSubir(url);
          } catch {
            alError("No se pudo guardar la foto. Revisa la conexión e inténtalo otra vez.");
          } finally {
            setSubiendo(false);
          }
        }}
      />
      <button
        type="button"
        disabled={subiendo}
        onClick={() => entrada.current?.click()}
        className={`boton min-h-12 gap-2 ${className}`}
      >
        <Icono nombre="camara" /> {subiendo ? "Guardando foto…" : texto}
      </button>
    </>
  );
}

/** Miniatura de la foto del Yape: al tocarla se abre en grande. */
export function MiniaturaFoto({ url, className = "" }: { url: string; className?: string }) {
  return (
    <a href={url} target="_blank" rel="noreferrer" className={`block overflow-hidden rounded-xl border-2 border-linea ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="Foto del pago por Yape" className="h-full w-full object-cover" />
    </a>
  );
}
