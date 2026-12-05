import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CatalogApp } from "@/components/catalog/CatalogApp";
import { getTienda } from "@/lib/catalogos";
import { metaProducto } from "@/lib/metaProducto";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: PageProps<"/c/[cat]/p/[id]">): Promise<Metadata> {
  const { cat, id } = await props.params;
  return metaProducto(await getTienda(cat), decodeURIComponent(id));
}

export default async function ProductoCatalogo(props: PageProps<"/c/[cat]/p/[id]">) {
  const { cat, id } = await props.params;
  if (cat === "tenis") redirect(`/p/${id}`);
  const t = await getTienda(cat);
  if (!t) notFound();
  return <CatalogApp {...t} initialProductId={decodeURIComponent(id)} />;
}
