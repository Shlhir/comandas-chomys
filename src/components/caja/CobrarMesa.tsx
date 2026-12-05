"use client";

import { useState } from "react";
import { ajustes } from "@/data/ajustes";
import { textoPago } from "@/lib/delivery";
import { formatoSoles, hora, totalPedidos } from "@/lib/formato";
import { MiniaturaFoto } from "../delivery/BotonFoto";
import type { Pedido } from "@/lib/tipos";
import { ChipEstado } from "../ChipEstado";
import { Modal } from "../Modal";
import { agruparLineas } from "./resumen";

type Props = {
  mesa: string;
  pedidos: Pedido[];
  alCerrar: () => void;
  alCobrar: (metodo: string) => Promise<void>;
  alAnular: (id: string) => Promise<void>;
};

export function CobrarMesa({ mesa, pedidos, alCerrar, alCobrar, alAnular }: Props) {
  const delivery = [...pedidos].reverse().find((p) => p.delivery)?.delivery ?? null;
  // En delivery ya se sabe cómo paga: se deja elegido.
  const [metodo, setMetodo] = useState<string | null>(
    delivery ? (delivery.pago === "efectivo" ? "Efectivo" : "Yape") : null
  );
  const [cobrando, setCobrando] = useState(false);
  const [porAnular, setPorAnular] = useState<string | null>(null);

  const { total, sinPrecio } = totalPedidos(pedidos);
  const lineas = agruparLineas(pedidos.flatMap((p) => p.lineas));
  const enCocina = pedidos.some((p) => p.estado === "pendiente" || p.estado === "preparando");

  return (
    <Modal
      titulo={`Cuenta · ${mesa}`}
      alCerrar={alCerrar}
      ancho="lg"
      pie={
        <>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-tierra-suave">¿Cómo paga?</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {ajustes.pagos.map((m) => (
                <label
                  key={m}
                  className={`flex min-h-12 cursor-pointer items-center justify-center rounded-xl border-2 font-semibold transition has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-tierra ${
                    metodo === m ? "border-madera bg-madera text-maiz" : "border-linea bg-white text-tierra"
                  }`}
                >
                  <input type="radio" name="metodo" value={m} checked={metodo === m} onChange={() => setMetodo(m)} className="sr-only" />
                  {m}
                </label>
              ))}
            </div>
          </fieldset>
          {enCocina && <p className="mt-3 text-sm text-brasa">Ojo: esta mesa todavía tiene pedidos en cocina.</p>}
          <button
            type="button"
            disabled={!metodo || cobrando}
            onClick={async () => {
              if (!metodo) return;
              setCobrando(true);
              await alCobrar(metodo);
              setCobrando(false);
            }}
            className="boton mt-3 h-16 w-full justify-between bg-hoja px-5 text-lg text-white"
          >
            <span>
              {cobrando
                ? "Cobrando…"
                : delivery?.pago === "efectivo" && metodo === "Efectivo"
                  ? "Recibí el efectivo"
                  : metodo
                    ? `Cobrar con ${metodo}`
                    : "Elige cómo paga"}
            </span>
            <span className="cifras">{formatoSoles(total)}</span>
          </button>
        </>
      }
    >
      {delivery && (
        <section className="mb-4 flex gap-3 rounded-2xl bg-maiz p-3 text-sm">
          {delivery.foto && <MiniaturaFoto url={delivery.foto} className="h-24 w-20 shrink-0" />}
          <div className="min-w-0">
            <p className="font-semibold">
              {delivery.cliente || "Sin nombre"}
              {delivery.telefono && ` · ${delivery.telefono}`}
            </p>
            {delivery.direccion && <p className="text-tierra-suave">{delivery.direccion}</p>}
            <p className="mt-1">
              {textoPago[delivery.pago]}
              {delivery.repartidor && ` · Repartidor: ${delivery.repartidor}`}
            </p>
            {delivery.pago !== "efectivo" && !delivery.foto && <p className="mt-1 font-semibold text-brasa">Sin foto del Yape todavía.</p>}
            {delivery.pago !== "efectivo" && (
              <p className="mt-1 text-xs text-tierra-suave">Confirma en el Yape del local que el pago llegó.</p>
            )}
          </div>
        </section>
      )}
      <table className="w-full text-left">
        <caption className="sr-only">Detalle de la cuenta</caption>
        <thead className="text-xs tracking-wide text-tierra-suave uppercase">
          <tr>
            <th className="pb-2 font-semibold">Cant.</th>
            <th className="pb-2 font-semibold">Producto</th>
            <th className="pb-2 text-right font-semibold">Importe</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-linea">
          {lineas.map((l) => (
            <tr key={`${l.nombre}${l.precio}`}>
              <td className="cifras py-2 pr-2 font-semibold">{l.cantidad}</td>
              <td className="py-2 pr-2">{l.nombre}</td>
              <td className="cifras py-2 text-right">
                {l.precio === null ? <span className="text-sm text-brasa">Sin precio</span> : formatoSoles(l.precio * l.cantidad)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-tierra">
            <th colSpan={2} className="pt-3 text-lg">
              Total
            </th>
            <td className="cifras pt-3 text-right text-2xl font-bold">{formatoSoles(total)}</td>
          </tr>
        </tfoot>
      </table>
      {sinPrecio > 0 && (
        <p className="mt-2 rounded-xl bg-brasa-clara px-3 py-2 text-sm text-brasa">
          {sinPrecio} producto(s) no tienen precio en el sistema: súmalos a mano y agrega sus precios en{" "}
          <code>src/data/menu.ts</code>.
        </p>
      )}

      <details className="mt-5 rounded-2xl bg-maiz p-3">
        <summary className="min-h-8 cursor-pointer font-semibold text-tierra-suave">
          Pedidos de esta mesa ({pedidos.length})
        </summary>
        <ul className="mt-2 divide-y divide-linea">
          {pedidos.map((p) => (
            <li key={p.id} className="flex items-center gap-2 py-2 text-sm">
              <span className="cifras font-semibold">#{p.numero}</span>
              <span className="text-tierra-suave">{hora(p.creado_en)}</span>
              <ChipEstado estado={p.estado} />
              {porAnular === p.id ? (
                <span className="ml-auto flex gap-1">
                  <button type="button" onClick={() => setPorAnular(null)} className="min-h-10 rounded-lg px-2">
                    No
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await alAnular(p.id);
                      setPorAnular(null);
                    }}
                    className="min-h-10 rounded-lg bg-brasa px-3 font-semibold text-white"
                  >
                    Sí, anular
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setPorAnular(p.id)}
                  className="ml-auto min-h-10 rounded-lg px-2 font-semibold text-brasa hover:bg-brasa-clara"
                >
                  Anular
                </button>
              )}
            </li>
          ))}
        </ul>
      </details>
    </Modal>
  );
}
