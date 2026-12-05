"use client";

import { useState } from "react";
import type { Zona } from "@/lib/carta";
import { textoPago } from "@/lib/delivery";
import { formatoSoles } from "@/lib/formato";
import type { Delivery, FormaPago } from "@/lib/tipos";
import { Modal } from "../Modal";
import { BotonFoto, MiniaturaFoto } from "./BotonFoto";

type Props = {
  zonas: Zona[];
  /** Los datos que ya se anotaron (se pueden completar en cualquier momento). */
  inicial: Delivery;
  alCerrar: () => void;
  alGuardar: (d: Delivery) => void;
};

const OTRA = "__otra__";

function leerMonto(texto: string): number | null {
  const t = texto.trim().replace(",", ".");
  if (!/^\d{1,4}(\.\d{1,2})?$/.test(t)) return null;
  return Number(t);
}

const campo = "mt-1 h-12 w-full rounded-xl border-2 border-linea bg-white px-3 text-base outline-none focus:border-madera";
const etiqueta = "mt-3 block text-sm font-semibold text-tierra-suave";

/**
 * Datos del cliente de un delivery. Se pueden llenar antes o después de elegir
 * los productos, y por partes: lo que falte se ve como "Faltan datos".
 */
export function FormularioDelivery({ zonas, inicial, alCerrar, alGuardar }: Props) {
  const zonaInicial = zonas.find((z) => z.nombre === inicial.zona);
  const [cliente, setCliente] = useState(inicial.cliente);
  const [telefono, setTelefono] = useState(inicial.telefono);
  const [direccion, setDireccion] = useState(inicial.direccion);
  const [referencia, setReferencia] = useState(inicial.referencia);
  const [zonaId, setZonaId] = useState(zonaInicial?.id ?? (inicial.zona ? OTRA : ""));
  const [otroMonto, setOtroMonto] = useState(inicial.zona && !zonaInicial ? String(inicial.envio) : "");
  const [pago, setPago] = useState<FormaPago>(inicial.pago);
  const [pagaCon, setPagaCon] = useState(inicial.paga_con === null ? "" : String(inicial.paga_con));
  const [foto, setFoto] = useState<string | null>(inicial.foto);
  const [error, setError] = useState<string | null>(null);

  const zona = zonas.find((z) => z.id === zonaId);
  const envio = zona ? zona.precio : zonaId === OTRA ? leerMonto(otroMonto) : 0;
  const faltan = [
    !cliente.trim() && "nombre",
    telefono.replace(/\D/g, "").length < 6 && "teléfono",
    !direccion.trim() && "dirección",
    !zonaId && "zona",
  ].filter(Boolean);

  return (
    <Modal titulo="Datos del cliente" alCerrar={alCerrar} ancho="lg">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (envio === null) {
            setError("Escribe el costo de envío (solo números, ej.: 5).");
            return;
          }
          alGuardar({
            ...inicial,
            cliente: cliente.trim().slice(0, 30),
            telefono: telefono.trim().slice(0, 20),
            direccion: direccion.trim().slice(0, 140),
            referencia: referencia.trim().slice(0, 140),
            zona: zona?.nombre ?? (zonaId === OTRA ? "Otra zona" : ""),
            envio,
            pago,
            paga_con: pago === "efectivo" ? leerMonto(pagaCon) : null,
            foto: pago === "efectivo" ? null : foto,
          });
        }}
      >
        <p className="text-sm text-tierra-suave">Llena lo que el cliente ya te dio. Puedes volver a completarlo cuando quieras.</p>
        <div className="grid gap-x-3 sm:grid-cols-2">
          <label className={etiqueta}>
            Nombre del cliente
            <input value={cliente} onChange={(e) => setCliente(e.target.value)} maxLength={30} autoCapitalize="words" autoFocus className={campo} placeholder="Ej.: Sra. Carmen" />
          </label>
          <label className={etiqueta}>
            Teléfono
            <input value={telefono} onChange={(e) => setTelefono(e.target.value)} maxLength={20} type="tel" inputMode="tel" className={campo} placeholder="Ej.: 987 654 321" />
          </label>
        </div>
        <label className={etiqueta}>
          Dirección
          <input value={direccion} onChange={(e) => setDireccion(e.target.value)} maxLength={140} className={campo} placeholder="Ej.: Jr. Los Pinos 123" />
        </label>
        <label className={etiqueta}>
          Referencia
          <input value={referencia} onChange={(e) => setReferencia(e.target.value)} maxLength={140} className={campo} placeholder="Ej.: casa verde, frente al colegio" />
        </label>

        <fieldset className="mt-4">
          <legend className="text-sm font-semibold text-tierra-suave">Zona (costo de envío)</legend>
          <div className="mt-1 flex flex-wrap gap-2">
            {[...zonas.map((z) => ({ id: z.id, texto: `${z.nombre} · ${formatoSoles(z.precio)}` })), { id: OTRA, texto: "Otro monto" }].map((o) => (
              <label
                key={o.id}
                className={`flex min-h-11 cursor-pointer items-center rounded-xl border-2 px-3 text-sm font-semibold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-tierra ${
                  zonaId === o.id ? "border-madera bg-madera text-maiz" : "border-linea bg-white text-tierra"
                }`}
              >
                <input type="radio" name="zona" className="sr-only" checked={zonaId === o.id} onChange={() => setZonaId(o.id)} />
                {o.texto}
              </label>
            ))}
          </div>
          {zonas.length === 0 && (
            <p className="mt-1 text-xs text-tierra-suave">Todavía no hay zonas guardadas: se agregan en /carta → Zonas de delivery.</p>
          )}
          {zonaId === OTRA && (
            <label className={etiqueta}>
              Costo de envío (S/)
              <input value={otroMonto} onChange={(e) => setOtroMonto(e.target.value)} inputMode="decimal" className={`${campo} cifras w-32`} placeholder="Ej.: 5" />
            </label>
          )}
        </fieldset>

        <fieldset className="mt-4">
          <legend className="text-sm font-semibold text-tierra-suave">¿Cómo paga?</legend>
          <div className="mt-1 grid gap-2 sm:grid-cols-3">
            {(["efectivo", "yape", "pagado"] as const).map((f) => (
              <label
                key={f}
                className={`flex min-h-12 cursor-pointer items-center justify-center rounded-xl border-2 px-2 text-center text-sm font-semibold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-tierra ${
                  pago === f ? "border-madera bg-madera text-maiz" : "border-linea bg-white text-tierra"
                }`}
              >
                <input type="radio" name="pago" className="sr-only" checked={pago === f} onChange={() => setPago(f)} />
                {textoPago[f]}
              </label>
            ))}
          </div>
          {pago === "efectivo" && (
            <label className={etiqueta}>
              ¿Con cuánto paga? (para llevar el vuelto)
              <input value={pagaCon} onChange={(e) => setPagaCon(e.target.value)} inputMode="decimal" className={`${campo} cifras w-32`} placeholder="Ej.: 100" />
            </label>
          )}
          {pago === "pagado" && (
            <div className="mt-3 flex items-center gap-3">
              {foto && <MiniaturaFoto url={foto} className="size-16 shrink-0" />}
              <BotonFoto
                camara={false}
                texto={foto ? "Cambiar captura" : "Adjuntar captura del Yape"}
                alSubir={setFoto}
                alError={setError}
                className="bg-maiz text-tierra"
              />
            </div>
          )}
        </fieldset>

        <p className="mt-3 min-h-5 text-sm font-semibold text-brasa" aria-live="assertive">
          {error ?? (faltan.length > 0 && `Faltan: ${faltan.join(", ")}. El repartidor no podrá llevarlo hasta completarlos.`)}
        </p>
        <button type="submit" className="boton mt-1 h-14 w-full bg-madera text-lg text-maiz">
          Guardar datos
        </button>
      </form>
    </Modal>
  );
}
