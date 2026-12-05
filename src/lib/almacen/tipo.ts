import type { CambiosPedido, EstadoConexion, NuevoPedido, Pedido } from "../tipos";

/**
 * "Almacén" = dónde se guardan los pedidos. Hay dos:
 * - demo: en el navegador (solo un dispositivo, sirve para probar).
 * - nube: Supabase, en tiempo real entre todos los celulares.
 * Las pantallas no saben cuál se usa: las dos cumplen esta misma interfaz.
 */
export interface Almacen {
  modo: "demo" | "nube";
  /** Pedidos abiertos + los de hoy. */
  cargar(): Promise<Pedido[]>;
  /** Avisa cada vez que otro dispositivo crea o cambia un pedido. Devuelve la función para dejar de escuchar. */
  suscribir(alCambiar: (p: Pedido) => void, alConexion: (e: EstadoConexion) => void): () => void;
  crear(nuevo: NuevoPedido): Promise<Pedido>;
  actualizar(id: string, cambios: CambiosPedido): Promise<Pedido>;
  /** Marca como pagados todos los pedidos abiertos de una mesa. */
  cobrarMesa(mesa: string, metodo: string): Promise<Pedido[]>;
  /** Guarda la foto de un Yape y devuelve su dirección para mostrarla. */
  subirFoto(foto: Blob): Promise<string>;
  /**
   * Borra teléfono, dirección y foto de los deliverys de hace más de 30 días.
   * Devuelve cuántos pedidos limpió.
   */
  limpiarDeliveryAntiguo(dias: number): Promise<number>;
}
