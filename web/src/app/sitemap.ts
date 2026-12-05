import type { MetadataRoute } from "next";
import { getCatalogos, getTienda } from "@/lib/catalogos";
import { slugCiudad } from "@/lib/seo";
import { urlSitio } from "@/lib/sitio";

export const dynamic = "force-dynamic";

/** Todas las páginas que Google debe conocer: inicio, ciudades, catálogos y cada producto */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const url = await urlSitio();
  const ahora = new Date();
  const out: MetadataRoute.Sitemap = [];
  for (const c of (await getCatalogos()).filter((x) => x.activo)) {
    const t = await getTienda(c.id);
    if (!t) continue;
    const base = c.tipo === "tenis" ? "" : `/c/${c.id}`;
    out.push({ url: `${url}${base || "/"}`, lastModified: ahora, changeFrequency: "daily", priority: c.tipo === "tenis" ? 1 : 0.9 });
    if (c.tipo === "tenis") for (const ci of t.ajustes.seo?.ciudades || []) out.push({ url: `${url}/tenis/${slugCiudad(ci)}`, lastModified: ahora, changeFrequency: "daily", priority: 0.9 });
    for (const p of t.productos.filter((x) => x.disponible))
      out.push({ url: `${url}${base}/p/${encodeURIComponent(p.id)}`, lastModified: ahora, changeFrequency: "weekly", priority: 0.7, images: p.imagenes.slice(0, 1).map((i) => new URL(i, url).href) });
  }
  out.push({ url: `${url}/politicas`, lastModified: ahora, changeFrequency: "monthly", priority: 0.4 });
  return out;
}
