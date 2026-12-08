/**
 * AJUSTES DEL LOCAL
 * -----------------------------------------------------------------------------
 * Edita aquí y la app se actualiza sola.
 */

export const ajustes = {
  nombre: "Pollería Chomy's",

  /** Cuántas mesas hay. Se dibujan numeradas del 1 al número que pongas. */
  numeroMesas: 22,

  /** Muestra el botón "Para llevar" en la pantalla de la mesera. */
  paraLlevar: true,

  /** Muestra el botón "Nuevo delivery" en la pantalla de la mesera. */
  delivery: true,

  /**
   * Se agrega a la dirección al abrir Google Maps desde la pantalla del
   * repartidor, para que busque en el lugar correcto.
   */
  ciudadDelivery: "Chontabamba, Oxapampa, Pasco",

  /** Días que se guardan teléfono, dirección y foto del Yape de un delivery. */
  diasDatosDelivery: 30,

  /**
   * Notas rápidas: botones que la mesera toca para agregar una nota a un
   * producto sin escribir. Van por categoría del menú (el `id` de menu.ts).
   * Las categorías que no aparezcan aquí usan la lista `otros`.
   */
  notasRapidas: {
    pollos: ["Pecho", "Ala", "Pierna", "Entrepierna", "Sin ensalada"],
    promociones: ["Pecho", "Pierna", "Sin ensalada", "Gaseosa helada", "Gaseosa sin helar"],
    mostros: ["Pecho", "Ala", "Pierna", "Entrepierna", "Sin ensalada", "Chaufa aparte"],
    bebidas: ["Helada", "Sin helar"],
    Extras: [],
    otros: ["Helada", "Sin helar"],
  } as Record<string, string[]>,

  /** En cocina, un pedido se pinta de rojo cuando lleva más de estos minutos. */
  minutosAlerta: 15,

  /** Métodos de pago que aparecen en la caja. */
  pagos: ["Efectivo", "Yape", "Tarjeta", "Transferencia"],
};
