import fs from "node:fs/promises";
import path from "node:path";
import { requireAdmin, requireCatalogo, sesion } from "@/lib/guard";
import { CAT_IMG_DIR, getCatalogos, getProductosManual, idCatalogoValido, limpiarCatalogo, saveCatalogos, slug, TENIS } from "@/lib/catalogos";
import { DATA_DIR } from "@/lib/store";
import type { Catalogo } from "@/lib/types";

export const dynamic = "force-dynamic";

const conConteo = async (c: Catalogo) => ({ ...c, productos: c.tipo === "manual" ? (await getProductosManual(c.id)).length : null });

export async function GET() {
  const s = await sesion();
  if (!s) return Response.json({ error: "No autorizado" }, { status: 401 });
  const l = (await getCatalogos()).filter((c) => s.master || s.catalogos.includes(c.id));
  return Response.json({ catalogos: await Promise.all(l.map(conConteo)) });
}

// Crear catálogo (solo master)
export async function POST(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const body = await req.json().catch(() => ({}));
  const l = await getCatalogos();
  const id = slug(String(body.id || body.nombre || ""));
  if (!idCatalogoValido(id)) return Response.json({ error: "Ponle un nombre al catálogo (letras o números)" }, { status: 400 });
  if (l.some((c) => c.id === id) || ["p", "admin", "api", "media", "pedido"].includes(id)) return Response.json({ error: `Ya existe un catálogo con el link /c/${id}` }, { status: 400 });
  if (l.length >= 20) return Response.json({ error: "Máximo 20 catálogos" }, { status: 400 });
  const base: Catalogo = { ...TENIS, id, tipo: "manual", nombre: id, icono: "🛍️", estilo: "moda", tallas: ["XS", "S", "M", "L", "XL"], categorias: [], orden: Math.max(0, ...l.map((c) => c.orden)) + 1, activo: false };
  const c = limpiarCatalogo(body, base);
  await saveCatalogos([...l, c]);
  return Response.json({ catalogo: await conConteo(c) });
}

// Editar. El master cambia todo; un encargado solo categorías, tallas, textos y estilo de su catálogo.
export async function PATCH(req: Request) {
  const body = await req.json().catch(() => ({}));
  const { deny, s } = await requireCatalogo(String(body.id || ""));
  if (deny) return deny;
  const l = await getCatalogos();
  const i = l.findIndex((c) => c.id === body.id);
  if (i < 0) return Response.json({ error: "No existe ese catálogo" }, { status: 404 });
  let cambios: Partial<Catalogo> = body;
  if (!s!.master) {
    const { categorias, tallas, titulo, eslogan, estilo, logo } = body;
    cambios = { categorias, tallas, titulo, eslogan, estilo, logo };
  }
  l[i] = limpiarCatalogo(cambios, l[i]);
  if (!l.some((c) => c.activo)) return Response.json({ error: "Debe quedar al menos un catálogo activo en la tienda" }, { status: 400 });
  await saveCatalogos(l);
  return Response.json({ catalogo: await conConteo(l[i]) });
}

// Borrar un catálogo manual con sus productos y fotos (solo master)
export async function DELETE(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const id = new URL(req.url).searchParams.get("id") || "";
  const l = await getCatalogos();
  const c = l.find((x) => x.id === id);
  if (!c || c.tipo !== "manual") return Response.json({ error: "Ese catálogo no se puede borrar" }, { status: 400 });
  const resto = l.filter((x) => x.id !== id);
  if (!resto.some((x) => x.activo)) return Response.json({ error: "Debe quedar al menos un catálogo activo" }, { status: 400 });
  await saveCatalogos(resto);
  await fs.rm(path.join(DATA_DIR, "catalogos", id + ".json"), { force: true });
  await fs.rm(path.join(CAT_IMG_DIR, id), { recursive: true, force: true });
  return Response.json({ ok: true });
}
