import { menu } from "@/data/menu";
import type { AlmacenCarta, CartaGuardada } from "./tipo";

/** MODO DEMO: la carta y el PIN se guardan en este navegador (solo para probar). */
const CLAVE = "comandas-chomys:carta-demo";
const CLAVE_PIN = "comandas-chomys:pin-demo";

function leer<T>(clave: string): T | null {
  try {
    const v = localStorage.getItem(clave);
    return v ? (JSON.parse(v) as T) : null;
  } catch {
    return null;
  }
}

function escribir(clave: string, valor: unknown) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    // Sin almacenamiento: se pierde al recargar.
  }
}

export function crearCartaDemo(): AlmacenCarta {
  const canal = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("comandas-chomys-carta") : null;
  const pinOk = (pin: string) => (leer<string>(CLAVE_PIN) === pin ? "ok" : "pin_incorrecto");

  return {
    async cargar() {
      return leer<CartaGuardada>(CLAVE);
    },
    suscribir(alCambiar) {
      const oir = (e: MessageEvent<CartaGuardada>) => alCambiar(e.data);
      canal?.addEventListener("message", oir);
      return () => canal?.removeEventListener("message", oir);
    },
    async tienePin() {
      return leer<string>(CLAVE_PIN) !== null;
    },
    async crearPin(pin) {
      if (!/^[0-9]{4,6}$/.test(pin)) return "pin_invalido";
      if (leer<string>(CLAVE_PIN) !== null) return "ya_existe";
      escribir(CLAVE_PIN, pin);
      return "ok";
    },
    async verificarPin(pin) {
      return pinOk(pin);
    },
    async cambiarPin(actual, nuevo) {
      if (!/^[0-9]{4,6}$/.test(nuevo)) return "pin_invalido";
      const r = pinOk(actual);
      if (r === "ok") escribir(CLAVE_PIN, nuevo);
      return r;
    },
    async guardar(pin, categorias) {
      const r = pinOk(pin);
      if (r !== "ok") return r;
      const anterior = leer<CartaGuardada>(CLAVE);
      const carta: CartaGuardada = { ...anterior, categorias, zonas: anterior?.zonas ?? [], actualizado_en: new Date().toISOString() };
      escribir(CLAVE, carta);
      canal?.postMessage(carta);
      return "ok";
    },
    async guardarZonas(pin, zonas) {
      const r = pinOk(pin);
      if (r !== "ok") return r;
      const anterior = leer<CartaGuardada>(CLAVE);
      const carta: CartaGuardada = { ...anterior, categorias: anterior?.categorias ?? menu, zonas, actualizado_en: new Date().toISOString() };
      escribir(CLAVE, carta);
      canal?.postMessage(carta);
      return "ok";
    },
    async pausarAvisos(pin, minutos) {
      const r = pinOk(pin);
      if (r !== "ok") return r;
      const anterior = leer<CartaGuardada>(CLAVE);
      const carta: CartaGuardada = {
        ...anterior,
        categorias: anterior?.categorias ?? menu,
        avisos_pausados_hasta: minutos ? new Date(Date.now() + minutos * 60_000).toISOString() : null,
        actualizado_en: new Date().toISOString(),
      };
      escribir(CLAVE, carta);
      canal?.postMessage(carta);
      return "ok";
    },
  };
}
