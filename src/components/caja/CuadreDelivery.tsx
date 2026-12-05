"use client";

import { useMemo } from "react";
import { cuentasDelivery, textoPago, type CuentaDelivery, type EtapaDelivery } from "@/lib/delivery";
import { formatoSoles, PREFIJO_DELIVERY } from "@/lib/formato";
import type { Pedido } from "@/lib/tipos";
import { MiniaturaFoto } from "../delivery/BotonFoto";
import { Icono } from "../Icono";

const textoEtapa: Record<EtapaDelivery, string> = {
  cocina: "En cocina",
  listo: "Listo para salir",
  en_camino: "En camino",
  entregado: "Entregado",
};

type Resumen = {
  repartidor: string;
  cuentas: CuentaDelivery[];
  /** Efectivo cobrado al cliente que todavía no se entregó en caja. */
  efectivoPorEntregar: number;
  efectivoRecibido: number;
  yape: number;
  yapeSinFoto: number;
  envios: number;
};

/** Pestaña de caja: deliverys de hoy y cuánto debe entregar cada repartidor. */
export function CuadreDelivery({ pedidos, alAbrir }: { pedidos: Pedido[]; alAbrir: (mesa: string) => void }) {
  const resumenes = useMemo(() => {
    const porRepartidor = new Map<string, Resumen>();
    for (const c of cuentasDelivery(pedidos)) {
      const nombre = c.delivery.repartidor || "Sin repartidor todavía";
      const r =
        porRepartidor.get(nombre) ??
        ({ repartidor: nombre, cuentas: [], efectivoPorEntregar: 0, efectivoRecibido: 0, yape: 0, yapeSinFoto: 0, envios: 0 } as Resumen);
      r.cuentas.push(c);
      r.envios += c.delivery.envio;
      if (c.delivery.pago === "efectivo") {
        if (c.pagado) r.efectivoRecibido += c.total;
        else if (c.etapa === "en_camino" || c.etapa === "entregado") r.efectivoPorEntregar += c.total;
      } else {
        r.yape += c.total;
        if (!c.delivery.foto) r.yapeSinFoto += 1;
      }
      porRepartidor.set(nombre, r);
    }
    return [...porRepartidor.values()];
  }, [pedidos]);

  if (resumenes.length === 0) {
    return (
      <div className="mt-10 text-center text-tierra-suave">
        <Icono nombre="moto" className="mx-auto size-12 opacity-40" />
        <p className="mt-2">Todavía no hay deliverys hoy.</p>
      </div>
    );
  }

  return (
    <div className="mt-4 space-y-4">
      {resumenes.map((r) => (
        <section key={r.repartidor} className="rounded-3xl bg-papel p-4 shadow-sm">
          <h2 className="letrero flex items-center gap-2 text-2xl text-madera-oscura">
            <Icono nombre="moto" className="size-6" /> {r.repartidor}
          </h2>
          <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Dato titulo="Efectivo por entregar" valor={formatoSoles(r.efectivoPorEntregar)} fuerte={r.efectivoPorEntregar > 0} />
            <Dato titulo="Efectivo ya recibido" valor={formatoSoles(r.efectivoRecibido)} />
            <Dato titulo="Por Yape" valor={formatoSoles(r.yape)} nota={r.yapeSinFoto ? `${r.yapeSinFoto} sin foto` : undefined} />
            <Dato titulo="Envíos" valor={formatoSoles(r.envios)} nota={`${r.cuentas.length} delivery(s)`} />
          </dl>

          <ul className="mt-3 divide-y divide-linea">
            {r.cuentas.map((c) => (
              <li key={c.mesa} className="flex items-center gap-3 py-2">
                {c.delivery.foto ? (
                  <MiniaturaFoto url={c.delivery.foto} className="size-11 shrink-0" />
                ) : (
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-maiz text-tierra-suave">
                    <Icono nombre={c.delivery.pago === "efectivo" ? "caja" : "camara"} className="size-5" />
                  </span>
                )}
                <div className="min-w-0 flex-1 text-sm">
                  <p className="truncate font-semibold">{c.mesa.replace(PREFIJO_DELIVERY, "")}</p>
                  <p className="text-tierra-suave">
                    {textoEtapa[c.etapa]} · {textoPago[c.delivery.pago]}
                  </p>
                </div>
                <div className="text-right">
                  <p className="cifras font-bold">{formatoSoles(c.total)}</p>
                  {c.pagado ? (
                    <p className="text-xs font-semibold text-hoja">Cobrado</p>
                  ) : (
                    <button type="button" onClick={() => alAbrir(c.mesa)} className="min-h-9 rounded-lg px-2 text-sm font-semibold text-madera underline">
                      {c.delivery.pago === "efectivo" ? "Recibir efectivo" : "Cobrar"}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Dato({ titulo, valor, nota, fuerte = false }: { titulo: string; valor: string; nota?: string; fuerte?: boolean }) {
  return (
    <div className={`rounded-2xl px-3 py-2 ${fuerte ? "bg-pollito" : "bg-maiz"}`}>
      <dt className="text-xs font-semibold text-tierra-suave">{titulo}</dt>
      <dd className="cifras text-lg font-bold">{valor}</dd>
      {nota && <dd className="text-xs text-tierra-suave">{nota}</dd>}
    </div>
  );
}
