import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Genera una app estática (carpeta `out`): se publica gratis en Vercel o
  // cualquier hosting, porque toda la lógica corre en el navegador + Supabase.
  output: "export",
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
