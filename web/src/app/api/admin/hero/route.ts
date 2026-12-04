import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { requireAdmin } from "@/lib/guard";
import { DATA_DIR } from "@/lib/store";

export const dynamic = "force-dynamic";

const DIR = path.join(DATA_DIR, "hero");
const EXT: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

// Sube una imagen para la portada (hero) del catálogo
export async function POST(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const file = (await req.formData()).get("imagen");
  if (!(file instanceof File)) return Response.json({ error: "Falta la imagen" }, { status: 400 });
  const ext = EXT[file.type];
  if (!ext) return Response.json({ error: "Usa JPG, PNG o WEBP" }, { status: 400 });
  if (file.size > 12e6) return Response.json({ error: "La imagen pesa más de 12 MB" }, { status: 400 });
  await fs.mkdir(DIR, { recursive: true });
  const name = `${Date.now().toString(36)}-${crypto.randomBytes(3).toString("hex")}.${ext}`;
  await fs.writeFile(path.join(DIR, name), Buffer.from(await file.arrayBuffer()));
  return Response.json({ url: `/media/hero/${name}` });
}

export async function DELETE(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const f = new URL(req.url).searchParams.get("f") || "";
  if (!/^[\w.-]+\.(png|jpe?g|webp)$/i.test(f)) return Response.json({ error: "Archivo inválido" }, { status: 400 });
  await fs.rm(path.join(DIR, f), { force: true });
  return Response.json({ ok: true });
}
