"use client";

import { useMemo } from "react";
import { Avisos, useAvisos } from "@/components/Avisos";
import { BotonAvisos } from "@/components/BotonAvisos";
import { IconoSonidoActivo, useSonidoYPantalla } from "@/components/BotonSonido";
import { Cabecera } from "@/components/Cabecera";
import { Icono } from "@/components/Icono";
import { TarjetaCocina } from "@/components/cocina/TarjetaCocina";
import { useCarta } from "@/lib/carta";
import { sonarPedidoNuevo } from "@/lib/sonido";
import type { Estado, Pedido } from "@/lib/tipos";
import { useAhora, usePedidos } from "@/lib/usePedidos";

const columnas: { estado: Estado; titulo: string; vacio: string; color: string }[] = [
  { estado: "pendiente", titulo: "Nuevos", vacio: "Sin pedidos nuevos", color: "bg-pollito text-tierra" },
  { estado: "preparando", titulo: "Preparando", vacio: "Nada en preparación", color: "bg-madera text-maiz" },
  { estado: "listo", titulo: "Listos", vacio: "Nada esperando a la mesera", color: "bg-hoja text-white" },
];

export default function PantallaCocina() {
  const { activo, activar } = useSonidoYPantalla();
  const { avisos, avisar } = useAvisos();
  const { pausaHasta } = useCarta();
  const ahora = useAhora(10_000);

  const { pedidos, conexion, modo, actualizar } = usePedidos((nuevo, anterior) => {
    if (nuevo.estado === "pendiente" && !anterior) {
      sonarPedidoNuevo();
      avisar(`Nuevo pedido: ${nuevo.mesa}`, "nuevo", 5000);
    }
    if (nuevo.estado === "anulado" && anterior && anterior.estado !== "anulado") {
      avisar(`${nuevo.mesa} anuló el pedido #${nuevo.numero}`, "error", 6000);
    }
  });

  const porEstado = useMemo(() => {
    const grupos: Record<string, Pedido[]> = { pendiente: [], preparando: [], listo: [] };
    for (const p of pedidos) grupos[p.estado]?.push(p);
    return grupos;
  }, [pedidos]);

  const enCola = porEstado.pendiente.length + porEstado.preparando.length;

  async function mover(p: Pedido, estado: Estado) {
    try {
      await actualizar(p.id, { estado });
    } catch {
      avisar("No se pudo guardar. Revisa la conexión.", "error");
    }
  }

  return (
    <div className="min-h-dvh bg-noche text-maiz">
      <Cabecera
        pausaHasta={pausaHasta}
        titulo="Cocina"
        subtitulo={enCola === 1 ? "1 pedido en cola" : `${enCola} pedidos en cola`}
        conexion={conexion}
        modo={modo}
        oscura
      >
        <BotonAvisos rol="cocina" nombre="" oscuro />
        {activo && <IconoSonidoActivo oscuro />}
      </Cabecera>

      <Avisos avisos={avisos} />

      <main className="mx-auto grid max-w-[110rem] gap-4 p-3 sm:p-4 lg:grid-cols-3">
        {columnas.map((c) => {
          const lista = porEstado[c.estado];
          return (
            <section key={c.estado} aria-label={c.titulo} className="flex min-w-0 flex-col gap-3">
              <h2 className="flex items-center gap-2">
                <span className={`letrero rounded-xl px-3 py-1 text-xl ${c.color}`}>{c.titulo}</span>
                <span className="cifras text-lg font-semibold text-maiz/70">{lista.length}</span>
              </h2>
              {lista.length === 0 ? (
                <p className="rounded-2xl border-2 border-dashed border-white/10 py-8 text-center text-maiz/40">{c.vacio}</p>
              ) : (
                lista.map((p) => <TarjetaCocina key={p.id} pedido={p} ahora={ahora} alMover={(e) => mover(p, e)} />)
              )}
            </section>
          );
        })}
      </main>

      {!activo && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-noche/90 p-6 backdrop-blur-sm">
          <button
            type="button"
            onClick={activar}
            className="boton animate-subir flex-col gap-3 rounded-3xl bg-pollito px-10 py-8 text-tierra"
          >
            <Icono nombre="campana" className="size-14" />
            <span className="letrero text-3xl">Empezar turno</span>
            <span className="max-w-xs text-sm font-normal">
              Toca aquí para activar el timbre de pedidos nuevos y mantener la pantalla encendida.
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
