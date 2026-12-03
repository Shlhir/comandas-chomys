import { crearAlmacenDemo } from "./demo";
import { crearAlmacenNube } from "./nube";
import type { Almacen } from "./tipo";

export type { Almacen };

let almacen: Almacen | null = null;

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const clave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** "nube" si las claves de Supabase están en `.env.local`; si no, "demo". */
export const modoAlmacen: Almacen["modo"] = url && clave ? "nube" : "demo";

export function obtenerAlmacen(): Almacen {
  if (!almacen) almacen = url && clave ? crearAlmacenNube(url, clave) : crearAlmacenDemo();
  return almacen;
}
