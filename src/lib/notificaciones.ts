"use client";

import { modoAlmacen } from "./almacen";
import { clienteSupabase } from "./supabase";

/**
 * NOTIFICACIONES CON LA APP CERRADA (Web Push)
 * -----------------------------------------------------------------------------
 * 1. El celular pide permiso y el navegador entrega una "dirección de avisos".
 * 2. Esa dirección se guarda en Supabase (tabla `suscripciones`) con su rol.
 * 3. Cuando hay algo que avisar, Supabase manda la notificación
 *    (ver supabase/functions/avisar).
 *
 * En iPhone solo funciona si la app está agregada a la pantalla de inicio.
 */

export type Rol = "cocina" | "mesera" | "delivery";

const url = () => process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabase = () => clienteSupabase(url(), process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);

/**
 * Clave PÚBLICA de las notificaciones (la privada vive solo en Supabase).
 * Si todavía no existe, se le pide a la función `avisar`, que la crea.
 */
async function clavePublica(): Promise<string> {
  const { data } = await supabase().rpc("clave_avisos");
  if (typeof data === "string" && data) return data;
  const r = await fetch(`${url()}/functions/v1/avisar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accion: "clave" }),
  });
  const { clave } = (await r.json()) as { clave?: string };
  if (!clave) throw new Error("Sin clave de avisos");
  return clave;
}

const clave = (rol: Rol) => `comandas-chomys:avisos:${rol}`;

export type EstadoAvisos =
  | "no-soportado" // navegador muy viejo, o modo demo
  | "instalar-ios" // iPhone: falta agregar a la pantalla de inicio
  | "bloqueado" // la persona tocó «Bloquear»
  | "apagado"
  | "activo";

export function esIOS(): boolean {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function instalada(): boolean {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
}

export function estadoAvisos(rol: Rol): EstadoAvisos {
  if (typeof window === "undefined") return "no-soportado";
  if (esIOS() && !instalada()) return "instalar-ios";
  if (modoAlmacen === "demo" || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    return "no-soportado";
  }
  if (Notification.permission === "denied") return "bloqueado";
  if (Notification.permission === "granted" && localStorage.getItem(clave(rol))) return "activo";
  return "apagado";
}

function aBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const relleno = "=".repeat((4 - (base64url.length % 4)) % 4);
  const texto = atob((base64url + relleno).replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = new Uint8Array(new ArrayBuffer(texto.length));
  for (let i = 0; i < texto.length; i++) bytes[i] = texto.charCodeAt(i);
  return bytes;
}

async function guardar(sub: PushSubscription, rol: Rol, nombre: string) {
  const datos = sub.toJSON();
  const { data, error } = await supabase().rpc("guardar_suscripcion", {
    p_endpoint: sub.endpoint,
    p_p256dh: datos.keys?.p256dh ?? "",
    p_auth: datos.keys?.auth ?? "",
    p_rol: rol,
    p_nombre: nombre,
  });
  if (error || data !== "ok") throw new Error(error?.message ?? String(data));
  localStorage.setItem(clave(rol), sub.endpoint);
}

async function suscripcion(crear: boolean): Promise<PushSubscription | null> {
  const registro = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  const actual = await registro.pushManager.getSubscription();
  if (actual || !crear) return actual;
  return registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: aBytes(await clavePublica()) });
}

/** Se llama desde un toque: pide permiso y guarda el celular. */
export async function activarAvisos(rol: Rol, nombre: string): Promise<EstadoAvisos> {
  const permiso = await Notification.requestPermission();
  if (permiso !== "granted") return permiso === "denied" ? "bloqueado" : "apagado";
  const sub = await suscripcion(true);
  if (!sub) return "apagado";
  await guardar(sub, rol, nombre);
  return "activo";
}

/** Al abrir la pantalla: si ya estaba activo, renueva los datos (nombre, dirección). */
export async function renovarAvisos(rol: Rol, nombre: string): Promise<void> {
  if (estadoAvisos(rol) !== "activo") return;
  const sub = await suscripcion(true);
  if (sub) await guardar(sub, rol, nombre);
}

export async function desactivarAvisos(rol: Rol): Promise<void> {
  localStorage.removeItem(clave(rol));
  const sub = await suscripcion(false);
  if (!sub) return;
  await supabase().rpc("borrar_suscripcion", { p_endpoint: sub.endpoint, p_rol: rol });
}
