import { ajustes } from "@/data/ajustes";
import { CLAVE_ENVIO, hora, minutosDesde } from "@/lib/formato";
import type { Estado, Linea, Pedido } from "@/lib/tipos";
import { Icono } from "../Icono";

type Props = { pedido: Pedido; ahora: number; alMover: (estado: Estado) => void };

const siguiente: Partial<Record<Estado, { estado: Estado; texto: string; estilo: string }>> = {
  pendiente: { estado: "preparando", texto: "Empezar", estilo: "bg-pollito text-tierra" },
  preparando: { estado: "listo", texto: "¡Listo!", estilo: "bg-hoja text-white" },
  listo: { estado: "entregado", texto: "Ya lo recogieron", estilo: "" },
};

const anterior: Partial<Record<Estado, Estado>> = { preparando: "pendiente", listo: "preparando" };

export function TarjetaCocina({ pedido: p, ahora, alMover }: Props) {
  const minutos = minutosDesde(p.creado_en, ahora);
  const tarde = p.estado !== "listo" && minutos >= ajustes.minutosAlerta;
  const reciente = p.estado === "pendiente" && ahora - new Date(p.creado_en).getTime() < 30_000;
  // Un delivery listo lo saca el repartidor desde su pantalla, no cocina.
  const accion = p.delivery && p.estado === "listo" ? undefined : siguiente[p.estado];
  const volver = anterior[p.estado];
  const compacta = p.estado === "listo";
  // Para llevar, las bebidas llegan aparte: no se preparan, solo se empacan.
  const aPreparar = p.lineas.filter((l) => l.cocina !== false);
  const aEmpacar = p.lineas.filter((l) => l.cocina === false && l.clave !== CLAVE_ENVIO);

  return (
    <article
      className={`animate-entrar overflow-hidden rounded-3xl bg-papel text-tierra shadow-lg ${
        reciente ? "ring-4 ring-pollito" : tarde ? "ring-4 ring-brasa" : ""
      }`}
    >
      <header className={`flex items-center gap-3 px-4 py-2.5 ${tarde ? "bg-brasa text-white" : "bg-pollito-claro"}`}>
        <h3 className="letrero min-w-0 text-2xl leading-tight break-words sm:text-3xl">{p.mesa}</h3>
        {p.delivery && (
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-tierra px-2 py-0.5 text-xs font-bold tracking-wide text-pollito">
            <Icono nombre="moto" className="size-4" /> DELIVERY
          </span>
        )}
        <span className="cifras text-sm font-semibold opacity-75">#{p.numero}</span>
        <span
          className={`cifras ml-auto flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-base font-bold ${
            tarde ? "bg-white/20" : "bg-papel"
          }`}
          title={`Pedido a las ${hora(p.creado_en)}`}
        >
          <Icono nombre="reloj" className="size-4" />
          {minutos} min
        </span>
      </header>

      {!compacta && (
        <div className="px-4 pt-3 pb-1">
          {aPreparar.length > 0 && <ListaLineas lineas={aPreparar} />}
          {aEmpacar.length > 0 && (
            <div className={`rounded-2xl border-2 border-dashed border-madera/40 bg-maiz px-3 py-2 ${aPreparar.length ? "mt-3" : ""}`}>
              <p className="mb-1.5 flex items-center gap-1.5 text-sm font-bold tracking-wide text-madera uppercase">
                <Icono nombre="bolsa" className="size-4" /> Bebidas para empacar
              </p>
              <ListaLineas lineas={aEmpacar} chica />
            </div>
          )}
          {p.nota && (
            <p className="mt-3 flex gap-2 rounded-xl bg-brasa-clara px-3 py-2 font-semibold text-brasa">
              <Icono nombre="nota" className="mt-0.5 size-5 shrink-0" />
              {p.nota}
            </p>
          )}
        </div>
      )}

      {compacta && (
        <p className="px-4 pt-2 text-sm text-tierra-suave">
          {p.lineas
            .filter((l) => l.clave !== CLAVE_ENVIO)
            .map((l) => `${l.cantidad}× ${l.nombre}`)
            .join(", ")}
        </p>
      )}
      {p.delivery && p.estado === "listo" && (
        <p className="flex items-center gap-1.5 px-4 pt-2 pb-4 text-sm font-semibold text-madera">
          <Icono nombre="moto" className="size-4" /> Esperando al repartidor
        </p>
      )}

      {(p.mesera || volver) && (
      <footer className="flex min-h-11 items-center gap-2 px-4 pt-2">
        {p.mesera && (
          <span className="flex min-w-0 items-center gap-1 text-sm text-tierra-suave">
            <Icono nombre="persona" className="size-4 shrink-0" />
            <span className="truncate">{p.mesera}</span>
          </span>
        )}
        {volver && (
          <button
            type="button"
            onClick={() => alMover(volver)}
            className="ml-auto min-h-11 shrink-0 rounded-xl px-2 text-sm text-tierra-suave underline"
          >
            Deshacer
          </button>
        )}
      </footer>
      )}
      {accion && (
        <div className="px-4 pt-2 pb-4">
          <button
            type="button"
            onClick={() => alMover(accion.estado)}
            className={`boton w-full ${compacta ? "min-h-11 bg-tierra/10 text-tierra" : `h-16 text-2xl ${accion.estilo}`}`}
          >
            {accion.estado === "listo" && <Icono nombre="check" className="size-7" />}
            {accion.texto}
          </button>
        </div>
      )}
    </article>
  );
}

function ListaLineas({ lineas, chica = false }: { lineas: Linea[]; chica?: boolean }) {
  return (
    <ul className="space-y-2">
      {lineas.map((l, i) => (
        <li key={i} className="flex gap-3">
          <span className={`cifras letrero w-10 shrink-0 text-right leading-tight text-madera ${chica ? "text-xl" : "text-2xl"}`}>
            {l.cantidad}×
          </span>
          <span className="min-w-0">
            <span className={`block leading-tight font-semibold ${chica ? "text-lg" : "text-xl"}`}>{l.nombre}</span>
            {l.nota && <span className="mt-1 inline-block rounded-lg bg-pollito px-2 py-0.5 text-base font-semibold">{l.nota}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
