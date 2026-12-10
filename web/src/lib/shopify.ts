/**
 * Lector de tiendas Shopify (su catálogo público /products.json).
 * Solo trae calzado: productos con talla numérica (36, 37.5…); perfumes, bolsos, ropa o comida quedan fuera.
 * No copia la descripción ni el "vendor" de la tienda: el cliente nunca ve el nombre del proveedor.
 */
import type { ProductoPrivado } from "./types";

/* eslint-disable @typescript-eslint/no-explicit-any */
export type ShopifyProducto = {
  id: number; title: string; handle: string; vendor: string; product_type: string; tags: string[] | string;
  options: { name: string; position: number; values: string[] }[];
  variants: { option1: string | null; option2: string | null; option3: string | null; price: string; compare_at_price: string | null; available: boolean }[];
  images: { id: number; src: string }[];
};

export type Leido = ProductoPrivado & { fotos: { clave: string; url: string }[] };

const slugify = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Marcas por el nombre del producto (lo de arriba manda: "LOUIS VUITTON TIMBERLAND" es Louis Vuitton)
export const MARCAS_POR_NOMBRE: [RegExp, string][] = [
  [/louis\s*vuitton|\blv\b/i, "Louis Vuitton"], [/balenciaga/i, "Balenciaga"], [/\bdior\b/i, "Dior"], [/gucci/i, "Gucci"], [/prada/i, "Prada"],
  [/versace/i, "Versace"], [/valentino/i, "Valentino"], [/burberry/i, "Burberry"], [/off[\s-]?white/i, "Off White"], [/golden goose/i, "Golden Goose"],
  [/mc ?queen/i, "McQueen"], [/amiri/i, "Amiri"], [/rick owens/i, "Rick Owens"], [/bape/i, "Bape"], [/hugo\s*boss|\bboss\b/i, "Hugo Boss"],
  [/arman[iy]/i, "Armani"], [/dolce|gabbana/i, "Dolce & Gabbana"], [/lacoste/i, "Lacoste"], [/tomm?y/i, "Tommy Hilfiger"], [/calvin klein/i, "Calvin Klein"], [/michael kors/i, "Michael Kors"],
  [/\bcoach\b/i, "Coach"], [/guess/i, "Guess"], [/polo|ralph lauren/i, "Polo Ralph Lauren"], [/diesel|diésel/i, "Diesel"],
  [/yeezy/i, "Adidas"], [/jordan|nike|retro\s*\d|travis|\bsb\b|total\s*90|\baf ?1\b|air\s*force|air\s*max|dunk|blazer|cortez|vomero|shox|sacai|nocta|v2k|[po]-?6000|tn\b/i, "Nike"],
  [/adi+d+as|adizero|pureboost|ultraboost|samba|forum|gazelle|campus|superstar|super star|spezial|sl\s*72|bad bunny|ozweego|response|handball/i, "Adidas"],
  [/new balance|\bnew\s+(530|550|574|327|9060|2002r?|1906r?|990|993)\b|\bnb\b|\b(530|550|9060|2002r?|1906r?|327|574)\b/i, "New Balance"],
  [/puma|speedcat|palermo/i, "Puma"], [/ree?boo?k/i, "Reebok"], [/le\s*co[qp]/i, "Le Coq Sportif"], [/convers|chuck taylor/i, "Converse"], [/\bvans\b/i, "Vans"],
  [/asics/i, "Asics"], [/onit?suka|tiger/i, "Onitsuka Tiger"], [/salom[oó]n/i, "Salomon"], [/hoka/i, "Hoka"], [/\bon cloud|^on\b/i, "On"],
  [/under\s*arm?ou?r|\bunder\b/i, "Under Armour"], [/ske?t?chers?/i, "Skechers"], [/\bfila\b/i, "Fila"], [/mizuno/i, "Mizuno"], [/brooks/i, "Brooks"],
  [/saucony/i, "Saucony"], [/timberland/i, "Timberland"], [/crocs/i, "Crocs"], [/sperry/i, "Sperry"], [/osiris/i, "Osiris"],
  [/dr\.?\s*martens/i, "Dr. Martens"], [/birkenstock/i, "Birkenstock"], [/caterpillar|\bcat\b/i, "Caterpillar"], [/veja/i, "Veja"],
  [/kappa/i, "Kappa"], [/merrell/i, "Merrell"], [/columbia/i, "Columbia"], [/\bdc\b/i, "DC"],
];

/** "37", "37.5", "37,5", "37 1/2" → "37" / "37.5"; lo que no es talla de calzado → null */
export function tallaCalzado(v: string | null | undefined): string | null {
  const t = String(v ?? "").trim().replace(/\s*1\/2$/, ".5").replace(",", ".").replace(/^(eu|eur|col|talla)\s*/i, "");
  if (!/^\d{2}(\.5)?$/.test(t)) return null;
  const n = Number(t);
  return n >= 18 && n <= 50 ? t : null;
}

const NO_CALZADO = /perfume|fragancia|bolso|morral|billetera|ropa|camis|gorra|media|antojo|snack|comida|bebida|accesorio|reloj|gafas/i;

/**
 * Convierte un producto de Shopify al formato del catálogo. Devuelve null si no es calzado o no hay tallas disponibles.
 * `ocultar` son palabras del proveedor (su nombre, su dominio) que se quitan del nombre del producto.
 */
export function leerShopify(p: ShopifyProducto, tienda: string, prefijo: string, ocultar: RegExp | null, maxFotos = 4): Leido | null {
  if (NO_CALZADO.test(p.product_type || "")) return null;
  const iTalla = p.options.findIndex((o) => /talla|size|calzado/i.test(o.name));
  if (iTalla < 0) return null;
  const campo = (`option${iTalla + 1}`) as "option1" | "option2" | "option3";

  // una talla puede venir en varios colores/variantes: se junta (disponible si alguna lo está; el precio más bajo disponible)
  const porTalla = new Map<string, { stock: number; precio: number; antes: number | null }>();
  for (const v of p.variants) {
    const t = tallaCalzado(v[campo]);
    if (!t) continue;
    const precio = Math.round(Number(v.price) || 0), cmp = Math.round(Number(v.compare_at_price) || 0);
    const antes = cmp > precio ? cmp : null;
    const ya = porTalla.get(t);
    if (!ya || (v.available && (!ya.stock || precio < ya.precio))) porTalla.set(t, { stock: v.available ? 99 : 0, precio, antes });
    else if (v.available) ya.stock = 99;
  }
  if (!porTalla.size) return null;
  const tallas = [...porTalla.entries()].sort((a, b) => Number(a[0]) - Number(b[0]))
    .map(([talla, x]) => ({ talla, stock: x.stock, precio: x.precio, precioAntes: x.antes }));
  const conStock = tallas.filter((t) => t.stock > 0);
  if (!conStock.length) return null; // agotado: no se trae (se vuelve a traer cuando tenga tallas)
  const min = conStock.reduce((a, b) => (b.precio < a.precio ? b : a));
  if (!min.precio) return null;

  // sin el nombre del proveedor ni sus etiquetas internas ("PROMO MASTER")
  const limpiar = (s: string) => (ocultar ? s.replace(ocultar, " ") : s).replace(/\b(promo(ci[oó]n)?|master|oferta)\b/gi, " ").replace(/\s+/g, " ").trim();
  const nombre = limpiar(p.title || p.handle);
  if (!nombre) return null;
  const vendor = (p.vendor || "").trim();
  const esProveedor = ocultar ? new RegExp(ocultar.source, "i") : null;
  const vendorEsMarca = vendor && !esProveedor?.test(vendor) && vendor.length <= 30 && !/sneaker|store|tienda|shop/i.test(vendor);
  const marca = MARCAS_POR_NOMBRE.find(([re]) => re.test(nombre))?.[1]
    || (vendorEsMarca ? vendor.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : "Otras marcas");

  return {
    id: prefijo + slugify(p.handle || nombre).slice(0, 90),
    nombre, marca, modelo: "", descripcion: "",
    precio: min.precio, precioAntes: min.precioAntes, tallas, disponible: true,
    imagenes: [],
    fotos: p.images.slice(0, maxFotos).map((im) => ({ clave: String(im.id), url: im.src })),
    url: `${tienda}/products/${p.handle}`,
  };
}

/** Palabras del proveedor que nunca deben salir: su nombre (del dominio) y el vendor que usa en casi todo */
export function palabrasProveedor(tienda: string, productos: ShopifyProducto[]): RegExp | null {
  const host = new URL(tienda).hostname.replace(/^www\./, "").split(".")[0];
  const cuenta = new Map<string, number>();
  for (const p of productos) if (p.vendor) cuenta.set(p.vendor.trim(), (cuenta.get(p.vendor.trim()) || 0) + 1);
  const principal = [...cuenta.entries()].filter(([, n]) => n > productos.length * 0.3).map(([v]) => v);
  const partes = [host, ...principal].filter((x) => x.length >= 4).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s*"));
  // "xyzsneakers" también como "xyz sneakers"
  if (/sneakers?$/i.test(host) && host.length > 9) partes.push(host.replace(/sneakers?$/i, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*sneakers?");
  return partes.length ? new RegExp(`\\b(${partes.join("|")})\\b`, "gi") : null;
}
