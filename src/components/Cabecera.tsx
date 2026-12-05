import Link from "next/link";
import type { EstadoConexion } from "@/lib/tipos";
import { FranjaPausa } from "./FranjaPausa";

type Props = {
  titulo: string;
  subtitulo?: string;
  conexion: EstadoConexion;
  modo: "demo" | "nube";
  oscura?: boolean;
  children?: React.ReactNode;
  /** Algo que debe quedar siempre visible debajo de la cabecera. */
  abajo?: React.ReactNode;
  /** Si las notificaciones están en pausa, hasta cuándo (muestra una franja). */
  pausaHasta?: string | null;
};

export function Cabecera({ titulo, subtitulo, conexion, modo, oscura = false, children, abajo, pausaHasta }: Props) {
  return (
    <header
      className={`sticky top-0 z-30 border-b-4 pt-[env(safe-area-inset-top)] ${
        oscura ? "border-pollito bg-noche-2 text-maiz" : "border-madera bg-pollito text-tierra"
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-3 py-2 sm:px-5">
        <Link href="/" aria-label="Volver al inicio" className="shrink-0 rounded-lg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.webp" alt="Pollería Chomy's" className="h-10 w-auto drop-shadow sm:h-12" />
        </Link>
        <div className="min-w-0">
          <h1 className={`letrero truncate text-xl leading-tight sm:text-2xl ${oscura ? "text-pollito" : "text-madera-oscura"}`}>
            {titulo}
          </h1>
          {subtitulo && <p className={`truncate text-xs sm:text-sm ${oscura ? "text-maiz/70" : "text-tierra-suave"}`}>{subtitulo}</p>}
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          {children}
          <ChipConexion conexion={conexion} modo={modo} oscura={oscura} />
        </div>
      </div>
      {modo === "demo" && (
        <p className="bg-madera-oscura px-3 py-1 text-center text-xs text-maiz">
          <strong>Modo demo:</strong> los pedidos solo se comparten entre pestañas de este dispositivo.
        </p>
      )}
      <FranjaPausa hasta={pausaHasta} />
      {abajo}
    </header>
  );
}

function ChipConexion({ conexion, modo, oscura }: { conexion: EstadoConexion; modo: "demo" | "nube"; oscura: boolean }) {
  const texto =
    modo === "demo" ? "Demo" : conexion === "conectado" ? "En vivo" : conexion === "conectando" ? "Conectando" : "Sin señal";
  const color =
    conexion === "conectado" ? "bg-hoja" : conexion === "conectando" ? "bg-pollito-claro" : "bg-brasa animate-pulse";
  return (
    <span
      role="status"
      title={conexion === "sin-conexion" ? "Sin conexión: los pedidos se actualizarán al volver la señal" : texto}
      className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
        oscura ? "bg-white/10" : "bg-papel/70"
      }`}
    >
      <span className={`size-2.5 rounded-full ${color}`} aria-hidden="true" />
      <span className="hidden sm:inline">{texto}</span>
      <span className="sr-only sm:hidden">{texto}</span>
    </span>
  );
}
