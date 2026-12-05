"use client";

import { useMemo, useState } from "react";
import { Avisos, useAvisos } from "@/components/Avisos";
import { BotonSonido } from "@/components/BotonSonido";
import { BotonAvisos } from "@/components/BotonAvisos";
import { Cabecera } from "@/components/Cabecera";
import { Icono } from "@/components/Icono";
import { ArmarPedido, moverBorrador } from "@/components/mesera/ArmarPedido";
import { Mesas } from "@/components/mesera/Mesas";
import { PedirNombre } from "@/components/mesera/PedirNombre";
import { sonarPedidoListo } from "@/lib/sonido";
import { useGuardado } from "@/lib/useGuardado";
import { usePedidos } from "@/lib/usePedidos";
import { useCarta } from "@/lib/carta";
import { deliveryVacio } from "@/lib/delivery";
import {
  armarMesa,
  CLAVE_ENVIO,
  clienteDeMesa,
  contarProductos,
  cuentaAbierta,
  esDelivery,
  numeroDeMesa,
  PREFIJO_DELIVERY,
  PREFIJO_LLEVAR,
  siguienteNumero,
} from "@/lib/formato";
import type { Delivery, Linea, Pedido } from "@/lib/tipos";

/** La línea del costo de envío de un delivery. */
function lineaEnvio(d: Delivery): Linea {
  return { clave: CLAVE_ENVIO, nombre: `Envío · ${d.zona}`, precio: d.envio, cantidad: 1, nota: "", cocina: false };
}

export default function PantallaMesera() {
  const [nombre, guardarNombre] = useGuardado("comandas-chomys:mesera");
  const [cambiandoNombre, setCambiandoNombre] = useState(false);
  const [sinNombre, setSinNombre] = useState(false);
  const [mesaActiva, setMesaActiva] = useState<string | null>(null);
  /** Datos del cliente de un delivery nuevo (todavía sin pedidos enviados). */
  const [deliveryNuevo, setDeliveryNuevo] = useState<Delivery | null>(null);
  /** true = la mesa activa es un "para llevar" o delivery recién abierto: su número aún no está guardado. */
  const [numeroProvisional, setNumeroProvisional] = useState(false);
  const { avisos, avisar } = useAvisos();
  const { categorias: carta, zonas, pausaHasta } = useCarta();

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

  const abiertosDe = (mesa: string) => pedidos.filter((p) => p.mesa === mesa && cuentaAbierta(p));

  function abrirNuevo(tipo: "llevar" | "delivery") {
    const prefijo = tipo === "llevar" ? PREFIJO_LLEVAR : PREFIJO_DELIVERY;
    setDeliveryNuevo(tipo === "delivery" ? deliveryVacio() : null);
    setNumeroProvisional(true);
    setMesaActiva(armarMesa(prefijo, siguienteNumero(pedidos, prefijo)));
  }

  function cerrarMesa() {
    setMesaActiva(null);
    setDeliveryNuevo(null);
    setNumeroProvisional(false);
  }

  /**
   * Nombre final de un "para llevar" o delivery con el nombre del cliente. Si
   * el número provisional ya lo tomó otro celular, se usa el siguiente libre.
   */
  function mesaConNombre(mesa: string, nombre: string): string {
    const numero = numeroDeMesa(mesa);
    if (numero === null) return mesa; // nombres antiguos ("Llevar · Juan") se quedan como están
    const prefijo = esDelivery(mesa) ? PREFIJO_DELIVERY : PREFIJO_LLEVAR;
    const ocupado = numeroProvisional && pedidos.some((p) => p.mesa.startsWith(prefijo) && numeroDeMesa(p.mesa) === numero);
    return armarMesa(prefijo, ocupado ? siguienteNumero(pedidos, prefijo) : numero, nombre);
  }

  /** Cambia el nombre de la mesa activa en sus pedidos ya enviados (y en el borrador). */
  async function renombrar(nueva: string, extra?: (p: Pedido) => Partial<Pedido>) {
    const vieja = mesaActiva!;
    const lista = abiertosDe(vieja);
    for (const p of lista) {
      const cambios = { ...(nueva !== vieja ? { mesa: nueva } : {}), ...extra?.(p) };
      if (Object.keys(cambios).length) await actualizar(p.id, cambios);
    }
    moverBorrador(vieja, nueva);
    setMesaActiva(nueva);
  }

  async function ponerNombre(nombre: string) {
    try {
      await renombrar(mesaConNombre(mesaActiva!, nombre));
    } catch {
      avisar("No se pudo guardar el nombre. Revisa la conexión.", "error");
    }
  }

  async function guardarDatos(d: Delivery) {
    const vieja = mesaActiva!;
    const lista = abiertosDe(vieja);
    const nueva = mesaConNombre(vieja, d.cliente);
    if (!lista.length) {
      // Todavía no se envió nada: los datos se guardan con el primer pedido.
      setDeliveryNuevo(d);
      moverBorrador(vieja, nueva);
      setMesaActiva(nueva);
      return;
    }
    // El envío va una sola vez: se corrige donde ya está o se suma al primer pedido.
    const conEnvio = lista.find((p) => p.lineas.some((l) => l.clave === CLAVE_ENVIO)) ?? (d.zona ? lista[0] : undefined);
    try {
      await renombrar(nueva, (p) => {
        const cambios: Partial<Pedido> = {
          // Repartidor, foto tomada en la calle y horas se respetan.
          delivery: { ...d, repartidor: p.delivery?.repartidor ?? "", salio_en: p.delivery?.salio_en ?? null, entregado_en: p.delivery?.entregado_en ?? null },
        };
        if (p === conEnvio) {
          const sinEnvio = p.lineas.filter((l) => l.clave !== CLAVE_ENVIO);
          cambios.lineas = d.zona ? [...sinEnvio, lineaEnvio(d)] : sinEnvio;
        }
        return cambios;
      });
      avisar("Datos del cliente guardados");
    } catch {
      avisar("No se pudieron guardar los datos. Revisa la conexión.", "error");
    }
  }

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
        pausaHasta={pausaHasta}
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
          zonas={zonas}
          alGuardarDatos={guardarDatos}
          alPonerNombre={ponerNombre}
          alVolver={cerrarMesa}
          alEnviar={async ({ cocina: lineasCocina, directas, nota, cliente }) => {
            const mesera = nombre ?? "";
            const delivery = deliveryActivo ?? null;
            const enviados = abiertosDe(mesaActiva);
            // Nombre final: con el nombre del cliente (para llevar) o el de los datos (delivery).
            const mesa = mesaConNombre(mesaActiva, delivery ? delivery.cliente : cliente || clienteDeMesa(mesaActiva));
            if (mesa !== mesaActiva && enviados.length) {
              try {
                await renombrar(mesa);
              } catch {
                avisar("No se pudo enviar. Revisa la conexión e inténtalo otra vez.", "error", 6000);
                return "error";
              }
            }
            // El costo de envío entra una sola vez, cuando ya se sabe la zona.
            const yaTieneEnvio = enviados.some((p) => p.lineas.some((l) => l.clave === CLAVE_ENVIO));
            const envio: Linea[] = delivery?.zona && !yaTieneEnvio ? [lineaEnvio(delivery)] : [];
            const cocina = lineasCocina.length ? [...lineasCocina, ...envio] : lineasCocina;
            // 1) Lo de cocina (suena el timbre en cocina).
            if (cocina.length) {
              try {
                await crear({ mesa, mesera, lineas: cocina, nota, delivery });
              } catch {
                avisar("No se pudo enviar. Revisa la conexión e inténtalo otra vez.", "error", 6000);
                return "error";
              }
            }
            // 2) Bebidas de mesa: se guardan ya entregadas, solo suman a la cuenta.
            if (directas.length) {
              try {
                await crear({ mesa, mesera, lineas: directas, nota: cocina.length ? "" : nota, estado: "entregado" });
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
                ? `Bebidas sumadas a la cuenta de ${mesa}`
                : directas.length
                  ? `Pedido de ${mesa} enviado a cocina. Bebidas sumadas a la cuenta`
                  : `Pedido de ${mesa} enviado a cocina`
            );
            cerrarMesa();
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
        <Mesas pedidos={pedidos} miNombre={nombre ?? ""} alElegir={setMesaActiva} alNuevo={abrirNuevo} />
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
