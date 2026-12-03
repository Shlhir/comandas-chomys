import type { Linea } from "@/lib/tipos";

/** Junta líneas iguales ("1/4 de pollo" ×2 + ×1 → ×3) para la cuenta y los reportes. */
export function agruparLineas(lineas: Linea[]) {
  const mapa = new Map<string, { nombre: string; precio: number | null; cantidad: number }>();
  for (const l of lineas) {
    const clave = `${l.clave}|${l.precio}`;
    const actual = mapa.get(clave);
    if (actual) actual.cantidad += l.cantidad;
    else mapa.set(clave, { nombre: l.nombre, precio: l.precio, cantidad: l.cantidad });
  }
  return [...mapa.values()];
}
