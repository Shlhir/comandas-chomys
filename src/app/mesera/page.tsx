"use client";

import { useMemo, useState } from "react";
import { Avisos, useAvisos } from "@/components/Avisos";
import { BotonSonido } from "@/components/BotonSonido";
import { BotonAvisos } from "@/components/BotonAvisos";
import { Cabecera } from "@/components/Cabecera";
import { Icono } from "@/components/Icono";
import { ArmarPedido } from "@/components/mesera/ArmarPedido";
import { Mesas } from "@/components/mesera/Mesas";
import { PedirNombre } from "@/components/mesera/PedirNombre";
import { sonarPedidoListo } from "@/lib/sonido";
import { useGuardado } from "@/lib/useGuardado";
import { usePedidos } from "@/lib/usePedidos";
import { useCarta } from "@/lib/carta";
import { CLAVE_ENVIO, contarProductos, cuentaAbierta } from "@/lib/formato";
import type { Delivery, Linea } from "@/lib/tipos";

export default function PantallaMesera() {
  const [nombre, guardarNombre] = useGuardado("comandas-chomys:mesera");
  const [cambiandoNombre, setCambiandoNombre] = useState(false);
  const [sinNombre, setSinNombre] = useState(false);
  const [mesaActiva, setMesaActiva] = useState<string | null>(null);
  /** Datos del cliente de un delivery nuevo (todavía sin pedidos enviados). */
  const [deliveryNuevo, setDeliveryNuevo] = useState<Delivery | null>(null);
  const { avisos, avisar } = useAvisos();
  const { categorias: carta, zonas } = useCarta();

  const { pedidos, conexion, modo, crear, actualizar } = usePedidos((nuevo, anterior) => {
    // Los deliverys listos los avisa la pantalla del repartidor, no la de la mesera.
    const reciénListo = nuevo.estado === "listo" && anterior?.estado !== "listo" && !nuevo.delivery;
    // Si la mesera puso su nombre, solo le suenan SUS pedidos.
    const esMio = !nombre || !nuevo.mesera || nuevo.mesera === nombre;
    if (reciénListo && esMio) {
      sonarPedidoListo();
      avisar(`¡${nuevo.mesa} listo para recoger!`, "listo", 6000);
    }
  });

  const listos = useMemo(() => pedidos.filter((p) => p.estado === "listo" && !p.delivery), [pedidos]);

  // Delivery de la mesa activa: el de sus pedidos ya enviados o el recién anotado.
  const deliveryActivo =
    (mesaActiva && pedidos.find((p) => p.mesa === mesaActiva && cuentaAbierta(p) && p.delivery)?.delivery) || deliveryNuevo;

  async function entregar(id: string) {
    try {
      await actualizar(id, { estado: "entregado" });
    } catch {
      avisar("No se pudo marcar. Revisa la conexión.", "error");
    }
  }

  const barraListos =
    listos.length > 0 ? (

        <section aria-label="Pedidos listos para recoger" className="bg-hoja px-3 py-2 text-white">
          <div className="sin-scroll mx-auto flex max-w-7xl gap-2 overflow-x-auto">
            <span className="letrero flex shrink-0 items-center gap-1.5 pr-1 text-lg">
              <Icono nombre="campana" /> Listos
            </span>
            {listos.map((p) => {
              const mio = nombre && p.mesera === nombre;
              return (
                <div
                  key={p.id}
                  className={`animate-entrar flex shrink-0 items-center gap-2 rounded-2xl py-1 pr-1 pl-3 ${mio ? "bg-white text-hoja" : "bg-white/20"}`}
                >
                  <span className="text-sm leading-tight">
                    <strong className="block text-base">{p.mesa}</strong>#{p.numero} · {contarProductos(p.lineas)} prod.
                  </span>
                  <button
                    type="button"
                    onClick={() => entregar(p.id)}
                    className={`boton min-h-10 px-3 text-sm ${mio ? "bg-hoja text-white" : "bg-white text-hoja"}`}
                  >
                    <Icono nombre="check" className="size-4" /> Entregado
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      
    ) : null;

  return (
    <div className="min-h-dvh pb-28">
      <Cabecera
        titulo={mesaActiva ?? "Mesera"}
        subtitulo={nombre ? `Atiende: ${nombre}` : undefined}
        conexion={conexion}
        modo={modo}
        abajo={barraListos}
      >
        <button
          type="button"
          onClick={() => setCambiandoNombre(true)}
          className="grid size-10 place-items-center rounded-full bg-papel/70"
          aria-label="Cambiar mi nombre"
        >
          <Icono nombre="persona" />
        </button>
        <BotonAvisos rol="mesera" nombre={nombre ?? ""} />
        <BotonSonido />
      </Cabecera>

      <Avisos avisos={avisos} />

      {mesaActiva ? (
        <ArmarPedido
          key={mesaActiva}
          mesa={mesaActiva}
          carta={carta}
          pedidos={pedidos}
          delivery={deliveryActivo}
          alVolver={() => {
            setMesaActiva(null);
            setDeliveryNuevo(null);
          }}
          alEnviar={async ({ cocina: lineasCocina, directas, nota }) => {
            const mesera = nombre ?? "";
            const yaTieneDelivery = pedidos.some((p) => p.mesa === mesaActiva && cuentaAbierta(p) && p.delivery);
            const delivery = deliveryActivo ?? null;
            // El costo de envío entra una sola vez, con el primer pedido del delivery.
            const envio: Linea[] =
              delivery && !yaTieneDelivery
                ? [{ clave: CLAVE_ENVIO, nombre: `Envío · ${delivery.zona}`, precio: delivery.envio, cantidad: 1, nota: "", cocina: false }]
                : [];
            const cocina = lineasCocina.length ? [...lineasCocina, ...envio] : lineasCocina;
            // 1) Lo de cocina (suena el timbre en cocina).
            if (cocina.length) {
              try {
                await crear({ mesa: mesaActiva, mesera, lineas: cocina, nota, delivery });
              } catch {
                avisar("No se pudo enviar. Revisa la conexión e inténtalo otra vez.", "error", 6000);
                return "error";
              }
            }
            // 2) Bebidas de mesa: se guardan ya entregadas, solo suman a la cuenta.
            if (directas.length) {
              try {
                await crear({ mesa: mesaActiva, mesera, lineas: directas, nota: cocina.length ? "" : nota, estado: "entregado" });
              } catch {
                avisar(
                  cocina.length
                    ? "La comida llegó a cocina, pero las bebidas no se guardaron. Toca enviar otra vez."
                    : "No se pudo guardar. Revisa la conexión e inténtalo otra vez.",
                  "error",
                  7000
                );
                return cocina.length ? "parcial" : "error";
              }
            }
            avisar(
              !cocina.length
                ? `Bebidas sumadas a la cuenta de ${mesaActiva}`
                : directas.length
                  ? `Pedido de ${mesaActiva} enviado a cocina. Bebidas sumadas a la cuenta`
                  : `Pedido de ${mesaActiva} enviado a cocina`
            );
            setMesaActiva(null);
            setDeliveryNuevo(null);
            return "ok";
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
      ) : (
        <Mesas
          pedidos={pedidos}
          miNombre={nombre ?? ""}
          zonas={zonas}
          alElegir={(mesa, d) => {
            setDeliveryNuevo(d ?? null);
            setMesaActiva(mesa);
          }}
        />
      )}

      {(cambiandoNombre || (nombre === "" && !sinNombre)) && (
        <PedirNombre
          actual={nombre ?? ""}
          alGuardar={(n) => {
            guardarNombre(n);
            setCambiandoNombre(false);
          }}
          alOmitir={() => {
            setSinNombre(true);
            setCambiandoNombre(false);
          }}
        />
      )}
    </div>
  );
}
