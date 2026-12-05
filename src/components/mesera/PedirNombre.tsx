"use client";

import { useState } from "react";
import { Modal } from "../Modal";

type Props = {
  actual: string;
  alGuardar: (nombre: string) => void;
  alOmitir: () => void;
  titulo?: string;
  texto?: string;
  /** Texto del botón para seguir sin nombre (null = no se puede omitir). */
  textoOmitir?: string | null;
};

export function PedirNombre({
  actual,
  alGuardar,
  alOmitir,
  titulo = "¿Quién atiende?",
  texto = "Escribe tu nombre. Así, cuando cocina marque tu pedido como listo, solo te sonará a ti.",
  textoOmitir = "Ahora no (me sonarán todos los pedidos)",
}: Props) {
  const [nombre, setNombre] = useState(actual);
  const limpio = nombre.trim().slice(0, 40);

  return (
    <Modal titulo={titulo} alCerrar={alOmitir}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (limpio) alGuardar(limpio);
        }}
      >
        <label htmlFor="nombre-mesera" className="block text-tierra-suave">
          {texto}
        </label>
        <input
          id="nombre-mesera"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          autoComplete="given-name"
          autoCapitalize="words"
          maxLength={40}
          placeholder="Ej.: Rosa"
          className="mt-3 h-14 w-full rounded-2xl border-2 border-linea bg-white px-4 text-lg outline-none focus:border-madera"
        />
        <button type="submit" disabled={!limpio} className="boton mt-4 w-full bg-madera text-lg text-maiz">
          Guardar
        </button>
        {textoOmitir && (
          <button type="button" onClick={alOmitir} className="mt-2 min-h-11 w-full text-sm text-tierra-suave underline">
            {textoOmitir}
          </button>
        )}
      </form>
    </Modal>
  );
}
