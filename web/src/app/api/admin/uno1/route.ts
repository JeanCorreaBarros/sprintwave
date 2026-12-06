import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { requireAdmin } from "@/lib/guard";
import { getAjustes, saveAjustes } from "@/lib/store";
import { cambiarUno1, getUno1, nuevoIdUno1, UNO1_IMG_DIR, type ProductoUno1 } from "@/lib/uno1";

export const dynamic = "force-dynamic";

const txt = (v: unknown, n: number) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
const plata = (v: unknown) => Math.max(0, Math.min(Math.round(Number(String(v ?? "").replace(/[^\d]/g, "")) || 0), 1e8));
const tallasDe = (v: unknown) => [...new Set((Array.isArray(v) ? v : String(v ?? "").split(/[\s,;/-]+/)).map((t) => txt(t, 6)).filter(Boolean))]
  .sort((a, b) => parseFloat(a.replace(",", ".")) - parseFloat(b.replace(",", "."))).slice(0, 25);
const borrarFoto = (url: string) => fs.rm(path.join(UNO1_IMG_DIR, path.basename(url)), { force: true });

/** Guarda la foto recortada (revisa la firma real del archivo, no el nombre) */
async function guardarFoto(f: File) {
  if (f.size > 8 * 1024 * 1024) throw new Error("La foto pesa más de 8 MB");
  const buf = Buffer.from(await f.arrayBuffer());
  const ext = buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP" ? "webp"
    : buf[0] === 0xff && buf[1] === 0xd8 ? "jpg" : buf.subarray(1, 4).toString("ascii") === "PNG" ? "png" : null;
  if (!ext) throw new Error("Solo fotos JPG, PNG o WebP");
  await fs.mkdir(UNO1_IMG_DIR, { recursive: true });
  const nombre = `${Date.now().toString(36)}${crypto.randomBytes(4).toString("hex")}.${ext}`;
  await fs.writeFile(path.join(UNO1_IMG_DIR, nombre), buf);
  return `/media/u11/${nombre}`;
}

/** Aplica los campos editables que vengan (lo demás queda igual) */
function aplicar(p: ProductoUno1, b: Record<string, unknown>): ProductoUno1 {
  const n = { ...p };
  if ("nombre" in b) n.nombre = txt(b.nombre, 80) || p.nombre;
  if ("marca" in b) n.marca = txt(b.marca, 40);
  if ("tallas" in b) n.tallas = tallasDe(b.tallas);
  if ("costo" in b) n.costo = plata(b.costo);
  if ("domiProveedor" in b) n.domiProveedor = !!b.domiProveedor;
  if ("precio" in b) n.precio = plata(b.precio);
  if ("precioAntes" in b) { const a = plata(b.precioAntes); n.precioAntes = a > n.precio ? a : null; }
  if ("domicilioGratis" in b) n.domicilioGratis = !!b.domicilioGratis;
  if ("activo" in b) n.activo = !!b.activo;
  if (n.precioAntes && n.precioAntes <= n.precio) n.precioAntes = null;
  n.actualizado = new Date().toISOString();
  return n;
}

export async function GET() {
  const deny = await requireAdmin(); if (deny) return deny;
  const [l, a] = await Promise.all([getUno1(), getAjustes()]);
  return Response.json({ productos: l.sort((x, y) => y.creado.localeCompare(x.creado)), activo: a.uno1Activo !== false });
}

/** Crea un producto con su foto, o le agrega otra foto a uno que ya existe (si trae id) */
export async function POST(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const form = await req.formData().catch(() => null);
  const foto = form?.get("foto");
  let b: Record<string, unknown> = {};
  try { b = JSON.parse(String(form?.get("datos") || "{}")); } catch {}
  if (!(foto instanceof File)) return Response.json({ error: "Falta la foto del producto" }, { status: 400 });
  let url: string;
  try { url = await guardarFoto(foto); } catch (e) { return Response.json({ error: (e as Error).message }, { status: 400 }); }
  try {
    const producto = await cambiarUno1((l) => {
      const prev = typeof b.id === "string" ? l.find((x) => x.id === b.id) : undefined;
      if (prev) {
        if (prev.imagenes.length >= 10) throw new Error("Máximo 10 fotos por producto");
        const p = aplicar({ ...prev, imagenes: [...prev.imagenes, url] }, b);
        return { lista: l.map((x) => (x.id === p.id ? p : x)), r: p };
      }
      if (l.length >= 3000) throw new Error("Máximo 3000 productos 1.1");
      const ahora = new Date().toISOString();
      const base: ProductoUno1 = { id: nuevoIdUno1(), nombre: "", marca: "", tallas: [], costo: 0, domiProveedor: false, precio: 0, precioAntes: null,
        domicilioGratis: false, imagenes: [url], activo: true, creado: ahora, actualizado: ahora };
      const p = aplicar(base, b);
      if (!p.nombre) throw new Error("Escribe el nombre del producto");
      return { lista: [p, ...l], r: p };
    });
    return Response.json({ producto });
  } catch (e) {
    await borrarFoto(url);
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}

/** Edita un producto ({id, ...campos}) o prende/apaga el filtro 1.1 ({filtro: boolean}) */
export async function PATCH(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const b = await req.json().catch(() => ({})) as Record<string, unknown>;
  if (typeof b.filtro === "boolean") {
    const a = await saveAjustes({ uno1Activo: b.filtro });
    return Response.json({ activo: a.uno1Activo !== false });
  }
  const quitar = Array.isArray(b.quitarFotos) ? b.quitarFotos.map(String) : [];
  try {
    const producto = await cambiarUno1((l) => {
      const prev = l.find((x) => x.id === b.id);
      if (!prev) throw new Error("Producto no encontrado");
      const imagenes = prev.imagenes.filter((x) => !quitar.includes(x));
      if (!imagenes.length) throw new Error("El producto necesita al menos una foto");
      const p = aplicar({ ...prev, imagenes }, b);
      return { lista: l.map((x) => (x.id === p.id ? p : x)), r: p };
    });
    for (const u of quitar) if (!producto.imagenes.includes(u)) await borrarFoto(u);
    return Response.json({ producto });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const id = new URL(req.url).searchParams.get("id") || "";
  const quitado = await cambiarUno1((l) => ({ lista: l.filter((x) => x.id !== id), r: l.find((x) => x.id === id) }));
  if (!quitado) return Response.json({ error: "No encontrado" }, { status: 404 });
  for (const u of quitado.imagenes) await borrarFoto(u);
  return Response.json({ ok: true });
}
