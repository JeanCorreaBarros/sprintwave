import type { NextConfig } from "next";

// En desarrollo usamos el mismo .env de la raíz que usa Docker
try { process.loadEnvFile("../.env"); } catch {}

const nextConfig: NextConfig = {
  // Los datos (productos, fotos, ajustes) viven en disco y cambian con cada escaneo:
  // renderizado dinámico, sin Cache Components.
  cacheComponents: false,
  output: "standalone",
  // no decir qué tecnología usa el sitio
  poweredByHeader: false,
  // Cabeceras de seguridad para todas las páginas
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        // nadie puede meter tu tienda o tu panel dentro de otra página (clickjacking)
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'" },
        // el navegador no adivina tipos de archivo (evita que una imagen se ejecute como código)
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
        // con HTTPS: el navegador siempre usa la conexión segura
        { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
      ],
    }];
  },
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
