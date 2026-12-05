import type { Metadata } from "next";
import { inStock, money } from "./format";
import type { Tienda } from "./catalogos";
import { unirCiudades } from "./seo";

/** Vista previa bonita al compartir el link por WhatsApp / redes, y lo que muestra Google */
export function metaProducto(t: Tienda | null, id: string, ruta: string): Metadata {
  const p = t?.productos.find((x) => x.id === id);
  if (!t || !p) return { title: "Producto no disponible", robots: { index: false } };
  const c = unirCiudades(t.ajustes.seo?.ciudades || []);
  const desc = `${p.nombre}${p.marca ? ` ${p.marca}` : ""} a ${money(p.precio)}${p.precioAntes ? ` (antes ${money(p.precioAntes)})` : ""}${c ? ` en ${c}` : ""}. Tallas: ${inStock(p).map((x) => x.talla).join(", ") || "consultar"}. Pide por WhatsApp ${t.ajustes.whatsappVisible}.`;
  const titulo = `${p.nombre}${p.marca && !p.nombre.toLowerCase().includes(p.marca.toLowerCase()) ? ` ${p.marca}` : ""}${c ? ` · ${t.catalogo.tipo === "tenis" ? "Tenis" : t.catalogo.nombre} en ${t.ajustes.seo.ciudades[0]}` : ""}`;
  return {
    title: titulo,
    description: desc,
    alternates: { canonical: ruta },
    openGraph: { type: "website", title: `${p.nombre} — ${t.ajustes.nombre}`, description: desc, url: ruta, images: p.imagenes[0] ? [{ url: p.imagenes[0] }] : [] },
  };
}
