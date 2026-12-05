"use client";

import { useEffect, useState } from "react";
import type { Categoria, Producto } from "@/data/menu";
import { vaACocina } from "@/data/menu";
import { formatoSoles } from "@/lib/formato";
import { Icono } from "../Icono";

type Props = {
  /** La carta tal como está guardada ahora. */
  base: Categoria[];
  guardando: boolean;
  alGuardar: (categorias: Categoria[]) => void;
  /** Avisa si hay cambios sin guardar (para no perderlos al salir). */
  alCambiarPendiente?: (hay: boolean) => void;
};

function nuevoIdCorto(prefijo: string) {
  return `${prefijo}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** Revisa la carta antes de guardar. Devuelve la lista de problemas (vacía si todo está bien). */
export function problemasDeCarta(categorias: Categoria[]): string[] {
  const problemas: string[] = [];
  for (const c of categorias) {
    if (!c.nombre.trim()) problemas.push("Hay una categoría sin nombre.");
    for (const p of c.productos) {
      if (!p.nombre.trim()) problemas.push(`En «${c.nombre || "sin nombre"}» hay un producto sin nombre.`);
      const nombres = (p.variantes ?? []).map((v) => v.nombre.trim().toLowerCase());
      if (nombres.some((n) => !n)) problemas.push(`«${p.nombre}» tiene un tamaño sin nombre.`);
      if (new Set(nombres).size !== nombres.length) problemas.push(`«${p.nombre}» tiene dos tamaños con el mismo nombre.`);
    }
  }
  return [...new Set(problemas)];
}

/** Quita espacios sobrantes y datos vacíos antes de guardar. */
function limpiar(categorias: Categoria[]): Categoria[] {
  return categorias.map((c) => ({
    ...c,
    nombre: c.nombre.trim(),
    productos: c.productos.map((p) => {
      const limpio: Producto = { ...p, nombre: p.nombre.trim() };
      const incluye = p.incluye?.map((i) => i.trim()).filter(Boolean);
      if (incluye?.length) limpio.incluye = incluye;
      else delete limpio.incluye;
      if (p.variantes?.length) {
        limpio.variantes = p.variantes.map((v) => ({ ...v, nombre: v.nombre.trim() }));
        delete limpio.precio;
      } else {
        delete limpio.variantes;
        limpio.precio = p.precio ?? null;
      }
      return limpio;
    }),
  }));
}

export function EditorCarta({ base, guardando, alGuardar, alCambiarPendiente }: Props) {
  const [borrador, setBorrador] = useState<Categoria[]>(base);
  const [baseUsada, setBaseUsada] = useState(base);
  const [categoriaId, setCategoriaId] = useState(base[0]?.id);
  const [problemas, setProblemas] = useState<string[]>([]);
  const [otraVersion, setOtraVersion] = useState(false);

  const hayCambios = JSON.stringify(borrador) !== JSON.stringify(base);

  // Si alguien guarda la carta desde otro celular: si no hay cambios aquí, se
  // carga sola; si los hay, se avisa para no pisar nada sin querer.
  if (base !== baseUsada) {
    setBaseUsada(base);
    if (JSON.stringify(borrador) === JSON.stringify(baseUsada) || JSON.stringify(borrador) === JSON.stringify(base)) {
      setBorrador(base);
      setOtraVersion(false);
    } else {
      setOtraVersion(true);
    }
  }

  useEffect(() => {
    alCambiarPendiente?.(hayCambios);
  }, [hayCambios, alCambiarPendiente]);

  /** Cambia el borrador sobre una copia (nada se guarda hasta tocar «Guardar»). */
  function cambiar(fn: (c: Categoria[]) => void) {
    setProblemas([]);
    setBorrador((actual) => {
      const copia = structuredClone(actual);
      fn(copia);
      return copia;
    });
  }

  const indice = Math.max(
    0,
    borrador.findIndex((c) => c.id === categoriaId)
  );
  const categoria = borrador[indice];

  function guardar() {
    const lista = problemasDeCarta(borrador);
    setProblemas(lista);
    if (lista.length === 0) alGuardar(limpiar(borrador));
  }

  function nuevaCategoria() {
    const id = nuevoIdCorto("c");
    cambiar((c) => c.push({ id, nombre: "Nueva categoría", productos: [] }));
    setCategoriaId(id);
  }

  return (
    <main className="mx-auto max-w-3xl px-3 pt-4 pb-36 sm:px-5">
      <p className="rounded-2xl bg-papel px-4 py-3 text-sm text-tierra-suave shadow-sm">
        Cambia lo que necesites y toca <strong className="text-tierra">Guardar</strong>. Hasta entonces nada cambia para las
        meseras. Un precio vacío significa «precio por confirmar».
      </p>

      {otraVersion && (
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl bg-brasa-clara px-4 py-3 text-sm text-brasa">
          <span className="flex-1">Alguien más guardó la carta mientras editabas.</span>
          <button
            type="button"
            onClick={() => {
              setBorrador(base);
              setOtraVersion(false);
            }}
            className="min-h-10 rounded-xl bg-brasa px-3 font-semibold text-white"
          >
            Ver la nueva (pierdo mis cambios)
          </button>
        </div>
      )}

      <div role="tablist" aria-label="Categorías" className="sin-scroll -mx-3 mt-4 flex gap-2 overflow-x-auto px-3 pb-1">
        {borrador.map((c) => (
          <button
            key={c.id}
            role="tab"
            type="button"
            aria-selected={c.id === categoria?.id}
            onClick={() => setCategoriaId(c.id)}
            className={`min-h-11 shrink-0 rounded-full px-5 font-semibold transition ${
              c.id === categoria?.id ? "bg-madera text-maiz shadow" : "bg-papel text-tierra-suave"
            } ${c.visible === false ? "line-through opacity-70" : ""}`}
          >
            {c.nombre || "Sin nombre"}
          </button>
        ))}
        <button
          type="button"
          onClick={nuevaCategoria}
          className="flex min-h-11 shrink-0 items-center gap-1 rounded-full border-2 border-dashed border-madera/40 px-4 font-semibold text-madera"
        >
          <Icono nombre="mas" className="size-4" /> Categoría
        </button>
      </div>

      {categoria && (
        <section role="tabpanel" aria-label={categoria.nombre} className="mt-4">
          <div className="flex flex-wrap items-end gap-3 rounded-3xl bg-madera-oscura p-4 text-maiz">
            <label className="min-w-0 flex-1">
              <span className="text-xs font-semibold tracking-wide uppercase opacity-80">Nombre de la categoría</span>
              <input
                value={categoria.nombre}
                onChange={(e) => cambiar((c) => void (c[indice].nombre = e.target.value.slice(0, 40)))}
                className="letrero mt-1 h-12 w-full rounded-xl bg-white/10 px-3 text-2xl text-pollito outline-none focus:bg-white/20"
              />
            </label>
            <Interruptor
              etiqueta="Visible para meseras"
              activo={categoria.visible !== false}
              oscuro
              alCambiar={(v) => cambiar((c) => void (c[indice].visible = v))}
            />
            <Interruptor
              etiqueta="Se prepara en cocina"
              activo={vaACocina(categoria)}
              oscuro
              alCambiar={(v) => cambiar((c) => void (c[indice].cocina = v))}
            />
            <button
              type="button"
              onClick={() => {
                cambiar((c) => void c.splice(indice, 1));
                setCategoriaId(borrador[indice === 0 ? 1 : 0]?.id);
              }}
              className="flex min-h-11 items-center gap-1 rounded-xl px-3 text-sm font-semibold text-brasa-clara hover:bg-white/10"
            >
              <Icono nombre="basura" className="size-4" /> Borrar categoría
            </button>
          </div>

          <ul className="mt-3 space-y-3">
            {categoria.productos.map((p, pi) => (
              <TarjetaProducto
                key={p.id}
                producto={p}
                alCambiar={(fn) => cambiar((c) => fn(c[indice].productos[pi]))}
                alBorrar={() => cambiar((c) => void c[indice].productos.splice(pi, 1))}
              />
            ))}
          </ul>
          {categoria.productos.length === 0 && (
            <p className="mt-3 rounded-2xl border-2 border-dashed border-linea py-6 text-center text-tierra-suave">
              Esta categoría todavía no tiene productos.
            </p>
          )}
          <button
            type="button"
            onClick={() =>
              cambiar((c) => void c[indice].productos.push({ id: nuevoIdCorto("p"), nombre: "", precio: null }))
            }
            className="mt-3 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-madera/50 font-semibold text-madera hover:bg-papel"
          >
            <Icono nombre="mas" /> Agregar producto
          </button>
        </section>
      )}

      {(hayCambios || problemas.length > 0) && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t-4 border-madera bg-papel px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgb(0_0_0/0.12)]">
          <div className="mx-auto max-w-3xl">
            {problemas.length > 0 && (
              <ul className="mb-2 list-inside list-disc text-sm text-brasa" aria-live="assertive">
                {problemas.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            )}
            <div className="flex items-center gap-3">
              <p className="hidden flex-1 text-sm font-semibold text-tierra-suave sm:block">Tienes cambios sin guardar</p>
              <button
                type="button"
                onClick={() => {
                  setBorrador(base);
                  setProblemas([]);
                }}
                className="boton flex-1 bg-maiz text-tierra sm:flex-none"
              >
                Descartar
              </button>
              <button
                type="button"
                onClick={guardar}
                disabled={guardando || !hayCambios}
                className="boton flex-[2] bg-hoja text-lg text-white sm:flex-none sm:px-8"
              >
                <Icono nombre="check" /> {guardando ? "Guardando…" : "Guardar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function TarjetaProducto({
  producto: p,
  alCambiar,
  alBorrar,
}: {
  producto: Producto;
  alCambiar: (fn: (p: Producto) => void) => void;
  alBorrar: () => void;
}) {
  const agotado = p.disponible === false;
  const oculto = p.visible === false;
  const tieneTamanos = (p.variantes?.length ?? 0) > 0;

  return (
    <li
      className={`rounded-3xl border-2 bg-papel p-4 shadow-sm transition ${
        agotado ? "border-brasa/40" : oculto ? "border-dashed border-linea opacity-75" : "border-linea"
      }`}
    >
      <div className="flex items-start gap-2">
        <label className="min-w-0 flex-1">
          <span className="sr-only">Nombre del producto</span>
          <input
            value={p.nombre}
            onChange={(e) => alCambiar((x) => void (x.nombre = e.target.value.slice(0, 60)))}
            placeholder="Nombre del producto"
            autoFocus={!p.nombre}
            className="h-12 w-full rounded-xl border-2 border-transparent bg-maiz px-3 text-lg font-semibold outline-none focus:border-madera"
          />
        </label>
        <button
          type="button"
          onClick={alBorrar}
          className="grid size-12 shrink-0 place-items-center rounded-xl text-brasa hover:bg-brasa-clara"
          aria-label={`Borrar ${p.nombre || "producto"}`}
        >
          <Icono nombre="basura" />
        </button>
      </div>

      <div className="mt-2 flex flex-wrap gap-2">
        <Interruptor etiqueta="Agotado" activo={agotado} peligro alCambiar={(v) => alCambiar((x) => void (x.disponible = !v))} />
        <Interruptor etiqueta="Oculto" activo={oculto} alCambiar={(v) => alCambiar((x) => void (x.visible = !v))} />
      </div>

      {tieneTamanos ? (
        <div className="mt-3">
          <p className="text-xs font-semibold tracking-wide text-tierra-suave uppercase">Tamaños y precios</p>
          <ul className="mt-1 space-y-2">
            {p.variantes!.map((v, vi) => (
              <li key={vi} className="flex flex-wrap items-center gap-2 rounded-2xl bg-maiz p-2 sm:flex-nowrap">
                <input
                  value={v.nombre}
                  onChange={(e) => alCambiar((x) => void (x.variantes![vi].nombre = e.target.value.slice(0, 40)))}
                  placeholder="Ej.: 1/4 de pollo"
                  aria-label="Nombre del tamaño"
                  className="h-11 min-w-0 flex-1 basis-40 rounded-xl border border-linea bg-white px-3 outline-none focus:border-madera"
                />
                <CampoPrecio valor={v.precio} alCambiar={(n) => alCambiar((x) => void (x.variantes![vi].precio = n))} />
                <button
                  type="button"
                  aria-pressed={v.disponible === false}
                  onClick={() => alCambiar((x) => void (x.variantes![vi].disponible = v.disponible === false ? true : false))}
                  className={`min-h-11 w-24 shrink-0 rounded-xl text-sm font-semibold ${
                    v.disponible === false ? "bg-brasa text-white" : "bg-white text-tierra-suave"
                  }`}
                >
                  {v.disponible === false ? "Agotado" : "Disponible"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    alCambiar((x) => {
                      const quitado = x.variantes!.splice(vi, 1)[0];
                      if (x.variantes!.length === 0) {
                        delete x.variantes;
                        x.precio = quitado?.precio ?? null;
                      }
                    })
                  }
                  className="grid size-11 place-items-center rounded-xl text-tierra-suave hover:bg-white"
                  aria-label={`Quitar tamaño ${v.nombre}`}
                >
                  <Icono nombre="cerrar" className="size-4" />
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => alCambiar((x) => void x.variantes!.push({ nombre: "", precio: null }))}
            className="mt-2 flex min-h-11 items-center gap-1 rounded-xl px-2 text-sm font-semibold text-madera hover:bg-maiz"
          >
            <Icono nombre="mas" className="size-4" /> Agregar tamaño
          </button>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <span className="text-sm font-semibold text-tierra-suave">Precio</span>
          <CampoPrecio valor={p.precio ?? null} alCambiar={(n) => alCambiar((x) => void (x.precio = n))} />
          <button
            type="button"
            onClick={() =>
              alCambiar((x) => {
                x.variantes = [{ nombre: x.nombre || "Tamaño 1", precio: x.precio ?? null }];
                delete x.precio;
              })
            }
            className="min-h-11 rounded-xl px-2 text-sm font-semibold text-madera underline"
          >
            Tiene varios tamaños
          </button>
        </div>
      )}

      <details className="mt-3" open={Boolean(p.incluye?.length)}>
        <summary className="min-h-8 cursor-pointer text-sm font-semibold text-tierra-suave">Qué incluye (opcional)</summary>
        <textarea
          value={(p.incluye ?? []).join("\n")}
          onChange={(e) => alCambiar((x) => void (x.incluye = e.target.value.split("\n").slice(0, 10)))}
          rows={3}
          placeholder={"Una cosa por línea, ej.:\n1/2 pollo a la brasa\nGaseosa de 600 ml"}
          className="mt-1 w-full rounded-xl border border-linea bg-white px-3 py-2 text-sm outline-none focus:border-madera"
        />
      </details>
    </li>
  );
}

/** Interruptor encendido/apagado accesible. */
function Interruptor({
  etiqueta,
  activo,
  alCambiar,
  peligro = false,
  oscuro = false,
}: {
  etiqueta: string;
  activo: boolean;
  alCambiar: (v: boolean) => void;
  peligro?: boolean;
  oscuro?: boolean;
}) {
  const fondo = activo ? (peligro ? "bg-brasa" : "bg-hoja") : oscuro ? "bg-white/25" : "bg-linea";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      onClick={() => alCambiar(!activo)}
      className={`flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold ${oscuro ? "text-maiz" : "text-tierra"}`}
    >
      <span className={`relative h-6 w-11 rounded-full transition ${fondo}`}>
        <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${activo ? "left-[1.375rem]" : "left-0.5"}`} />
      </span>
      {etiqueta}
    </button>
  );
}

function aTexto(n: number | null) {
  return n === null ? "" : String(n);
}

function leerPrecio(texto: string): number | null | "invalido" {
  const t = texto.trim().replace(",", ".");
  if (!t) return null;
  if (!/^\d{1,4}(\.\d{1,2})?$/.test(t)) return "invalido";
  return Number(t);
}

/** Campo de precio en soles: acepta coma o punto; vacío = precio por confirmar. */
function CampoPrecio({ valor, alCambiar }: { valor: number | null; alCambiar: (n: number | null) => void }) {
  const [texto, setTexto] = useState(aTexto(valor));
  const [previo, setPrevio] = useState(valor);
  if (valor !== previo) {
    setPrevio(valor);
    if (leerPrecio(texto) !== valor) setTexto(aTexto(valor));
  }
  const invalido = leerPrecio(texto) === "invalido";

  return (
    <label className="flex items-center gap-1">
      <span className="text-sm font-semibold text-tierra-suave">S/</span>
      <input
        value={texto}
        inputMode="decimal"
        placeholder="—"
        aria-label="Precio en soles"
        aria-invalid={invalido}
        title={valor === null ? "Precio por confirmar" : formatoSoles(valor)}
        onChange={(e) => {
          setTexto(e.target.value);
          const n = leerPrecio(e.target.value);
          if (n !== "invalido") alCambiar(n);
        }}
        onBlur={() => {
          if (invalido) setTexto(aTexto(valor));
        }}
        className={`cifras h-11 w-24 rounded-xl border-2 bg-white px-3 text-right text-lg font-semibold outline-none ${
          invalido ? "border-brasa" : "border-linea focus:border-madera"
        }`}
      />
    </label>
  );
}
