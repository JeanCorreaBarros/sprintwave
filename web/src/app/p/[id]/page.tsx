import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CatalogApp } from "@/components/catalog/CatalogApp";
import { getTienda } from "@/lib/catalogos";
import { metaProducto } from "@/lib/metaProducto";
import { JsonLd } from "@/components/catalog/JsonLd";
import { ldProducto } from "@/lib/seo";
import { urlSitio } from "@/lib/sitio";
import { esMaster, miVendedor, preciosTiendaAdmin } from "@/lib/preciosAdmin";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: PageProps<"/p/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  return metaProducto(await getTienda("tenis"), decodeURIComponent(id), `/p/${id}`);
}

export default async function ProductPage(props: PageProps<"/p/[id]">) {
  const { id } = await props.params;
  const t = await getTienda("tenis");
  if (!t) redirect("/");
  const p = t.productos.find((x) => x.id === decodeURIComponent(id));
  const url = await urlSitio();
  return <>{p && <JsonLd data={ldProducto(t.ajustes, url, p, `${url}/p/${id}`)} />}<CatalogApp {...t} initialProductId={decodeURIComponent(id)} preciosTienda={await preciosTiendaAdmin()} master={await esMaster()} vendedor={await miVendedor()} /></>;
}
