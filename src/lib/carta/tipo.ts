import type { Categoria } from "@/data/menu";

/** Una zona de delivery con su costo de envío (se editan en /carta). */
export type Zona = { id: string; nombre: string; precio: number };

export type CartaGuardada = {
  categorias: Categoria[];
  zonas?: Zona[];
  /** Hasta cuándo están en pausa las notificaciones (null = activas). */
  avisos_pausados_hasta?: string | null;
  actualizado_en: string;
};

/**
 * Respuestas del servidor al usar el PIN:
 * - ok: todo bien
 * - pin_incorrecto / pin_invalido (no son 4 a 6 números)
 * - sin_pin: todavía no se creó un PIN
 * - ya_existe: se intentó crear un PIN, pero ya había uno
 * - bloqueado:N: demasiados intentos, esperar N minutos
 * - carta_invalida / error:mensaje
 */
export type ResultadoPin = string;

/** Dónde se guarda la carta: en el navegador (demo) o en Supabase (nube). */
export interface AlmacenCarta {
  cargar(): Promise<CartaGuardada | null>;
  suscribir(alCambiar: (c: CartaGuardada) => void): () => void;
  tienePin(): Promise<boolean>;
  crearPin(pin: string): Promise<ResultadoPin>;
  verificarPin(pin: string): Promise<ResultadoPin>;
  cambiarPin(actual: string, nuevo: string): Promise<ResultadoPin>;
  guardar(pin: string, categorias: Categoria[]): Promise<ResultadoPin>;
  guardarZonas(pin: string, zonas: Zona[]): Promise<ResultadoPin>;
  /** Pausa las notificaciones de todos los celulares (0 minutos = reactivar). */
  pausarAvisos(pin: string, minutos: number): Promise<ResultadoPin>;
}

/** Convierte la respuesta del servidor en un mensaje para la pantalla. */
export function mensajePin(r: ResultadoPin): string {
  if (r === "pin_incorrecto") return "PIN incorrecto.";
  if (r === "pin_invalido") return "El PIN debe tener de 4 a 6 números.";
  if (r === "sin_pin") return "Todavía no hay un PIN creado.";
  if (r === "ya_existe") return "Ya existe un PIN. Entra con ese.";
  if (r === "carta_invalida") return "La carta tiene datos que no se pueden guardar.";
  if (r === "zonas_invalidas") return "Las zonas tienen datos que no se pueden guardar.";
  if (r.startsWith("bloqueado:")) {
    const min = r.split(":")[1];
    return `Demasiados intentos. Espera ${min} minuto${min === "1" ? "" : "s"}.`;
  }
  if (r.startsWith("error:")) return "No hay conexión con el servidor. Inténtalo otra vez.";
  return "Ocurrió un problema. Inténtalo otra vez.";
}
