import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { requireCatalogo } from "@/lib/guard";
import { CAT_IMG_DIR, getCatalogo } from "@/lib/catalogos";

export const dynamic = "force-dynamic";

// Sube una foto de producto (el navegador ya la manda comprimida en WebP/JPG)
export async function POST(req: Request, ctx: RouteContext<"/api/admin/catalogos/[id]/fotos">) {
  const { id } = await ctx.params;
  const { deny } = await requireCatalogo(id); if (deny) return deny;
  const cat = await getCatalogo(id);
  if (!cat || cat.tipo !== "manual") return Response.json({ error: "Catálogo no encontrado" }, { status: 404 });
  const f = (await req.formData().catch(() => null))?.get("foto");
  if (!(f instanceof File)) return Response.json({ error: "Falta la foto" }, { status: 400 });
  if (f.size > 8 * 1024 * 1024) return Response.json({ error: "La foto pesa más de 8 MB" }, { status: 400 });
  const buf = Buffer.from(await f.arrayBuffer());
  // Revisa la firma real del archivo (no confía en el nombre)
  const ext = buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP" ? "webp"
    : buf[0] === 0xff && buf[1] === 0xd8 ? "jpg" : buf.subarray(1, 4).toString("ascii") === "PNG" ? "png" : null;
  if (!ext) return Response.json({ error: "Solo fotos JPG, PNG o WebP" }, { status: 400 });
  const dir = path.join(CAT_IMG_DIR, id);
  await fs.mkdir(dir, { recursive: true });
  const nombre = `${Date.now().toString(36)}${crypto.randomBytes(4).toString("hex")}.${ext}`;
  await fs.writeFile(path.join(dir, nombre), buf);
  return Response.json({ url: `/media/cat/${id}/${nombre}` });
}
