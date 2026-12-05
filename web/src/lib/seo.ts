// SEO: lo que Google lee de la tienda (títulos, descripción, ciudades, datos estructurados)
import type { AjustesPublicos, Producto } from "./types";

export type Seo = {
  ciudades: string[];      // "Barranquilla", "Soledad"… (salen en títulos, textos y páginas por ciudad)
  titulo: string;          // vacío = automático
  descripcion: string;     // vacío = automático
  palabras: string[];      // palabras clave extra
  google: string;          // código de verificación de Google Search Console
};

export const SEO_DEFAULT: Seo = { ciudades: ["Barranquilla", "Soledad"], titulo: "", descripcion: "", palabras: [], google: "" };

export const slugCiudad = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);

/** "Barranquilla", "Barranquilla y Soledad", "Barranquilla, Soledad y Malambo" */
export const unirCiudades = (c: string[]) => (c.length <= 1 ? c[0] || "" : `${c.slice(0, -1).join(", ")} y ${c[c.length - 1]}`);

const seoDe = (a: { seo?: Partial<Seo> }) => ({ ...SEO_DEFAULT, ...a.seo });

export function tituloSeo(a: AjustesPublicos) {
  const s = seoDe(a);
  if (s.titulo) return s.titulo;
  const c = unirCiudades(s.ciudades);
  return c ? `${a.nombre} | Tenis en ${c} · Pide por WhatsApp` : `${a.nombre} | Tenis · Pide por WhatsApp`;
}

export function descripcionSeo(a: AjustesPublicos, n?: number) {
  const s = seoDe(a);
  if (s.descripcion) return s.descripcion;
  const c = unirCiudades(s.ciudades);
  return `Compra tenis${c ? ` en ${c}` : ""}: Nike, Adidas, New Balance y más${n ? ` (${n} referencias)` : ""}. Tallas del 33 al 43, fotos reales, promociones y pedido fácil por WhatsApp${a.whatsappVisible ? ` ${a.whatsappVisible}` : ""}. Envíos a domicilio.`;
}

export function palabrasSeo(a: AjustesPublicos, marcas: string[] = []) {
  const s = seoDe(a);
  const base = ["tenis", "zapatillas", "tenis originales", "tenis por WhatsApp", "tienda de tenis", a.nombre];
  const porCiudad = s.ciudades.flatMap((c) => [`tenis en ${c}`, `tenis ${c}`, `tienda de tenis ${c}`, `zapatillas ${c}`]);
  return [...new Set([...base, ...porCiudad, ...marcas.slice(0, 10).map((m) => `tenis ${m}`), ...s.palabras])].filter(Boolean);
}

/** Limpia lo que llega del panel */
export function limpiarSeo(v: unknown): Seo {
  const s = (v && typeof v === "object" ? v : {}) as Partial<Seo>;
  const t = (x: unknown, max: number) => (typeof x === "string" ? x.replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, max) : "");
  const l = (x: unknown, max: number, len: number) => [...new Set((Array.isArray(x) ? x : []).map((y) => t(y, len)).filter(Boolean))].slice(0, max);
  return {
    ciudades: l(s.ciudades, 12, 40),
    titulo: t(s.titulo, 70),
    descripcion: t(s.descripcion, 170),
    palabras: l(s.palabras, 30, 40),
    // Acepta el código solo o la etiqueta completa que da Google
    google: t(String(s.google ?? "").replace(/.*content=["']?([\w-]+).*/i, "$1"), 80).replace(/[^\w-]/g, ""),
  };
}

const ld = (o: unknown) => JSON.stringify(o).replace(/</g, "\\u003c");

/** Datos estructurados de la tienda (negocio local + web + lista de productos) */
export function ldTienda(a: AjustesPublicos, url: string, productos: Producto[], ciudad?: string) {
  const s = seoDe(a);
  const redes = [a.instagram && `https://instagram.com/${a.instagram.replace(/^@/, "")}`, ...Object.values(a.redes || {})].filter((x): x is string => !!x && /^https?:\/\//.test(x));
  const precios = productos.filter((p) => p.disponible).map((p) => p.precio);
  return ld([
    {
      "@context": "https://schema.org", "@type": "ShoeStore", "@id": `${url}/#tienda`,
      name: a.nombre, url, description: descripcionSeo(a, productos.length),
      ...(a.logo ? { logo: new URL(a.logo, url).href, image: new URL(a.logo, url).href } : {}),
      ...(a.whatsapp ? { telephone: `+${a.whatsapp}` } : {}),
      ...(precios.length ? { priceRange: `$${Math.min(...precios).toLocaleString("es-CO")} - $${Math.max(...precios).toLocaleString("es-CO")} COP` } : {}),
      currenciesAccepted: "COP", paymentAccepted: "Efectivo, Transferencia",
      ...(s.ciudades.length ? { areaServed: (ciudad ? [ciudad] : s.ciudades).map((c) => ({ "@type": "City", name: c })), address: { "@type": "PostalAddress", addressLocality: ciudad || s.ciudades[0], addressCountry: "CO" } } : {}),
      ...(redes.length ? { sameAs: redes } : {}),
    },
    { "@context": "https://schema.org", "@type": "WebSite", name: a.nombre, url, inLanguage: "es-CO" },
    {
      "@context": "https://schema.org", "@type": "ItemList", name: ciudad ? `Tenis en ${ciudad}` : `Tenis de ${a.nombre}`,
      itemListElement: productos.filter((p) => p.disponible).slice(0, 30).map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${url}/p/${encodeURIComponent(p.id)}`, name: p.nombre })),
    },
  ]);
}

/** Datos estructurados de un producto (precio, stock, marca) → puede salir con precio en Google */
export function ldProducto(a: AjustesPublicos, url: string, p: Producto, link: string) {
  return ld({
    "@context": "https://schema.org", "@type": "Product",
    name: p.nombre, sku: p.id, image: p.imagenes.slice(0, 5).map((i) => new URL(i, url).href),
    description: p.descripcion || `${p.nombre}${p.marca ? ` ${p.marca}` : ""}. Pide por WhatsApp en ${a.nombre}.`,
    ...(p.marca ? { brand: { "@type": "Brand", name: p.marca } } : {}),
    offers: {
      "@type": "Offer", url: link, priceCurrency: "COP", price: p.precio,
      availability: p.disponible ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: a.nombre },
    },
  });
}
