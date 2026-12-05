import fs from "node:fs/promises";
import path from "node:path";
import { requireCatalogo } from "@/lib/guard";
import { CAT_IMG_DIR, getCatalogo, getProductosManual, nuevoIdProducto, saveProductosManual } from "@/lib/catalogos";
import type { ProductoManual } from "@/lib/types";
import { GENEROS } from "@/lib/genero";

export const dynamic = "force-dynamic";
type Ctx = RouteContext<"/api/admin/catalogos/[id]/productos">;

async function abrir(ctx: Ctx) {
  const { id } = await ctx.params;
  const r = await requireCatalogo(id);
  if (r.deny) return { deny: r.deny } as const;
  const cat = await getCatalogo(id);
  if (!cat || cat.tipo !== "manual") return { deny: Response.json({ error: "Catálogo no encontrado" }, { status: 404 }) } as const;
  return { cat, s: r.s! } as const;
}
const txt = (v: unknown, max: number) => String(v ?? "").replace(/[\u0000-\u0008\u000b-\u001f]/g, " ").trim().slice(0, max);
const plata = (v: unknown) => Math.max(0, Math.min(Math.round(Number(String(v ?? "").replace(/[^\d]/g, "")) || 0), 1e9));

export async function GET(_req: Request, ctx: Ctx) {
  const a = await abrir(ctx); if ("deny" in a) return a.deny;
  return Response.json({ productos: (await getProductosManual(a.cat.id)).sort((x, y) => y.creado.localeCompare(x.creado)) });
}

// Crear o editar un producto (si trae id existente, se edita)
export async function POST(req: Request, ctx: Ctx) {
  const a = await abrir(ctx); if ("deny" in a) return a.deny;
  const b = await req.json().catch(() => ({}));
  const l = await getProductosManual(a.cat.id);
  const prev = l.find((p) => p.id === b.id);
  if (!prev && l.length >= 2000) return Response.json({ error: "Máximo 2000 productos por catálogo" }, { status: 400 });
  const nombre = txt(b.nombre, 80);
  if (!nombre) return Response.json({ error: "Escribe el nombre del producto" }, { status: 400 });
  const precio = plata(b.precio);
  if (!precio) return Response.json({ error: "Escribe el precio" }, { status: 400 });
  const antes = plata(b.precioAntes);
  const prefijo = `/media/cat/${a.cat.id}/`;
  const imagenes = (Array.isArray(b.imagenes) ? b.imagenes : []).map(String).filter((x: string) => x.startsWith(prefijo) && /^[\w./-]+$/.test(x)).slice(0, 10);
  const tallas = (Array.isArray(b.tallas) ? b.tallas : []).slice(0, 30)
    .map((t: { talla?: unknown; stock?: unknown }) => ({ talla: txt(t.talla, 12), stock: Math.max(0, Math.min(Math.floor(Number(t.stock) || 0), 9999)) }))
    .filter((t: { talla: string }, i: number, arr: { talla: string }[]) => t.talla && arr.findIndex((x) => x.talla === t.talla) === i);
  const ahora = new Date().toISOString();
  const p: ProductoManual = {
    id: prev?.id || nuevoIdProducto(),
    nombre, marca: txt(b.marca, 40), categoria: txt(b.categoria, 30), descripcion: txt(b.descripcion, 1500),
    precio, precioAntes: antes > precio ? antes : null,
    tallas, imagenes, activo: b.activo !== false,
    ...(GENEROS.includes(b.genero) ? { genero: b.genero } : {}),
    creado: prev?.creado || ahora, actualizado: ahora, autor: prev?.autor || a.s.usuario,
  };
  await saveProductosManual(a.cat.id, prev ? l.map((x) => (x.id === p.id ? p : x)) : [p, ...l]);
  // Fotos que se quitaron del producto: se borran del disco
  for (const img of prev?.imagenes || []) if (!p.imagenes.includes(img)) await fs.rm(path.join(CAT_IMG_DIR, a.cat.id, path.basename(img)), { force: true });
  return Response.json({ producto: p });
}

export async function DELETE(req: Request, ctx: Ctx) {
  const a = await abrir(ctx); if ("deny" in a) return a.deny;
  const pid = new URL(req.url).searchParams.get("p") || "";
  const l = await getProductosManual(a.cat.id);
  const p = l.find((x) => x.id === pid);
  if (!p) return Response.json({ error: "No encontrado" }, { status: 404 });
  await saveProductosManual(a.cat.id, l.filter((x) => x.id !== pid));
  for (const img of p.imagenes) await fs.rm(path.join(CAT_IMG_DIR, a.cat.id, path.basename(img)), { force: true });
  return Response.json({ ok: true });
}
