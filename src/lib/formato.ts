import type { Linea, Pedido } from "./tipos";

const soles = new Intl.NumberFormat("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatoSoles(monto: number): string {
  return `S/ ${soles.format(monto)}`;
}

export function totalLineas(lineas: Linea[]): { total: number; sinPrecio: number } {
  let total = 0;
  let sinPrecio = 0;
  for (const l of lineas) {
    if (l.precio === null) sinPrecio += l.cantidad;
    else total += l.precio * l.cantidad;
  }
  return { total, sinPrecio };
}

export function totalPedidos(pedidos: Pedido[]) {
  return totalLineas(pedidos.flatMap((p) => p.lineas));
}

export function contarProductos(lineas: Linea[]): number {
  return lineas.reduce((n, l) => n + l.cantidad, 0);
}

export function minutosDesde(iso: string, ahora: number): number {
  return Math.max(0, Math.floor((ahora - new Date(iso).getTime()) / 60000));
}

export function hora(iso: string): string {
  return new Date(iso).toLocaleTimeString("es-PE", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Lima",
  });
}

/**
 * Inicio del día de hoy en Lima (medianoche), como fecha ISO.
 * Perú no cambia de horario en verano, así que siempre es UTC-5.
 */
export function inicioDeHoy(ahora = Date.now()): string {
  const LIMA = -5 * 60 * 60 * 1000;
  const local = new Date(ahora + LIMA);
  const medianoche = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
  return new Date(medianoche - LIMA).toISOString();
}

/** Pedidos que siguen sumando en la cuenta de una mesa. */
export function cuentaAbierta(p: Pedido): boolean {
  return !p.pagado && p.estado !== "anulado";
}

/** "Llevar · #7" o "Delivery · #3": todo se empaca, bebidas incluidas. */
export function esParaLlevar(mesa: string): boolean {
  return mesa.startsWith("Llevar") || esDelivery(mesa);
}

export const PREFIJO_LLEVAR = "Llevar · ";
export const PREFIJO_DELIVERY = "Delivery · ";

const CON_NUMERO = /^(?:Llevar|Delivery) · #(\d+)(?: · (.*))?$/;

/**
 * Nombre de un pedido para llevar o delivery: un número del día y, si el
 * cliente lo dijo, su nombre. Ej.: "Llevar · #7 · Sr. Ramos" o "Llevar · #8".
 */
export function armarMesa(prefijo: string, numero: number, nombre = ""): string {
  const limpio = nombre.trim().slice(0, 30);
  return `${prefijo}#${numero}${limpio ? ` · ${limpio}` : ""}`;
}

/** El número del día de "Llevar · #7 · Juan" (null en mesas o nombres antiguos). */
export function numeroDeMesa(mesa: string): number | null {
  const m = CON_NUMERO.exec(mesa);
  return m ? Number(m[1]) : null;
}

/** El nombre del cliente de "Llevar · #7 · Juan" ("" si no lo dio). */
export function clienteDeMesa(mesa: string): string {
  const m = CON_NUMERO.exec(mesa);
  if (m) return m[2] ?? "";
  return mesa.replace(PREFIJO_LLEVAR, "").replace(PREFIJO_DELIVERY, "");
}

/** Siguiente número libre de hoy para un pedido para llevar o delivery. */
export function siguienteNumero(pedidos: Pedido[], prefijo: string): number {
  const hoy = new Date(inicioDeHoy()).getTime();
  let mayor = 0;
  for (const p of pedidos) {
    if (!p.mesa.startsWith(prefijo) || (new Date(p.creado_en).getTime() < hoy && !cuentaAbierta(p))) continue;
    mayor = Math.max(mayor, numeroDeMesa(p.mesa) ?? 0);
  }
  return mayor + 1;
}

export function esDelivery(mesa: string): boolean {
  return mesa.startsWith(PREFIJO_DELIVERY);
}

/** Pedido que nunca pasó por cocina (solo bebidas de una mesa). */
export function esSoloBebidas(p: Pedido): boolean {
  return p.lineas.length > 0 && p.lineas.every((l) => l.cocina === false);
}

/** La línea del costo de envío de un delivery (no se muestra en cocina). */
export const CLAVE_ENVIO = "envio";
