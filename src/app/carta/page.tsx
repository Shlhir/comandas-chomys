"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Avisos, useAvisos } from "@/components/Avisos";
import { Cabecera } from "@/components/Cabecera";
import { Icono } from "@/components/Icono";
import { Modal } from "@/components/Modal";
import { EditorCarta } from "@/components/carta/EditorCarta";
import { EditorZonas } from "@/components/carta/EditorZonas";
import { ajustes } from "@/data/ajustes";
import { TecladoPin } from "@/components/carta/TecladoPin";
import type { Categoria } from "@/data/menu";
import { modoAlmacen } from "@/lib/almacen";
import { mensajePin, obtenerCarta, useCarta, type Zona } from "@/lib/carta";
import { enPausa } from "@/components/FranjaPausa";
import { hora } from "@/lib/formato";
import { useAhora } from "@/lib/usePedidos";

/** La hora (ISO) dentro de tantos minutos. */
function dentroDe(minutos: number): string {
  return new Date(Date.now() + minutos * 60_000).toISOString();
}

type Fase = "revisando" | "sin-conexion" | "crear" | "confirmar" | "entrar" | "editar";

export default function PantallaCarta() {
  const [fase, setFase] = useState<Fase>("revisando");
  const [pin, setPin] = useState("");
  const [primerPin, setPrimerPin] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [cambiandoPin, setCambiandoPin] = useState(false);
  const pendiente = useRef(false);
  const { avisos, avisar } = useAvisos();
  const { categorias, zonas, pausaHasta: pausaServidor, origen } = useCarta();
  // Lo que este celular acaba de cambiar, hasta que llegue la versión del servidor.
  const [pausaPropia, setPausaPropia] = useState<{ hasta: string | null; base: string | null } | null>(null);
  const pausaHasta = pausaPropia && pausaPropia.base === pausaServidor ? pausaPropia.hasta : pausaServidor;
  const ahora = useAhora(20_000);
  const pausado = enPausa(pausaHasta, ahora);
  const [seccion, setSeccion] = useState<"productos" | "zonas">("productos");

  const revisar = useCallback(async () => {
    try {
      const tiene = await obtenerCarta().tienePin();
      setFase(tiene ? "entrar" : "crear");
    } catch {
      setFase("sin-conexion");
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(revisar);
  }, [revisar]);

  // Avisa antes de cerrar la pestaña si hay cambios sin guardar.
  useEffect(() => {
    const antes = (e: BeforeUnloadEvent) => {
      if (pendiente.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", antes);
    return () => window.removeEventListener("beforeunload", antes);
  }, []);

  const alCambiarPendiente = useCallback((hay: boolean) => {
    pendiente.current = hay;
  }, []);

  async function guardar(nuevas: Categoria[]) {
    setGuardando(true);
    const r = await obtenerCarta().guardar(pin, nuevas);
    setGuardando(false);
    resultado(r, "Carta guardada: las meseras ya la ven");
  }

  async function guardarZonas(nuevas: Zona[]) {
    setGuardando(true);
    const r = await obtenerCarta().guardarZonas(pin, nuevas);
    setGuardando(false);
    resultado(r, "Zonas guardadas");
  }

  async function pausar(minutos: number) {
    setGuardando(true);
    const r = await obtenerCarta().pausarAvisos(pin, minutos);
    setGuardando(false);
    if (r === "ok") setPausaPropia({ hasta: minutos ? dentroDe(minutos) : null, base: pausaServidor });
    resultado(r, minutos ? "Avisos en pausa por 3 horas" : "Avisos activados otra vez");
  }

  function resultado(r: string, textoOk: string) {
    if (r === "ok") {
      avisar(textoOk, "listo", 4500);
    } else if (r === "pin_incorrecto" || r.startsWith("bloqueado")) {
      // El PIN cambió desde otro celular: hay que volver a entrar.
      avisar(mensajePin(r), "error", 6000);
      setPin("");
      setFase("entrar");
    } else {
      avisar(mensajePin(r), "error", 6000);
    }
  }

  const editando = fase === "editar";

  return (
    <div className="min-h-dvh">
      <Cabecera
        titulo="Carta"
        subtitulo={editando ? "Precios y productos" : "Solo administradores"}
        conexion={origen === "servidor" || modoAlmacen === "demo" ? "conectado" : "conectando"}
        modo={modoAlmacen}
        pausaHasta={pausaHasta}
      >
        {editando && (
          <>
            <button
              type="button"
              onClick={() => setCambiandoPin(true)}
              className="grid size-10 place-items-center rounded-full bg-papel/70"
              aria-label="Cambiar PIN"
              title="Cambiar PIN"
            >
              <Icono nombre="candado" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (pendiente.current && !window.confirm("Tienes cambios sin guardar. ¿Salir igual?")) return;
                pendiente.current = false;
                setPin("");
                setFase("entrar");
              }}
              className="grid size-10 place-items-center rounded-full bg-papel/70"
              aria-label="Cerrar sesión de la carta"
              title="Salir"
            >
              <Icono nombre="salir" />
            </button>
          </>
        )}
      </Cabecera>
      <Avisos avisos={avisos} />

      {fase === "revisando" && <p className="py-20 text-center text-tierra-suave">Conectando…</p>}

      {fase === "sin-conexion" && (
        <div className="mx-auto max-w-sm px-6 py-16 text-center">
          <p className="text-tierra-suave">No se pudo conectar con el servidor. Revisa el internet.</p>
          <button type="button" onClick={revisar} className="boton mt-4 bg-madera text-maiz">
            Reintentar
          </button>
        </div>
      )}

      {fase === "crear" && (
        <TecladoPin
          key="crear"
          titulo="Crea tu PIN"
          texto="Es la primera vez. Elige un PIN de 4 a 6 números para proteger la carta. Solo lo sabrán los dueños."
          alEnviar={async (p) => {
            setPrimerPin(p);
            setFase("confirmar");
            return null;
          }}
        />
      )}

      {fase === "confirmar" && (
        <TecladoPin
          key="confirmar"
          titulo="Repite el PIN"
          texto="Escríbelo otra vez para confirmar."
          alEnviar={async (p) => {
            if (p !== primerPin) {
              setPrimerPin("");
              setFase("crear");
              avisar("Los PIN no coinciden. Empieza otra vez.", "error");
              return null;
            }
            const r = await obtenerCarta().crearPin(p);
            if (r === "ok") {
              setPin(p);
              setFase("editar");
              avisar("PIN creado. ¡No lo olvides!", "listo");
              return null;
            }
            if (r === "ya_existe") setFase("entrar");
            return mensajePin(r);
          }}
        />
      )}

      {fase === "entrar" && (
        <TecladoPin
          key="entrar"
          titulo="Escribe el PIN"
          texto="Para cambiar la carta necesitas el PIN de administrador."
          alEnviar={async (p) => {
            const r = await obtenerCarta().verificarPin(p);
            if (r === "ok") {
              setPin(p);
              setFase("editar");
              return null;
            }
            if (r === "sin_pin") setFase("crear");
            return mensajePin(r);
          }}
        />
      )}

      {editando && (
        <section aria-label="Notificaciones" className="mx-auto mt-4 max-w-3xl px-3 sm:px-5">
          <div className={`flex flex-wrap items-center gap-3 rounded-2xl p-3 ${pausado ? "bg-brasa-clara" : "bg-papel"}`}>
            <Icono nombre={pausado ? "silencio" : "campana"} className={`size-6 shrink-0 ${pausado ? "text-brasa" : "text-madera"}`} />
            <p className="min-w-0 flex-1 text-sm">
              <strong className="block">{pausado ? `Avisos en pausa hasta las ${hora(pausaHasta!)}` : "Avisos activados"}</strong>
              {pausado
                ? "Ningún celular recibe notificaciones. Se activan solos a esa hora."
                : "¿Vas a hacer pruebas? Pausa los avisos para no molestar a nadie."}
            </p>
            <button
              type="button"
              disabled={guardando}
              onClick={() => pausar(pausado ? 0 : 180)}
              className={`boton min-h-11 px-4 text-sm ${pausado ? "bg-hoja text-white" : "bg-tierra text-maiz"}`}
            >
              {pausado ? "Activar ahora" : "Pausar 3 horas"}
            </button>
          </div>
        </section>
      )}

      {editando && ajustes.delivery && (
        <div role="tablist" aria-label="Qué editar" className="mx-auto mt-4 grid max-w-3xl grid-cols-2 gap-1 px-3 sm:px-5">
          {(
            [
              ["productos", "Productos y precios"],
              ["zonas", "Zonas de delivery"],
            ] as const
          ).map(([id, texto]) => (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={seccion === id}
              onClick={() => {
                if (seccion !== id && pendiente.current && !window.confirm("Tienes cambios sin guardar. ¿Cambiar igual?")) return;
                pendiente.current = false;
                setSeccion(id);
              }}
              className={`min-h-12 rounded-xl font-semibold transition ${seccion === id ? "bg-madera text-maiz shadow" : "bg-papel text-tierra-suave"}`}
            >
              {texto}
            </button>
          ))}
        </div>
      )}

      {editando && seccion === "productos" && (
        <EditorCarta base={categorias} guardando={guardando} alGuardar={guardar} alCambiarPendiente={alCambiarPendiente} />
      )}
      {editando && seccion === "zonas" && <EditorZonas base={zonas} guardando={guardando} alGuardar={guardarZonas} />}

      {cambiandoPin && (
        <CambiarPin
          alCerrar={() => setCambiandoPin(false)}
          alCambiar={async (actual, nuevo) => {
            const r = await obtenerCarta().cambiarPin(actual, nuevo);
            if (r === "ok") {
              setPin(nuevo);
              setCambiandoPin(false);
              avisar("PIN cambiado", "listo");
              return null;
            }
            return mensajePin(r);
          }}
        />
      )}
    </div>
  );
}

function CambiarPin({
  alCerrar,
  alCambiar,
}: {
  alCerrar: () => void;
  alCambiar: (actual: string, nuevo: string) => Promise<string | null>;
}) {
  const [actual, setActual] = useState("");
  const [nuevo, setNuevo] = useState("");
  const [repetido, setRepetido] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const soloNumeros = (v: string) => v.replace(/\D/g, "").slice(0, 6);

  const campo = (id: string, etiqueta: string, valor: string, set: (v: string) => void) => (
    <label htmlFor={id} className="mt-3 block text-sm font-semibold text-tierra-suave">
      {etiqueta}
      <input
        id={id}
        type="password"
        inputMode="numeric"
        autoComplete="off"
        value={valor}
        onChange={(e) => set(soloNumeros(e.target.value))}
        className="cifras mt-1 h-12 w-full rounded-xl border-2 border-linea bg-white px-3 text-xl tracking-[0.4em] text-tierra outline-none focus:border-madera"
      />
    </label>
  );

  return (
    <Modal titulo="Cambiar PIN" alCerrar={alCerrar}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (nuevo !== repetido) return setError("El PIN nuevo no coincide.");
          if (nuevo.length < 4) return setError("El PIN nuevo debe tener de 4 a 6 números.");
          setEnviando(true);
          setError(await alCambiar(actual, nuevo));
          setEnviando(false);
        }}
      >
        {campo("pin-actual", "PIN actual", actual, setActual)}
        {campo("pin-nuevo", "PIN nuevo (4 a 6 números)", nuevo, setNuevo)}
        {campo("pin-repetido", "Repite el PIN nuevo", repetido, setRepetido)}
        <p className="mt-3 min-h-5 text-sm font-semibold text-brasa" aria-live="assertive">
          {error}
        </p>
        <button
          type="submit"
          disabled={enviando || actual.length < 4 || nuevo.length < 4}
          className="boton mt-2 w-full bg-madera text-maiz"
        >
          {enviando ? "Cambiando…" : "Cambiar PIN"}
        </button>
      </form>
    </Modal>
  );
}
