import { nuevoId } from "../id";
import { cuentaAbierta } from "../formato";
import type { CambiosPedido, NuevoPedido, Pedido } from "../tipos";
import type { Almacen } from "./tipo";

/**
 * MODO DEMO: guarda los pedidos en el navegador (localStorage) y los comparte
 * entre pestañas del mismo dispositivo. Perfecto para probar abriendo
 * /mesera, /cocina y /caja en tres pestañas. No sincroniza entre celulares.
 */

const CLAVE = "comandas-chomys:pedidos";
const CLAVE_NUMERO = "comandas-chomys:numero";
const DOS_DIAS = 2 * 24 * 60 * 60 * 1000;

function leer(): Pedido[] {
  try {
    return JSON.parse(localStorage.getItem(CLAVE) ?? "[]") as Pedido[];
  } catch {
    return [];
  }
}

function guardar(pedidos: Pedido[]) {
  // Se borran solos los pedidos ya cerrados de hace más de dos días.
  const limite = Date.now() - DOS_DIAS;
  const vigentes = pedidos.filter((p) => cuentaAbierta(p) || new Date(p.creado_en).getTime() > limite);
  try {
    localStorage.setItem(CLAVE, JSON.stringify(vigentes));
  } catch {
    // Navegador sin almacenamiento (modo incógnito estricto): se sigue en memoria.
  }
}

function siguienteNumero(): number {
  try {
    const n = Number(localStorage.getItem(CLAVE_NUMERO) ?? "0") + 1;
    localStorage.setItem(CLAVE_NUMERO, String(n));
    return n;
  } catch {
    return Math.floor(Date.now() / 1000) % 10000;
  }
}

export function crearAlmacenDemo(): Almacen {
  const canal = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("comandas-chomys") : null;

  function avisar(p: Pedido) {
    canal?.postMessage(p);
  }

  function modificar(filtro: (p: Pedido) => boolean, cambios: CambiosPedido): Pedido[] {
    const ahora = new Date().toISOString();
    const cambiados: Pedido[] = [];
    const pedidos = leer().map((p) => {
      if (!filtro(p)) return p;
      const nuevo = { ...p, ...cambios, actualizado_en: ahora };
      cambiados.push(nuevo);
      return nuevo;
    });
    guardar(pedidos);
    cambiados.forEach(avisar);
    return cambiados;
  }

  return {
    modo: "demo",

    async cargar() {
      return leer();
    },

    suscribir(alCambiar, alConexion) {
      alConexion("conectado");
      const oir = (e: MessageEvent<Pedido>) => alCambiar(e.data);
      canal?.addEventListener("message", oir);
      return () => canal?.removeEventListener("message", oir);
    },

    async crear(nuevo: NuevoPedido) {
      const ahora = new Date().toISOString();
      const pedido: Pedido = {
        ...nuevo,
        id: nuevoId(),
        numero: siguienteNumero(),
        creado_en: ahora,
        actualizado_en: ahora,
        estado: nuevo.estado ?? "pendiente",
        pagado: false,
        pagado_en: null,
        metodo_pago: null,
      };
      guardar([...leer(), pedido]);
      avisar(pedido);
      return pedido;
    },

    async actualizar(id, cambios) {
      const [p] = modificar((p) => p.id === id, cambios);
      if (!p) throw new Error("No se encontró el pedido.");
      return p;
    },

    async subirFoto(foto) {
      // En modo demo la foto se guarda dentro del pedido, como texto.
      return await new Promise<string>((ok, mal) => {
        const lector = new FileReader();
        lector.onload = () => ok(String(lector.result));
        lector.onerror = () => mal(lector.error);
        lector.readAsDataURL(foto);
      });
    },

    async limpiarDeliveryAntiguo() {
      // El modo demo ya borra solo los pedidos cerrados de hace más de dos días.
      return 0;
    },

    async cobrarMesa(mesa, metodo) {
      return modificar((p) => p.mesa === mesa && cuentaAbierta(p), {
        pagado: true,
        pagado_en: new Date().toISOString(),
        metodo_pago: metodo,
      });
    },
  };
}
