import type { Metadata } from "next";
import { inStock, money } from "./format";
import type { Tienda } from "./catalogos";

/** Vista previa bonita al compartir el link por WhatsApp / redes */
export function metaProducto(t: Tienda | null, id: string): Metadata {
  const p = t?.productos.find((x) => x.id === id);
  if (!t || !p) return { title: "Producto no disponible" };
  const desc = `${money(p.precio)}${p.precioAntes ? ` (antes ${money(p.precioAntes)})` : ""}${p.marca ? ` · ${p.marca}` : ""} · Tallas: ${inStock(p).map((x) => x.talla).join(", ")} · Pide por WhatsApp ${t.ajustes.whatsappVisible}`;
  return {
    title: p.nombre,
    description: desc,
    openGraph: { title: `${p.nombre} — ${t.ajustes.nombre}`, description: desc, images: p.imagenes[0] ? [{ url: p.imagenes[0] }] : [] },
  };
}
