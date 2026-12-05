"use client";

import { useMemo, useState } from "react";
import { Avisos, useAvisos } from "@/components/Avisos";
import { BotonAvisos } from "@/components/BotonAvisos";
import { IconoSonidoActivo, useSonidoYPantalla } from "@/components/BotonSonido";
import { Cabecera } from "@/components/Cabecera";
import { Icono } from "@/components/Icono";
import { TarjetaDelivery } from "@/components/delivery/TarjetaDelivery";
import { PedirNombre } from "@/components/mesera/PedirNombre";
import { cuentasDelivery, datosCompletos, type CuentaDelivery } from "@/lib/delivery";
import { sonarDeliveryListo } from "@/lib/sonido";
import type { Delivery, Estado } from "@/lib/tipos";
import { useGuardado } from "@/lib/useGuardado";
import { usePedidos } from "@/lib/usePedidos";

export default function PantallaDelivery() {
  const [nombre, guardarNombre] = useGuardado("comandas-chomys:repartidor");
  const [cambiandoNombre, setCambiandoNombre] = useState(false);
  const { activo, activar } = useSonidoYPantalla();
  const { avisos, avisar } = useAvisos();

  const { pedidos, conexion, modo, actualizar } = usePedidos((nuevo, anterior) => {
    if (nuevo.delivery && nuevo.estado === "listo" && anterior?.estado !== "listo") {
      sonarDeliveryListo();
      avisar(`¡${nuevo.mesa} listo para salir!`, "listo", 7000);
    }
  });

  const cuentas = useMemo(() => cuentasDelivery(pedidos), [pedidos]);
  const yo = nombre ?? "";
  const grupos = useMemo(() => {
    const mias = (c: CuentaDelivery) => c.delivery.repartidor === yo;
    return {
      listos: cuentas.filter((c) => c.etapa === "listo"),
      enCamino: cuentas.filter((c) => c.etapa === "en_camino" && mias(c)),
      enCocina: cuentas.filter((c) => c.etapa === "cocina"),
      otros: cuentas.filter((c) => c.etapa === "en_camino" && !mias(c)),
      entregados: cuentas.filter((c) => c.etapa === "entregado" && mias(c)).reverse(),
    };
  }, [cuentas, yo]);

  /** Cambia el estado y los datos del delivery en todos los pedidos de la cuenta. */
  async function cambiar(c: CuentaDelivery, desde: Estado[], estado: Estado | null, cambios: Partial<Delivery>) {
    try {
      const objetivo = c.pedidos.filter((p) => desde.includes(p.estado));
      for (const p of objetivo) {
        await actualizar(p.id, { ...(estado ? { estado } : {}), delivery: { ...c.delivery, ...cambios } });
      }
      return true;
    } catch {
      avisar("No se pudo guardar. Revisa la conexión.", "error");
      return false;
    }
  }

  const sinNombre = nombre === "" || cambiandoNombre;
  const vacio = cuentas.length === 0;

  return (
    <div className="min-h-dvh pb-10">
      <Cabecera
        titulo="Delivery"
        subtitulo={yo ? `Repartidor: ${yo}` : undefined}
        conexion={conexion}
        modo={modo}
      >
        <button
          type="button"
          onClick={() => setCambiandoNombre(true)}
          className="grid size-10 place-items-center rounded-full bg-papel/70"
          aria-label="Cambiar mi nombre"
        >
          <Icono nombre="persona" />
        </button>
        {yo && <BotonAvisos rol="delivery" nombre={yo} />}
        {activo && <IconoSonidoActivo />}
      </Cabecera>
      <Avisos avisos={avisos} />

      <main className="mx-auto max-w-3xl space-y-6 px-3 pt-4 sm:px-5">
        {vacio && (
          <div className="mt-10 text-center text-tierra-suave">
            <Icono nombre="moto" className="mx-auto size-14 opacity-40" />
            <p className="mt-2">No hay deliverys por ahora. Te sonará cuando uno esté listo para salir.</p>
          </div>
        )}

        <Grupo titulo="Listos para salir" estilo="bg-hoja text-white" lista={grupos.listos}>
          {(c) => (
            <TarjetaDelivery
              cuenta={c}
              destacada
              accion={{
                texto: datosCompletos(c.delivery) ? "Lo llevo yo" : "Faltan datos del cliente",
                icono: "moto",
                estilo: datosCompletos(c.delivery) ? "bg-hoja text-white" : "bg-brasa-clara text-brasa",
                alTocar: async () => {
                  if (!datosCompletos(c.delivery)) return avisar("Pide a quien anotó el pedido que complete teléfono y dirección en Mesera.", "error", 6000);
                  if (!yo) return setCambiandoNombre(true);
                  const ok = await cambiar(c, ["listo"], "en_camino", { repartidor: yo, salio_en: new Date().toISOString() });
                  if (ok) avisar(`${c.mesa}: en camino`);
                },
              }}
            />
          )}
        </Grupo>

        <Grupo titulo="Mis entregas en camino" estilo="bg-tierra text-maiz" lista={grupos.enCamino}>
          {(c) => (
            <TarjetaDelivery
              cuenta={c}
              destacada
              alFoto={(url) => cambiar(c, ["en_camino", "entregado"], null, { foto: url }).then(() => avisar("Foto guardada", "listo"))}
              alError={(m) => avisar(m, "error", 6000)}
              accion={{
                texto: "Entregado",
                icono: "check",
                estilo: "bg-hoja text-white",
                alTocar: async () => {
                  const ok = await cambiar(c, ["en_camino"], "entregado", { entregado_en: new Date().toISOString() });
                  if (ok) avisar(`${c.mesa} entregado`, "listo");
                },
              }}
              alSoltar={() => cambiar(c, ["en_camino"], "listo", { repartidor: "", salio_en: null })}
            />
          )}
        </Grupo>

        <Grupo titulo="En cocina" estilo="bg-pollito text-tierra" lista={grupos.enCocina}>
          {(c) => <TarjetaDelivery cuenta={c} />}
        </Grupo>

        <Grupo titulo="Los lleva otro repartidor" estilo="bg-linea text-tierra" lista={grupos.otros}>
          {(c) => <TarjetaDelivery cuenta={c} />}
        </Grupo>

        <Grupo titulo="Entregué hoy" estilo="bg-hoja-clara text-hoja" lista={grupos.entregados}>
          {(c) => (
            <TarjetaDelivery
              cuenta={c}
              alFoto={(url) => cambiar(c, ["entregado"], null, { foto: url }).then(() => avisar("Foto guardada", "listo"))}
              alError={(m) => avisar(m, "error", 6000)}
            />
          )}
        </Grupo>
      </main>

      {sinNombre && (
        <PedirNombre
          actual={yo}
          titulo="¿Quién reparte?"
          texto="Escribe tu nombre una sola vez. Así caja sabe qué pedidos llevaste y cuánto cobraste."
          textoOmitir={yo ? "Cancelar" : null}
          alGuardar={(n) => {
            guardarNombre(n);
            setCambiandoNombre(false);
          }}
          alOmitir={() => setCambiandoNombre(false)}
        />
      )}

      {!activo && !sinNombre && (
        <div className="fixed inset-0 z-30 grid place-items-center bg-noche/85 p-6 backdrop-blur-sm">
          <button
            type="button"
            onClick={activar}
            className="boton animate-subir flex-col gap-3 rounded-3xl bg-pollito px-10 py-8 text-tierra"
          >
            <Icono nombre="moto" className="size-14" />
            <span className="letrero text-3xl">Empezar turno</span>
            <span className="max-w-xs text-sm font-normal">
              Toca aquí para que te suene cuando un delivery esté listo para salir.
            </span>
          </button>
        </div>
      )}
    </div>
  );
}

function Grupo({
  titulo,
  estilo,
  lista,
  children,
}: {
  titulo: string;
  estilo: string;
  lista: CuentaDelivery[];
  children: (c: CuentaDelivery) => React.ReactNode;
}) {
  if (lista.length === 0) return null;
  return (
    <section aria-label={titulo}>
      <h2 className="mb-2 flex items-center gap-2">
        <span className={`letrero rounded-xl px-3 py-1 text-xl ${estilo}`}>{titulo}</span>
        <span className="cifras text-lg font-semibold text-tierra-suave">{lista.length}</span>
      </h2>
      <ul className="space-y-3">
        {lista.map((c) => (
          <li key={c.mesa}>{children(c)}</li>
        ))}
      </ul>
    </section>
  );
}
