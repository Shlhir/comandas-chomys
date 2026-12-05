/** "en_camino" solo se usa en delivery: el repartidor ya salió con el pedido. */
export type Estado = "pendiente" | "preparando" | "listo" | "en_camino" | "entregado" | "anulado";

/**
 * Cómo paga un delivery:
 * - pagado: ya pagó antes (por Yape).
 * - yape: paga con Yape al recibir (el repartidor toma foto).
 * - efectivo: paga en efectivo al recibir (el repartidor lleva vuelto).
 */
export type FormaPago = "pagado" | "yape" | "efectivo";

/** Datos de un pedido de delivery. Teléfono, dirección y foto se borran a los 30 días. */
export type Delivery = {
  cliente: string;
  telefono: string;
  direccion: string;
  referencia: string;
  zona: string;
  envio: number;
  pago: FormaPago;
  /** Con cuánto paga, si es en efectivo (para el vuelto). */
  paga_con: number | null;
  /** Nombre del repartidor que lo lleva ("" = todavía nadie). */
  repartidor: string;
  /** Foto del Yape (dirección de la imagen). */
  foto: string | null;
  salio_en: string | null;
  entregado_en: string | null;
  /** true = ya se borraron los datos personales (pasaron 30 días). */
  limpio?: boolean;
};

/** Una línea del pedido: "2 × 1/4 de pollo — Pecho". */
export type Linea = {
  clave: string;
  nombre: string;
  precio: number | null;
  cantidad: number;
  nota: string;
  /**
   * false = no se prepara en cocina (bebidas). En mesa estas líneas van en un
   * pedido aparte que se guarda ya "entregado"; para llevar llegan a cocina
   * como "para empacar". Pedidos antiguos no lo tienen (= sí es de cocina).
   */
  cocina?: boolean;
};

/** Así se guarda cada pedido (igual en el modo demo y en Supabase). */
export type Pedido = {
  id: string;
  numero: number;
  creado_en: string;
  actualizado_en: string;
  /** "Mesa 4", "Llevar · #7 · Juan" o "Delivery · #3 · Carmen" (el nombre es opcional). */
  mesa: string;
  mesera: string;
  lineas: Linea[];
  nota: string;
  estado: Estado;
  pagado: boolean;
  pagado_en: string | null;
  metodo_pago: string | null;
  /** Solo en pedidos de delivery. */
  delivery?: Delivery | null;
};

export type NuevoPedido = Pick<Pedido, "mesa" | "mesera" | "lineas" | "nota"> & {
  delivery?: Delivery | null;
  /** "entregado" = no pasa por cocina (solo bebidas de una mesa). Por defecto "pendiente". */
  estado?: "pendiente" | "entregado";
};

/** `mesa` y `lineas` solo cambian al poner el nombre o los datos del cliente después. */
export type CambiosPedido = Partial<Pick<Pedido, "estado" | "pagado" | "pagado_en" | "metodo_pago" | "delivery" | "mesa" | "lineas">>;

export type EstadoConexion = "conectando" | "conectado" | "sin-conexion";
