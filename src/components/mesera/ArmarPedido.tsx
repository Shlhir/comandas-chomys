"use client";

import { nuevoId } from "@/lib/id";
import { useMemo, useState } from "react";
import { ajustes } from "@/data/ajustes";
import { opcionesPorCategoria, type Categoria, type Opcion } from "@/data/menu";
import type { Zona } from "@/lib/carta";
import {
  CLAVE_ENVIO,
  clienteDeMesa,
  contarProductos,
  cuentaAbierta,
  esDelivery,
  esParaLlevar,
  esSoloBebidas,
  formatoSoles,
  hora,
  numeroDeMesa,
  totalLineas,
  totalPedidos,
} from "@/lib/formato";
import { datosCompletos, textoPago } from "@/lib/delivery";
import type { Delivery, Linea, Pedido } from "@/lib/tipos";
import { FormularioDelivery } from "../delivery/FormularioDelivery";
import { Icono } from "../Icono";
import { Modal } from "../Modal";
import { ChipEstado } from "../ChipEstado";

type LineaBorrador = Linea & { uid: string; categoria: string; cocina: boolean };

/**
 * Lo que se manda al tocar "Enviar":
 * - cocina: lo que cocina tiene que preparar (o empacar, si es para llevar).
 * - directas: bebidas de una mesa, que solo se suman a la cuenta.
 */
export type Envio = { cocina: Linea[]; directas: Linea[]; nota: string; /** Nombre del cliente para llevar (opcional). */ cliente: string };
/** ok | error (no se guardó nada) | parcial (cocina sí, bebidas no). */
export type ResultadoEnvio = "ok" | "error" | "parcial";
type Borrador = { lineas: LineaBorrador[]; nota: string };

/** Pedidos a medio anotar de cada mesa: si la mesera sale y vuelve, no se pierden. */
const borradores = new Map<string, Borrador>();

/** Si la mesa cambia de nombre (se puso el nombre del cliente), su borrador la sigue. */
export function moverBorrador(de: string, a: string) {
  const b = borradores.get(de);
  if (!b || de === a) return;
  borradores.set(a, b);
  borradores.delete(de);
}

type Props = {
  mesa: string;
  /** La carta actual (viene de Supabase y se actualiza sola). */
  carta: Categoria[];
  pedidos: Pedido[];
  /** Datos del cliente si es un delivery. */
  delivery?: Delivery | null;
  zonas: Zona[];
  /** Guarda los datos del cliente de un delivery (antes o después de enviar). */
  alGuardarDatos: (d: Delivery) => Promise<void>;
  /** Pone o cambia el nombre del cliente de un pedido para llevar. */
  alPonerNombre: (nombre: string) => Promise<void>;
  alVolver: () => void;
  alEnviar: (envio: Envio) => Promise<ResultadoEnvio>;
  alAnular: (id: string) => Promise<void>;
};

export function ArmarPedido({ mesa, carta, pedidos, delivery, zonas, alGuardarDatos, alPonerNombre, alVolver, alEnviar, alAnular }: Props) {
  const categorias = useMemo(() => opcionesPorCategoria(carta), [carta]);
  const [borrador, setBorradorEstado] = useState<Borrador>(() => borradores.get(mesa) ?? { lineas: [], nota: "" });
  const [categoriaElegida, setCategoria] = useState<string | undefined>(undefined);
  // Si la categoría elegida desaparece de la carta, se muestra la primera.
  const categoria = categorias.some((c) => c.id === categoriaElegida) ? categoriaElegida : categorias[0]?.id;
  const [revisando, setRevisando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [porAnular, setPorAnular] = useState<Pedido | null>(null);
  const [editandoDatos, setEditandoDatos] = useState(false);
  const [editandoNombre, setEditandoNombre] = useState(false);
  const [cliente, setCliente] = useState(() => clienteDeMesa(mesa));

  const enviados = useMemo(() => pedidos.filter((p) => p.mesa === mesa && cuentaAbierta(p)), [pedidos, mesa]);
  const cuenta = totalPedidos(enviados);
  const { total, sinPrecio } = totalLineas(borrador.lineas);
  const cantidad = contarProductos(borrador.lineas);
  const llevar = esParaLlevar(mesa);
  /** Para llevar (no delivery) con número del día: el nombre del cliente es opcional. */
  const llevarConNumero = llevar && !esDelivery(mesa) && numeroDeMesa(mesa) !== null;
  const yaTieneEnvio = enviados.some((p) => p.lineas.some((l) => l.clave === CLAVE_ENVIO));
  const hayBebidas = borrador.lineas.some((l) => !l.cocina);
  // En mesa, si todo son bebidas, no se avisa a cocina: solo se suma a la cuenta.
  const soloCuenta = !llevar && borrador.lineas.length > 0 && !borrador.lineas.some((l) => l.cocina);

  function setBorrador(cambio: (b: Borrador) => Borrador) {
    setBorradorEstado((b) => {
      const nuevo = cambio(b);
      borradores.set(mesa, nuevo);
      return nuevo;
    });
  }

  function agregar(o: Opcion) {
    setBorrador((b) => {
      const i = b.lineas.findIndex((l) => l.clave === o.clave && l.nota === "");
      if (i >= 0) {
        const lineas = [...b.lineas];
        lineas[i] = { ...lineas[i], cantidad: lineas[i].cantidad + 1 };
        return { ...b, lineas };
      }
      const nueva: LineaBorrador = {
        uid: nuevoId(),
        categoria: o.categoria,
        cocina: o.cocina,
        clave: o.clave,
        nombre: o.nombre,
        precio: o.precio,
        cantidad: 1,
        nota: "",
      };
      return { ...b, lineas: [...b.lineas, nueva] };
    });
  }

  function cambiarLinea(uid: string, cambio: Partial<Linea>) {
    setBorrador((b) => ({
      ...b,
      lineas: b.lineas
        .map((l) => (l.uid === uid ? { ...l, ...cambio } : l))
        .filter((l) => l.cantidad > 0),
    }));
  }

  async function enviar() {
    if (!borrador.lineas.length || enviando) return;
    setEnviando(true);
    const aLinea = (l: LineaBorrador): Linea => ({
      clave: l.clave,
      nombre: l.nombre,
      precio: l.precio,
      cantidad: l.cantidad,
      nota: l.nota.trim(),
      ...(l.cocina ? {} : { cocina: false }),
    });
    // Para llevar todo va a cocina (las bebidas, para empacar). En mesa, las bebidas van aparte.
    const deCocina = llevar ? borrador.lineas : borrador.lineas.filter((l) => l.cocina);
    const directas = llevar ? [] : borrador.lineas.filter((l) => !l.cocina);
    const resultado = await alEnviar({
      cocina: deCocina.map(aLinea),
      directas: directas.map(aLinea),
      nota: borrador.nota.trim(),
      cliente: cliente.trim(),
    });
    setEnviando(false);
    if (resultado === "ok") {
      borradores.delete(mesa);
      setRevisando(false);
    } else if (resultado === "parcial") {
      // Cocina ya lo recibió: en el borrador quedan solo las bebidas, para reintentar.
      setBorrador(() => ({ lineas: directas, nota: "" }));
    }
  }

  const enBorrador = (clave: string) =>
    borrador.lineas.filter((l) => l.clave === clave).reduce((n, l) => n + l.cantidad, 0);

  const opciones = categorias.find((c) => c.id === categoria)?.opciones ?? [];

  return (
    <main className="mx-auto max-w-7xl px-3 pt-3 sm:px-5">
      <div className="flex items-center gap-3">
        <button type="button" onClick={alVolver} className="boton min-h-11 bg-papel pl-2 text-tierra">
          <Icono nombre="flecha" /> Mesas
        </button>
        {enviados.length > 0 && (
          <p className="ml-auto text-right text-sm leading-tight text-tierra-suave">
            Cuenta de la mesa
            <strong className="cifras block text-lg text-tierra">{formatoSoles(cuenta.total)}</strong>
          </p>
        )}
      </div>

      {delivery && (
        <button
          type="button"
          onClick={() => setEditandoDatos(true)}
          aria-label="Datos del cliente: tocar para llenar o cambiar"
          className={`mt-3 flex w-full gap-3 rounded-3xl p-3 text-left shadow-sm transition active:scale-[0.99] ${
            datosCompletos(delivery) ? "bg-tierra text-maiz" : "border-2 border-brasa bg-brasa-clara text-tierra"
          }`}
        >
          <Icono nombre="moto" className={`mt-0.5 size-6 shrink-0 ${datosCompletos(delivery) ? "text-pollito" : "text-brasa"}`} />
          <div className="min-w-0 flex-1 text-sm">
            {!datosCompletos(delivery) && <p className="font-bold text-brasa">Faltan datos del cliente · toca para llenarlos</p>}
            {(delivery.cliente || delivery.telefono) && (
              <p className="font-semibold">{[delivery.cliente, delivery.telefono].filter(Boolean).join(" · ")}</p>
            )}
            {delivery.direccion && (
              <p className="opacity-85">
                {delivery.direccion}
                {delivery.referencia && ` (${delivery.referencia})`}
              </p>
            )}
            {delivery.zona && (
              <p className="mt-1 opacity-85">
                {delivery.zona} · envío {formatoSoles(delivery.envio)} · {textoPago[delivery.pago]}
                {delivery.pago === "efectivo" && delivery.paga_con !== null && ` con ${formatoSoles(delivery.paga_con)}`}
              </p>
            )}
          </div>
          <span className="self-center text-xs font-semibold underline opacity-80">{datosCompletos(delivery) ? "Cambiar" : "Llenar"}</span>
        </button>
      )}

      {llevarConNumero && (
        <div className="mt-3 flex items-center gap-3 rounded-3xl bg-papel p-3 shadow-sm">
          <Icono nombre="bolsa" className="size-6 shrink-0 text-madera" />
          <p className="min-w-0 flex-1 text-sm">
            <span className="text-tierra-suave">Cliente: </span>
            <strong>{clienteDeMesa(mesa) || "sin nombre"}</strong>
          </p>
          <button type="button" onClick={() => setEditandoNombre(true)} className="min-h-11 shrink-0 rounded-xl px-2 text-sm font-semibold text-madera underline">
            {clienteDeMesa(mesa) ? "Cambiar" : "Poner nombre"}
          </button>
        </div>
      )}

      {enviados.length > 0 && (
        <section aria-label="Ya pedido" className="mt-3 rounded-3xl bg-papel p-3 shadow-sm">
          <h2 className="px-1 text-sm font-semibold text-tierra-suave">Ya pedido</h2>
          <ul className="mt-2 divide-y divide-linea">
            {enviados.map((p) => (
              <li key={p.id} className="flex items-start gap-2 py-2">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="cifras font-semibold">#{p.numero}</span>
                    <span className="text-tierra-suave">{hora(p.creado_en)}</span>
                    <ChipEstado estado={p.estado} />
                  </p>
                  <p className="mt-0.5 truncate text-sm">{p.lineas.map((l) => `${l.cantidad}× ${l.nombre}`).join(", ")}</p>
                </div>
                {(p.estado === "pendiente" || (p.estado === "entregado" && esSoloBebidas(p))) && (
                  <button
                    type="button"
                    onClick={() => setPorAnular(p)}
                    className="min-h-11 shrink-0 rounded-xl px-2 text-sm font-semibold text-brasa hover:bg-brasa-clara"
                  >
                    Anular
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <h2 className="letrero mt-5 text-2xl text-madera-oscura">Agregar productos</h2>
      <div role="tablist" aria-label="Categorías" className="sin-scroll -mx-3 mt-2 flex gap-2 overflow-x-auto px-3 pb-1">
        {categorias.map((c) => (
          <button
            key={c.id}
            role="tab"
            type="button"
            aria-selected={c.id === categoria}
            onClick={() => setCategoria(c.id)}
            className={`min-h-11 shrink-0 rounded-full px-5 font-semibold transition ${
              c.id === categoria ? "bg-madera text-maiz shadow" : "bg-papel text-tierra-suave"
            }`}
          >
            {c.nombre}
          </button>
        ))}
      </div>

      <div role="tabpanel" className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {opciones.map((o) => {
          const n = enBorrador(o.clave);
          return (
            <button
              key={o.clave}
              type="button"
              disabled={!o.disponible}
              onClick={() => agregar(o)}
              className={`relative flex min-h-24 flex-col items-start justify-between rounded-2xl border-2 border-b-[5px] p-3 text-left transition active:translate-y-0.5 active:border-b-2 disabled:opacity-50 ${
                n > 0 ? "border-madera bg-pollito-claro" : "border-linea bg-papel"
              }`}
            >
              <span className={`pr-7 leading-tight font-semibold ${o.disponible ? "" : "line-through"}`}>{o.nombre}</span>
              {o.detalle && <span className="mt-1 line-clamp-2 text-xs text-tierra-suave">{o.detalle}</span>}
              <span className="cifras mt-2 text-sm font-semibold text-madera">
                {!o.disponible ? "Agotado" : o.precio === null ? "Precio por confirmar" : formatoSoles(o.precio)}
              </span>
              {n > 0 && (
                <span className="animate-entrar cifras absolute top-2 right-2 grid size-7 place-items-center rounded-full bg-madera text-sm font-bold text-maiz">
                  {n}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {cantidad > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-maiz via-maiz/95 px-3 pt-6 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => setRevisando(true)}
            className="boton animate-subir mx-auto flex h-16 w-full max-w-xl justify-between bg-madera px-5 text-lg text-maiz"
          >
            <span className="flex items-center gap-2">
              <span className="cifras grid size-8 place-items-center rounded-full bg-pollito text-tierra">{cantidad}</span>
              Revisar y enviar
            </span>
            <span className="cifras">{formatoSoles(total)}</span>
          </button>
        </div>
      )}

      {revisando && (
        <Modal
          titulo={`Pedido · ${mesa}`}
          alCerrar={() => setRevisando(false)}
          ancho="lg"
          pie={
            <>
              {hayBebidas && !soloCuenta && (
                <p className="mb-2 text-sm text-tierra-suave">
                  {llevar
                    ? "Para llevar: cocina verá las bebidas para empacarlas."
                    : "Las bebidas se suman a la cuenta sin pasar por cocina."}
                </p>
              )}
              {delivery && delivery.zona && !yaTieneEnvio && (
                <p className="mb-2 text-sm text-tierra-suave">
                  Se suma el envío ({delivery.zona}): <strong className="cifras">{formatoSoles(delivery.envio)}</strong>
                </p>
              )}
              {delivery && !datosCompletos(delivery) && (
                <p className="mb-2 text-sm font-semibold text-brasa">
                  Faltan datos del cliente: cocina igual lo recibe. Complétalos antes de que salga el repartidor.
                </p>
              )}
              {llevarConNumero && (
                <label className="mb-3 block text-sm font-semibold text-tierra-suave">
                  Nombre del cliente (opcional)
                  <input
                    value={cliente}
                    onChange={(e) => setCliente(e.target.value.slice(0, 30))}
                    autoCapitalize="words"
                    maxLength={30}
                    placeholder={`Si no lo dice, queda como #${numeroDeMesa(mesa)}`}
                    className="mt-1 h-12 w-full rounded-xl border-2 border-linea bg-white px-3 text-base font-normal text-tierra outline-none focus:border-madera"
                  />
                </label>
              )}
              {sinPrecio > 0 && (
                <p className="mb-2 text-sm text-brasa">
                  {sinPrecio} producto(s) sin precio en el sistema: la caja los cobrará aparte.
                </p>
              )}
              <button
                type="button"
                onClick={enviar}
                disabled={enviando || !borrador.lineas.length}
                className="boton h-16 w-full justify-between bg-hoja px-5 text-lg text-white"
              >
                <span className="flex items-center gap-2">
                  <Icono nombre={soloCuenta ? "mas" : "enviar"} />{" "}
                  {enviando ? "Enviando…" : soloCuenta ? "Agregar a la cuenta" : "Enviar a cocina"}
                </span>
                <span className="cifras">{formatoSoles(total)}</span>
              </button>
            </>
          }
        >
          {borrador.lineas.length === 0 ? (
            <p className="py-6 text-center text-tierra-suave">No hay productos. Cierra esta ventana para agregar.</p>
          ) : (
            <ul className="space-y-3">
              {borrador.lineas.map((l) => (
                <LineaEditable key={l.uid} linea={l} alCambiar={(c) => cambiarLinea(l.uid, c)} />
              ))}
            </ul>
          )}
          {!soloCuenta && (
            <>
              <label htmlFor="nota-general" className="mt-5 block text-sm font-semibold text-tierra-suave">
                Nota para cocina (opcional)
              </label>
              <textarea
                id="nota-general"
                value={borrador.nota}
                onChange={(e) => setBorrador((b) => ({ ...b, nota: e.target.value.slice(0, 300) }))}
                rows={2}
                placeholder="Ej.: una presa bien dorada"
                className="mt-1 w-full rounded-2xl border-2 border-linea bg-white px-3 py-2 outline-none focus:border-madera"
              />
            </>
          )}
        </Modal>
      )}

      {editandoDatos && delivery && (
        <FormularioDelivery
          zonas={zonas}
          inicial={delivery}
          alCerrar={() => setEditandoDatos(false)}
          alGuardar={async (d) => {
            setEditandoDatos(false);
            await alGuardarDatos(d);
          }}
        />
      )}

      {editandoNombre && (
        <NombreCliente
          actual={clienteDeMesa(mesa)}
          numero={numeroDeMesa(mesa) ?? 0}
          alCerrar={() => setEditandoNombre(false)}
          alGuardar={async (n) => {
            setEditandoNombre(false);
            await alPonerNombre(n);
          }}
        />
      )}

      {porAnular && (
        <Modal
          titulo={`¿Anular #${porAnular.numero}?`}
          alCerrar={() => setPorAnular(null)}
          pie={
            <div className="flex gap-3">
              <button type="button" onClick={() => setPorAnular(null)} className="boton flex-1 bg-maiz text-tierra">
                No
              </button>
              <button
                type="button"
                onClick={async () => {
                  await alAnular(porAnular.id);
                  setPorAnular(null);
                }}
                className="boton flex-1 bg-brasa text-white"
              >
                Sí, anular
              </button>
            </div>
          }
        >
          <p>{esSoloBebidas(porAnular) ? "Se quitará de la cuenta de la mesa:" : "Cocina dejará de verlo y no se cobrará:"}</p>
          <p className="mt-2 font-semibold">{porAnular.lineas.map((l) => `${l.cantidad}× ${l.nombre}`).join(", ")}</p>
        </Modal>
      )}
    </main>
  );
}

/** Una línea del pedido con botones − / + y notas rápidas ("Pecho", "Sin ensalada"…). */
function LineaEditable({ linea, alCambiar }: { linea: LineaBorrador; alCambiar: (c: Partial<Linea>) => void }) {
  const rapidas = ajustes.notasRapidas[linea.categoria] ?? ajustes.notasRapidas.otros ?? [];
  const partes = linea.nota ? linea.nota.split(", ") : [];
  const marcadas = partes.filter((p) => rapidas.includes(p));
  const resto = partes.filter((p) => !rapidas.includes(p)).join(", ");

  function componer(nuevasMarcadas: string[], nuevoResto: string) {
    alCambiar({ nota: [...nuevasMarcadas, nuevoResto].filter(Boolean).join(", ") });
  }

  return (
    <li className="rounded-2xl bg-maiz p-3">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="leading-tight font-semibold">{linea.nombre}</p>
          <p className="cifras text-sm text-tierra-suave">
            {linea.precio === null ? "Precio por confirmar" : formatoSoles(linea.precio * linea.cantidad)}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => alCambiar({ cantidad: linea.cantidad - 1 })}
            className="grid size-11 place-items-center rounded-full bg-papel text-madera shadow-sm active:scale-90"
            aria-label={linea.cantidad === 1 ? `Quitar ${linea.nombre}` : `Uno menos de ${linea.nombre}`}
          >
            <Icono nombre={linea.cantidad === 1 ? "basura" : "menos"} />
          </button>
          <span className="cifras w-8 text-center text-xl font-bold" aria-live="polite">
            {linea.cantidad}
          </span>
          <button
            type="button"
            onClick={() => alCambiar({ cantidad: Math.min(linea.cantidad + 1, 99) })}
            className="grid size-11 place-items-center rounded-full bg-madera text-maiz shadow-sm active:scale-90"
            aria-label={`Uno más de ${linea.nombre}`}
          >
            <Icono nombre="mas" />
          </button>
        </div>
      </div>
      <div className="sin-scroll -mx-3 mt-2 flex gap-1.5 overflow-x-auto px-3">
        {rapidas.map((n) => {
          const activa = marcadas.includes(n);
          return (
            <button
              key={n}
              type="button"
              aria-pressed={activa}
              onClick={() => componer(activa ? marcadas.filter((m) => m !== n) : [...marcadas, n], resto)}
              className={`min-h-9 shrink-0 rounded-full border px-3 text-sm transition ${
                activa ? "border-madera bg-madera text-maiz" : "border-linea bg-papel text-tierra-suave"
              }`}
            >
              {n}
            </button>
          );
        })}
      </div>
      <input
        value={resto}
        onChange={(e) => componer(marcadas, e.target.value.replace(/,\s/g, " ").slice(0, 80))}
        placeholder="Otra nota…"
        aria-label={`Nota para ${linea.nombre}`}
        className="mt-2 h-11 w-full rounded-xl border border-linea bg-papel px-3 text-sm outline-none focus:border-madera"
      />
    </li>
  );
}

/** Poner o cambiar el nombre del cliente de un pedido para llevar. */
function NombreCliente({ actual, numero, alCerrar, alGuardar }: { actual: string; numero: number; alCerrar: () => void; alGuardar: (nombre: string) => void }) {
  const [nombre, setNombre] = useState(actual);
  return (
    <Modal titulo={`Para llevar #${numero}`} alCerrar={alCerrar}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          alGuardar(nombre.trim().slice(0, 30));
        }}
      >
        <label htmlFor="nombre-cliente" className="block text-tierra-suave">
          Nombre del cliente (para llamarlo cuando esté listo):
        </label>
        <input
          id="nombre-cliente"
          autoFocus
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          autoCapitalize="words"
          maxLength={30}
          placeholder="Ej.: Sr. Ramos"
          className="mt-3 h-14 w-full rounded-2xl border-2 border-linea bg-white px-4 text-lg outline-none focus:border-madera"
        />
        <button type="submit" className="boton mt-4 w-full bg-madera text-lg text-maiz">
          Guardar
        </button>
      </form>
    </Modal>
  );
}
