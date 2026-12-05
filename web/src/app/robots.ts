import type { MetadataRoute } from "next";
import { urlSitio } from "@/lib/sitio";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const url = await urlSitio();
  // El panel, la API y los comprobantes de pedido (datos del cliente) no se indexan
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/pedido/"] }, sitemap: `${url}/sitemap.xml`, host: url };
}
