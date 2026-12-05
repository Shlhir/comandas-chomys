import type { Categoria } from "@/data/menu";
import { clienteSupabase } from "../supabase";
import type { AlmacenCarta, CartaGuardada } from "./tipo";

/**
 * MODO NUBE: la carta está en la tabla `carta` de Supabase. Para cambiarla se
 * llama a funciones del servidor que revisan el PIN (ver supabase/carta.sql).
 */
export function crearCartaNube(url: string, clave: string): AlmacenCarta {
  const supabase = clienteSupabase(url, clave);

  async function rpc(nombre: string, args: Record<string, unknown>): Promise<string> {
    const { data, error } = await supabase.rpc(nombre, args);
    if (error) return `error:${error.message}`;
    return String(data);
  }

  return {
    async cargar() {
      const { data, error } = await supabase
        .from("carta")
        .select("categorias, zonas, avisos_pausados_hasta, actualizado_en")
        .eq("id", 1)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return (data as CartaGuardada | null) ?? null;
    },

    suscribir(alCambiar) {
      const canal = supabase
        .channel("carta-en-vivo")
        .on("postgres_changes", { event: "*", schema: "public", table: "carta" }, (cambio) => {
          const fila = cambio.new as Partial<CartaGuardada> | undefined;
          if (fila?.categorias && fila.actualizado_en) {
            alCambiar({
              categorias: fila.categorias as Categoria[],
              zonas: fila.zonas ?? [],
              avisos_pausados_hasta: fila.avisos_pausados_hasta ?? null,
              actualizado_en: fila.actualizado_en,
            });
          }
        })
        .subscribe();
      return () => {
        supabase.removeChannel(canal);
      };
    },

    async tienePin() {
      const { data, error } = await supabase.rpc("tiene_pin");
      if (error) throw new Error(error.message);
      return data === true;
    },
    crearPin: (pin) => rpc("crear_pin", { p_pin: pin }),
    verificarPin: (pin) => rpc("verificar_pin", { p_pin: pin }),
    cambiarPin: (actual, nuevo) => rpc("cambiar_pin", { p_actual: actual, p_nuevo: nuevo }),
    guardar: (pin, categorias) => rpc("guardar_carta", { p_pin: pin, p_categorias: categorias }),
    guardarZonas: (pin, zonas) => rpc("guardar_zonas", { p_pin: pin, p_zonas: zonas }),
    pausarAvisos: (pin, minutos) => rpc("pausar_avisos", { p_pin: pin, p_minutos: minutos }),
  };
}
