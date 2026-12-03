"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { modoAlmacen, obtenerAlmacen } from "./almacen";
import type { CambiosPedido, EstadoConexion, NuevoPedido, Pedido } from "./tipos";

type AlCambiar = (nuevo: Pedido, anterior: Pedido | undefined) => void;

/** ¿El dato que llega es igual o más nuevo que el que ya tenemos? */
function esMasNuevo(entrante: Pedido, actual?: Pedido) {
  return !actual || tiempo(entrante.actualizado_en) >= tiempo(actual.actualizado_en);
}

function tiempo(iso: string) {
  return new Date(iso).getTime();
}

/**
 * Hook central: entrega la lista de pedidos siempre al día y las acciones
 * para crearlos o cambiarlos. Lo usan las tres pantallas.
 *
 * `alCambiar` se llama cuando OTRO dispositivo crea o cambia un pedido
 * (para sonar en cocina o avisar a la mesera).
 */
export function usePedidos(alCambiar?: AlCambiar) {
  const [mapa, setMapa] = useState<Map<string, Pedido>>(new Map());
  const [conexion, setConexion] = useState<EstadoConexion>("conectando");
  const [cargado, setCargado] = useState(false);
  const mapaRef = useRef(mapa);
  const alCambiarRef = useRef(alCambiar);

  useEffect(() => {
    alCambiarRef.current = alCambiar;
  });

  const aplicar = useCallback((lista: Pedido[], remoto: boolean) => {
    const actual = mapaRef.current;
    const siguiente = new Map(actual);
    for (const p of lista) {
      const anterior = actual.get(p.id);
      if (!esMasNuevo(p, anterior)) continue;
      siguiente.set(p.id, p);
      if (remoto) alCambiarRef.current?.(p, anterior);
    }
    mapaRef.current = siguiente;
    setMapa(siguiente);
  }, []);

  useEffect(() => {
    const almacen = obtenerAlmacen();
    let activo = true;
    let primeraVez = true;

    async function sincronizar() {
      try {
        const lista = await almacen.cargar();
        if (!activo) return;
        // Si algo cambió mientras no había señal, también se avisa (sonido, etc.).
        if (!primeraVez) {
          for (const p of lista) {
            const anterior = mapaRef.current.get(p.id);
            if (!anterior || tiempo(p.actualizado_en) > tiempo(anterior.actualizado_en)) alCambiarRef.current?.(p, anterior);
          }
        }
        primeraVez = false;
        // Reemplaza todo: así desaparecen los pedidos que ya no corresponden.
        const siguiente = new Map(lista.map((p) => [p.id, p]));
        mapaRef.current = siguiente;
        setMapa(siguiente);
        setCargado(true);
      } catch {
        if (activo) setConexion("sin-conexion");
      }
    }

    sincronizar();
    const dejar = almacen.suscribir(
      (p) => aplicar([p], true),
      (estado) => {
        setConexion(estado);
        // Al reconectar, recupera lo que pasó mientras no había señal.
        if (estado === "conectado") sincronizar();
      }
    );

    const alVolver = () => {
      if (document.visibilityState === "visible") sincronizar();
    };
    document.addEventListener("visibilitychange", alVolver);
    window.addEventListener("online", sincronizar);
    const intervalo = setInterval(sincronizar, 60_000);

    return () => {
      activo = false;
      dejar();
      document.removeEventListener("visibilitychange", alVolver);
      window.removeEventListener("online", sincronizar);
      clearInterval(intervalo);
    };
  }, [aplicar]);

  const crear = useCallback(
    async (nuevo: NuevoPedido) => {
      const p = await obtenerAlmacen().crear(nuevo);
      aplicar([p], false);
      return p;
    },
    [aplicar]
  );

  const actualizar = useCallback(
    async (id: string, cambios: CambiosPedido) => {
      const anterior = mapaRef.current.get(id);
      // Cambio inmediato en pantalla; si falla, se deshace.
      if (anterior) {
        const siguiente = new Map(mapaRef.current);
        siguiente.set(id, { ...anterior, ...cambios });
        mapaRef.current = siguiente;
        setMapa(siguiente);
      }
      try {
        const p = await obtenerAlmacen().actualizar(id, cambios);
        aplicar([p], false);
      } catch (e) {
        if (anterior) {
          const siguiente = new Map(mapaRef.current);
          siguiente.set(id, anterior);
          mapaRef.current = siguiente;
          setMapa(siguiente);
        }
        throw e;
      }
    },
    [aplicar]
  );

  const cobrarMesa = useCallback(
    async (mesa: string, metodo: string) => {
      const cambiados = await obtenerAlmacen().cobrarMesa(mesa, metodo);
      aplicar(cambiados, false);
      return cambiados;
    },
    [aplicar]
  );

  const pedidos = [...mapa.values()].sort((a, b) => a.numero - b.numero);

  return { pedidos, conexion, cargado, modo: modoAlmacen, crear, actualizar, cobrarMesa };
}

/** Un reloj que se actualiza solo (para los minutos de espera en cocina). */
export function useAhora(cadaMs = 15_000) {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now()), cadaMs);
    return () => clearInterval(t);
  }, [cadaMs]);
  return ahora;
}
