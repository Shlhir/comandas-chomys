"use client";

import { useState } from "react";
import { ajustes } from "@/data/ajustes";
import type { Zona } from "@/lib/carta";
import { cuentaAbierta, esDelivery, formatoSoles, PREFIJO_DELIVERY, totalPedidos } from "@/lib/formato";
import type { Delivery, Pedido } from "@/lib/tipos";
import { FormularioDelivery } from "../delivery/FormularioDelivery";
import { Icono } from "../Icono";
import { Modal } from "../Modal";

type Props = {
  pedidos: Pedido[];
  miNombre: string;
  zonas: Zona[];
  /** `delivery` solo llega al crear un delivery nuevo. */
  alElegir: (mesa: string, delivery?: Delivery) => void;
};

type Situacion = "libre" | "ocupada" | "cocina" | "listo" | "camino";

function situacionDe(abiertos: Pedido[]): Situacion {
  if (abiertos.some((p) => p.estado === "listo")) return "listo";
  if (abiertos.some((p) => p.estado === "en_camino")) return "camino";
  if (abiertos.some((p) => p.estado === "pendiente" || p.estado === "preparando")) return "cocina";
  if (abiertos.length) return "ocupada";
  return "libre";
}

const estilos: Record<Situacion, string> = {
  libre: "bg-papel border-linea text-tierra",
  ocupada: "bg-pollito-claro border-madera/40 text-tierra",
  cocina: "bg-pollito border-madera text-tierra",
  listo: "bg-hoja border-hoja text-white animate-latido",
  camino: "bg-papel border-tierra text-tierra",
};

const etiquetas: Record<Situacion, string> = {
  libre: "Libre",
  ocupada: "Atendida",
  cocina: "En cocina",
  listo: "¡Listo!",
  camino: "En camino",
};

export function Mesas({ pedidos, miNombre, zonas, alElegir }: Props) {
  const [pidiendoLlevar, setPidiendoLlevar] = useState(false);
  const [pidiendoDelivery, setPidiendoDelivery] = useState(false);
  const abiertos = pedidos.filter(cuentaAbierta);

  const mesas = Array.from({ length: ajustes.numeroMesas }, (_, i) => `Mesa ${i + 1}`);
  const llevar = [...new Set(abiertos.filter((p) => p.mesa.startsWith("Llevar")).map((p) => p.mesa))];
  const deliverys = [...new Set(abiertos.filter((p) => esDelivery(p.mesa)).map((p) => p.mesa))];

  const tarjeta = (mesa: string, grande?: string) => {
    const deMesa = abiertos.filter((p) => p.mesa === mesa);
    const situacion = situacionDe(deMesa);
    const { total } = totalPedidos(deMesa);
    const mia = miNombre && deMesa.some((p) => p.mesera === miNombre);
    return (
      <button
        key={mesa}
        type="button"
        onClick={() => alElegir(mesa)}
        aria-label={`${mesa}: ${etiquetas[situacion]}`}
        className={`relative flex aspect-square flex-col items-center justify-center rounded-2xl border-2 border-b-[5px] p-1 sm:rounded-3xl sm:border-b-[6px] sm:p-2 text-center shadow-sm transition active:translate-y-1 active:border-b-2 ${estilos[situacion]}`}
      >
        {mia && (
          <span className="absolute top-1 right-1 grid size-5 place-items-center rounded-full bg-tierra text-maiz sm:top-2 sm:right-2 sm:size-6" title="Tu mesa">
            <Icono nombre="persona" className="size-3.5" />
          </span>
        )}
        <span className={grande ? "letrero line-clamp-2 text-base leading-tight break-words sm:text-xl" : "letrero text-3xl leading-none sm:text-5xl"}>
          {grande ?? mesa.replace("Mesa ", "")}
        </span>
        <span className="mt-1 flex items-center gap-0.5 text-[10px] font-semibold uppercase opacity-80 sm:gap-1 sm:text-xs sm:tracking-wide">
          {situacion === "cocina" && <Icono nombre="olla" className="size-3.5" />}
          {situacion === "listo" && <Icono nombre="campana" className="size-3.5" />}
          {situacion === "camino" && <Icono nombre="moto" className="size-3.5" />}
          {etiquetas[situacion]}
        </span>
        {situacion !== "libre" && total > 0 && <span className="cifras mt-0.5 text-[11px] font-semibold sm:text-sm">{formatoSoles(total)}</span>}
      </button>
    );
  };

  return (
    <main className="mx-auto max-w-7xl px-3 pt-4 sm:px-5">
      <h2 className="letrero mb-3 text-2xl text-madera-oscura">Elige la mesa</h2>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 sm:gap-3 lg:grid-cols-8">
        {mesas.map((m) => tarjeta(m))}
      </div>

      {ajustes.paraLlevar && (
        <>
          <h2 className="letrero mt-7 mb-3 text-2xl text-madera-oscura">Para llevar</h2>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 sm:gap-3 lg:grid-cols-8">
            {llevar.map((m) => tarjeta(m, m.replace("Llevar · ", "")))}
            <button
              type="button"
              onClick={() => setPidiendoLlevar(true)}
              className="flex aspect-square flex-col items-center justify-center rounded-2xl border-2 border-dashed border-madera/50 text-center text-madera transition hover:bg-papel active:scale-95 sm:rounded-3xl"
            >
              <Icono nombre="bolsa" className="size-7 sm:size-9" />
              <span className="mt-1 text-[11px] leading-tight font-semibold sm:text-sm">Nuevo para llevar</span>
            </button>
          </div>
        </>
      )}

      {ajustes.delivery && (
        <>
          <h2 className="letrero mt-7 mb-3 text-2xl text-madera-oscura">Delivery</h2>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 sm:gap-3 lg:grid-cols-8">
            {deliverys.map((m) => tarjeta(m, m.replace(PREFIJO_DELIVERY, "")))}
            <button
              type="button"
              onClick={() => setPidiendoDelivery(true)}
              className="flex aspect-square flex-col items-center justify-center rounded-2xl border-2 border-dashed border-madera/50 text-center text-madera transition hover:bg-papel active:scale-95 sm:rounded-3xl"
            >
              <Icono nombre="moto" className="size-7 sm:size-9" />
              <span className="mt-1 text-[11px] leading-tight font-semibold sm:text-sm">Nuevo delivery</span>
            </button>
          </div>
        </>
      )}

      {pidiendoDelivery && (
        <FormularioDelivery
          zonas={zonas}
          alCerrar={() => setPidiendoDelivery(false)}
          alContinuar={(d) => {
            setPidiendoDelivery(false);
            // Si ya hay otro delivery abierto con el mismo nombre, se numera.
            let mesa = `${PREFIJO_DELIVERY}${d.cliente}`;
            for (let n = 2; abiertos.some((p) => p.mesa === mesa); n++) mesa = `${PREFIJO_DELIVERY}${d.cliente} ${n}`;
            alElegir(mesa, d);
          }}
        />
      )}

      {pidiendoLlevar && (
        <NombreCliente
          alCerrar={() => setPidiendoLlevar(false)}
          alElegir={(n) => {
            setPidiendoLlevar(false);
            alElegir(`Llevar · ${n}`);
          }}
        />
      )}
    </main>
  );
}

function NombreCliente({ alCerrar, alElegir }: { alCerrar: () => void; alElegir: (nombre: string) => void }) {
  const [nombre, setNombre] = useState("");
  const limpio = nombre.trim().slice(0, 30);
  return (
    <Modal titulo="Para llevar" alCerrar={alCerrar}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (limpio) alElegir(limpio);
        }}
      >
        <label htmlFor="cliente" className="block text-tierra-suave">
          Nombre del cliente (para llamarlo cuando esté listo):
        </label>
        <input
          id="cliente"
          autoFocus
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          autoCapitalize="words"
          maxLength={30}
          placeholder="Ej.: Sr. Ramos"
          className="mt-3 h-14 w-full rounded-2xl border-2 border-linea bg-white px-4 text-lg outline-none focus:border-madera"
        />
        <button type="submit" disabled={!limpio} className="boton mt-4 w-full bg-madera text-lg text-maiz">
          Continuar
        </button>
      </form>
    </Modal>
  );
}
