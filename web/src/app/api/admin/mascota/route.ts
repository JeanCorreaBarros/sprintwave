import fs from "node:fs/promises";
import path from "node:path";
import { requireAdmin } from "@/lib/guard";
import { DATA_DIR, getAjustes, saveAjustes } from "@/lib/store";
import { MASCOTA_DEFAULT } from "@/lib/mascota";

const EXT: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

async function borrarVieja() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  for (const f of await fs.readdir(DATA_DIR)) if (/^mascota\.\w+$/.test(f)) await fs.unlink(path.join(DATA_DIR, f));
}

/** Sube la imagen de la mascota (PNG o WEBP con fondo transparente se ve mejor) */
export async function POST(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const file = (await req.formData()).get("mascota");
  if (!(file instanceof File)) return Response.json({ error: "Falta el archivo" }, { status: 400 });
  const ext = EXT[file.type];
  if (!ext) return Response.json({ error: "Usa PNG, JPG o WEBP" }, { status: 400 });
  if (file.size > 5e6) return Response.json({ error: "La imagen pesa más de 5 MB" }, { status: 400 });
  const buf = Buffer.from(await file.arrayBuffer());
  // Firma real del archivo (no basta con el tipo que dice el navegador)
  const ok = (buf[0] === 0x89 && buf[1] === 0x50) || (buf[0] === 0xff && buf[1] === 0xd8) || buf.subarray(8, 12).toString() === "WEBP";
  if (!ok) return Response.json({ error: "El archivo no es una imagen válida" }, { status: 400 });
  await borrarVieja();
  await fs.writeFile(path.join(DATA_DIR, `mascota.${ext}`), buf);
  const imagen = `/media/mascota.${ext}?v=${Date.now()}`;
  const a = await getAjustes();
  await saveAjustes({ mascota: { ...a.mascota, imagen } });
  return Response.json({ ok: true, imagen });
}

/** Vuelve al oso que viene incluido */
export async function DELETE() {
  const deny = await requireAdmin(); if (deny) return deny;
  await borrarVieja();
  const a = await getAjustes();
  await saveAjustes({ mascota: { ...a.mascota, imagen: MASCOTA_DEFAULT.imagen } });
  return Response.json({ ok: true, imagen: MASCOTA_DEFAULT.imagen });
}
