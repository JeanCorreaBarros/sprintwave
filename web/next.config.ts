import type { NextConfig } from "next";

// En desarrollo usamos el mismo .env de la raíz que usa Docker
try { process.loadEnvFile("../.env"); } catch {}

const nextConfig: NextConfig = {
  // Los datos (productos, fotos, ajustes) viven en disco y cambian con cada escaneo:
  // renderizado dinámico, sin Cache Components.
  cacheComponents: false,
  output: "standalone",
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
