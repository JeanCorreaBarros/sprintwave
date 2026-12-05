import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CatalogApp } from "@/components/catalog/CatalogApp";
import { getTienda } from "@/lib/catalogos";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: PageProps<"/c/[cat]">): Promise<Metadata> {
  const t = await getTienda((await props.params).cat);
  return t ? { title: t.catalogo.nombre, description: t.catalogo.eslogan || undefined } : {};
}

export default async function CatalogoPage(props: PageProps<"/c/[cat]">) {
  const { cat } = await props.params;
  if (cat === "tenis") redirect("/");
  const t = await getTienda(cat);
  if (!t) notFound();
  return <CatalogApp {...t} />;
}
