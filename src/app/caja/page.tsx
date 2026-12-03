"use client";

import { useMemo, useState } from "react";
import { Avisos, useAvisos } from "@/components/Avisos";
import { Cabecera } from "@/components/Cabecera";
import { Icono } from "@/components/Icono";
import { CobrarMesa } from "@/components/caja/CobrarMesa";
import { VentasDelDia } from "@/components/caja/VentasDelDia";
import { cuentaAbierta, formatoSoles, hora, totalPedidos } from "@/lib/formato";
import type { Pedido } from "@/lib/tipos";
import { usePedidos } from "@/lib/usePedidos";

type Vista = "cuentas" | "ventas";

export default function PantallaCaja() {
  const [vista, setVista] = useState<Vista>("cuentas");
  const [mesaAbierta, setMesaAbierta] = useState<string | null>(null);
  const { avisos, avisar } = useAvisos();
  const { pedidos, conexion, modo, actualizar, cobrarMesa } = usePedidos();

  const cuentas = useMemo(() => {
    const porMesa = new Map<string, Pedido[]>();
    for (const p of pedidos.filter(cuentaAbierta)) {
      porMesa.set(p.mesa, [...(porMesa.get(p.mesa) ?? []), p]);
    }
    return [...porMesa.entries()]
      .map(([mesa, lista]) => ({ mesa, pedidos: lista, ...totalPedidos(lista) }))
      .sort((a, b) => a.pedidos[0].numero - b.pedidos[0].numero);
  }, [pedidos]);

  const cuentaActiva = cuentas.find((c) => c.mesa === mesaAbierta);
  const porCobrar = cuentas.reduce((s, c) => s + c.total, 0);

  return (
    <div className="min-h-dvh pb-10">
      <Cabecera titulo="Caja" subtitulo={`Por cobrar: ${formatoSoles(porCobrar)}`} conexion={conexion} modo={modo} />
      <Avisos avisos={avisos} />

      <main className="mx-auto max-w-5xl px-3 pt-4 sm:px-5">
        <div role="tablist" aria-label="Vista de caja" className="grid grid-cols-2 gap-1 rounded-2xl bg-papel p-1 shadow-sm">
          {(
            [
              ["cuentas", `Cuentas abiertas (${cuentas.length})`, "mesa"],
              ["ventas", "Ventas de hoy", "grafico"],
            ] as const
          ).map(([id, texto, icono]) => (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={vista === id}
              onClick={() => setVista(id)}
              className={`flex min-h-12 items-center justify-center gap-2 rounded-xl font-semibold transition ${
                vista === id ? "bg-madera text-maiz shadow" : "text-tierra-suave"
              }`}
            >
              <Icono nombre={icono} className="size-4" />
              {texto}
            </button>
          ))}
        </div>

        {vista === "cuentas" ? (
          cuentas.length === 0 ? (
            <div className="mt-10 text-center text-tierra-suave">
              <Icono nombre="mesa" className="mx-auto size-12 opacity-40" />
              <p className="mt-2">No hay cuentas abiertas.</p>
            </div>
          ) : (
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {cuentas.map((c) => {
                const enCocina = c.pedidos.filter((p) => p.estado === "pendiente" || p.estado === "preparando").length;
                const meseras = [...new Set(c.pedidos.map((p) => p.mesera).filter(Boolean))].join(", ");
                return (
                  <li key={c.mesa}>
                    <button
                      type="button"
                      onClick={() => setMesaAbierta(c.mesa)}
                      className="animate-entrar flex w-full flex-col rounded-3xl border-2 border-b-[6px] border-linea bg-papel p-4 text-left shadow-sm transition hover:border-madera/40 active:translate-y-1 active:border-b-2"
                    >
                      <span className="flex w-full items-start gap-2">
                        <span className="letrero min-w-0 flex-1 truncate text-2xl text-madera-oscura">{c.mesa}</span>
                        <span className="cifras text-xl font-bold">{formatoSoles(c.total)}</span>
                      </span>
                      <span className="mt-1 text-sm text-tierra-suave">
                        {c.pedidos.length === 1 ? "1 pedido" : `${c.pedidos.length} pedidos`} · desde {hora(c.pedidos[0].creado_en)}
                        {meseras && ` · ${meseras}`}
                      </span>
                      <span className="mt-2 flex flex-wrap gap-1.5 text-xs font-semibold">
                        {enCocina > 0 && <span className="rounded-full bg-pollito px-2 py-0.5">{enCocina} en cocina</span>}
                        {c.sinPrecio > 0 && (
                          <span className="rounded-full bg-brasa-clara px-2 py-0.5 text-brasa">{c.sinPrecio} sin precio</span>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )
        ) : (
          <VentasDelDia pedidos={pedidos} />
        )}
      </main>

      {cuentaActiva && (
        <CobrarMesa
          mesa={cuentaActiva.mesa}
          pedidos={cuentaActiva.pedidos}
          alCerrar={() => setMesaAbierta(null)}
          alCobrar={async (metodo) => {
            try {
              await cobrarMesa(cuentaActiva.mesa, metodo);
              avisar(`${cuentaActiva.mesa} cobrada (${metodo})`);
              setMesaAbierta(null);
            } catch {
              avisar("No se pudo cobrar. Revisa la conexión.", "error");
            }
          }}
          alAnular={async (id) => {
            try {
              await actualizar(id, { estado: "anulado" });
              avisar("Pedido anulado");
            } catch {
              avisar("No se pudo anular. Revisa la conexión.", "error");
            }
          }}
        />
      )}
    </div>
  );
}
