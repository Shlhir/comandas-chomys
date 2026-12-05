import { ajustes } from "@/data/ajustes";
import { esDelivery, inicioDeHoy, totalPedidos } from "./formato";
import type { Delivery, FormaPago, Pedido } from "./tipos";

/** En qué va un delivery (todos sus pedidos juntos). */
export type EtapaDelivery = "cocina" | "listo" | "en_camino" | "entregado";

/** Una cuenta de delivery: todos los pedidos de un mismo cliente. */
export type CuentaDelivery = {
  mesa: string;
  pedidos: Pedido[];
  delivery: Delivery;
  etapa: EtapaDelivery;
  total: number;
  sinPrecio: number;
  pagado: boolean;
};

export const textoPago: Record<FormaPago, string> = {
  pagado: "Ya pagó (Yape)",
  yape: "Paga con Yape al recibir",
  efectivo: "Paga en efectivo",
};

/** Un delivery recién abierto, todavía sin datos del cliente. */
export function deliveryVacio(): Delivery {
  return {
    cliente: "",
    telefono: "",
    direccion: "",
    referencia: "",
    zona: "",
    envio: 0,
    pago: "efectivo",
    paga_con: null,
    repartidor: "",
    foto: null,
    salio_en: null,
    entregado_en: null,
  };
}

/** ¿Ya tiene lo necesario para salir? (nombre, teléfono, dirección y zona) */
export function datosCompletos(d: Delivery | null | undefined): boolean {
  return !!d && !!d.cliente.trim() && d.telefono.replace(/\D/g, "").length >= 6 && !!d.direccion.trim() && !!d.zona;
}

export function etapaDe(pedidos: Pedido[]): EtapaDelivery {
  if (pedidos.some((p) => p.estado === "pendiente" || p.estado === "preparando")) return "cocina";
  if (pedidos.some((p) => p.estado === "listo")) return "listo";
  if (pedidos.some((p) => p.estado === "en_camino")) return "en_camino";
  return "entregado";
}

/**
 * Junta los pedidos de delivery por cliente. Incluye los que siguen abiertos y
 * los de hoy (para el cuadre del día).
 */
export function cuentasDelivery(pedidos: Pedido[]): CuentaDelivery[] {
  const hoy = new Date(inicioDeHoy()).getTime();
  const porMesa = new Map<string, Pedido[]>();
  for (const p of pedidos) {
    if (!esDelivery(p.mesa) || !p.delivery || p.estado === "anulado") continue;
    const deHoy = new Date(p.creado_en).getTime() >= hoy;
    if (p.pagado && !deHoy) continue;
    porMesa.set(p.mesa, [...(porMesa.get(p.mesa) ?? []), p]);
  }
  return [...porMesa.entries()]
    .map(([mesa, lista]) => {
      // El dato más reciente del delivery (repartidor, foto…) manda.
      const ultimo = [...lista].sort((a, b) => b.actualizado_en.localeCompare(a.actualizado_en))[0];
      const delivery = { ...lista[0].delivery!, ...ultimo.delivery! };
      return {
        mesa,
        pedidos: lista,
        delivery,
        etapa: etapaDe(lista),
        ...totalPedidos(lista),
        pagado: lista.every((p) => p.pagado),
      };
    })
    .sort((a, b) => a.pedidos[0].numero - b.pedidos[0].numero);
}

/** Vuelto que debe llevar el repartidor (null si no aplica). */
export function vuelto(d: Delivery, total: number): number | null {
  if (d.pago !== "efectivo" || d.paga_con === null) return null;
  return Math.max(0, Math.round((d.paga_con - total) * 100) / 100);
}

/** Enlace para abrir la dirección en Google Maps. */
export function enlaceMapa(d: Delivery): string {
  const q = [d.direccion, ajustes.ciudadDelivery].filter(Boolean).join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

/** Número en formato internacional para WhatsApp (Perú: 51 + 9 dígitos). */
export function numeroWhatsApp(telefono: string): string {
  const d = telefono.replace(/\D/g, "");
  return d.length === 9 ? `51${d}` : d;
}

export function enlaceWhatsApp(d: Delivery, texto: string): string {
  return `https://wa.me/${numeroWhatsApp(d.telefono)}?text=${encodeURIComponent(texto)}`;
}

/**
 * Achica la foto antes de subirla (una foto de celular pesa 3-5 MB; así queda
 * en ~150 KB y se lee igual de bien).
 */
export async function comprimirFoto(archivo: File, lado = 1280, calidad = 0.7): Promise<Blob> {
  const url = URL.createObjectURL(archivo);
  try {
    const img = await new Promise<HTMLImageElement>((ok, mal) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => mal(new Error("No se pudo leer la foto."));
      i.src = url;
    });
    const escala = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
    const lienzo = document.createElement("canvas");
    lienzo.width = Math.round(img.naturalWidth * escala);
    lienzo.height = Math.round(img.naturalHeight * escala);
    lienzo.getContext("2d")!.drawImage(img, 0, 0, lienzo.width, lienzo.height);
    return await new Promise<Blob>((ok, mal) =>
      lienzo.toBlob((b) => (b ? ok(b) : mal(new Error("No se pudo comprimir la foto."))), "image/jpeg", calidad)
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}
