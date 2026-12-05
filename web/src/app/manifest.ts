import type { MetadataRoute } from "next";
import { getAjustes } from "@/lib/store";

export const dynamic = "force-dynamic";

// Permite "Agregar a la pantalla de inicio" (necesario para notificaciones en iPhone)
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const a = await getAjustes();
  const logo = a.logo?.split("?")[0];
  return {
    name: a.nombre,
    short_name: a.nombre.slice(0, 12),
    description: a.eslogan,
    start_url: "/",
    display: "standalone",
    background_color: a.colorFondo || "#f3f0ea",
    theme_color: a.colorPrincipal || "#111111",
    icons: logo ? [{ src: logo, sizes: "any", purpose: "any" }] : [{ src: "/favicon.ico", sizes: "any", type: "image/x-icon" }],
  };
}
