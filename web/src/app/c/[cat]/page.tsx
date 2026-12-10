import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { esMaster, miVendedor } from "@/lib/preciosAdmin";
import { CatalogApp } from "@/components/catalog/CatalogApp";
import { getTienda } from "@/lib/catalogos";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: PageProps<"/c/[cat]">): Promise<Metadata> {
  const t = await getTienda((await props.params).cat);
  if (!t) return {};
  const c = t.ajustes.seo?.ciudades?.[0];
  return { title: `${t.catalogo.nombre}${c ? ` en ${c}` : ""}`, description: t.catalogo.eslogan || `${t.catalogo.nombre} en ${t.ajustes.nombre}. Pide por WhatsApp ${t.ajustes.whatsappVisible}.`, alternates: { canonical: `/c/${t.catalogo.id}` } };
}

export default async function CatalogoPage(props: PageProps<"/c/[cat]">) {
  const { cat } = await props.params;
  if (cat === "tenis") redirect("/");
  const t = await getTienda(cat);
  if (!t) notFound();
  return <CatalogApp {...t} master={await esMaster()} vendedor={await miVendedor()} />;
}
