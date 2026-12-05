export type Estado = "pendiente" | "preparando" | "listo" | "entregado" | "anulado";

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
  /** "Mesa 4" o "Llevar · Juan". */
  mesa: string;
  mesera: string;
  lineas: Linea[];
  nota: string;
  estado: Estado;
  pagado: boolean;
  pagado_en: string | null;
  metodo_pago: string | null;
};

export type NuevoPedido = Pick<Pedido, "mesa" | "mesera" | "lineas" | "nota"> & {
  /** "entregado" = no pasa por cocina (solo bebidas de una mesa). Por defecto "pendiente". */
  estado?: "pendiente" | "entregado";
};

export type CambiosPedido = Partial<Pick<Pedido, "estado" | "pagado" | "pagado_en" | "metodo_pago">>;

export type EstadoConexion = "conectando" | "conectado" | "sin-conexion";
