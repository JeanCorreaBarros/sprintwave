import fs from "node:fs/promises";
import path from "node:path";
import { requireAdmin } from "@/lib/guard";
import { AI_DIR, DATA_DIR, getAjustes, getProductosPrivados, openaiKey } from "@/lib/store";
import { buildPrompt, openaiError } from "@/lib/ai";

export const dynamic = "force-dynamic";
export const maxDuration = 180;

const SIZES: Record<string, string> = { story: "1024x1536", post: "1024x1536", square: "1024x1024" };

export async function POST(req: Request) {
  const deny = await requireAdmin(); if (deny) return deny;
  const key = await openaiKey();
  if (!key) return Response.json({ error: "Configura tu llave de OpenAI en Ajustes → Inteligencia artificial." }, { status: 400 });

  const { productId, estilo = "estudio", extra = "", formato = "story", calidad = "medium", foto = 0 } = await req.json();
  const { productos } = await getProductosPrivados();
  const p = productos.find((x) => x.id === productId);
  if (!p) return Response.json({ error: "Producto no encontrado" }, { status: 404 });
  const src = p.imagenes[Number(foto) || 0] || p.imagenes[0];
  if (!src) return Response.json({ error: "El producto no tiene foto" }, { status: 400 });

  const imgPath = path.join(DATA_DIR, src.replace(/^\/media\//, "").split("?")[0]);
  const bytes = await fs.readFile(imgPath);
  const a = await getAjustes();

  const form = new FormData();
  form.append("model", a.openaiModeloImagen || "gpt-image-1");
  form.append("image", new Blob([new Uint8Array(bytes)], { type: "image/webp" }), "producto.webp");
  form.append("prompt", buildPrompt(estilo, String(extra).slice(0, 400), formato));
  form.append("size", SIZES[formato] || "1024x1536");
  form.append("quality", ["low", "medium", "high"].includes(calidad) ? calidad : "medium");
  form.append("n", "1");

  const r = await fetch("https://api.openai.com/v1/images/edits", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}` },
    body: form,
  });
  if (!r.ok) return Response.json({ error: await openaiError(r) }, { status: 422 });
  const j = await r.json();
  const b64 = j?.data?.[0]?.b64_json;
  if (!b64) return Response.json({ error: "OpenAI no devolvió imagen" }, { status: 422 });

  await fs.mkdir(AI_DIR, { recursive: true });
  const name = `${p.id}-${estilo}-${Date.now()}.png`;
  await fs.writeFile(path.join(AI_DIR, name), Buffer.from(b64, "base64"));
  await fs.writeFile(path.join(AI_DIR, name + ".json"), JSON.stringify({ productId: p.id, estilo, formato, fecha: new Date().toISOString() }));
  return Response.json({ ok: true, url: `/media/ai/${name}`, name });
}
