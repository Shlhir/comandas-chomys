"use client";

import { nuevoId } from "@/lib/id";
import { useMemo, useState } from "react";
import { ajustes } from "@/data/ajustes";
import { opcionesPorCategoria, type Categoria, type Opcion } from "@/data/menu";
import { contarProductos, cuentaAbierta, formatoSoles, hora, totalLineas, totalPedidos } from "@/lib/formato";
import type { Linea, Pedido } from "@/lib/tipos";
import { Icono } from "../Icono";
import { Modal } from "../Modal";
import { ChipEstado } from "../ChipEstado";

type LineaBorrador = Linea & { uid: string; categoria: string };
type Borrador = { lineas: LineaBorrador[]; nota: string };

/** Pedidos a medio anotar de cada mesa: si la mesera sale y vuelve, no se pierden. */
const borradores = new Map<string, Borrador>();

type Props = {
  mesa: string;
  /** La carta actual (viene de Supabase y se actualiza sola). */
  carta: Categoria[];
  pedidos: Pedido[];
  alVolver: () => void;
  alEnviar: (lineas: Linea[], nota: string) => Promise<boolean>;
  alAnular: (id: string) => Promise<void>;
};

export function ArmarPedido({ mesa, carta, pedidos, alVolver, alEnviar, alAnular }: Props) {
  const categorias = useMemo(() => opcionesPorCategoria(carta), [carta]);
  const [borrador, setBorradorEstado] = useState<Borrador>(() => borradores.get(mesa) ?? { lineas: [], nota: "" });
  const [categoriaElegida, setCategoria] = useState<string | undefined>(undefined);
  // Si la categoría elegida desaparece de la carta, se muestra la primera.
  const categoria = categorias.some((c) => c.id === categoriaElegida) ? categoriaElegida : categorias[0]?.id;
  const [revisando, setRevisando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [porAnular, setPorAnular] = useState<Pedido | null>(null);

  const enviados = useMemo(() => pedidos.filter((p) => p.mesa === mesa && cuentaAbierta(p)), [pedidos, mesa]);
  const cuenta = totalPedidos(enviados);
  const { total, sinPrecio } = totalLineas(borrador.lineas);
  const cantidad = contarProductos(borrador.lineas);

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
      const nueva: LineaBorrador = { uid: nuevoId(), categoria: o.categoria, clave: o.clave, nombre: o.nombre, precio: o.precio, cantidad: 1, nota: "" };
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
    const lineas: Linea[] = borrador.lineas.map((l) => ({
      clave: l.clave,
      nombre: l.nombre,
      precio: l.precio,
      cantidad: l.cantidad,
      nota: l.nota.trim(),
    }));
    const ok = await alEnviar(lineas, borrador.nota.trim());
    setEnviando(false);
    if (ok) {
      borradores.delete(mesa);
      setRevisando(false);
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

      {enviados.length > 0 && (
        <section aria-label="Ya enviado a cocina" className="mt-3 rounded-3xl bg-papel p-3 shadow-sm">
          <h2 className="px-1 text-sm font-semibold text-tierra-suave">Ya enviado a cocina</h2>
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
                {p.estado === "pendiente" && (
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
                  <Icono nombre="enviar" /> {enviando ? "Enviando…" : "Enviar a cocina"}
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
          <label htmlFor="nota-general" className="mt-5 block text-sm font-semibold text-tierra-suave">
            Nota para cocina (opcional)
          </label>
          <textarea
            id="nota-general"
            value={borrador.nota}
            onChange={(e) => setBorrador((b) => ({ ...b, nota: e.target.value.slice(0, 300) }))}
            rows={2}
            placeholder="Ej.: traer primero las bebidas"
            className="mt-1 w-full rounded-2xl border-2 border-linea bg-white px-3 py-2 outline-none focus:border-madera"
          />
        </Modal>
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
          <p>Cocina dejará de verlo y no se cobrará:</p>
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
