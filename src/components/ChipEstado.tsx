import type { Estado } from "@/lib/tipos";

const textos: Record<Estado, string> = {
  pendiente: "En espera",
  preparando: "Preparando",
  listo: "Listo",
  entregado: "Entregado",
  anulado: "Anulado",
};

const colores: Record<Estado, string> = {
  pendiente: "bg-pollito text-tierra",
  preparando: "bg-madera text-maiz",
  listo: "bg-hoja text-white",
  entregado: "bg-hoja-clara text-hoja",
  anulado: "bg-brasa-clara text-brasa line-through",
};

export function ChipEstado({ estado }: { estado: Estado }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${colores[estado]}`}>{textos[estado]}</span>;
}
