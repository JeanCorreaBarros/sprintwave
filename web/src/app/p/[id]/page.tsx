import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CatalogApp } from "@/components/catalog/CatalogApp";
import { getTienda } from "@/lib/catalogos";
import { metaProducto } from "@/lib/metaProducto";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: PageProps<"/p/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  return metaProducto(await getTienda("tenis"), decodeURIComponent(id));
}

export default async function ProductPage(props: PageProps<"/p/[id]">) {
  const { id } = await props.params;
  const t = await getTienda("tenis");
  if (!t) redirect("/");
  return <CatalogApp {...t} initialProductId={decodeURIComponent(id)} />;
}
