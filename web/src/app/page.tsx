import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CatalogApp } from "@/components/catalog/CatalogApp";
import { JsonLd } from "@/components/catalog/JsonLd";
import { catalogoInicial, getTienda } from "@/lib/catalogos";
import { ldTienda } from "@/lib/seo";
import { urlSitio } from "@/lib/sitio";
import { esMaster, miVendedor, preciosTiendaAdmin } from "@/lib/preciosAdmin";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  const t = await getTienda("tenis");
  if (!t) {
    // Tenis apagado: la tienda abre en el primer catálogo activo
    const otro = await catalogoInicial();
    if (otro && otro !== "tenis") redirect(`/c/${otro}`);
    return <p className="grid min-h-dvh place-items-center p-8 text-center text-neutral-500">La tienda está en mantenimiento. Vuelve pronto 🙌</p>;
  }
  return <><JsonLd data={ldTienda(t.ajustes, await urlSitio(), t.productos)} /><CatalogApp {...t} preciosTienda={await preciosTiendaAdmin()} master={await esMaster()} vendedor={await miVendedor()} /></>;
}
