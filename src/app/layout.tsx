import type { Metadata, Viewport } from "next";
import "@fontsource/lilita-one/latin-400.css";
import "@fontsource-variable/rubik/wght.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Comandas | Pollería Chomy's",
  description: "Sistema interno de comandas de Pollería Chomy's: meseras, cocina y caja.",
  // Es una herramienta interna: que Google no la muestre.
  robots: { index: false, follow: false },
  icons: { icon: "/icono.png", apple: "/icono.png" },
  appleWebApp: { capable: true, title: "Comandas", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#FFC52E",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-PE">
      <body>{children}</body>
    </html>
  );
}
