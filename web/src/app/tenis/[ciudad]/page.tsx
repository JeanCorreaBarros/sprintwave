import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogApp } from "@/components/catalog/CatalogApp";
import { JsonLd } from "@/components/catalog/JsonLd";
import { getTienda } from "@/lib/catalogos";
import { ldTienda, slugCiudad } from "@/lib/seo";
import { urlSitio } from "@/lib/sitio";
import { esMaster, miVendedor, preciosTiendaAdmin } from "@/lib/preciosAdmin";

export const dynamic = "force-dynamic";

/** Página por ciudad (ej. /tenis/barranquilla) para salir en "tenis en Barranquilla" */
async function datos(slug: string) {
  const t = await getTienda("tenis");
  const ciudad = t?.ajustes.seo?.ciudades.find((c) => slugCiudad(c) === slug);
  return t && ciudad ? { t, ciudad } : null;
}

export async function generateMetadata(props: PageProps<"/tenis/[ciudad]">): Promise<Metadata> {
  const d = await datos((await props.params).ciudad);
  if (!d) return { title: "Ciudad no encontrada", robots: { index: false } };
  const { t, ciudad } = d;
  const titulo = `Tenis en ${ciudad} | ${t.ajustes.nombre}`;
  const desc = `Tenis en ${ciudad}: ${t.productos.filter((p) => p.disponible).length} referencias de Nike, Adidas, New Balance y más. Tallas 33 a 43, promociones y entrega a domicilio en ${ciudad}. Pide por WhatsApp ${t.ajustes.whatsappVisible}.`;
  return { title: { absolute: titulo }, description: desc, alternates: { canonical: `/tenis/${slugCiudad(ciudad)}` }, openGraph: { title: titulo, description: desc, url: `/tenis/${slugCiudad(ciudad)}` } };
}

export default async function TenisCiudad(props: PageProps<"/tenis/[ciudad]">) {
  const d = await datos((await props.params).ciudad);
  if (!d) notFound();
  return <><JsonLd data={ldTienda(d.t.ajustes, await urlSitio(), d.t.productos, d.ciudad)} /><CatalogApp {...d.t} ciudad={d.ciudad} preciosTienda={await preciosTiendaAdmin()} master={await esMaster()} vendedor={await miVendedor()} /></>;
}
