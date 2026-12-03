/** Iconos simples dibujados a mano en SVG (sin librerías extra). */
const trazos = {
  campana: "M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0",
  silencio: "M8.7 3A6 6 0 0 1 18 8a21.3 21.3 0 0 0 .6 5M17 17H3s3-2 3-9a4.67 4.67 0 0 1 .3-1.7M10.3 21a1.94 1.94 0 0 0 3.4 0M2 2l20 20",
  olla: "M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM2 10h20M9 6c0-1 1-1.5 1-2.5M14 6c0-1 1-1.5 1-2.5",
  check: "M4 12.5l5 5L20 6.5",
  flecha: "M15 18l-6-6 6-6",
  cerrar: "M6 6l12 12M18 6L6 18",
  mas: "M12 5v14M5 12h14",
  menos: "M5 12h14",
  nota: "M4 20h4L19 9a2.83 2.83 0 0 0-4-4L4 16zM13.5 6.5l4 4",
  bolsa: "M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2",
  caja: "M3 7h18v12H3zM3 11h18M7 15h3",
  mesa: "M3 9h18M6 9v10M18 9v10M5 5h14",
  reloj: "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18",
  persona: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M5 20a7 7 0 0 1 14 0",
  basura: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  grafico: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  enviar: "M4 12l16-8-6 16-3-7z",
  pantalla: "M3 4h18v12H3zM8 20h8M12 16v4",
  candado: "M6 11h12v10H6zM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11M12 15v2",
  carta: "M5 3h11l3 3v15H5zM9 8h6M9 12h6M9 16h4",
  salir: "M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10",
  ojo: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6",
} as const;

export type NombreIcono = keyof typeof trazos;

export function Icono({ nombre, className = "size-5" }: { nombre: NombreIcono; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d={trazos[nombre]} />
    </svg>
  );
}
