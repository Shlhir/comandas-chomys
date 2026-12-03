import type { MetadataRoute } from "next";

export const dynamic = "force-static";

/** Permite "Agregar a pantalla de inicio" y abrirla como una app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Comandas Chomy's",
    short_name: "Comandas",
    description: "Pedidos de mesa a cocina de Pollería Chomy's.",
    start_url: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#FFF6DC",
    theme_color: "#FFC52E",
    lang: "es-PE",
    icons: [
      { src: "/icono.png", sizes: "192x192", type: "image/png" },
      { src: "/icono-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icono-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
