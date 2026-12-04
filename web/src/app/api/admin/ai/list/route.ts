import fs from "node:fs/promises";
import path from "node:path";
import { requireAdmin } from "@/lib/guard";
import { AI_DIR } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const productId = new URL(req.url).searchParams.get("productId");
  let files: string[] = [];
  try { files = await fs.readdir(AI_DIR); } catch {}
  const items = [];
  for (const f of files.filter((x) => x.endsWith(".png"))) {
    let meta: { productId?: string; estilo?: string; formato?: string; fecha?: string } = {};
    try { meta = JSON.parse(await fs.readFile(path.join(AI_DIR, f + ".json"), "utf8")); } catch {}
    if (productId && meta.productId !== productId) continue;
    items.push({ name: f, url: `/media/ai/${f}`, ...meta });
  }
  items.sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
  return Response.json({ items });
}

export async function DELETE(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const name = new URL(req.url).searchParams.get("name") || "";
  if (!/^[\w.-]+\.png$/.test(name)) return Response.json({ error: "Nombre no válido" }, { status: 400 });
  await fs.rm(path.join(AI_DIR, name), { force: true });
  await fs.rm(path.join(AI_DIR, name + ".json"), { force: true });
  return Response.json({ ok: true });
}
