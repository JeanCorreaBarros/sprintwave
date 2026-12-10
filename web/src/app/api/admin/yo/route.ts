import { sesion } from "@/lib/guard";
import { getCatalogos } from "@/lib/catalogos";
import { getAjustes } from "@/lib/store";

export const dynamic = "force-dynamic";

// Quién soy y a qué catálogos puedo entrar (para armar el menú del panel)
export async function GET() {
  const s = await sesion();
  if (!s) return Response.json({ error: "No autorizado" }, { status: 401 });
  const cats = (await getCatalogos()).filter((c) => s.master || s.catalogos.includes(c.id))
    .map((c) => ({ id: c.id, nombre: c.nombre, tipo: c.tipo, icono: c.icono, activo: c.activo, logo: c.logo || "", whatsappVisible: c.whatsappVisible || "" }));
  const a = await getAjustes();
  const tienda = { nombre: a.nombre, logo: a.logo, whatsappVisible: a.whatsappVisible, instagram: a.instagram };
  return Response.json({ uid: s.uid, master: s.master, vendedor: s.vendedor, nombre: s.nombre, usuario: s.usuario, catalogos: cats, tienda });
}
