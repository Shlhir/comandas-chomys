import Link from "next/link";
import { Icono, type NombreIcono } from "@/components/Icono";
import { modoAlmacen } from "@/lib/almacen";

const pantallas: { href: string; titulo: string; texto: string; icono: NombreIcono; estilo: string }[] = [
  {
    href: "/mesera",
    titulo: "Mesera",
    texto: "Anota el pedido de la mesa y envíalo a cocina.",
    icono: "nota",
    estilo: "bg-pollito text-tierra",
  },
  {
    href: "/cocina",
    titulo: "Cocina",
    texto: "Recibe los pedidos al instante y márcalos listos.",
    icono: "olla",
    estilo: "bg-noche-2 text-maiz",
  },
  {
    href: "/delivery",
    titulo: "Delivery",
    texto: "Para repartidores: avisos, mapa, cobro y foto del Yape.",
    icono: "moto",
    estilo: "bg-tierra text-maiz",
  },
  {
    href: "/caja",
    titulo: "Caja",
    texto: "Cobra las mesas y revisa las ventas del día.",
    icono: "caja",
    estilo: "bg-hoja text-white",
  },
];

export default function Inicio() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col px-5 pt-[max(2rem,env(safe-area-inset-top))] pb-8">
      <div className="flex flex-col items-center text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.webp" alt="Pollería Chomy's" className="h-28 w-auto drop-shadow-md sm:h-36" />
        <h1 className="letrero mt-3 text-4xl text-madera-oscura sm:text-5xl">Comandas</h1>
        <p className="mt-1 text-tierra-suave">¿Desde dónde vas a trabajar hoy?</p>
      </div>

      <nav aria-label="Elegir pantalla" className="mt-8 grid gap-4 sm:grid-cols-2">
        {pantallas.map((p, i) => (
          <Link
            key={p.href}
            href={p.href}
            style={{ animationDelay: `${i * 70}ms` }}
            className={`animate-subir group flex items-center gap-4 rounded-3xl border-b-[6px] border-black/25 p-5 shadow-md transition active:translate-y-1 active:border-b-2 sm:flex-col sm:items-start sm:p-6 ${p.estilo}`}
          >
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/20">
              <Icono nombre={p.icono} className="size-8" />
            </span>
            <span>
              <span className="letrero block text-3xl">{p.titulo}</span>
              <span className="mt-1 block text-sm opacity-85">{p.texto}</span>
            </span>
          </Link>
        ))}
      </nav>

      <Link
        href="/carta"
        className="mx-auto mt-6 flex min-h-12 items-center gap-2 rounded-2xl px-4 font-semibold text-madera hover:bg-papel"
      >
        <Icono nombre="candado" className="size-4" /> Administrar carta y precios
      </Link>

      <section className="mt-auto pt-10 text-center text-sm text-tierra-suave">
        {modoAlmacen === "demo" ? (
          <p className="mx-auto max-w-md rounded-2xl bg-papel p-4 shadow-sm">
            <strong className="text-tierra">Modo demo.</strong> Para probar, abre Mesera, Cocina, Delivery y Caja en pestañas distintas
            de este navegador. Para usarlo entre celulares, conecta Supabase (ver README).
          </p>
        ) : (
          <p>Consejo: en cada celular, abre el menú del navegador y toca «Agregar a pantalla de inicio».</p>
        )}
      </section>
    </main>
  );
}
