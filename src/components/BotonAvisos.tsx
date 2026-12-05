"use client";

import { useEffect, useState } from "react";
import { activarAvisos, desactivarAvisos, esIOS, estadoAvisos, renovarAvisos, type EstadoAvisos, type Rol } from "@/lib/notificaciones";
import { Icono } from "./Icono";
import { Modal } from "./Modal";

const textoRol: Record<Rol, string> = {
  cocina: "cuando llegue un pedido nuevo",
  mesera: "cuando tu pedido esté listo",
  delivery: "cuando un delivery esté listo para salir",
};

/**
 * Botón «Avisos» de la cabecera: activa las notificaciones que llegan aunque
 * la app esté cerrada o el celular bloqueado.
 */
export function BotonAvisos({ rol, nombre, oscuro = false }: { rol: Rol; nombre: string; oscuro?: boolean }) {
  const [estado, setEstado] = useState<EstadoAvisos>("no-soportado");
  const [abierto, setAbierto] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Al abrir la pantalla (y si cambia el nombre) se lee el estado y se renuevan los datos.
  useEffect(() => {
    let vivo = true;
    Promise.resolve().then(() => {
      if (vivo) setEstado(estadoAvisos(rol));
    });
    renovarAvisos(rol, nombre).catch(() => {});
    return () => {
      vivo = false;
    };
  }, [rol, nombre]);

  if (estado === "no-soportado") return null;

  const activo = estado === "activo";

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null);
          setAbierto(true);
        }}
        className={`flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold ${
          activo ? (oscuro ? "bg-white/10 text-pollito" : "bg-hoja-clara text-hoja") : "animate-pulse bg-brasa text-white"
        }`}
        aria-label={activo ? "Avisos activados" : "Activar avisos"}
      >
        <Icono nombre={activo ? "campana" : "silencio"} className="size-5" />
        <span className="hidden min-[420px]:inline">{activo ? "Avisos" : "Activar avisos"}</span>
      </button>

      {abierto && (
        <Modal titulo="Avisos con la app cerrada" alCerrar={() => setAbierto(false)}>
          {estado === "instalar-ios" && (
            <div className="space-y-3">
              <p>En iPhone los avisos solo funcionan con la app instalada en la pantalla de inicio:</p>
              <ol className="list-inside list-decimal space-y-1 rounded-2xl bg-maiz p-3">
                <li>
                  Toca el botón <strong>Compartir</strong> de Safari (el cuadrado con flecha).
                </li>
                <li>
                  Elige <strong>«Agregar a inicio»</strong>.
                </li>
                <li>Abre la app desde el ícono nuevo y vuelve a tocar «Activar avisos».</li>
              </ol>
            </div>
          )}

          {estado === "bloqueado" && (
            <div className="space-y-3">
              <p>Este celular tiene los avisos bloqueados para la app. Para permitirlos:</p>
              <p className="rounded-2xl bg-maiz p-3">
                {esIOS()
                  ? "Ajustes del iPhone → Notificaciones → Comandas → Permitir notificaciones."
                  : "En Chrome toca el candado o el ícono junto a la dirección → Permisos → Notificaciones → Permitir. Luego recarga la página."}
              </p>
            </div>
          )}

          {(estado === "apagado" || estado === "activo") && (
            <div className="space-y-3">
              <p>
                Te llegará una notificación <strong>{textoRol[rol]}</strong>, aunque la app esté cerrada o el celular bloqueado.
              </p>
              <ul className="list-inside list-disc space-y-1 text-sm text-tierra-suave">
                <li>Suena con el tono de notificaciones del celular: súbele el volumen.</li>
                <li>Si el celular está en «No molestar» o ahorro de batería extremo, puede llegar tarde o en silencio.</li>
                {rol === "cocina" && <li>En cocina conviene igual dejar la pantalla abierta: así suena el timbre fuerte.</li>}
              </ul>
              {error && <p className="text-sm font-semibold text-brasa">{error}</p>}
              {activo ? (
                <>
                  <p className="flex items-center gap-2 rounded-2xl bg-hoja-clara p-3 font-semibold text-hoja">
                    <Icono nombre="check" /> Avisos activados en este celular.
                  </p>
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={async () => {
                      setOcupado(true);
                      await desactivarAvisos(rol).catch(() => {});
                      setEstado(estadoAvisos(rol));
                      setOcupado(false);
                    }}
                    className="min-h-11 w-full text-sm text-tierra-suave underline"
                  >
                    Desactivar avisos en este celular
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={ocupado}
                  onClick={async () => {
                    setOcupado(true);
                    try {
                      const nuevo = await activarAvisos(rol, nombre);
                      setEstado(nuevo);
                      if (nuevo === "activo") setAbierto(false);
                    } catch {
                      setError("No se pudo activar. Revisa la conexión e inténtalo otra vez.");
                    } finally {
                      setOcupado(false);
                    }
                  }}
                  className="boton h-14 w-full bg-hoja text-lg text-white"
                >
                  <Icono nombre="campana" /> {ocupado ? "Activando…" : "Activar avisos"}
                </button>
              )}
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
