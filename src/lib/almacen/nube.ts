import { inicioDeHoy } from "../formato";
import { nuevoId } from "../id";
import type { Delivery, Pedido } from "../tipos";
import { clienteSupabase } from "../supabase";
import type { Almacen } from "./tipo";

/**
 * MODO NUBE: Supabase. Cada pedido se guarda en la tabla `pedidos` y Supabase
 * avisa al instante a todos los celulares conectados (Realtime).
 * La tabla se crea con el archivo `supabase/esquema.sql`.
 */
/** Carpeta ("bucket") de Supabase Storage donde se guardan las fotos del Yape. */
const CARPETA_FOTOS = "yape";

export function crearAlmacenNube(url: string, clave: string): Almacen {
  const supabase = clienteSupabase(url, clave);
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

    async subirFoto(foto) {
      const ruta = `${new Date().toISOString().slice(0, 10)}/${nuevoId()}.jpg`;
      const { error } = await supabase.storage.from(CARPETA_FOTOS).upload(ruta, foto, { contentType: "image/jpeg" });
      if (error) throw new Error(error.message);
      return supabase.storage.from(CARPETA_FOTOS).getPublicUrl(ruta).data.publicUrl;
    },

    async limpiarDeliveryAntiguo(dias) {
      const limite = new Date(Date.now() - dias * 24 * 60 * 60 * 1000).toISOString();
      const res = await tabla()
        .select("id, delivery")
        .not("delivery", "is", null)
        .is("delivery->limpio", null)
        .lt("creado_en", limite)
        .limit(200);
      const viejos = revisar(res) as { id: string; delivery: Delivery }[];
      if (!viejos.length) return 0;

      // 1) Borra las fotos (Supabase solo deja borrar las que tienen más de 30 días).
      const marca = `/object/public/${CARPETA_FOTOS}/`;
      const rutas = viejos.map((p) => p.delivery.foto?.split(marca)[1]).filter((r): r is string => !!r);
      if (rutas.length) await supabase.storage.from(CARPETA_FOTOS).remove(rutas);

      // 2) Se queda solo con lo que sirve para las cuentas (zona, envío, pago, repartidor).
      for (const p of viejos) {
        const d = p.delivery;
        const limpio: Delivery = {
          cliente: d.cliente,
          telefono: "",
          direccion: "",
          referencia: "",
          zona: d.zona,
          envio: d.envio,
          pago: d.pago,
          paga_con: d.paga_con,
          repartidor: d.repartidor,
          foto: null,
          salio_en: d.salio_en,
          entregado_en: d.entregado_en,
          limpio: true,
        };
        await tabla().update({ delivery: limpio }).eq("id", p.id);
      }
      return viejos.length;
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
