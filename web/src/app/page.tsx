import { redirect } from "next/navigation";
import { CatalogApp } from "@/components/catalog/CatalogApp";
import { catalogoInicial, getTienda } from "@/lib/catalogos";

export const dynamic = "force-dynamic";

export default async function Home() {
  const t = await getTienda("tenis");
  if (!t) {
    // Tenis apagado: la tienda abre en el primer catálogo activo
    const otro = await catalogoInicial();
    if (otro && otro !== "tenis") redirect(`/c/${otro}`);
    return <p className="grid min-h-dvh place-items-center p-8 text-center text-neutral-500">La tienda está en mantenimiento. Vuelve pronto 🙌</p>;
  }
  return <CatalogApp {...t} />;
}
