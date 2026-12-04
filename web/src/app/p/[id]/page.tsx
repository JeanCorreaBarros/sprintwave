import type { Metadata } from "next";
import { CatalogApp } from "@/components/catalog/CatalogApp";
import { inStock, money } from "@/lib/format";
import { getCatalogoPublico } from "@/lib/store";

export const dynamic = "force-dynamic";

// Vista previa bonita al compartir el link por WhatsApp / redes
export async function generateMetadata(props: PageProps<"/p/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const { productos, ajustes } = await getCatalogoPublico();
  const p = productos.find((x) => x.id === decodeURIComponent(id));
  if (!p) return { title: "Producto no disponible" };
  const desc = `${money(p.precio)}${p.precioAntes ? ` (antes ${money(p.precioAntes)})` : ""} · Tallas: ${inStock(p).map((t) => t.talla).join(", ")} · Pide por WhatsApp ${ajustes.whatsappVisible}`;
  return {
    title: p.nombre,
    description: desc,
    openGraph: { title: `${p.nombre} — ${ajustes.nombre}`, description: desc, images: p.imagenes[0] ? [{ url: p.imagenes[0] }] : [] },
  };
}

export default async function ProductPage(props: PageProps<"/p/[id]">) {
  const { id } = await props.params;
  const { ajustes, productos } = await getCatalogoPublico();
  return <CatalogApp productos={productos} ajustes={ajustes} initialProductId={decodeURIComponent(id)} />;
}
