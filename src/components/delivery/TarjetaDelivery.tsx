"use client";

import { enlaceMapa, enlaceWhatsApp, vuelto, type CuentaDelivery } from "@/lib/delivery";
import { CLAVE_ENVIO, formatoSoles, hora, PREFIJO_DELIVERY } from "@/lib/formato";
import { Icono, type NombreIcono } from "../Icono";
import { BotonFoto, MiniaturaFoto } from "./BotonFoto";

type Props = {
  cuenta: CuentaDelivery;
  /** Muestra dirección, botones y cobro (para los que el repartidor lleva o puede llevar). */
  destacada?: boolean;
  accion?: { texto: string; icono: NombreIcono; estilo: string; alTocar: () => void };
  alSoltar?: () => void;
  alFoto?: (url: string) => void | Promise<void>;
  alError?: (mensaje: string) => void;
};

/** Un delivery en la pantalla del repartidor. */
export function TarjetaDelivery({ cuenta: c, destacada = false, accion, alSoltar, alFoto, alError }: Props) {
  const d = c.delivery;
  const cobrar = d.pago !== "pagado";
  const cambio = vuelto(d, c.total);
  const productos = c.pedidos
    .flatMap((p) => p.lineas)
    .filter((l) => l.clave !== CLAVE_ENVIO)
    .map((l) => `${l.cantidad}× ${l.nombre}`)
    .join(", ");
  const faltaFoto = d.pago !== "efectivo" && !d.foto;

  return (
    <article className={`animate-entrar overflow-hidden rounded-3xl bg-papel shadow-sm ${destacada ? "ring-2 ring-madera/30" : "opacity-90"}`}>
      <header className="flex items-start gap-3 px-4 pt-3">
        <div className="min-w-0 flex-1">
          <h3 className="letrero text-2xl leading-tight break-words text-madera-oscura">{d.cliente || c.mesa.replace(PREFIJO_DELIVERY, "")}</h3>
          <p className="text-sm text-tierra-suave">
            #{c.pedidos[0].numero} · {hora(c.pedidos[0].creado_en)} · {d.zona}
            {d.repartidor && ` · lo lleva ${d.repartidor}`}
          </p>
        </div>
        <div className="text-right">
          <p className="cifras text-xl font-bold">{formatoSoles(c.total)}</p>
          {c.sinPrecio > 0 && <p className="text-xs text-brasa">+{c.sinPrecio} sin precio</p>}
        </div>
      </header>

      <div className="px-4 pt-2 pb-3">
        <p className="text-sm leading-snug">{productos}</p>

        {destacada && (
          <>
            <p className="mt-3 flex gap-2 rounded-2xl bg-maiz px-3 py-2">
              <Icono nombre="mapa" className="mt-0.5 size-5 shrink-0 text-madera" />
              <span className="min-w-0">
                <span className="block font-semibold">{d.direccion || "Sin dirección"}</span>
                {d.referencia && <span className="block text-sm text-tierra-suave">{d.referencia}</span>}
              </span>
            </p>

            <div
              className={`mt-3 rounded-2xl px-3 py-2 font-semibold ${
                cobrar ? "bg-pollito-claro text-tierra" : "bg-hoja-clara text-hoja"
              }`}
            >
              {d.pago === "pagado" && "Ya pagó por Yape: no cobrar"}
              {d.pago === "yape" && (
                <>
                  Cobrar <span className="cifras">{formatoSoles(c.total)}</span> con Yape y tomar foto
                </>
              )}
              {d.pago === "efectivo" && (
                <>
                  Cobrar <span className="cifras">{formatoSoles(c.total)}</span> en efectivo
                  {d.paga_con !== null && (
                    <span className="block text-sm font-normal">
                      Paga con <strong className="cifras">{formatoSoles(d.paga_con)}</strong> · vuelto{" "}
                      <strong className="cifras">{formatoSoles(cambio ?? 0)}</strong>
                    </span>
                  )}
                </>
              )}
            </div>

            {d.telefono && (
              <div className="mt-3 grid grid-cols-3 gap-2">
                <a href={enlaceMapa(d)} target="_blank" rel="noreferrer" className="boton min-h-12 flex-col gap-0.5 bg-maiz px-1 text-xs text-tierra">
                  <Icono nombre="mapa" /> Mapa
                </a>
                <a href={`tel:${d.telefono.replace(/[^\d+]/g, "")}`} className="boton min-h-12 flex-col gap-0.5 bg-maiz px-1 text-xs text-tierra">
                  <Icono nombre="telefono" /> Llamar
                </a>
                <a
                  href={enlaceWhatsApp(d, `Hola ${d.cliente}, soy el repartidor de Pollería Chomy's. Su pedido está en camino.`)}
                  target="_blank"
                  rel="noreferrer"
                  className="boton min-h-12 flex-col gap-0.5 bg-maiz px-1 text-xs text-tierra"
                >
                  <Icono nombre="chat" /> WhatsApp
                </a>
              </div>
            )}
          </>
        )}

        {alFoto && d.pago !== "efectivo" && (
          <div className="mt-3 flex items-center gap-3">
            {d.foto && <MiniaturaFoto url={d.foto} className="size-16 shrink-0" />}
            <BotonFoto
              texto={d.foto ? "Cambiar foto del Yape" : "Tomar foto del Yape"}
              alSubir={alFoto}
              alError={alError ?? (() => {})}
              className={`flex-1 ${faltaFoto && d.pago === "yape" ? "bg-pollito text-tierra" : "bg-maiz text-tierra"}`}
            />
          </div>
        )}

        {accion && (
          <button type="button" onClick={accion.alTocar} className={`boton mt-3 h-14 w-full text-xl ${accion.estilo}`}>
            <Icono nombre={accion.icono} className="size-6" /> {accion.texto}
          </button>
        )}
        {alSoltar && (
          <button type="button" onClick={alSoltar} className="mt-1 min-h-11 w-full text-sm text-tierra-suave underline">
            Ya no lo llevo (devolver a &quot;Listos&quot;)
          </button>
        )}
      </div>
    </article>
  );
}
