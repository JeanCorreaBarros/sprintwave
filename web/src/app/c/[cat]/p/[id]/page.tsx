import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { esMaster, miVendedor } from "@/lib/preciosAdmin";
import { CatalogApp } from "@/components/catalog/CatalogApp";
import { getTienda } from "@/lib/catalogos";
import { metaProducto } from "@/lib/metaProducto";
import { JsonLd } from "@/components/catalog/JsonLd";
import { ldProducto } from "@/lib/seo";
import { urlSitio } from "@/lib/sitio";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: PageProps<"/c/[cat]/p/[id]">): Promise<Metadata> {
  const { cat, id } = await props.params;
  return metaProducto(await getTienda(cat), decodeURIComponent(id), `/c/${cat}/p/${id}`);
}

export default async function ProductoCatalogo(props: PageProps<"/c/[cat]/p/[id]">) {
  const { cat, id } = await props.params;
  if (cat === "tenis") redirect(`/p/${id}`);
  const t = await getTienda(cat);
  if (!t) notFound();
  const p = t.productos.find((x) => x.id === decodeURIComponent(id));
  const url = await urlSitio();
  return <>{p && <JsonLd data={ldProducto(t.ajustes, url, p, `${url}/c/${cat}/p/${id}`)} />}<CatalogApp {...t} initialProductId={decodeURIComponent(id)} master={await esMaster()} vendedor={await miVendedor()} /></>;
}
