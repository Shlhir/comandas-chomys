import { createClient } from "@supabase/supabase-js";
import { inicioDeHoy } from "../formato";
import type { Pedido } from "../tipos";
import type { Almacen } from "./tipo";

/**
 * MODO NUBE: Supabase. Cada pedido se guarda en la tabla `pedidos` y Supabase
 * avisa al instante a todos los celulares conectados (Realtime).
 * La tabla se crea con el archivo `supabase/esquema.sql`.
 */
export function crearAlmacenNube(url: string, clave: string): Almacen {
  const supabase = createClient(url, clave, {
    auth: { persistSession: false },
  });
  const tabla = () => supabase.from("pedidos");

  function revisar<T>(res: { data: T | null; error: { message: string } | null }): T {
    if (res.error) throw new Error(res.error.message);
    return res.data as T;
  }

  return {
    modo: "nube",

    async cargar() {
      const hoy = inicioDeHoy();
      const res = await tabla()
        .select("*")
        .or(`pagado.eq.false,creado_en.gte."${hoy}",pagado_en.gte."${hoy}"`)
        .order("numero", { ascending: true })
        .limit(1000);
      return revisar(res) as Pedido[];
    },

    suscribir(alCambiar, alConexion) {
      alConexion("conectando");
      const canal = supabase
        .channel("pedidos-en-vivo")
        .on("postgres_changes", { event: "*", schema: "public", table: "pedidos" }, (cambio) => {
          if (cambio.new && "id" in cambio.new) alCambiar(cambio.new as Pedido);
        })
        .subscribe((estado) => {
          if (estado === "SUBSCRIBED") alConexion("conectado");
          else if (estado === "CHANNEL_ERROR" || estado === "TIMED_OUT" || estado === "CLOSED") alConexion("sin-conexion");
        });
      return () => {
        supabase.removeChannel(canal);
      };
    },

    async crear(nuevo) {
      const res = await tabla().insert(nuevo).select().single();
      return revisar(res) as Pedido;
    },

    async actualizar(id, cambios) {
      const res = await tabla().update(cambios).eq("id", id).select().single();
      return revisar(res) as Pedido;
    },

    async cobrarMesa(mesa, metodo) {
      const res = await tabla()
        .update({ pagado: true, pagado_en: new Date().toISOString(), metodo_pago: metodo })
        .eq("mesa", mesa)
        .eq("pagado", false)
        .neq("estado", "anulado")
        .select();
      return revisar(res) as Pedido[];
    },
  };
}
