"use client";

import { useMemo } from "react";
import { CLAVE_ENVIO, esDelivery, formatoSoles, hora, inicioDeHoy, totalLineas, totalPedidos } from "@/lib/formato";
import type { Pedido } from "@/lib/tipos";
import { agruparLineas } from "./resumen";

export function VentasDelDia({ pedidos }: { pedidos: Pedido[] }) {
  const datos = useMemo(() => {
    const hoy = new Date(inicioDeHoy()).getTime();
    const desdeHoy = (iso: string | null) => !!iso && new Date(iso).getTime() >= hoy;
    const pagados = pedidos.filter((p) => p.pagado && p.estado !== "anulado" && desdeHoy(p.pagado_en));
    const anulados = pedidos.filter((p) => p.estado === "anulado" && desdeHoy(p.creado_en)).length;

    // Un "cobro" = todos los pedidos de una mesa pagados en el mismo momento.
    const cobros = new Map<string, { mesa: string; metodo: string; en: string; pedidos: Pedido[] }>();
    for (const p of pagados) {
      const clave = `${p.mesa}|${p.pagado_en}`;
      const c = cobros.get(clave) ?? { mesa: p.mesa, metodo: p.metodo_pago ?? "—", en: p.pagado_en!, pedidos: [] };
      c.pedidos.push(p);
      cobros.set(clave, c);
    }
    const listaCobros = [...cobros.values()]
      .map((c) => ({ ...c, ...totalPedidos(c.pedidos) }))
      .sort((a, b) => new Date(b.en).getTime() - new Date(a.en).getTime());

    const porMetodo = new Map<string, number>();
    for (const c of listaCobros) porMetodo.set(c.metodo, (porMetodo.get(c.metodo) ?? 0) + c.total);

    const productos = agruparLineas(pagados.flatMap((p) => p.lineas)).sort((a, b) => b.cantidad - a.cantidad);
    const { total, sinPrecio } = totalLineas(pagados.flatMap((p) => p.lineas));

    const deDelivery = listaCobros.filter((c) => esDelivery(c.mesa));
    const envios = pagados
      .flatMap((p) => p.lineas)
      .filter((l) => l.clave === CLAVE_ENVIO)
      .reduce((s, l) => s + (l.precio ?? 0) * l.cantidad, 0);
    const delivery = { cuentas: deDelivery.length, total: deDelivery.reduce((s, c) => s + c.total, 0), envios };

    return { total, sinPrecio, anulados, delivery, listaCobros, porMetodo: [...porMetodo.entries()].sort((a, b) => b[1] - a[1]), productos };
  }, [pedidos]);

  if (datos.listaCobros.length === 0) {
    return <p className="mt-10 text-center text-tierra-suave">Todavía no hay cobros hoy.</p>;
  }

  const maximo = Math.max(...datos.porMetodo.map(([, m]) => m), 1);

  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1fr]">
      <section className="rounded-3xl bg-madera-oscura p-5 text-maiz shadow-md lg:col-span-2">
        <p className="text-sm opacity-80">Vendido hoy</p>
        <p className="cifras letrero text-5xl text-pollito">{formatoSoles(datos.total)}</p>
        <p className="mt-1 text-sm opacity-80">
          {datos.listaCobros.length} {datos.listaCobros.length === 1 ? "cuenta cobrada" : "cuentas cobradas"}
          {datos.anulados > 0 && ` · ${datos.anulados} pedido(s) anulado(s)`}
        </p>
        {datos.delivery.cuentas > 0 && (
          <p className="mt-1 text-sm opacity-80">
            Delivery: {datos.delivery.cuentas} pedido(s) · {formatoSoles(datos.delivery.total)} (envíos {formatoSoles(datos.delivery.envios)})
          </p>
        )}
        {datos.sinPrecio > 0 && (
          <p className="mt-2 text-sm text-pollito-claro">
            No incluye {datos.sinPrecio} producto(s) sin precio en el sistema.
          </p>
        )}
      </section>

      <section className="rounded-3xl bg-papel p-5 shadow-sm">
        <h2 className="letrero text-xl text-madera-oscura">Por forma de pago</h2>
        <ul className="mt-3 space-y-3">
          {datos.porMetodo.map(([metodo, monto]) => (
            <li key={metodo}>
              <div className="flex justify-between text-sm">
                <span className="font-semibold">{metodo}</span>
                <span className="cifras">{formatoSoles(monto)}</span>
              </div>
              <div className="mt-1 h-2.5 rounded-full bg-linea">
                <div className="h-full rounded-full bg-madera" style={{ width: `${(monto / maximo) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-3xl bg-papel p-5 shadow-sm">
        <h2 className="letrero text-xl text-madera-oscura">Lo más vendido</h2>
        <ol className="mt-3 divide-y divide-linea">
          {datos.productos.slice(0, 8).map((p) => (
            <li key={`${p.nombre}${p.precio}`} className="flex justify-between gap-2 py-1.5 text-sm">
              <span>{p.nombre}</span>
              <span className="cifras font-semibold">{p.cantidad}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-3xl bg-papel p-5 shadow-sm lg:col-span-2">
        <h2 className="letrero text-xl text-madera-oscura">Cobros</h2>
        <table className="mt-2 w-full text-left text-sm">
          <thead className="text-xs tracking-wide text-tierra-suave uppercase">
            <tr>
              <th className="py-2 font-semibold">Hora</th>
              <th className="py-2 font-semibold">Mesa</th>
              <th className="py-2 font-semibold">Pago</th>
              <th className="py-2 text-right font-semibold">Monto</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-linea">
            {datos.listaCobros.map((c) => (
              <tr key={`${c.mesa}${c.en}`}>
                <td className="cifras py-2">{hora(c.en)}</td>
                <td className="py-2">{c.mesa}</td>
                <td className="py-2">{c.metodo}</td>
                <td className="cifras py-2 text-right font-semibold">{formatoSoles(c.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
