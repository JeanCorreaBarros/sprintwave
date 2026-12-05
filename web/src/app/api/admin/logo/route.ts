import fs from "node:fs/promises";
import path from "node:path";
import { requireAdmin } from "@/lib/guard";
import { DATA_DIR, saveAjustes } from "@/lib/store";

const EXT: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/svg+xml": "svg" };

async function removeOld() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  for (const f of await fs.readdir(DATA_DIR)) if (/^logo\.\w+$/.test(f)) await fs.unlink(path.join(DATA_DIR, f));
}

export async function POST(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const form = await req.formData();
  const file = form.get("logo");
  if (!(file instanceof File)) return Response.json({ error: "Falta el archivo" }, { status: 400 });
  const ext = EXT[file.type];
  if (!ext) return Response.json({ error: "Usa PNG, JPG, WEBP o SVG" }, { status: 400 });
  if (file.size > 5e6) return Response.json({ error: "El logo pesa más de 5 MB" }, { status: 400 });
  await removeOld();
  let buf: Buffer = Buffer.from(await file.arrayBuffer());
  // Recorta los bordes vacíos (transparentes o del color del fondo) para que el logo se vea grande
  if (ext !== "svg") {
    try {
      const sharp = (await import("sharp")).default;
      const r = await sharp(buf).trim({ threshold: 12 }).toBuffer({ resolveWithObject: true });
      if (r.info.width > 20 && r.info.height > 20) buf = r.data;
    } catch { /* si no se puede, se guarda tal cual */ }
  }
  await fs.writeFile(path.join(DATA_DIR, `logo.${ext}`), buf);
  const logo = `/media/logo.${ext}?v=${Date.now()}`;
  await saveAjustes({ logo });
  return Response.json({ ok: true, logo });
}

export async function DELETE() {
  const deny = await requireAdmin(); if (deny) return deny;
  await removeOld();
  await saveAjustes({ logo: "" });
  return Response.json({ ok: true });
}
