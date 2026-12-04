import { CatalogApp } from "@/components/catalog/CatalogApp";
import { getCatalogoPublico } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { ajustes, productos } = await getCatalogoPublico();
  return <CatalogApp productos={productos} ajustes={ajustes} />;
}
